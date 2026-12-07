// Noor Al-Shaab — Mega-audit Tier 4 (DIFFICULTY D1-D6 + owner
// updates: starting gold 1,500 and the wage-system choice) harness.
// Runs the real game modules, no UI.
// Run: bun tests/difficulty-test.ts
//
// The audit's difficulty evidence (tests/audit/sim-difficulty.ts on
// the pre-fix engine): a fresh kingdom held exactly 2 days of food,
// careless play crashed satisfaction 85 -> 20 by day 3 and population
// 10 -> 5 by day 5; month-1 upkeep (22-26) exceeded month-1 income
// (0-10) under 5 of 6 policies; offline famine took a kingdom to 0
// while live play floored at 5; offline production stacked 312,852
// food for 36 people; the shown new-illness stat was silently dead
// on the offline path; 70-86 unburied dead accumulated with nothing
// ever suggesting a cemetery.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
  classicGenesisEndowment,
  rollGenesisEndowment,
} from '../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../repo/src/game/save';
import { stampSaveIntegrity } from '../repo/src/game/saveIntegrity';
import { computeUpkeepDue, runUpkeep, upkeepAgeFactor } from '../repo/src/game/classes';
import { computeMonthlyPayroll, crewAdvanceGold } from '../repo/src/game/payroll';
import { evolveWagePressure, genesisWagePressure } from '../repo/src/game/wagePressure';
import {
  dailyWageSilver,
  formatSilverAr,
  goldToSilver,
  monthlyAdvanceSilver,
  splitSilver,
} from '../repo/src/game/silver';
import { resolveCycleOutput } from '../repo/src/game/production';
import { executeTrade } from '../repo/src/game/economy';
import { advisorBriefing } from '../repo/src/game/advisor';
import { getTotalFood } from '../repo/src/game/people';
import { reconcileCitizens } from '../repo/src/game/citizens';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';
import {
  createEmptyWarehouse,
  getStorageCapacityPerGood,
  LEVEL_1_FOOD_TARGET,
  STARTING_CROPS,
  STARTING_GOLD,
  STARTING_WATER,
} from '../repo/src/game/constants';
import type { GameState, ThemeId } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(detail ? `${name} (${detail})` : name);
  }
}

const T0 = 5005;
const MONTH_MS = 30 * 3600 * 1000; // 30 game days at 1 real hour each

// ---------- D1 + owner: the founding endowment ----------
{
  const s = createFreshGameState(T0);
  check('D1: classic genesis gold is the owner-mandated 1,500', s.gold === 1500 && STARTING_GOLD === 1500, `got ${s.gold}`);
  check('D1: classic genesis food is 100 crops = 10 days for 10 citizens', s.warehouse.crops === 100 && STARTING_CROPS === 100, `got ${s.warehouse.crops}`);
  check('D1: classic genesis water is 50 = 10 days at founding consumption', s.warehouse.water === 50 && STARTING_WATER === 50, `got ${s.warehouse.water}`);
  check('D1: fresh satisfaction anchor is exactly 85', s.satisfaction === 85, `got ${s.satisfaction}`);
  check(
    'D1: endowment is recorded, not minted — world gold = 1500 + palace 1000 + bank 5000',
    totalWorldGold(s) === 7500,
    `got ${totalWorldGold(s)}`
  );
  check(
    'D1: founding toast names the food buffer and its real days (10)',
    s.toasts.length >= 1 && s.toasts[0].message.includes('10'),
    `toast: ${s.toasts[0]?.message}`
  );
  check(
    'D1: the 150-food objective is NOT auto-completed by the endowment',
    s.objectives.find((o) => o.id === 'hold_30_food')?.completed === false &&
      getTotalFood(s.warehouse) === 100 &&
      LEVEL_1_FOOD_TARGET === 150,
    `food ${getTotalFood(s.warehouse)} target ${LEVEL_1_FOOD_TARGET}`
  );
  let bandsOk = true;
  let anchorsOk = true;
  for (let seed = 1; seed <= 40; seed++) {
    const e = rollGenesisEndowment(seed);
    if (
      e.treasuryGold < 1200 || e.treasuryGold > 1800 ||
      e.crops < 90 || e.crops > 120 ||
      e.water < 40 || e.water > 64
    ) bandsOk = false;
    const st = createFreshGameState(1000 + seed, seed);
    if (st.satisfaction !== 85) anchorsOk = false;
  }
  check('D1: seeded endowments stay in the re-centred bands (gold 1200-1800, crops 90-120, water 40-64)', bandsOk);
  check('D1: every seeded kingdom still anchors at exactly 85', anchorsOk);
  check(
    'D1: classic endowment helper agrees with the fresh state',
    classicGenesisEndowment().treasuryGold === 1500 &&
      classicGenesisEndowment().crops === 100 &&
      classicGenesisEndowment().water === 50
  );
}

