// V3.1381 — the projected-payroll lines in the monthly and
// daily advisor summaries warn high with no action, while the
// arrears lines for the same wages open the bank (V3.1379).
// Advice must take the player to the place; both summaries now
// open the bank when the coming payroll strains resources.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1381, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31381-advisor-payroll-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

const monthly = (gold: number, salaryMode: any = 'monthly') =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    salaryMode, minimumWageGold: s.minimumWageGold,
  } as never).lines;
const daily = (gold: number, salaryMode: any = 'monthly') =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold,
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
    salaryMode, minimumWageGold: s.minimumWageGold,
  } as never).guidance;

const payrollLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('رواتب') &&
    l.textAr.includes('قادمة'));

// Coming payroll beyond a quarter of payable resources: both.
const mPay: any = payrollLine(monthly(0));
ok('monthly coming payroll named', !!mPay,
  JSON.stringify(monthly(0).map((l: any) => l.textAr)));
ok('monthly coming payroll opens bank',
  mPay?.action?.type === 'open_bank', JSON.stringify(mPay?.action));
const dPay: any = payrollLine(daily(0));
ok('daily coming payroll named', !!dPay,
  JSON.stringify(daily(0).map((l: any) => l.textAr)));
ok('daily coming payroll opens bank',
  dPay?.action?.type === 'open_bank', JSON.stringify(dPay?.action));

// Daily salary mode names the same strain, same place.
const dDaily: any = payrollLine(daily(0, 'daily'));
ok('daily-mode payroll named', !!dDaily);
ok('daily-mode payroll opens bank',
  dDaily?.action?.type === 'open_bank', JSON.stringify(dDaily?.action));

// Affordable payroll and no salary system: quiet.
ok('monthly quiet when payroll affordable', !payrollLine(monthly(1000000)));
ok('daily quiet when payroll affordable', !payrollLine(daily(1000000)));
ok('monthly quiet without salary system',
  !payrollLine(monthly(0, null)));
ok('daily quiet without salary system',
  !payrollLine(daily(0, null)));

for (const line of [mPay, dPay, dDaily]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('payroll line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31381 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
