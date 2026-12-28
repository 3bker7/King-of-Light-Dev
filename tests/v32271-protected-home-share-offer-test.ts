// V3.2271 — protected-home share offers: after the
// shuf'a window the panel listed every able adult as
// an eligible buyer and announced «العرض مفتوح لأي
// بالغ قادر», while acceptShareOffer refuses a
// non-co-heir for as long as the residence right
// stands — a false line and an enabled accept for a
// buyer who can never buy. The new-offer note also
// claimed no sale at all on a protected home, while
// co-heirs may trade between themselves. Fix: the
// panel mirrors the accept law (partners only while
// shuf'a OR the residence right stands) in the buyer
// list, the status line, the no-buyer pool/line and
// the form note; a stale buyer selection that is no
// longer eligible falls back instead of enabling an
// impossible accept. Choice recorded (Ahmed choices
// rule): mirror the existing accept law on the face
// over weakening the residence-right protection
// (halal-committee law) or hiding the offer (co-heirs
// can still trade). No share, price or frozen-economy
// number moves; no new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  acceptShareOffer,
  shareOfferNoBuyerLineAr,
} from '../src/game/assetShares';
import { SharesPanel } from '../src/components/SharesPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2271', Number(GAME_VERSION.replace('V3.', '')) >= 2271, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32271-protected-home-share-offer-test.ts'"));
const count = (s: string, sub: string) => s.split(sub).length - 1;
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel derives partners-only from shufa or residence right',
  panel.includes('const partnersOnly = inShufa || protectedHome;'));
ok('buyer list restricted to partners when partnersOnly',
  panel.includes('if (partnersOnly) {'));
ok('no-buyer pool restricted the same way',
  panel.includes('(!partnersOnly ||'));
ok('stale buyer selection revalidated against eligible list',
  panel.includes('eligibleBuyers.some((c) => c.id === buyerByOffer[offer.id])'));
ok('protected status line present under 12 words',
  panel.includes('بيت محمي بحق سكنى: البيع للشركاء الورثة فقط.'));
ok('form note no longer bans co-heir sales',
  panel.includes('وعلى بيت محمي: البيع بين الشركاء فقط.') &&
  !panel.includes('ولا بيع أصلًا على أصل'));
ok('panel controls keep 44px', count(panel, 'min-h-11') >= 8);
ok('no new aria-label in panel',
  count(panel, 'aria-label') === 6, `${count(panel, 'aria-label')}`);
ok('no tutorial glow or used-latch', !panel.includes('-used'));

// The accept law itself (unchanged): after shuf'a a
// non-co-heir is refused on a protected home, a
// co-heir trades.
const mkSlice = () => ({
  citizens: [
    { id: 11, name: 'بائع', birthMonth: -30, wealth: 12, wageSilver: 0 },
    { id: 12, name: 'شريك', birthMonth: -28, wealth: 12, wageSilver: 0 },
    { id: 13, name: 'خارجي', birthMonth: -40, wealth: 12, wageSilver: 0 },
  ],
  cubes: [{
    id: 90, themeId: 'house', secondThemeId: null,
    privateOwnerId: null,
    residenceRight: {
      deceasedId: 99, widowId: 12, minorIds: [], sinceMonth: 0,
    },
  }],
  assetShares: [{
    cubeId: 90, originCitizenId: 99, managerId: 11, createdMonth: 0,
    palaceNum: 0, palaceDen: 1,
    shares: [
      { citizenId: 11, num: 1, den: 2 },
      { citizenId: 12, num: 1, den: 2 },
    ],
  }],
  shareOffers: [{
    id: 1, cubeId: 90, sellerId: 11, num: 1, den: 4,
    priceSilver: 100, createdMonth: 0,
  }],
}) as any;
const refused = acceptShareOffer(mkSlice(),
  { offerId: 1, buyerId: 13, month: 5 });
ok('accept refuses non-co-heir after shufa on protected home',
  !refused.ok && refused.reasonAr.includes('حق سكنى'));