// ---------- D1: the careless curve — no more day-3 cliff ----------
// Measured on the fixed engine (probe, 2026-11-30): days 1-7 hold
// satisfaction 85 while the visible stores drain; day 8 dips to 72
// as both run low; food reaches 0 on day 9; population then declines
// to the level-1 floor of 5 and holds. BEFORE the fix the same
// probe read: day 3 sat 20 / food 0, day 5 pop 5.
{
  let s: GameState = createFreshGameState(1_700_000_000_000);
  const byDay = new Map<number, { sat: number; food: number; pop: number }>();
  byDay.set(s.day, { sat: s.satisfaction, food: getTotalFood(s.warehouse), pop: s.population });
  let ticks = 0;
  while (s.day < 16 && ticks < 300000) {
    s = gameReducer(s, { type: 'TICK' });
    ticks++;
    if (!byDay.has(s.day)) {
      byDay.set(s.day, { sat: s.satisfaction, food: getTotalFood(s.warehouse), pop: s.population });
    }
  }
  const d = (n: number) => byDay.get(n) ?? { sat: -1, food: -1, pop: -1 };
  check('D1 curve: day 1 starts at 85 with the full buffer', d(1).sat === 85 && d(1).food === 100 && d(1).pop === 10, JSON.stringify(d(1)));
  // Guards-as-citizens migration, fix round 2026-12-07 (re-pin with
  // cause): on the guards branch's own base there was no daily
  // matching, so the guard posts stood unfilled through this window
  // and the unfilled-staffing dent read 84/83/83. On current main the
  // complaints daily matching seats both guards at the first day
  // rollover, so the curve is back on the pristine nobody-works
  // satisfaction line: 85/85/85 (food/pop unchanged). The anti-cliff
  // intent is unchanged: BEFORE the original fix this probe read 20
  // on day 3.
  check('D1 curve: day 3 still 85 (guards seated by daily matching; BEFORE: crashed to 20)', d(3).sat === 85 && d(3).food === 80, JSON.stringify(d(3)));
  check('D1 curve: day 5 still 85 and GROWING (pop 12)', d(5).sat === 85 && d(5).pop === 12, JSON.stringify(d(5)));
  check('D1 curve: day 7 still 85 — a full forgiving week', d(7).sat === 85 && d(7).food === 34, JSON.stringify(d(7)));
  check('D1 curve: day 8 warns before it bites (sat 60-84, food left)', d(8).sat >= 60 && d(8).sat < 85 && d(8).food > 0, JSON.stringify(d(8)));
  check('D1 curve: pressure is real — food runs out by day 9-10 if the king never builds', d(9).food === 0 || d(10).food === 0, `d9 ${JSON.stringify(d(9))} d10 ${JSON.stringify(d(10))}`);
  check('D1 curve: a ruined careless kingdom floors at 5 citizens, never 0', d(16).pop === 5, JSON.stringify(d(16)));
  // Guards-as-citizens migration, fix round 2026-12-07: the two seated
  // guards draw daily palace wages through the careless window, so
  // the king keeps ~1,491-1,493 of his 1,500 (measured across runs;
  // the exact gold varies with which citizens hold the posts and when
  // they leave during the famine — classic genesis attributes are
  // drawn per run). Band, not a point pin, for that stated reason.
  check('D1 curve: the careless king keeps ~1,49x gold to recover with (guard daily wages only)', s.gold >= 1485 && s.gold <= 1495, `got ${s.gold}`);
}

