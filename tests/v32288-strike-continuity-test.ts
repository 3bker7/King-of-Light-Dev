// V3.2288 — dig/hammer strike cycle teleports the arms.
// strike() claimed "slow raise, fast chop" but only drifted
// -1 -> -0.65 overhead, chopped to 1, then snapped back to
// -1 at the cycle wrap: dig armR jumped 1.90 rad (~109deg)
// in one frame every ~1.26s, hammer 1.6 rad every ~0.90s,
// applied raw to rotation.x (peopleAgents workPhase += dt*5,
// no smoothing, phase never reset). Owner law: every action
// has real animation, no models snapping.
// Fix: continuous cycle, same [-1,1] range — smooth slow
// raise over 62%, accelerating chop after; k=1 at both
// ends so the wrap is seamless.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2288', Number(GAME_VERSION.replace('V3.', '')) >= 2288, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32288-strike-continuity-test.ts'"));
// Frame-to-frame continuity at the real advance rate:
// workPhase += dt*5.0, 60fps => phase step 5/60.
const maxDelta = (action: 'dig' | 'hammer',
  key: 'armR' | 'armL' | 'bodyX' | 'bob') => {
  let m = 0, prev = actionPose(action, 0)[key];
  for (let p = 5 / 60; p <= Math.PI * 4; p += 5 / 60) {
    const v = actionPose(action, p)[key];
    m = Math.max(m, Math.abs(v - prev)); prev = v;
  }
  return m;
};
for (const a of ['dig', 'hammer'] as const) {
  for (const k of ['armR', 'armL', 'bodyX', 'bob'] as const) {
    ok(`${a} ${k} continuous per frame`,
      maxDelta(a, k) < 0.2, maxDelta(a, k).toFixed(3));
  }
}
// Range preserved: wide overhead swing, body drives down.
const range = (action: 'dig' | 'hammer',
  key: 'armR' | 'armL' | 'bodyX') => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 400; i++) {
    const v = actionPose(action, i / 400 * Math.PI * 4)[key];
    lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  return hi - lo;
};
ok('dig swing stays wide',
  range('dig', 'armR') > 1.4 && range('dig', 'armL') > 1.0 &&
  range('dig', 'bodyX') > 0.35);
ok('hammer swing stays wide', range('hammer', 'armR') > 1.2);
// Slow raise (62% of cycle), fast chop (38%): the arm
// spends most of the cycle overhead-bound, not snapping.
const digArm = (t: number) =>
  actionPose('dig', t * Math.PI * 2).armR;
ok('arms overhead at chop start', digArm(0.62) < -1.7,
  digArm(0.62).toFixed(2));
ok('arms down at cycle wrap', digArm(0) > -0.1 &&
  digArm(0.999) > -0.1);
// 390x844: tutorial card placement model unchanged,
// zero overlap inside screen (proven classes, not DOM).
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen',
  spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 170 <= 844,
  JSON.stringify(spot));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32288 ok ${pass}/${pass}`);
if (fail) process.exit(1);
