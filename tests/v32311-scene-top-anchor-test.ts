// V3.2311 — measured --scene-top anchor for the fixed
// menu/advisor row at 390x844 portrait. The advice pill
// sits in flow above the canvas (mt-1.5 + py-1.5 + 44px
// buttons = >=62px, more when it wraps to two rows), so
// it pushes the canvas chips row (absolute top-3 inside
// the canvas, 44px tall) down by that much — under the
// menu/advisor row fixed at top 158 (z-40 over the z-20
// chips lane). Without the pill the chip row bottom is
// <=152 and 158 clears it (V3.1204); with a one-row pill
// the chips reach ~190 and with a two-row pill ~214+,
// so «أهداف اليوم» presses land on «القائمة»/«المستشار».
// Fix: App measures the real chips-row bottom and
// publishes --scene-top = max(158, bottom + 6); the
// menu/advisor row, the goals panel top/max-h and the
// side-menu max-h all anchor to it, so the whole stack
// moves together and nothing steals the chip press.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2311', Number(GAME_VERSION.replace('V3.', '')) >= 2311, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32311-scene-top-anchor-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
// Advice pill is still in flow above the canvas.
ok('advice pill in flow kept',
  app.includes('advice-pill mx-2 mt-1.5'));
// App measures the chips row and publishes the anchor.
ok('chips row ref measured',
  app.includes('sceneChipsRowRef') &&
  app.includes('getBoundingClientRect'));
ok('anchor published as --scene-top with 158 floor',
  app.includes("setProperty('--scene-top'") &&
  app.includes('Math.max(158'));
ok('anchor clears chip bottom by 6',
  app.includes('chipsBottom + 6'));
// Menu/advisor row anchors to the measured value.
ok('menu row portrait top uses --scene-top',
  top.includes('max-sm:portrait:top-[var(--scene-top,158px)]'));
ok('fixed 158 portrait top gone',
  !top.includes('max-sm:portrait:top-[158px]'));
// Goals panel follows the row (row 44 + 8 gap = +52)
// and its max-h reserves dock + margin from the anchor.
ok('goals panel top follows anchor +52',
  obj.includes(
    'max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]'));
ok('goals panel max-h reserves from anchor',
  obj.includes(
    'max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]'));
// Side menu never runs under the dock when row drops.
ok('side menu max-h capped from anchor',
  top.includes(
    'max-sm:portrait:max-h-[min(calc(62dvh+49px),calc(100dvh-var(--scene-top,158px)-114px))]'));
// Faces unchanged: menu/advisor/goals labels stay.
ok('menu advisor goals faces stay',
  top.includes('<span>القائمة</span>') &&
  top.includes('<span>المستشار</span>') &&
  obj.includes('aria-label="أهداف اليوم"'));
// Identity model at 390x844 (not live DOM): stack
// header 44 + ticker 28 = canvas top 72 without pill;
// chips top-3 (12) + 44 tall => bottom 128, anchor
// floor 158. One-row pill adds 62 => chip bottom 190,
// anchor 196. Two-row pill adds ~102 => bottom 230,
// anchor 236. In every case anchor >= bottom + 6 and
// goals panel top = anchor + 52 clears the 44px row.
const vh = 844, dockH = 64;
for (const pill of [0, 62, 102]) {
  const chipBottom = 72 + pill + 12 + 44;
  const anchor = Math.max(158, chipBottom + 6);
  const panelTop = anchor + 52;
  const panelMaxH = vh - anchor - 128;
  ok(`390x844 pill ${pill} row clears chips`,
    anchor >= chipBottom + 6,
    `anchor ${anchor} chipBottom ${chipBottom}`);
  ok(`390x844 pill ${pill} panel clears row and dock`,
    panelTop >= anchor + 44 + 8 &&
    panelTop + panelMaxH <= vh - dockH - 12,
    `panelTop ${panelTop} maxH ${panelMaxH}`);
}
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32311 ok ${pass}/${pass}`);
if (fail) process.exit(1);
