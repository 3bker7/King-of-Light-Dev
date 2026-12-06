// Noor Al-Shaab — placement-camera freedom (owner live defect 21:01, 2026-12-05).
// Run: bun sandbox-tests/placement-camera-test.ts
//
// Owner's words: «لما ببني حاجه وعشان اختار مكان ممكن اروح يمين وشمال
// الشاشة بقا بتكون جامد مش بتخليني اتحرك اختار مكان براحتي» — while
// placing a building, the screen goes stiff: he cannot pan right/left
// freely to choose a spot.
//
// Root cause (base e566e6e, src/world3d/WorldEngine.ts handlePointerMove):
//   const allowLeftPan = dragButton === 2 || dragButton === 1
//                        || !latestState?.activeBuildTheme;
//   if (totalDist > 6 && allowLeftPan) panByScreenDelta(...)
// Left-button (button 0) and touch drags are therefore swallowed whole
// while a build theme is active — pan displacement exactly 0.00 — and,
// worse, dragMoved stays false, so releasing the drag is misread as a
// TAP and places the building at the drag's end cell.
//
// FIX LAW (this build, camera/pan layer only — src/world3d/WorldEngine.ts
// + the pure helpers in src/world3d/placementCamera.ts):
//   - drag on empty ground ALWAYS pans, placing or not (any button, touch
//     included); the 6px tap-vs-drag threshold is kept so a tap still places.
//   - the ghost approaching a screen edge auto-pans the view (edge zone
//     32px, ramping to 420 px/s at the edge), placing only.
//   - a flick keeps smooth inertia on release (exponential decay, touch too).
//   - while edge-pan / inertia moves the world under a still pointer, the
//     ghost cell is re-raycast every frame, so validity tint stays live.
//   - cancel stays reachable: the build banner is a DOM overlay above the
//     canvas (WorldCanvas), untouched by this change; pinch zoom is untouched.
//   - single-buy and multi-buy share the path: both place through the same
//     activeBuildTheme + the same WorldEngine pointer handlers — no fork.
//
// STANDARD DRAG (fixed for the before/after numbers in the deliverable):
// 390x844 touch viewport, frustum height 48 (opening default), pointer
// down at (195,422), 10 steps to (45,422) — 150px left — pointer up.
//   BEFORE: 0.00 world units (gate above; panByScreenDelta never called).
//   AFTER:  8.53 world units (0.85 of a 10-unit plot) from the drag alone,
//           + up to ~17.3 more from flick inertia, + ~23.9/s from edge-pan.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState } from '../src/game/gameState';
import {
  PLACEMENT_CAMERA,
  decayPanVelocity,
  dragPans,
  edgePanScreenDeltaPerSec,
  inertiaTravelPx,
  panWorldDelta,
  smoothPanVelocity,
} from '../src/world3d/placementCamera';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`  PASS ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  FAIL ${name} ${detail}`);
  }
}
const approx = (a: number, b: number, tol = 0.02) => Math.abs(a - b) <= tol;

// ── Standard-drag constants (the owner's phone viewport) ─────────────
const VIEW_W = 390;
const VIEW_H = 844;
const FRUSTUM = 48; // opening default currentFrustumHeight
const WORLD_PER_PX = FRUSTUM / VIEW_H; // 0.05687

