/**
 * V3.49 — neighbour movement clock must not be stolen by RAF
 * callbacks skipped by the renderThrottle gate (ChatGPT proposal,
 * inspected by Beero). Live sim V3.48: Mohamed's people static 25s,
 * no diag visible in the visit. Fix: independent
 * lastNeighbourStepAtMs clock stepped in BOTH tick branches, plus a
 * visible movement counter inside the visit banner itself
 * (mv / presented frames / renderSuspended / p0) so the next live
 * sim settles the cause by numbers, not screenshots.
 */
import { readFileSync } from 'node:fs';
import {
  createNeighbourWalkers, stepNeighbourWalkers, neighbourFrameStepDt,
} from '../src/world3d/neighbourPeopleWalk';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const doorsteps = [
  { x: 45, z: 45 }, { x: 52.5, z: 47.5 }, { x: 57.5, z: 42.5 },
  { x: 45, z: 35 }, { x: 55, z: 35 },
];

check('250ms heartbeat accumulates 250ms, not 16ms',
  neighbourFrameStepDt(0, 250) === 0.25);
check('negative elapsed rejected', neighbourFrameStepDt(250, 200) === 0);
check('invalid timestamp rejected',
  neighbourFrameStepDt(Number.NaN, 250) === 0);
check('hidden-tab elapsed catch-up capped 120s (V3.50)',
  neighbourFrameStepDt(0, 600_000) === 120);

// Same walkers, same seed: correct clock vs stolen clock, and the
// owner's people (sim dt, unchanged) as the same-session comparison.
const correct = createNeighbourWalkers('mohamed', 12345, 25, doorsteps);
const broken = createNeighbourWalkers('mohamed', 12345, 25, doorsteps);
let lastActual = 0, correctPath = 0, brokenPath = 0;
for (let frame = 1; frame <= 40; frame++) {
  const nowMs = frame * 250;
  const goodDt = neighbourFrameStepDt(lastActual, nowMs);
  lastActual = nowMs;
  const before = correct.map((w) => ({ x: w.x, z: w.z }));
  stepNeighbourWalkers(correct, goodDt, doorsteps);
  correct.forEach((w, i) => {
    correctPath += Math.hypot(w.x - before[i].x, w.z - before[i].z);
  });
  const bBefore = broken.map((w) => ({ x: w.x, z: w.z }));
  stepNeighbourWalkers(broken, 0.016, doorsteps); // stolen clock
  broken.forEach((w, i) => {
    brokenPath += Math.hypot(w.x - bBefore[i].x, w.z - bBefore[i].z);
  });
}
check('25 neighbour walkers exist', correct.length === 25);
check('correct heartbeat produces real displacement', correctPath > 10);
check('correct >> stolen clock (owner pace, same session)',
  correctPath > brokenPath * 5);

// Structural wiring in the real engine.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const tickStart = engine.indexOf('private tick =');
const tick = engine.slice(tickStart, tickStart + 6000);
const simStart = engine.indexOf('private stepSimulation');
const sim = engine.slice(simStart, simStart + 3000);
check('independent neighbour clock field',
  engine.includes('lastNeighbourStepAtMs'));
check('tick steps neighbour people in both branches (before gate return)',
  tick.indexOf('stepNeighbourPeopleAt(now)') >= 0 &&
  tick.indexOf('stepNeighbourPeopleAt(now)') <
    tick.indexOf('if (!shouldRenderFrame'));
check('no double step left in stepSimulation',
  !sim.includes('updateNeighbourPeople'));
check('owner people unchanged in stepSimulation',
  sim.includes('this.peopleAgents.update(dt)'));
check('presented frames counted for the banner counter',
  engine.includes('presentedFrames'));
check('diagnostics publish frames + renderSuspended',
  engine.includes('presentedFrames: this.presentedFrames') &&
  engine.includes('renderSuspended: this.renderSuspended'));

// Visible counter inside the visit banner itself.
const app = readFileSync('src/App.tsx', 'utf8');
const bannerAt = app.indexOf('bottom-24');
const banner = app.slice(Math.max(0, bannerAt - 200), bannerAt + 2500);
check('visit banner shows mv counter',
  banner.includes('visitDiagText') && app.includes('mv='));
check('visit banner shows frames + suspended + p0',
  app.includes('fr=') && app.includes('susp=') && app.includes('p0='));
check('banner counter reads render diagnostics live',
  app.includes('getRenderDiagnostics'));

const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
check('version stamp V3.49', guard.includes("'V3.49'"));

console.log(`\nv349 ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
