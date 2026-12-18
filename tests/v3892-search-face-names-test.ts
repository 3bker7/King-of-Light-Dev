// V3.892 — exact face names «نشرة العالم» (bourse section),
// «أخبار الناس اليوم» (advisor section), «دواوين قصر الشعب»
// (palace offices row), «حزم المظهر التي أملكها» (owned
// packages) and «السياسة المالية للمرتبات» (palace salary
// policy) are on the player's face, but dynamic search
// returned nothing for any of them.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const find = (q: string, menuId: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.menuId === menuId);

for (const [q, menuId] of [
  ['نشرة العالم', 'bourse'],
  ['أخبار الناس اليوم', 'advisor'],
  ['دواوين قصر الشعب', 'offices'],
  ['حزم المظهر التي أملكها', 'designs'],
  ['السياسة المالية للمرتبات', 'kingdom'],
] as const) {
  const r = find(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}
check(!!find('بورصة', 'bourse'), 'control: بورصة still finds bourse');
check(!!find('مستشار', 'advisor'), 'control: مستشار still finds advisor');
check(!!find('دواوين المملكة', 'offices'), 'control: دواوين المملكة still finds offices');
check(!!find('متجر الماس', 'designs'), 'control: متجر الماس still finds designs');
check(!!find('قصر الحاكم', 'kingdom'), 'control: قصر الحاكم still finds kingdom');

const face = (p: string, text: string) => check(
  readFileSync(new URL(p, import.meta.url), 'utf8').includes(text),
  `«${text}» is on the face`);
face('../src/components/BoursePanel.tsx', 'نشرة العالم');
face('../src/components/AdvisorOverlay.tsx', 'أخبار الناس اليوم');
face('../src/components/Inspector.tsx', 'دواوين قصر الشعب');
face('../src/components/PalaceOfficesOverlay.tsx', 'حزم المظهر التي أملكها');
face('../src/components/Inspector.tsx', 'السياسة المالية للمرتبات');

check(GAME_VERSION === 'V3.892', 'version is V3.892', GAME_VERSION);
console.log(`\n==== V3.892 SEARCH FACE NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
