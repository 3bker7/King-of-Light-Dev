import { ageYears } from './citizens';
import { CLOCK_CONSTANTS, minuteOfDayOf } from './clock';
import { computeStaffing, makeSlotKey } from './production';
import { getSchedulePhase, type ScheduleStateView } from './schedules';
import { workingCitizenIds } from './workerCounts';
import type {
  ActivePrayerSession,
  Citizen,
  Cube,
  GameClock,
  PrayerKey,
  PrayerLogEntry,
  SlotIndex,
} from './types';

export const PRAYER_LOG_CAP = 35;
export const PRAYER_BONUS_POOL_MAX = 1000;
export const MOSQUE_CAPACITY_PER_BUILDING = 24;
export const PRAYER_EFFICIENCY_BONUS = 0.28;
export const PRAYER_BUFF_DURATION_MINUTES = 60;
export const PRAYER_DURATION_MINUTES = 1;
// V3.490 Instinct live: 5 game-minutes (12.5 real seconds) was
// shorter than the walk itself (one land cell ~5 real seconds at
// walk speed, plus 1 game-minute praying) — selected worshippers
// 2+ cells away never completed, log stayed 0, no memory/mood.
// 30 game-minutes is a real congregation window.
export const PRAYER_SESSION_MAX_MINUTES = 30;

export const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const VALID_PRAYER_KEYS: ReadonlySet<string> = new Set<PrayerKey>([
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
]);

/**
 * Locked Cairo prayer table (minutes of day): [Fajr, Dhuhr, Asr, Isha].
 * Maghrib is NEVER in this table — it always fires at the game's sunset (18:00 = minute 1080).
 */
export const PRAYER_TIMES_CAIRO: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [320, 720, 915, 1130], // Jan (0)
  [310, 725, 930, 1150], // Feb (1)
  [285, 720, 935, 1170], // Mar (2)
  [255, 715, 935, 1195], // Apr (3)
  [230, 715, 940, 1220], // May (4)
  [215, 720, 945, 1240], // Jun (5)
  [225, 725, 950, 1240], // Jul (6)
  [250, 725, 950, 1210], // Aug (7)
  [275, 715, 940, 1175], // Sep (8)
  [295, 710, 930, 1145], // Oct (9)
  [310, 705, 915, 1125], // Nov (10)
  [320, 715, 910, 1120], // Dec (11)
] as const;

export interface PrayerTimeEntry {
  key: PrayerKey;
  nameAr: string;
  minute: number;
}

export interface NextPrayerInfo {
  key: PrayerKey;
  nameAr: string;
  minute: number;
  minutesUntil: number;
}

export interface PrayerAttendeeAssignment {
  citizenId: number;
  mosqueCubeId: number;
  // V3.2684: the exact staffed mosque slot he was
  // assigned to — cubeId alone let dispatch fall
  // back to any mosque slot of the cube.
  mosqueSlot: SlotIndex;
}

/** The staffed mosque slot of a cube, first slot
 *  first; a cube counts once however many mosque
 *  slots it holds, so its capacity never doubles. */
function staffedMosqueSlot(
  cube: Cube,
  staffedSlots: Set<string>
): SlotIndex | null {
  if (cube.themeId === 'mosque' &&
      staffedSlots.has(makeSlotKey(cube.id, 0))) return 0;
  if (cube.secondThemeId === 'mosque' &&
      staffedSlots.has(makeSlotKey(cube.id, 1))) return 1;
  if (cube.themeId === 'mosque') return 0;
  if (cube.secondThemeId === 'mosque') return 1;
  return null;
}

export function calendarMonthForDay(day: number): number {
  const safeDay =
    typeof day === 'number' && Number.isFinite(day)
      ? Math.max(1, Math.trunc(day))
      : 1;
  return ((Math.floor((safeDay - 1) / 30) % 12) + 12) % 12;
}

export function totalGameMinutes(
  source: { clock: GameClock } | GameClock
): number {
  const clock = 'clock' in source ? source.clock : source;
  const totalSec =
    typeof clock.totalGameSeconds === 'number' &&
    Number.isFinite(clock.totalGameSeconds)
      ? Math.max(0, Math.floor(clock.totalGameSeconds))
      : 0;
  return Math.floor(totalSec / 60);
}

/**
 * Pure & deterministic prayer schedule for the given day (or GameState).
 * Always returns 5 prayers sorted strictly ascending, with Maghrib fixed at CLOCK_CONSTANTS.SUNSET_MINUTE (1080).
 */
