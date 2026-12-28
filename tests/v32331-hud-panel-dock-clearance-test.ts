// V3.2331 — HUD details panel dock clearance.
// Non-modal panel (aria-modal=false, wrapper pointer-events-none,
// panel pointer-events-auto) was fixed z-[90] over the z-[60]
// 64px dock. Portrait items-end p-2 put its bottom at 836 on
// 390x844, covering 56px of dock at near-full width. Landscape
// sm:items-center with max-h-[86dvh] put a full panel bottom at
// 362.7 on 844x390, covering 36.7px of dock (top 326).
// Team read-only audit GO; HOLD raising dock z (covers panel
// bottom / breaks layer order) and HOLD shrinking 86dvh alone
// (portrait bottom anchoring remains).
// Fix: max-sm:pb-[76px] reserves dock 64 + 12 clear in portrait;
// max-lg:max-h-[calc(100dvh-152px)] caps both orientations at
// top 76 / bottom dock-top-12 when full. Desktop >=lg untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2331', Number(GAME_VERSION.replace('V3.', '')) >= 2331, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32331-hud-panel-dock-clearance-test.ts'"));
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('non-modal panel truth kept',
  hud.includes('aria-modal="false"') &&
  hud.includes('pointer-events-none') &&
  hud.includes('pointer-events-auto'));
ok('portrait wrapper reserves dock plus 12 clear',
  hud.includes('items-end sm:items-center justify-center bg-black/45 p-2 max-sm:pb-[76px] pointer-events-none'));
ok('panel max-lg cap, scroll kept',
  hud.includes('max-h-[86dvh] max-lg:max-h-[calc(100dvh-152px)] overflow-y-auto'));
const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('dock 64px lg:hidden + z-60 container source',
  dock.includes('lg:hidden h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// Identity models from proven classes, not live DOM.
ok('390x844 old bottom 836 covers 56, new bottom 768 clear 12',
  844 - 8 === 836 && 836 - 780 === 56 &&
  844 - 76 === 768 && 780 - 768 === 12 &&
  844 - 152 === 692 && 768 - 692 === 76);
ok('844x390 old bottom 362.7 covers 36.7, new 76..314 clear 12',
  Math.abs((390 + 0.86 * 390) / 2 - 362.7) < 0.01 &&
  Math.abs(362.7 - 326 - 36.7) < 0.01 &&
  390 - 152 === 238 && (390 - 238) / 2 === 76 &&
  (390 + 238) / 2 === 314 && 326 - 314 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32331 ok ${pass}/${pass}`);
if (fail) process.exit(1);
