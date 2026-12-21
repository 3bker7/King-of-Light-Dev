// V3.1851 — invest-goal progress printed invested/target gold as a
// bare ratio («استثمر في شعبك: 2/500 ذهب.») in both openGoalLines
// and monthlyRewardsView, while sibling progress lines name both
// sides. Both sides now name gold via formatGoldAmountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, monthlyRewardsView, openGoalLines } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1851, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31851-invest-goal-gold-count-test.ts'"));

const cases: Array<[number, string]> = [
  [0, 'استثمر في شعبك: 0 فضة من 500 ذهب.'],
  [2, 'استثمر في شعبك: 2 ذهب من 500 ذهب.'],
  [11, 'استثمر في شعبك: 11 ذهب من 500 ذهب.'],
  [500, 'استثمر في شعبك: 500 ذهب من 500 ذهب.'],
];
for (const [invested, want] of cases) {
  const g = { ...createOpenGoalsState(), investedGoldTotal: invested };
  const open = openGoalLines(g, 0).find((l) => l.startsWith('استثمر في شعبك:'));
  ok(`openGoalLines invested=${invested}`, open === want, open);
  const monthly = monthlyRewardsView(g, 0, 1_700_000_000_000)
    .linesAr.find((l) => l.startsWith('استثمر في شعبك:'));
  ok(`monthlyRewardsView invested=${invested}`, monthly === want, monthly);
  ok(`lines under 12 words invested=${invested}`,
    [open ?? '', monthly ?? ''].every((l) => words(l) < 12), `${open} | ${monthly}`);
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('no bare invested/500 ratio',
  !src.includes('${Math.floor(s.investedGoldTotal)}/500'));
ok('both sides named gold twice',
  src.split('استثمر في شعبك: ${formatGoldAmountAr(Math.floor(s.investedGoldTotal))} من ${formatGoldAmountAr(500)}.').length === 3);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
