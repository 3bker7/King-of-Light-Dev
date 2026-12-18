// V3.880 — dynamic search still cannot find whole homes by the
// exact names on the player's face: «موجز المملكة» (advisor
// briefing tab), «دواوين المملكة» (palace offices title),
// «قائمة البناء» (build list title), «قصر الشعب وبنك الشعب»
// (sidebar bank button), «المستشار الملكي» (sidebar advisor
// button) and «قصر الحاكم» (sidebar kingdom button). V3.877
// indexed the offices and V3.879 the panels, but these exact
// face names returned no menu result.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const homes: Array<[string, string]> = [
  ['موجز المملكة', 'summary'],
  ['دواوين المملكة', 'offices'],
  ['قائمة البناء', 'build'],
  ['قصر الشعب وبنك الشعب', 'bank'],
  ['المستشار الملكي', 'advisor'],
  ['قصر الحاكم', 'kingdom'],
];
for (const [query, menuId] of homes) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds home ${menuId}`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) check(searchResultKey(hit) === `menu-${menuId}`,
    `stable key menu-${menuId}`, searchResultKey(hit));
}
// Controls: earlier search homes still answer.
check(searchEverything('الإسكان').some((r) => r.kind === 'office'),
  'office search still answers');
check(searchEverything('السفارات').some((r) => r.kind === 'menu'),
  'panel search still answers');
check(searchEverything('قمح').length > 0, 'resource search still answers');

// Press path: App must open each home from onSearchMenu.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [menuId, action] of [
  ['summary', "handleOpenAdvisor('briefing')"],
  ['offices', "setOpenOfficeTab('labor')"],
  ['build', "setOpenBuildCategory('food')"],
] as Array<[string, string]>) {
  check(app.includes(`menuId === '${menuId}'`) && app.includes(action),
    `search press opens ${menuId} via ${action}`);
}

check(GAME_VERSION === 'V3.880', 'version is V3.880', GAME_VERSION);

console.log(`\n==== V3.880 SEARCH HOME NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
