// V3.2631 — advisor rest pose on the procedural body
// (owner law 2026-12-23: real 3D advisor, realistic
// movement/animation, never a box model or statue).
// The GLB advisor already rests (WAITING -> rest
// overlay), but before the model loads — or if it
// fails — the procedural advisor only swayed his
// torso at 0.03rad while every limb stayed frozen
// at its built rotation. He now takes the same
// outdoor rest pose as a waiting town dweller and
// the camp resident: breathing arms, weight-shifting
// legs, torso and bob at cadence 1.6. Staff and
// cloak stay attached exactly as decorated.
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

ok('version at least V3.2631', num(GAME_VERSION) >= 2631,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32631-advisor-rest-pose-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
// Procedural advisor poses limbs, not sway only.
ok('advisor takes rest pose',
  agents.includes("const advisorPose = actionPose('rest',"));
ok('advisor rest cadence 1.6',
  agents.includes('adv.workPhase += dt * 1.6;'));
ok('advisor poses all limbs',
  agents.includes('adv.limbs.armL.rotation.x = advisorPose.armL;') &&
  agents.includes('adv.limbs.armR.rotation.x = advisorPose.armR;') &&
  agents.includes('adv.limbs.legL.rotation.x = advisorPose.legL;') &&
  agents.includes('adv.limbs.legR.rotation.x = advisorPose.legR;'));
ok('advisor torso and bob',
  agents.includes('adv.bodyPivot.rotation.x = advisorPose.bodyX;') &&
  agents.includes('adv.bodyPivot.rotation.z = advisorPose.bodyZ;') &&
  agents.includes('adv.bodyPivot.position.y = advisorPose.bob;'));
ok('old sway-only advisor gone',
  !agents.includes(
    'adv.bodyPivot.rotation.z = Math.sin(adv.workPhase) * 0.03;'));
// Rig advisor already rests; both bodies now agree.
ok('rig advisor waits (rest overlay)',
  agents.includes("'WAITING', 'manager', this.advisorAgent.group.visible"));
ok('waiting manager rests on rig',
  clipForCitizen({ speed: 0, state: 'WAITING', role: 'manager' })
    === 'rest');
// Staff and cloak decoration untouched by the pose.
ok('staff stays in right elbow',
  agents.includes('built.limbs.elbowR.add(staff);'));
ok('cloak stays on body pivot',
  agents.includes('built.bodyPivot.add(cloak);'));
ok('staff and cloak keep with model and cast shadow',
  agents.includes('staff.userData.keepWithModel = true;') &&
  agents.includes('cloak.userData.keepWithModel = true;') &&
  agents.includes('staff.castShadow = true;') &&
  agents.includes('cloak.castShadow = true;'));
ok('contact shadow stays on root, bob cannot lift it',
  agents.includes('root.add(shadow)'));
{
  const start = agents.indexOf("const advisorPose = actionPose('rest',");
  const block = agents.slice(start, start + 700);
  ok('advisor never walks: pose block writes no x/z',
    start >= 0 && !block.includes('adv.x =') &&
    !block.includes('adv.z ='));
}
// Rest pose is plainly alive: arms breathe, weight shifts.
{
  let minArm = Infinity, maxArm = -Infinity;
  let minLeg = Infinity, maxLeg = -Infinity;
  for (let p = 0; p < Math.PI * 4; p += 0.01) {
    const pose = actionPose('rest', p);
    minArm = Math.min(minArm, pose.armR);
    maxArm = Math.max(maxArm, pose.armR);
    minLeg = Math.min(minLeg, pose.legL);
    maxLeg = Math.max(maxLeg, pose.legL);
  }
  ok('rest pose arms breathe and legs shift',
    maxArm - minArm > 0.3 && maxLeg - minLeg > 0.1,
    `arm=${(maxArm - minArm).toFixed(3)} ` +
    `leg=${(maxLeg - minLeg).toFixed(3)}`);
}
// Neighbours unchanged: town and camp rest still rest.
ok('town rest pose still wired',
  agents.includes("const restPose = actionPose('rest',"));
ok('camp rest pose still wired',
  agents.includes("const campPose = actionPose('rest',"));

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
