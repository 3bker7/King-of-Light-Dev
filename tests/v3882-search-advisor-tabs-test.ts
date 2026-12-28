// V3.882 — dynamic search cannot find the three advisor tabs by
// the exact names on the player's face («تقرير اليوم» /
// «البريد والبرقيات» / «سجل القرارات»): only the briefing tab
// («موجز المملكة», V3.880) was indexed, so no result opened the
// daily report, the mail, or the decision register itself.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const tabs: Array<[string, string, string]> = [
  ['تقرير اليوم', 'advisor-daily', 'daily'],
  ['البريد والبرقيات', 'advisor-mail', 'faxes'],
  ['سجل القرارات', 'advisor-decrees', 'decrees'],
];
for (const [query, menuId] of tabs) {
  const hit = searchEverything(query).find(
    (r) => r.kind === 'menu' && r.menuId === menuId);
  check(!!hit, `search «${query}» finds advisor tab ${menuId}`,
    JSON.stringify(searchEverything(query).map((r) => `${r.kind}:${r.labelAr}`)));
  if (hit) {
    check(hit.labelAr === query, `tab label is exact face name ${query}`, hit.labelAr);
    check(searchResultKey(hit) === `menu-${menuId}`,
      `stable key menu-${menuId}`, searchResultKey(hit));
  }
}
// Controls: earlier search homes still answer.
check(searchEverything('موجز المملكة').some((r) => r.kind === 'menu'),
  'briefing search still answers');
check(searchEverything('الإسكان').some((r) => r.kind === 'office'),
  'office search still answers');
check(searchEverything('قمح').length > 0, 'resource search still answers');

// Press path: App must open each advisor tab from onSearchMenu.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const [, menuId, tab] of tabs) {
  check(app.includes(`menuId === '${menuId}'`) &&
    app.includes(`handleOpenAdvisor('${tab}')`),
    `search press opens ${menuId} tab`);
}

check(Number(GAME_VERSION.replace('V3.','')) >= 2792, 'version is V3.882', GAME_VERSION);

console.log(`\n==== V3.882 SEARCH ADVISOR TABS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
