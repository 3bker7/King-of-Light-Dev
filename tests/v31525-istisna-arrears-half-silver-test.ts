// V3.1525 — istisna clean-record gate floored arrears silver:
// 0.5 silver arrears passed as a clean record.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { evaluateIstisnaEligibility } from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1525, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31525-istisna-arrears-half-silver-test.ts'"));

const state: any = createFreshGameState(1_700_000_000_000, 4242);
state.constructionIstisna = { ...state.constructionIstisna, status: 'active' };
state.arrears = 0;
state.salarySystem = { ...state.salarySystem, unpaidSilver: 0.5 };
const half = evaluateIstisnaEligibility(state,
  { cost: 100, ownFunds: 100, remaining: 0, themeId: 'farm' as any });
ok('half-silver arrears block istisna',
  half.block?.reason === 'arrears', JSON.stringify(half.block));
ok('half-silver arrears named exactly',
  (half.block?.detailAr ?? '').includes('0.5 فضة'), half.block?.detailAr ?? 'missing');

state.arrears = 2;
state.salarySystem = { ...state.salarySystem, unpaidSilver: 98.5 };
const mixed = evaluateIstisnaEligibility(state,
  { cost: 100, ownFunds: 100, remaining: 0, themeId: 'farm' as any });
ok('mixed arrears named with half',
  (mixed.block?.detailAr ?? '').includes('2 ذهب و98.5 فضة'),
  mixed.block?.detailAr ?? 'missing');

state.arrears = 0;
state.salarySystem = { ...state.salarySystem, unpaidSilver: 250 };
const forged = evaluateIstisnaEligibility(state,
  { cost: 100, ownFunds: 100, remaining: 0, themeId: 'farm' as any });
ok('forged arrears silver clamped under one gold',
  (forged.block?.detailAr ?? '').includes('99.5 فضة'),
  forged.block?.detailAr ?? 'missing');

const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank face keeps arrears half silver',
  bank.includes('Math.min(\n                      99.5,') &&
  bank.includes('Math.round((state.salarySystem.unpaidSilver ?? 0) * 2) / 2'));

ok('lines under 12 words',
  [half, mixed, forged].every((r) =>
    (r.block?.detailAr ?? '').split(/\s+/).length < 12));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31525 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
