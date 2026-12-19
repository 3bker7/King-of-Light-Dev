// V3.948 — graphics/weather + Pharaonic pack + King's Coin /
// diamonds claims verified by execution. Weather is a visual
// tier setting declared visual-only; the Pharaonic pack restyles
// exactly five buildings and claims free; diamonds are a grant
// balance with no spend path; King's Coin declares no independent
// movement ledger. Face defects fixed: the diamond store heading
// promised spending («رصيد وجائزة وصرف»), its balance lines were
// rendered without whitespace-pre-line so explicit breaks were
// swallowed into over-12-word blocks, and package buttons promised
// applying to «كل المباني» although the Pharaonic pack changes
// five buildings only. No economy numbers changed.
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
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Weather execution: a visual tier flag only, declared visual-only.
check('weather flag off at low tier, on above',
  qualityTierSettings(2).weather === false &&
    qualityTierSettings(1).weather === true &&
    qualityTierSettings(0).weather === true);
for (const tier of [0, 1, 2] as const) {
  const view = graphicsQualityView('auto', tier);
  check(`tier ${tier} declares weather visual only`,
    view.linesAr.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.'),
    view.linesAr.join(' | '));
  check(`tier ${tier} lines under 12 words`,
    view.linesAr.every(segmentsUnder12),
    view.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
}

// Pharaonic pack execution: five variants, free claim, no charge.
const pharaonic = THEME_PACKAGES.pharaonic;
check('pharaonic pack restyles exactly five buildings',
  JSON.stringify(Object.keys(pharaonic.variants).sort()) ===
    JSON.stringify(['grand_market', 'house', 'mosque', 'palace', 'shop']),
  Object.keys(pharaonic.variants).join(','));
check('claim charge is zero diamonds during testing',
  TESTING_FREE && getClaimChargeDiamonds(pharaonic) === 0);
check('claim records ownership without charge',
  claimPackage(DEFAULT_VISUAL_SELECTION, 'pharaonic')
    .ownedPackages.includes('pharaonic'));

// Diamonds execution/face: grant balance, spendable=false, declared.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable by execution', diamonds.spendable === false);
check('diamond face declares no spend path',
  diamonds.linesAr.some((l) => l.includes('مفيش صرف دلوقتي')),
  diamonds.linesAr.join(' | '));
check('diamond segments under 12 words',
  diamonds.linesAr.every(segmentsUnder12),
  diamonds.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
check('diamond face is a quick summary, no line reaches 12 words',
  diamonds.linesAr.length <= 8 && diamonds.linesAr.every((l) => words(l) < 12),
  diamonds.linesAr.join(' | '));

// King's Coin face: no independent movement ledger, counters shown.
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
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.'),
  funding.linesAr.join(' | '));
check('coin funding lines under 12 words',
  funding.linesAr.every(segmentsUnder12),
  funding.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
const coinLines = kingsCoinLines(coin);
check('lifetime issued/burned counters shown',
  coinLines.some((l) => l.labelAr === 'إجمالي ما صدر من العملة' &&
      l.valueAr.includes('123.45')) &&
    coinLines.some((l) => l.labelAr === 'إجمالي ما اتحرق بالصرف' &&
      l.valueAr.includes('6.78')),
  JSON.stringify(coinLines));

// Face defects: no spending promise, breaks preserved, no
// «كل المباني» promise for a five-building pack.
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('store heading does not promise diamond spending',
  !store.includes('الماس — رصيد وجائزة وصرف') &&
    store.includes('الماس — رصيد وجائزة بس'));
check('store preserves diamond balance line breaks',
  /diamondBalanceView\(state\.adminDiamondCredit\)\.linesAr\.map\(\(line\) => \(\s*<p key=\{line\} className="[^"]*whitespace-pre-line/.test(store));
check('store declares five buildings only',
  store.includes('الحزمة دي بتغيّر خمسة مباني بس.'));
check('no all-buildings package promise',
  !store.includes('على كل المباني') && !palace.includes('على كل المباني'));
check('package reapply label says complete package',
  store.includes('إعادة تطبيق الحزمة كاملة') &&
    palace.includes('إعادة تطبيق الحزمة كاملة'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 948, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3948 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
