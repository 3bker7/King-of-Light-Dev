// V3.894 — exact face titles «سجل الذهب — حركة ورصيد وسبب»
// (gold panel), «النجوم — تقييم، والسمعة لوحدها» (stars panel),
// «رضا الناس: ليه؟ وإزاي تصلحه؟» (satisfaction panel),
// «بيت حزم المظهر المستقل» (diamond store) and
// «أخبار المطوّر — تحديثات اللعبة» (notifications) are on the
// player's face, but dynamic search returned nothing for any.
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
  ['سجل ذهب الخزينة — حركة ورصيد وسبب', 'gold'],
  ['النجوم — تقييم، والسمعة لوحدها', 'stars'],
  ['رضا الناس: ليه؟ وإزاي تصلحه؟', 'satisfaction'],
  ['بيت حزم المظهر المستقل', 'designs'],
  ['أخبار المطوّر — تحديثات اللعبة', 'notifications'],
] as const) {
  const r = find(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}
check(!!find('ذهب', 'gold'), 'control: ذهب still finds gold');
check(!!find('نجوم', 'stars'), 'control: نجوم still finds stars');
check(!!find('رضا', 'satisfaction'), 'control: رضا still finds satisfaction');
check(!!find('ماس', 'designs'), 'control: ماس still finds designs');
check(!!find('اشعارات', 'notifications'), 'control: اشعارات still finds notifications');

const face = (p: string, text: string) => check(
  readFileSync(new URL(p, import.meta.url), 'utf8').includes(text),
  `«${text}» is on the face`);
face('../src/components/HudDetailsPanel.tsx', 'سجل ذهب الخزينة — حركة ورصيد وسبب');
face('../src/components/HudDetailsPanel.tsx', 'النجوم — تقييم، والسمعة لوحدها');
face('../src/components/HudDetailsPanel.tsx', 'رضا الناس: ليه؟ وإزاي تصلحه؟');
face('../src/components/DesignsStoreOverlay.tsx', 'بيت حزم المظهر المستقل');
face('../src/components/DevNewsPanel.tsx', 'أخبار المطوّر — تحديثات اللعبة');

const vnum = (v) => { const m = /^V(\d+)\.(\d+)$/.exec(v); return m ? Number(m[1]) * 100000 + Number(m[2]) : 0; };
check(vnum(GAME_VERSION) >= vnum('V3.894'), 'version at least V3.894', GAME_VERSION);
console.log(`\n==== V3.894 SEARCH FACE NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
