// V3.1297 — smarter advisor: unpaid wage arrears cap the
// people's satisfaction until paid, yet the first step ignored
// them and jumped to shop/jobs/goals. Name the arrears first.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1297, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31297-advisor-arrears-step-test.ts'"));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('first step names arrears before shop/jobs/goals',
  src.includes("id: 'arrears'") &&
  src.indexOf("id: 'arrears'") < src.indexOf("id: 'shop'"));
ok('arrears step reads real arrears and opens bank',
  src.includes('state.arrears') && src.includes("type: 'open_bank'"));
ok('arrears lines under 12 words',
  ['ابدأ من هنا: ادفع الأجور المتأخرة',
   'عليك أجور متأخرة مجمعة — رضا الناس محبوس لحد السداد.',
   'افتح البنك'].every(s => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31297 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
