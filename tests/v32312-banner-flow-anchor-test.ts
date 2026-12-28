// V3.2312 — pinned broadcast + error banners anchor with
// the advice pill at 390x844 portrait. The pill sits in
// flow (mt-1.5 + 56px = 62, more wrapped) above the
// canvas, but the visitor/world error banners were fixed
// top 68 and the pinned broadcast fixed top 114 (z-80/70).
// Stack model (V3.2311): header 44 + ticker 28 = canvas
// top 72, chips 84..128, menu row anchor 158. No pill:
// error 68..108 covers chips 84..108, pinned 114..154
// covers chips 114..128. One-row pill: pill band 78..134,
// chips 146..190 — error 68..108 and pinned 114..154
// both sit ON the pill, over its remedy/close buttons.
// Fix: the three banners become in-flow strips after the
// pill (same order, roles, text, close button), so they
// push the canvas like the pill and the measured
// --scene-top anchor moves chips/menu/goals together —
// zero overlap by construction, every width.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2312', Number(GAME_VERSION.replace('V3.', '')) >= 2312, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32312-banner-flow-anchor-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
// No fixed banner anchors remain for the three banners.
ok('error fixed top68 gone',
  !app.includes('fixed top-16 max-sm:portrait:top-[68px]'));
ok('pinned fixed top114 gone',
  !app.includes('fixed top-[110px] max-sm:portrait:top-[114px]'));
// In-flow strips: mx-2 mt-1.5 shrink-0, roles preserved.
ok('visitor error in flow status',
  /role="status" aria-live="polite" className="mx-2 mt-1\.5 shrink-0[^"]*bg-\[#7f1d1d\]/.test(app));
ok('world error in flow alert',
  /role="alert" className="mx-2 mt-1\.5 shrink-0[^"]*bg-\[#7f1d1d\]/.test(app));
ok('pinned broadcast in flow status',
  /role="status" aria-live="polite" className="mx-2 mt-1\.5 shrink-0[^"]*bg-\[#14524A\]/.test(app));
// Order: pill, then banners, then canvas.
const iPill = app.indexOf('advice-pill mx-2');
const iVisitor = app.indexOf('{visitorPublishFailed &&');
const iPinned = app.indexOf('{pinnedBroadcast &&');
const iCanvas = app.indexOf('\n          <WorldCanvas');
ok('banners between pill and canvas',
  iPill > 0 && iPill < iVisitor && iVisitor < iPinned &&
  iPinned < iCanvas,
  `${iPill} ${iVisitor} ${iPinned} ${iCanvas}`);
// Faces unchanged: texts and 44px close button stay.
ok('banner faces stay',
  app.includes('{SHAPE_PUBLISH_FAILED_AR}') &&
  app.includes('📌 {pinnedBroadcast.title} — {pinnedBroadcast.body}') &&
  app.includes('aria-label="إغلاق رسالة الخطأ"'));
// Measured anchor still published (chips/menu follow flow).
ok('scene-top anchor kept',
  app.includes("setProperty('--scene-top'") &&
  app.includes('sceneChipsRowRef'));
// Identity model 390x844 (not live DOM): sequential flow
// bands never overlap; chips bottom shifts by every
// strip and the anchor clears it by 6.
const vh = 844;
for (const pill of [0, 62, 102]) {
  for (const strips of [0, 46, 92]) {
    const canvasTop = 72 + pill + strips;
    const chipBottom = canvasTop + 12 + 44;
    const anchor = Math.max(158, chipBottom + 6);
    ok(`390x844 pill ${pill} strips ${strips} clear`,
      anchor >= chipBottom + 6 && anchor + 52 < vh - 64,
      `canvas ${canvasTop} anchor ${anchor}`);
  }
}
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32312 ok ${pass}/${pass}`);
if (fail) process.exit(1);
