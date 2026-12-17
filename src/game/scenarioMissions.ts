// S2 — the mission ENGINE for chapter one's five missions
// (spec: scenario-first-missions-2026-12-05 §2–§3).
//
// Every mission is triggered from REAL game state and proven from
// the game's own records — never from player self-report:
//   founding «ابنِ قريتك»          — the village-identity event itself
//                                    (state.level reaching 2, the same
//                                    event that unlocks the King's Coin)
//   roofs    «سقف فوق رأس الجميع»  — the nightly residence facts:
//                                    resident citizens with no home
//   fed      «شبعانين»             — the food channel's monthly record
//                                    (unmet need + shortage causes)
//   work     «شغل للجميع»          — the labor-office definition
//                                    (م4) with wages actually PAID,
//                                    never paper-due (the phase-3
//                                    paid-wages-only lesson)
//   market   «سوق حي»              — the insolvency machine's daily
//                                    record for the first licensed
//                                    private business, with zero
//                                    king→business transfers
//
// Failure is a WINDOW RESET and nothing else — no mission ever
// punishes (the catalogue's locked rule). A completion enqueues
// exactly 1 coin into the fund's FIFO queue at the price locked
// at ACTIVATION (the spec's acceptance moment); the fund pays it
// only from its real balance, through kingsCoin's conversion law.
//
// Granularity note (recorded in the build report): the food and
// labor ledgers are monthly in the live game, so «fed» and «work»
// advance in whole clean months (30 window-days at once) while
// «roofs» and «market» advance nightly from the daily records the
// game actually keeps. The 30-consecutive-days semantics are
// preserved at the granularity of each named ledger.
import { ageYears } from './citizens';
import { workingCitizenIds } from './workerCounts';
import type { Citizen, Cube } from './types';
import { enqueueMissionPayment, PRICE_ANCHOR_SILVER, PRICE_MAX_SILVER } from './kingsCoin';
import { sanitizeScenarioFundLinesOnHydrate } from './scenarioFund';
import type {
  KingsCoinState,
  ScenarioMissionId,
  ScenarioMissionProgress,
  ScenarioMissionStatus,
  ScenarioState,
} from './types';

/** Every chapter-one mission pays exactly 1 coin (100 hundredths). */
export const MISSION_REWARD_CENTS = 100;
/** The window every duration mission must hold, in game days. */
export const MISSION_WINDOW_DAYS = 30;

export const SCENARIO_MISSION_IDS: readonly ScenarioMissionId[] = [
  'founding',
  'roofs',
  'fed',
  'work',
  'market',
];

export const MISSION_LABELS_AR: Record<ScenarioMissionId, string> = {
  founding: 'ابنِ قريتك',
  roofs: 'سقف فوق رأس الجميع',
  fed: 'شبعانين',
  work: 'شغل للجميع',
  market: 'سوق حي',
};

const MISSION_STATUSES: readonly ScenarioMissionStatus[] = ['locked', 'active', 'completed', 'paid'];

function lockedProgress(): ScenarioMissionProgress {
  return { status: 'locked', windowDays: 0, lockedPriceSilver: 0 };
}

export function createScenarioState(): ScenarioState {
  return {
    fundLines: [],
    nextLineSeq: 1,
    missions: {
      // The founding mission is offered from genesis; its reward
      // price is the anchor because no coin trades before the
      // village stands (the coin itself is still locked).
      founding: { status: 'active', windowDays: 0, lockedPriceSilver: PRICE_ANCHOR_SILVER },
      roofs: lockedProgress(),
      fed: lockedProgress(),
      work: lockedProgress(),
      market: lockedProgress(),
    },
    marketCubeId: null,
    lastObservedDay: 0,
  };
}

// ── Fact shapes (measured by the wiring from real state) ─────────

