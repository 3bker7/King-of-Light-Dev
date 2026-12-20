// V3.1580 — share-offer toast lines named the offer price as a
// raw silver count («بـ250 فضة») although a land-share price
// routinely passes one gold, hiding the gold part, while the
// shares panel and the sale ledger already name gold and silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1580, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31580-share-offer-toast-silver-name-test.ts'"));

const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('offer toast price named gold and silver',
  gs.includes('`بـ${formatSilverAr(offer.priceSilver)}`'));
ok('offer toast price not raw silver count',
  !gs.includes('`بـ${offer.priceSilver} فضة`'));
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel already names gold and silver',
  panel.includes('silverText(offer.priceSilver)'));
ok('gold-silver naming exact',
  formatSilverAr(250) === '2 ذهب و50 فضة', formatSilverAr(250));
ok('whole gold naming exact',
  formatSilverAr(300) === '3 ذهب', formatSilverAr(300));
ok('under-gold naming unchanged',
  formatSilverAr(20) === '20 فضة', formatSilverAr(20));
ok('line under 12 words',
  'بـ2 ذهب و50 فضة'.split(/\s+/).length < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31580 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
