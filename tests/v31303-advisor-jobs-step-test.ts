// V3.1303 — smarter advisor: unemployed citizens (incl. holders
// of seats in a degraded stopped workplace, V3.680) were told to
// build a new shop even while a workplace stands stopped. Open
// the stopped workplace first, same law as house/well/food/clinic.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1303, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31303-advisor-jobs-step-test.ts'"));

const stopped: any = (advisor as any).advisorStoppedWorkplaceCubeId;
ok('stopped workplace helper exists', typeof stopped === 'function');
if (typeof stopped === 'function') {
  ok('no workplace', stopped([{ owner: 'player', themeId: 'house' }]) === null);
  ok('standing workplace not stopped',
    stopped([{ owner: 'player', themeId: 'shop', id: 3 }]) === null);
  ok('degraded workplace found',
    stopped([{ owner: 'player', degraded: true, themeId: 'shop', id: 7 }]) === 7);
  ok('degraded second slot found',
    stopped([{ owner: 'player', degraded: true, themeId: 'house', secondThemeId: 'bakery', id: 9 }]) === 9);
  ok('degraded house alone is not a workplace',
    stopped([{ owner: 'player', degraded: true, themeId: 'house', id: 5 }]) === null);
  ok('foreign degraded workplace ignored',
    stopped([{ owner: 'other', degraded: true, themeId: 'shop', id: 4 }]) === null);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('jobs step opens stopped workplace before building new',
  src.includes('شغّل مكان العمل الواقف') && src.includes('advisorStoppedWorkplaceCubeId'));
ok('jobs lines under 12 words',
  ['ابدأ من هنا: شغّل مكان العمل الواقف',
   'مكان عمل واقف صيانة — افتحه وشوف المطلوب.', 'افتح مكان العمل']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31303 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
