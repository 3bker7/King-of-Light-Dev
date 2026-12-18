// V3.891 — exact face names «رضا الناس» (satisfaction panel
// title), «أخبار المطوّر» (notifications section) and
// «استصناع البناء» (bank section) are on the player's face, but
// dynamic search returned nothing for any of them: single words
// matched, the full face name did not.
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
  ['رضا الناس', 'satisfaction'],
  ['أخبار المطور', 'notifications'],
  ['استصناع البناء', 'bank'],
] as const) {
  const r = find(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}
check(!!find('رضا', 'satisfaction'), 'control: رضا still finds panel');
check(!!find('إشعارات', 'notifications'), 'control: إشعارات still finds panel');
check(!!find('قرض', 'bank'), 'control: قرض still finds bank');

const hud = readFileSync(
  new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
check(hud.includes('رضا الناس'), '«رضا الناس» is on satisfaction face');
const devNews = readFileSync(
  new URL('../src/components/DevNewsPanel.tsx', import.meta.url), 'utf8');
check(devNews.includes('أخبار المطوّر'), '«أخبار المطوّر» is on notifications face');
const bank = readFileSync(
  new URL('../src/components/BankOverlay.tsx', import.meta.url), 'utf8');
check(bank.includes('استصناع البناء'), '«استصناع البناء» is on bank face');

check(GAME_VERSION === 'V3.891', 'version is V3.891', GAME_VERSION);
console.log(`\n==== V3.891 SEARCH FACE NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
