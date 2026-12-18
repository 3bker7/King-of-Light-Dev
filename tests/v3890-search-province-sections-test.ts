// V3.890 — province panel sections «مخيم الوصول» and
// «أحداث الولايات» are on the player's face, but dynamic search
// returned nothing for either exact name. A player looking for
// arrivals or province events by the section's own name found
// no way straight to it.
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

for (const [label, menuId] of [
  ['مخيم الوصول', 'provinces-camp'],
  ['أحداث الولايات', 'provinces-events'],
] as const) {
  const r = find(label, label);
  check(r?.kind === 'menu' && r.menuId === menuId,
    `search «${label}» finds the section`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${label}» result key is stable`);
}
check(!!find('قادم في الطريق', 'مخيم الوصول'), 'search arrivals finds camp');
check(!!find('أحداث', 'أحداث الولايات'), 'search events finds section');
check(searchEverything('الولايات والقرى').some((r) => r.kind === 'menu'),
  'control: whole provinces panel still found');

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [menuId, section] of [
  ['provinces-camp', 'camp'],
  ['provinces-events', 'events'],
] as const) {
  check(app.includes(`menuId === '${menuId}'`)
    && app.includes(`openProvinceSection('${section}')`),
    `App press opens provinces on ${section}`);
}
check(app.includes('openSectionRequest={provinceSectionRequest}'),
  'App passes section request to panel');

const panel = readFileSync(
  new URL('../src/components/ProvincePanel.tsx', import.meta.url), 'utf8');
check(panel.includes('openSectionRequest')
  && panel.includes('scrollIntoView'),
  'panel scrolls to requested section');
for (const label of ['مخيم الوصول', 'أحداث الولايات']) {
  check(panel.includes(label), `section «${label}» is on panel face`);
}
check(GAME_VERSION === 'V3.890', 'version is V3.890', GAME_VERSION);
console.log(`\n==== V3.890 SEARCH PROVINCE SECTIONS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
