/**
 * V3.50 — live sim V3.49: visit banner showed only a clipped
 * `mv=` (fr/susp/p0 absent from the whole page text), and mv
 * crawled/reset in readings. Causes measured in code:
 *  1. Counter sat at the END of a `truncate` one-line banner —
 *     the tail (fr/susp/p0, even mv digits) was cut off.
 *  2. Neighbour movement only stepped inside RAF tick with dt
 *     clamped to 2s: at a presented frame every 10-60s (software
 *     GL / occluded sim tab) speed collapsed to 0.07-0.24 u/s
 *     instead of owner pace ~1.6 u/s (measured, 6 walkers/60s).
 *  3. Diagnostics published only after a rendered frame, so the
 *     banner read stale numbers when frames were rare.
 * Fix: counter on its own unclipped line; neighbour heartbeat on
 * a 250ms interval independent of RAF; wall-clock catch-up in
 * substeps (no 2s loss); mv monotonic within the page session;
 * light neighbour diag published from the heartbeat itself.
 */
import { readFileSync } from 'node:fs';
import {
  createNeighbourWalkers, stepNeighbourWalkers, neighbourFrameStepDt,
} from '../src/world3d/neighbourPeopleWalk';
import {
  publishRenderDiagnostics, getRenderDiagnostics,
} from '../src/world3d/renderDiagnostics';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const doors = [
  { x: 45, z: 45 }, { x: 52.5, z: 47.5 }, { x: 57.5, z: 42.5 },
  { x: 45, z: 35 }, { x: 55, z: 35 },
];

// Speed truth: one rare tick must still cover the wall time.
function pathOver60s(tickEverySec: number): number {
  const w = createNeighbourWalkers('mohamed', 7, 6, doors);
  let path = 0, lastMs = 0;
  for (let t = tickEverySec; t <= 60; t += tickEverySec) {
    const dt = neighbourFrameStepDt(lastMs, t * 1000);
    lastMs = t * 1000;
    path += stepNeighbourWalkers(w, dt, doors); // true path (mv)
  }
  return path / 6 / 60; // per-person u/s
}
const fast = pathOver60s(0.33);
const rare10 = pathOver60s(10);
const rare60 = pathOver60s(60);
console.log(`speed tick0.33=${fast.toFixed(2)} tick10=${rare10.toFixed(2)} tick60=${rare60.toFixed(2)} u/s`);
check('owner pace at normal frames (~1.6u/s)', fast > 1.2);
check('rare 10s frames keep owner pace (no 2s clamp loss)', rare10 > 1.0);
check('single 60s catch-up keeps owner pace', rare60 > 1.0);
check('catch-up dt not clamped to 2s', neighbourFrameStepDt(0, 60_000) >= 30);

// mv never decreases within the page session (engine remount /
// stale publish must not reset the banner counter).
publishRenderDiagnostics({
  buildings: 0, bodyMeshes: 0, onBeforeRenderLastFrame: 0,
  onBeforeRenderPerSecond: 0, firstBody: null,
  environmentPresent: false, environmentIntensity: 0,
  shadowEnabled: false, shadowAutoUpdate: false,
  neighbourMoved: 42, publishedAtMs: 1,
});
publishRenderDiagnostics({
  buildings: 0, bodyMeshes: 0, onBeforeRenderLastFrame: 0,
  onBeforeRenderPerSecond: 0, firstBody: null,
  environmentPresent: false, environmentIntensity: 0,
  shadowEnabled: false, shadowAutoUpdate: false,
  neighbourMoved: 1, publishedAtMs: 2,
});
check('mv monotonic (no reset 42->1)',
  (getRenderDiagnostics()?.neighbourMoved ?? 0) >= 42);

// Structural wiring.
const app = readFileSync('src/App.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const bannerAt = app.indexOf('زيارة: {visitingKingdom.nameAr}');
const banner = app.slice(Math.max(0, bannerAt - 600), bannerAt + 900);
check('counter on own line (flex-col banner)', banner.includes('flex-col'));
check('counter not inside truncate span',
  !/truncate">[^<]*\{visitDiagText\}/.test(banner));
check('counter full text mv fr susp p0 in DOM',
  app.includes('mv=') && app.includes('fr=') &&
  app.includes('susp=') && app.includes('p0='));
check('counter nowrap unclipped', banner.includes('whitespace-nowrap'));
check('neighbour heartbeat interval independent of RAF',
  engine.includes('neighbourHeartbeat') && engine.includes('setInterval'));
check('heartbeat cleared on dispose',
  engine.includes('clearInterval(this.neighbourHeartbeat'));
check('light diag published from heartbeat step',
  engine.includes('publishNeighbourDiag'));
check('version stamp V3.50',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("'V3.50'"));

console.log(`\nv350 ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
