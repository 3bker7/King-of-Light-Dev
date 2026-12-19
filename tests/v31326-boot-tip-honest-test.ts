// V3.1326 — boot fallback honesty: the pre-React loading tip
// promised food AND clothes from the shop, but the shop sells
// food only (clothes come from the clothing shop, V3.1322), and
// its refresh button still said «ريفريش» after V3.1117 removed
// that loanword from the player face. index.html was missed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1326, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31326-boot-tip-honest-test.ts'"));

const html = readFileSync('index.html', 'utf8');
const tip = /نصيحة:[^<]*/.exec(html)?.[0] ?? '';
ok('boot tip promises food from the shop only',
  tip.includes('أكل') && !tip.includes('لبس'), tip);
ok('boot tip under 12 words', tip.split(/\s+/).length < 12, tip);
ok('no refresh loanword on boot face', !html.includes('ريفريش'));
ok('boot button says تحديث plainly',
  />تحديث</.test(html) && html.includes('جارٍ التحديث'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31326 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