// ---------- D1 guidance: advisor food/water lessons (B8 deep-links) ----------
{
  const s = createFreshGameState(T0);
  const briefing = advisorBriefing(s);
  const foodLine = briefing.lines.find(
    (l) => l.action.type === 'arm_theme' && l.action.themeId === 'farm'
  );
  check('D1 guidance: advisor names food as mission one with real days of stock', !!foodLine && foodLine.textAr.includes('10'), foodLine?.textAr);
  const withFarm: GameState = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c)),
  };
  const b2 = advisorBriefing(withFarm);
  check(
    'D1 guidance: once food flows, the next lesson is the well',
    b2.lines.some((l) => l.action.type === 'arm_theme' && l.action.themeId === 'well'),
    b2.lines.map((l) => l.textAr).join(' | ')
  );
}

// ---------- D4: the upkeep age ramp ----------
{
  check(
    'D4: age factors are 0 / .25 / .5 / .75 / 1 for months 1-5',
    upkeepAgeFactor(1) === 0 && upkeepAgeFactor(2) === 0.25 && upkeepAgeFactor(3) === 0.5 &&
      upkeepAgeFactor(4) === 0.75 && upkeepAgeFactor(5) === 1 && upkeepAgeFactor(40) === 1
  );
  const s = createFreshGameState(T0);
  const dueM1 = computeUpkeepDue(s.cubes, s.population, 1).total;
  const dueM3 = computeUpkeepDue(s.cubes, s.population, 3).total;
  const dueM5 = computeUpkeepDue(s.cubes, s.population, 5).total;
  check('D4: month-1 upkeep due is 0 (founding grace)', dueM1 === 0, `got ${dueM1}`);
  check('D4: upkeep ramps — month 3 is half of the full month-5 due', dueM5 > 0 && dueM3 === Math.round(dueM5 / 2), `m3 ${dueM3} m5 ${dueM5}`);
  const broke = runUpkeep(s.cubes, s.population, 0, 1);
  check('D4: a broke month-1 treasury degrades nothing and pays nothing', broke.paid === 0 && broke.degradedCount === 0, `paid ${broke.paid} degraded ${broke.degradedCount}`);
  const old = runUpkeep(s.cubes, s.population, 0, 9);
  check('D4: the same broke treasury at month 9 DOES degrade (ramp ends, pressure real)', old.degradedCount > 0, `degraded ${old.degradedCount}`);
}

