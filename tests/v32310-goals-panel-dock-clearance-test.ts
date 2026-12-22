// V3.2310 — goals panel bottom vs bottom dock at
// 390x844 portrait. Panel fixed top 210 with
// max-h calc(100dvh-222px) = 622, so its bottom
// reached y832 while the 64px bottom dock starts
// at y780 (z-60 container over the z-20 chips
// lane): the last 52px of the scroll content —
// end of the last card, possibly its 44px claim
// button — stayed buried under the dock even
// scrolled to the end. 222 = 210 + 12 margin
// forgot the dock. Fix: max-h calc(100dvh-286px)
// (210 top + 64 dock + 12 margin), bottom y768,
// 12px clear above the dock.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2310', Number(GAME_VERSION.split('.')[1]) >= 2310, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32310-goals-panel-dock-clearance-test.ts'"));
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('panel portrait top stays below fixed row',
  obj.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]'));
ok('panel portrait max-h reserves dock + margin',
  obj.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]'));
ok('old dock-blind max-h gone',
  !obj.includes('max-sm:portrait:max-h-[calc(100dvh-222px)]'));
ok('desktop max-h untouched',
  obj.includes('max-h-[calc(100dvh-176px)]'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('bottom dock still 64px portrait bar',
  dock.includes('data-ui="bottom-homes"') &&
  dock.includes('h-[64px]'));
ok('panel scroll region and claim face stay',
  obj.includes('overflow-y-auto') &&
  obj.includes('استلم الجائزة'));
ok('no new aria-label on goals face',
  obj.split('aria-label').length - 1 === 9,
  String(obj.split('aria-label').length - 1));
// Identity model at 390x844 (not live DOM).
const vh = 844, top = 210, dockH = 64, margin = 12;
const reserve = obj.includes('var(--scene-top,158px)-128px') ? 286 : 222;
const maxH = vh - reserve;
const bottom = top + maxH;
const dockTop = vh - dockH;
ok('390x844 panel bottom clears dock by 12',
  bottom <= dockTop - margin,
  `bottom ${bottom} dockTop ${dockTop}`);
ok('390x844 panel still tall enough for cards',
  maxH >= 500, `maxH ${maxH}`);
ok('390x844 panel top below fixed pill row 202',
  top >= 202 + 8, `top ${top}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32310 ok ${pass}/${pass}`);
if (fail) process.exit(1);
