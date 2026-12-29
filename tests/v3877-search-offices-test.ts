// V3.877 — Instinct candidate: dynamic search could not find
// «الإسكان» although the palace offices overlay has a housing tab
// labelled exactly that. searchEverything indexed buildings,
// resources, citizens, lands, bridges and seven menus — but no
// palace office, so every office (labor/housing/marriage/police/
// travel/citizens/eternal/shares/possessions) was invisible to
// the search احمد ordered to lead straight to the place.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const offices: Array<[string, string]> = [
  ['الإسكان', 'housing'],
  ['العمل', 'labor'],
  ['الزواج', 'marriage'],
  ['الشرطة', 'police'],
  ['السفر', 'travel'],
  ['سجل المواطنين', 'citizens'],
  ['السجل الأبدي', 'eternal'],
  ['الأنصبة', 'shares'],
  ['ممتلكاتي', 'possessions'],
];
for (const [query, tab] of offices) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'office' && r.officeTab === tab);
  check(!!hit, `search «${query}» finds office ${tab}`,
    JSON.stringify(searchEverything(query).map((r) => r.labelAr)));
  if (hit) check(searchResultKey(hit) === `office-${tab}`,
    `stable key office-${tab}`, searchResultKey(hit));
}
// Controls: existing search homes still answer.
check(searchEverything('قمح').length > 0, 'resource search still answers');
check(searchEverything('المستشار').some((r) => r.kind === 'menu'),
  'menu search still answers');

// Press path: App must open the offices overlay on that tab.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check(app.includes('onSearchOffice'), 'App wires onSearchOffice');
check(/onSearchOffice=\{\(tab\) => \{[^}]*setOpenOfficeTab\(tab\)/s.test(app),
  'search office press opens offices overlay on tab');
const dock = readFileSync(
  new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
check(dock.includes("r.kind === 'office'"), 'BuildDock routes office results');

check(Number(GAME_VERSION.replace('V3.','')) >= 877, 'version at least V3.877', GAME_VERSION);

console.log(`\n==== V3.877 SEARCH OFFICES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
