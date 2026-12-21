// V3.1842 — Advisor bank-loan fax printed repaid gold as a
// bare ratio («سُدّد 2/11 ذهب») while the sibling missed
// line names its counted noun («تعثر 2 مرتين»). Name both
// amounts via the existing formatGoldAmountAr. Display only.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1842, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31842-advisor-loan-paid-gold-count-test.ts'"));

const fax: any = {
  id: 'fax-bank-missed-1', month: 0, office: 'bank',
  textAr: 'قسط متعثر', status: 'unread',
};
const dataFor = (paidSoFar: number, repayable: number, missedCount = 2) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.bankLoans = [{ status: 'active', paidSoFar, repayable, missedCount }];
  return adviseFax(fax, s).dataAr;
};

const cases: Array<[string, number, number, string]> = [
  ['paid dual of many', 2, 11, 'قرض حسن: سُدّد 2 ذهب من 11 ذهب'],
  ['paid few of few', 3, 10, 'قرض حسن: سُدّد 3 ذهب من 10 ذهب'],
  ['paid zero', 0, 5, 'قرض حسن: سُدّد 0 فضة من 5 ذهب'],
  ['paid half gold', 0.5, 2, 'قرض حسن: سُدّد 50 فضة من 2 ذهب'],
];
for (const [name, paid, repayable, want] of cases) {
  const data = dataFor(paid, repayable);
  ok(name, data.split('\n')[0] === want, JSON.stringify(data));
  ok(`${name} under 12 words`, words(want) < 12, want);
  ok(`${name} no bare ratio`,
    !data.includes(`${paid}/${repayable}`), data);
}
ok('missed line still named',
  dataFor(2, 11).split('\n')[1] === 'تعثر 2 مرتين من 3 مرات',
  dataFor(2, 11));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source clean bare paid ratio',
  !src.includes('سُدّد ${activeLoan.paidSoFar}/'));
ok('helper used paidSoFar',
  src.includes('formatGoldAmountAr(activeLoan.paidSoFar)'));
ok('helper used repayable',
  src.includes('formatGoldAmountAr(activeLoan.repayable)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
