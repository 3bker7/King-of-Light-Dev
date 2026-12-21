// V3.1856 — chosen personal-goal progress in Objectives printed a bare
// ratio («2 / 11 · 18%») while the claim-refusal face (V3.1854) names
// the unit via personalGoalProgressAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { personalGoalProgressAr } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1856, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31856-personal-goal-progress-count-test.ts'"));

const cases: Array<[string, string]> = [
  [personalGoalProgressAr('population' as any, 2, 11),
    'وصلت 2 مواطنان، والهدف 11 مواطنًا'],
  [personalGoalProgressAr('population' as any, 3, 11),
    'وصلت 3 مواطنين، والهدف 11 مواطنًا'],
  [personalGoalProgressAr('economy' as any, 2, 500),
    'وصلت 2 ذهب، والهدف 500 ذهب'],
  [personalGoalProgressAr('satisfaction' as any, 2, 11),
    'وصلت إلى 2 من 100، والهدف 11 من 100'],
];
for (const [got, want] of cases) {
  ok(`progress named: ${want}`, got === want, got);
  ok(`line under 12 words: ${got}`, words(got) < 12, got);
}

const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('objectives uses personalGoalProgressAr',
  obj.includes('personalGoalProgressAr(pg.chosen.category'));
ok('objectives no bare chosen ratio',
  !obj.includes('pg.chosen.target}\n                  {\' · \'}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
