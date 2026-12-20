// V3.1616 — «ممتلكاتي» gold row and the advisor bank telegram
// treasury lines still read raw treasurySilver: forged silver
// (10000) named «100 ذهب» of treasury that does not exist,
// negative silver named negative gold, NaN named «NaN». All
// three faces must use treasuryExactGold (forged clamped 99.5,
// NaN zero) like the bank/istisna faces since V3.1613/V3.1615.
// Display only; no gate or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr, treasuryExactGold } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1616, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31616-possessions-treasury-exact-test.ts'"));

const possessions = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('possessions gold row exact treasury',
  possessions.includes('formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))'));
ok('possessions no raw treasury silver',
  !possessions.includes('state.gold + (state.treasurySilver ?? 0) / 100'));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor telegram treasury exact',
  (advisor.match(/treasuryExactGold\(state\.gold, state\.treasurySilver\)/g) ?? []).length >= 2);
ok('advisor no raw state treasury silver face',
  !advisor.includes('formatGoldAmountAr(state.gold + (state.treasurySilver ?? 0) / 100)'));

// Forged silver clamped at 99.5, never 100 invented gold.
ok('forged clamped', formatGoldAmountAr(treasuryExactGold(0, 10000)) === '99.5 فضة',
  formatGoldAmountAr(treasuryExactGold(0, 10000)));
ok('negative zero', formatGoldAmountAr(treasuryExactGold(10, -5000)) === '10 ذهب',
  formatGoldAmountAr(treasuryExactGold(10, -5000)));
ok('nan zero', formatGoldAmountAr(treasuryExactGold(10, NaN)) === '10 ذهب',
  formatGoldAmountAr(treasuryExactGold(10, NaN)));
ok('real half silver kept',
  formatGoldAmountAr(treasuryExactGold(19, 99.5)) === '19 ذهب و99.5 فضة',
  formatGoldAmountAr(treasuryExactGold(19, 99.5)));

const line = `ثروة بنك الشعب ${formatGoldAmountAr(5006)} · وخزينتك ${formatGoldAmountAr(treasuryExactGold(2173, 99.5))}`;
ok('telegram line under 12 words', words(line) < 12, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31616 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
