// V3.1340 — the «ارجع» pill (fixed left-3, bottom 150px, z-130)
// still renders over the centred modal layers it was never told
// about: the away report, building-info card, level 2/3 modals
// are fixed inset-0 z-50, and the land-build offer bar wraps
// up from the bottom — on a phone
// the pill floats over their content and buttons — same crowding
// defect احمد reported, one layer after V3.1339. The pill yields
// while any modal is open and returns after it closes.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1340, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31340-return-pill-modals-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app wires modal state into pill',
  app.includes('modalOpen:'));

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
} as const;
const panel = { kind: 'stock' } as const;

ok('pill shows with nothing open', sideReturnVisible(panel, closed));
ok('pill hides while a modal is open',
  !sideReturnVisible(panel, { ...closed, modalOpen: true } as any));
ok('pill returns after modal closes',
  sideReturnVisible(panel, { ...closed, modalOpen: false } as any));
ok('build sheet still hides pill',
  !sideReturnVisible(panel, { ...closed, openBuildCategory: 'welfare' } as any));
ok('inspector card still hides pill',
  !sideReturnVisible(panel, { ...closed, selectionOpen: true } as any));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31340 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
