// V3.1539 — citizen wage silver settles in half steps to 99.5 and
// share payment reads the exact half (purseOf), but the shares
// panel floored the purse at 99: a buyer holding 99.5 silver was
// shown as 99, and the no-buyer line named 99 against the price.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { shareOfferNoBuyerLineAr } from '../src/game/assetShares';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1539, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31539-share-purse-half-silver-test.ts'"));

// Richest purse keeps its half against the price.
ok('open richest half named',
  shareOfferNoBuyerLineAr({ inShufa: false, priceSilver: 100, adultCount: 2, richestPurseSilver: 99.5 })
    === 'أغنى بالغ 99.5 فضة، الثمن 1 ذهب',
  String(shareOfferNoBuyerLineAr({ inShufa: false, priceSilver: 100, adultCount: 2, richestPurseSilver: 99.5 })));
ok('shufa richest half named',
  shareOfferNoBuyerLineAr({ inShufa: true, priceSilver: 300, adultCount: 1, richestPurseSilver: 298.5 })
    === 'أغنى شريك 2 ذهب و98.5 فضة، الثمن 3 ذهب',
  String(shareOfferNoBuyerLineAr({ inShufa: true, priceSilver: 300, adultCount: 1, richestPurseSilver: 298.5 })));
ok('half purse covering price stays silent',
  shareOfferNoBuyerLineAr({ inShufa: false, priceSilver: 99, adultCount: 1, richestPurseSilver: 99.5 }) === null);
ok('whole silver unchanged',
  shareOfferNoBuyerLineAr({ inShufa: false, priceSilver: 500, adultCount: 3, richestPurseSilver: 499 })
    === 'أغنى بالغ 4 ذهب و99 فضة، الثمن 5 ذهب');

// Panel purse keeps the half, forged clamped at 99.5.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel purse keeps half silver',
  panel.includes('Math.min(99.5') && !panel.includes('Math.floor(c.wageSilver'),
  'purseSilver still floors wageSilver');

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31539 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