export function getPrayerTimesForDay(
  stateOrDay: { day: number } | number
): PrayerTimeEntry[] {
  const day = typeof stateOrDay === 'number' ? stateOrDay : stateOrDay.day;
  const monthIdx = calendarMonthForDay(day);
  const [fajr, dhuhr, asr, isha] = PRAYER_TIMES_CAIRO[monthIdx];
  const maghrib = CLOCK_CONSTANTS.SUNSET_MINUTE;

  const entries: PrayerTimeEntry[] = [
    { key: 'fajr', nameAr: PRAYER_NAMES_AR.fajr, minute: fajr },
    { key: 'dhuhr', nameAr: PRAYER_NAMES_AR.dhuhr, minute: dhuhr },
    { key: 'asr', nameAr: PRAYER_NAMES_AR.asr, minute: asr },
    { key: 'maghrib', nameAr: PRAYER_NAMES_AR.maghrib, minute: maghrib },
    { key: 'isha', nameAr: PRAYER_NAMES_AR.isha, minute: isha },
  ];
  entries.sort((a, b) => a.minute - b.minute);
  return entries;
}

/**
 * Returns the next upcoming prayer from the current game minute.
 * After Isha, wraps cleanly to tomorrow's (day + 1) Fajr.
 */
export function getNextPrayer(state: {
  day: number;
  clock: GameClock;
}): NextPrayerInfo {
  const currentMinute = minuteOfDayOf(state.clock);
  const today = getPrayerTimesForDay(state.day);

  for (let i = 0; i < today.length; i++) {
    const p = today[i];
    if (p.minute > currentMinute) {
      return {
        key: p.key,
        nameAr: p.nameAr,
        minute: p.minute,
        minutesUntil: p.minute - currentMinute,
      };
    }
  }

  // Wrap to tomorrow's Fajr (respecting month rollover on day 30 -> 31)
  const tomorrowFajr = getPrayerTimesForDay(state.day + 1)[0];
  const minutesUntil =
    CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY - currentMinute + tomorrowFajr.minute;
  return {
    key: tomorrowFajr.key,
    nameAr: tomorrowFajr.nameAr,
    minute: tomorrowFajr.minute,
    minutesUntil,
  };
}

export function makePrayerTriggerKey(day: number, key: PrayerKey): string {
  const safeDay =
    typeof day === 'number' && Number.isFinite(day)
      ? Math.max(1, Math.trunc(day))
      : 1;
  return `${safeDay}:${key}`;
}

/**
 * Detects whether advancing from prevTotalMinutes to nextTotalMinutes crossed a prayer minute
 * for the given day, guarded by lastPrayerTriggerKey so each (day, prayerKey) fires at most once.
 */
export function detectPrayerCrossing(
  prevTotalMinutes: number,
  nextTotalMinutes: number,
  day: number,
  nextClock: GameClock,
  lastPrayerTriggerKey: string | null
): { entry: PrayerTimeEntry; triggerKey: string; absMinute: number } | null {
  if (nextTotalMinutes <= prevTotalMinutes) return null;

  const nextMinuteOfDay = minuteOfDayOf(nextClock);
  const dayStartAbsMin = nextTotalMinutes - nextMinuteOfDay;
  const times = getPrayerTimesForDay(day);

  for (let i = 0; i < times.length; i++) {
    const entry = times[i];
    const prayerAbsMin = dayStartAbsMin + entry.minute;
    if (prevTotalMinutes < prayerAbsMin && prayerAbsMin <= nextTotalMinutes) {
      const triggerKey = makePrayerTriggerKey(day, entry.key);
      if (lastPrayerTriggerKey === triggerKey) {
        return null;
      }
      return { entry, triggerKey, absMinute: prayerAbsMin };
    }
  }

  return null;
}

/**
 * Returns all player-owned standing mosque cubes whose mosque slot
 * is staffed per computeStaffing. A degraded mosque (unpaid upkeep)
 * is stopped: it grants no existence points and receives no
 * worshippers until maintenance is paid (V3.335 — before this the
 * prayer engine still sent citizens to a stopped mosque while the
 * satisfaction engine already treated it as not standing).
 */
