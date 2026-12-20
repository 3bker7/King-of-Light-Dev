// V3.1560 — share price and richest purse are silver totals routinely
// past one gold, and the offer card already names them gold and
// silver (silverText), but the no-buyer line named raw silver counts
// («معاه 298.5، الثمن 300 فضة») and the sale ledger label named the
// raw price, hiding the gold part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { shareOfferNoBuyerLineAr } from '../src/game/assetShares';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1560, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31560-share-money-silver-name-test.ts'"));

const open = shareOfferNoBuyerLineAr({
  inShufa: false, priceSilver: 300, adultCount: 2, richestPurseSilver: 298.5,
});
ok('open richest and price named gold and silver',
  open === `أغنى بالغ ${formatSilverAr(298.5)}، الثمن ${formatSilverAr(300)}`,
  String(open));
ok('open line not raw silver count',
  !!open && !open.includes('298.5، الثمن 300 فضة'), String(open));

const shufa = shareOfferNoBuyerLineAr({
  inShufa: true, priceSilver: 250, adultCount: 1, richestPurseSilver: 199.5,
});
ok('shufa richest and price named gold and silver',
  shufa === `أغنى شريك ${formatSilverAr(199.5)}، الثمن ${formatSilverAr(250)}`,
  String(shufa));

const small = shareOfferNoBuyerLineAr({
  inShufa: false, priceSilver: 100, adultCount: 2, richestPurseSilver: 99.5,
});
ok('under-gold purse keeps half named',
  small === `أغنى بالغ ${formatSilverAr(99.5)}، الثمن ${formatSilverAr(100)}`,
  String(small));

ok('covering purse stays silent',
  shareOfferNoBuyerLineAr({
    inShufa: false, priceSilver: 99, adultCount: 1, richestPurseSilver: 99.5,
  }) === null);

const src = readFileSync('src/game/assetShares.ts', 'utf8');
ok('sale ledger label names gold and silver',
  src.includes('مقابل ${formatSilverAr(offer.priceSilver)}'),
  'ledger label still raw silver');
ok('sale ledger label not raw silver count',
  !src.includes('مقابل ${offer.priceSilver} فضة'));

for (const line of [open, shufa, small]) {
  ok('line under 12 words',
    !!line && line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    String(line));
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31560 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
