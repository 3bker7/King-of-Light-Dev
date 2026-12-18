// V3.960 — weather/pack/diamonds + King's Coin claims
// re-verified by execution: weather is a visual tier flag
// declared visual-only; the Pharaonic pack restyles five
// buildings and claims free with zero diamond charge;
// diamonds are unspendable; King's Coin has lifetime
// counters and no independent movement ledger, no buy or
// transfer promise. Face defects: the claim button and
// intro cards said «شراء» although nothing is bought or
// charged; package buttons/toasts said «المملكة كلها»
// although only five buildings change; three coin rows
// assembled label+value blocks of 12+ words. No economy
// numbers changed.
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
  SKINS_STORE_INTRO_CARD,
  POSSESSIONS_INTRO_CARD,
} from '../src/game/themePackages';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  createKingsCoinState,
  kingsCoinFundingView,
  kingsCoinLines,
  PRICE_MIN_SILVER,
  PRICE_MAX_SILVER,
} from '../src/game/kingsCoin';
import { SILVER_PER_GOLD } from '../src/game/silver';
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

// Pack/diamonds execution: five buildings, free claim, no spend.
const pharaonic = THEME_PACKAGES.pharaonic;
check('pharaonic pack restyles exactly five buildings',
  JSON.stringify(Object.keys(pharaonic.variants).sort()) ===
    JSON.stringify(['grand_market', 'house', 'mosque', 'palace', 'shop']),
  Object.keys(pharaonic.variants).join(','));
check('claim charge is zero diamonds during testing',
  TESTING_FREE && getClaimChargeDiamonds(pharaonic) === 0 &&
    claimPackage(DEFAULT_VISUAL_SELECTION, 'pharaonic')
      .ownedPackages.includes('pharaonic'));
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Face defects: no purchase wording for a free claim, no
// whole-kingdom promise for a five-building pack.
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
check('claim button says take, not buy',
  store.includes('أخذ الحزمة —') && !store.includes('شراء الحزمة'));
check('intro cards say take, not buy',
  !PACKAGES_INTRO_CARD.helpAr.includes('الشراء مجاني') &&
    !SKINS_STORE_INTRO_CARD.helpAr.includes('شراء الحزمة') &&
    !SKINS_STORE_INTRO_CARD.helpAr.includes('الشراء مجاني') &&
    SKINS_STORE_INTRO_CARD.helpAr.includes('أخذ الحزمة'));
check('no whole-kingdom package promise',
  !store.includes('المملكة كلها') &&
    !palace.includes('على المملكة كلها') &&
    !gameState.includes('على المملكة كلها') &&
    !PACKAGES_INTRO_CARD.helpAr.includes('المملكة كلها') &&
    !POSSESSIONS_INTRO_CARD.helpAr.includes('المملكة كلها'));
check('package applied label says complete',
  store.includes('مُطبّقة كاملة الآن') &&
    palace.includes('مُطبّقة كاملة الآن') &&
    palace.includes('تفعيل الحزمة كاملة'));

// King's Coin execution/face: counters, no ledger, price band.
const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 10000,
  reserveSilver: 100000,
  lifetimeIssuedCents: 12345,
  lifetimeBurnedCents: 678,
};
const funding = kingsCoinFundingView(coin);
check('coin face declares no independent movement ledger',
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.'),
  funding.linesAr.join(' | '));
check('coin price band is 8-12 gold by execution',
  PRICE_MIN_SILVER / SILVER_PER_GOLD === 8 &&
    PRICE_MAX_SILVER / SILVER_PER_GOLD === 12);
const coinLines = kingsCoinLines(coin);
check('lifetime issued/burned counters shown',
  coinLines.some((l) => l.labelAr === 'إجمالي ما صدر من العملة' &&
      l.valueAr.includes('123.45')) &&
    coinLines.some((l) => l.labelAr === 'إجمالي ما اتحرق بالصرف' &&
      l.valueAr.includes('6.78')),
  JSON.stringify(coinLines));
check('coin rows assembled under 12 words',
  coinLines.every((l) => segmentsUnder12(`${l.labelAr} ${l.valueAr}`)),
  coinLines
    .filter((l) => !segmentsUnder12(`${l.labelAr} ${l.valueAr}`))
    .map((l) => `${l.labelAr} ${l.valueAr}`).join(' | '));
check('palace preserves coin value line breaks',
  /tabular-nums-latin text-\[#14524A\] whitespace-pre-line/.test(palace));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.960', !!ver && Number(ver[1]) >= 960, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
