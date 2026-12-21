// V3.1837 — Monthly login-day progress printed bare ratios
// («وادخل 22 يوم (2/22)», «دخلت 2/22 يوم»); name the counted
// noun via daysCountAr («دخلت 2 يومان من 22 يوم»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createOpenGoalsState, monthlyRewardsView, openGoalLines,
  openGoalPeriodKeys,
} from '../src/game/openGoals';
import { daysCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1837, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31837-monthly-login-days-count-nouns-test.ts'"));

ok('days one', daysCountAr(1) === '1 يوم', daysCountAr(1));
ok('days dual', daysCountAr(2) === '2 يومان', daysCountAr(2));
ok('days few', daysCountAr(3) === '3 أيام', daysCountAr(3));
ok('days many', daysCountAr(11) === '11 يوم', daysCountAr(11));
ok('days threshold 22', daysCountAr(22) === '22 يوم', daysCountAr(22));

const NOW = Date.UTC(2026, 11, 21, 12);
const month = openGoalPeriodKeys(NOW).monthKey;
const state = (n: number) => ({
  ...createOpenGoalsState(),
  monthKey: month,
  loginDaysMonth: Array.from(
    { length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
});

for (const [n, noun] of [[1, '1 يوم'], [2, '2 يومان'], [3, '3 أيام'], [11, '11 يوم']] as const) {
  const open = openGoalLines(state(n), 0).join('\n');
  ok(`open 22-day line names noun ${n}`,
    open.includes(`وادخل 22 يوم: دخلت ${noun}.`), open);
  ok(`open 18-day line names noun ${n}`,
    open.includes(`أو 50000 ودخول 18 يوم: دخلت ${noun}.`), open);
  const monthly = monthlyRewardsView(state(n), 0, NOW).linesAr.join('\n');
  ok(`monthly line names noun ${n}`,
    monthly.includes(`دخلت ${noun} من 22 يوم.`), monthly);
}

for (const line of [
  ...openGoalLines(state(2), 0),
  ...monthlyRewardsView(state(2), 0, NOW).linesAr,
]) {
  ok('line under 12 words', words(line) < 12, line);
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('no bare open 22 ratio',
  !src.includes('`وادخل 22 يوم (${s.loginDaysMonth.length}/22).`'));
ok('no bare open 18 ratio',
  !src.includes('`أو 50000 ودخول 18 (${s.loginDaysMonth.length}/18).`'));
ok('no bare monthly ratio',
  !src.includes('`دخلت ${loginDays}/22 يوم.`'));
ok('days helper imported', src.includes('daysCountAr'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
