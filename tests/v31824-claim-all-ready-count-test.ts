// V3.1824 — Claim-all button printed the ready count bare
// («استلم كل الجاهز في كل الأهداف (2)»); sibling goal lines name
// the counted noun via goalsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { goalsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1824, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31824-claim-all-ready-count-test.ts'"));

for (const [n, want] of [
  [1, '1 هدف'], [2, '2 هدفان'], [3, '3 أهداف'], [11, '11 هدفًا'],
] as const) {
  ok(`ready goals ${n}`, goalsCountAr(n) === want, goalsCountAr(n));
  ok(`claim-all line under 12 words ${n}`,
    words(`استلم كل الجاهز في كل الأهداف (${goalsCountAr(n)})`) < 12);
}

const src = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('claim-all names counted noun',
  src.includes('استلم كل الجاهز في كل الأهداف ({goalsCountAr(readyCount)})'));
ok('no bare ready count',
  !src.includes('استلم كل الجاهز في كل الأهداف ({readyCount})'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
