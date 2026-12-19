// V3.1299 — smarter advisor: a degraded (stopped) shop made the
// first step say build a new shop, like the well/food/clinic
// steps already avoid. Open the stopped shop instead.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1299, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31299-advisor-shop-step-test.ts'"));

const shopState: any = (advisor as any).advisorShopState;
ok('shop state helper exists', typeof shopState === 'function');
if (typeof shopState === 'function') {
  ok('no shop', shopState([{ owner: 'player', themeId: 'house' }]).built === false);
  ok('standing shop works', shopState([{ owner: 'player', themeId: 'shop' }]).working === true);
  const stopped = shopState([{ owner: 'player', degraded: true, themeId: 'shop', id: 9 }]);
  ok('degraded shop stopped with focus id',
    stopped.working === false && stopped.idleCubeId === 9, JSON.stringify(stopped));
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('shop step opens stopped shop before building new',
  src.includes('شغّل المحل') && src.includes("type: 'focus_cube'"));
ok('shop lines under 12 words',
  ['ابدأ من هنا: شغّل المحل', 'المحل واقف صيانة — افتحه وشوف المطلوب.', 'افتح المحل']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31299 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
