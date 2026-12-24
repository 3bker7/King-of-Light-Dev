// V3.2646 — pasture animal heading turns like a living
// creature, not a snap. The wander loop assigned
// mesh.rotation.y = atan2(-dz, dx) directly every moving
// frame: within one straight leg that is constant, but
// after each graze pause (1.2-3.6s) a fresh random target
// in the +-2.6 square could reverse the heading, and the
// first moving frame presented the whole turn at once —
// geometrically up to ~180deg in one frame (arrive facing
// +x at x=2.35, new target x=-2.6), while citizens,
// visitors and camp arrivals all turn via turnToward at
// <=4.4 rad/s (<=4.2deg per 60fps frame). Spawn heading 0
// snapped the same way on the first leg. Fix one line:
// turnToward(current, atan2(-dz, dx), dt); target choice,
// pause law, speed, path and position law untouched.
import { readFileSync } from 'node:fs';
import { angleDelta, turnToward }
  from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2646', num(GAME_VERSION) >= 2646,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32646-animal-heading-turn-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('animal heading turns via turnToward',
  engine.includes(
    'a.mesh.rotation.y = turnToward(\n              a.mesh.rotation.y, Math.atan2(-dz, dx), dt);'));
ok('no direct animal heading snap remains',
  !engine.includes('a.mesh.rotation.y = Math.atan2(-dz, dx);'));
ok('graze pause gate preserved',
  engine.includes('if (a.pauseTimer > 0) {'));
ok('pause/target law preserved',
  engine.includes('a.pauseTimer = 1.2 + visualRandom() * 2.4;') &&
  engine.includes('a.targetX = (visualRandom() - 0.5) * 5.2;') &&
  engine.includes('a.targetZ = (visualRandom() - 0.5) * 5.2;'));
ok('speed/position law preserved',
  engine.includes('const step = Math.min(dist, a.speed * dt);') &&
  engine.includes('a.x += (dx / dist) * step;'));

// Behaviour geometry: worst-case new-target reversal.
const prevHeading = Math.atan2(0, 1); // arrived facing +x
const dx = -2.6 - 2.35, dz = 0.01 - 0;
const newHeading = Math.atan2(-dz, dx);
const snap = Math.abs(angleDelta(prevHeading, newHeading));
ok('old assignment snapped ~180deg in one frame',
  snap > 3.1, `snap=${snap}`);
const first = turnToward(prevHeading, newHeading, 1 / 60);
ok('first moving frame now turns at bounded rate',
  Math.abs(angleDelta(prevHeading, first)) <= 4.4 / 60 + 1e-12 &&
  Math.abs(angleDelta(first, newHeading)) > 3,
  `step=${Math.abs(angleDelta(prevHeading, first))}`);
let heading = first;
let previous = Math.abs(angleDelta(heading, newHeading));
let monotonic = true;
let maxStep = 0;
for (let i = 0; i < 180; i++) {
  const next = turnToward(heading, newHeading, 1 / 60);
  maxStep = Math.max(maxStep,
    Math.abs(angleDelta(heading, next)));
  heading = next;
  const remaining = Math.abs(angleDelta(heading, newHeading));
  if (remaining > previous + 1e-12) monotonic = false;
  previous = remaining;
}
ok('reversal settles monotonically, no frame over rate',
  monotonic && previous < 0.01 && maxStep <= 4.4 / 60 + 1e-12,
  `remaining=${previous} maxStep=${maxStep}`);
ok('small heading change still lands promptly',
  Math.abs(angleDelta(
    turnToward(0, 0.05, 1 / 60), 0.05)) < 0.05);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32646: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