export function getStaffedMosqueCubes(
  cubes: Cube[],
  population: number,
  citizens?: Citizen[],
  precomputedStaffedSlots?: Set<string>
): Cube[] {
  const staffedSlots =
    precomputedStaffedSlots ??
    computeStaffing(cubes, population, citizens).staffedSlots;

  const mosques: Cube[] = [];
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (c.owner !== 'player' || c.degraded) continue;
    const slot0Staffed =
      c.themeId === 'mosque' && staffedSlots.has(makeSlotKey(c.id, 0));
    const slot1Staffed =
      c.secondThemeId === 'mosque' && staffedSlots.has(makeSlotKey(c.id, 1));
    if (slot0Staffed || slot1Staffed) {
      mosques.push(c);
    }
  }
  return mosques;
}

function findCubeById(cubes: Cube[], id: number | null): Cube | null {
  if (id === null || id < 0) return null;
  const direct = cubes[id];
  if (direct && direct.id === id) return direct;
  for (let i = 0; i < cubes.length; i++) {
    if (cubes[i].id === id) return cubes[i];
  }
  return null;
}

/** V3.724: mosque distance reads standing shelter (V3.704 law),
 *  not raw homeCubeId — a standing-hotel tenant anchors at his
 *  hotel, a stale home id on a farm/foreign plot anchors nowhere,
 *  a degraded-house resident keeps his home while a degraded
 *  hotel roofs nobody. */
function prayerAnchorCube(cubes: Cube[], cit: Citizen): Cube | null {
  const home = findCubeById(cubes, cit.homeCubeId);
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return home;
  const hotel = findCubeById(cubes, cit.hotelCubeId ?? null);
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return hotel;
  return null;
}

function manhattanDistance(a: Cube, b: Cube): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function pietyRankOf(piety: Citizen['traits']['piety'] | undefined): number {
  // S2: five piety steps -> five ranks, preserving the documented order
  // (devout > balanced > lax) with the mild steps slotted between.
  if (piety === 'devout') return 4;
  if (piety === 'observant') return 3;
  if (piety === 'casual') return 1;
  if (piety === 'lax') return 0;
  return 2;
}

/**
 * Selects eligible prayer attendees at a prayer trigger:
 * - Citizens aged >= 14 whose schedule phase at the trigger minute is 'working' or 'evening'.
 * - Sorted by (pietyRank desc: devout=4 > observant=3 > balanced=2 > casual=1 > lax=0, Manhattan distance from homeCube to nearest staffed mosque asc, citizen.id asc).
 * - Capped at 24 PER staffed mosque (V3.384: the old total-only cap
 *   assigned 48 worshippers to one mosque while a second stood
 *   empty, breaking the per-mosque capacity the panel declares).
 * - Each attendee is assigned to his nearest staffed mosque with a
 *   free place (tie-break by mosque cube.id); overflow walks to the
 *   next nearest mosque instead of overfilling the first.
 */
