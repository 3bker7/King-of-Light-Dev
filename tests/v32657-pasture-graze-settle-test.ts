// V3.2657 — a pasture animal settles to the ground to graze
// (owner law 2026-12-23: realistic movement/animation).
// Independent source audit GO: walking set mesh y to
// 0.28 + |sin|*0.06 (0.28..0.34) while spawn/rest y is 0.24
// (buildings.ts), and the graze pause branch (1.2..3.6s)
// decremented pauseTimer and `continue`d without touching
// the mesh — so the animal froze hovering 0.04..0.10 above
// its rest height, perfectly still, for the whole pause.
// Fix smallest: during the pause, ease y back to the 0.24
// rest height with visible frame time capped at 0.1s like
// turnToward (V3.2645); walk bob, targets, speed, heading
// and economy untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2657', num(GAME_VERSION) >= 2657,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32657-pasture-graze-settle-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const buildings = readFileSync('src/world3d/buildings.ts', 'utf8');
ok('rest height is spawn y 0.24',
  buildings.includes('mesh.position.set(startX, 0.24, startZ)'));
// V3.2668 superseded the absolute walk-y assignment
// (it popped him up from rest); the bob band itself is
// unchanged inside pastureAnimalWalkY.
ok('walk bob band unchanged above rest',
  buildings.includes('0.28')
  && buildings.includes('Math.abs(Math.sin(elapsedTime * 6 + index)) * 0.06')
  && engine.includes('pastureAnimalWalkY('));
ok('graze pause eases y to rest, frame time capped 0.1s',
  engine.includes(
    'a.mesh.position.y += (0.24 - a.mesh.position.y) * Math.min(1, Math.min(dt, 0.1) * 6);'));
ok('no frozen-hover pause branch remains',
  !/if \(a\.pauseTimer > 0\) \{\s*a\.pauseTimer -= dt;\s*continue;\s*\}/
    .test(engine));

// Numeric: worst arrival height 0.34 settles to rest within
// the shortest graze pause (1.2s = 72 frames at 60fps), and
// one stalled frame cannot snap it down in a single step.
let y = 0.34;
for (let i = 0; i < 72; i++) {
  y += (0.24 - y) * Math.min(1, Math.min(1 / 60, 0.1) * 6);
}
ok('settles to rest within shortest graze pause',
  Math.abs(y - 0.24) < 0.001, `y=${y.toFixed(5)}`);
const stallStep = (0.34 - 0.24) * Math.min(1, Math.min(5, 0.1) * 6);
ok('stalled frame settles at most 60% of the gap',
  stallStep <= 0.0601, `step=${stallStep.toFixed(4)}`);

// 60-tick game simulation stays finite (visual-only slice).
let sim = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok('sim60 finite', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32657: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
