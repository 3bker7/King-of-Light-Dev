// V3.1379 — the monthly and daily arrears lines are critical
// but carried no action, while the advisor first step (V3.1297)
// opens the bank for the same unpaid wages. Advice must take
// the player to the place; both summaries now open the bank.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing, computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1379, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31379-advisor-arrears-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const monthly = (arrears: number) =>
  computeAdvisorBriefing({
    month: 1, arrears, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens: s.citizens, totalMonths: s.totalMonths,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
  } as never).lines;
const daily = (arrears: number) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats, playerLevel: 2,
  } as never).guidance;

const arrearsLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('متأخرات رواتب'));

for (const amount of [120, 900]) {
  const line: any = arrearsLine(monthly(amount));
  ok(`monthly arrears ${amount} named`, !!line,
    JSON.stringify(monthly(amount).map((l: any) => l.textAr)));
  ok(`monthly arrears ${amount} opens bank`,
    line?.action?.type === 'open_bank', JSON.stringify(line?.action));
}
const dailyLine: any = arrearsLine(daily(120));
ok('daily arrears named', !!dailyLine,
  JSON.stringify(daily(120).map((l: any) => l.textAr)));
ok('daily arrears opens bank',
  dailyLine?.action?.type === 'open_bank', JSON.stringify(dailyLine?.action));

// No arrears: both summaries stay quiet about them.
ok('monthly quiet at zero arrears', !arrearsLine(monthly(0)));
ok('daily quiet at zero arrears', !arrearsLine(daily(0)));

for (const line of [arrearsLine(monthly(120)), arrearsLine(monthly(900)), dailyLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('arrears line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31379 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