// ── (a) Standard drag displacement — the headline before/after number ──
{
  // 150px left: dx=-150, dy=0. Engine math (panByScreenDelta, fixed iso):
  //   world = -w*(dx + dy*pitch)/√2 , w*(dx - dy*pitch)/√2, pitch=1/sin32°
  const d = panWorldDelta(-150, 0, FRUSTUM, VIEW_H);
  const mag = Math.hypot(d.dx, d.dz);
  check('drag: standard 150px-left drag moves 8.53 world units (was 0.00)',
    approx(mag, 8.53, 0.05), `got ${mag.toFixed(2)}`);
  check('drag: direction is +x/-z (view moves right, revealing the far plot)',
    d.dx > 0 && d.dz < 0, `got dx=${d.dx.toFixed(2)} dz=${d.dz.toFixed(2)}`);
  check('drag: 150px = 0.85 of a 10-unit plot (content follows the finger 1:1)',
    approx(mag / 10, 0.85, 0.01), `got ${(mag / 10).toFixed(2)} plots`);
  const fullHeight = panWorldDelta(0, -VIEW_H, FRUSTUM, VIEW_H);
  check('drag: a full-screen-height drag spans ~48 world units (~5 plots)',
    Math.hypot(fullHeight.dx, fullHeight.dz) > 40,
    `got ${Math.hypot(fullHeight.dx, fullHeight.dz).toFixed(1)}`);
  // Vertical drag spot-check against the engine's pitch compensation.
  const v = panWorldDelta(0, 100, FRUSTUM, VIEW_H);
  check('drag: vertical 100px drag matches engine pitch math (-7.59,-7.59)',
    approx(v.dx, -7.59, 0.05) && approx(v.dz, -7.59, 0.05),
    `got (${v.dx.toFixed(2)},${v.dz.toFixed(2)})`);
}

// ── (b) Tap still places: the 6px tap-vs-drag threshold is kept ────────
{
  check('threshold: 5px movement is still a tap (no pan, place on release)',
    dragPans(5) === false);
  check('threshold: 7px movement is a pan (drag no longer misread as a tap)',
    dragPans(7) === true);
  check('threshold: standard 150px drag pans',
    dragPans(150) === true);
  check('threshold: constant is the engine\'s historical 6px',
    PLACEMENT_CAMERA.DRAG_THRESHOLD_PX === 6);
}

// ── (c) Edge auto-pan — ghost at the screen edge moves the view ───────
{
  const right = edgePanScreenDeltaPerSec(385, 422, VIEW_W, VIEW_H, true);
  check('edge: pointer 5px from right edge pans the view right (dx<0, fast)',
    right.dx < -300 && right.dy === 0, `got (${right.dx.toFixed(0)},${right.dy.toFixed(0)})`);
  const left = edgePanScreenDeltaPerSec(5, 422, VIEW_W, VIEW_H, true);
  check('edge: pointer 5px from left edge pans the view left (dx>0, fast)',
    left.dx > 300 && left.dy === 0, `got (${left.dx.toFixed(0)},${left.dy.toFixed(0)})`);
  const bottom = edgePanScreenDeltaPerSec(195, 839, VIEW_W, VIEW_H, true);
  check('edge: pointer 5px from bottom edge pans down-screen (dy<0)',
    bottom.dy < -300 && bottom.dx === 0, `got (${bottom.dx.toFixed(0)},${bottom.dy.toFixed(0)})`);
  const top = edgePanScreenDeltaPerSec(195, 5, VIEW_W, VIEW_H, true);
  check('edge: pointer 5px from top edge pans up-screen (dy>0)',
    top.dy > 300 && top.dx === 0, `got (${top.dx.toFixed(0)},${top.dy.toFixed(0)})`);
  const center = edgePanScreenDeltaPerSec(195, 422, VIEW_W, VIEW_H, true);
  check('edge: pointer at centre does not auto-pan',
    center.dx === 0 && center.dy === 0);
  const notPlacing = edgePanScreenDeltaPerSec(385, 422, VIEW_W, VIEW_H, false);
  check('edge: auto-pan is placement-only (off outside placement)',
    notPlacing.dx === 0 && notPlacing.dy === 0);
  const zoneEdge = edgePanScreenDeltaPerSec(195, 422 - 0, VIEW_W, VIEW_H, true);
  void zoneEdge;
  const ramp = edgePanScreenDeltaPerSec(370, 422, VIEW_W, VIEW_H, true);
  check('edge: strength ramps with proximity (20px from edge < 5px from edge)',
    Math.abs(ramp.dx) > 0 && Math.abs(ramp.dx) < Math.abs(right.dx),
    `20px:${ramp.dx.toFixed(0)} 5px:${right.dx.toFixed(0)}`);
  // 1s pinned at the right edge ≈ 420px/s * 0.05687 ≈ 23.9 world units.
  const oneSec = panWorldDelta(right.dx * 1, 0, FRUSTUM, VIEW_H);
  check('edge: 1s at the right edge travels ~23.9 world units (far plot reachable)',
    Math.hypot(oneSec.dx, oneSec.dz) > 20,
    `got ${Math.hypot(oneSec.dx, oneSec.dz).toFixed(1)}`);
}

