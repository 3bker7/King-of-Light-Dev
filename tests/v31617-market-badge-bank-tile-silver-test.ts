// V3.1617 — two raw-silver faces remained: the world-market
// «مستحقاتي» tab badge showed a bare silver count with no
// currency (7500 while the tab body names «75 ذهب»), and the
// People's Bank gold tile read raw peoplesBank.silver (forged
// 10000 named «10000 فضة» hiding 100 gold, NaN named «NaN»).
// Both must name gold/silver exactly like their sibling faces.
// Display only; no gate or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr, formatSilverAr, treasuryExactGold } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1617, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31617-market-badge-bank-tile-silver-test.ts'"));

const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('claims badge names currency',
  (market.match(/\{formatSilverAr\(pendingClaimSilver\)\}/g) ?? []).length >= 2);
ok('claims badge no bare silver count',
  !/>\s*\{pendingClaimSilver\}\s*</.test(market));

const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank gold tile exact purse',
  bank.includes('formatGoldAmountAr(treasuryExactGold(state.peoplesBank.gold, state.peoplesBank.silver))'));
ok('bank gold tile no raw silver',
  !bank.includes('${state.peoplesBank.silver} فضة'));

// Badge and tab body now agree: 7500 silver is 75 gold, named.
ok('badge 7500 named gold', formatSilverAr(7500) === '75 ذهب', formatSilverAr(7500));
ok('badge half silver kept', formatSilverAr(199.5) === '1 ذهب و99.5 فضة',
  formatSilverAr(199.5));
ok('badge silver only', formatSilverAr(40) === '40 فضة', formatSilverAr(40));

// Bank tile: forged silver clamped, NaN zero, real half kept.
ok('bank forged clamped',
  formatGoldAmountAr(treasuryExactGold(0, 10000)) === '99.5 فضة',
  formatGoldAmountAr(treasuryExactGold(0, 10000)));
ok('bank nan zero',
  formatGoldAmountAr(treasuryExactGold(500, NaN)) === '500 ذهب',
  formatGoldAmountAr(treasuryExactGold(500, NaN)));
ok('bank real half kept',
  formatGoldAmountAr(treasuryExactGold(19, 99.5)) === '19 ذهب و99.5 فضة',
  formatGoldAmountAr(treasuryExactGold(19, 99.5)));

ok('badge line under 12 words', words(`مستحقاتي ${formatSilverAr(7500)}`) < 12);
ok('bank tile line under 12 words',
  words(`ذهب البنك ${formatGoldAmountAr(treasuryExactGold(19, 99.5))}`) < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31617 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
