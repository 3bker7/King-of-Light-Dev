// V3.2642 — neighbour visitor turns like a person,
// never snaps. updateNeighbourPeople assigned
// root.rotation.y = walker.heading directly every
// moving frame, and stepNeighbourWalkers sets heading
// instantly to the new leg direction — at a corner or
// after a pause the visitor teleported up to 180deg
// in one frame, while owner citizens, camp dwellers
// and carriers all turn via turnToward (bounded human
// rate, V3.1246/V3.2535/V3.2633). Owner law
// 2026-12-23: movement/animation realistic. Fix:
// turnToward(current, heading, stepDt) in the same
// pause gate; path/speed/pause law untouched.
import { readFileSync } from 'node:fs';
import { turnToward, angleDelta }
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
ok('version at least V3.2642', num(GAME_VERSION) >= 2642,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32642-neighbour-heading-turn-test.ts'"));

const src = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('turnToward imported from gaitMotion',
  /import \{ turnToward \} from '\.\/gaitMotion';/.test(src));
ok('neighbour heading turns bounded, pause-gated',
  /if \(w\.pause <= 0\) p\.root\.rotation\.y = turnToward\(\s*p\.root\.rotation\.y, w\.heading, stepDt\);/
    .test(src));
ok('no direct heading snap remains',
  !src.includes('p.root.rotation.y = w.heading'));
// Initial placement may still set heading once (spawn,
// not a turn): makeNeighbourPerson keeps it.
ok('spawn heading placement kept',
  src.includes('built.root.rotation.y = walker.heading'));

// Numeric: one 16ms frame toward a reversed heading
// moves at most the human rate, never 180deg; the
// turn still completes and rounds corners.
const dt = 1 / 60;
const oneFrame = turnToward(0, Math.PI, dt);
ok('reverse turn bounded in one frame',
  Math.abs(angleDelta(0, oneFrame)) < 0.1 &&
  Math.abs(angleDelta(0, oneFrame)) > 0,
  `step=${oneFrame.toFixed(4)}`);
let yaw = 0;
for (let i = 0; i < 120; i++) yaw = turnToward(yaw, Math.PI, dt);
ok('reverse turn completes within 2s',
  Math.abs(angleDelta(yaw, Math.PI)) < 0.02,
  `yaw=${yaw.toFixed(4)}`);
let corner = 0;
for (let i = 0; i < 60; i++)
  corner = turnToward(corner, Math.PI / 2, dt);
ok('corner turn completes within 1s',
  Math.abs(angleDelta(corner, Math.PI / 2)) < 0.02,
  `yaw=${corner.toFixed(4)}`);
ok('already facing stays put',
  turnToward(1.2, 1.2, dt) === 1.2);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
