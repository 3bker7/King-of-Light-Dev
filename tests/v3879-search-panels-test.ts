// V3.879 — dynamic search still cannot find whole panels that
// exist on the player's face: player market, embassies, shared
// world, notifications, provinces, diamond shop, world map and
// the four HUD detail homes (gold ledger, population, satisfaction,
// stars). V3.877 indexed the nine palace offices; MENUS still held
// only seven entries, so searching «السفارات» or «النجوم» by the
// panel's own name returned no menu result — the search احمد
// ordered must lead straight to the place.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const panels: Array<[string, string]> = [
  ['سوق اللاعبين', 'market'],
  ['السفارات', 'embassies'],
  ['العالم المشترك', 'shared'],
  ['إشعارات', 'notifications'],
  ['الولايات', 'provinces'],
  ['متجر الماس', 'designs'],
  ['خريطة العالم', 'worldmap'],
  ['سجل الذهب', 'gold'],
  ['لوحة السكان', 'population'],
  ['الرضا', 'satisfaction'],
  ['النجوم', 'stars'],
];
for (const [query, menuId] of panels) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds panel ${menuId}`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) check(searchResultKey(hit) === `menu-${menuId}`,
    `stable key menu-${menuId}`, searchResultKey(hit));
}
// Controls: existing search homes still answer.
check(searchEverything('قمح').length > 0, 'resource search still answers');
check(searchEverything('الإسكان').some((r) => r.kind === 'office'),
  'office search still answers');
check(searchEverything('المستشار').some((r) => r.kind === 'menu'),
  'old menu search still answers');

// Press path: App must open each panel from onSearchMenu.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [menuId, setter] of [
  ['market', 'setMarketOverlayOpen(true)'],
  ['embassies', 'setEmbassyOverlayOpen(true)'],
  ['shared', 'setSharedWorldOpen(true)'],
  ['notifications', 'setNotificationsOpen(true)'],
  ['provinces', 'handleToggleProvinces()'], // V3.2466: guard-routed, no stacking
  ['designs', 'setDesignsStoreOpen(true)'],
  ['worldmap', 'setWorldMapOpen(true)'],
  ['gold', "setHudDetail('gold')"],
  ['population', "setHudDetail('population')"],
  ['satisfaction', "setHudDetail('satisfaction')"],
  ['stars', "setHudDetail('stars')"],
] as Array<[string, string]>) {
  check(app.includes(`menuId === '${menuId}'`) && app.includes(setter),
    `search press opens ${menuId} via ${setter}`);
}

check(Number(GAME_VERSION.replace('V3.','')) >= 879, 'version at least V3.879', GAME_VERSION);

console.log(`\n==== V3.879 SEARCH PANELS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
