// V3.2498 — advisor first-load framing: the
// constructor framed before syncState (advisor agent
// did not exist yet, palace-margin fallback) and
// before updateSize (viewport 1x1 fake aspect), so
// targetIncludingPoint shifted for a square screen
// and the advisor could sit outside a 390x844 frame
// until the player pressed recenter. Fix: one
// immediate reframe after syncState + updateSize.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { framedFrustumHeight, targetIncludingPoint }
  from '../src/world3d/framingCamera';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version V3.2498+', ['V3.2498', 'V3.2499']
  .includes(GAME_VERSION));
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32498-advisor-first-frame-test.ts'));

// --- Constructor order: reframe after sync + size ---
const engine = read('src/world3d/WorldEngine.ts');
const ctor = engine.slice(
  engine.indexOf('Frame camera on owned territory'),
  engine.indexOf('this.bindEvents()'));
const iSync = ctor.indexOf('this.syncState(initialPayload)');
const iSize = ctor.indexOf('this.updateSize()');
const iReframe = ctor.lastIndexOf(
  'this.frameOwnedTerritory(initialPayload.cubes, true)');
ok('syncState in constructor tail', iSync >= 0);
ok('updateSize after syncState', iSize > iSync);
ok('immediate reframe after updateSize',
  iReframe > iSize);
ok('reframe comment names fake aspect',
  ctor.includes('V3.2498'));
// V3.2499 team HOLD: reframe changes frustum height
// after updateSize already projected; projection
// must refresh before first frame or one-frame pop.
const iProj = ctor.indexOf(
  'this.updateCameraProjection()', iReframe);
const iTransform = ctor.indexOf(
  'this.updateCameraTransform()', iReframe);
ok('projection refreshed after reframe',
  iProj > iReframe && iProj < iTransform);

// --- Numeric: fake 1:1 shift leaves advisor out ---
// Advisor offset purely along screen-x (dx=-dz).
const center = { x: 0, z: 0 };
const advisor = { x: 30, z: -30 };
const span = 60;
const project = (dx: number, dz: number) => ({
  px: (dx - dz) / Math.SQRT2,
  py: (dx + dz) / Math.SQRT2
    * Math.sin(32 * Math.PI / 180),
});
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const aspect = w / h;
  const fhReal = framedFrustumHeight(span, aspect);
  const fhFake = framedFrustumHeight(span, 1);
  const tFake = targetIncludingPoint(
    center, advisor, fhFake, 1);
  const tReal = targetIncludingPoint(
    center, advisor, fhReal, aspect);
  const pFake = project(
    advisor.x - tFake.x, advisor.z - tFake.z);
  const pReal = project(
    advisor.x - tReal.x, advisor.z - tReal.z);
  const halfW = fhReal * aspect / 2;
  const halfH = fhReal / 2;
  if (w < h) {
    ok(`fake-aspect shift out of frame ${w}x${h}`,
      Math.abs(pFake.px) > halfW);
  }
  ok(`real-aspect shift in frame ${w}x${h}`,
    Math.abs(pReal.px) <= halfW * 0.9 + 0.001 &&
    Math.abs(pReal.py) <= halfH * 0.9 + 0.001);
}

// Landscape vertical control (team audit): offset
// purely along screen-y; fake 1:1 safeH hides it,
// real wide frustum leaves it outside vertically.
{
  const sinEl = Math.sin(32 * Math.PI / 180);
  const d = 35 * Math.SQRT2 / (2 * sinEl);
  const advY = { x: d, z: d };
  const aspect = 844 / 390;
  const fhReal = framedFrustumHeight(span, aspect);
  const tFake = targetIncludingPoint(
    center, advY, framedFrustumHeight(span, 1), 1);
  const tReal = targetIncludingPoint(
    center, advY, fhReal, aspect);
  const pFake = project(advY.x - tFake.x, advY.z - tFake.z);
  const pReal = project(advY.x - tReal.x, advY.z - tReal.z);
  ok('fake-aspect vertical out 844x390',
    Math.abs(pFake.py) > fhReal / 2);
  ok('real-aspect vertical in 844x390',
    Math.abs(pReal.py) <= fhReal / 2 * 0.9 + 0.001);
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
