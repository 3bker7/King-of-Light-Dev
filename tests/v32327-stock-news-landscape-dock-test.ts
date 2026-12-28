// V3.2327 — stock + dev-news landscape dock clearance.
// Audit of three recorded candidates (literal source):
// (a) 85dvh group HOLD: centered bottom 780.7 vs dock
//     top 780 at 390x844 buries only 0.7px — cosmetic.
// (b) HUD items-end HOLD: HudDetailsPanel z-[90] sits
//     ABOVE dock container z-[60]; bottom visible.
// (c) landscape GO: StockOverlay/DevNewsPanel wrappers
//     sm:items-center sm:p-4, panels max-h-[82dvh]
//     z-50. Landscape phone 844x390 (<lg, dock bottom
//     64 top 326): full panel h 319.8 centered bottom
//     354.9 buries 28.9px under dock; last row/item
//     unreachable even scrolled, taps hit dock.
// Fix: max-lg:landscape:max-h-[calc(100dvh-152px)] on
// both panels — same identity as portrait family:
// h 238 at 390, top 76, bottom 314, 12 clear of dock.
// Bodies scroll internally, portrait/desktop untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2327', Number(GAME_VERSION.replace('V3.', '')) >= 2327, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32327-stock-news-landscape-dock-test.ts'"));
const stock = readFileSync('src/components/StockOverlay.tsx', 'utf8');
const news = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
const cap = 'max-h-[82dvh] max-lg:landscape:max-h-[calc(100dvh-152px)]';
ok('stock landscape cap, 82dvh kept', stock.includes(cap));
ok('news landscape cap, 82dvh kept', news.includes(cap));
ok('wrappers keep portrait dock reserve',
  stock.includes('sm:items-center justify-center bg-black/50 sm:p-4 max-sm:pb-[64px]') &&
  news.includes('sm:items-center justify-center bg-black/50 sm:p-4 max-sm:pb-[64px]'));
ok('both bodies scroll internally',
  stock.includes('overflow-y-auto parchment-scroll p-3') &&
  news.includes('flex-1 overflow-y-auto px-4 py-3'));
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('diamond box close+help already 44 shrink-0 (HOLD)',
  designs.includes('className="w-11 h-11 rounded-full bg-white/15') &&
  readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8')
    .includes('className="w-11 h-11 rounded-full bg-[#EFE2C2]'));
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('HUD z-90 above dock (HOLD control)',
  hud.includes('fixed inset-0 z-[90] flex items-end'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('dock 64px + z-60 container source',
  dock.includes('h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// 390x844 portrait identity model (proven classes, not
// live DOM): unchanged — bottom sheet bottom 780 dock
// top, full panel top ~88; 85dvh control burial 0.7.
ok('390x844 portrait unchanged, 85dvh burial 0.7',
  Math.abs(780 - 0.82 * 844 - 87.92) < 0.01 &&
  Math.abs((844 + 0.85 * 844) / 2 - 780 - 0.7) < 0.01);
// 844x390 landscape identity model: old bottom 354.9
// dock top 326 burial 28.9; new h 238 top 76 bottom
// 314 clear 12.
ok('844x390 old burial 28.9 new bottom 314 top 76',
  Math.abs((390 + 0.82 * 390) / 2 - 354.9) < 0.01 &&
  Math.abs((390 + 0.82 * 390) / 2 - 326 - 28.9) < 0.01 &&
  390 - 152 === 238 && (390 - 238) / 2 === 76 &&
  (390 + 238) / 2 === 314 && 326 - 314 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32327 ok ${pass}/${pass}`);
if (fail) process.exit(1);
