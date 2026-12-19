// V3.1296 — owner: every movement a real animation. A break at
// the mosque fell through to the 0.02rad idle sway with settled
// limbs — a statue at prayer. Pray pose: arms folded on the
// chest standing, then a slow bow and rise, feet planted.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1296, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31296-mosque-pray-animation-test.ts'"));

const range = (fn: (p: number) => number) => {
  let lo = Infinity, hi = -Infinity;
  for (let p = 0; p < Math.PI * 4; p += 0.1) {
    const v = fn(p); lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  return hi - lo;
};
const pray: any = (p: number) => (actionPose as any)('pray', p);
const rest: any = (p: number) => (actionPose as any)('rest', p);
ok('pray torso bows and rises', range(p => pray(p).bodyX) > 0.45);
ok('pray arms fold then lower', range(p => pray(p).armR) > 0.35 &&
  range(p => pray(p).armL) > 0.35);
ok('pray feet planted, no sway', range(p => pray(p).bodyZ) < 0.03 &&
  range(p => pray(p).legL) < 0.03);
ok('pray differs from rest', Math.abs(pray(2).bodyX - rest(2).bodyX) > 0.2 ||
  Math.abs(pray(4).bodyX - rest(4).bodyX) > 0.2);

const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('mosque break uses pray pose',
  people.includes("actionPose('pray'") && people.includes("'mosque'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31296 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
