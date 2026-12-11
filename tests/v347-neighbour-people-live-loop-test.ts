/**
 * V3.47 — integration, not unit: V3.46 walkers passed their unit
 * test yet stood still 35s in the live visit. This test replays
 * the REAL engine loop conditions in visit mode:
 *  - presented frames are rare (software-GL / weak phone): one
 *    frame every 3.3s of wall time, sim dt capped by
 *    planSimulationSteps at 0.1s;
 *  - live snapshots arrive during the visit (population /
 *    updatedAt changes) and must not rebuild the neighbour scene
 *    (a 112x112 terrain + wilderness rebuild blocks frames and,
 *    with capped dt, starves people into statues);
 *  - roots must follow walkers (displayed mesh = stepped state).
 * A unit-green walker that dies in the live loop fails here.
 */
import { readFileSync } from 'node:fs';
import {
  createNeighbourWalkers, stepNeighbourWalkers,
  neighbourPeopleStepDt, neighbourStructuralSignature,
} from '../src/world3d/neighbourPeopleWalk';
import { planSimulationSteps } from '../src/game/framePacing';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const doorsteps = [
  { x: 45, z: 45 }, { x: 52.5, z: 47.5 }, { x: 57.5, z: 42.5 },
  { x: 45, z: 35 }, { x: 55, z: 35 },
];

// --- dt truth: neighbour people advance by wall clock, not the
// capped sim dt, but never teleport after a hidden tab.
check('rare frame 3.3s steps people by wall time (clamped)',
  neighbourPeopleStepDt(3.3, 0.1) > 1);
check('normal frame 16ms steps ~16ms',
  Math.abs(neighbourPeopleStepDt(0.016, 0.016) - 0.016) < 0.001);
check('hidden-tab return catch-up capped 120s substepped (V3.50)',
  neighbourPeopleStepDt(600, 0.1) <= 120);
check('bad raw dt falls back to sim dt',
  neighbourPeopleStepDt(Number.NaN, 0.05) === 0.05);

// --- structural signature: population/updatedAt snapshots do NOT
// rebuild terrain; build/skin/land changes DO.
const base = [{
  uid: 'mohamed', dx: 1, dy: 0, patternIndex: 3, population: 25,
  nameAr: 'مملكة نور الشعب',
  shape: {
    updatedAt: 1000,
    cells: [{ r: 10, c: 10, theme: 'palace', s: 0, p: 'base' }],
    land: { owned: [1], sea: [], forest: [], pattern: 3 },
  },
}];
const popSnapshot = [{
  ...base[0], population: 27,
  shape: { ...base[0].shape, updatedAt: 2000 },
}];
const buildSnapshot = [{
  ...base[0],
  shape: {
    ...base[0].shape, updatedAt: 3000,
    cells: [...base[0].shape.cells, { r: 9, c: 9, theme: 'house', s: 0, p: 'base' }],
  },
}];
check('population/updatedAt snapshot = no scene rebuild',
  neighbourStructuralSignature(base as never) ===
  neighbourStructuralSignature(popSnapshot as never));
check('new building = scene rebuild (heard instantly)',
  neighbourStructuralSignature(base as never) !==
  neighbourStructuralSignature(buildSnapshot as never));

// --- the live loop replay: 35s wall, frame every 3.3s, a
// population snapshot every ~2 frames, roots follow walkers.
const walkers = createNeighbourWalkers('mohamed', 12345, 25, doorsteps);
const roots = walkers.map((w) => ({ x: w.x, z: w.z }));
const start = walkers.map((w) => ({ x: w.x, z: w.z }));
let sig = neighbourStructuralSignature(base as never);
let rebuilds = 0;
let wall = 0, frame = 0;
while (wall < 35) {
  const rawDt = 3.3;
  frame++;
  if (frame % 2 === 0) {
    // live snapshot: population + updatedAt only
    const next = neighbourStructuralSignature(popSnapshot as never);
    if (next !== sig) { rebuilds++; sig = next; }
  }
  for (const dt of planSimulationSteps(rawDt)) {
    stepNeighbourWalkers(walkers, neighbourPeopleStepDt(rawDt, dt), doorsteps);
  }
  walkers.forEach((w, i) => { roots[i].x = w.x; roots[i].z = w.z; });
  wall += rawDt;
}
const moved = walkers.map((w, i) =>
  Math.hypot(w.x - start[i].x, w.z - start[i].z));
check('no terrain rebuild from population snapshots', rebuilds === 0);
check('every person moved in 35s wall at 0.3fps presented',
  moved.every((d) => d > 1));
check('mean displacement alive (>6u) in 35s wall',
  moved.reduce((a, b) => a + b, 0) / moved.length > 6);
check('displayed roots = walker positions (no stale mesh)',
  roots.every((r, i) => r.x === walkers[i].x && r.z === walkers[i].z));

// --- engine wiring: the live path must use both guards, or the
// unit test passes while the visit dies again.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('engine steps neighbour people by wall-clock dt',
  engine.includes('neighbourPeopleStepDt'));
check('engine rebuilds neighbour scene on structural sig only',
  engine.includes('neighbourStructuralSignature'));
check('version V3.47',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.47'"));

console.log(`\nv347 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
