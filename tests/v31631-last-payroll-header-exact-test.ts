// V3.1631 — Inspector «آخر رواتب» header printed raw fractional
// gold (paid/due settle in silver, e.g. 107.605) as bare decimal
// «107.605/107.605 ذهب», while the payroll statement directly
// below it already named gold/silver. Header now shares
// fmtGoldSilver; display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { formatGoldAmountAr } from '../src/game/silver';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1631, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31631-last-payroll-header-exact-test.ts'"));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const headerAt = inspector.indexOf('آخر رواتب');
const header = headerAt >= 0 ? inspector.slice(headerAt, headerAt + 700) : '';
ok('header found', headerAt >= 0);
ok('paid named gold/silver', header.includes('fmtGoldSilver(state.lastPayroll.paid)'), header);
ok('due named gold/silver', header.includes('fmtGoldSilver(state.lastPayroll.due)'), header);
ok('no raw paid decimal', !header.includes('{state.lastPayroll.paid}/'), header);
ok('no raw due decimal', !header.includes('{state.lastPayroll.due} ذهب'), header);
ok('fractional payroll named exact',
  formatGoldAmountAr(107.605) === '107 ذهب و60.5 فضة', formatGoldAmountAr(107.605));
ok('half silver alone named',
  formatGoldAmountAr(0.005) === '0.5 فضة', formatGoldAmountAr(0.005));
ok('whole payroll unchanged', formatGoldAmountAr(107) === '107 ذهب');
const line = `16 عامل · ${formatGoldAmountAr(107.605)}/${formatGoldAmountAr(107.605)}`;
ok('header line under 12 words', line.split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