export interface ScenarioDayFacts {
  /** Absolute game day being observed. */
  day: number;
  totalMonths: number;
  /** state.level — 2 means the village stands. */
  level: number;
  /** Resident citizens with no standing shelter tonight
   * (countHomelessResidents: standing house/hotel, V3.704 law;
   * arrival-camp residents excluded — not residents yet). */
  homelessResidents: number;
  /** The first licensed private business and tonight's solvency
   * record for it, or null when no licensed business exists. */
  business: { cubeId: number; solvent: boolean } | null;
  /** Silver the king transferred into the tracked business today
   * (0 while no crown-transfer record per business exists — the
   * guard is armed and proven in the suite; see the build report). */
  kingTransferToBusinessSilver: number;
}

/** V3.711: roofs-mission homeless count reads the standing shelter
 * (V3.704 law), not raw homeCubeId — a standing-hotel tenant is
 * lodged and must not reset «سقف فوق رأس الجميع», a degraded hotel
 * roofs nobody (V3.557), a stale home id on a plot with no house
 * (or a foreign house) is roofless, degraded-house residents keep
 * their home (V3.600). Arrival-camp residents are not residents
 * yet and stay excluded. Law inlined like conversations.ts to
 * avoid an import cycle through houses.ts. */
export function countHomelessResidents(
  citizens: readonly Citizen[],
  cubes: readonly Cube[]
): number {
  const cubeById = new Map(cubes.map((c) => [c.id, c]));
  let homeless = 0;
  for (const citizen of citizens) {
    if (citizen.inCamp) continue;
    const home = citizen.homeCubeId != null
      ? cubeById.get(citizen.homeCubeId) : undefined;
    if (
      home?.owner === 'player' &&
      (home.themeId === 'house' || home.secondThemeId === 'house')
    ) continue;
    const hotel = citizen.hotelCubeId != null
      ? cubeById.get(citizen.hotelCubeId) : undefined;
    if (
      hotel?.owner === 'player' && !hotel.degraded &&
      (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
    ) continue;
    homeless++;
  }
  return homeless;
}

export interface ScenarioMonthFacts {
  totalMonths: number;
  /** state.level — 2 means the village stands. */
  level: number;
  /** The food channel's month was fully clean: zero unmet food
   * need and no recorded shortage cause. */
  foodClean: boolean;
  /** Able-bodied citizens seeking work with no seat (labor-office
   * definition, م4). */
  ableUnemployed: number;
  /** Every filled seat's wage was actually PAID this month: the
   * payroll settled in full and no arrears remain. */
  wagesFullyPaid: boolean;
}

/** V3.635: able-bodied unemployed by the labor-office definition
 * (م4) — CV filed, no royal seat, no private employer, age
 * 18–55 by the game's age law (totalMonths - birthMonth, NO
 * /12: the monthly wiring divided by 12, so a real 30-year-old
 * read as 2.5 and the work mission's month always read clean).
 * V3.668: with the cubes supplied, "no seat" means no registered
 * working seat (workingCitizenIds, V3.611) — a fake-employer,
 * crown-on-private, private-second-slot, owner-as-own-employee,
 * owner's-wife or dead-employer record, or a seat in a degraded
 * stopped workplace, no longer hides a CV holder from the work
 * mission. Without cubes (legacy callers) the raw record check
 * stands. */
export function countAbleUnemployed(
  citizens: readonly {
    id?: number;
    birthMonth: number;
    cvFiled?: boolean;
    jobCubeId?: number | null;
    employerId?: number | null;
  }[],
  totalMonths: number,
  cubes?: readonly Cube[]
): number {
  const working = cubes
    ? workingCitizenIds(cubes, citizens as readonly Citizen[], totalMonths)
    : null;
  let n = 0;
  for (const c of citizens) {
    const age = ageYears(c, totalMonths);
    const seated = working
      ? typeof c.id === 'number' && working.has(c.id)
      : c.jobCubeId != null || c.employerId != null;
    if (age >= 18 && age < 56 && c.cvFiled === true && !seated) {
      n++;
    }
  }
  return n;
}

export interface ScenarioObservation {
  scenario: ScenarioState;
  coin: KingsCoinState;
  /** Missions completed by THIS observation. */
  completed: ScenarioMissionId[];
}

function activate(
  progress: ScenarioMissionProgress,
  priceSilver: number
): ScenarioMissionProgress {
  if (progress.status !== 'locked') return progress;
  return { status: 'active', windowDays: 0, lockedPriceSilver: Math.max(0, Math.floor(priceSilver) || 0) };
}

function completeMission(
  scn: ScenarioState,
  coin: KingsCoinState,
  id: ScenarioMissionId,
  totalMonths: number
): { scn: ScenarioState; coin: KingsCoinState } {
  const progress = scn.missions[id];
  if (progress.status !== 'active') return { scn, coin };
  const paymentId = `kc-pay-${coin.nextPaymentSeq}`;
  const nextCoin = enqueueMissionPayment(
    coin,
    MISSION_REWARD_CENTS,
    MISSION_LABELS_AR[id],
    id === 'founding',
    progress.lockedPriceSilver > 0 ? progress.lockedPriceSilver : undefined
  );
  const enqueued = nextCoin !== coin;
  const done: ScenarioMissionProgress = {
    ...progress,
    status: 'completed',
    completedMonth: totalMonths,
    ...(enqueued ? { paymentId } : {}),
  };
  return {
    scn: { ...scn, missions: { ...scn.missions, [id]: done } },
    coin: nextCoin,
  };
}

/** The village-standing event: completes the founding mission and
 * offers roofs/fed/work at today's price. Idempotent — missions
 * already past 'locked'/'active' are untouched. */
function applyVillageStanding(
  scn: ScenarioState,
  coin: KingsCoinState,
  totalMonths: number,
  completed: ScenarioMissionId[]
): { scn: ScenarioState; coin: KingsCoinState } {
  let out = { scn, coin };
  if (out.scn.missions.founding.status === 'active') {
    out = completeMission(out.scn, out.coin, 'founding', totalMonths);
    if (out.scn.missions.founding.status === 'completed') completed.push('founding');
  }
  const price = out.coin.priceSilver;
  const missions = { ...out.scn.missions };
  let changed = false;
  for (const id of ['roofs', 'fed', 'work'] as const) {
    const next = activate(missions[id], price);
    if (next !== missions[id]) {
      missions[id] = next;
      changed = true;
    }
  }
  if (changed) out = { scn: { ...out.scn, missions }, coin: out.coin };
  return out;
}

/** Observe one game day (nightly facts). Idempotent per day: a
 * day at or before lastObservedDay changes nothing. V3.481: a
 * stamp past tonight is impossible (honest writers stamp the
 * day just observed), so it never freezes observation — the
 * real day observes and restamps. */
export function observeScenarioDay(
  scn: ScenarioState,
  coin: KingsCoinState,
  facts: ScenarioDayFacts
): ScenarioObservation {
  // Only the same day already observed is a no-op; an older
  // stamp observes tonight, a future stamp is impossible and
  // also observes tonight (never a permanent freeze).
  if (scn.lastObservedDay === facts.day) {
    return { scenario: scn, coin, completed: [] };
  }
  const completed: ScenarioMissionId[] = [];
  let cur = { scn, coin };
  if (facts.level >= 2) {
    cur = applyVillageStanding(cur.scn, cur.coin, facts.totalMonths, completed);
  }
  let missions = cur.scn.missions;
  let marketCubeId = cur.scn.marketCubeId;

  // roofs: tonight's residence fact.
  const roofs = missions.roofs;
  if (roofs.status === 'active') {
    const windowDays = facts.homelessResidents === 0 ? roofs.windowDays + 1 : 0;
    if (windowDays !== roofs.windowDays) {
      missions = { ...missions, roofs: { ...roofs, windowDays } };
    }
  }

  // market: the first licensed business's solvency record.
  const market = missions.market;
  if (market.status === 'locked' && facts.business) {
    const clean =
      facts.business.solvent && facts.kingTransferToBusinessSilver <= 0;
    missions = {
      ...missions,
      market: {
        status: 'active',
        windowDays: clean ? 1 : 0,
        lockedPriceSilver: Math.max(0, Math.floor(cur.coin.priceSilver) || 0),
      },
    };
    marketCubeId = facts.business.cubeId;
  } else if (market.status === 'active') {
    if (!facts.business) {
      // The tracked business is gone (or none is licensed): the
      // mission retargets to the next licensed business.
      if (marketCubeId !== null || market.windowDays !== 0) {
        missions = { ...missions, market: { ...market, windowDays: 0 } };
        marketCubeId = null;
      }
    } else {
      const clean =
        facts.business.solvent && facts.kingTransferToBusinessSilver <= 0;
      if (facts.business.cubeId !== marketCubeId) {
        marketCubeId = facts.business.cubeId;
        missions = { ...missions, market: { ...market, windowDays: clean ? 1 : 0 } };
      } else {
        const windowDays = clean ? market.windowDays + 1 : 0;
        if (windowDays !== market.windowDays) {
          missions = { ...missions, market: { ...market, windowDays } };
        }
      }
    }
  }

  let nextScn: ScenarioState = { ...cur.scn, missions, marketCubeId, lastObservedDay: facts.day };
  let nextCoin = cur.coin;

  // Window completions (roofs, then market).
  for (const id of ['roofs', 'market'] as const) {
    const p = nextScn.missions[id];
    if (p.status === 'active' && p.windowDays >= MISSION_WINDOW_DAYS) {
      const out = completeMission(nextScn, nextCoin, id, facts.totalMonths);
      nextScn = out.scn;
      nextCoin = out.coin;
      if (nextScn.missions[id].status === 'completed') completed.push(id);
    }
  }
  return { scenario: nextScn, coin: nextCoin, completed };
}

/** Observe one closed month (the food and labor ledgers are
 * monthly). A clean month advances its missions' windows by the
 * full 30 days; a dirty month resets them. */
export function observeScenarioMonth(
  scn: ScenarioState,
  coin: KingsCoinState,
  facts: ScenarioMonthFacts
): ScenarioObservation {
  const completed: ScenarioMissionId[] = [];
  let cur = { scn, coin };
  if (facts.level >= 2) {
    cur = applyVillageStanding(cur.scn, cur.coin, facts.totalMonths, completed);
  }
  let missions = cur.scn.missions;

  const fed = missions.fed;
  if (fed.status === 'active') {
    const windowDays = facts.foodClean ? fed.windowDays + MISSION_WINDOW_DAYS : 0;
    if (windowDays !== fed.windowDays) {
      missions = { ...missions, fed: { ...fed, windowDays } };
    }
  }
  const work = missions.work;
  if (work.status === 'active') {
    const clean = facts.ableUnemployed === 0 && facts.wagesFullyPaid;
    const windowDays = clean ? work.windowDays + MISSION_WINDOW_DAYS : 0;
    if (windowDays !== work.windowDays) {
      missions = { ...missions, work: { ...work, windowDays } };
    }
  }

  let nextScn: ScenarioState = { ...cur.scn, missions };
  let nextCoin = cur.coin;
  for (const id of ['fed', 'work'] as const) {
    const p = nextScn.missions[id];
    if (p.status === 'active' && p.windowDays >= MISSION_WINDOW_DAYS) {
      const out = completeMission(nextScn, nextCoin, id, facts.totalMonths);
      nextScn = out.scn;
      nextCoin = out.coin;
      if (nextScn.missions[id].status === 'completed') completed.push(id);
    }
  }
  return { scenario: nextScn, coin: nextCoin, completed };
}

/** After a conversion: a completed mission whose queue entry is
 * gone has been paid (fully — kingsCoin's queue only drops an
 * entry when it settles in full). */
export function markMissionsPaid(scn: ScenarioState, coin: KingsCoinState): ScenarioState {
  const queued = new Set(coin.missionQueue.map((q) => q.id));
  let missions = scn.missions;
  let changed = false;
  for (const id of SCENARIO_MISSION_IDS) {
    const p = missions[id];
    if (p.status === 'completed' && p.paymentId && !queued.has(p.paymentId)) {
      if (!changed) {
        missions = { ...missions };
        changed = true;
      }
      missions[id] = { ...p, status: 'paid' };
    }
  }
  return changed ? { ...scn, missions } : scn;
}

/** paymentId -> missionId, for the fund book's payout lines. */
export function missionIdByPaymentId(
  scn: ScenarioState
): ReadonlyMap<string, ScenarioMissionId> {
  const map = new Map<string, ScenarioMissionId>();
  for (const id of SCENARIO_MISSION_IDS) {
    const pid = scn.missions[id].paymentId;
    if (pid) map.set(pid, id);
  }
  return map;
}

function sanitizeProgress(raw: unknown): ScenarioMissionProgress {
  if (!raw || typeof raw !== 'object') return lockedProgress();
  const e = raw as Record<string, unknown>;
  const status = e.status;
  if (typeof status !== 'string' || !MISSION_STATUSES.includes(status as ScenarioMissionStatus)) {
    return lockedProgress();
  }
  const out: ScenarioMissionProgress = {
    status: status as ScenarioMissionStatus,
    windowDays:
      typeof e.windowDays === 'number' && Number.isFinite(e.windowDays)
        ? Math.min(MISSION_WINDOW_DAYS, Math.max(0, Math.floor(e.windowDays)))
        : 0,
    lockedPriceSilver:
      typeof e.lockedPriceSilver === 'number' && Number.isFinite(e.lockedPriceSilver)
        ? Math.min(PRICE_MAX_SILVER, Math.max(0, Math.floor(e.lockedPriceSilver)))
        : 0,
  };
  if (typeof e.paymentId === 'string') out.paymentId = e.paymentId;
  if (typeof e.completedMonth === 'number' && Number.isFinite(e.completedMonth)) {
    out.completedMonth = Math.max(0, Math.floor(e.completedMonth));
  }
  return out;
}

/** Hydrate: rebuild a trustworthy ScenarioState from stored data —
 * valid progress survives, malformed progress is rebuilt locked,
 * the book is re-sequenced by the fund sanitizer. V3.481: when
 * the saved day is known, an observed-day stamp past it is
 * impossible and drops to never-observed (0), never clamped. */
export function sanitizeScenarioStateOnHydrate(
  raw: unknown,
  savedDay?: number
): ScenarioState {
  const fresh = createScenarioState();
  if (!raw || typeof raw !== 'object') return fresh;
  const e = raw as Record<string, unknown>;
  const fundLines = sanitizeScenarioFundLinesOnHydrate(e.fundLines);
  const rawMissions =
    e.missions && typeof e.missions === 'object'
      ? (e.missions as Record<string, unknown>)
      : {};
  const missions = { ...fresh.missions };
  for (const id of SCENARIO_MISSION_IDS) {
    if (id in rawMissions) missions[id] = sanitizeProgress(rawMissions[id]);
  }
  return {
    fundLines,
    nextLineSeq: fundLines.length + 1,
    missions,
    marketCubeId:
      typeof e.marketCubeId === 'number' && Number.isFinite(e.marketCubeId)
        ? Math.floor(e.marketCubeId)
        : null,
    lastObservedDay: (() => {
      if (typeof e.lastObservedDay !== 'number' || !Number.isFinite(e.lastObservedDay)) return 0;
      const day = Math.max(0, Math.floor(e.lastObservedDay));
      if (
        typeof savedDay === 'number' && Number.isFinite(savedDay) &&
        day > Math.max(0, Math.floor(savedDay))
      ) return 0;
      return day;
    })(),
  };
}