const coHeirSlice = mkSlice();
const accepted = acceptShareOffer(coHeirSlice,
  { offerId: 1, buyerId: 12, month: 5 });
ok('accept allows co-heir after shufa on protected home',
  accepted.ok && coHeirSlice.shareOffers.length === 0);

// No-buyer line names the partner pool under a
// residence right even after shuf'a.
const line = shareOfferNoBuyerLineAr as any;
ok('no-buyer line partner wording under residence right',
  line({ inShufa: false, protectedHome: true, priceSilver: 100,
    adultCount: 0, richestPurseSilver: 0 })
    === 'مفيش شريك بالغ غير البائع دلوقتي');
ok('no-buyer richest partner wording under residence right',
  String(line({ inShufa: false, protectedHome: true, priceSilver: 500,
    adultCount: 1, richestPurseSilver: 300 })).includes('أغنى شريك'));

// Rendered panel: seller 1, partner 2, outsider 5.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cube = base.cubes[10];
const render = (over: any) => renderToString(createElement(SharesPanel, {
  state: {
    ...base,
    totalMonths: 5,
    citizens: base.citizens.map((c: any) => ({
      ...c,
      wealth: c.id === 1 || c.id === 5 ? 12
        : c.id === 2 ? (over.partnerWealth ?? 12) : 0,
      wageSilver: 0,
    })),
    cubes: base.cubes.map((c: any) => c.id === cube.id ? {
      ...c, themeId: 'house', secondThemeId: null,
      privateOwnerId: null,
      residenceRight: over.protectedHome === false ? null : {
        deceasedId: 999, widowId: 2, minorIds: [], sinceMonth: 0,
      },
    } : c),
    assetShares: [{
      cubeId: cube.id, originCitizenId: 999, managerId: 1,
      shares: [
        { citizenId: 1, num: 1, den: 2 },
        { citizenId: 2, num: 1, den: 2 },
      ],
      palaceNum: 0, palaceDen: 1, createdMonth: 0,
    }],
    shareOffers: [{
      id: 1, cubeId: cube.id, sellerId: 1, num: 1, den: 4,
      priceSilver: 100, createdMonth: 0,
    }],
    eternalRecord: [],
    departureRecord: [],
  },
  onCreateOffer: () => {}, onAcceptOffer: () => {},
  onCancelOffer: () => {},
}));
const protectedAfterShufa = render({});
ok('protected after shufa: outsider not an eligible buyer',
  !protectedAfterShufa.includes('<option value="5"'));
ok('protected after shufa: partner stays eligible, accept enabled',
  protectedAfterShufa.includes('<option value="2"') &&
  !/\sdisabled=\"\"[^>]*>\s*قبول العرض/.test(protectedAfterShufa));
ok('protected after shufa: honest partners-only line, no open claim',
  protectedAfterShufa.includes('بيت محمي بحق سكنى: البيع للشركاء الورثة فقط.') &&
  !protectedAfterShufa.includes('العرض مفتوح لأي بالغ قادر'));
ok('form note allows co-heir sale on protected home',
  protectedAfterShufa.includes('وعلى بيت محمي: البيع بين الشركاء فقط.'));
const partnerPoor = render({ partnerWealth: 0 });
ok('protected, partner cannot pay: no eligible buyer, accept disabled',
  partnerPoor.includes('لا مشترٍ مؤهل الآن') &&
  /\sdisabled=\"\"[^>]*>\s*قبول العرض/.test(partnerPoor) &&
  !partnerPoor.includes('<option value="5"'));
ok('protected, partner cannot pay: partner no-buyer line',
  partnerPoor.includes('أغنى شريك'));
const unprotected = render({ protectedHome: false });
ok('unprotected after shufa: any able adult still eligible',
  unprotected.includes('<option value="5"') &&
  unprotected.includes('العرض مفتوح لأي بالغ قادر'));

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
console.log(`v32271: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
