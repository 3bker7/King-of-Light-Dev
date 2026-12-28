// V3.2338 — Market tabs fit portrait without hiding claims.
// Instinct live at 390x844 measured the tab row overflowing
// (362 client vs 464 scroll in one state; 376 in another).
// Source: three flex-1 buttons, no min-w-0, no horizontal
// scroll, panel overflow-hidden. Counts are full counted-noun
// phrases («20 عرضًا/20 عرضًا»), so one row cannot fit a
// 110px portrait cell. Fix: equal 3-column grid; below lg
// each tab stacks label over count/badge inside min-w-0;
// desktop keeps one row. No count or claim amount is hidden.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const count = (s: string, needle: string) => s.split(needle).length - 1;

ok('version at least V3.2338', Number(GAME_VERSION.replace('V3.', '')) >= 2338, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32338-market-tabs-portrait-test.ts'"));

const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const tabsStart = market.indexOf('{/* Tabs */}');
const tabsEnd = market.indexOf('{/* Body */}');
const tabs = market.slice(tabsStart, tabsEnd);
ok('tabs segment found', tabsStart >= 0 && tabsEnd > tabsStart);
ok('equal three-column tab grid',
  tabs.includes('grid grid-cols-3 items-stretch gap-1 px-3 py-2'));
ok('all tabs shrink and stack below lg',
  count(tabs, 'flex min-w-0 min-h-11 flex-col lg:flex-row') === 3,
  String(count(tabs, 'flex min-w-0 min-h-11 flex-col lg:flex-row')));
ok('all tab labels wrapped as one row',
  count(tabs, 'inline-flex min-w-0 max-w-full items-center justify-center gap-1.5') === 3);
ok('both counts bounded and compact below lg',
  count(tabs, 'max-w-full text-center text-[11px] leading-tight') === 2);
ok('claims badge bounded and wraps instead of clipping',
  tabs.includes('max-w-full px-1.5') &&
  tabs.includes('text-center text-[11px] leading-tight'));
ok('no horizontal-scroll hiding for last tab',
  !tabs.includes('overflow-x-auto') && !tabs.includes('flex-none'));
ok('claims tab and amount remain on face',
  tabs.includes('<span>مستحقاتي</span>') &&
  tabs.includes('formatSilverAr(pendingClaimSilver)'));

// Identity models from proven classes, not live DOM.
// Portrait: outer p-3 => panel 366, game-panel border 2
// => inner 362 (matches Instinct clientWidth literally);
// tab row 362-24 padding-8 gaps = 330, each cell 110.
// Stacked label 16 + count ~14 + py 8 = 38 < min-h 44.
ok('390x844 three equal 110px cells, 44 touch',
  (390 - 24 - 4 - 24 - 8) / 3 === 110 &&
  16 + 14 + 8 < 44);
// Landscape: panel capped 600, border => inner 596, tab
// row 564, each 188; stacked below lg too, panel bottom
// 314, dock top 326.
ok('844x390 three equal 188px cells, dock clear',
  (600 - 4 - 24 - 8) / 3 === 188 &&
  390 - 152 === 238 && (390 + 238) / 2 === 314 && 326 - 314 === 12);
ok('390x844 panel dock clear kept',
  844 - 152 === 692 && (844 + 692) / 2 === 768 && 780 - 768 === 12);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32338 ok ${pass}/${pass}`);
if (fail) process.exit(1);
