// V3.2479 — talk pose was dead code: the update
// chain calls stepConversation (returns true for
// any partner) long before the else-branch that
// applied actionPose('talk'), so speakers froze
// mid-stride for the whole 7s talk. Fix: apply
// the existing talk pose inside stepConversation
// once at speaking distance, delete the dead
// branch. Approach walk + facing unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { actionPose } from '../src/world3d/actionPose';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2479', Number(GAME_VERSION.replace('V3.', '')) >= 2479, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32479-talk-pose-live-test.ts'));

// Extract stepConversation body.
const start = src.indexOf('private stepConversation');
const end = src.indexOf('getConversationStats', start);
const body = src.slice(start, end);
ok('stepConversation found', start > 0 && end > start);
ok('talk pose applied inside stepConversation',
  body.includes("actionPose('talk', a.workPhase + a.id)"));
ok('talk phase advances', body.includes('a.workPhase += dt * 3.6'));
ok('talk limbs applied',
  body.includes('a.limbs.armL.rotation.x = talkPose.armL') &&
  body.includes('a.limbs.armR.rotation.x = talkPose.armR') &&
  body.includes('a.limbs.legL.rotation.x = talkPose.legL') &&
  body.includes('a.limbs.legR.rotation.x = talkPose.legR'));
ok('talk torso applied',
  body.includes('a.bodyPivot.rotation.x = talkPose.bodyX + a.stoop') &&
  body.includes('a.bodyPivot.rotation.z = talkPose.bodyZ'));
// Pose only at speaking distance: it sits in the
// else of the approach branch, after approach.
const approachIdx = body.indexOf('CONVERSATION_SPEAKING_DISTANCE + 0.08');
const talkIdx = body.indexOf("actionPose('talk'");
ok('pose after approach branch (speaking distance)',
  approachIdx > 0 && talkIdx > approachIdx);
ok('approach walk swing kept',
  body.includes('this.swingLimbs(a.limbs, a.role, a.walkPhase, 0.55, 0.38'));
ok('still returns true (never walks away)',
  body.includes('return true;'));
// Dead branch deleted: exactly one talk pose site.
ok('exactly one talk pose site (dead branch gone)',
  (src.match(/actionPose\('talk'/g) ?? []).length === 1,
  String((src.match(/actionPose\('talk'/g) ?? []).length));

// Pose actually moves: arm range over one cycle.
let minR = Infinity, maxR = -Infinity;
for (let p = 0; p < Math.PI * 4; p += 0.05) {
  const pose = actionPose('talk', p);
  minR = Math.min(minR, pose.armR);
  maxR = Math.max(maxR, pose.armR);
}
ok('talk arm gesture range > 0.4 rad', maxR - minR > 0.4,
  (maxR - minR).toFixed(3));
// Pixel model both orientations: arm length ~0.54
// local *1.6 = 0.86 world vs height 2.13, char
// ~20px at 1536 (Instinct) => hand travel px.
const handPx = (w: number) =>
  20 * (w / 1536) * (0.86 / 2.13) * (maxR - minR);
ok('390 hand travel visible > 0.3px', handPx(390) > 0.3,
  handPx(390).toFixed(2));
ok('844 hand travel visible > 0.6px', handPx(844) > 0.6,
  handPx(844).toFixed(2));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
