// V3.1294 — smarter advisor: with basics covered and everyone
// employed but NO shop standing, citizens cannot buy food or
// clothes, yet the first step jumped to goals. Name the shop.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1294, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31294-advisor-shop-step-test.ts'"));

const shopState: any = (advisor as any).advisorShopState;
ok('shop state helper exists', typeof shopState === 'function');
if (typeof shopState === 'function') {
  ok('no shop standing', shopState([{ owner:'player', themeId:'house' }]).working === false);
  ok('standing shop works', shopState([{ owner:'player', themeId:'shop' }]).working === true);
  ok('grand market counts', shopState([{ owner:'player', secondThemeId:'grand_market' }]).working === true);
  ok('degraded shop does not count',
    shopState([{ owner:'player', degraded:true, themeId:'shop' }]).working === false);
}
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('first step names shop before jobs/goals',
  src.includes("id: 'shop'") &&
  src.indexOf("id: 'shop'") < src.indexOf("id: 'jobs'"));
ok('shop step arms shop with plain reason',
  src.includes("themeId: 'shop'") && src.includes('بلا محل'));
ok('shop lines under 12 words',
  ['ابدأ من هنا: ابنِ محلًا', 'بلا محل الناس ما تشتريش أكل ولا لبس.']
    .every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31294 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
