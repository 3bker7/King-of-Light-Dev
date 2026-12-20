// V3.1619 — the settled-estate header in the palace offices read
// estate.goldTotal (whole gold only): a silver-only estate whose
// pool is 99.5 silver named «سُوّيت التركة (0 ذهب)» while the lines
// below distribute that silver, and 19 gold + 99.5 silver hid the
// silver. The exact pool is estate.poolSilver (V3.1549 purse joins
// it) and formatSilverAmountAr already names it gold/silver on the
// distribution lines. Display only; no gate or frozen-economy
// number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAmountAr } from '../src/game/inheritance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1619, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31619-estate-header-pool-silver-test.ts'"));

const offices = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('estate header names exact pool',
  offices.includes('formatSilverAmountAr(estate.poolSilver)'));
ok('estate header no whole-gold total',
  !offices.includes('({estate.goldTotal} ذهب)'));

// Real pools: half silver kept and named gold/silver.
ok('silver-only pool named silver',
  formatSilverAmountAr(99.5) === '99.5 فضة', formatSilverAmountAr(99.5));
ok('gold plus half silver named both',
  formatSilverAmountAr(1999.5) === '19 ذهب و99.5 فضة',
  formatSilverAmountAr(1999.5));
ok('whole gold plain', formatSilverAmountAr(1900) === '19 ذهب',
  formatSilverAmountAr(1900));
ok('empty pool zero silver', formatSilverAmountAr(0) === '0 فضة',
  formatSilverAmountAr(0));

// Forged values never invent money on the face.
ok('nan pool zero', formatSilverAmountAr(NaN) === '0 فضة',
  formatSilverAmountAr(NaN));
ok('negative pool zero', formatSilverAmountAr(-500) === '0 فضة',
  formatSilverAmountAr(-500));

ok('header line under 12 words',
  words(`سُوّيت التركة (${formatSilverAmountAr(1999.5)}) في شهر 12`) < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31619 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