// ---------- Wage system: premium, advance, lock, sanitizer ----------
{
  // Board repair V1: the 25% premium is computed on the CREW TOTAL
  // in silver — a farm crew of 2 at wage 10 advances exactly 25,
  // never the retired per-worker rounding's 26.
  check('WAGE: crew advance is exact (wage 10 x crew 2 = 25, not 26)', crewAdvanceGold(10, 2) === 25 && crewAdvanceGold(12, 2) === 30);
  const s = createFreshGameState(T0);
  check('WAGE: a new reign starts on the DAILY system (the cheaper pre-choice default), unlocked, no choice made yet', s.salarySystem.mode === 'daily' && s.salarySystem.lockedUntilMonth === 0 && s.salarySystem.choiceMade === false, JSON.stringify(s.salarySystem));
  const farmCubes = s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c));
  const daily = computeMonthlyPayroll(farmCubes, 10, 'daily');
  const monthly = computeMonthlyPayroll(farmCubes, 10, 'monthly');
  // Guards-as-citizens migration (2026-12-06): genesis cubes also
  // carry the palace's two real guard posts (wage 12, crew 2), so the
  // payroll totals are farm (20/25) + palace (24/30) at table wages.
  check('WAGE: staffed farm + palace crews owe 44 daily / 55 monthly (crew-total premium)', daily.due === 44 && monthly.due === 55, `daily ${daily.due} monthly ${monthly.due}`);
  const dailyF = computeMonthlyPayroll(farmCubes, 10, 'daily', 12);
  const monthlyF = computeMonthlyPayroll(farmCubes, 10, 'monthly', 12);
  check('WAGE: with the live floor of 12 the same crews owe 48 daily / 60 monthly', dailyF.due === 48 && monthlyF.due === 60, `daily ${dailyF.due} monthly ${monthlyF.due}`);

  // First choice: confirming the running default locks from now.
  const confirmed = gameReducer(s, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
  check('WAGE: the first choice confirms the default and locks for 3 game months', confirmed.salarySystem.mode === 'daily' && confirmed.salarySystem.choiceMade === true && confirmed.salarySystem.lockedUntilMonth === 3, JSON.stringify(confirmed.salarySystem));
  const tooSoon = gameReducer(confirmed, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  check('WAGE: a switch inside the lock is refused', tooSoon.salarySystem.mode === 'daily' && !tooSoon.salarySystem.pendingMode);
  // First choice of the OTHER system queues it for the next boundary
  // (hacker amendment: never mid-month).
  const queued = gameReducer(s, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  check('WAGE: a first choice of monthly is QUEUED for the next boundary, not applied mid-month', queued.salarySystem.mode === 'daily' && queued.salarySystem.pendingMode === 'monthly' && queued.salarySystem.pendingEffectiveMonth === 1, JSON.stringify(queued.salarySystem));
  const later: GameState = { ...confirmed, totalMonths: 3 };
  const switchQueued = gameReducer(later, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  check('WAGE: after the lock a switch queues for the next boundary (mode unchanged until then)', switchQueued.salarySystem.mode === 'daily' && switchQueued.salarySystem.pendingMode === 'monthly' && switchQueued.salarySystem.pendingEffectiveMonth === 4, JSON.stringify(switchQueued.salarySystem));

  // Re-stamped after mutation (Tier 3 rejects unstamped edits as
  // tampered — a fresh fallback would also read 'monthly', so the
  // forged mode here is the VALID 'daily': only the real sanitizer
  // preserves it while clamping the absurd lock).
  const forged = stampSaveIntegrity({
    ...serializeGameState(s, T0),
    salarySystem: { mode: 'daily' as const, lockedUntilMonth: 999999 },
  });
  const hydrated = hydrateGameState(forged);
  check(
    'WAGE: hydrate sanitizes a forged lock (valid mode kept, lock clamped to one period)',
    hydrated.salarySystem.mode === 'daily' && hydrated.salarySystem.lockedUntilMonth <= 3,
    JSON.stringify(hydrated.salarySystem)
  );
  const forgedBogus = stampSaveIntegrity({
    ...serializeGameState(s, T0),
    salarySystem: { mode: 'bogus' as never, lockedUntilMonth: -5 },
  });
  check(
    'WAGE: an unknown mode falls back to daily (the pre-choice default) with no lock',
    hydrateGameState(forgedBogus).salarySystem.mode === 'daily' &&
      hydrateGameState(forgedBogus).salarySystem.lockedUntilMonth === 0
  );
  const roundTrip = hydrateGameState(serializeGameState(confirmed, T0));
  check('WAGE: the choice and its lock survive a save/load round trip', roundTrip.salarySystem.mode === 'daily' && roundTrip.salarySystem.lockedUntilMonth === 3 && roundTrip.salarySystem.choiceMade === true, JSON.stringify(roundTrip.salarySystem));
}

// ---------- Month-1 integration: grace + advance + conservation ----------
{
  let s = createFreshGameState(T0);
  s = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c)),
  };
  const worldBefore = totalWorldSilver(s);
  const saved = serializeGameState(s, T0);
  const { restored } = simulateOfflineProgress(saved, T0 + MONTH_MS);
  const back = hydrateGameState(restored);
  check('D4 integration: month-1 upkeep due is 0 through the real monthly path', back.lastMonthStats.upkeepDue === 0, `got ${back.lastMonthStats.upkeepDue}`);
  // Guards-as-citizens migration (2026-12-06): the day-31 payroll
  // record now covers the farm crew (24 at the live floor of 12) plus
  // ONE seated palace guard at 13 (wage 12 x the palace wage-pressure
  // factor) — the second guard post stands honestly empty in this
  // offline path (measured stable: workers 3, due 37 = paid 37).
  check(
    'WAGE integration: month-1 payroll on the daily default is the crews\' thirty daily pays (farm 24 at the live floor of 12 + one seated guard 13)',
    back.lastPayroll?.due === 37 && back.lastPayroll?.paid === 37,
    JSON.stringify(back.lastPayroll)
  );
  check(
    'WAGE integration: daily wages are ledgered under their own honest label',
    back.ledger.some((e) => e.labelAr.includes('رواتب يومية')),
    back.ledger.slice(-6).map((e) => e.labelAr).join(' | ')
  );
  // Gold-meter fix (B64 spec B): conservation is asserted on the
  // corrected SILVER meter — a settlement inside the month can pay an
  // heir's remainder into his silver purse, which gold counters alone
  // cannot see (the phantom -1 of the gold-break diagnosis).
  check('conservation: world value identical after the month (silver meter)', totalWorldSilver(back) === worldBefore, `${worldBefore} -> ${totalWorldSilver(back)}`);
}

