// V3.2645 — visible heading turn is capped inside
// turnToward, separating it from movement catch-up.
// Neighbour visitor stepDt can carry up to 120s of
// accumulated wall time (walker movement substepped
// through it by design) and carrier frameDt is uncapped
// wall time; both fed turnToward whole in one presented
// update, so a >=0.36s frame stall completed a 90-degree
// turn and >=0.71s a 180-degree reversal instantly.
// Owner citizens/camp already step in <=0.1s slices.
// Fix: turnToward advances at most 0.1s of turn per call
// (max presented step 25.2deg); dt<=0.1 identical, and
// movement/position catch-up, path, speed, pause law
// and every economy number unchanged.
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
ok('version at least V3.2645', num(GAME_VERSION) >= 2645,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32645-neighbour-catchup-turn-test.ts'"));

const gait = readFileSync('src/world3d/gaitMotion.ts', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const carrier = readFileSync(
  'src/world3d/transportVisuals.ts', 'utf8');
ok('turn dt capped at citizen slice inside turnToward',
  gait.includes('rate * Math.min(dt, 0.1)'));
ok('neighbour movement still catches up full stepDt',
  engine.includes(
    'stepNeighbourWalkers(walkers, stepDt, steps'));
ok('neighbour pause gate preserved',
  engine.includes('if (w.pause <= 0) p.root.rotation.y = turnToward('));
ok('carrier still turns toward displacement',
  carrier.includes('Math.atan2(dx, dz), frameDt'));

// Behaviour: catch-up cannot complete a turn in one update.
const cap = 4.4 * 0.1;
const reversal = turnToward(0, Math.PI, 120);
ok('120s catch-up reversal bounded to one slice',
  Math.abs(angleDelta(0, reversal)) <= cap + 1e-12 &&
  Math.abs(angleDelta(reversal, Math.PI)) > 2,
  `step=${Math.abs(angleDelta(0, reversal))}`);
const corner = turnToward(0, Math.PI / 2, 0.357);
ok('0.357s stall corner bounded to one slice',
  Math.abs(angleDelta(0, corner)) <= cap + 1e-12 &&
  Math.abs(angleDelta(corner, Math.PI / 2)) > 1,
  `step=${Math.abs(angleDelta(0, corner))}`);
// dt<=0.1 behaviour identical to the uncapped formula.
const uncapped = (cur: number, tgt: number, dt: number) => {
  const delta = angleDelta(cur, tgt);
  const rate = 4.4 * Math.min(1, Math.abs(delta) / 0.6 + 0.25);
  return cur + Math.sign(delta) *
    Math.min(Math.abs(delta), rate * dt);
};
ok('normal dt unchanged',
  [1 / 60, 1 / 30, 0.1].every((dt) =>
    turnToward(0.3, 2.1, dt) === uncapped(0.3, 2.1, dt)));
ok('invalid dt turns nothing',
  turnToward(0.3, 2.1, 0) === 0.3 &&
  turnToward(0.3, 2.1, -3) === 0.3 &&
  turnToward(0.3, 2.1, Number.NaN) === 0.3);
let heading = reversal;
let previous = Math.abs(angleDelta(heading, Math.PI));
let monotonic = true;
for (let i = 0; i < 180; i++) {
  heading = turnToward(heading, Math.PI, 1 / 60);
  const remaining = Math.abs(angleDelta(heading, Math.PI));
  if (remaining > previous + 1e-12) monotonic = false;
  previous = remaining;
}
ok('turn then settles monotonically at human rate',
  monotonic && previous < 0.01, `remaining=${previous}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32645: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
