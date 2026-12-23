// V3.881 — dynamic search cannot find the five build sections by
// the exact names on the player's face («الغذاء والزراعة» etc.):
// the query only matched buildings through their category hint,
// so no result opened the section itself. V3.877 indexed offices,
// V3.879 panels, V3.880 homes; build categories remained absent.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const sections: Array<[string, string, string]> = [
  ['الغذاء والزراعة', 'build-food', 'food'],
  ['المناجم والموارد', 'build-mines', 'mines'],
  ['البناء والصناعة', 'build-industry', 'industry'],
  ['الاستثمار والتجارة', 'build-trade', 'trade'],
  ['الرفاهية والمجتمع', 'build-welfare', 'welfare'],
];
for (const [query, menuId] of sections) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds section ${menuId}`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) {
    check(hit.labelAr === query, `section label is exact face name ${query}`, hit.labelAr);
    check(searchResultKey(hit) === `menu-${menuId}`,
      `stable key menu-${menuId}`, searchResultKey(hit));
  }
}
// Controls: earlier search homes still answer.
check(searchEverything('قائمة البناء').some((r) => r.kind === 'menu'),
  'build list search still answers');
check(searchEverything('الإسكان').some((r) => r.kind === 'office'),
  'office search still answers');
check(searchEverything('قمح').length > 0, 'resource search still answers');

// Press path: App must open each section from onSearchMenu.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [, menuId, category] of sections) {
  check(app.includes(`menuId === '${menuId}'`) &&
    app.includes(`handleToggleCategory('${category}')`) // V3.2466: guard-routed,
    `search press opens ${menuId} section`);
}

check(GAME_VERSION === 'V3.881', 'version is V3.881', GAME_VERSION);

console.log(`\n==== V3.881 SEARCH BUILD CATEGORIES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
