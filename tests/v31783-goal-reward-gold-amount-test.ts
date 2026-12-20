// V3.1783 — weekly collect and monthly employment reward faces
// said «عملتان وذهب لكل مواطن» with no gold amount, while the
// engine pays exactly 1 gold per citizen (claim labels already
// say «+1 ذهب/مواطن»). Now the amount is named on all faces.
import { readFileSync } from 'node:fs';
import { openGoalLines, monthlyRewardsView } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1783, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31783-goal-reward-gold-amount-test.ts'"));

const named = 'الجائزة: عملتان و1 ذهب/مواطن.';
const bare = 'الجائزة: عملتان وذهب لكل مواطن.';

const lines = openGoalLines(undefined, 0);
ok('open goals name 1 gold twice',
  lines.filter((l) => l === named).length === 2,
  lines.filter((l) => l.includes('عملتان')).join(' | '));
ok('open goals no bare gold', !lines.includes(bare));

const monthly = monthlyRewardsView(undefined, 0, Date.UTC(2026, 11, 21, 12));
const monthlyLines = monthly.linesAr ?? [];
ok('monthly view names 1 gold', monthlyLines.includes(named),
  monthlyLines.filter((l) => l.includes('عملتان')).join(' | '));
ok('monthly view no bare gold', !monthlyLines.includes(bare));

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('source has no bare reward face', !src.includes(bare));
ok('engine pays 1 gold per citizen',
  (src.match(/reward\.goldPerCitizen \+= 1/g) ?? []).length >= 2);

for (const line of [named])
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