// ---------- D3: storage capacity binds every inflow ----------
{
  const s = createFreshGameState(T0);
  check('D3: founding storage capacity is 1,000 per good', getStorageCapacityPerGood(s.cubes) === 1000, `got ${getStorageCapacityPerGood(s.cubes)}`);
  const withWarehouse = s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'warehouse_bldg' as const } : c));
  check('D3: a built warehouse adds 500 of room', getStorageCapacityPerGood(withWarehouse) === 1500, `got ${getStorageCapacityPerGood(withWarehouse)}`);

  const farmCube = s.cubes.find((c) => c.id === 9 * 12 + 9)!;
  const farmCubes = s.cubes.map((c) => (c.id === farmCube.id ? { ...c, themeId: 'farm' as const } : c));
  const fullStore = { ...s.warehouse, crops: 1000, water: 10 };
  const paused = resolveCycleOutput('farm', { ...farmCube, themeId: 'farm' as const }, farmCubes, fullStore, 0, 10);
  check('D3: a full store pauses production — nothing produced, inputs not burned', paused.resourceProduced == null && fullStore.crops === 1000 && fullStore.water === 10, JSON.stringify(paused.resourceProduced));
  const roomStore = { ...s.warehouse, crops: 997, water: 10 };
  const produced = resolveCycleOutput('farm', { ...farmCube, themeId: 'farm' as const }, farmCubes, roomStore, 0, 10);
  check('D3: with room for exactly one batch, production lands exactly at the cap', produced.resourceProduced?.amount === 3 && roomStore.crops === 1000, `crops ${roomStore.crops}`);

  const trade = executeTrade(s.cubes, 100000, { ...s.warehouse, crops: 990 }, s.prices, s.dailyBought, s.dailySold, 'crops', 'buy', 'max');
  check('D3: a market buy stops at the storage room left (10)', trade.tradedQty === 10 && trade.warehouse.crops === 1000, `qty ${trade.tradedQty}`);

  const rich: GameState = { ...s, warehouse: { ...s.warehouse, crops: 990 } };
  const bought = gameReducer(rich, { type: 'BUY_MATERIALS', items: { crops: 100 } });
  check('D3: BUY_MATERIALS is clamped to storage room too', bought.warehouse.crops === 1000, `got ${bought.warehouse.crops}`);

  // Offline batch: a month away with a staffed farm can never push a
  // good past capacity (the audit's 312,852-food path).
  let farmState: GameState = {
    ...s,
    cubes: farmCubes,
    warehouse: { ...s.warehouse, crops: 999 },
  };
  const savedFarm = serializeGameState(farmState, T0);
  const { restored: restoredFarm } = simulateOfflineProgress(savedFarm, T0 + MONTH_MS);
  const backFarm = hydrateGameState(restoredFarm);
  check('D3: offline production respects the cap', backFarm.warehouse.crops <= 1000, `got ${backFarm.warehouse.crops}`);
}

