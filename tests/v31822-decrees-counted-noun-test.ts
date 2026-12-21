// V3.1822 — Advisor decrees header printed a fixed-form count
// («2 قرار», «3 قرار») while sibling faces name the counted noun
// per number (decisionsCountAr). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { decisionsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1822, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31822-decrees-counted-noun-test.ts'"));

for (const [n, want] of [
  [0, '0 قرار'], [1, '1 قرار'], [2, '2 قراران'],
  [3, '3 قرارات'], [11, '11 قرارًا'], [103, '103 قرارات'],
] as const) {
  ok(`decrees ${n}`, decisionsCountAr(n) === want, decisionsCountAr(n));
  ok(`decrees line under 12 words ${n}`,
    words(decisionsCountAr(n)) < 12);
}

const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('overlay imports counted helper', src.includes('decisionsCountAr'));
ok('decrees face names counted noun',
  src.includes('{decisionsCountAr(state.decrees.length)}'));
ok('no fixed-form decrees count',
  !src.includes('{state.decrees.length} قرار'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
