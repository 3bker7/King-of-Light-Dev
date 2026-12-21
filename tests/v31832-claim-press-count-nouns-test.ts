// V3.1832 — Claim-press funding lines printed ready/claimed/
// citizen/objective counts bare («من فترة جارية: 2»,
// «ذهب المواطن على سكان الاستلام (11)»); name the counted
// noun via prizesCountAr/citizensCountAr/goalsCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  claimPressFundingSpendView, createOpenGoalsState,
  openGoalPeriodKeys,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1832, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31832-claim-press-count-nouns-test.ts'"));

const now = Date.UTC(2026, 11, 21, 12);
const { dayKey } = openGoalPeriodKeys(now);
const view = (ready: string[], claimed: string[], pop: number, obj: number) =>
  claimPressFundingSpendView(
    { ...createOpenGoalsState(), ready, claimed },
    pop, 0, 1000, false, obj, now,
  ).linesAr.join('\n');

const dual = view(
  [`a:${dayKey}`, `b:${dayKey}`, 'invest-500', 'alliance'],
  ['x', 'y', 'z'], 11, 2,
);
ok('period dual names prizes',
  dual.includes('من فترة جارية: 2 جائزتان.'), dual);
ok('non-period dual names prizes',
  dual.includes('من غير فترة: 2 جائزتان.'), dual);
ok('claimed plural names prizes',
  dual.includes('استلمت قبل كده: 3 جوائز.'), dual);
ok('citizens eleven names noun',
  dual.includes('ذهب المواطن على سكان الاستلام (11 مواطنًا).'), dual);
ok('objective dual names goals',
  dual.includes('أهداف رئيسية جاهزة: 2 هدفان.'), dual);

const many = view(
  Array.from({ length: 11 }, (_, i) => `p${i}:${dayKey}`),
  Array.from({ length: 11 }, (_, i) => `c${i}`), 2, 11,
);
ok('period eleven names prizes',
  many.includes('من فترة جارية: 11 جائزة.'), many);
ok('claimed eleven names prizes',
  many.includes('استلمت قبل كده: 11 جائزة.'), many);
ok('citizens dual names noun',
  many.includes('ذهب المواطن على سكان الاستلام (2 مواطنان).'), many);
ok('objective eleven names goals',
  many.includes('أهداف رئيسية جاهزة: 11 هدفًا.'), many);

for (const line of dual.split('\n')) {
  ok('line under 12 words', words(line) < 12, line);
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('no bare period count', !src.includes('من فترة جارية: ${readyPeriod}'));
ok('no bare non-period count', !src.includes('من غير فترة: ${readyNonPeriod}'));
ok('no bare claimed count', !src.includes('استلمت قبل كده: ${s.claimed.length}'));
ok('no bare citizen count', !src.includes('سكان الاستلام (${pop})'));
ok('no bare objective count', !src.includes('أهداف رئيسية جاهزة: ${objReady}'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