// ---------- D2: the level-1 floor binds the offline path ----------
// Construction: 12 elderly citizens (age 85), empty stores, famine.
// Chained 3-month absences x4. Measured: level 1 series 6 -> 5 -> 5
// -> 5 (never below the floor); level 2 series 5 -> 0 -> 6 -> 0
// (the audit's dead kingdom, reproduced).
{
  const famineElders = (level: 1 | 2): GameState => {
    const base = createFreshGameState(T0);
    const rec = reconcileCitizens({
      citizens: base.citizens,
      nextCitizenId: base.nextCitizenId,
      population: 12,
      totalMonths: 0,
      citizenWealth: 0,
      policeRecords: [],
    });
    return {
      ...base,
      level,
      citizens: rec.citizens.map((c) => ({ ...c, birthMonth: -85 })),
      nextCitizenId: rec.nextCitizenId,
      population: 12,
      warehouse: createEmptyWarehouse(),
      satisfaction: 20,
      hungerFlag: true,
    };
  };
  const runChain = (level: 1 | 2): number => {
    let st = famineElders(level);
    let now = T0;
    let min = Infinity;
    for (let call = 0; call < 4; call++) {
      const saved = serializeGameState(st, now);
      const { restored } = simulateOfflineProgress(saved, now + 3 * MONTH_MS);
      st = hydrateGameState(restored);
      min = Math.min(min, st.population);
      now += 3 * MONTH_MS;
    }
    return min;
  };
  const minL1 = runChain(1);
  check('D2: a level-1 kingdom NEVER falls below 5 across 12 famine months offline', minL1 >= 5, `min ${minL1}`);
  const minL2 = runChain(2);
  check('D2: level 2 has no such floor (the contrast is real)', minL2 < 5, `min ${minL2}`);
}

// ---------- D5: the illness stat lives on the offline path ----------
{
  // Mutated then RE-STAMPED: an unstamped mutation is (correctly)
  // rejected as tampered by Tier 3 — this check is about the stats
  // reconstruction, not the stamp.
  const forged = stampSaveIntegrity({
    ...serializeGameState(createFreshGameState(T0), T0),
    lastMonthStats: {
      ...serializeGameState(createFreshGameState(T0), T0).lastMonthStats,
      newIllnessCases: 7,
      unburiedGraves: 42,
      diseaseDeaths: 3,
    },
  });
  const hydrated = hydrateGameState(forged);
  check(
    'D5: hydrate preserves the Prompt-12 stats it used to drop',
    hydrated.lastMonthStats.newIllnessCases === 7 &&
      hydrated.lastMonthStats.unburiedGraves === 42 &&
      hydrated.lastMonthStats.diseaseDeaths === 3,
    JSON.stringify(hydrated.lastMonthStats)
  );
  // Integration: single-month absences — the away report's new cases
  // must equal the restored state's shown stat, month after month.
  let s = createFreshGameState(T0);
  let now = T0;
  let allMatch = true;
  let detail = '';
  for (let m = 1; m <= 6; m++) {
    const saved = serializeGameState(s, now);
    const { restored, awayReport } = simulateOfflineProgress(saved, now + MONTH_MS);
    const back = hydrateGameState(restored);
    const away = awayReport?.health?.newCases ?? 0;
    if (back.lastMonthStats.newIllnessCases !== away) {
      allMatch = false;
      detail = `month ${m}: away ${away} vs stat ${back.lastMonthStats.newIllnessCases}`;
    }
    s = back;
    now += MONTH_MS;
  }
  check('D5: offline illness cases in the report EQUAL the shown stat, 6 months running', allMatch, detail);
}

