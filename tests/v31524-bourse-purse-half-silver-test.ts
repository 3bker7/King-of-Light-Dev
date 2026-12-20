// V3.1524 — bourse face floored treasury/palace purses to whole
// silver: 99.5 silver showed "99 فضة", hiding the half.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1524, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31524-bourse-purse-half-silver-test.ts'"));

const state: any = createFreshGameState(1_700_000_000_000, 4242);
state.gold = 50;
state.treasurySilver = 99.5;
state.palaceOfPeople = { ...state.palaceOfPeople, gold: 7, silver: 99.5 };
const view = boursePriceDealSourceView(state);
ok('treasury half silver named on bourse face',
  view.linesAr.includes('الشراء من الخزينة: 50 ذهب و99.5 فضة.'),
  view.linesAr.find((l) => l.includes('الشراء من الخزينة')) ?? 'missing');
ok('palace half silver named on bourse face',
  view.linesAr.includes('عنده دلوقتي 7 ذهب و99.5 فضة.'),
  view.linesAr.find((l) => l.includes('عنده دلوقتي')) ?? 'missing');

state.gold = 0;
state.treasurySilver = 0.5;
state.palaceOfPeople = { ...state.palaceOfPeople, gold: 0, silver: 0.5 };
const half = boursePriceDealSourceView(state);
ok('half silver alone named, not zero',
  half.linesAr.includes('الشراء من الخزينة: 0.5 فضة.') &&
  half.linesAr.includes('عنده دلوقتي 0.5 فضة.'),
  half.linesAr.filter((l) => l.includes('فضة')).join(' | '));

state.gold = 3;
state.treasurySilver = 250;
state.palaceOfPeople = { ...state.palaceOfPeople, gold: 3, silver: 250 };
const forged = boursePriceDealSourceView(state);
ok('forged purse clamped under one gold',
  forged.linesAr.includes('الشراء من الخزينة: 3 ذهب و99.5 فضة.') &&
  forged.linesAr.includes('عنده دلوقتي 3 ذهب و99.5 فضة.'),
  forged.linesAr.filter((l) => l.includes('فضة')).join(' | '));

ok('lines under 12 words',
  view.linesAr.every((l) => l.split(/\s+/).length < 12));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31524 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