// ── (d) Flick inertia — smooth, bounded, stops by itself ──────────────
{
  // The standard drag as a flick: 150px in 120ms, 10 steps of 15px/12ms.
  let v = 0;
  for (let i = 0; i < 10; i++) v = smoothPanVelocity(v, 15, 12);
  check('inertia: flick velocity tracks the finger (>1000 px/s)',
    v > 1000, `got ${v.toFixed(0)} px/s`);
  check('inertia: flick velocity is capped (no runaway fling)',
    v <= PLACEMENT_CAMERA.INERTIA_MAX_PX_PER_SEC);
  check('inertia: travel after release ≈ v0/decay ≈ 304px (~17.3 world units)',
    approx(inertiaTravelPx(v), v / PLACEMENT_CAMERA.INERTIA_DECAY_PER_SEC, 1),
    `got ${inertiaTravelPx(v).toFixed(0)}px`);
  const after1s = decayPanVelocity(v, 1.0);
  check('inertia: velocity decays to below the stop threshold within ~1s',
    Math.abs(after1s) < PLACEMENT_CAMERA.INERTIA_MIN_PX_PER_SEC,
    `got ${after1s.toFixed(1)} px/s after 1s`);
  check('inertia: a still pointer has zero velocity (no drift without input)',
    decayPanVelocity(0, 0.5) === 0);
  check('inertia: decay is exponential (half-life independent of start)',
    approx(decayPanVelocity(1000, 0.5) / 1000,
      decayPanVelocity(500, 0.5) / 500, 0.001));
}

// ── (e) Engine source guards — the stiff gate is gone, the new layer is wired ──
{
  const engine = readFileSync(
    join(process.cwd(), 'src', 'world3d', 'WorldEngine.ts'), 'utf8');
  check('engine: the placement pan block (allowLeftPan) is gone',
    !engine.includes('allowLeftPan'));
  const moveHandler = engine.slice(
    engine.indexOf('handlePointerMove'),
    engine.indexOf('handlePointerUp'));
  check('engine: the drag handler no longer gates panning on placement state',
    !moveHandler.includes('activeBuildTheme') && !moveHandler.includes('allowLeftPan'),
    'drag handler still mentions placement state');
  check('engine: placementCamera helpers are imported and used',
    engine.includes("from './placementCamera'") &&
    engine.includes('edgePanScreenDeltaPerSec') &&
    engine.includes('panWorldDelta'));
  check('engine: touch stays unblocked (canvas touchAction none)',
    engine.includes("touchAction = 'none'"));
  check('engine: pinch zoom path is untouched (two-pointer branch intact)',
    engine.includes('pinchStartDist') && engine.includes('activePointers.size === 2'));
  check('engine: click path is untouched (tap still places via onCubeClick)',
    engine.includes('wasClick') && engine.includes('this.onCubeClick(cellId)'));
  const rearm = engine.slice(
    engine.indexOf('Pinch ended with one finger still down'),
    engine.indexOf("if (e.pointerType === 'touch')"));
  check('engine: pinch-then-lift cannot tap (re-armed drag starts moved)',
    rearm.includes('dragMoved = true'),
    're-armed drag would misread a lift as a placement tap');
}

// ── (f) Pure-module fence: no randomness / clock / network in the pan math ──
{
  const src = readFileSync(
    join(process.cwd(), 'src', 'world3d', 'placementCamera.ts'), 'utf8');
  check('fence: placementCamera uses no Math.random / Date / fetch',
    !src.includes('Math.random(') && !src.includes('Date.now(') &&
    !src.includes('new Date(') && !src.includes('fetch('));
}

// ── (g) Anchor: fresh-kingdom satisfaction exactly 85 (untouched) ──────
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 85', fresh.satisfaction === 85,
    `got ${fresh.satisfaction}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
