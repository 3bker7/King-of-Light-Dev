// V3.2647 — door entry turns like a person, not a snap.
// stepDoorEntryAnimation assigned rotation.y = atan2(fx, fz)
// directly on the first presented frame, and the camp
// ENTERING_NEW_HOUSE branch did the same. The final street
// leg can approach the doorstep from any side (A* corridor
// geometry does not promise approach along the door normal),
// and entry can also begin from a standing state, so the
// presented heading could jump up to ~180deg in one frame
// while the body steps in and shrinks over 200ms — while
// every other visible turn (walk, visitor, camp, carrier,
// animal) goes through turnToward at <=4.4 rad/s. Fix: both
// door-entry branches turnToward(current, atan2(fx, fz), dt);
// step-in distance, shrink, duration and invisibility law
// untouched.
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
ok('version at least V3.2647', num(GAME_VERSION) >= 2647,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32647-door-entry-heading-turn-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('shared door entry turns via turnToward',
  agents.includes(
    'agent.group.rotation.y = turnToward(\n' +
    '      agent.group.rotation.y, Math.atan2(fx, fz), dt);'));
ok('camp new-house entry turns via turnToward',
  agents.includes(
    'c.group.rotation.y = turnToward(\n' +
    '          c.group.rotation.y, Math.atan2(fx, fz), dt);'));
ok('no direct door-entry heading snap remains',
  !agents.includes('agent.group.rotation.y = Math.atan2(fx, fz);') &&
  !agents.includes('c.group.rotation.y = Math.atan2(fx, fz);'));
ok('entry duration/step/shrink law preserved',
  agents.includes('const ENTER_DOOR_DURATION = 0.2;') &&
  agents.includes('const stepIn = 0.55 * progress;') &&
  agents.includes(
    'Math.max(minScale, 1 - progress * (1 - minScale))') &&
  agents.includes('c.group.scale.setScalar(' +
    'Math.max(0.85, 1 - progress * 0.15));'));
ok('entry completion still hides the body inside',
  agents.includes('agent.group.visible = false;') &&
  agents.includes('finishedCampIds.push(citId);'));

// Behaviour geometry: approach heading opposite the door
// facing (final leg along the street past the doorstep).
const approach = Math.PI; // walking -z past the door
const doorFacing = Math.atan2(0, 1); // door faces +z inward
const snap = Math.abs(angleDelta(approach, doorFacing));
ok('old assignment snapped ~180deg in one frame',
  snap > 3.1, `snap=${snap}`);
const first = turnToward(approach, doorFacing, 1 / 60);
ok('first entry frame now turns at bounded rate',
  Math.abs(angleDelta(approach, first)) <= 4.4 / 60 + 1e-12 &&
  Math.abs(angleDelta(first, doorFacing)) > 3,
  `step=${Math.abs(angleDelta(approach, first))}`);
// Across the whole 200ms entry (12 frames at 60fps) every
// presented step stays bounded and progress is monotonic —
// he turns while stepping in instead of teleport-rotating.
let heading = approach;
let previous = Math.abs(angleDelta(heading, doorFacing));
let monotonic = true;
let maxStep = 0;
for (let i = 0; i < 12; i++) {
  const next = turnToward(heading, doorFacing, 1 / 60);
  maxStep = Math.max(maxStep,
    Math.abs(angleDelta(heading, next)));
  heading = next;
  const remaining = Math.abs(angleDelta(heading, doorFacing));
  if (remaining > previous + 1e-12) monotonic = false;
  previous = remaining;
}
ok('entry turn bounded and monotonic across 200ms',
  monotonic && maxStep <= 4.4 / 60 + 1e-12 &&
  previous < snap - 0.5,
  `remaining=${previous} maxStep=${maxStep}`);
ok('already facing the door stays facing it',
  Math.abs(angleDelta(
    turnToward(doorFacing, doorFacing, 1 / 60),
    doorFacing)) < 1e-12);
ok('small heading change still lands promptly',
  Math.abs(angleDelta(
    turnToward(0, 0.05, 1 / 60), 0.05)) < 0.05);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32647: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
