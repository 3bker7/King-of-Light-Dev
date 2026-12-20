// V3.1491 — advisor payroll/upkeep warnings printed the available
// funds as a bare decimal with no currency («مواردك 11.25»,
// «المتاح 11.25») because available includes the silver purses
// (gold + silver/100). Name gold and silver like every other face.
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
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1491, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31491-advisor-available-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
// Available = 1 gold + 25 silver treasury, palace empty.
const funds = { gold: 1, treasurySilver: 25, palaceGold: 0, palaceSilver: 0 };

const monthly = computeAdvisorBriefing({
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0 },
  citizens: s.citizens, totalMonths: 24,
  peoplesBank: s.peoplesBank, cubes: s.cubes,
  prices: createInitialPrices(), ...funds,
  citizenWealth: 0, population: s.population, satisfaction: 85,
  warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
  salaryMode: 'monthly',
} as never).lines;
const daily = computeDailyBriefing({
  day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, ...funds,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 24, chains: s.chains,
  peoplesBank: s.peoplesBank,
  lastMonthStats: s.lastMonthStats, playerLevel: 2,
  salaryMode: 'monthly',
} as never).guidance;

for (const [name, lines] of [['monthly', monthly], ['daily', daily]] as const) {
  const pay: any = lines.find((l: any) => l.textAr.includes('رواتب قادمة'));
  ok(`${name} payroll warning present`, !!pay,
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`${name} payroll resources name gold and silver`,
    !!pay && pay.textAr.includes('مواردك 1 ذهب و25 فضة'), pay?.textAr);
  ok(`${name} payroll no bare decimal`,
    !!pay && !/\d+\.\d+/.test(pay.textAr), pay?.textAr);
  const up: any = lines.find((l: any) => l.textAr.includes('صيانة قادمة'));
  if (up) {
    ok(`${name} upkeep available names gold and silver`,
      up.textAr.includes('المتاح 1 ذهب و25 فضة'), up.textAr);
    ok(`${name} upkeep no bare decimal`, !/\d+\.\d+/.test(up.textAr), up.textAr);
  }
  for (const l of [pay, up]) {
    if (!l) continue;
    ok(`${name} line under 12 words`,
      l.textAr.split('\n').every((p: string) => words(p) < 12), l.textAr);
  }
}

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
