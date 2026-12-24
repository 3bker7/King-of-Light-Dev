// V3.2665 — a citizen steps out of a door facing
// outward, not back into the building. Owner law
// 2026-12-23: realistic movement / animation.
// exitIndoorAtDoorstep teleported the invisible body
// to his personal exit point and made him visible
// without touching rotation.y, so he emerged with
// whatever heading he carried inside: the door-entry
// turn (V3.2647) leaves him facing the door inward,
// and a tucked-indoors body keeps its stale street
// heading. His first routed leg then starts
// backwards/sideways while the bounded turn catches
// up — every home/work/mosque/venue exit, all day.
// Fix smallest: while still invisible, set heading
// outward from the building centre (faceTarget)
// through his exit point — the direction a person
// stepping out faces. Exit point, visibility,
// routing and dwell law untouched. Same family as
// spawn headings V3.2643/V3.2661/V3.2664.
import { readFileSync } from 'node:fs';
import { doorExitHeading }
  from '../src/world3d/peopleAgents';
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

ok('version at least V3.2665', num(GAME_VERSION) >= 2665,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32665-door-exit-heading-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const exitAt = agents.indexOf('private exitIndoorAtDoorstep');
const exit = agents.slice(exitAt,
  agents.indexOf('private beginEnteringBuilding', exitAt));
ok('exit branch found', exitAt > 0);
ok('exit sets outward heading before becoming visible',
  exit.includes(
    'agent.group.rotation.y = doorExitHeading(') &&
  exit.indexOf('agent.group.rotation.y = doorExitHeading(') <
    exit.indexOf('agent.group.visible = true;'));
ok('exit point / visibility law preserved',
  exit.includes('agent.x = exitPoint.x;') &&
  exit.includes('agent.group.visible = true;') &&
  exit.includes('agent.insideBuilding = false;'));

// Behaviour: building centre at origin, doorsteps on
// the four candidate sides (anchors.ts), personal
// exit points ringed 1.15u around each doorstep.
// Old heading = facing the door inward (what the
// entry turn leaves); new = doorExitHeading.
let n = 0, outward = 0, oldGt90 = 0, sumOldErr = 0;
const doors = [
  { x: 0.4, z: 4.4 }, { x: 4.4, z: -0.4 },
  { x: -4.4, z: 0.4 }, { x: -0.4, z: -4.4 },
];
for (const door of doors) {
  for (let k = 0; k < 360; k++) {
    const a = (k / 360) * Math.PI * 2;
    const ex = door.x + Math.cos(a) * 1.15;
    const ez = door.z + Math.sin(a) * 1.15;
    n++;
    const want = Math.atan2(ex, ez); // outward from centre
    const got = doorExitHeading(
      { x: ex, z: ez }, { x: 0, z: 0 });
    if (Math.abs(angleDelta(got, want)) < 1e-9) outward++;
    const oldHeading = Math.atan2(-door.x, -door.z);
    const oldErr = Math.abs(angleDelta(oldHeading, want));
    sumOldErr += oldErr;
    if (oldErr > Math.PI / 2) oldGt90++;
  }
}
ok('exit sample large', n === 1440, `n=${n}`);
ok('every exit faces outward', outward === n,
  `${outward}/${n}`);
ok('old inward heading quantified (mean err > 150deg)',
  sumOldErr / n > 150 * Math.PI / 180,
  `mean=${(sumOldErr / n * 180 / Math.PI).toFixed(1)}deg`);
ok('old inward heading always backwards-ish (>90deg)',
  oldGt90 === n, `${oldGt90}/${n}`);

// Cardinal table in the citizen convention
// (rotation 0 faces +z / south).
const near = (a: number, b: number) =>
  Math.abs(angleDelta(a, b)) < 1e-9;
ok('south door exits facing south',
  near(doorExitHeading({ x: 45, z: 49.5 }, { x: 45, z: 45 }), 0));
ok('north door exits facing north',
  near(doorExitHeading({ x: 0, z: -4 }, { x: 0, z: 0 }), Math.PI));
ok('east door exits facing east',
  near(doorExitHeading({ x: 4, z: 0 }, { x: 0, z: 0 }),
    Math.PI / 2));
ok('west door exits facing west',
  near(doorExitHeading({ x: -4, z: 0 }, { x: 0, z: 0 }),
    -Math.PI / 2));
ok('degenerate own-point exit stays finite south',
  doorExitHeading({ x: 1, z: 1 }, { x: 1, z: 1 }) === 0);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32665: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
