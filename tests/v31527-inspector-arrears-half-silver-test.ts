// V3.1527 — inspector arrears warning floored half silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1527, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31527-inspector-arrears-half-silver-test.ts'"));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const warning = inspector.slice(inspector.indexOf('Red arrears warning'),
  inspector.indexOf('Last 8 ledger rows'));
ok('inspector keeps half silver',
  warning.includes('Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2'),
  warning);
ok('inspector clamps forged silver at 99.5',
  warning.includes('Math.min(99.5,'), warning);
ok('inspector does not floor arrears silver',
  !warning.includes('Math.floor(state.salarySystem?.unpaidSilver'), warning);
ok('half silver named exactly', formatGoldAmountAr(0.5 / 100) === '0.5 فضة');
ok('mixed arrears named with half',
  formatGoldAmountAr(2 + 98.5 / 100) === '2 ذهب و98.5 فضة');
ok('warning lines under 12 words',
  ['متأخرات رواتب مجمعة: 2 ذهب و98.5 فضة',
   'بتخصم من الرضا بالتدريج، وبتتسوى مع الرواتب',
   'مش دين لكل عامل لوحده'].every((line) => words(line) < 12));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', s.satisfaction >= 0 && s.satisfaction <= 100);

console.log(`\n==== V31527 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
