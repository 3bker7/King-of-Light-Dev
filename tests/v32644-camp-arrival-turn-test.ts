// V3.2644 — camp resident turns to his dwell facing
// like a human instead of snapping on arrival.
// STROLLING arrival assigned rotation.y = atan2(faceTarget)
// in one frame and CAMPING never turned afterward, so a
// resident who reached the fire / palace / street point
// could jump up to 180 degrees instantly. Fix: arrival
// only changes mode/dwell; CAMPING turnToward(faceTarget)
// every frame with the same near-point guard as facePoint.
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
ok('version at least V3.2644', num(GAME_VERSION) >= 2644,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32644-camp-arrival-turn-test.ts'"));

const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const campStart = src.indexOf('const finishedCampIds');
const camp = src.slice(campStart,
  src.indexOf('for (let i = 0; i < finishedCampIds.length', campStart));
const camping = camp.slice(
  camp.indexOf("if (c.mode === 'CAMPING')"),
  camp.indexOf("} else if (c.mode === 'STROLLING')"));
const strolling = camp.slice(
  camp.indexOf("} else if (c.mode === 'STROLLING')"),
  camp.indexOf("} else if (c.mode === 'WALKING_TO_HOUSE')"));

ok('arrival does not snap rotation',
  !/c\.group\.rotation\.y\s*=\s*Math\.atan2/.test(strolling));
ok('arrival still starts the dwell',
  strolling.includes("c.mode = 'CAMPING';") &&
  strolling.includes('c.dwellTimer = 7 + visualRandom() * 10;'));
ok('camping turns toward face target each frame',
  /c\.group\.rotation\.y = turnToward\(\s*c\.group\.rotation\.y,\s*Math\.atan2\(campFaceDx, campFaceDz\), dt\);/
    .test(camping));
ok('near face target cannot spin the body',
  camping.includes('campFaceDx * campFaceDx + campFaceDz * campFaceDz > 0.0001'));
ok('camp rest pose preserved',
  camping.includes("actionPose('rest', c.walkPhase + c.agentId)"));
ok('camp walk still turns toward movement',
  src.includes(
    'c.group.rotation.y = turnToward(c.group.rotation.y, Math.atan2(moveX, moveZ), dt);'));

// Behaviour: even a full reversal is bounded in the first
// frame, monotonic, and completes well inside the 7s dwell.
let heading = Math.PI;
const first = turnToward(heading, 0, 1 / 60);
ok('first frame turn is human-bounded',
  Math.abs(angleDelta(heading, first)) <= 4.4 / 60 + 1e-12 &&
  Math.abs(angleDelta(first, 0)) < Math.PI,
  `step=${Math.abs(angleDelta(heading, first))}`);
heading = first;
let previous = Math.abs(angleDelta(heading, 0));
let monotonic = true;
for (let i = 0; i < 180; i++) {
  heading = turnToward(heading, 0, 1 / 60);
  const remaining = Math.abs(angleDelta(heading, 0));
  if (remaining > previous + 1e-12) monotonic = false;
  previous = remaining;
}
ok('reversal settles monotonically inside dwell',
  monotonic && previous < 0.01, `remaining=${previous}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
