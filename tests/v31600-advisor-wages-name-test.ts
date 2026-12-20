// V3.1600 — advisor wage lines named raw fractional gold / hid silver:
// projected payroll («رواتب قادمة 12.5 ذهب», wage floor rises in
// half-gold steps), today's settled wages floored to whole gold in
// gameState (silver part hidden, unpaid shown with no currency), and
// month payroll paid raw fractional (paidSilver / 100).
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1600, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31600-advisor-wages-name-test.ts'"));

// Wage floor really rises in half-gold steps, so dues are fractional.
const payroll = readFileSync('src/game/payroll.ts', 'utf8');
ok('wage floor half-gold steps',
  payroll.includes('Math.floor(minimumWageGold * 2) / 2'));
ok('formatter names gold/silver',
  formatGoldAmountAr(12.5) === '12 ذهب و50 فضة', formatGoldAmountAr(12.5));
ok('formatter keeps half silver',
  formatGoldAmountAr(0.505) === '50.5 فضة', formatGoldAmountAr(0.505));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('projected lines use formatter',
  (advisor.match(/formatGoldAmountAr\(projected\.due\)/g) ?? []).length >= 3);
ok('projected lines not raw decimal gold',
  !advisor.includes('${projected.due} ذهب'));
ok('daily paid uses formatter',
  advisor.includes('رواتب اليوم ${formatGoldAmountAr(input.wagePaidGold)}'));
ok('daily unpaid named with currency',
  advisor.includes('متأخر ${formatGoldAmountAr(unpaid)}'));
ok('daily unpaid not bare number',
  !advisor.includes('متأخر ${unpaid}'));
ok('month paid uses formatter',
  advisor.includes('رواتب الشهر: دُفع ${formatGoldAmountAr(input.monthPayrollPaid)}'));
ok('month paid not raw decimal gold',
  !advisor.includes('${input.monthPayrollPaid} ذهب'));

// Today's settled wages keep their exact silver, never floored away.
const state = readFileSync('src/game/gameState.ts', 'utf8');
ok('daily paid exact silver',
  state.includes('dayWagePaidGold = dailyRes.paidSilver / SILVER_PER_GOLD'));
ok('daily due exact silver',
  state.includes('dayWageDueGold = dailyRes.dueSilver / SILVER_PER_GOLD'));
ok('daily paid not floored',
  !state.includes('Math.floor(dailyRes.paidSilver / SILVER_PER_GOLD)'));

for (const line of [
  `رواتب قادمة ${formatGoldAmountAr(12.5)} لـ3 عاملًا؛ مواردك 0 ذهب.`,
  `رواتب اليوم ${formatGoldAmountAr(12.5)}؛ متأخر ${formatGoldAmountAr(1.5)}.`,
  `رواتب الشهر: دُفع ${formatGoldAmountAr(12.505)} لـ3 عاملاً`,
]) {
  ok('wage line names gold/silver', line.includes('12 ذهب و50'), line);
  ok('wage line not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
  ok('wage line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('wage line grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31600 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
