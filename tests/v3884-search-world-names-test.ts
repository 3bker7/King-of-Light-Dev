// V3.884 — dynamic search cannot find «السوق العالمي» (the
// market panel's own title and TopBar button title) nor
// «بورصة العالم» (the world-bourse face name): the market was
// indexed only as «سوق اللاعبين» and the bourse only as
// «البورصة», so both exact face names returned nothing.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const names: Array<[string, string]> = [
  ['السوق العالمي', 'market'],
  ['بورصة العالم', 'bourse'],
];
for (const [query, menuId] of names) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds ${menuId} panel`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) {
    check(searchResultKey(hit) === `menu-${menuId}`,
      `stable key menu-${menuId}`, searchResultKey(hit));
  }
}
// Controls: the older names still answer.
check(searchEverything('سوق اللاعبين').some(
  (r) => r.kind === 'menu' && r.menuId === 'market'),
  'market old name still answers');
check(searchEverything('البورصة').some(
  (r) => r.kind === 'menu' && r.menuId === 'bourse'),
  'bourse old name still answers');
check(searchEverything('قمح').length > 0, 'resource search still answers');

// Press path already exists: App opens both panels from search.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check(app.includes("menuId === 'market'") &&
  app.includes('setMarketOverlayOpen(true)'),
  'search press opens market panel');
check(app.includes("menuId === 'bourse'") &&
  app.includes('setBourseModalOpen(true)'),
  'search press opens bourse panel');

check(Number(GAME_VERSION.replace('V3.','')) >= 884, 'version at least V3.884', GAME_VERSION);

console.log(`\n==== V3.884 SEARCH WORLD NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
