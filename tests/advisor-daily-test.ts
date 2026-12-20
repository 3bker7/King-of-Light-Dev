// Noor Al-Shaab — Advisor DAILY SECRETARY verification harness
// (owner ruling 2026-12-06 15:25: the Advisor works daily, like a
// secretary — what happened, what is missing, guidance).
// Run: bun tests/advisor-daily-test.ts
//
// TRUTH LAW: every briefing line must be derivable from real game
// state. The probe is failing-first: on pristine the import below
// fails (no daily secretary exists); on the branch every check passes.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import {
  computeDailyBriefing,
  countBuiltThemes,
  countUnreadDailyBriefings,
  deriveDailyBriefingFromRecords,
  ledgerEntriesForDay,
  parseDailyWageDayOfMonth,
  sanitizeAdvisorDaySnapshotOnHydrate,
  sanitizeDailyBriefingsOnHydrate,
  takeAdvisorDaySnapshot,
  type DailyBriefingInput,
} from '../src/game/advisor';
import { briefingLineRemedies, splitTextByRemedies } from '../src/game/remedies';
import type {
  DailyBriefing,
  GameState,
  LedgerEntry,
  MarketStoryEntry,
} from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NOW = 1_700_000_000_000;

function baseDailyInput(
  s: GameState,
  day: number,
  overrides: Partial<DailyBriefingInput> = {}
): DailyBriefingInput {
  return {
    day,
    snapshot: null,
    cubes: s.cubes,
    citizens: s.citizens,
    warehouse: s.warehouse,
    prices: s.prices,
    gold: s.gold,
    population: s.population,
    satisfaction: s.satisfaction,
    hungerFlag: false,
    taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth,
    ledger: [],
    marketStory: [],
    births: 0,
    arrivals: 0,
    emigrated: 0,
    villagesJoined: [],
    wagePaidGold: 0,
    wageDueGold: 0,
    wageWorkers: 0,
    monthPayrollPaid: 0,
    monthPayrollWorkers: 0,
    arrears: 0,
    bankLoans: [],
    inflationIndex: 100,
    pendingArrivals: 0,
    totalMonths: 1,
    chains: s.chains,
    peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
    salaryMode: s.salarySystem?.mode,
    minimumWageGold: s.minimumWageGold,
    ...overrides,
  };
}

function allLines(b: DailyBriefing) {
  return [...b.events, ...b.missing, ...b.guidance];
}

function firstEmptyOwned(s: GameState) {
  return s.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
  )!;
}

/** Fresh-kingdom shape (fixed V3.1267): the starting kingdom is now
 * built up — 11 of its 12 owned plots already carry a theme and
 * only ONE empty owned plot remains, so scenarios that build two or
 * three things in a day crashed on `undefined` before ever calling
 * the briefing. Claim neutral empty plots as player-owned in the
 * fixture copy (an expanded kingdom — a real data shape) until the
 * scenario has its plots; assertions are unchanged. */
function emptyBuildPlots(cubes: GameState['cubes'], n: number) {
  const plots = cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
  );
  for (const c of cubes) {
    if (plots.length >= n) break;
    if (
      c.owner === 'neutral' &&
      c.themeId === null &&
      !c.isRocky &&
      !c.isVillage
    ) {
      c.owner = 'player';
      plots.push(c);
    }
  }
  if (plots.length < n) {
    throw new Error(`fixture needs ${n} empty build plots, found ${plots.length}`);
  }
  return plots.slice(0, n);
}

/** Farm-spacing gate-fix (2026-12-07): the first empty owned plot
 * (119) breaks the widened 2.6 seam for a bakery, and 117/129
 * would trap the farm+sea pair. The intent is "the king built a
 * bakery", so scan owned empties through the real reducer until
 * one accepts (141 does). Returns state + cube so callers can
 * assert on the actual plot. */
