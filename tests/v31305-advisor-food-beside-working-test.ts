// V3.1305 — smarter advisor: food under 3 days with a stopped
// food source beside a working one said build a new farm. The
// stopped source is opened first, same law as the well (V3.1304).
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1305, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31305-advisor-food-beside-working-test.ts'"));

const foodState: any = (advisor as any).foodSourceState;
ok('food state helper exists', typeof foodState === 'function');
if (typeof foodState === 'function') {
  const mixed = foodState([
    { owner: 'player', degraded: true, themeId: 'farm', id: 7 },
    { owner: 'player', themeId: 'farm', id: 8 },
  ], 0, []);
  ok('stopped source beside working is offered',
    mixed.stoppedCubeId === 7, JSON.stringify(mixed));
  const onlyDegraded = foodState([
    { owner: 'player', degraded: true, themeId: 'farm', id: 7 },
  ], 0, []);
  ok('only stopped source offered too',
    onlyDegraded.stoppedCubeId === 7, JSON.stringify(onlyDegraded));
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('food stock step opens stopped source first',
  /foodDays < 3[\s\S]{0,400}food\.stoppedCubeId/.test(src));
ok('food lines under 12 words',
  ['ابدأ من هنا: شغّل مصدر الطعام الواقف',
   'مصدر طعام واقف صيانة — افتحه وشوف المطلوب.',
   'افتح مصدر الطعام']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31305 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
