// V3.1779 — goal-claim toasts printed a fixed coin singular for a
// two-coin reward («+2 عملة», «+2 عملة ملكية») although the goals
// panel already names the dual («عملتان») and every counted noun
// follows its number. Route claim labels through coinsCountAr /
// royalCoinsCountAr. Display only, no reward number changed.
import { readFileSync } from 'node:fs';
import {
  claimOpenGoalReward, createOpenGoalsState, openGoalPeriodKeys,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1779, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31779-goal-claim-coins-counted-noun-test.ts'"));

const now = Date.UTC(2026, 11, 21, 12);
const keys = openGoalPeriodKeys(now);
const claimLabel = (id: string): string => {
  const g = { ...createOpenGoalsState(), ready: [id] };
  const r = claimOpenGoalReward(g, id, now);
  ok(`claim paid ${id}`, r.status === 'paid', r.status);
  return r.reward.labelsAr.join('\n');
};

const week = claimLabel(`collect-week:${keys.weekKey}`);
ok('weekly dual coins', week.includes('+2 عملتان'), week);
ok('weekly no fixed singular', !week.includes('+2 عملة'), week);

const employ = claimLabel(`employ:${keys.monthKey}`);
ok('employment dual coins', employ.includes('+2 عملتان'), employ);
ok('employment no fixed singular', !employ.includes('+2 عملة'), employ);

const invest = claimLabel('invest-500');
ok('invest royal dual coins', invest.includes('+2 عملتان ملكيتان'), invest);
ok('invest no fixed singular', !invest.includes('+2 عملة'), invest);

for (const label of [week, employ, invest])
  for (const line of label.split('\n'))
    ok(`line under 12 words: ${line}`,
      line.trim().split(/\s+/).length < 12, line);

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('source no fixed two-coin singular', !src.includes('+2 عملة'));

let s = createFreshGameState(now, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
