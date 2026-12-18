// V3.976 — weather/pack + diamonds/King's Coin claims
// re-verified by execution: weather is a visual tier flag
// declared visual-only; the Pharaonic pack restyles five
// buildings plus ground and claims free with zero diamond
// charge; diamonds are unspendable; King's Coin has lifetime
// counters and no independent movement ledger, no market/
// bourse payment, no conversion to gold in hand. Face
// defects: store/palace chips still said «على المملكة»
// (whole-kingdom) for a five-building pack; the packages
// intro card listed four buildings and omitted the shop;
// the referral grant summary named the pack contents while
// its line breaks were swallowed in display, assembling a
// block above the under-12-words law. No economy numbers
// changed.
import { readFileSync } from 'node:fs';
import {
  graphicsQualityView,
  qualityTierSettings,
} from '../src/game/qualityGovernor';
import {
  THEME_PACKAGES,
  TESTING_FREE,
  getClaimChargeDiamonds,
  claimPackage,
  DEFAULT_VISUAL_SELECTION,
  PACKAGES_INTRO_CARD,
} from '../src/game/themePackages';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  createKingsCoinState,
  kingsCoinFundingView,
  kingsCoinLines,
} from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Weather execution: visual flag only, declared visual-only.
check('weather flag off at low tier, on above',
  qualityTierSettings(2).weather === false &&
    qualityTierSettings(1).weather === true &&
    qualityTierSettings(0).weather === true);
for (const tier of [0, 1, 2] as const) {
  const view = graphicsQualityView('auto', tier);
  check(`tier ${tier} declares weather visual only`,
    view.linesAr.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.') &&
      view.linesAr.includes('لا درجة تلمس اللعب أو الاقتصاد.'),
    view.linesAr.join(' | '));
}

// Pack execution: five buildings + ground, free claim.
const pharaonic = THEME_PACKAGES.pharaonic;
check('pharaonic pack restyles exactly five buildings',
  JSON.stringify(Object.keys(pharaonic.variants).sort()) ===
    JSON.stringify(['grand_market', 'house', 'mosque', 'palace', 'shop']),
  Object.keys(pharaonic.variants).join(','));
check('claim charge is zero diamonds during testing',
  TESTING_FREE && getClaimChargeDiamonds(pharaonic) === 0 &&
    claimPackage(DEFAULT_VISUAL_SELECTION, 'pharaonic')
      .ownedPackages.includes('pharaonic'));

// Diamonds execution/face: unspendable, declared everywhere.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Face defects: no whole-kingdom package promise anywhere.
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('no whole-kingdom package chip in store',
  !store.includes('مُطبّقة على المملكة') &&
    !store.includes('تفعيل على المملكة') &&
    store.includes('مُطبّقة كاملة') &&
    store.includes('تفعيل الحزمة كاملة'));
check('no whole-kingdom package chip in palace',
  !palace.includes('مفعّلة على المملكة') &&
    palace.includes('مفعّلة كاملة'));
check('packages intro lists all five buildings',
  PACKAGES_INTRO_CARD.benefitAr.includes('القصر') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('البيوت') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('المسجد') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('سوق المدينة') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('المحل التجاري') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('الأرضية') &&
    segmentsUnder12(PACKAGES_INTRO_CARD.benefitAr),
  PACKAGES_INTRO_CARD.benefitAr);

// Referral pack summary: breaks preserved, segments short.
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
check('referral summary splits before ledger grant line',
  app.includes("''}.\\nمنحة بالدفتر"));
check('referral summary display preserves line breaks',
  /leading-relaxed font-bold text-\[#6F5C43\] whitespace-pre-line">\{g\.summaryAr\}/.test(modals));

// King's Coin execution/face: counters, no ledger, no payment.
const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 10000,
  reserveSilver: 100000,
  lifetimeIssuedCents: 12345,
  lifetimeBurnedCents: 678,
};
const funding = kingsCoinFundingView(coin);
check('coin face declares no ledger, no market payment, no gold conversion',
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.'),
  funding.linesAr.join(' | '));
const coinLines = kingsCoinLines(coin);
check('lifetime issued/burned counters shown',
  coinLines.some((l) => l.labelAr === 'إجمالي ما صدر من العملة' &&
      l.valueAr.includes('123.45')) &&
    coinLines.some((l) => l.labelAr === 'إجمالي ما اتحرق بالصرف' &&
      l.valueAr.includes('6.78')),
  JSON.stringify(coinLines));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.976', !!ver && Number(ver[1]) >= 976, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
