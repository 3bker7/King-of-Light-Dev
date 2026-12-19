// V3.1040 — weather/pack + diamonds/King's Coin face promises
// re-verified by execution. Weather is a visual quality flag
// with no economy/health effect; the Pharaonic pack changes
// exactly five buildings plus the floor and claiming it charges
// zero diamonds; diamonds are unspendable; King's Coin spending
// is wired only to construction, with no independent movement
// ledger, no market/bourse payment, and no conversion to gold
// in hand — conversion runs fund silver -> reserve + issued
// coins, never coins -> hand gold.
// Face defects fixed: the store clothing note and the saved-
// status box said «الحزمة كاملة» with no five-building limit
// beside those occurrences, the packages/possessions intro
// cards said «كاملة» the same way, and the coin funding view
// named a bare «التحويل» with no direction beside it.
// No economy numbers changed, no Firebase publishing.
import { readFileSync } from 'node:fs';
import {
  graphicsQualityView,
  qualityTierSettings,
} from '../src/game/qualityGovernor';
import {
  THEME_PACKAGES,
  claimPackage,
  getClaimChargeDiamonds,
  getPackagePriceLabelAr,
} from '../src/game/themePackages';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  convertOwed,
  createKingsCoinState,
  kingsCoinFundingView,
  spendCoins,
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
    qualityTierSettings(1).weather === true &&
    qualityTierSettings(2).weather === false);
const quality = graphicsQualityView('auto', 0);
check('weather face declares view only, no economy/health',
  quality.linesAr.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.') &&
    quality.linesAr.includes('لا درجة تلمس اللعب أو الاقتصاد.') &&
    quality.linesAr.every(segmentsUnder12));

// Pack execution: exactly five buildings, claim charges zero.
check('pharaonic pack covers exactly five buildings',
  Object.keys(THEME_PACKAGES.pharaonic.variants).length === 5);
check('pack claim charges zero diamonds, label has no price',
  getClaimChargeDiamonds(THEME_PACKAGES.pharaonic) === 0 &&
    !/\d/.test(getPackagePriceLabelAr(THEME_PACKAGES.pharaonic)));
const claimed = claimPackage(
  { packageId: 'base', overrides: {}, ownedPackages: ['base'] },
  'pharaonic'
);
check('claim records ownership only, applies nothing',
  claimed.ownedPackages.includes('pharaonic') &&
    claimed.packageId === 'base' &&
    Object.keys(claimed.overrides).length === 0);

// Store clothing note + saved-status box: every «كاملة»
// occurrence carries the five-building limit beside it.
const store = src('src/components/DesignsStoreOverlay.tsx');
check('store clothing note declares five buildings beside complete',
  store.includes('لا تظهر إلا عند تطبيق الحزمة كاملة.') &&
    store.includes('الحزمة خمسة مباني وأرضية بس.'));
check('store status box declares five buildings beside complete',
  (store.match(/الحزمة خمسة مباني وأرضية بس\./g) ?? []).length >= 2 &&
    store.includes('تحتاج تطبيق الحزمة كاملة'));

// Intro cards: complete-package wording carries the limit.
const themePackages = src('src/game/themePackages.ts');
check('packages intro declares five buildings beside complete',
  themePackages.includes('الحزمة كاملة — خمسة مباني وأرضية بس.'));
check('possessions intro declares five buildings beside complete',
  themePackages.includes('الفرعونية خمسة مباني وأرضية بس،') &&
    !themePackages.includes('فعّل أي حزمة تملكها كاملة،'));

// Diamonds execution/face: unspendable, declared.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.packagesFreeNow === true &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('أخذ الحزمة بيخصم صفر ماس')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Coin execution: construction burns coins against reserve;
// diamond/decoration refused; only construction paths wired.
const coin = {
  ...createKingsCoinState(),
  unlocked: true, coinCents: 10000, reserveSilver: 100000,
};
const spend = spendCoins(coin, 'construction', 20000);
check('construction spend burns coins, reserve pays gold out',
  spend.refused === false && spend.coinsUsedCents > 0 &&
    spend.goldOutSilver > 0 &&
    spend.coin.coinCents === coin.coinCents - spend.coinsUsedCents &&
    spend.coin.reserveSilver === coin.reserveSilver - spend.goldOutSilver);
check('diamond and decoration coin spend refused',
  spendCoins(coin, 'diamond', 10000).refused === true &&
    spendCoins(coin, 'decoration', 10000).refused === true);
const gameState = src('src/game/gameState.ts');
check('only construction coin-spend paths are wired',
  (gameState.match(/spendCoins\(/g) ?? []).length === 2 &&
    (gameState.match(/spendCoins\(\s*state\.kingsCoin,\s*'construction'/g) ?? []).length === 2);

// Conversion direction by execution: fund silver moves to the
// reserve and coins are issued; no gold lands in hand.
const owed = {
  ...createKingsCoinState(),
  unlocked: true, salaryFundSilver: 100000, salaryOwedCents: 500,
};
const converted = convertOwed(owed);
check('conversion runs fund to reserve plus issued coins',
  converted.summary.salaryPaidCents > 0 &&
    converted.coin.reserveSilver > owed.reserveSilver &&
    converted.coin.salaryFundSilver < owed.salaryFundSilver &&
    converted.coin.coinCents === converted.summary.salaryPaidCents);
const funding = kingsCoinFundingView(coin);
check('coin face declares conversion direction, no ledger/market/hand gold',
  funding.linesAr.includes('ذهب الصندوق يتحول لاحتياطي وعملات عند الدفع.') &&
    !funding.linesAr.includes('التحويل عند دفع راتب أو مكافأة أو مهمة.') &&
    funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.') &&
    funding.linesAr.every(segmentsUnder12));

const fixedLines = [
  'الحزمة خمسة مباني وأرضية بس.',
  'لا تظهر إلا عند تطبيق الحزمة كاملة.',
  'ذهب الصندوق يتحول لاحتياطي وعملات عند الدفع.',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1040', !!ver && Number(ver[1]) >= 1040, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
