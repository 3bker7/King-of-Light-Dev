// V3.335 — mosque prayer/satisfaction/existence honesty: one view
// over today's prayer times, the active session, the kingdom log
// and the daily-life breakdown. The +30 is an existence effect of
// one standing mosque (no stacking, degraded grants nothing, the
// capped total can shrink its real marginal worth); attendance
// adds no satisfaction points, only a memory and a 60-minute buff
// worth up to +28% production by buffed-worker share; selection
// is age/phase/piety/distance capped at 24 per standing mosque
// and selected is not completed. Defects fixed: a degraded mosque
// still received worshippers, the last-prayer line sold the
// kingdom-wide log as this mosque's attendance with no day, and
// after Isha today's Fajr was highlighted as the next prayer.
// No numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import {
  getStaffedMosqueCubes,
  MOSQUE_CAPACITY_PER_BUILDING,
  PRAYER_BUFF_DURATION_MINUTES,
  PRAYER_EFFICIENCY_BONUS,
  selectPrayerAttendees,
} from '../src/game/prayer';
import { ENTERTAINMENT_MOSQUE_BONUS } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ThemeId } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.335 (${GAME_VERSION})`);
ok(ENTERTAINMENT_MOSQUE_BONUS === 30 && MOSQUE_CAPACITY_PER_BUILDING === 24 &&
  PRAYER_BUFF_DURATION_MINUTES === 60 && PRAYER_EFFICIENCY_BONUS === 0.28,
  'mosque numbers unchanged');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const emptyPlayer = fresh.cubes.filter(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
);

// Founding mosque: standing, existence worth its full 30 today.
const view = mosquePrayerSatisfactionExistenceView(fresh, mosque.id, 0);
ok(view.titleAr === 'المسجد — صلاة ورضا ووجود' && view.isMosque &&
  view.standingHere && view.mosqueCubes === 1 && view.standingMosques === 1 &&
  view.capacity === 24 && view.existenceActive &&
  view.existenceMarginal === 30 && view.dailyLifeScore === 45,
  'founding mosque reads live', view);
ok(view.nextPrayerKey === 'dhuhr' && !view.nextPrayerTomorrow &&
  view.linesAr.join(' ').includes('النقاط للوجود، مش لعدد الحضور') &&
  view.linesAr.join(' ').includes('المختار مش معناه حضر') &&
  view.linesAr.join(' ').includes('الحضور ما بيزودش رضا مباشرة'),
  'existence-not-attendance and selected-not-completed declared');

// A second standing mosque adds capacity, never a second +30.
const twoMosques: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyPlayer[0].id ? { ...c, themeId: 'mosque' as const } : c
  ),
};
const twoView = mosquePrayerSatisfactionExistenceView(twoMosques, mosque.id, 0);
ok(twoView.mosqueCubes === 2 && twoView.capacity === 48 &&
  twoView.existenceMarginal === 30,
  'second mosque: capacity doubles, existence points do not stack', twoView);

// Capped daily life: the real marginal worth shrinks below 30.
const house = fresh.cubes.find((c) => c.themeId === 'house')!;
const seaNeighbor = fresh.cubes.find(
  (c) => Math.abs(c.row - house.row) + Math.abs(c.col - house.col) === 1
)!;
const cappedThemes: ThemeId[] = ['theater', 'cafe', 'restaurant'];
const cappedHosts = fresh.cubes.filter(
  (c) => c.owner === 'player' && c.id !== mosque.id && c.id !== seaNeighbor.id && !c.secondThemeId
);
const capped: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => {
    if (c.id === seaNeighbor.id) return { ...c, owner: 'player' as const, themeId: 'sea' as const, secondThemeId: null };
    const idx = cappedHosts.findIndex((e) => e.id === c.id);
    if (idx >= 0 && idx < cappedThemes.length) return { ...c, secondThemeId: cappedThemes[idx] };
    return c;
  }),
};
const cappedView = mosquePrayerSatisfactionExistenceView(capped, mosque.id, 0);
ok(cappedView.dailyLifeScore === 100 && cappedView.existenceMarginal === 5 &&
  cappedView.linesAr.join(' ').includes('قيمتها الفعلية دلوقتي +5'),
  'capped daily life declares the real marginal worth', cappedView);

// Degraded mosque: no existence points, no worshippers (defect fix).
const degraded: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === mosque.id ? { ...c, degraded: true } : c
  ),
};
const degradedView = mosquePrayerSatisfactionExistenceView(degraded, mosque.id, 0);
ok(!degradedView.standingHere && degradedView.standingMosques === 0 &&
  degradedView.degradedMosques === 1 && degradedView.capacity === 0 &&
  !degradedView.existenceActive && degradedView.existenceMarginal === 0,
  'degraded mosque grants nothing', degradedView);
ok(getStaffedMosqueCubes(degraded.cubes, degraded.population, degraded.citizens).length === 0,
  'degraded mosque receives no worshippers');
ok(getStaffedMosqueCubes(fresh.cubes, fresh.population, fresh.citizens).length === 1,
  'standing mosque receives worshippers');

// Selection is real and bounded: adults in working phase only here.
const staffed = getStaffedMosqueCubes(fresh.cubes, fresh.population, fresh.citizens);
const selected = selectPrayerAttendees(
  { clock: fresh.clock, cubes: fresh.cubes, totalMonths: fresh.totalMonths,
    population: fresh.population, citizens: fresh.citizens },
  staffed
);
ok(selected.length > 0 && selected.length <= MOSQUE_CAPACITY_PER_BUILDING &&
  selected.every((a) => a.mosqueCubeId === mosque.id),
  'selection bounded by mosque capacity', selected);
ok(selected[0].citizenId === 7, 'most pious citizen selected first', selected);

// After Isha the next prayer is tomorrow's Fajr, not today's.
const night: GameState = {
  ...fresh,
  clock: { secondsOfDay: 23 * 3600, totalGameSeconds: 15 * 3600 },
};
const nightView = mosquePrayerSatisfactionExistenceView(night, mosque.id, 0);
ok(nightView.nextPrayerKey === 'fajr' && nightView.nextPrayerTomorrow &&
  nightView.nextPrayerMinutesUntil === 380 &&
  nightView.linesAr.join(' ').includes('الفجر بكرة'),
  'after Isha, next prayer is tomorrow Fajr', nightView);

// Active session + kingdom log + buffed citizens read live.
const active: GameState = {
  ...fresh,
  activePrayer: {
    id: 99, day: fresh.day, key: 'dhuhr', nameAr: 'الظهر',
    triggerAbsMinute: 720, deadlineAbsMinute: 725,
    attendees: [
      { citizenId: 7, mosqueCubeId: mosque.id, mosqueSlot: 0 },
      { citizenId: 6, mosqueCubeId: emptyPlayer[0].id, mosqueSlot: 0 },
    ],
    completedCitizenIds: [7], logged: false,
  },
  prayerLog: [{ day: 3, key: 'asr', attendance: 4 }],
  citizens: fresh.citizens.map((c) =>
    c.id === 7 ? { ...c, prayerBuffUntil: 10_000 } : c
  ),
};
const activeView = mosquePrayerSatisfactionExistenceView(active, mosque.id, 0);
ok(activeView.activeSelected === 2 && activeView.activeCompleted === 1 &&
  activeView.activeSelectedHere === 1 && activeView.activeCompletedHere === 1 &&
  activeView.buffedCitizens === 1 &&
  activeView.lastPrayerDay === 3 && activeView.lastPrayerAttendance === 4 &&
  activeView.linesAr.join(' ').includes('ده رقم المملكة كلها'),
  'session, kingdom log and buff read live', activeView);

// Real engine: completing a prayer writes buff + memory + log.
const completed = gameReducer(active, {
  type: 'PRAYER_CITIZEN_COMPLETED', sessionId: 99, citizenId: 6,
});
const citizen6 = completed.citizens.find((c) => c.id === 6)!;
ok(completed.activePrayer === null &&
  completed.prayerLog[completed.prayerLog.length - 1].attendance === 2 &&
  (citizen6.prayerBuffUntil ?? 0) > 0 &&
  citizen6.memories.some((m) => m.kind === 'prayer_attended'),
  'completion writes buff, memory and kingdom log',
  { log: completed.prayerLog, buff: citizen6.prayerBuffUntil });

// Real engine: crossing Dhuhr selects worshippers and banners it.
let crossing: GameState = {
  ...fresh,
  clock: { secondsOfDay: 719 * 60, totalGameSeconds: (719 - 480) * 60 },
  lastPrayerTriggerKey: null,
};
for (let i = 0; i < 4 && !crossing.prayerBanner; i += 1) {
  crossing = gameReducer(crossing, { type: 'TICK' });
}
ok(crossing.prayerBanner?.key === 'dhuhr' &&
  (crossing.prayerBanner?.selectedCount ?? 0) > 0 &&
  crossing.activePrayer !== null,
  'crossing Dhuhr starts a real session', crossing.prayerBanner);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = mosquePrayerSatisfactionExistenceView(sim, mosque.id, 0);
ok(sim.population === sim.citizens.length && simView.linesAr.length >= 7 &&
  sim.satisfaction === 92,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length, satisfaction: sim.satisfaction });

// Wiring: inspector reads the one view; kingdom log named with its
// day; tomorrow Fajr never highlighted as today's.
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('mosquePrayerSatisfactionExistenceView(gameState, cube.id, slot)') &&
  inspector.includes('mosqueView.titleAr') &&
  inspector.includes('mosqueView.linesAr.map') &&
  inspector.includes('آخر صلاة مسجلة في المملكة') &&
  inspector.includes('مش فجر النهارده') &&
  inspector.includes('p.minute > minuteOfDayOf(gameState.clock)') &&
  inspector.includes('p.minute > minuteOfDayOf(state.clock)'),
  'inspector reads the one view with honest log and next-prayer lines');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3335 mosque prayer/satisfaction/existence: all ok');
