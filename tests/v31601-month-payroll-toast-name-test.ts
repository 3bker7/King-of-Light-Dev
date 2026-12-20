// V3.1601 — month payroll toast named raw fractional gold and hid
// silver-only arrears: mp.paid settles in silver / 100 («12.505
// ذهب»), and the success branch checked whole-gold arrears only, so
// 50.5 silver of arrears still announced full payment.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr } from '../src/game/silver';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1601, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31601-month-payroll-toast-name-test.ts'"));

// Paid really is silver-exact divided by 100, so it can be fractional.
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('paid settles in silver', monthly.includes('wageRes.paidSilver) / 100'));
ok('formatter names gold/silver',
  formatGoldAmountAr(12.505) === '12 ذهب و50.5 فضة',
  formatGoldAmountAr(12.505));

const state = readFileSync('src/game/gameState.ts', 'utf8');
ok('paid toast uses formatter',
  state.includes('تم صرف رواتب الشهر: ${formatGoldAmountAr(mp.paid)}'));
ok('paid toast not raw decimal gold',
  !state.includes('${mp.paid} ذهب'));
ok('arrears toast names exact pool',
  state.includes('متأخرات مجمعة ${formatGoldAmountAr(nextArrears + (nextSalarySystem?.unpaidSilver ?? 0) / SILVER_PER_GOLD)}'));
ok('arrears toast not whole gold only',
  !state.includes('متأخرات مجمعة ${nextArrears} ذهب'));
ok('success branch checks silver arrears too',
  state.includes('nextArrears === 0 && (nextSalarySystem?.unpaidSilver ?? 0) === 0'));
ok('success branch not gold-only',
  !state.includes('if (nextArrears === 0) {'));

for (const line of [
  `تم صرف رواتب الشهر: ${formatGoldAmountAr(12.505)} لـ3 عمال`,
  `تحذير: الخزنة لم تكفِ الرواتب — متأخرات مجمعة ${formatGoldAmountAr(0.505)}`,
]) {
  ok('toast names gold/silver', line.includes('12 ذهب و50.5') || line.includes('50.5 فضة'), line);
  ok('toast not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
  ok('toast under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('toast grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31601 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
