// V3.1339 — the «ارجع» pill (fixed left-3, bottom 150px, z-130)
// still renders over the scene sheets it was never told about:
// the mobile build sheet (fixed inset-x-0, bottom 56px,
// max-h 45dvh, z-30) and the portrait goals panel (fixed
// top 210px, left-3, max-h 100dvh-222px) both reach the pill's
// zone, so it covers their cards/content — same crowding defect
// احمد reported, one layer after V3.1338. The pill yields to
// every open sheet/panel/card and returns after it closes.
// No text, economy or Firebase change.
import { readFileSync } from 'node:fs';
import { sideReturnVisible } from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1339, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31339-return-pill-sheets-test.ts'"));

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
} as const;
const panel = { kind: 'stock' } as const;

ok('pill shows with nothing open', sideReturnVisible(panel, closed));
ok('pill hides while build sheet open',
  !sideReturnVisible(panel, { ...closed, openBuildCategory: 'welfare' } as any));
ok('pill hides while goals panel open',
  !sideReturnVisible(panel, { ...closed, objectivesOpen: true }));
ok('pill hides while provinces panel open',
  !sideReturnVisible(panel, { ...closed, provincesOpen: true }));
ok('pill returns after sheets close', sideReturnVisible(panel, closed));
ok('inspector card still hides pill',
  !sideReturnVisible(panel, { ...closed, selectionOpen: true } as any));
ok('citizen card still hides pill',
  !sideReturnVisible(panel, { ...closed, citizenOpen: true }));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31339 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
