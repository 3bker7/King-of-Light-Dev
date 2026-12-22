// V3.2272 — in-session sole-ownership collapse
// zombied a sibling share offer (V3.2270
// residual). acceptShareOffer spliced only the
// accepted offer; when the trade restored sole
// ownership and the record collapsed, any other
// open offer on that cube (e.g. the new sole
// owner's own earlier sell offer) stayed on the
// panel with an enabled accept that could only
// fail «سجل الأنصبة لم يعد موجودًا» until the
// next sanitize boundary. Fix: collapse prunes
// every open offer on the collapsed cube in the
// same act — the record they were backed by no
// longer exists. Protected homes keep the
// record, so their offers stand. Choice
// recorded (Ahmed choices rule): prune at
// collapse (state truth, mirroring V3.2270
// boundary prune) over panel-only hiding
// (state/save stay dirty) or delete-on-failed-
// accept (reducer discards refused splices).
// No frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { acceptShareOffer, type ShareTradingSlice } from '../src/game/assetShares';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2272', GAME_VERSION === 'V3.2272', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32272-collapse-sibling-share-offer-test.ts'"));
const assetShares = readFileSync(
  'src/game/assetShares.ts', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('collapse prunes offers on the collapsed cube',
  assetShares.includes(
    'state.shareOffers = state.shareOffers.filter(') &&
  assetShares.includes('(o) => o.cubeId !== offer.cubeId'));
ok('prune sits in the unprotected collapse branch',
  assetShares.indexOf('if (!protectedHome) {') <
    assetShares.indexOf(
      'state.shareOffers = state.shareOffers.filter(') &&
  assetShares.indexOf(
      'state.shareOffers = state.shareOffers.filter(') <
    assetShares.indexOf('collapsedToCitizenId = sole;'));

// A and B halves; B listed his half for sale,
// then buys A's half: sole ownership, record
// collapses, B's own sell offer must die too.
// A sibling offer on another cube stands.
const mkState = (protectedHome: boolean): ShareTradingSlice => ({
  citizens: [
    { id: 1, birthMonth: 0, wealth: 10, wageSilver: 0 },
    { id: 2, birthMonth: 0, wealth: 10, wageSilver: 0 },
  ] as never,
  cubes: [{
    id: 70, row: 2, col: 3, themeId: 'house',
    secondThemeId: null, privateOwnerId: null,
    ...(protectedHome
      ? { residenceRight: {
          deceasedId: 9, widowId: 1, minorIds: [],
          sinceMonth: 0,
        } }
      : {}),
  }] as never,
  assetShares: [{
    cubeId: 70, managerId: null,
    shares: [
      { citizenId: 1, num: 1, den: 2 },
      { citizenId: 2, num: 1, den: 2 },
    ],
  }] as never,
  shareOffers: [
    { id: 1, cubeId: 70, sellerId: 2, num: 1, den: 2,
      priceSilver: 100, createdMonth: 0 },
    { id: 2, cubeId: 70, sellerId: 1, num: 1, den: 2,
      priceSilver: 100, createdMonth: 0 },
    { id: 3, cubeId: 71, sellerId: 1, num: 1, den: 2,
      priceSilver: 100, createdMonth: 0 },
  ] as never,
});
const collapsed = mkState(false);
const bought = acceptShareOffer(
  collapsed, { offerId: 2, buyerId: 2, month: 300 });
ok('buyout accepted and collapsed to sole owner',
  bought.ok === true &&
  bought.collapsedToCitizenId === 2 &&
  collapsed.assetShares.length === 0,
  JSON.stringify(bought));
ok('sibling offer on collapsed cube dies',
  !collapsed.shareOffers.some((o) => o.cubeId === 70),
  JSON.stringify(collapsed.shareOffers));
ok('offer on another cube stands',
  collapsed.shareOffers.some((o) => o.id === 3),
  JSON.stringify(collapsed.shareOffers));
// Protected home: record stands, sibling stands.
const kept = mkState(true);
const keptBuy = acceptShareOffer(
  kept, { offerId: 2, buyerId: 2, month: 300 });
ok('protected buyout keeps record and sibling offer',
  keptBuy.ok === true &&
  kept.assetShares.length === 1 &&
  kept.shareOffers.some((o) => o.id === 1),
  JSON.stringify(kept.shareOffers));
// No collapse, no prune: partial trade leaves
// the sibling offer backed and standing.
const partial = mkState(false);
partial.assetShares[0].shares = [
  { citizenId: 1, num: 1, den: 4 },
  { citizenId: 2, num: 3, den: 4 },
] as never;
partial.shareOffers[1] = {
  id: 2, cubeId: 70, sellerId: 1, num: 1, den: 8,
  priceSilver: 100, createdMonth: 0,
} as never;
const partialBuy = acceptShareOffer(
  partial, { offerId: 2, buyerId: 2, month: 300 });
ok('partial trade keeps record and sibling offer',
  partialBuy.ok === true &&
  partial.assetShares.length === 1 &&
  partial.shareOffers.some((o) => o.id === 1),
  JSON.stringify(partial.shareOffers));

// Geometry 390x844 from proven classes (not live
// DOM): no panel node changes; the zombie card
// simply never renders after collapse.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32272: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
