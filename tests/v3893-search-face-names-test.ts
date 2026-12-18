// V3.893 — exact face names «أثر التحالف وقواعد السفارات»
// (embassies section), «التقرير الشهري للمستشار» (advisor
// section), «تجارة الممالك المجاورة» (bourse section),
// «أهداف المستوى» (objectives section) and «الرضا والهجرة»
// (satisfaction section) are on the player's face, but dynamic
// search returned nothing for any of them.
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
  ['أثر التحالف وقواعد السفارات', 'embassies'],
  ['التقرير الشهري للمستشار', 'advisor'],
  ['تجارة الممالك المجاورة', 'bourse'],
  ['أهداف المستوى', 'objectives'],
  ['الرضا والهجرة', 'satisfaction'],
] as const) {
  const r = find(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}
check(!!find('سفارات', 'embassies'), 'control: سفارات still finds embassies');
check(!!find('مستشار', 'advisor'), 'control: مستشار still finds advisor');
check(!!find('بورصة', 'bourse'), 'control: بورصة still finds bourse');
check(!!find('اهداف', 'objectives'), 'control: اهداف still finds objectives');
check(!!find('رضا', 'satisfaction'), 'control: رضا still finds satisfaction');

const face = (p: string, text: string) => check(
  readFileSync(new URL(p, import.meta.url), 'utf8').includes(text),
  `«${text}» is on the face`);
face('../src/components/EmbassyOverlay.tsx', 'أثر السفارة الثنائية وقواعدها');
face('../src/components/AdvisorOverlay.tsx', 'التقرير الشهري للمستشار');
face('../src/components/BoursePanel.tsx', 'تجارة الممالك المجاورة');
face('../src/components/Objectives.tsx', 'أهداف المستوى');
face('../src/components/HudDetailsPanel.tsx', 'الرضا والهجرة');

check(GAME_VERSION === 'V3.893', 'version is V3.893', GAME_VERSION);
console.log(`\n==== V3.893 SEARCH FACE NAMES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
