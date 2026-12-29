// V3.929 — minister + graphics (weather / Pharaonic pack) claims.
// Execution: minister is unimplemented (no appointment, budget or
// decisions, forged save field grants nothing) and the face already
// declares plan-only with no promised date. Weather is visual only
// and the Pharaonic pack restyles five buildings, claimed free
// during testing with zero diamond charge. Face defects fixed:
// weather's visual-only limit was undeclared, the pack tagline's
// explicit line break was swallowed (13 assembled words), and the
// store's "all buildings" wording promised more than five variants.
import { readFileSync } from 'node:fs';
import { ministerStatusView } from '../src/game/minister';
import { graphicsQualityView } from '../src/game/qualityGovernor';
import {
  THEME_PACKAGES, TESTING_FREE, getClaimChargeDiamonds,
  getPackagePriceLabelAr, claimPackage, DEFAULT_VISUAL_SELECTION,
} from '../src/game/themePackages';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((s) => wordCount(s) < 12));

// Execution 1: minister unimplemented, forged field grants nothing.
const minister = ministerStatusView({ minister: { citizenId: 1, budgetGold: 99999 } });
ok(minister.implemented === false && minister.appointed === false,
  'minister not implemented or appointed', minister);
ok(minister.budgetGold === null && minister.decisionsMade === 0,
  'no minister budget or decisions', minister);
ok(minister.linesAr.includes('الخطة مش نظام شغال، مخطط ورقي بس.'),
  'face declares plan only', minister.linesAr);
ok(minister.linesAr.includes('مفيش معاد مضمون لوصوله.'),
  'face declares no promised date', minister.linesAr);
ok(segmentsUnder12(minister.linesAr), 'minister lines under 12 words',
  minister.linesAr.filter((l) => !segmentsUnder12([l])));

// Execution 2a: weather visual-only declared on the quality face.
for (const tier of [0, 1, 2] as const) {
  const view = graphicsQualityView('auto', tier);
  ok(view.linesAr.includes('الطقس منظر بس، بلا أثر اقتصاد أو صحة.'),
    `tier ${tier} declares weather visual only`, view.linesAr);
  ok(segmentsUnder12(view.linesAr), `tier ${tier} lines under 12 words`,
    view.linesAr.filter((l) => !segmentsUnder12([l])));
}

// Execution 2b: Pharaonic pack = five variants, free claim, no charge.
const pharaonic = THEME_PACKAGES.pharaonic;
const variantIds = Object.keys(pharaonic.variants).sort();
ok(JSON.stringify(variantIds) ===
  JSON.stringify(['grand_market', 'house', 'mosque', 'palace', 'shop']),
  'pharaonic pack restyles exactly five buildings', variantIds);
ok(TESTING_FREE && getClaimChargeDiamonds(pharaonic) === 0,
  'claim charge is zero diamonds during testing');
ok(getPackagePriceLabelAr(pharaonic) === 'مجاني — فترة التجربة',
  'price label declares free during testing', getPackagePriceLabelAr(pharaonic));
const claimed = claimPackage(DEFAULT_VISUAL_SELECTION, 'pharaonic');
ok(claimed.ownedPackages.includes('pharaonic'),
  'claim records ownership without charge', claimed);
ok(segmentsUnder12([pharaonic.taglineAr, THEME_PACKAGES.base.taglineAr]),
  'pack tagline segments under 12 words when breaks preserved');

// Face: store preserves tagline breaks and declares the five-building
// limit instead of promising every building changes.
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok(store.includes('whitespace-pre-line') && store.includes('{pkg.taglineAr}'),
  'store preserves pack tagline line breaks');
ok(store.includes('الحزمة دي بتغيّر خمسة مباني بس.'),
  'store declares pharaonic pack changes five buildings only');
ok(store.includes('باقي المباني على تصميمها الأساسي.'),
  'store declares other buildings keep base design');
ok(store.includes('المطالبة مجانية دلوقتي، بلا خصم ماس.'),
  'store declares claim free now with no diamond deduction');

ok(Number(GAME_VERSION.replace('V3.', '')) >= 929, `version at least V3.929 (${GAME_VERSION})`);

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3929 minister/weather/pack declarations: all ok');
