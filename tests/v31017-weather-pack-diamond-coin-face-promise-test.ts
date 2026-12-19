// V3.1017 — weather/pack + diamonds/King's Coin face promises
// re-verified by execution. Weather is a visual flag in the
// quality tiers with no economy/health effect; the Pharaonic
// pack changes exactly five buildings plus the floor and its
// claim charges zero diamonds; diamonds are unspendable; the
// King's Coin has no independent movement ledger, is not
// market/bourse payment, and never converts to gold in hand.
// Face defects: design-tier chips carried English LEGENDARY/
// EPIC on the Arabic store face; the people's-clothing note
// showed for the base package too, implying base clothing
// appears when the base pack is fully applied; the coin card
// title named bare «صرف» with no building-only limit beside
// it. No economy numbers changed, no Firebase.
import { readFileSync } from 'node:fs';
import {
  graphicsQualityView,
  qualityTierSettings,
} from '../src/game/qualityGovernor';
import {
  DESIGN_TIER_LABELS_AR,
  PACKAGE_COVERED_THEMES,
  THEME_PACKAGES,
  claimPackage,
  getClaimChargeDiamonds,
  getPackagePriceLabelAr,
} from '../src/game/themePackages';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  createKingsCoinState,
  kingsCoinFundingView,
} from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Weather execution/face: visual flag only, declared.
check('weather is a visual tier flag',
  qualityTierSettings(0).weather === true &&
    qualityTierSettings(2).weather === false);
const quality = graphicsQualityView('auto', 0);
check('weather face declares view only, no economy/health',
  quality.linesAr.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.') &&
    quality.linesAr.includes('لا درجة تلمس اللعب أو الاقتصاد.') &&
    quality.linesAr.every(segmentsUnder12));

// Pack execution: exactly five buildings, claim charges zero.
check('pack covers exactly five buildings',
  Object.keys(THEME_PACKAGES.pharaonic.variants).length === 5 &&
    Object.keys(THEME_PACKAGES.pharaonic.variants).every((t) =>
      PACKAGE_COVERED_THEMES.includes(t as never)));
check('pack claim charges zero diamonds, label free',
  getClaimChargeDiamonds(THEME_PACKAGES.pharaonic) === 0 &&
    !/\d/.test(getPackagePriceLabelAr(THEME_PACKAGES.pharaonic)));
const claimed = claimPackage(
  { packageId: 'base', overrides: {}, ownedPackages: ['base'] },
  'pharaonic'
);
check('claim records ownership only',
  claimed.ownedPackages.includes('pharaonic') &&
    claimed.packageId === 'base');

// Tier chips: Arabic face, no English.
check('tier labels carry no English',
  Object.values(DESIGN_TIER_LABELS_AR).every(
    (l) => !/[A-Za-z]/.test(l) && words(l) < 12
  ));

// Clothing note: Pharaonic only, never promised for base.
const store = src('src/components/DesignsStoreOverlay.tsx');
check('clothing note only for pharaonic package',
  store.includes("selectedPackageId === 'pharaonic' && (") &&
    store.includes('ملابس الشعب الفرعونية') &&
    !store.includes('ملابس الشعب من {selectedPkg.nameAr}'));

// Diamonds execution/face: unspendable, declared.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Coin execution/face: no ledger, no market payment, no gold.
const coin = {
  ...createKingsCoinState(),
  unlocked: true, coinCents: 10000, reserveSilver: 100000,
};
const funding = kingsCoinFundingView(coin);
check('coin face declares no ledger/market/gold-in-hand',
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.') &&
    funding.linesAr.every(segmentsUnder12));

// Coin card title names the building-only limit beside spend.
const palace = src('src/components/PalaceOfficesOverlay.tsx');
check('coin card title declares building-only spend',
  palace.includes('عملة الملك — صرفها بالبناء بس') &&
    !palace.includes('عملة الملك — تمويل واحتياطي وصرف'));

check('version stamp at least V3.1017',
  Number(GAME_VERSION.replace('V3.', '')) >= 1017, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
