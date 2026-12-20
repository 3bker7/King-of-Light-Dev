// V3.1503 — advisor arrears faces hid silver: the first step and
// the monthly arrears/istisna lines read whole gold only, so 99
// silver of wage arrears showed nowhere in the advisor, and the
// first step still claimed satisfaction is «محبوس» while the real
// penalty is gradual.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1503, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31503-advisor-arrears-silver-test.ts'"));

function stateWith(arrears: number, unpaidSilver: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.gold = 500;
  s.arrears = arrears;
  s.salarySystem = { ...s.salarySystem, unpaidSilver };
  return s;
}

const silverStep = deriveFirstStep(stateWith(0, 99));
ok('silver-only arrears first step', silverStep.id === 'arrears',
  `${silverStep.id} ${silverStep.reasonAr}`);
ok('silver-only arrears named', silverStep.reasonAr.includes('99 فضة'),
  silverStep.reasonAr);
ok('no stale satisfaction cap claim', !silverStep.reasonAr.includes('محبوس'),
  silverStep.reasonAr);
ok('first step lines under 12', under12(silverStep.reasonAr));

const bothStep = deriveFirstStep(stateWith(2, 99));
ok('gold+silver arrears named exactly',
  bothStep.reasonAr.includes('2 ذهب و99 فضة'), bothStep.reasonAr);

const monthly = advisorBriefing(stateWith(0, 99)).lines
  .map((l: any) => l.textAr).join('\n');
ok('monthly silver-only arrears line', monthly.includes('99 فضة'), monthly);
ok('monthly lines under 12', under12(monthly));

const noneStep = deriveFirstStep(stateWith(0, 0));
ok('no arrears no arrears step', noneStep.id !== 'arrears', noneStep.id);

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
