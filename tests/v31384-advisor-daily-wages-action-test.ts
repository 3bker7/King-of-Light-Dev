// V3.1384 — the daily advisor summary's settled-wages line is
// high severity when part of today's wages went unpaid
// («رواتب اليوم ... متأخر») but carried no action, while the
// arrears lines for the same unpaid wages open the bank
// (V3.1379). Advice must take the player to the place.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1384, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31384-advisor-daily-wages-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

const daily = (over: any = {}) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: 1000,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 24, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0,
    lastMonthStats: s.lastMonthStats, playerLevel: 2,
    ...over,
  } as never).events;

const wageLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('رواتب اليوم'));

// Part of today's wages unpaid: high line opens the bank.
const unpaidLine: any = wageLine(daily({
  wageWorkers: 6, wageDueGold: 30, wagePaidGold: 18,
}));
ok('unpaid daily wages named', !!unpaidLine,
  JSON.stringify(daily({ wageWorkers: 6, wageDueGold: 30, wagePaidGold: 18 })
    .map((l: any) => l.textAr)));
ok('unpaid daily wages high', unpaidLine?.severity === 'high',
  unpaidLine?.severity);
ok('unpaid daily wages opens bank',
  unpaidLine?.action?.type === 'open_bank',
  JSON.stringify(unpaidLine?.action));

// Nothing paid at all: same place.
const zeroLine: any = wageLine(daily({
  wageWorkers: 6, wageDueGold: 30, wagePaidGold: 0,
}));
ok('zero-paid daily wages opens bank',
  zeroLine?.action?.type === 'open_bank',
  JSON.stringify(zeroLine?.action));

// Fully paid: info line stays buttonless, no false alarm.
const paidLine: any = wageLine(daily({
  wageWorkers: 6, wageDueGold: 30, wagePaidGold: 30,
}));
ok('paid daily wages named', !!paidLine);
ok('paid daily wages info no action',
  paidLine?.severity === 'info' && paidLine?.action?.type === 'none',
  JSON.stringify(paidLine));

// No daily wages settled: quiet.
ok('quiet without daily wages', !wageLine(daily()));

for (const line of [unpaidLine, zeroLine, paidLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('wage line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31384 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
