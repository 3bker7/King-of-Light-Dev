// V3.1858 — Objectives header printed completed main objectives as
// a bare ratio («مكتمل 2 / 3») while sibling goal faces in the same
// panel name the goal noun («مستلم 2 هدفان من 3 أهداف»). Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1858, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31858-completed-objectives-count-test.ts'"));

// The exact face the header must render, dual/plural/many.
for (const [done, total, want] of [
  [0, 3, 'مكتمل 0 هدف من 3 أهداف'],
  [1, 3, 'مكتمل 1 هدف من 3 أهداف'],
  [2, 3, 'مكتمل 2 هدفان من 3 أهداف'],
  [2, 11, 'مكتمل 2 هدفان من 11 هدفًا'],
  [3, 11, 'مكتمل 3 أهداف من 11 هدفًا'],
] as const) {
  const got = `مكتمل ${goalsCountAr(done)} من ${goalsCountAr(total)}`;
  ok(`completed named: ${want}`, got === want, got);
  ok(`line under 12 words: ${got}`, words(got) < 12, got);
}

const src = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('no bare completed ratio',
  !src.includes('مكتمل {completedCount} / {currentObjectives.length}'));
ok('header names goals both sides',
  src.includes('مكتمل {goalsCountAr(completedCount)} من {goalsObjectCountAr(currentObjectives.length)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
