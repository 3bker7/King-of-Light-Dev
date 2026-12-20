// V3.1592 — the advisor «صيانة قادمة» lines (monthly + daily)
// named crown upkeep as bare decimal gold («0.375 ذهب»): upkeep
// is 0.5 gold per built slot times the age factor, so early
// months are fractional gold hiding the silver part. Both lines
// now name gold/silver through formatGoldAmountAr.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing, computeDailyBriefing } from '../src/game/advisor';
import { crownUpkeepDue } from '../src/game/classes';
import { formatGoldAmountAr } from '../src/game/silver';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1592, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31592-upkeep-silver-name-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
// Month 2: age factor 1/4, so each built slot owes 0.125 gold.
const due = crownUpkeepDue(s.cubes, s.population, 2);
ok('early upkeep is fractional gold', due > 0 && !Number.isInteger(due), String(due));
ok('fractional upkeep names silver',
  formatGoldAmountAr(0.375) === '37.5 فضة', formatGoldAmountAr(0.375));
ok('gold-and-silver upkeep names both',
  formatGoldAmountAr(2.375) === '2 ذهب و37.5 فضة', formatGoldAmountAr(2.375));

const monthly = computeAdvisorBriefing({
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0 },
  citizens: s.citizens, totalMonths: 2,
  peoplesBank: s.peoplesBank, cubes: s.cubes,
  prices: createInitialPrices(), gold: 0,
  palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
  citizenWealth: 0, population: s.population, satisfaction: 85,
  warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
} as never).lines;
const daily = computeDailyBriefing({
  day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: 0,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 2, chains: s.chains,
  peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
  treasurySilver: 0,
  lastMonthStats: s.lastMonthStats, playerLevel: 2,
} as never).guidance;

for (const [name, lines] of [['monthly', monthly], ['daily', daily]] as const) {
  const line: any = (lines as any[]).find((l: any) =>
    l.textAr?.includes('صيانة قادمة'));
  ok(`${name} upkeep line exists`, !!line);
  if (line) {
    ok(`${name} upkeep not decimal gold`,
      !/\d+\.\d+\s*ذهب/.test(line.textAr), line.textAr);
    ok(`${name} upkeep names gold/silver`,
      line.textAr.includes(`صيانة قادمة ${formatGoldAmountAr(due)}`), line.textAr);
    ok(`${name} line under 12 words`,
      line.textAr.split(/\s+/).filter(Boolean).length < 12, line.textAr);
    ok(`${name} grammar gate passes`, checkGrammar(line.textAr).pass, line.textAr);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31592 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
