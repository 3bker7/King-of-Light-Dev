// V3.2640 — the conversation branch discarded its
// vertical lift in both phases. Approaching the
// partner, stepConversation swung the limbs and
// moved the group but never wrote bodyPivot
// position.y after the frame reset it to 0 — every
// other walk (main, field rotation, mill, camp)
// renders walkBob, so the approaching speaker slid
// flat. Standing and talking, actionPose('talk')
// designs bob = |cos| * 0.012 and the branch applied
// arms/legs/bodyX/bodyZ only, the same dropped-lift
// class V3.2639 fixed for WORKING. Owner law
// 2026-12-23: real animation, not static figures.
// Fix: approach renders walkBob (rig bodies keep
// the clip's own bob, no double lift) and the talk
// dwell renders talkPose.bob; shadow stays grounded
// because only bodyPivot lifts.
import { readFileSync } from 'node:fs';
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
ok('version at least V3.2640', num(GAME_VERSION) >= 2640,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32640-conversation-bob-test.ts'"));

const src = readFileSync(
  'src/world3d/peopleAgents.ts', 'utf8');
const conv = src.slice(
  src.indexOf('private stepConversation'),
  src.indexOf('public getConversationStats'));
ok('conversation branch found', conv.length > 0);
ok('approach renders walk bob through rig guard',
  conv.includes('this.walkBob(a.bodyPivot,') &&
  conv.includes('a.bodyPivot.position.y = bob;'));
ok('talk dwell renders talkPose.bob',
  conv.includes('a.bodyPivot.position.y = talkPose.bob;'));
ok('neighbour walk bobs unchanged',
  src.includes('a.bodyPivot.position.y = fieldPose.bob;') &&
  src.includes('a.bodyPivot.position.y = pose.bob;') &&
  src.includes('a.bodyPivot.position.y = restPose.bob;') &&
  src.includes('c.bodyPivot.position.y = campPose.bob;'));

const phases = Array.from({ length: 64 },
  (_, i) => i * 0.37);
const bobs = phases.map((p) => actionPose('talk', p).bob);
ok('talk bob varies and reaches designed peak',
  new Set(bobs.map((b) => b.toFixed(4))).size > 3 &&
  Math.max(...bobs) > 0.012 * 0.9 &&
  Math.max(...bobs) <= 0.012 + 1e-9 &&
  Math.min(...bobs) >= 0,
  `max=${Math.max(...bobs)}`);
const arms = phases.map((p) => actionPose('talk', p).armR);
ok('talk arms still gesture (pose unchanged)',
  Math.max(...arms) - Math.min(...arms) > 0.3);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
