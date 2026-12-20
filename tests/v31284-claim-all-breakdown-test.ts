// V3.1284 — claim-all number (11) had no visible breakdown vs
// tab counters (7): 4 ready rewards were unexplained to player.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { claimAllBreakdownAr } from '../src/game/openGoals';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1284, GAME_VERSION);
const card = (period: string, n: number) => ({
  period, ready: true, claimed: false,
  claimIds: Array.from({ length: n }, (_, i) => `${period}-${i}`),
}) as any;
const line = claimAllBreakdownAr(
  [card('daily', 6), card('weekly', 1)], 3, true);
ok('breakdown sums to button number',
  [...line.matchAll(/\d+/g)].reduce((a, m) => a + Number(m[0]), 0) === 11, line);
ok('breakdown names every source',
  line.includes('يومي 6') && line.includes('أسبوعي 1')
  && line.includes('مستوى 3') && line.includes('شخصي 1'), line);
ok('breakdown under 12 words per rendered line',
  line.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), line);
ok('zero sources omitted',
  !claimAllBreakdownAr([card('daily', 2)], 0, false).includes('أسبوعي'));
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('panel shows breakdown under button', face.includes('claimAllBreakdownAr('));
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in run-tests list',
  runTests.includes("'tests/v31284-claim-all-breakdown-test.ts'"));
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);
console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
