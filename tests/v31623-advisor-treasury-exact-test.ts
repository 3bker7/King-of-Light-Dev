// V3.1623 — advisor monthly/daily treasury and upkeep-available
// lines still added raw treasury/palace silver: forged 9000
// silver invented +90 gold on the player's face, NaN hid real
// gold, negative subtracted gold, and forged silver could hide
// the upkeep warning. All now use treasuryExactGold (forged
// clamped 99.5, NaN/negative zero) like sibling wallet faces.
// Display/warning only; no frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { formatGoldAmountAr, treasuryExactGold } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1623, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31623-advisor-treasury-exact-test.ts'"));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('no raw input treasury silver face',
  !advisor.includes('input.gold + (input.treasurySilver ?? 0) / 100'));
ok('no raw palace silver available',
  !advisor.includes('(input.palaceSilver ?? 0) / 100'));
ok('advisor input treasury exact used',
  (advisor.match(/treasuryExactGold\(input\.gold, input\.treasurySilver\)/g) ?? []).length >= 5);

// Behaviour: daily full-treasury line with forged silver must not
// invent gold; NaN silver must not hide the real treasury.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const daily = (treasurySilver: number) => computeDailyBriefing({
  day: 1, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: 4000,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
  palaceGold: s.palaceOfPeople.gold, treasurySilver,
  palaceSilver: 0, lastMonthStats: s.lastMonthStats,
  salaryMode: s.salarySystem?.mode,
  minimumWageGold: s.minimumWageGold,
} as any);
const treasuryLine = (treasurySilver: number) =>
  [...daily(treasurySilver).guidance, ...daily(treasurySilver).events]
    .map((l: any) => l.textAr)
    .find((t: string) => t.includes('الخزينة ممتلئة')) ?? '';

ok('forged silver invents no gold',
  treasuryLine(9000).includes('4000 ذهب و99.5 فضة'), treasuryLine(9000));
ok('nan silver keeps real gold',
  treasuryLine(NaN).includes('(4000 ذهب)'), treasuryLine(NaN));
ok('negative silver subtracts nothing',
  treasuryLine(-5000).includes('(4000 ذهب)'), treasuryLine(-5000));
ok('real half silver kept',
  treasuryLine(99.5).includes('4000 ذهب و99.5 فضة'), treasuryLine(99.5));
ok('treasury line under 12 words',
  words(treasuryLine(99.5)) < 12, treasuryLine(99.5));

ok('exact helper forged clamped',
  formatGoldAmountAr(treasuryExactGold(4000, 9000)) === '4000 ذهب و99.5 فضة');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31623 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
