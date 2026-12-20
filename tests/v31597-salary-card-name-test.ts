// V3.1597 — salary card faces named fractional gold bare
// («12.5 ذهب في الشهر», «الحد الأدنى 12.5 ذهب») hiding silver,
// although the indexed wage floor rises in half-gold steps.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { flooredWage } from '../src/game/payroll';
import { formatGoldAmountAr } from '../src/game/silver';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1597, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31597-salary-card-name-test.ts'"));

// The indexed floor really settles on half gold, so a bare decimal
// face hides real silver from the player choosing a salary system.
ok('wage floor half gold', flooredWage(1, 12.5) === 12.5,
  String(flooredWage(1, 12.5)));
ok('formatter names gold/silver',
  formatGoldAmountAr(12.5) === '12 ذهب و50 فضة', formatGoldAmountAr(12.5));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('daily total uses formatter',
  advisor.includes('{formatGoldAmountAr(salaryFigures.dailyMonthTotal)}'));
ok('daily total not raw decimal gold',
  !advisor.includes('{salaryFigures.dailyMonthTotal} ذهب'));
ok('monthly total uses formatter',
  advisor.includes('{formatGoldAmountAr(salaryFigures.monthlyAdvanceTotal)}'));
ok('monthly total not raw gold',
  !advisor.includes('{salaryFigures.monthlyAdvanceTotal} ذهب'));
ok('current total uses formatter',
  advisor.includes('formatGoldAmountAr(\n                              salarySystem.mode'));
ok('minimum wage uses formatter',
  advisor.includes('{formatGoldAmountAr(state.minimumWageGold)} شهرياً'));
ok('minimum wage not raw decimal gold',
  !advisor.includes('{state.minimumWageGold} ذهب شهرياً'));
ok('applied wage uses formatter',
  advisor.includes('تم تثبيت الحد على {formatGoldAmountAr(customWageApplied)} شهرياً.'));
ok('applied wage not raw gold',
  !advisor.includes('تم تثبيت الحد على {customWageApplied} ذهباً شهرياً.'));

const line = `${formatGoldAmountAr(12.5)} في الشهر — تُدفع الأجور يوماً بيوم`;
ok('salary line names gold/silver', line.includes('12 ذهب و50 فضة'), line);
ok('salary line not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
ok('salary line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);
ok('salary line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31597 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