// ---------- D6: the cemetery is prompted, and an objective ----------
{
  const s = createFreshGameState(T0);
  const obj = s.objectives.find((o) => o.id === 'build_cemetery');
  check('D6: the build_cemetery objective exists at level 2 with its reward', !!obj && obj.level === 2 && obj.rewardGold === 20, JSON.stringify(obj));
  const grieving: GameState = {
    ...s,
    lastMonthStats: { ...s.lastMonthStats, unburiedGraves: 86 },
  };
  const briefing = advisorBriefing(grieving);
  check(
    'D6: 86 unburied dead make the advisor demand a cemetery, one tap away',
    briefing.lines.some((l) => l.action.type === 'arm_theme' && l.action.themeId === 'cemetery'),
    briefing.lines.map((l) => l.textAr).join(' | ')
  );
  const few: GameState = {
    ...s,
    lastMonthStats: { ...s.lastMonthStats, unburiedGraves: 4 },
  };
  check(
    'D6: a handful of unburied does not nag (threshold > 10)',
    !advisorBriefing(few).lines.some((l) => l.action.type === 'arm_theme' && l.action.themeId === 'cemetery')
  );
  let built: GameState = {
    ...s,
    level: 2,
    cubes: s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'cemetery' as const } : c)),
  };
  for (let i = 0; i < 5 && !built.objectives.find((o) => o.id === 'build_cemetery')?.completed; i++) {
    built = gameReducer(built, { type: 'TICK' });
  }
  check('D6: building the cemetery completes the objective', built.objectives.find((o) => o.id === 'build_cemetery')?.completed === true);
}

