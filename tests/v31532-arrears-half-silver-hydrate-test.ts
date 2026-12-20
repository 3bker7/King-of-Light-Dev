// V3.1532 — arrears silver settles in half steps up to 99.5,
// but hydrate capped unpaidSilver at 99, so re-entry silently
// erased the last half silver from the player's arrears pool.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sanitizeSalarySystemOnHydrate } from '../src/game/payroll';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1532, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31532-arrears-half-silver-hydrate-test.ts'"));

const clean = (unpaidSilver: number) =>
  sanitizeSalarySystemOnHydrate({ unpaidSilver } as any, 12).unpaidSilver;

ok('99.5 arrears silver survives re-entry', clean(99.5) === 99.5,
  `unpaidSilver=${clean(99.5)}`);
ok('98.5 arrears silver survives re-entry', clean(98.5) === 98.5,
  `unpaidSilver=${clean(98.5)}`);
ok('forged silver clamped at 99.5', clean(5000) === 99.5,
  `unpaidSilver=${clean(5000)}`);
ok('whole silver unchanged', clean(99) === 99, `unpaidSilver=${clean(99)}`);
ok('negative silver cleared', clean(-4) === 0, `unpaidSilver=${clean(-4)}`);
ok('half step rounding kept', clean(0.26) === 0.5,
  `unpaidSilver=${clean(0.26)}`);

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31532 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
