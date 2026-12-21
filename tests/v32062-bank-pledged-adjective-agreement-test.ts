// V3.2062 — bank pledged-land line printed fixed masculine
// «مرهون له 1 أرض» / «2 أرضان» / «11 أرضًا» while أرض is
// feminine; adjective now counted («مرهونة» 1/3/11,
// «مرهونتان» 2). Display only.
import { readFileSync } from 'node:fs';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2062, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32062-bank-pledged-adjective-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const withCollateral = (collateral: number) => ({
  ...fresh,
  bankLoans: [{
    status: 'active', repayable: 100, paidSoFar: 0, deferredDue: 0,
    termMonths: 12, monthsElapsed: 0,
    collateralCubeIds: Array.from({ length: collateral }, (_, i) => `c${i}`),
  } as never],
});
const line = (n: number) =>
  bankRequestSourceRepaymentView(withCollateral(n) as never).linesAr
    .find((l) => l.includes('له') && (l.includes('أرض') || l.includes('أراض'))) ?? '';

ok('pledged 1 feminine', line(1) === 'مرهونة له 1 أرض', line(1));
ok('pledged 2 dual', line(2) === 'مرهونتان له 2 أرضان', line(2));
ok('pledged 3 feminine plural', line(3) === 'مرهونة له 3 أراضٍ', line(3));
ok('pledged 11 feminine', line(11) === 'مرهونة له 11 أرضًا', line(11));
ok('every pledged line under 12 words',
  [1, 2, 3, 11].every((n) => words(line(n)) < 12));

const view = readFileSync('src/game/bankView.ts', 'utf8');
ok('no fixed masculine pledged', !view.includes('`مرهون له ${'));
ok('pledged counted in source',
  view.includes("countedVerbAr(loan.collateralCubeIds.length, 'مرهونة', 'مرهونتان', 'مرهونة')"));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
