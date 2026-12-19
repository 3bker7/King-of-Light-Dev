// V3.1027 — weather/pack + diamonds/King's Coin face promises
// re-verified by execution. Weather is a visual quality flag
// with no economy/health effect; the Pharaonic pack changes
// exactly five buildings plus the floor and claiming it charges
// zero diamonds; diamonds are unspendable; King's Coin spending
// is wired only to construction (building, or land with its
// building), with no independent movement ledger, no market or
// bourse payment, and no conversion to gold in hand.
// Face defects fixed: palace owned-package card and package
// toasts said «كاملة» with no five-building limit beside them;
// referral faces promised the Pharaonic housing «كاملًا» with
// no five-building/floor limit; the coin intro card named bare
// land beside building; investment-goal equations read as a
// gold-to-diamond conversion. No economy numbers changed, no
// Firebase publishing.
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

// Palace card: five-building limit beside full activation.
const palace = src('src/components/PalaceOfficesOverlay.tsx');
check('palace pharaonic card declares five buildings only',
  palace.includes("pkgId === 'pharaonic'") &&
    palace.includes('بتغيّر خمسة مباني بس.') &&
    palace.includes('باقي المباني على تصميمها الأساسي.'));

// Package toasts: full apply carries the five-building limit.
const gameState = src('src/game/gameState.ts');
check('package toasts declare five-building limit',
  gameState.includes("action.packageId === 'pharaonic' ? ' — خمسة مباني بس' : ''") &&
    gameState.includes('شغالة أصلًا كاملة${fullLimit}') &&
    gameState.includes('كاملة${fullLimit} واتشالت') &&
    gameState.includes('`اتفعّلت ${pkgName} كاملة${fullLimit}`'));

// Referral faces: housing reward names its real contents.
const referral = src('src/game/referral.ts');
check('referral view declares pack contents',
  referral.includes('المدعو: 20 ماس + سكن الفراعنة دائمًا.') &&
    referral.includes('السكن خمسة مباني وأرضية بس.') &&
    !referral.includes('سكن الفراعنة كاملًا'));
const openGoals = src('src/game/openGoals.ts');
check('open goals referral declares pack contents',
  openGoals.includes('تفاصيل الدعوة موجودة في الإعدادات.') &&
    !openGoals.includes('المدعو: 20 ماس وسكن الفراعنة.') &&
    !openGoals.includes('سكن الفراعنة كاملًا'));
const app = src('src/App.tsx');
check('referral grant summary declares pack contents',
  app.includes('سكن الفراعنة: خمسة مباني وأرضية') &&
    !app.includes('بكامل محتوياته'));

// Diamonds execution/face: unspendable, declared; investment
// equations name a prepared reward, not a conversion.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.packagesFreeNow === true &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));
check('investment lines name prepared reward, no conversion equation',
  openGoals.includes('استثمار 500 يجهّز عملتين، و2000 يجهّز ماسة.') &&
    openGoals.includes('استثمار 500 عملتان، و2000 ماسة عند الاستلام.') &&
    !openGoals.includes('500 ذهب = عملتان') &&
    !openGoals.includes('500 = عملتان، 2000 = ماس'));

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
check('only construction coin-spend paths are wired',
  (gameState.match(/spendCoins\(/g) ?? []).length === 2 &&
    (gameState.match(/spendCoins\(\s*state\.kingsCoin,\s*'construction'/g) ?? []).length === 2);
const funding = kingsCoinFundingView(coin);
check('coin face declares no ledger/market/gold-in-hand',
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.') &&
    funding.linesAr.every(segmentsUnder12));

// Coin intro card: land only with its building.
const chains = src('src/game/chains.ts');
check('coin intro names land with its building only',
  chains.includes('البناء أو الأرض بمبناها فقط؛ مش دفع سوق أو بورصة.') &&
    !chains.includes('البناء والأرض فقط'));

const fixedLines = [
  'بتغيّر خمسة مباني بس.',
  'باقي المباني على تصميمها الأساسي.',
  'المدعو: 20 ماس + سكن الفراعنة دائمًا.',
  'السكن خمسة مباني وأرضية بس.',
  'استثمار 500 يجهّز عملتين، و2000 يجهّز ماسة.',
  'استثمار 500 عملتان، و2000 ماسة عند الاستلام.',
  'البناء أو الأرض بمبناها فقط؛ مش دفع سوق أو بورصة.',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1027', !!ver && Number(ver[1]) >= 1027, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
