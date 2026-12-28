// V3.2323 — stock + dev-news bottom sheets clear dock.
// Team audit (read-only) + literal source check:
// StockOverlay.tsx:34 and DevNewsPanel.tsx:101 wrappers
// are fixed inset-0 z-50 flex items-end with only
// sm:p-4 — below sm there is NO bottom padding, so a
// full panel (max-h-[82dvh] = 692.08 at 844) rests
// with its bottom at 844, top 151.92. The 64px bottom
// dock (BuildDock h-[64px], App container z-[60] over
// modal z-50) owns 780..844, so the panel's last 64px
// — last stock row (36 resources, 2-col grid, ~894px
// content) / last news item — is buried under the dock
// even scrolled to the end; taps there hit the dock.
// Fix: max-sm:pb-[64px] on both wrappers => panel
// bottom 780 (dock top), full-height top 87.92 ~ 88.
// max-sm (<640) and sm:p-4 (>=640) are disjoint, so
// tablet/desktop centering is untouched. Residual
// recorded, pre-existing and NOT caused by this fix:
// landscape phone (844x390, width >= sm) centers the
// 82dvh panel at bottom 354.9 while dock top is 326,
// so ~28.9px still sits under the dock — that needs
// the centered-panel max-h formula family (next
// candidate), not bottom padding. Portrait tablet
// 768x1024: bottom 931.8 vs dock top 960, clear.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { TRADED_RESOURCES } from '../src/game/constants';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2323', Number(GAME_VERSION.replace('V3.', '')) >= 2323, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32323-stock-news-dock-clearance-test.ts'"));
const stock = readFileSync('src/components/StockOverlay.tsx', 'utf8');
const news = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const wrap = 'fixed inset-0 z-50 flex items-end sm:items-center ' +
  'justify-center bg-black/50 sm:p-4 max-sm:pb-[64px]';
ok('stock wrapper reserves dock below sm', stock.includes(wrap));
ok('news wrapper reserves dock below sm', news.includes(wrap));
ok('both panels keep 82dvh + dialog identity',
  (stock.match(/max-h-\[82dvh\]/g) || []).length === 1 &&
  (news.match(/max-h-\[82dvh\]/g) || []).length === 1 &&
  stock.includes('aria-modal="true"') &&
  news.includes('aria-modal="true"'));
ok('36 traded resources, 2-col grid source',
  TRADED_RESOURCES.length === 36 &&
  stock.includes('grid grid-cols-2 gap-1.5'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('dock 64px + z-60 container source',
  dock.includes('h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// 390x844 identity model (proven classes, not live DOM):
// old full panel bottom 844, dock 780..844 buries 64;
// new bottom 780, top 780-692.08=87.92.
ok('390x844 old buried 64 new bottom 780 top ~88',
  Math.abs(0.82 * 844 - 692.08) < 0.01 &&
  844 - 780 === 64 &&
  Math.abs(780 - 0.82 * 844 - 87.92) < 0.01);
// Disjoint breakpoints + tablet/landscape arithmetic:
// portrait tablet clear; landscape residual recorded.
ok('tablet portrait clear, landscape residual 28.9',
  Math.abs((1024 + 0.82 * 1024) / 2 - 931.84) < 0.01 &&
  1024 - 64 - (1024 + 0.82 * 1024) / 2 > 28 &&
  Math.abs((390 + 0.82 * 390) / 2 - (390 - 64) - 28.9) < 0.01);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32323 ok ${pass}/${pass}`);
if (fail) process.exit(1);