function placeLawfulBakery(s: GameState): { s: GameState; cubeId: number } {
  // V3.1267: the fresh kingdom has ONE empty owned plot and it
  // refuses a bakery (spacing), so after owned empties, claim
  // neutral empty plots one at a time (an expanded kingdom) and
  // keep scanning through the real reducer until one accepts.
  const candidates = [
    ...s.cubes.filter(
      (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
    ),
    ...s.cubes.filter(
      (c) =>
        c.owner === 'neutral' && c.themeId === null && !c.isRocky && !c.isVillage
    ),
  ];
  for (const c of candidates) {
    const base =
      c.owner === 'player'
        ? s
        : {
            ...s,
            cubes: s.cubes.map((x) =>
              x.id === c.id ? { ...x, owner: 'player' as const } : x
            ),
          };
    const next = gameReducer(base, {
      type: 'PLACE_THEME',
      cubeId: c.id,
      themeId: 'bakery',
    });
    if (next.cubes[c.id].themeId === 'bakery') return { s: next, cubeId: c.id };
  }
  return { s, cubeId: firstEmptyOwned(s).id };
}

/** The fresh kingdom now starts WITH a bakery (second slot), and
 * its spacing rule refuses a second bakery on the sole empty plot.
 * Sections 9/10 test "the king built a bakery today", so start
 * from the same kingdom without that starting bakery. */
function withoutStartingBakery(s: GameState): GameState {
  return {
    ...s,
    cubes: s.cubes.map((c) =>
      c.themeId === 'bakery' || c.secondThemeId === 'bakery'
        ? {
            ...c,
            themeId: c.themeId === 'bakery' ? null : c.themeId,
            secondThemeId:
              c.secondThemeId === 'bakery' ? null : c.secondThemeId,
          }
        : c
    ),
  };
}

function crossMidnight(s: GameState): GameState {
  // Clock invariant (current shape): time-of-day is DERIVED from
  // totalGameSeconds with an 08:00 start, so setting secondsOfDay
  // alone no longer moves the clock. Advance totalGameSeconds to
  // 23:59:59 of the current day, then one tick wraps the day.
  const total = s.clock.totalGameSeconds;
  const cur = (8 * 3600 + total) % 86_400;
  const delta = (86_399 - cur + 86_400) % 86_400;
  const x = {
    ...s,
    clock: { secondsOfDay: 86_399, totalGameSeconds: total + delta },
  };
  return gameReducer(x, { type: 'TICK' });
}

/** Idle-line scenarios (V3.1267): the fresh kingdom now starts with
 * many workplaces, and the briefing names at most 3 idle places —
 * the scenario's workplace was pushed into the overflow line.
 * Clear every other player theme in the fixture copy so the named
 * workplace is the idle one under test; assertions unchanged. */
function isolateWorkplaces(
  cubes: GameState['cubes'],
  keepIds: ReadonlySet<number>
) {
  for (const c of cubes) {
    if (c.owner === 'player' && !keepIds.has(c.id)) {
      c.themeId = null;
      c.secondThemeId = null;
    }
  }
  return cubes;
}

// ---------- (0) Fresh state carries no daily fields (soak guard) ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  check(
    'fresh state has no daily briefings field (OFF soak hash untouched)',
    s.advisorDailyBriefings === undefined
  );
  check(
    'fresh state has no daily snapshot field (OFF soak hash untouched)',
    s.advisorDailySnapshot === undefined
  );
  const json = JSON.stringify(s);
  check(
    'serialized fresh state omits both daily keys',
    !json.includes('advisorDailyBriefings') && !json.includes('advisorDailySnapshot')
  );
  const saved = serializeGameState(s, NOW);
  check(
    'serialize of a fresh state writes no daily keys (pre-secretary byte-identity)',
    saved.advisorDailyBriefings === undefined &&
      saved.advisorDailySnapshot === undefined
  );
}

// ---------- (1) Stored-shape guard: lines are exactly {severity, textAr, action} ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  const b = computeDailyBriefing(
    baseDailyInput(s, 1, {
      snapshot: takeAdvisorDaySnapshot(1, s.gold, s.population, s.cubes),
      arrivals: 2,
      births: 1,
    })
  );
  const bad = allLines(b).filter(
    (l) => JSON.stringify(Object.keys(l).sort()) !== '["action","severity","textAr"]'
  );
  check('daily lines carry exactly severity/textAr/action (no extra fields)', bad.length === 0, JSON.stringify(bad.slice(0, 1)));
  check(
    'briefing object carries exactly day/read/events/missing/guidance',
    JSON.stringify(Object.keys(b).sort()) ===
      '["day","events","guidance","missing","read"]'
  );
  check('a fresh briefing starts unread', b.read === false);
}

// ---------- (2) FABRICATION: a day with no events reports none ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  // A healthy, eventless day: no snapshot diff, no ledger, no market
  // story, no rollover counts, no wages. (Missing/guidance lines may
  // still speak from LIVE state — food/water lessons — but the EVENTS
  // section must stay empty: nothing happened, nothing is claimed.)
  const b = computeDailyBriefing(baseDailyInput(s, 1));
  check('no-event day: events section is empty', b.events.length === 0, JSON.stringify(b.events));
  check(
    'no-event day: no event line mentions a bakery, an arrival or a village',
    b.events.every(
      (l) => !l.textAr.includes('مخبز') && !l.textAr.includes('قادم') && !l.textAr.includes('قرية')
    )
  );
  // The missed-day derivation on a record-less day is equally honest.
  const derived = deriveDailyBriefingFromRecords({ day: 4, ledger: [], marketStory: [] });
  check('derived briefing for a record-less day has no events', derived.events.length === 0);
  check('derived briefing carries no missing/guidance (unsourceable)', derived.missing.length === 0 && derived.guidance.length === 0);
}

