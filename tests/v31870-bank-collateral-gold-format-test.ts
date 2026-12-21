// V3.1870 — bank collateral faces printed raw gold («الرهن 2.5 ذهب»)
// while sibling palace-gold faces in the same overlay use
// formatGoldAmountAr (exact gold+silver). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1870, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31870-bank-collateral-gold-format-test.ts'"));

ok('half gold named silver', formatGoldAmountAr(2.5) === '2 ذهب و50 فضة',
  formatGoldAmountAr(2.5));
ok('whole gold named', formatGoldAmountAr(11) === '11 ذهب',
  formatGoldAmountAr(11));
ok('shortfall line under 12 words',
  words(`ناقص رهن بقيمة ${formatGoldAmountAr(2.5)}`) < 12);

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('no raw collateral value', !src.includes('${collateralTotalValue} ذهب'));
ok('no raw collateral jsx', !src.includes('{collateralTotalValue} ذهب'));
ok('no raw principal in collateral reason',
  !src.includes('قيمتها ${effectivePrincipal} ذهب') &&
  !src.includes('القرض ${effectivePrincipal} ذهب'));
ok('no raw shortfall', !src.includes('${effectivePrincipal - collateralTotalValue} ذهب'));
ok('formatted collateral used',
  src.includes('formatGoldAmountAr(collateralTotalValue)'));
ok('formatted shortfall used',
  src.includes('formatGoldAmountAr(effectivePrincipal - collateralTotalValue)'));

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
