// V3.888 — the advisor briefing section «طلبات استثمار
// المواطنين» is on the player's face (and the alert solution
// names it), but dynamic search returned nothing for its exact
// name — only the whole advisor and its tabs were indexed
// (V3.880/V3.882). A player looking for the investment requests
// to decide found no way straight to them.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const find = (q: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.labelAr === 'طلبات استثمار المواطنين');

const req = find('طلبات استثمار المواطنين');
check(req?.kind === 'menu' && req.menuId === 'advisor-investment'
  && req.labelAr === 'طلبات استثمار المواطنين',
  'search «طلبات استثمار المواطنين» finds the section', JSON.stringify(req));
check(!!req && searchResultKey(req) === 'menu-advisor-investment',
  'investment-requests result key is stable');
check(!!find('طلبات الاستثمار'),
  'search «طلبات الاستثمار» finds the section');

// Controls: advisor tabs still answer their names.
check(searchEverything('موجز المملكة').some((r) => r.kind === 'menu'),
  'control: «موجز المملكة» still found');
check(searchEverything('تقرير اليوم').some((r) => r.kind === 'menu'),
  'control: «تقرير اليوم» still found');

// Press path: App opens the advisor on the investment section
// (initialTab 'investment' scrolls to it, V3.423).
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check(app.includes("menuId === 'advisor-investment'")
  && app.includes("handleOpenAdvisor('investment')"),
  'App press opens advisor on investment section');

const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
check(overlay.includes('طلبات استثمار المواطنين')
  && overlay.includes("initialTab !== 'investment'"),
  'overlay shows the section and scrolls to it on request');

// Instinct V3.884 candidate, proven in strings.ts: the world-
// market explainer glued numbers to words («7500فضة/240بضاعة»,
// «عمولة5%») on the player's face.
const strings = readFileSync(
  new URL('../src/game/strings.ts', import.meta.url), 'utf8');
check(!strings.includes('7500فضة') && !strings.includes('240بضاعة')
  && !strings.includes('عمولة5%'),
  'world-market explainer numbers are not glued to words');
check(strings.includes('7500 فضة') && strings.includes('240 بضاعة')
  && strings.includes('عمولة 5%'),
  'world-market explainer keeps cap and fee, spaced');

check(GAME_VERSION === 'V3.888', 'version is V3.888', GAME_VERSION);

console.log(`\n==== V3.888 SEARCH INVESTMENT REQUESTS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
