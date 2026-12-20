// V3.1643 — invest-goal explanation lines were bare numbers:
// «استثمر في شعبك: 321/500» and «استثمار 500 يجهّز عملتين،
// و2000 يجهّز ماسة» named no currency in both the open-goals
// lines and the monthly-rewards lines, while the goal cards
// themselves say «استثمر 500 ذهب في شعبك». Name ذهب on all
// four lines. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, monthlyRewardsView, openGoalLines,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1643, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31643-invest-goal-currency-test.ts'"));

const goals = { ...createOpenGoalsState(), investedGoldTotal: 321 };
const open = openGoalLines(goals, 0).join('\n');
ok('open progress names gold',
  open.includes('استثمر في شعبك: 321/500 ذهب.'), open);
ok('open thresholds name gold',
  open.includes('استثمار 500 ذهب يجهّز عملتين، و2000 ذهب يجهّز ماسة.'), open);

const monthly = monthlyRewardsView(goals, 0, Date.UTC(2026, 11, 20, 12))
  .linesAr.join('\n');
ok('monthly progress names gold',
  monthly.includes('استثمر في شعبك: 321/500 ذهب.'), monthly);
ok('monthly thresholds name gold',
  monthly.includes('استثمار 500 ذهب عملتان، و2000 ذهب ماسة عند الاستلام.'),
  monthly);

for (const line of [...open.split('\n'), ...monthly.split('\n')])
  if (line.includes('استثمر في شعبك') || line.startsWith('استثمار'))
    ok(`line under 12 words: ${line}`,
      line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
