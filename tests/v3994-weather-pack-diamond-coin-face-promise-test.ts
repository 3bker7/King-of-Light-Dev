// V3.994 — weather/pack + diamonds/King's Coin claims
// re-verified by execution: weather is a visual tier flag
// declared visual-only; the Pharaonic pack restyles five
// buildings plus ground and claims free with zero diamond
// charge; diamonds are unspendable; King's Coin has lifetime
// counters and no independent movement ledger, no market/
// bourse payment, no conversion to gold in hand. Face
// defects: the diamond-shop building summary was the shop
// broker line («وسيط 20 كيلو/40 لتر، بهامش») implying
// commodity trading at the designs store; the store outfit
// note still dangled «على المملكة» after «الحزمة كاملة»
// implying whole-kingdom application. No economy numbers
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
} from '../src/game/themePackages';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  createKingsCoinState,
  kingsCoinFundingView,
  kingsCoinLines,
} from '../src/game/kingsCoin';
import { STRINGS } from '../src/game/strings';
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

// Face defect: outfit note must not dangle whole-kingdom.
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
check('outfit note has no dangling whole-kingdom line',
  !store.includes('<span className="block">على المملكة.</span>') &&
    store.includes('لا تظهر إلا عند تطبيق الحزمة كاملة'));

// Diamonds execution/face: unspendable, declared everywhere.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Face defect: diamond-shop summary is not the shop broker line.
check('diamond shop summary declares designs home, no broker margin',
  !STRINGS.themes.diamond_shop.summary.includes('وسيط') &&
    !STRINGS.themes.diamond_shop.summary.includes('بهامش') &&
    STRINGS.themes.diamond_shop.summary.includes('حزم المظهر') &&
    STRINGS.themes.diamond_shop.summary.includes('رصيد وجائزة بس') &&
    segmentsUnder12(STRINGS.themes.diamond_shop.summary),
  STRINGS.themes.diamond_shop.summary);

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
check('version at least V3.994', !!ver && Number(ver[1]) >= 994, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