// ---------- (3) REAL EVENTS must appear, with their real numbers ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  const snap = takeAdvisorDaySnapshot(1, s.gold, s.population, s.cubes);
  // Build a bakery + a farm during the day: the snapshot diff must name them.
  const built = s.cubes.map((c) => ({ ...c }));
  const [bakeryCube, farmCube] = emptyBuildPlots(built, 2);
  bakeryCube.themeId = 'bakery';
  bakeryCube.builtAt = NOW;
  farmCube.themeId = 'farm';
  farmCube.builtAt = NOW;
  const ledger: LedgerEntry[] = [
    { id: 'l1', day: 1, kind: 'shop', amount: 120, labelAr: 'مبيعات المحلات' },
    { id: 'l2', day: 1, kind: 'shop', amount: 30, labelAr: 'مبيعات المحلات' },
    { id: 'l3', day: 1, kind: 'trade', amount: -45, labelAr: 'شراء قمح من البورصة' },
    { id: 'l4', day: 1, kind: 'build', amount: -70, labelAr: 'بناء مخبز' },
  ];
  const marketStory: MarketStoryEntry[] = [
    {
      day: 2,
      month: 1,
      kind: 'price_move',
      resource: 'wheat',
      causes: ['ارتفع الطلب على القمح'],
      textAr: 'ارتفع سعر القمح من 10 إلى 12 (+20%)',
    },
  ];
  const b = computeDailyBriefing(
    baseDailyInput(s, 1, {
      snapshot: snap,
      cubes: built,
      ledger,
      marketStory,
      births: 1,
      arrivals: 2,
      emigrated: 1,
      villagesJoined: [{ id: 999, name: 'واحة النخيل' }],
      wagePaidGold: 48,
      wageDueGold: 48,
      wageWorkers: 4,
      // A kingdom trading on the bourse is level 2+; at level 1 the
      // gate honestly strips the bourse link from the price line.
      playerLevel: 2,
    })
  );
  const eventsText = b.events.map((l) => l.textAr).join(' | ');
  check('bakery completion appears by name', b.events.some((l) => l.textAr.includes('مخبز')), eventsText);
  check('farm completion appears by name', b.events.some((l) => l.textAr.includes('مزرعة')), eventsText);
  check('birth appears with its real count', b.events.some((l) => l.textAr.includes('وُلد طفل جديد')), eventsText);
  check('arrivals appear with their real count (2)', b.events.some((l) => l.textAr.includes('وصل 2 قادمين')), eventsText);
  check('emigration appears with its real count (1)', b.events.some((l) => l.textAr.includes('غادر مواطن واحد')), eventsText);
  check('joined village appears by its real name', b.events.some((l) => l.textAr.includes('واحة النخيل')), eventsText);
  check('daily wages appear with real gold + workers', b.events.some((l) => l.textAr.includes('48') && l.textAr.includes('4')), eventsText);
  check('shop sales are grouped with their real total (150)', b.events.some((l) => l.textAr.includes('مبيعات المحلات') && l.textAr.includes('+150')), eventsText);
  check('bourse trade appears with its real amount (-45)', b.events.some((l) => l.textAr.includes('شراء قمح') && l.textAr.includes('-45')), eventsText);
  check('price move is quoted verbatim with its real numbers', b.events.some((l) => l.textAr.includes('ارتفع سعر القمح من 10 إلى 12')), eventsText);
  check('price-move line links to the bourse', b.events.some((l) => l.textAr.includes('راجع البورصة') && l.action.type === 'open_bourse'), eventsText);
}

// ---------- (4) Snapshot rules: stale baseline is skipped, never misattributed ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  const stale = takeAdvisorDaySnapshot(1, s.gold, s.population, s.cubes);
  const built = s.cubes.map((c) => ({ ...c }));
  const cube = built.find((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)!;
  cube.themeId = 'bakery';
  // Day 8 briefing with a day-1 baseline (offline jump): the bakery
  // must NOT be reported as built on day 8.
  const b = computeDailyBriefing(
    baseDailyInput(s, 8, { snapshot: stale, cubes: built })
  );
  check(
    'stale snapshot: no completion line is attributed to the wrong day',
    !b.events.some((l) => l.textAr.includes('مخبز')),
    JSON.stringify(b.events)
  );
  // No snapshot at all: also no diff lines (nothing invented).
  const b2 = computeDailyBriefing(baseDailyInput(s, 1, { cubes: built }));
  check(
    'no snapshot: no completion line is invented',
    !b2.events.some((l) => l.textAr.includes('مخبز'))
  );
  // Demolition: a removed building is named too.
  const snapFull = takeAdvisorDaySnapshot(1, s.gold, s.population, s.cubes);
  const removed = s.cubes.map((c) => ({ ...c }));
  const houseCube = removed.find((c) => c.owner === 'player' && c.themeId === 'house')!;
  houseCube.themeId = null;
  const b3 = computeDailyBriefing(
    baseDailyInput(s, 1, { snapshot: snapFull, cubes: removed })
  );
  check(
    'demolition appears by name',
    b3.events.some((l) => l.textAr.includes('أُزيل') && l.textAr.includes('بيت')),
    JSON.stringify(b3.events)
  );
}

