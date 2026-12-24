// V3.2670 — demolishing a mosque mid-prayer steps
// the worshipper out through its door, facing
// outward, instead of popping him visible where
// the hidden/shrunk body stood facing back inside.
// Owner law 2026-12-23: realistic movement /
// animation. Recorded candidate from the V3.2669
// audit: the demolished-mosque safety branch set
// visible=true + scale=1 in place and cleared the
// prayer spot without exitIndoorAtDoorstep — the
// very exit V3.2665/V3.2669 made face outward —
// while the demolished indoor-service branch right
// below it already exits at its doorstep. A PRAYING
// body is invisible inside, an ENTERING_MOSQUE body
// is visible but shrunk mid door-step; both kept
// the inward entry heading, so the first routine
// leg started backwards/sideways. Fix smallest:
// hide (unless merely TO_PRAYER, still walking
// visibly), exitIndoorAtDoorstep while the spot is
// still set, then clear spot/timer and reroute as
// before. Spot clearing, timer, reroute untouched.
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

ok('version at least V3.2670', num(GAME_VERSION) >= 2670,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32670-mosque-demolish-exit-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const branchAt = agents.indexOf(
  '!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)');
const branch = agents.slice(branchAt,
  agents.indexOf('} else if (', branchAt));
ok('demolished-mosque branch found', branchAt > 0);
ok('hidden/shrunk worshipper hidden before doorstep exit',
  branch.includes(
    "if (a.state !== 'TO_PRAYER') a.group.visible = false;") &&
  branch.indexOf('a.group.visible = false;') <
    branch.indexOf('this.exitIndoorAtDoorstep(a);'));
ok('doorstep exit runs while prayer spot still set',
  branch.includes('this.exitIndoorAtDoorstep(a);') &&
  branch.indexOf('this.exitIndoorAtDoorstep(a);') <
    branch.indexOf('a.prayerMosqueSpot = null;'));
ok('visible walker to prayer is not hidden or moved',
  branch.includes("a.state !== 'TO_PRAYER'"));
ok('spot/timer clearing and reroute preserved',
  branch.includes('a.prayerReturnTarget = null;') &&
  branch.includes('a.prayerTimer = 0;') &&
  branch.includes('this.assignNextRoutine(a);'));

// Behaviour: the exit exitIndoorAtDoorstep performs
// (personal point ringed 1.15u around the doorstep,
// doorExitHeading outward from the mosque centre)
// vs the old in-place pop keeping the inward entry
// heading, over four door sides x 360 ring angles.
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
    const want = Math.atan2(ex, ez);
    const got = doorExitHeading(
      { x: ex, z: ez }, { x: 0, z: 0 });
    if (Math.abs(angleDelta(got, want)) < 1e-9) outward++;
    const oldHeading = Math.atan2(-door.x, -door.z);
    const oldErr = Math.abs(angleDelta(oldHeading, want));
    sumOldErr += oldErr;
    if (oldErr > Math.PI / 2) oldGt90++;
  }
}
ok('demolish exit sample large', n === 1440, `n=${n}`);
ok('every demolish exit faces outward', outward === n,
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

console.log(`v32670: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
