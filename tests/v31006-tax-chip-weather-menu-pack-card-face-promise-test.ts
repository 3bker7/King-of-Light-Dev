// V3.1006 — tax/minister + weather/pack claims re-verified
// by execution: wage tax is salary-only (100 at 10% -> 90
// credited + 10 withheld; zero salary withholds zero even at
// 50%), collected-only reaches the treasury, no comprehensive
// wealth tax; a forged save with a minister appoints nobody,
// no budget or decisions, face declares «الوزير — لسه مش
// موجود». Weather is a visual tier flag declared visual-only;
// the Pharaonic pack restyles five buildings plus ground and
// claims free with zero diamond charge. Face defects: the
// advisor finance chip said bare «ضريبة %» under a bare
// «السياسة المالية» heading (readable as a comprehensive
// tax); the FPS quality menu showed the weather-stop line
// without the visual-only limit beside it; the packages intro
// card opened «مملكةك تستطيع أن تغيّر جلدها» (typo + whole-
// kingdom skin) although only five buildings change. No
// economy numbers changed.
import { readFileSync } from 'node:fs';
import { applyWageTaxTransform } from '../src/game/taxPolicy';
import { ministerStatusView } from '../src/game/minister';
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
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Tax execution: salary-only deduction, collected only.
const taxed = applyWageTaxTransform(100, { mode: 'take', percent: 10 });
check('wage tax 100 at 10% credits 90, withholds 10',
  taxed.credit === 90 && taxed.withheld === 10 && taxed.bonus === 0,
  JSON.stringify(taxed));
const zeroSalary = applyWageTaxTransform(0, { mode: 'take', percent: 50 });
check('zero salary withholds zero even at 50%',
  zeroSalary.credit === 0 && zeroSalary.withheld === 0,
  JSON.stringify(zeroSalary));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('tax face declares collected-only, no wealth-tax promise',
  inspector.includes('اللي يوصل الخزنة هو المحصّل فعلًا.') &&
    inspector.includes('قبل أي تهرب، المحصّل بس يوصل.') &&
    !inspector.includes('ضريبة ثروة'));

// Face defect: advisor chip names salary scope.
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
check('advisor finance chip names salary scope',
  advisor.includes('`ضريبة مرتبات ${state.taxPolicy.percent}%`') &&
    advisor.includes('`منحة مرتبات ${state.taxPolicy.percent}%`') &&
    !advisor.includes('`ضريبة ${state.taxPolicy.percent}%`') &&
    !advisor.includes('`منحة ${state.taxPolicy.percent}%`'));

// Minister execution/face: plan only, forged save appoints nobody.
const forged = ministerStatusView({
  minister: { nameAr: 'وزير مزوّر', budgetGold: 9999, decisionsMade: 7 },
});
check('forged minister appoints nobody, no budget/decisions',
  forged.implemented === false && forged.appointed === false &&
    forged.budgetGold === null && forged.decisionsMade === 0);
check('minister face declares absence and limits',
  forged.linesAr.includes('مفيش وزير معيّن، ومفيش زر تعيين أو عزل.') &&
    forged.linesAr.includes('مفيش ميزانية وزير ولا أجر ولا رسم.') &&
    forged.linesAr.includes('إنت اللي بتقرر، محدش بالنيابة عنك.') &&
    forged.linesAr.every(segmentsUnder12),
  forged.linesAr.join(' | '));
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('minister card title declares not yet existing',
  palace.includes('الوزير — لسه مش موجود'));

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

// Face defect: FPS quality menu carries the weather limit beside
// the weather-stop line it shows.
const perf = readFileSync('src/components/perf.tsx', 'utf8');
check('fps quality menu declares weather visual only',
  perf.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.'));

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
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
check('store face declares five buildings, free claim, no diamond charge',
  store.includes('الحزمة دي بتغيّر خمسة مباني بس.') &&
    store.includes('المطالبة مجانية دلوقتي، بلا خصم ماس.'));

// Face defect: intro card must not promise a whole-kingdom skin
// (and must spell مملكتك correctly if it names the kingdom).
check('packages intro card scopes to five buildings, no skin promise',
  !PACKAGES_INTRO_CARD.benefitAr.includes('جلدها') &&
    !PACKAGES_INTRO_CARD.benefitAr.includes('مملكةك') &&
    PACKAGES_INTRO_CARD.benefitAr.includes('خمسة مبانٍ') &&
    segmentsUnder12(PACKAGES_INTRO_CARD.benefitAr),
  PACKAGES_INTRO_CARD.benefitAr);

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1006', !!ver && Number(ver[1]) >= 1006, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