// ---------- (5) Idle workplaces must appear, with their real cause ----------
// The engine seats workers by headcount in crown priority order
// (computeStaffing: population is the worker pool), so an idle line's
// FIRST blocker is the engine's own first unmet condition — the probe
// asserts the engine's real sentence, not an assumed one.
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  // (a) A staffed weaver with no fiber: its real first blocker is
  // NO INPUT (workers are seated from the population pool).
  const cubes = s.cubes.map((c) => ({ ...c }));
  const weaverCube = cubes.find((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)!;
  weaverCube.themeId = 'weaver';
  isolateWorkplaces(cubes, new Set([weaverCube.id]));
  const b = computeDailyBriefing(baseDailyInput(s, 1, { cubes }));
  const missingText = b.missing.map((l) => l.textAr).join(' | ');
  check(
    'idle weaver (staffed, no fiber) appears with its real blocker sentence',
    b.missing.some((l) => l.textAr.includes('ورشة النسيج') && l.textAr.includes('لا يوجد قطن ولا كتان')),
    missingText
  );
  // V3.250: the fiber farm is locked at level 1, so the daily text
  // keeps the cause + lock reason and carries NO build action.
  check(
    'idle weaver (no fiber) at level 1 carries no locked fiber-farm remedy',
    b.missing.some(
      (l) =>
        l.textAr.includes('ورشة النسيج') &&
        l.action.type === 'none' &&
        l.textAr.includes('تفتح في المستوى 2')
    ),
    missingText
  );

  // (b) A bakery with no flour: its real first blocker is NO INPUT.
  const cubesBakery = s.cubes.map((c) => ({ ...c }));
  const bakeryCube = cubesBakery.find((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)!;
  bakeryCube.themeId = 'bakery';
  isolateWorkplaces(cubesBakery, new Set([bakeryCube.id]));
  const bBakery = computeDailyBriefing(
    baseDailyInput(s, 1, { cubes: cubesBakery, playerLevel: 2 })
  );
  check(
    'idle bakery (no flour) appears with its real blocker sentence',
    bBakery.missing.some((l) => l.textAr.includes('المخبز واقف') && l.textAr.includes('لا يوجد دقيق')),
    JSON.stringify(bBakery.missing)
  );
  check(
    'idle bakery (no flour) carries the mill remedy',
    bBakery.missing.some(
      (l) => l.textAr.includes('المخبز واقف') && l.action.type === 'arm_theme' && l.action.themeId === 'mill'
    ),
    JSON.stringify(bBakery.missing)
  );

  // (c) A worker shortage: farm + sea + weaver with only 2 workers.
  // Staffing reads real eligible citizens (not population alone): two CV adults seat the farm; the sea (non-chain)
  // and the weaver (chain) stay unstaffed — both idle paths at once.
  const cubesShort = s.cubes.map((c) => ({ ...c }));
  const [farmCube, seaCube, weaverCube2] = emptyBuildPlots(cubesShort, 3);
  farmCube.themeId = 'farm';
  seaCube.themeId = 'sea';
  weaverCube2.themeId = 'weaver';
  isolateWorkplaces(
    cubesShort,
    new Set([farmCube.id, seaCube.id, weaverCube2.id])
  );
  const bShort = computeDailyBriefing(
    baseDailyInput(s, 1, { cubes: cubesShort, population: 2, citizens: s.citizens.filter((c) => c.cvFiled).slice(0, 2) })
  );
  check(
    'idle sea (non-chain, no workers) appears by name with a focus action on its cube',
    bShort.missing.some(
      (l) =>
        l.textAr.includes('بحر') &&
        l.textAr.includes('بلا عمال') &&
        l.action.type === 'focus_cube' &&
        l.action.cubeId === seaCube.id
    ),
    JSON.stringify(bShort.missing)
  );
  check(
    'idle weaver (no workers) appears with the population remedy',
    bShort.missing.some(
      (l) => l.textAr.includes('لا يوجد نسّاج') && l.action.type === 'open_kingdom'
    ),
    JSON.stringify(bShort.missing)
  );
  check(
    'the staffed farm is NOT reported idle',
    !bShort.missing.some((l) => l.textAr.includes('مزرعة') && l.textAr.includes('بلا عمال')),
    JSON.stringify(bShort.missing)
  );
}

// ---------- (6) Ledger attribution: wages belong to the day they settle ----------
// Grounded in the engine's actual stamping (wageSettlement.ts +
// gameState.ts rollover + monthlyProcessor.ts):
// - LIVE daily rollover: the settlement is written at the rollover
//   INTO the new day and names that new day's day-of-month (stamped 6,
//   naming 6) — it settles the day that just ended, so it belongs to
//   day stamp − 1 (the live briefing reports this same settlement from
//   the rollover results, so the two must agree).
// - COMPRESSED monthly replay (offline): a whole month's wages in one
//   batch, every entry stamped the boundary day (31/61/91…), each
//   naming its own day-of-month — stamped 31 naming 5 belongs to
//   absolute day 5 (stamp − 30 + named − 1).
// - A lone boundary-stamped entry naming day 1 is the LIVE rollover
//   into the new month (settling the day that just ended), not a replay.
{
  check(
    'daily-wage label parses its day-of-month',
    parseDailyWageDayOfMonth('رواتب يومية — يوم 5 من الشهر') === 5
  );
  check(
    'non-wage label parses to null',
    parseDailyWageDayOfMonth('تغطية قصر الشعب لعجز الخزينة (رواتب)') === null
  );
  const ledger: LedgerEntry[] = [
    { id: 'a', day: 5, kind: 'shop', amount: 40, labelAr: 'مبيعات المحلات' },
    // Live rollover into day 6 (naming 6) → settles day 5.
    { id: 'b', day: 6, kind: 'payroll', amount: -12, labelAr: 'رواتب يومية — يوم 6 من الشهر' },
    // Live rollover into day 7 (naming 7) → settles day 6.
    { id: 'c', day: 7, kind: 'payroll', amount: -9, labelAr: 'رواتب يومية — يوم 7 من الشهر' },
    // Compressed replay batch stamped 31, naming days 5 / 1 / 2.
    { id: 'd', day: 31, kind: 'payroll', amount: -11, labelAr: 'رواتب يومية — يوم 5 من الشهر' },
    { id: 'f', day: 31, kind: 'payroll', amount: -3, labelAr: 'رواتب يومية — يوم 1 من الشهر' },
    { id: 'g', day: 31, kind: 'payroll', amount: -4, labelAr: 'رواتب يومية — يوم 2 من الشهر' },
    { id: 'e', day: 6, kind: 'trade', amount: -20, labelAr: 'شراء قمح' },
  ];
  const day5 = ledgerEntriesForDay(ledger, 5);
  check('day 5 takes its own shop flow', day5.some((e) => e.id === 'a'));
  check(
    'day 5 takes the live wages stamped 6 naming 6 (settling day 5)',
    day5.some((e) => e.id === 'b')
  );
  check(
    'day 5 takes the compressed replay wages stamped 31 naming 5',
    day5.some((e) => e.id === 'd')
  );
  check('day 5 does NOT take day-6 wages (stamped 7 naming 7)', !day5.some((e) => e.id === 'c'));
  check('day 5 does NOT take day-6 daytime trade', !day5.some((e) => e.id === 'e'));
  check('day 5 does NOT take replay wages naming days 1–2', !day5.some((e) => e.id === 'f' || e.id === 'g'));
  const day6 = ledgerEntriesForDay(ledger, 6);
  check(
    'day 6 takes the live wages stamped 7 naming 7, and its daytime trade',
    day6.some((e) => e.id === 'c') && day6.some((e) => e.id === 'e')
  );
  check(
    'day 6 does NOT take day-5 wages (live or replay)',
    !day6.some((e) => e.id === 'b' || e.id === 'd')
  );
  check('day 1 takes the replay wages stamped 31 naming 1', ledgerEntriesForDay(ledger, 1).some((e) => e.id === 'f'));
  check('day 2 takes the replay wages stamped 31 naming 2', ledgerEntriesForDay(ledger, 2).some((e) => e.id === 'g'));
  // A lone boundary-stamped entry naming day 1 is the live rollover
  // into the new month — it settles day 30, not day 1.
  const loneBoundary: LedgerEntry[] = [
    { id: 'h', day: 31, kind: 'payroll', amount: -7, labelAr: 'رواتب يومية — يوم 1 من الشهر' },
  ];
  check(
    'lone boundary entry naming 1 belongs to day 30 (live rollover), not day 1',
    ledgerEntriesForDay(loneBoundary, 30).some((e) => e.id === 'h') &&
      !ledgerEntriesForDay(loneBoundary, 1).some((e) => e.id === 'h')
  );
  // Unnamed payroll (the palace valve) belongs to its stamp day.
  const valve: LedgerEntry[] = [
    { id: 'v', day: 6, kind: 'payroll', amount: 25, labelAr: 'تغطية قصر الشعب لعجز الخزينة (رواتب)' },
  ];
  check(
    'unnamed payroll belongs to its stamp day',
    ledgerEntriesForDay(valve, 6).some((e) => e.id === 'v') &&
      !ledgerEntriesForDay(valve, 5).some((e) => e.id === 'v')
  );
}

// ---------- (7) Missed-day derivation: only the recorded events, honestly ----------
{
  const ledger: LedgerEntry[] = [
    { id: 'a', day: 5, kind: 'shop', amount: 40, labelAr: 'مبيعات المحلات' },
    // Live rollover into day 6 (naming 6) settles day 5.
    { id: 'b', day: 6, kind: 'payroll', amount: -12, labelAr: 'رواتب يومية — يوم 6 من الشهر' },
    { id: 'c', day: 7, kind: 'shop', amount: 99, labelAr: 'مبيعات المحلات' },
  ];
  const marketStory: MarketStoryEntry[] = [
    { day: 6, month: 1, kind: 'price_move', resource: 'wheat', causes: [], textAr: 'ارتفع سعر القمح من 10 إلى 12 (+20%)' },
  ];
  const d5 = deriveDailyBriefingFromRecords({ day: 5, ledger, marketStory });
  check(
    'derived day 5 lists its real shop flow (+40)',
    d5.events.some((l) => l.textAr.includes('مبيعات المحلات') && l.textAr.includes('+40')),
    JSON.stringify(d5.events)
  );
  check(
    'derived day 5 lists its real wages (-12) under the plain «رواتب يومية» (no misleading settlement-day number)',
    d5.events.some(
      (l) => l.textAr.startsWith('رواتب يومية:') && l.textAr.includes('-12') && !l.textAr.includes('يوم 6')
    ),
    JSON.stringify(d5.events)
  );
  check(
    'derived day 5 lists its real price move',
    d5.events.some((l) => l.textAr.includes('ارتفع سعر القمح من 10 إلى 12')),
    JSON.stringify(d5.events)
  );
  const d7 = deriveDailyBriefingFromRecords({ day: 7, ledger, marketStory });
  check(
    'derived day 7 lists only day-7 records (not day-5 ones)',
    d7.events.length === 1 && d7.events[0].textAr.includes('+99'),
    JSON.stringify(d7.events)
  );
  const d9 = deriveDailyBriefingFromRecords({ day: 9, ledger, marketStory });
  check('derived day 9 (no records) is honestly empty', d9.events.length === 0);
}

// ---------- (8) Remedies render as distinctively coloured links ----------
{
  const s = createFreshGameState(NOW, 4242, lcg(777));
  const b = computeDailyBriefing(
    baseDailyInput(s, 1, { pendingArrivals: 3 })
  );
  const housing = b.missing.find((l) => l.action.type === 'arm_theme' && l.action.themeId === 'house');
  check('housing line exists', housing !== undefined, JSON.stringify(b.missing));
  if (housing) {
    const remedies = briefingLineRemedies(housing, {});
    const segments = splitTextByRemedies(housing.textAr, remedies);
    check(
      'housing remedy renders as an inline link «بيوتًا»',
      segments.some((seg) => seg.remedy?.labelAr === 'بيوتًا' && seg.remedy.action.type === 'arm_theme'),
      JSON.stringify(segments)
    );
  }
  // Labor CV line (crafted citizens with an active CV) links to the labor office.
  const laborState = createFreshGameState(NOW, 4242, lcg(777));
  const cvCitizens = laborState.citizens.map((c) => ({
    ...c,
    cvFiled: true,
    cvFiledMonth: 0,
    jobCubeId: null,
    // Age unit (current shape): birthMonth = totalMonths - ageYears,
    // so -24 at totalMonths 1 is a 25-year-old, not 301.
    birthMonth: -24,
  }));
  // No workplace seats: with the fresh kingdom's workplaces standing,
  // every adult CV holder is seated and the queue is honestly empty.
  const laborCubes = isolateWorkplaces(
    laborState.cubes.map((c) => ({ ...c })),
    new Set()
  );
  const laborBriefing = computeDailyBriefing(
    baseDailyInput(laborState, 1, { citizens: cvCitizens, cubes: laborCubes })
  );
  const labor = laborBriefing.missing.find(
    (l) => l.action.type === 'open_office' && l.action.tab === 'labor'
  );
  if (labor) {
    const remedies = briefingLineRemedies(labor, {});
    const segments = splitTextByRemedies(labor.textAr, remedies);
    check(
      'labor remedy renders as an inline link «مكتب العمل»',
      segments.some((seg) => seg.remedy?.labelAr === 'مكتب العمل'),
      JSON.stringify(segments)
    );
  } else {
    check('labor CV line exists when CVs wait', false, JSON.stringify(laborBriefing.missing));
  }
  // Focus-cube idle line links on the building's own name.
  const focusLine = {
    severity: 'medium' as const,
    textAr: 'مخبز بلا عمال — لا أحد يعمل فيها اليوم',
    action: { type: 'focus_cube' as const, cubeId: 7 },
  };
  const focusRemedies = briefingLineRemedies(focusLine, { focusLabelAr: 'مخبز' });
  const focusSegs = splitTextByRemedies(focusLine.textAr, focusRemedies);
  check(
    'idle-workplace remedy links on the building name',
    focusSegs.some(
      (seg) => seg.remedy?.labelAr === 'مخبز' && seg.remedy.action.type === 'focus_cube'
    ),
    JSON.stringify(focusSegs)
  );
  // A line that names no remedy yields no link (never a lying link).
  const plainLine = {
    severity: 'info' as const,
    textAr: 'الخزينة: 100 ذهب (+5 عن أمس)',
    action: { type: 'none' as const },
  };
  check(
    'a remedy-less line yields no link',
    briefingLineRemedies(plainLine, {}).length === 0
  );
}

// ---------- (9) REDUCER: rollover writes the briefing, the toast, the snapshot ----------
{
  let s: any = withoutStartingBakery(createFreshGameState(NOW, 4242, lcg(777)));
  // First tick seeds the baseline from the genesis state.
  s = gameReducer(s, { type: 'TICK' });
  check('first tick seeds the day snapshot (day 1)', s.advisorDailySnapshot?.day === 1, JSON.stringify(s.advisorDailySnapshot));
  check('no briefing before the first rollover', (s.advisorDailyBriefings ?? []).length === 0);
  // Build a bakery on day 1 (level 2 + funds, as the king would).
  s = { ...s, level: 2, gold: 5000, warehouse: { ...s.warehouse, wood: 50, stone: 50 } };
  const placedBakery = placeLawfulBakery(s);
  s = placedBakery.s;
  const cubeId = placedBakery.cubeId;
  check('bakery placement succeeds', s.cubes[cubeId].themeId === 'bakery', `theme=${s.cubes[cubeId].themeId}`);
  // Toast list is capped at 3, so track ids, not a slice index.
  const toastIdsBefore = new Set(s.toasts.map((t: any) => t.id));
  s = crossMidnight(s);
  check('rollover advances to day 2', s.day === 2, `day=${s.day}`);
  const briefings: DailyBriefing[] = s.advisorDailyBriefings ?? [];
  check('rollover writes exactly one daily briefing', briefings.length === 1, `len=${briefings.length}`);
  const day1 = briefings[0];
  check('briefing is for the day just ended (day 1)', day1?.day === 1, `day=${day1?.day}`);
  check(
    'briefing names the bakery the king built',
    (day1?.events ?? []).some((l) => l.textAr.includes('مخبز')),
    JSON.stringify(day1?.events)
  );
  check(
    'rollover announces the briefing with a toast',
    s.toasts.some(
      (t: any) =>
        !toastIdsBefore.has(t.id) && t.message.includes('تقرير المستشار اليومي')
    ),
    JSON.stringify(s.toasts)
  );
  check('rollover refreshes the snapshot to the new day', s.advisorDailySnapshot?.day === 2, JSON.stringify(s.advisorDailySnapshot));
  check('new briefing starts unread (badge)', countUnreadDailyBriefings(briefings) === 1);

  // Marking read clears the badge, and nothing else moves.
  const goldBefore = s.gold;
  const popBefore = s.population;
  s = gameReducer(s, { type: 'MARK_DAILY_BRIEFINGS_READ' });
  check('mark-read clears the unread count', countUnreadDailyBriefings(s.advisorDailyBriefings) === 0);
  check('mark-read moves no sim number', s.gold === goldBefore && s.population === popBefore);

  // Eight more rollovers keep only the last 7 briefings.
  for (let i = 0; i < 8; i++) s = crossMidnight(s);
  const kept: DailyBriefing[] = s.advisorDailyBriefings ?? [];
  check('briefing list caps at the last 7 days', kept.length === 7, `len=${kept.length}`);
  check(
    'the oldest kept briefing is the newest-7th day',
    kept[0].day === s.day - 7,
    `first=${kept[0]?.day} day=${s.day}`
  );
  check(
    'no duplicate briefing day survives the cap',
    new Set(kept.map((b) => b.day)).size === kept.length
  );
}

// ---------- (10) SAVE roundtrip + offline restore preserve (never invent) the briefings ----------
{
  let s: any = withoutStartingBakery(createFreshGameState(NOW, 4242, lcg(777)));
  s = gameReducer(s, { type: 'TICK' });
  s = { ...s, level: 2, gold: 5000, warehouse: { ...s.warehouse, wood: 50, stone: 50 } };
  s = placeLawfulBakery(s).s;
  s = crossMidnight(s);
  const before: DailyBriefing[] = s.advisorDailyBriefings ?? [];
  check('precondition: one briefing before the roundtrip', before.length === 1);
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  const h = hydrateGameState(persisted);
  check(
    'save/load roundtrip preserves the briefing (same day, same bakery line)',
    (h.advisorDailyBriefings ?? []).length === 1 &&
      (h.advisorDailyBriefings ?? [])[0].day === 1 &&
      (h.advisorDailyBriefings ?? [])[0].events.some((l) => l.textAr.includes('مخبز')),
    JSON.stringify((h.advisorDailyBriefings ?? [])[0])
  );
  check(
    'save/load roundtrip preserves the snapshot (day 2)',
    h.advisorDailySnapshot?.day === 2
  );
  // Offline restore keeps the stored briefings (spread ...saved) and
  // does not invent new ones for the missed days.
  const away = simulateOfflineProgress(persisted, savedAt + 1 * 3600 * 1000);
  check(
    'offline restore keeps the stored briefing',
    (away.restored.advisorDailyBriefings ?? []).length === 1,
    JSON.stringify(away.restored.advisorDailyBriefings)
  );
  check(
    'offline restore keeps the snapshot',
    away.restored.advisorDailySnapshot?.day === 2
  );
  // The missed day's derivation from the restored records invents
  // nothing: every derived line traces to a real ledger/market entry.
  const restoredDay = away.restored.day;
  const derived = deriveDailyBriefingFromRecords({
    day: restoredDay - 1,
    ledger: away.restored.ledger ?? [],
    marketStory: away.restored.marketStory ?? [],
  });
  const ledgerLabels = new Set((away.restored.ledger ?? []).map((e: any) => e.labelAr));
  const storyTexts = new Set((away.restored.marketStory ?? []).map((e: any) => e.textAr));
  // A derived wage line is printed under the plain «رواتب يومية»
  // (the label's day number names the settlement day, not the
  // reported day) — it traces to a daily-wage ledger label, not to
  // the verbatim string.
  const hasDailyWageLabel = [...ledgerLabels].some(
    (label) => parseDailyWageDayOfMonth(label as string) !== null
  );
  const invented = derived.events.filter(
    (l) =>
      ![...ledgerLabels].some((label) => l.textAr.startsWith(label as string)) &&
      !(hasDailyWageLabel && l.textAr.startsWith('رواتب يومية:')) &&
      ![...storyTexts].some((t) => l.textAr.startsWith((t as string).split(' — ')[0]))
  );
  check(
    'missed-day derivation invents nothing (every line traces to a record)',
    invented.length === 0,
    JSON.stringify(invented)
  );
}

// ---------- (11) Hydrate sanitizers drop forged shapes, keep real ones ----------
{
  const forged = sanitizeDailyBriefingsOnHydrate([
    { day: 3, read: false, events: [], missing: [], guidance: [] },
    { day: 'x', read: false, events: [], missing: [], guidance: [] } as any,
    {
      day: 4,
      read: true,
      events: [{ severity: 'high', textAr: 'سطر حقيقي', action: { type: 'none' } }],
      missing: [{ severity: 'bogus', textAr: 'سطر مزيف', action: { type: 'none' } }],
      guidance: [{ severity: 'info', textAr: 'سطر فيه حقل زائد', action: { type: 'none' }, remedies: [] }],
    } as any,
  ] as any);
  check('sanitizer keeps the valid briefings', forged.length === 2, `len=${forged.length}`);
  check(
    'sanitizer drops the forged line and the extra-field line',
    forged[1].events.length === 1 &&
      forged[1].missing.length === 0 &&
      forged[1].guidance.length === 0,
    JSON.stringify(forged[1])
  );
  check(
    'sanitizer keeps the oldest-first order',
    forged[0].day === 3 && forged[1].day === 4
  );
  check(
    'sanitizer drops a malformed snapshot',
    sanitizeAdvisorDaySnapshotOnHydrate({ day: 'x' } as any) === undefined
  );
  const goodSnap = sanitizeAdvisorDaySnapshotOnHydrate({
    day: 2,
    gold: 100,
    population: 5,
    built: { farm: 2, house: -1, bakery: 1.7 },
  });
  check(
    'sanitizer keeps a valid snapshot (floored counts, negatives dropped)',
    goodSnap?.day === 2 && goodSnap.built.farm === 2 && goodSnap.built.bakery === 1 && goodSnap.built.house === undefined,
    JSON.stringify(goodSnap)
  );
  check(
    'countBuiltThemes counts player slots only',
    (() => {
      const s = createFreshGameState(NOW, 4242, lcg(777));
      const counts = countBuiltThemes(s.cubes);
      const playerSlots = s.cubes.filter((c) => c.owner === 'player').reduce(
        (n, c) => n + (c.themeId ? 1 : 0) + (c.secondThemeId ? 1 : 0),
        0
      );
      const counted = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
      return counted === playerSlots;
    })()
  );
}

console.log(`\n==== ADVISOR-DAILY RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
