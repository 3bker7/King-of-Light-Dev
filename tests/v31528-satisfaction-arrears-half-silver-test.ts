// V3.1528 — satisfaction arrears reason floored half silver, so
// 0.5 silver wage arrears alone vanished from the reasons face
// and mixed arrears hid the half, while arrears silver settles
// in half-silver steps and other faces name it exactly.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1528, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31528-satisfaction-arrears-half-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const arrearsRow = (arrears: number, unpaidSilver: number) =>
  satisfactionReasons({
    ...base, arrears, population: 1,
    salarySystem: { ...base.salarySystem, unpaidSilver },
  } as never).find((r) => r.id === 'arrears');

const halfOnly = arrearsRow(0, 0.5);
ok('half-silver arrears named in satisfaction reasons',
  !!halfOnly && halfOnly.reasonAr.includes('أجور متأخرة: 0.5 فضة'),
  halfOnly?.reasonAr);

const mixed = arrearsRow(2, 98.5);
ok('mixed arrears named with half',
  !!mixed && mixed.reasonAr.includes('أجور متأخرة: 2 ذهب و98.5 فضة'),
  mixed?.reasonAr);

const forged = arrearsRow(0, 5000);
ok('forged silver clamped at 99.5',
  !!forged && forged.reasonAr.includes('أجور متأخرة: 99.5 فضة'),
  forged?.reasonAr);

ok('no arrears stays silent', !arrearsRow(0, 0));

for (const row of [halfOnly, mixed, forged]) {
  if (!row) continue;
  for (const line of row.reasonAr.split('\n')) {
    ok('reason line under 12 words', words(line) < 12, line);
  }
  ok('no English on face', !/[A-Za-z]/.test(row.reasonAr), row.reasonAr);
}

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', s.satisfaction >= 0 && s.satisfaction <= 100);

console.log(`\n==== V31528 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
