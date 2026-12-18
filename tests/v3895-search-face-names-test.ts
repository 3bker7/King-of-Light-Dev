// V3.895 — exact face titles «استصناع البناء من بنك الشعب»
// (bank), «السجل المدني — مواطن وعيلة وعمل» (population),
// «الرضا والهجرة — سبب وحل» and
// «الأكل والمية — مخزون واستهلاك وجوع» (satisfaction), and
// «سجل الأنصبة — ملكية التركات المشتركة» (shares office) are
// on the player's face, but dynamic search returned nothing.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const findMenu = (q: string, menuId: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.menuId === menuId);

for (const [q, menuId] of [
  ['استصناع البناء من بنك الشعب', 'bank'],
  ['السجل المدني — مواطن وعيلة وعمل', 'population'],
  ['الرضا والهجرة — سبب وطريق', 'satisfaction'],
  ['الأكل والمية — مخزون واستهلاك وجوع', 'satisfaction'],
] as const) {
  const r = findMenu(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}
const sharesQ = 'سجل الأنصبة — ملكية التركات المشتركة';
const shares = searchEverything(sharesQ)
  .find((r) => r.kind === 'office' && r.officeTab === 'shares');
check(!!shares, `search «${sharesQ}» finds its office`, JSON.stringify(shares));
check(!!shares && searchResultKey(shares) === 'office-shares',
  `«${sharesQ}» result key is stable`);

check(!!findMenu('بنك', 'bank'), 'control: بنك still finds bank');
check(!!findMenu('سكان', 'population'), 'control: سكان still finds population');
check(!!findMenu('رضا', 'satisfaction'), 'control: رضا still finds satisfaction');
check(searchEverything('انصبة').some((r) => r.kind === 'office' && r.officeTab === 'shares'),
  'control: انصبة still finds shares office');

const face = (p: string, text: string) => check(
  readFileSync(new URL(p, import.meta.url), 'utf8').includes(text),
  `«${text}» is on the face`);
face('../src/components/BankOverlay.tsx', 'استصناع البناء من بنك الشعب');
face('../src/components/HudDetailsPanel.tsx', 'السجل المدني — مواطن وعيلة وعمل');
face('../src/components/HudDetailsPanel.tsx', 'الرضا والهجرة — سبب وطريق');
face('../src/components/HudDetailsPanel.tsx', 'الأكل والمية — مخزون واستهلاك وجوع');
face('../src/components/SharesPanel.tsx', 'سجل الأنصبة — ملكية التركات المشتركة');

check(/^V3\.(\d+)$/.test(GAME_VERSION) && Number(GAME_VERSION.slice(3)) >= 895, 'version at least V3.895', GAME_VERSION);
console.log(`\n==== V3.895 SEARCH FACE NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
