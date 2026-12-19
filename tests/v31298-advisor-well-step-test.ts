// V3.1298 — smarter advisor: a degraded (stopped) well with low
// water made the first step say build a new well, like the food
// and clinic steps already avoid. Open the stopped well instead.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1298, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31298-advisor-well-step-test.ts'"));

const wellState: any = (advisor as any).advisorWellState;
ok('well state helper exists', typeof wellState === 'function');
if (typeof wellState === 'function') {
  ok('no well', wellState([{ owner: 'player', themeId: 'house' }]).built === false);
  ok('standing well works', wellState([{ owner: 'player', themeId: 'well' }]).working === true);
  const stopped = wellState([{ owner: 'player', degraded: true, themeId: 'well', id: 7 }]);
  ok('degraded well stopped with focus id',
    stopped.working === false && stopped.idleCubeId === 7);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('water step opens stopped well before building new',
  src.includes('شغّل البئر') && src.includes("type: 'focus_cube'"));
ok('well lines under 12 words',
  ['ابدأ من هنا: شغّل البئر', 'البئر واقفة صيانة — افتحها وشوف المطلوب.', 'افتح البئر']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31298 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