// ---------- Silver + wage floor + dynamic-wage foundation ----------
// Owner spec 2026-11-30 09:21. Silver is integer atomic units; the
// daily division is cumulative-floor exact.
{
  check('SILVER: 1 gold = 100 silver, split is exact', goldToSilver(33) === 3300 && splitSilver(3333).gold === 33 && splitSilver(3333).silver === 33);
  check('SILVER: the owner anchor — 1,000/month advances 1,250 (125,000 silver)', monthlyAdvanceSilver(1000) === 125000 && formatSilverAr(125000) === '1250 ذهب');
  check('SILVER: the owner anchor — day 1 of 1,000/month pays 33 gold + 33 silver', dailyWageSilver(1000, 1) === 3333 && formatSilverAr(3333) === '33 ذهب و33 فضة', formatSilverAr(3333));
  let sum = 0;
  for (let d = 1; d <= 30; d++) sum += dailyWageSilver(1000, d);
  check('SILVER: 30 daily payments sum EXACTLY to the monthly wage (no mint, no burn)', sum === 100000, `got ${sum}`);
  let sumOdd = 0;
  for (let d = 1; d <= 30; d++) sumOdd += dailyWageSilver(7, d);
  check('SILVER: exactness holds for an awkward wage too (7 gold/month)', sumOdd === 700, `got ${sumOdd}`);

  const s = createFreshGameState(T0);
  check('FLOOR: the floor is LIVE at genesis at 12 — the owner\'s 1,000 at the current scale (board V1)', s.minimumWageGold === 12);
  const tooLow = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: 5 });
  check('FLOOR: a decree below the live minimum is refused', tooLow.minimumWageGold === 12);
  const decreed = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: 1000 });
  check('FLOOR: the king may decree upward — even to 1,000 (his scale, his risk, advisor warns)', decreed.minimumWageGold === 1000);
  const lowered = gameReducer(decreed, { type: 'SET_MINIMUM_WAGE', amount: 1000 });
  const raised = gameReducer(decreed, { type: 'SET_MINIMUM_WAGE', amount: 1600 });
  check('FLOOR: the floor can only be RAISED once set', lowered.minimumWageGold === 1000 && raised.minimumWageGold === 1600);
  const farmCubes = s.cubes.map((c) => (c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c));
  check(
    'FLOOR: a decreed floor binds every paid worker (farm + palace crews at floor 1,000: daily 4,000 / monthly advance 5,000)',
    computeMonthlyPayroll(farmCubes, 10, 'daily', 1000).due === 4000 &&
      computeMonthlyPayroll(farmCubes, 10, 'monthly', 1000).due === 5000,
    `daily ${computeMonthlyPayroll(farmCubes, 10, 'daily', 1000).due} monthly ${computeMonthlyPayroll(farmCubes, 10, 'monthly', 1000).due}`
  );
  const forgedFloor = stampSaveIntegrity({
    ...serializeGameState(s, T0),
    minimumWageGold: 5,
  });
  check('FLOOR: a forged sub-minimum floor migrates to the live genesis floor (12) on hydrate', hydrateGameState(forgedFloor).minimumWageGold === 12);
  const forgedHuge = stampSaveIntegrity({
    ...serializeGameState(s, T0),
    minimumWageGold: 5_000_000,
  });
  check('FLOOR: a forged trillion-scale floor collapses to the genesis floor too (cap)', hydrateGameState(forgedHuge).minimumWageGold === 12);
  const legit = stampSaveIntegrity({
    ...serializeGameState(s, T0),
    minimumWageGold: 1200,
  });
  check('FLOOR: a legitimate decree survives hydrate', hydrateGameState(legit).minimumWageGold === 1200);

  // Dynamic-wage foundation (m4 §10 migration, link 2026-12-01): the pressure
  // factor responds to real scarcity/surplus and stays inside its bounds —
  // via the m4 loop (computeWagePressure retired, D6).
  {
    const s = createFreshGameState(T0);
    const farmCubes = s.cubes.map((c) =>
      c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c,
    );
    let scarce = genesisWagePressure();
    for (let m = 0; m < 4; m++) scarce = evolveWagePressure(scarce, [], farmCubes, m);
    const seatedAll = s.citizens.map((c) => ({
      ...c,
      jobCubeId: 9 * 12 + 9,
      jobSlot: 0 as const,
      jobThemeId: 'farm' as ThemeId,
    }));
    let staffed = genesisWagePressure();
    for (let m = 0; m < 4; m++) staffed = evolveWagePressure(staffed, seatedAll, farmCubes, m);
    check(
      'PRESSURE (migrated): vacant posts with no seekers push the factor up; a staffed market sits at the table wage',
      (scarce.factors.farm ?? 1) > (staffed.factors.farm ?? 1),
      `scarce ${scarce.factors.farm} staffed ${staffed.factors.farm}`,
    );
    check(
      'PRESSURE (migrated): factors stay inside the market band [0.65, 1.35]',
      Object.values(scarce.factors).every((v) => v >= 0.65 && v <= 1.35) &&
        Object.values(staffed.factors).every((v) => v >= 0.65 && v <= 1.35),
    );
    check(
      'PROJECTION: computeMonthlyPayroll with a factor map quotes the settlement wage',
      computeMonthlyPayroll(farmCubes, 10, 'daily', 1000, { farm: 1.35 }).due ===
        computeMonthlyPayroll(farmCubes, 10, 'daily', 1000).due,
      'at floor 1000 the floor swallows the factor — dues identical, as the law orders',
    );
  }
}

console.log(`\n==== DIFFICULTY (TIER 4) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) {
  console.log('failures:', failures.join(' | '));
  process.exit(1);
}
