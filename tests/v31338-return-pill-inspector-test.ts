// V3.1338 — the «ارجع» pill (fixed left-3, bottom 150px, z-130)
// renders over the Inspector land/building card (fixed bottom
// 70px, inset-x-2 on phone, z-30), covering its content and the
// demolish button — احمد's 2026-12-19 screenshot showed exactly
// that. The pill must hide while a land/building card is open
// (same law as the citizen card V3.1064) and return after it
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1338, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31338-return-pill-inspector-test.ts'"));

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
} as const;
const panel = { kind: 'stock' } as const;

ok('pill shows with nothing open', sideReturnVisible(panel, closed));
ok('pill hides while land/building card open',
  !sideReturnVisible(panel, { ...closed, selectionOpen: true } as any));
ok('pill returns after card closes',
  sideReturnVisible(panel, { ...closed, selectionOpen: false } as any));
ok('citizen card still hides pill',
  !sideReturnVisible(panel, { ...closed, citizenOpen: true }));

const app = readFileSync('src/App.tsx', 'utf8');
const pillCall = app.slice(app.indexOf('sideReturnVisible(lastPanel'));
ok('App passes selection state to pill visibility',
  /selectionOpen:\s*selectedCubeId !== null/.test(
    pillCall.slice(0, pillCall.indexOf('})'))));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31338 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
