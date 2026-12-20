// V3.1511 — satisfaction arrears penalty read whole gold only:
// silver-only arrears deducted nothing, mixed arrears hid silver,
// and live/monthly/save/HUD paths disagreed with the exact pool.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { arrearsSatisfactionPenalty, applyArrearsPenalty } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1511, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31511-satisfaction-arrears-silver-test.ts'"));

// Exact pool: 99 silver is 0.99 gold, not zero.
ok('silver-only arrears deduct', arrearsSatisfactionPenalty(0.99, 1) === 8,
  String(arrearsSatisfactionPenalty(0.99, 1)));
ok('mixed arrears include silver', arrearsSatisfactionPenalty(2.99, 1) === 24,
  String(arrearsSatisfactionPenalty(2.99, 1)));
ok('whole gold unchanged', arrearsSatisfactionPenalty(2, 1) === 16,
  String(arrearsSatisfactionPenalty(2, 1)));
ok('no arrears no deduction', arrearsSatisfactionPenalty(0, 1) === 0);
ok('apply uses exact pool', applyArrearsPenalty(100, 0.99, 1) === 92,
  String(applyArrearsPenalty(100, 0.99, 1)));
ok('forged negative clamped', arrearsSatisfactionPenalty(-5, 1) === 0);

// Every satisfaction path passes the silver remainder.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('gameState exact arrears helper',
  gameState.includes('arrearsSilverRemainder') &&
  gameState.includes('nextSalarySystem?.unpaidSilver') &&
  gameState.includes('state.salarySystem?.unpaidSilver'));
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('monthly exact arrears pool',
  monthly.includes('nextArrears + wageRes.arrears.silver / 100'));
const save = readFileSync('src/game/save.ts', 'utf8');
ok('save exact arrears pool',
  save.includes('nextArrears +') &&
  save.includes('nextSalarySystem.unpaidSilver'));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('hud summary exact arrears pool',
  hud.includes('Math.floor(state.salarySystem?.unpaidSilver ?? 0))) / 100'));

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!st && Number.isFinite(st.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
