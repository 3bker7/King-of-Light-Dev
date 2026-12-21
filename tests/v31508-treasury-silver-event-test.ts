// V3.1508 — daily treasury event read whole gold only: a day
// whose treasury moved by silver alone (gold unchanged) got no
// treasury line at all, and a mixed move hid its silver part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  computeDailyBriefing,
  sanitizeAdvisorDaySnapshotOnHydrate,
  takeAdvisorDaySnapshot,
  type DailyBriefingInput,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1508, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31508-treasury-silver-event-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
function input(over: Partial<DailyBriefingInput>): DailyBriefingInput {
  return {
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: 99,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
    ...over,
  } as DailyBriefingInput;
}
const treasuryLine = (b: any) =>
  [...b.events, ...b.missing, ...b.guidance]
    .map((l: any) => l.textAr)
    .find((t: string) => t.startsWith('الخزينة:'));

// Snapshot carries the silver remainder now.
const snap: any = takeAdvisorDaySnapshot(5, 99, s.population, s.cubes, 0);
ok('snapshot keeps silver remainder', snap.treasurySilver === 0,
  JSON.stringify(snap));
const clean: any = sanitizeAdvisorDaySnapshotOnHydrate(
  { ...snap, treasurySilver: 99.5 });
ok('hydrate keeps silver remainder', clean?.treasurySilver === 99.5);
const forged: any = sanitizeAdvisorDaySnapshotOnHydrate(
  { ...snap, treasurySilver: 5000 });
ok('forged silver clamped under one gold',
  forged?.treasurySilver <= 99.5, String(forged?.treasurySilver));

// Silver-only gain: gold 99 -> 99, silver 0 -> 99.
const silverOnly = treasuryLine(computeDailyBriefing(input({
  snapshot: snap, gold: 99, treasurySilver: 99,
})));
ok('silver-only move gets treasury line', !!silverOnly, 'missing');
ok('silver-only line names exact silver',
  !!silverOnly && silverOnly.includes('+99 فضة'), silverOnly);
ok('silver-only line under 12 words',
  !!silverOnly && silverOnly.split(/\s+/).length < 12, silverOnly);

// Mixed move: 99g 0s -> 100g 25s = +1 gold and 25 silver.
const mixed = treasuryLine(computeDailyBriefing(input({
  snapshot: snap, gold: 100, treasurySilver: 25,
})));
ok('mixed move names gold and silver',
  !!mixed && mixed.includes('+1 ذهب و25 فضة'), mixed);
ok('mixed line under 12 words',
  !!mixed && mixed.split(/\s+/).length < 12, mixed);

// Silver-only loss: 99g 99s -> 99g 0s.
const snapRich: any = takeAdvisorDaySnapshot(5, 99, s.population, s.cubes, 99);
const loss = treasuryLine(computeDailyBriefing(input({
  snapshot: snapRich, gold: 99, treasurySilver: 0,
})));
ok('silver-only loss named', !!loss && loss.includes('-99 فضة'), loss);

// No move at all stays silent.
const still = treasuryLine(computeDailyBriefing(input({
  snapshot: snapRich, gold: 99, treasurySilver: 99,
})));
ok('unchanged treasury silent', still === undefined, still);

// Old save snapshot without silver: whole-gold truth only,
// nothing invented for the unknown silver baseline.
const oldSnap: any = { day: 5, gold: 99, population: s.population, built: {} };
const oldLine = treasuryLine(computeDailyBriefing(input({
  snapshot: oldSnap, gold: 100, treasurySilver: 25,
})));
ok('old snapshot reports whole gold only',
  !!oldLine && oldLine.includes('(+1 ذهب عن أمس)'), oldLine);

// Callers pass the real silver purse into the snapshot.
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('rollover snapshot passes silver',
  gs.includes('nextCubes,\n          nextTreasurySilver'));
ok('first snapshot passes silver',
  gs.includes('state.cubes,\n          state.treasurySilver'));
const sv = readFileSync('src/game/save.ts', 'utf8');
ok('offline snapshot passes silver',
  sv.includes('nextCubes,\n            nextTreasurySilver'));

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!st && Number.isFinite(st.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
