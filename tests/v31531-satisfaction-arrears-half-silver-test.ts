// V3.1531 — satisfaction/migration view floored arrears silver,
// so its arrears penalty disagreed with the arrears reason row:
// 56.5 silver arrears with one citizen deducts 5 points, the
// view showed 4, while arrears silver settles in half steps.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1531, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31531-satisfaction-arrears-half-silver-test.ts'"));

const view = (arrears: number, unpaidSilver: number, population = 1) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.population = population;
  s.arrears = arrears;
  s.salarySystem = { ...s.salarySystem, unpaidSilver };
  s.citizens = [];
  return satisfactionMigrationView(s);
};

// 0.565 gold per citizen x 8 = 4.52 -> 5 points; flooring the
// half first (0.56) gives 4.48 -> 4, a different face.
ok('half silver tips penalty to 5', view(0, 56.5).arrearsPenalty === 5,
  `penalty=${view(0, 56.5).arrearsPenalty}`);
ok('whole 56 silver stays 4', view(0, 56).arrearsPenalty === 4,
  `penalty=${view(0, 56).arrearsPenalty}`);
// Mixed: 2 gold 98.5 silver, pop 3 -> 2.985/3*8=7.96 -> 8;
// floored 2.98/3*8=7.95 -> 8 too, so use pop 1 cap check instead.
ok('mixed arrears penalty exact', view(2, 98.5).arrearsPenalty === 24,
  `penalty=${view(2, 98.5).arrearsPenalty}`);
// Forged silver clamped at 99.5: 0.995*8=7.96 -> 8, never more.
ok('forged silver clamped at 99.5', view(0, 5000).arrearsPenalty === 8,
  `penalty=${view(0, 5000).arrearsPenalty}`);
ok('no arrears no penalty', view(0, 0).arrearsPenalty === 0);
ok('penalty line names real deduction',
  view(0, 56.5).linesAr.some((l) => l.includes('خصم المتأخرات 5')),
  view(0, 56.5).linesAr.join('|'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31531 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
