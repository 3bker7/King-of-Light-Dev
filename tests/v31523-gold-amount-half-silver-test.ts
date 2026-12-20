// V3.1523 — formatGoldAmountAr rounded half silver UP to whole
// gold: treasury 50 gold + 99.5 silver showed "51 ذهب" on every
// face passing gold + purse/100. Copper-exact naming instead.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1523, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31523-gold-amount-half-silver-test.ts'"));

ok('treasury half silver not rounded to gold',
  formatGoldAmountAr(50 + 99.5 / 100) === '50 ذهب و99.5 فضة',
  formatGoldAmountAr(50.995));
ok('half silver alone named',
  formatGoldAmountAr(0.005) === '0.5 فضة', formatGoldAmountAr(0.005));
ok('shortfall half silver named',
  formatGoldAmountAr(1 - 99.5 / 100) === '0.5 فضة',
  formatGoldAmountAr(0.005));
ok('whole amounts unchanged',
  formatGoldAmountAr(12.34) === '12 ذهب و34 فضة' &&
  formatGoldAmountAr(51) === '51 ذهب' &&
  formatGoldAmountAr(0) === '0 فضة');
ok('negative keeps sign and half',
  formatGoldAmountAr(-50.995) === '-50 ذهب و99.5 فضة',
  formatGoldAmountAr(-50.995));
ok('lines under 12 words',
  [50.995, 0.005, -50.995].every(
    (v) => formatGoldAmountAr(v).split(/\s+/).length < 12));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31523 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
