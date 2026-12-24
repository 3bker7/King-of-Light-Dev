// V3.2667 — a citizen first seen at his doorstep
// faces outward, not arbitrary south. Owner law
// 2026-12-23: realistic movement / animation.
// Every other body sets a spawn heading (neighbour
// V3.2643, carrier V3.2661, pasture V3.2664, camp
// fire-facing, advisor doorstep-facing, door exit
// V3.2665) — but a fresh citizen agent was placed
// visible on his home doorstep (palace doorstep for
// a citizen-less guard) with group.rotation.y left
// at the mesh default 0 (south), state AT_HOME,
// which never facePoints; his first routed leg then
// started backwards/sideways while the bounded turn
// caught up, on every first sight / reload /
// population growth. The stranded-in-wall/water
// reset likewise teleported him visible to his home
// doorstep keeping his stale street heading.
// Fix smallest: doorExitHeading outward from the
// building centre through the doorstep, set before
// the body is added / made visible. Spawn point,
// state, routing and dwell law untouched.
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

ok('version at least V3.2667', num(GAME_VERSION) >= 2667,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32667-citizen-spawn-heading-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Fresh spawn branch.
const spawnAt = agents.indexOf(
  'Spawn cleanly on valid doorstep');
const spawn = agents.slice(spawnAt,
  agents.indexOf('const agent: LivingAgent', spawnAt));
ok('spawn branch found', spawnAt > 0 && spawn.length > 0);
ok('spawn sets outward heading before joining the world',
  spawn.includes('built.root.rotation.y = doorExitHeading(') &&
  spawn.indexOf('built.root.rotation.y = doorExitHeading(') <
    spawn.indexOf('this.group.add(built.root);'));
ok('spawn heading uses his own doorstep + centre',
  spawn.includes('startAnchor') &&
  spawn.includes('this.palaceSpot.faceTarget') &&
  spawn.includes('home.faceTarget'));
ok('spawn point / state law preserved',
  spawn.includes(
    'built.root.position.set(startAnchor.x, startY, startAnchor.z);'));

// Stranded reset branch.
const strandedAt = agents.indexOf(
  'if (strandedOnWater || strandedInWall) {');
const stranded = agents.slice(strandedAt,
  agents.indexOf('if (existing.role !== spec.role)', strandedAt));
ok('stranded branch found', strandedAt > 0 && stranded.length > 0);
ok('stranded reset faces outward before becoming visible',
  stranded.includes(
    'existing.group.rotation.y = doorExitHeading(') &&
  stranded.includes('home.doorstep, home.faceTarget') &&
  stranded.indexOf('existing.group.rotation.y = doorExitHeading(') <
    stranded.indexOf('existing.group.visible = true;'));
ok('stranded reset law preserved',
  stranded.includes('existing.state = \'AT_HOME\';') &&
  stranded.includes('existing.waypoints = [];'));

// Behaviour: building centre at origin, doorsteps on
// the four candidate sides (anchors.ts offsets).
// Old spawn heading = mesh default 0 (south) for
// every door; new = doorExitHeading outward.
let n = 0, outward = 0, oldGt45 = 0, oldGt90 = 0, sumOldErr = 0;
const doors = [
  { x: 0.4, z: 4.4 }, { x: 4.4, z: -0.4 },
  { x: -4.4, z: 0.4 }, { x: -0.4, z: -4.4 },
];
for (const door of doors) {
  for (let k = 0; k < 360; k++) {
    // Personal jitter ring around the doorstep, as a
    // household member's own standing point varies.
    const a = (k / 360) * Math.PI * 2;
    const px = door.x + Math.cos(a) * 0.6;
    const pz = door.z + Math.sin(a) * 0.6;
    n++;
    const want = Math.atan2(px, pz); // outward from centre
    const got = doorExitHeading(
      { x: px, z: pz }, { x: 0, z: 0 });
    if (Math.abs(angleDelta(got, want)) < 1e-9) outward++;
    const oldErr = Math.abs(angleDelta(0, want));
    sumOldErr += oldErr;
    if (oldErr > Math.PI / 4) oldGt45++;
    if (oldErr > Math.PI / 2) oldGt90++;
  }
}
ok('spawn sample large', n === 1440, `n=${n}`);
ok('every spawn faces outward', outward === n,
  `${outward}/${n}`);
ok('old south spawn quantified (mean err > 80deg)',
  sumOldErr / n > 80 * Math.PI / 180,
  `mean=${(sumOldErr / n * 180 / Math.PI).toFixed(1)}deg`);
ok('old south spawn mostly sideways/backwards (>45deg)',
  oldGt45 / n > 0.7, `${oldGt45}/${n}`);
ok('old south spawn often backwards (>90deg)',
  oldGt90 / n > 0.2, `${oldGt90}/${n}`);

// Cardinal table in the citizen convention
// (rotation 0 faces +z / south).
const near = (a: number, b: number) =>
  Math.abs(angleDelta(a, b)) < 1e-9;
ok('south doorstep spawns facing south',
  near(doorExitHeading({ x: 0, z: 4.4 }, { x: 0, z: 0 }), 0));
ok('north doorstep spawns facing north',
  near(doorExitHeading({ x: 0, z: -4.4 }, { x: 0, z: 0 }),
    Math.PI));
ok('east doorstep spawns facing east',
  near(doorExitHeading({ x: 4.4, z: 0 }, { x: 0, z: 0 }),
    Math.PI / 2));
ok('west doorstep spawns facing west',
  near(doorExitHeading({ x: -4.4, z: 0 }, { x: 0, z: 0 }),
    -Math.PI / 2));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32667: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
