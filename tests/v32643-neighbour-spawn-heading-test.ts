// V3.2643 — neighbour spawn heading matches his leg.
// Audit HOLD on V3.2642: makeWalker left heading=0
// (north) whatever leg pickTarget chose, and the body
// is built at rotation.y=heading. The old instant snap
// hid it in one frame; bounded turning now walks a
// southbound spawn backward/sideways up to ~0.78s and
// ~1.6u at first visit / population growth. Fix: set
// heading from the chosen leg right after pickTarget
// (routed first waypoint included; no-route target is
// his own point, atan2(0,0)=0, safe).
import { readFileSync } from 'node:fs';
import { createNeighbourWalkers }
  from '../src/world3d/neighbourPeopleWalk';
import { angleDelta } from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2643', num(GAME_VERSION) >= 2643,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32643-neighbour-spawn-heading-test.ts'"));

const src = readFileSync(
  'src/world3d/neighbourPeopleWalk.ts', 'utf8');
ok('spawn heading set from chosen leg after pickTarget',
  /pickTarget\(w, doorsteps, planner\);\s*\/\/ V3\.2643[\s\S]{0,400}?w\.heading = Math\.atan2\(w\.toX - w\.x, w\.toZ - w\.z\);/
    .test(src));

// Behaviour: every spawned walker with a real leg faces
// along it (mid-leg offset preserves direction).
const steps = [
  { x: 20, z: 20 }, { x: 70, z: 25 },
  { x: 25, z: 70 }, { x: 70, z: 70 },
];
let checked = 0, aligned = 0, southbound = 0;
for (let seed = 1; seed <= 12; seed++) {
  const walkers = createNeighbourWalkers(
    'audit', seed * 7919, 25, steps);
  for (const w of walkers) {
    const dx = w.toX - w.x, dz = w.toZ - w.z;
    if (Math.hypot(dx, dz) < 0.35) continue;
    checked++;
    if (Math.abs(angleDelta(w.heading,
      Math.atan2(dx, dz))) < 1e-9) aligned++;
    if (dz > 1) southbound++;
  }
}
ok('spawned walkers face their leg',
  checked > 100 && aligned === checked,
  `aligned=${aligned}/${checked}`);
ok('southbound spawns exist in sample', southbound > 0,
  `southbound=${southbound}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
