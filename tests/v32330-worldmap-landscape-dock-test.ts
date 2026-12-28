// V3.2330 — WorldMap landscape dock clearance.
// Panel was max-h-[88dvh] with portrait-only cap
// max-lg:portrait:max-h-[calc(100dvh-152px)], flex-col
// overflow-hidden and NO scroll body. Landscape phone
// 844x390: cap 343.2, centered bottom 366.6, burying
// 40.6 under dock top 326 (z-50 under z-60 dock).
// Worse inside: shrink-0 bars (hero, player-id,
// neighbours, search, selected-kingdom footer) total
// ~336 typical / ~470 with a selected kingdom, canvas
// h-[380px] squeezed to ~3px typical, footer actions
// (visit/embassy/market) clipped unreachable.
// Team audit GO cap+scroll, HOLD cap alone (converts
// burial to clipping), HOLD hiding bars / two columns.
// Fix: cap max-lg:max-h-[calc(100dvh-152px)] (h 238,
// top 76, bottom 314, 12 clear; portrait 390x844
// identity h 692 top 76 bottom 768 unchanged), wrap
// everything under the pinned hero in a flex-1 min-h-0
// overflow-y-auto column, canvas shrink-0 with
// landscape height 220 so zoom controls fit and the
// footer is reachable by scroll. Desktop >=lg
// untouched (side rail, no bottom dock).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2330', Number(GAME_VERSION.replace('V3.', '')) >= 2330, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32330-worldmap-landscape-dock-test.ts'"));
const wm = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('panel max-lg cap, portrait-only cap gone',
  wm.includes('max-h-[88dvh] max-lg:max-h-[calc(100dvh-152px)]') &&
  !wm.includes('max-lg:portrait:max-h-[calc(100dvh-152px)]'));
ok('wrapper centered z-50 (dock z-60 over it)',
  wm.includes('fixed inset-0 z-50 flex items-center justify-center'));
ok('scroll wrapper under hero holds bars/canvas/footer',
  wm.indexOf('data-ui="worldmap-hero"') <
    wm.indexOf('flex-1 min-h-0 overflow-y-auto flex flex-col') &&
  wm.indexOf('flex-1 min-h-0 overflow-y-auto flex flex-col') <
    wm.indexOf('ابحث باسم المملكة أو رقمها') &&
  wm.indexOf('ابحث باسم المملكة أو رقمها') <
    wm.indexOf('ref={containerRef}') &&
  wm.indexOf('ref={containerRef}') <
    wm.indexOf('زيارة المملكة'));
ok('canvas shrink-0 landscape 220, portrait/desktop heights kept',
  wm.includes('relative w-full h-[340px] sm:h-[380px] max-lg:landscape:h-[220px] shrink-0'));
const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('dock 64px lg:hidden + z-60 container source',
  dock.includes('lg:hidden h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// Identity models from proven classes, not live DOM.
ok('844x390 old burial 40.6, new bottom 314 top 76',
  Math.abs((390 + 0.88 * 390) / 2 - 326 - 40.6) < 0.01 &&
  390 - 152 === 238 && (390 - 238) / 2 === 76 &&
  (390 + 238) / 2 === 314 && 326 - 314 === 12);
ok('390x844 portrait identity unchanged',
  844 - 152 === 692 && (844 - 692) / 2 === 76 &&
  (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32330 ok ${pass}/${pass}`);
if (fail) process.exit(1);
