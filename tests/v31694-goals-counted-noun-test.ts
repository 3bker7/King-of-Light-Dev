// V3.1694 — goals counters printed the 11-99 counted form for
// every count: «مستلم 3 هدفًا من 5 هدفًا», while Arabic 3-10
// takes the plural («3 أهداف») via the V3.1689 countedNounAr
// helper. 1, 2 and 11+ keep their forms. Display only.
import { readFileSync } from 'node:fs';
import { goalsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1694, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31694-goals-counted-noun-test.ts'"));

const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('no fixed counted form left',
  !/\}\s*هدفًا(?![\p{L}])/u.test(objectives));
ok('daily counter uses helper',
  objectives.includes('مستلم {goalsCountAr(dailyDone)} من {goalsCountAr(dailyCards.length)}'));
ok('tab counter uses helper',
  objectives.includes('مستلم {goalsCountAr(tabDone)} من {goalsCountAr(tabCards.length)}'));

ok('goals 0 singular', goalsCountAr(0) === '0 هدف', goalsCountAr(0));
ok('goals 1 singular', goalsCountAr(1) === '1 هدف', goalsCountAr(1));
ok('goals 2 dual', goalsCountAr(2) === '2 هدفان', goalsCountAr(2));
ok('goals 3 plural', goalsCountAr(3) === '3 أهداف', goalsCountAr(3));
ok('goals 10 plural', goalsCountAr(10) === '10 أهداف', goalsCountAr(10));
ok('goals 11 accusative', goalsCountAr(11) === '11 هدفًا', goalsCountAr(11));
ok('goals 100 singular', goalsCountAr(100) === '100 هدف', goalsCountAr(100));
ok('goals 103 plural', goalsCountAr(103) === '103 أهداف', goalsCountAr(103));

const faces = [
  `مستلم ${goalsCountAr(3)} من ${goalsCountAr(5)}`,
  `الجوائز منحة، تستلمها بضغطك بس. · مستلم ${goalsCountAr(15)} من ${goalsCountAr(20)}`,
];
ok('lines under 12 words', faces.every((l) => words(l) < 12), faces.join(' | '));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31694-goals-counted-noun: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
