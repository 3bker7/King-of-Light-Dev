// V3.2289 — fish pose teleports both arms.
// The cast waveform ended its wind-back near -0.4 then
// restarted the cast branch at -1.3 (0.9 rad snap), the
// reel hand switched on near its peak (0.35 rad), and
// the cycle wrapped 0.2 -> -0.4 (0.6 rad). Applied raw
// to rotation.x at workPhase += dt*5 with no smoothing.
// Fix: one continuous cycle, same cast range and the
// same wind-back / cast / wait / reel beats.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2289', Number(GAME_VERSION.replace('V3.', '')) >= 2289, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32289-fish-pose-continuity-test.ts'"));
const TAU = Math.PI * 2;
// Real advance rate: workPhase += dt*5.0, 60fps.
const maxDelta = (key: 'armR' | 'armL' | 'bodyX' | 'bodyZ') => {
  let m = 0, prev = actionPose('fish', 0)[key];
  for (let p = 5 / 60; p <= TAU * 2; p += 5 / 60) {
    const v = actionPose('fish', p)[key];
    m = Math.max(m, Math.abs(v - prev)); prev = v;
  }
  return m;
};
for (const k of ['armR', 'armL', 'bodyX', 'bodyZ'] as const) {
  ok(`fish ${k} continuous per frame`,
    maxDelta(k) < 0.2, maxDelta(k).toFixed(3));
}
const at = (t: number) => actionPose('fish', t * TAU * 2);
ok('wind-back reaches overhead', at(0.18).armR < -1.2,
  at(0.18).armR.toFixed(2));
ok('cast lands forward', at(0.3).armR > 0.1,
  at(0.3).armR.toFixed(2));
ok('wrap meets start', Math.abs(at(0.999).armR - at(0).armR) < 0.05,
  `${at(0.999).armR.toFixed(2)} vs ${at(0).armR.toFixed(2)}`);
// Wait tremble and reel alternation survive, bounded.
let tremble = 0, reelLo = Infinity, reelHi = -Infinity;
for (let i = 0; i <= 400; i++) {
  const t = i / 400, p = at(t);
  if (t > 0.3 && t < 0.72)
    tremble = Math.max(tremble, Math.abs(p.armR - 0.2));
  if (t > 0.72) {
    reelLo = Math.min(reelLo, p.armL);
    reelHi = Math.max(reelHi, p.armL);
  }
}
ok('wait tremble alive but small', tremble > 0.02 && tremble <= 0.051,
  tremble.toFixed(3));
ok('reel hands alternate', reelHi - reelLo > 0.4,
  (reelHi - reelLo).toFixed(2));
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
  `v32289 ok ${pass}/${pass}`);
if (fail) process.exit(1);