export function selectPrayerAttendees(
  state: ScheduleStateView & { citizens: Citizen[] },
  staffedMosques: Cube[],
  precomputedStaffedSlots?: Set<string>,
  prayerKey?: PrayerKey,
  prayerMinuteOfDay?: number
): PrayerAttendeeAssignment[] {
  if (staffedMosques.length === 0) return [];

  // V3.548: judge the schedule phase at the prayer minute, not at
  // the tick's landing clock. A closed/background catch-up jump
  // crossing fajr (03:45) and landing after 05:00 read
  // home_morning/commute for everyone, selected zero worshippers
  // and logged attendance 0 (Instinct V3.538 fajr day195) — the
  // V3.520 fajr-wake rule never saw sleep. Same for isha landing
  // in sleep hours.
  const phaseState =
    typeof prayerMinuteOfDay === 'number' &&
    Number.isFinite(prayerMinuteOfDay)
      ? {
          ...state,
          clock: {
            ...state.clock,
            totalGameSeconds:
              (((Math.floor(prayerMinuteOfDay) -
                CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY / 60) %
                CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) +
                CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) %
              CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY *
              60,
          },
        }
      : state;

  const capacity = staffedMosques.length * MOSQUE_CAPACITY_PER_BUILDING;
  const staffedSlots =
    precomputedStaffedSlots ??
    computeStaffing(state.cubes, state.population, state.citizens).staffedSlots;

  const workingIds = workingCitizenIds(state.cubes, state.citizens, state.totalMonths);
  const candidates: Array<{
    citizenId: number;
    mosquesByDistance: Array<{
      id: number; slot: SlotIndex; dist: number;
    }>;
    pietyRank: number;
    dist: number;
  }> = [];

  for (let i = 0; i < state.citizens.length; i++) {
    const cit = state.citizens[i];
    if (cit.inCamp) continue;
    const age = ageYears(cit, state.totalMonths);
    if (age < 14) continue;

    const phase = getSchedulePhase(cit, phaseState, staffedSlots, workingIds);
    // V3.520: fajr (03:35-05:20) falls inside sleep 22:00-05:00;
    // worshippers wake for fajr, other prayers keep the phase rule.
    if (phase !== 'working' && phase !== 'evening' &&
        !(prayerKey === 'fajr' && phase === 'sleep')) continue;

    const homeCube = prayerAnchorCube(state.cubes, cit);
    const ranked = staffedMosques
      .flatMap((mq) => {
        const slot = staffedMosqueSlot(mq, staffedSlots);
        return slot === null ? [] : [{
          id: mq.id,
          slot,
          dist: homeCube
            ? manhattanDistance(homeCube, mq)
            : Number.MAX_SAFE_INTEGER,
        }];
      })
      .sort((a, b) => a.dist - b.dist || a.id - b.id);

    candidates.push({
      citizenId: cit.id,
      mosquesByDistance: ranked,
      pietyRank: pietyRankOf(cit.traits?.piety),
      dist: ranked[0]?.dist ?? Number.MAX_SAFE_INTEGER,
    });
  }

  candidates.sort((a, b) => {
    if (a.pietyRank !== b.pietyRank) return b.pietyRank - a.pietyRank;
    if (a.dist !== b.dist) return a.dist - b.dist;
    return a.citizenId - b.citizenId;
  });

  const placesLeft = new Map<number, number>(
    staffedMosques.map((m) => [m.id, MOSQUE_CAPACITY_PER_BUILDING])
  );
  const out: PrayerAttendeeAssignment[] = [];
  for (const c of candidates) {
    if (out.length >= capacity) break;
    const mosque = c.mosquesByDistance.find(
      (m) => (placesLeft.get(m.id) ?? 0) > 0
    );
    if (mosque === undefined) continue;
    placesLeft.set(mosque.id, (placesLeft.get(mosque.id) ?? 0) - 1);
    out.push({
      citizenId: c.citizenId,
      mosqueCubeId: mosque.id,
      mosqueSlot: mosque.slot,
    });
  }
  return out;
}

export function appendPrayerLog(
  log: PrayerLogEntry[],
  entry: PrayerLogEntry
): PrayerLogEntry[] {
  const safeAttendance = Math.max(0, Math.floor(entry.attendance));
  const next = [
    ...log,
    {
      day: Math.max(1, Math.trunc(entry.day)),
      key: entry.key,
      attendance: safeAttendance,
    },
  ];
  return next.length > PRAYER_LOG_CAP
    ? next.slice(next.length - PRAYER_LOG_CAP)
    : next;
}

export function sanitizePrayerLogOnHydrate(raw: unknown): PrayerLogEntry[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const valid: PrayerLogEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PrayerLogEntry>;
    if (typeof rec.key !== 'string' || !VALID_PRAYER_KEYS.has(rec.key)) {
      continue;
    }
    const day =
      typeof rec.day === 'number' && Number.isFinite(rec.day)
        ? Math.max(1, Math.trunc(rec.day))
        : 1;
    const attendance =
      typeof rec.attendance === 'number' && Number.isFinite(rec.attendance)
        ? Math.max(0, Math.floor(rec.attendance))
        : 0;
    valid.push({ day, key: rec.key as PrayerKey, attendance });
  }
  return valid.length > PRAYER_LOG_CAP
    ? valid.slice(valid.length - PRAYER_LOG_CAP)
    : valid;
}

export function sanitizePrayerBonusPoolOnHydrate(
  raw: unknown
): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const cubeId = Number(k);
    if (!Number.isInteger(cubeId) || cubeId < 0) continue;
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const clamped = Math.max(0, Math.min(PRAYER_BONUS_POOL_MAX, v));
    if (clamped > 0) {
      out[cubeId] = clamped;
    }
  }
  return out;
}

export function sanitizeLastPrayerTriggerKeyOnHydrate(
  raw: unknown
): string | null {
  if (typeof raw !== 'string') return null;
  const match = /^(\d+):(fajr|dhuhr|asr|maghrib|isha)$/.exec(raw);
  if (!match) return null;
  return raw;
}

