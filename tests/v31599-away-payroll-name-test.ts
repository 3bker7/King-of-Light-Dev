// V3.1599 — away payroll paid named bare fractional gold / no currency
// («رواتب اتدفعت وانت غايب: 12.5» and «دفعات حدود الشهور 12.5 ذهب»),
// although boundary payroll settles in silver and reaches the report
// divided by 100, hiding the silver part from the player.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1599, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31599-away-payroll-name-test.ts'"));

// Boundary payroll really settles fractional: silver total / 100.
const save = readFileSync('src/game/save.ts', 'utf8');
ok('boundary payroll fractional gold',
  save.includes('payrollPaid += mp.boundaryPaidSilver / 100'));
ok('formatter names gold/silver',
  formatGoldAmountAr(12.5) === '12 ذهب و50 فضة', formatGoldAmountAr(12.5));
ok('formatter keeps half silver',
  formatGoldAmountAr(0.505) === '50.5 فضة', formatGoldAmountAr(0.505));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('payroll line uses formatter',
  away.includes('رواتب اتدفعت وانت غايب: {formatGoldAmountAr(report.payrollPaid)}'));
ok('payroll line not bare number',
  !away.includes('رواتب اتدفعت وانت غايب: {report.payrollPaid}'));
ok('payroll amount uses formatter',
  away.includes('-{formatGoldAmountAr(report.payrollPaid)}'));

const view = readFileSync('src/game/absenceView.ts', 'utf8');
ok('boundary line uses formatter',
  view.includes('دفعات حدود الشهور ${formatGoldAmountAr(report.payrollPaid)}'));
ok('boundary line not raw decimal gold',
  !view.includes('دفعات حدود الشهور ${report.payrollPaid} ذهب'));

const line = `رواتب اتدفعت وانت غايب: ${formatGoldAmountAr(12.5)}`;
ok('payroll line names gold/silver', line.includes('12 ذهب و50 فضة'), line);
ok('payroll line not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
ok('payroll line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);
ok('payroll line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31599 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
