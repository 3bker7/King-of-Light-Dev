// V3.1341 — the «ارجع» pill (fixed left-3, bottom 150px, z-130)
// still renders over two layers it was never told about: the
// advice notice (fixed inset-x-3, bottom-24, z-95 — its «فهمت»
// button sits at the left in RTL, exactly under the pill) and
// the absence gate (fixed inset-0, z-120), which modalOpen
// never counted. Same crowding defect احمد reported, one layer
// after V3.1340. The pill yields while either is open and
// returns after it closes. No text, economy or Firebase change.
import { readFileSync } from 'node:fs';
import { sideReturnVisible } from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1341, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31341-return-pill-notice-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app wires notice state into pill',
  app.includes('noticeOpen: Boolean(adviceNoticeAr)'));
ok('absence gate counts as modal for pill',
  // V3.2784 neighbour heal: tutorial-guide term lengthened
  // the modalOpen expression past the old 240-char window.
  /modalOpen:[\s\S]{0,420}absenceGate/.test(app));

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
} as const;
const panel = { kind: 'stock' } as const;

ok('pill shows with nothing open', sideReturnVisible(panel, closed));
ok('pill hides while advice notice is open',
  !sideReturnVisible(panel, { ...closed, noticeOpen: true } as any));
ok('pill returns after notice closes',
  sideReturnVisible(panel, { ...closed, noticeOpen: false } as any));
ok('modal still hides pill',
  !sideReturnVisible(panel, { ...closed, modalOpen: true } as any));
ok('build sheet still hides pill',
  !sideReturnVisible(panel, { ...closed, openBuildCategory: 'welfare' } as any));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31341 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
