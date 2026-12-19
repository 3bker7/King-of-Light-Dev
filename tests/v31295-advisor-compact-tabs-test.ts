// V3.1295 — owner: crowded screen, too many menus. Advisor tabs
// row and body padding ate phone height before any content.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1295, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31295-advisor-compact-tabs-test.ts'"));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('tabs row compact', adv.includes('px-2 pt-1.5 pb-1.5') && !adv.includes('px-3 pt-2.5 pb-2'));
ok('tab buttons slimmer, touch kept',
  adv.includes('min-h-11 items-center gap-1 px-2.5') && !adv.includes('gap-1.5 px-3.5'));
ok('body padding slimmer', adv.includes('parchment-scroll p-2.5 space-y-2') &&
  !adv.includes('parchment-scroll p-3.5 space-y-3'));
ok('first step and salary still present',
  adv.includes('deriveFirstStep(state') && adv.includes('مرتب المستشار 5 ذهب'));
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);
console.log(`\n==== V31295 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
