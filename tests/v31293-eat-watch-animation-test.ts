// V3.1293 — owner: every movement a real animation. Breaks at a
// restaurant/cafe/theater fell through to the 0.02rad idle sway
// with settled limbs — statues eating and watching. Eat pose
// lifts hand to mouth in turns; watch pose turns/leans/claps.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1293, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31293-eat-watch-animation-test.ts'"));

const range = (fn: (p: number) => number) => {
  let lo = Infinity, hi = -Infinity;
  for (let p = 0; p < Math.PI * 4; p += 0.1) {
    const v = fn(p); lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  return hi - lo;
};
const eat: any = (p: number) => (actionPose as any)('eat', p);
const watch: any = (p: number) => (actionPose as any)('watch', p);
ok('eat arm reaches mouth height', range(p => eat(p).armR) > 0.7 &&
  Math.min(...Array.from({length:60},(_,i)=>eat(i*0.2).armR)) < -1.2);
ok('eat other arm works too', range(p => eat(p).armL) > 0.4);
ok('eat torso leans to table', range(p => eat(p).bodyX) > 0.12);
ok('watch arms clap/raise', range(p => watch(p).armR) > 0.6 &&
  range(p => watch(p).armL) > 0.6);
ok('watch torso turns and bobs', range(p => watch(p).bodyZ) > 0.1 &&
  range(p => watch(p).bob) > 0.02);
ok('eat and watch differ', Math.abs(eat(1).armR - watch(1).armR) > 0.2 ||
  Math.abs(eat(2).bodyZ - watch(2).bodyZ) > 0.05);

const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('restaurant/cafe break uses eat pose',
  people.includes("actionPose('eat'") &&
  people.includes("'restaurant'") && people.includes("'cafe'"));
ok('theater break uses watch pose', people.includes("actionPose('watch'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31293 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
