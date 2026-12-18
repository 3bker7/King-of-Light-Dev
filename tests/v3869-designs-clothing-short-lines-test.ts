// V3.869 — designs-store clothing notes glued package name and
// condition into one visual line: «ملابس الشعب من حزمة الفراعنة لا
// تظهر إلا عند تطبيق الحزمة كاملة على المملكة» = 14 words, and the
// saved-status line reached exactly 12 — past احمد's under-12 law
// (2026-12-17: details in full must not reach 12 words). Each fact
// is now its own block line. No package, outfit or economy logic
// changed.
import { readFileSync } from 'node:fs';
import { THEME_PACKAGES } from '../src/game/themePackages';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

for (const pkg of Object.values(THEME_PACKAGES)) {
  const glued = `ملابس الشعب من ${pkg.nameAr} لا تظهر إلا عند تطبيق الحزمة كاملة على المملكة.`;
  check(words(glued) >= 12, `old glued note really reached 12 words (${pkg.nameAr})`,
    `${words(glued)} words`);
  check(words(`ملابس الشعب من ${pkg.nameAr}`) < 12,
    `package line under 12 words (${pkg.nameAr})`);
}
check(words('لا تظهر إلا عند تطبيق الحزمة كاملة') < 12, 'condition line under 12 words');
check(words('على المملكة.') < 12, 'kingdom line under 12 words');
check(words('ملابس الشعب الحالية: أساسية — الملابس الفرعونية تحتاج تطبيق الحزمة على كل المباني') >= 12,
  'old saved-status line really reached 12 words');
check(words('أساسية — الملابس الفرعونية') < 12, 'basic outfit line under 12 words');
check(words('تحتاج تطبيق الحزمة على كل المباني') < 12, 'apply condition line under 12 words');

const panel = readFileSync(
  new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');
check(!panel.includes('لا تظهر إلا عند تطبيق\n'),
  'glued clothing note gone');
check(panel.includes('<span className="block">ملابس الشعب من {selectedPkg.nameAr}</span>'),
  'package fact on its own block line');
check(panel.includes('<span className="block">لا تظهر إلا عند تطبيق الحزمة كاملة</span>'),
  'condition fact on its own block line');
check(panel.includes('<span className="block">على المملكة.</span>'),
  'kingdom fact on its own block line');
check(!panel.includes("'أساسية — الملابس الفرعونية تحتاج تطبيق الحزمة على كل المباني'"),
  'glued saved-status line gone');
check(panel.includes('<span className="block">ملابس الشعب الحالية:</span>'),
  'saved-status title on its own block line');
check(panel.includes('<span className="block">أساسية — الملابس الفرعونية</span>'),
  'basic outfit fact on its own block line');
check(panel.includes('<span className="block">تحتاج تطبيق الحزمة على كل المباني</span>'),
  'apply condition on its own block line');

check(GAME_VERSION === 'V3.869', 'version is V3.869', GAME_VERSION);

console.log(`\n==== V3.869 DESIGNS CLOTHING SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
