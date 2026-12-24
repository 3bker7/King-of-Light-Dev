// V3.2630 — camp dwell rest pose (owner law
// 2026-12-23: movement/animation realistic, every
// action its real animation; genesis-camp law: camp
// residents live a routine, never statues).
// Independent source audit: a CAMPING resident dwells
// 7-30s at the campfire, but the procedural branch
// only swayed bodyPivot.rotation.z — limbs stayed
// frozen wherever the arrival stride left them — and
// updateModelRigs mapped CAMPING to ON_BREAK with no
// venue, so the GLB rig idled too, while a town
// dweller resting outdoors (garden/palace/WAITING)
// takes the rest pose on both bodies. Fix: CAMPING
// dwell takes actionPose('rest') at the town rest
// cadence 1.6 (limbs, torso, bob) and the rig step
// reads the dwell as WAITING, the same rest overlay.
import { readFileSync } from 'node:fs';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2630', num(GAME_VERSION) >= 2630,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32630-camp-dwell-rest-pose-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
// Procedural camp dwell poses limbs, not sway only.
ok('camp dwell takes rest pose',
  agents.includes("const campPose = actionPose('rest',"));
ok('camp dwell rest cadence 1.6',
  agents.includes('c.walkPhase += dt * 1.6;'));
ok('camp dwell poses all limbs',
  agents.includes('c.limbs.armL.rotation.x = campPose.armL;') &&
  agents.includes('c.limbs.armR.rotation.x = campPose.armR;') &&
  agents.includes('c.limbs.legL.rotation.x = campPose.legL;') &&
  agents.includes('c.limbs.legR.rotation.x = campPose.legR;'));
ok('camp dwell torso and bob',
  agents.includes('c.bodyPivot.rotation.x = campPose.bodyX;') &&
  agents.includes('c.bodyPivot.rotation.z = campPose.bodyZ;') &&
  agents.includes('c.bodyPivot.position.y = campPose.bob;'));
ok('old sway-only camp dwell gone',
  !agents.includes('c.bodyPivot.rotation.z = Math.sin(c.walkPhase) * 0.035;'));
// Rig reads the camp dwell as the same rest overlay.
ok('rig camp dwell waits (rest overlay)',
  agents.includes("c.mode === 'CAMPING' ? 'WAITING' : 'TO_WORK'"));
ok('waiting dweller rests on rig',
  clipForCitizen({ speed: 0, state: 'WAITING', role: 'man' }) === 'rest');
// V3.2632: venue-less ON_BREAK is the street-stroll
// dwell and now rests; camp still maps via WAITING.
ok('venue-less break rests since V3.2632',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man' }) === 'rest');
ok('moving camp resident still walks',
  clipForCitizen({ speed: 1, state: 'WAITING', role: 'man' }) === 'walk');
// Rest pose is plainly alive: arms breathe, weight shifts.
{
  let armRange = 0, legRange = 0;
  let minArm = Infinity, maxArm = -Infinity;
  let minLeg = Infinity, maxLeg = -Infinity;
  for (let p = 0; p < Math.PI * 4; p += 0.01) {
    const pose = actionPose('rest', p);
    minArm = Math.min(minArm, pose.armR);
    maxArm = Math.max(maxArm, pose.armR);
    minLeg = Math.min(minLeg, pose.legL);
    maxLeg = Math.max(maxLeg, pose.legL);
  }
  armRange = maxArm - minArm;
  legRange = maxLeg - minLeg;
  ok('rest pose arms breathe and legs shift',
    armRange > 0.3 && legRange > 0.1,
    `arm=${armRange.toFixed(3)} leg=${legRange.toFixed(3)}`);
}
// Town rest law unchanged.
ok('garden rest still rests on rig',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'garden' }) === 'rest');

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
