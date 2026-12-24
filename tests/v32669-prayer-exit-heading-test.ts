// V3.2669 — a citizen leaving the mosque after
// prayer faces outward, not back into the mosque.
// Owner law 2026-12-23: realistic movement /
// animation. V3.2665 fixed exitIndoorAtDoorstep,
// but normal prayer completion bypasses it: the
// PRAYING branch moves the invisible body to his
// personal exit point and makes him visible without
// touching rotation.y. That rotation is the heading
// the door-entry turn (V3.2647) leaves — facing the
// mosque inward — so his first return leg starts
// backwards/sideways while the bounded turn catches
// up, after every prayer. Fix smallest: while still
// invisible, set doorExitHeading outward from the
// mosque centre (faceTarget) through his exit point,
// exactly as exitIndoorAtDoorstep does. Exit point,
// visibility, completion callback and return routing
// untouched.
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

ok('version at least V3.2669', num(GAME_VERSION) >= 2669,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32669-prayer-exit-heading-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const prayerAt = agents.indexOf(
  "} else if (a.state === 'PRAYING') {");
const prayer = agents.slice(prayerAt,
  agents.indexOf('} else if (a.stateTimer > 0)', prayerAt));
ok('prayer branch found', prayerAt > 0);
ok('prayer exit sets outward heading before becoming visible',
  prayer.includes(
    'a.group.rotation.y = doorExitHeading(') &&
  prayer.includes('exitPt, mosqueAnchor.faceTarget') &&
  prayer.indexOf('a.group.rotation.y = doorExitHeading(') <
    prayer.indexOf('a.group.visible = true;'));
ok('prayer exit point / completion / routing preserved',
  prayer.includes('const exitPt = this.personalPointAround(') &&
  prayer.includes('a.group.visible = true;') &&
  prayer.includes('this.onPrayerCompleted?.(') &&
  prayer.includes('this.routeReturnFromPrayer(a);'));

// Behaviour: mosque centre at origin, doorsteps on
// the four candidate sides, personal exit points
// ringed 1.15u around each doorstep (the prayer
// branch's own radius). Old heading = facing the
// mosque inward (what the entry turn leaves); new
// = doorExitHeading through the exit point.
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
ok('prayer exit sample large', n === 1440, `n=${n}`);
ok('every prayer exit faces outward', outward === n,
  `${outward}/${n}`);
ok('old inward heading quantified (mean err > 150deg)',
  sumOldErr / n > 150 * Math.PI / 180,
  `mean=${(sumOldErr / n * 180 / Math.PI).toFixed(1)}deg`);
ok('old inward heading always backwards-ish (>90deg)',
  oldGt90 === n, `${oldGt90}/${n}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32669: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
