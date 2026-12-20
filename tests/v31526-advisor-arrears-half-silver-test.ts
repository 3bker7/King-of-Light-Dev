// V3.1526 — advisor arrears helpers floored half silver: 0.5
// silver arrears vanished from the first step and monthly line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorBriefing, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1526, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31526-advisor-arrears-half-silver-test.ts'"));

function stateWith(arrears: number, unpaidSilver: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.gold = 500;
  s.arrears = arrears;
  s.salarySystem = { ...s.salarySystem, unpaidSilver };
  return s;
}

const halfStep = deriveFirstStep(stateWith(0, 0.5));
ok('half-silver arrears first step', halfStep.id === 'arrears',
  `${halfStep.id} ${halfStep.reasonAr}`);
ok('half-silver arrears named exactly',
  halfStep.reasonAr.includes('0.5 فضة'), halfStep.reasonAr);

const mixedStep = deriveFirstStep(stateWith(2, 98.5));
ok('mixed arrears named with half',
  mixedStep.reasonAr.includes('2 ذهب و98.5 فضة'), mixedStep.reasonAr);

const forgedStep = deriveFirstStep(stateWith(0, 250));
ok('forged arrears silver clamped under one gold',
  forgedStep.reasonAr.includes('99.5 فضة'), forgedStep.reasonAr);

const monthly = advisorBriefing(stateWith(0, 0.5)).lines
  .map((l: any) => l.textAr).join('\n');
ok('monthly half-silver arrears line', monthly.includes('0.5 فضة'), monthly);
ok('lines under 12 words',
  under12(halfStep.reasonAr) && under12(mixedStep.reasonAr) &&
  under12(forgedStep.reasonAr) && under12(monthly));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound',
  s.satisfaction >= 0 && s.satisfaction <= 100);

console.log(`\n==== V31526 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
