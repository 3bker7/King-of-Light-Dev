// V3.1869 — loan-term faces printed the term list with one fixed
// singular noun («المدة 3 أو 6 أو 12 شهر») in bankView and the
// take-loan rejection, while sibling month faces name each count
// (monthsCountAr). Display only.
import { readFileSync } from 'node:fs';
import { executeTakeLoan } from '../src/game/bank';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1869, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31869-loan-terms-months-count-test.ts'"));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const view = bankRequestSourceRepaymentView(state);
const durationLine = view.linesAr.find((l) => l.startsWith('المدة')) ?? '';
ok('bank view terms counted',
  durationLine === 'المدة 3 أشهر أو 6 أشهر أو 12 شهر', durationLine);
ok('bank view line under 12 words', words(durationLine) < 12, durationLine);

const rejected = executeTakeLoan(state, {
  principal: 100, termMonths: 5 as never, collateralCubeIds: [],
});
ok('rejection terms counted',
  rejected.errorAr ===
    'المدة 3 أشهر أو 6 أشهر أو 12 شهر — اختار واحدة',
  rejected.errorAr ?? '');
ok('rejection line under 12 words',
  words(rejected.errorAr ?? '') < 12, rejected.errorAr ?? '');

const bankSrc = readFileSync('src/game/bank.ts', 'utf8');
const viewSrc = readFileSync('src/game/bankView.ts', 'utf8');
ok('no bare term join in bank',
  !bankSrc.includes("${LOAN_TERMS.join(' أو ')} شهر"));
ok('no bare term join in bankView',
  !viewSrc.includes("${LOAN_TERMS.join(' أو ')} شهر"));

for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