/**
 * V3.461: a pending prayer session revives across a reload only
 * against reality — its trigger key is the one already fired and
 * saved beside it, every attendee is a real citizen walking to a
 * real player mosque (capacity per building), completions are a
 * subset of attendees, and the deadline never stretches past the
 * session window. Anything else invents no attendance.
 */
export function sanitizeActivePrayerOnHydrate(
  raw: unknown,
  citizens: Citizen[],
  cubes: Cube[],
  lastPrayerTriggerKey: string | null
): ActivePrayerSession | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Partial<ActivePrayerSession>;
  if (rec.logged !== false) return null;
  if (typeof rec.key !== 'string' || !VALID_PRAYER_KEYS.has(rec.key)) {
    return null;
  }
  const key = rec.key as PrayerKey;
  if (
    typeof rec.id !== 'number' || !Number.isInteger(rec.id) || rec.id < 1 ||
    typeof rec.day !== 'number' || !Number.isInteger(rec.day) || rec.day < 1 ||
    typeof rec.triggerAbsMinute !== 'number' ||
    !Number.isFinite(rec.triggerAbsMinute) || rec.triggerAbsMinute < 0 ||
    typeof rec.deadlineAbsMinute !== 'number' ||
    !Number.isFinite(rec.deadlineAbsMinute)
  ) {
    return null;
  }
  if (lastPrayerTriggerKey !== makePrayerTriggerKey(rec.day, key)) {
    return null;
  }
  const triggerAbsMinute = Math.floor(rec.triggerAbsMinute);
  const deadlineAbsMinute = Math.min(
    Math.floor(rec.deadlineAbsMinute),
    triggerAbsMinute + PRAYER_SESSION_MAX_MINUTES
  );
  if (deadlineAbsMinute <= triggerAbsMinute) return null;
  if (!Array.isArray(rec.attendees) || rec.attendees.length === 0) {
    return null;
  }
  const citizenIds = new Set(citizens.map((c) => c.id));
  const mosqueCubeById = new Map(
    cubes
      .filter(
        (c) =>
          c.owner === 'player' &&
          (c.themeId === 'mosque' || c.secondThemeId === 'mosque')
      )
      .map((c) => [c.id, c])
  );
  const attendees: ActivePrayerSession['attendees'] = [];
  const seen = new Set<number>();
  const perMosque = new Map<number, number>();
  for (const item of rec.attendees) {
    if (!item || typeof item !== 'object') return null;
    const { citizenId, mosqueCubeId, mosqueSlot } = item as {
      citizenId?: unknown; mosqueCubeId?: unknown;
      mosqueSlot?: unknown;
    };
    // V3.2684: the booked slot is part of the
    // session's identity — a session without it
    // (old save shape) or naming a slot that holds
    // no mosque is rejected whole, never repaired
    // by falling back to the cube's other slot.
    const mosqueCube = typeof mosqueCubeId === 'number'
      ? mosqueCubeById.get(mosqueCubeId) : undefined;
    if (
      typeof citizenId !== 'number' || !citizenIds.has(citizenId) ||
      typeof mosqueCubeId !== 'number' || !mosqueCube ||
      (mosqueSlot !== 0 && mosqueSlot !== 1) ||
      (mosqueSlot === 0
        ? mosqueCube.themeId !== 'mosque'
        : mosqueCube.secondThemeId !== 'mosque') ||
      seen.has(citizenId)
    ) {
      return null;
    }
    const count = (perMosque.get(mosqueCubeId) ?? 0) + 1;
    if (count > MOSQUE_CAPACITY_PER_BUILDING) return null;
    perMosque.set(mosqueCubeId, count);
    seen.add(citizenId);
    attendees.push({ citizenId, mosqueCubeId, mosqueSlot });
  }
  if (!Array.isArray(rec.completedCitizenIds)) return null;
  const completedCitizenIds: number[] = [];
  for (const id of rec.completedCitizenIds) {
    if (typeof id !== 'number' || !seen.has(id)) return null;
    if (!completedCitizenIds.includes(id)) completedCitizenIds.push(id);
  }
  return {
    id: rec.id,
    day: rec.day,
    key,
    nameAr: PRAYER_NAMES_AR[key],
    triggerAbsMinute,
    deadlineAbsMinute,
    attendees,
    completedCitizenIds,
    logged: false,
  };
}
