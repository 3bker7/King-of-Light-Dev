// V3.2639 — working bodies never rendered their
// designed vertical lift. actionPose computes a
// non-zero bob for dig/hoe/hammer/knead/tend, and
// every non-working pose branch applies it to
// bodyPivot.position.y (eat/watch, play, pray,
// rest, advisor, camp), but the two WORKING
// branches (field rotation and doorstep station)
// applied arms/legs/bodyX/bodyZ only after the
// frame reset bodyPivot.position.y = 0 — so a
// miner/farmer/craftsman worked glued to the
// ground with the lift discarded. Owner law
// 2026-12-23: real animation, not static figures.
// Fix: apply fieldPose.bob / pose.bob in the two
// WORKING branches; shadow stays grounded because
// only bodyPivot lifts. fish/saw/serve bob is 0,
// so those stations are unchanged.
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
ok('version at least V3.2639', num(GAME_VERSION) >= 2639,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32639-work-pose-bob-test.ts'"));

const src = readFileSync(
  'src/world3d/peopleAgents.ts', 'utf8');
ok('field WORKING branch renders fieldPose.bob',
  src.includes('a.bodyPivot.position.y = fieldPose.bob;'));
ok('station WORKING branch renders pose.bob',
  src.includes('a.bodyPivot.position.y = pose.bob;'));
ok('non-working bob branches unchanged',
  src.includes('a.bodyPivot.position.y = venuePose.bob;') &&
  src.includes('a.bodyPivot.position.y = playPose.bob;') &&
  src.includes('a.bodyPivot.position.y = restPose.bob;') &&
  src.includes('adv.bodyPivot.position.y = advisorPose.bob;') &&
  src.includes('c.bodyPivot.position.y = campPose.bob;'));

const phases = Array.from({ length: 64 },
  (_, i) => i * 0.37);
for (const [action, peak] of [
  ['dig', 0.03], ['hoe', 0.02], ['hammer', 0.02],
  ['knead', 0.015], ['tend', 0.01],
] as const) {
  const bobs = phases.map((p) =>
    actionPose(action, p).bob);
  ok(`${action} bob varies and reaches designed peak`,
    new Set(bobs.map((b) => b.toFixed(4))).size > 3 &&
    Math.max(...bobs) > peak * 0.9 &&
    Math.max(...bobs) <= peak + 1e-9 &&
    Math.min(...bobs) >= 0,
    `max=${Math.max(...bobs)}`);
}
for (const action of ['fish', 'saw', 'serve'] as const) {
  ok(`${action} bob stays zero (station unchanged)`,
    phases.every((p) => actionPose(action, p).bob === 0));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
