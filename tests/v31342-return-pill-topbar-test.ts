// V3.1342 — the «ارجع» pill (fixed left-3, bottom 150px, z-130)
// still renders over the TopBar's own layers it was never told
// about: the developer menu opens upward from the bottom-left
// chip (bottom 92px, menu above it, z-50) exactly under the
// pill, the PRO modal is centred (z-70), and the admin console
// is full-screen (z-90). Same crowding defect احمد reported,
// one layer after V3.1341. The pill yields while any TopBar
// layer or the admin console is open and returns after it
// closes. No text, economy or Firebase change.
import { readFileSync } from 'node:fs';
import { sideReturnVisible } from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1342, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31342-return-pill-topbar-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app wires topbar layer into pill',
  app.includes('topBarOpen: topBarLayer !== null'));
ok('app wires admin console into pill',
  /sideReturnVisible\(lastPanel, \{[\s\S]{0,1600}adminOpen: adminConsoleOpen/.test(app));

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
} as const;
const panel = { kind: 'stock' } as const;

ok('pill shows with nothing open', sideReturnVisible(panel, closed));
ok('pill hides while a topbar layer is open',
  !sideReturnVisible(panel, { ...closed, topBarOpen: true } as any));
ok('pill returns after topbar layer closes',
  sideReturnVisible(panel, { ...closed, topBarOpen: false } as any));
ok('pill hides while admin console is open',
  !sideReturnVisible(panel, { ...closed, adminOpen: true } as any));
ok('notice still hides pill',
  !sideReturnVisible(panel, { ...closed, noticeOpen: true } as any));
ok('modal still hides pill',
  !sideReturnVisible(panel, { ...closed, modalOpen: true } as any));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31342 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
