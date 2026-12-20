// V3.1520 — settled-estate totals read whole gold only: adult
// remainder silver and trust silver under one gold vanished from
// the fax, monthly ledger line and away report («0 ذهب» for a
// 99-silver estate), though every share is silver-exact.
import { readFileSync } from 'node:fs';
import { settledEstatesFaxLinesAr } from '../src/game/inheritance';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1520, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31520-inheritance-totals-silver-test.ts'"));

// Silver-exact totals: 299 silver to heirs, 99 to palace.
const lines = (settledEstatesFaxLinesAr as any)(
  ['سامي المغربي'], 1, 2, 0, 299, 99) as string[];
ok('fax names heirs gold and silver',
  lines.some((l) => l.includes('2 ذهب و99 فضة')), lines.join(' | '));
ok('fax names palace silver under one gold',
  lines.some((l) => l.includes('99 فضة')) &&
  !lines.some((l) => l.includes('لقصر الشعب: 0 ذهب')), lines.join(' | '));
const whole = (settledEstatesFaxLinesAr as any)(
  ['سامي المغربي'], 1, 5, 0) as string[];
ok('old whole-gold call stays gold',
  whole.some((l) => l.includes('5 ذهب')), whole.join(' | '));
ok('every line under 12 words',
  [...lines, ...whole].every((l) => l.split(/\s+/).length < 12));

const inheritance = readFileSync('src/game/inheritance.ts', 'utf8');
ok('totals accumulate exact silver',
  inheritance.includes('totalToHeirsSilver') &&
  inheritance.includes('paidSilver + trustHeldSilver') &&
  inheritance.includes('totalToPalaceSilver'));
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('monthly summary and ledger carry silver totals',
  monthly.includes('toHeirsSilver: inheritanceRes.totalToHeirsSilver') &&
  monthly.includes('formatSilverAmountAr(inheritanceRes.totalToHeirsSilver)'));
const save = readFileSync('src/game/save.ts', 'utf8');
ok('offline report accumulates silver totals',
  save.includes('offlineInheritance.toHeirsSilver +='));
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away face names gold and silver',
  away.includes('report.inheritance.toHeirsSilver') &&
  away.includes('report.inheritance.toPalaceSilver'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31520 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
