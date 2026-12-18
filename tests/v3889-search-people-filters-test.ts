// V3.889 — the People's House registry filters «العمال» /
// «بلا عمل» / «المرضى» / «الأسر» are on the player's face
// (V3.700/V3.713, Instinct-confirmed counts), but dynamic search
// had no result that opens the panel on a filter: «المرضى» and
// «بلا عمل» returned nothing at all, and «العمال»/«الأسر» only
// matched the whole panel's synonyms. A player looking for the
// sick or the jobless by the filter's own name found no way
// straight to them.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const find = (q: string, label: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.labelAr === label);

const cases: Array<[string, string]> = [
  ['العمال', 'people-workers'],
  ['بلا عمل', 'people-jobless'],
  ['المرضى', 'people-sick'],
  ['الأسر', 'people-families'],
];
for (const [label, menuId] of cases) {
  const r = find(label, label);
  check(r?.kind === 'menu' && r.menuId === menuId,
    `search «${label}» finds the filter`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${label}» result key is stable`);
}
check(!!find('مرضى', 'المرضى'), 'search «مرضى» finds the sick filter');
check(!!find('عاطل', 'بلا عمل'), 'search «عاطل» finds the jobless filter');

// Controls: whole panel and neighbouring homes still answer.
check(searchEverything('لوحة السكان').some((r) => r.kind === 'menu'),
  'control: «لوحة السكان» still found');
check(searchEverything('موجز المملكة').some((r) => r.kind === 'menu'),
  'control: «موجز المملكة» still found');

// Press path: App opens the population panel on the filter
// (nonce request, same pattern as goals tabs V3.883).
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [menuId, filter] of [
  ['people-workers', 'workers'],
  ['people-jobless', 'jobless'],
  ['people-sick', 'sick'],
  ['people-families', 'families'],
] as const) {
  check(app.includes(`menuId === '${menuId}'`)
    && app.includes(`openPeopleFilter('${filter}')`),
    `App press opens population on ${filter}`);
}
check(app.includes('peopleFilterRequest={peopleFilterRequest}'),
  'App passes the filter request to the panel');

const panel = readFileSync(
  new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
check(panel.includes('peopleFilterRequest')
  && panel.includes('setFilter(peopleFilterRequest.filter)'),
  'panel applies the requested filter');
for (const label of ['العمال', 'بلا عمل', 'المرضى', 'الأسر']) {
  check(panel.includes(`labelAr: '${label}'`),
    `filter «${label}» is on the panel face`);
}

check(GAME_VERSION === 'V3.889', 'version is V3.889', GAME_VERSION);

console.log(`\n==== V3.889 SEARCH PEOPLE FILTERS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
