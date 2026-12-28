// V3.2272 — in-session sole-ownership collapse
// zombies a sibling share offer (V3.2270 residual):
// A holds 1/2 with his own 1/4 offer standing, then
// buys B's 1/2 and reaches 100% — acceptShareOffer
// collapses the record, but A's standing offer
// survived on the dead record as a panel card with
// an enabled accept that could only fail with
// «سجل الأنصبة لم يعد موجودًا» until the next
// sanitize boundary. Fix: when the record collapses
// in-session, every remaining offer on that cube
// dies with it, mirroring the V3.2270 boundary law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  acceptShareOffer,
  createShareOffer,
} from '../src/game/assetShares';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2272', Number(GAME_VERSION.replace('V3.', '')) >= 2272, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32272-collapse-sibling-share-offer-test.ts'"));

const citizen = (id: number) =>
  ({ id, birthMonth: 0, wealth: 100, wageSilver: 0 }) as any;
const record = (cubeId: number, shares: [number, number, number][]) => ({
  cubeId, originCitizenId: 1, managerId: 11, createdMonth: 0,
  palaceNum: 0, palaceDen: 1,
  shares: shares.map(([citizenId, num, den]) =>
    ({ citizenId, num, den })),
}) as any;
const cube = (id: number, extra: any = {}) => ({
  id, row: 1, col: 2, themeId: null, secondThemeId: null,
  owner: 'player', privateOwnerId: 11, ...extra,
}) as any;

// Collapse: A's own standing offer must die with
// the record his purchase collapses; an offer on
// another cube is untouched.
const trade: any = {
  citizens: [citizen(11), citizen(12), citizen(13)],
  cubes: [cube(90), cube(93)],
  assetShares: [
    record(90, [[11, 1, 2], [12, 1, 2]]),
    record(93, [[11, 1, 2], [13, 1, 2]]),
  ],
  shareOffers: [],
};
ok('A standing offer created',
  createShareOffer(trade, {
    sellerId: 11, cubeId: 90, num: 1, den: 4,
    priceSilver: 100, month: 600, nextOfferId: 1,
  }).ok);
ok('B whole-half offer created',
  createShareOffer(trade, {
    sellerId: 12, cubeId: 90, num: 1, den: 2,
    priceSilver: 100, month: 600, nextOfferId: 2,
  }).ok);
ok('other-cube offer created',
  createShareOffer(trade, {
    sellerId: 13, cubeId: 93, num: 1, den: 4,
    priceSilver: 100, month: 600, nextOfferId: 3,
  }).ok);
const collapsed = acceptShareOffer(trade,
  { offerId: 2, buyerId: 11, month: 601 });
ok('purchase collapses to sole owner',
  collapsed.ok && collapsed.collapsedToCitizenId === 11 &&
  !trade.assetShares.some((r: any) => r.cubeId === 90));
ok('sibling offer dies with collapsed record',
  !trade.shareOffers.some((o: any) => o.cubeId === 90),
  JSON.stringify(trade.shareOffers.map((o: any) => o.id)));
ok('other-cube offer untouched',
  trade.shareOffers.some((o: any) => o.id === 3) &&
  trade.assetShares.some((r: any) => r.cubeId === 93));
ok('sole owner operates the asset',
  trade.cubes[0].privateOwnerId === 11);
ok('price moved exactly once',
  trade.citizens[0].wealth === 99 &&
  trade.citizens[1].wealth === 101);

// No collapse: a partial purchase keeps the record
// and the buyer's backed sibling offer standing.
const partial: any = {
  citizens: [citizen(11), citizen(12)],
  cubes: [cube(90)],
  assetShares: [record(90, [[11, 1, 2], [12, 1, 2]])],
  shareOffers: [],
};
createShareOffer(partial, {
  sellerId: 11, cubeId: 90, num: 1, den: 4,
  priceSilver: 100, month: 600, nextOfferId: 1,
});
createShareOffer(partial, {
  sellerId: 12, cubeId: 90, num: 1, den: 4,
  priceSilver: 100, month: 600, nextOfferId: 2,
});
const bought = acceptShareOffer(partial,
  { offerId: 2, buyerId: 11, month: 601 });
ok('partial purchase keeps record and sibling offer',
  bought.ok && !bought.collapsedToCitizenId &&
  partial.assetShares.length === 1 &&
  partial.shareOffers.some((o: any) => o.id === 1));

// Protected home: sole ownership keeps the record
// (the right binds it), so the sibling offer stays
// backed and standing.
const home: any = {
  citizens: [citizen(11), citizen(12)],
  cubes: [cube(92, {
    themeId: 'house',
    residenceRight: {
      deceasedId: 1, widowId: 12, minorIds: [],
      sinceMonth: 0,
    },
  })],
  assetShares: [record(92, [[11, 1, 2], [12, 1, 2]])],
  shareOffers: [],
};
createShareOffer(home, {
  sellerId: 11, cubeId: 92, num: 1, den: 4,
  priceSilver: 100, month: 600, nextOfferId: 1,
});
createShareOffer(home, {
  sellerId: 12, cubeId: 92, num: 1, den: 2,
  priceSilver: 100, month: 600, nextOfferId: 2,
});
const homeBought = acceptShareOffer(home,
  { offerId: 2, buyerId: 11, month: 601 });
ok('protected home keeps record and sibling offer',
  homeBought.ok && !homeBought.collapsedToCitizenId &&
  home.assetShares.length === 1 &&
  home.shareOffers.some((o: any) => o.id === 1));

// Panel face unchanged: no new aria-label (tutorial
// glow safe), controls keep 44px, no used-latch.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch',
  !panel.includes('-used'));
// Geometry 390x844 from proven classes (not live
// DOM): palace panel max-w-[520px] inside 366,
// max-h-[82dvh] = 692 of 844.
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32272: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
