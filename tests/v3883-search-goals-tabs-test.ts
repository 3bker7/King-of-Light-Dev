// V3.883 — dynamic search cannot find the four goals tabs by
// the exact names on the player's face («يومية» / «أسبوعية» /
// «شهرية» / «تحدي»): only the whole «أهداف اليوم» panel was
// indexed, so no result opened a goals tab itself.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const tabs: Array<[string, string, string]> = [
  ['يومية', 'goals-daily', 'daily'],
  ['أسبوعية', 'goals-weekly', 'weekly'],
  ['شهرية', 'goals-monthly', 'monthly'],
  ['تحدي', 'goals-challenge', 'challenge'],
];
for (const [query, menuId] of tabs) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds goals tab ${menuId}`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) {
    check(hit.labelAr === query, `tab label is exact face name ${query}`, hit.labelAr);
    check(searchResultKey(hit) === `menu-${menuId}`,
      `stable key menu-${menuId}`, searchResultKey(hit));
  }
}
// Controls: earlier search homes still answer.
check(searchEverything('أهداف اليوم').some((r) => r.kind === 'menu'),
  'goals panel search still answers');
check(searchEverything('تقرير اليوم').some((r) => r.kind === 'menu'),
  'advisor tab search still answers');
check(searchEverything('قمح').length > 0, 'resource search still answers');

// Press path: App must open the goals panel on the searched tab,
// and Objectives must honour the requested tab.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [, menuId, tab] of tabs) {
  check(app.includes(`menuId === '${menuId}'`) &&
    app.includes(`openGoalsTab('${tab}')`),
    `search press opens ${menuId} tab`);
}
const objectives = readFileSync(
  new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
check(objectives.includes('openTabRequest') &&
  objectives.includes('setTab(openTabRequest.tab)'),
  'Objectives honours requested tab');

// V3.2785 neighbour heal: exact pin froze at V3.883.
check(Number(GAME_VERSION.replace('V3.', '')) >= 883,
  'version at least V3.883', GAME_VERSION);

console.log(`\n==== V3.883 SEARCH GOALS TABS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
