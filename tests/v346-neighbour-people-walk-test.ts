/**
 * V3.46 — visit sim: neighbour people stood still 25s+ while game
 * time/clouds moved. Root cause: every live snapshot / refresh
 * rebuild reseeded walkers deterministically (same from/to/t), so
 * they snapped back to the same spots and read as statues; speed
 * was also t-fraction, slower than the owner's citizens (~2 u/s).
 * This test measures positions over time and across a rebuild.
 */
import { readFileSync } from 'node:fs';
import {
  createNeighbourWalkers, stepNeighbourWalkers,
} from '../src/world3d/neighbourPeopleWalk';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

// Genesis doorsteps (palace, 2 houses, diamond shop, signal tower).
const doorsteps = [
  { x: 45, z: 45 }, { x: 52.5, z: 47.5 }, { x: 57.5, z: 42.5 },
  { x: 45, z: 35 }, { x: 55, z: 35 },
];
const walkers = createNeighbourWalkers('mohamed', 12345, 25, doorsteps);
check('25 walkers for population 25', walkers.length === 25);
check('speeds owner-like 1.4..2.6 u/s',
  walkers.every((w) => w.speed >= 1.4 && w.speed <= 2.6));

const start = walkers.map((w) => ({ x: w.x, z: w.z }));
// 25 seconds at a weak-phone frame pace (dt capped 0.1 in engine,
// ~3fps presented => sim time advances slower than wall time).
for (let i = 0; i < 250; i++) stepNeighbourWalkers(walkers, 0.1, doorsteps);
const moved = walkers.map((w, i) =>
  Math.hypot(w.x - start[i].x, w.z - start[i].z));
check('every walker moved over 25s sim', moved.every((d) => d > 1));
check('mean displacement > 4u', moved.reduce((a, b) => a + b, 0) / moved.length > 4);

// Path length travelled (not just net): step and accumulate.
const w2 = createNeighbourWalkers('mohamed', 12345, 25, doorsteps);
let path = 0;
let prev = w2.map((w) => ({ x: w.x, z: w.z }));
for (let i = 0; i < 100; i++) {
  stepNeighbourWalkers(w2, 0.1, doorsteps);
  w2.forEach((w, j) => { path += Math.hypot(w.x - prev[j].x, w.z - prev[j].z); });
  prev = w2.map((w) => ({ x: w.x, z: w.z }));
}
check('mean path in 10s sim > 8u (alive pace)', path / 25 > 8);

// Rebuild-resume: a live snapshot rebuild must NOT snap people
// back to their seeded start (the statue bug).
const before = walkers.map((w) => ({ x: w.x, z: w.z }));
const rebuilt = createNeighbourWalkers('mohamed', 12345, 25, doorsteps, walkers);
const snap = rebuilt.map((w, i) => Math.hypot(w.x - before[i].x, w.z - before[i].z));
check('rebuild resumes positions (no snap-back)', snap.every((d) => d < 0.001));
for (let i = 0; i < 50; i++) stepNeighbourWalkers(rebuilt, 0.1, doorsteps);
const movedAfter = rebuilt.map((w, i) =>
  Math.hypot(w.x - before[i].x, w.z - before[i].z));
check('still walking after rebuild', movedAfter.filter((d) => d > 1).length >= 20);

// No static crowd: positions spread, targets differ.
const keys = new Set(rebuilt.map((w) => `${Math.round(w.x)},${Math.round(w.z)}`));
check('walkers spread out (no single clump)', keys.size >= 12);
check('walkers stay on his land area',
  rebuilt.every((w) => w.x > 25 && w.x < 75 && w.z > 15 && w.z < 65));

// Population change keeps existing walkers, adds/removes tail.
const grown = createNeighbourWalkers('mohamed', 12345, 28, doorsteps, rebuilt);
check('population grow keeps walkers', grown.length === 28 &&
  Math.hypot(grown[0].x - rebuilt[0].x, grown[0].z - rebuilt[0].z) < 0.001);
const shrunk = createNeighbourWalkers('mohamed', 12345, 10, doorsteps, rebuilt);
check('population shrink keeps walkers', shrunk.length === 10 &&
  Math.hypot(shrunk[0].x - rebuilt[0].x, shrunk[0].z - rebuilt[0].z) < 0.001);

check('engine wires walk module + persistent state',
  readFileSync('src/world3d/WorldEngine.ts', 'utf8').includes('neighbourPeopleWalk') &&
  readFileSync('src/world3d/WorldEngine.ts', 'utf8').includes('neighbourWalkState'));
check('version V3.46',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.46'"));

console.log(`\nv346 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
