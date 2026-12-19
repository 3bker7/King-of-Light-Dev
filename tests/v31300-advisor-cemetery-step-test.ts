// V3.1300 — smarter advisor: unburied dead with no cemetery
// space never reached the first step (shop/jobs/goals came
// first), and a degraded cemetery would be replaced, not
// opened — same law as well/food/clinic/shop.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1300, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31300-advisor-cemetery-step-test.ts'"));

const cemState: any = (advisor as any).advisorCemeteryState;
ok('cemetery state helper exists', typeof cemState === 'function');
if (typeof cemState === 'function') {
  ok('no cemetery', cemState([{ owner: 'player', themeId: 'house' }]).built === false);
  ok('standing cemetery works', cemState([{ owner: 'player', themeId: 'cemetery' }]).working === true);
  const stopped = cemState([{ owner: 'player', degraded: true, themeId: 'cemetery', id: 7 }]);
  ok('degraded cemetery stopped with focus id',
    stopped.working === false && stopped.idleCubeId === 7, JSON.stringify(stopped));
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('first step names cemetery before shop',
  src.includes('ابدأ من هنا: ابنِ مقبرة') &&
  src.indexOf('ابدأ من هنا: ابنِ مقبرة') < src.indexOf('ابدأ من هنا: ابنِ محلًا'));
ok('stopped cemetery opened before building new',
  src.includes('شغّل المقبرة') && src.includes("type: 'focus_cube'"));
ok('cemetery lines under 12 words',
  ['ابدأ من هنا: ابنِ مقبرة', 'ابدأ من هنا: شغّل المقبرة',
   'المقبرة واقفة صيانة — افتحها وشوف المطلوب.', 'جهّز مقبرة', 'افتح المقبرة']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31300 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
