// V3.1598 — away report citizen spending named fractional gold bare
// («المواطنون أنفقوا 12.5 ذهب») hiding silver, although citizen
// spending settles in silver and reaches the report divided by 100,
// while the business-tax line beside it already names gold/silver.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1598, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31598-away-spent-name-test.ts'"));

// Spending really settles fractional: silver total divided by 100.
const spending = readFileSync('src/game/spending.ts', 'utf8');
ok('citizen spending fractional gold',
  spending.includes('totalCitizenSpent /= 100'));
ok('formatter names gold/silver',
  formatGoldAmountAr(12.5) === '12 ذهب و50 فضة', formatGoldAmountAr(12.5));
ok('formatter keeps half silver',
  formatGoldAmountAr(0.505) === '50.5 فضة', formatGoldAmountAr(0.505));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('spent line uses formatter',
  away.includes('المواطنون أنفقوا {formatGoldAmountAr(report.citizenSpentTotal ?? 0)}'));
ok('spent line not raw decimal gold',
  !away.includes('المواطنون أنفقوا {report.citizenSpentTotal ?? 0} ذهب'));

const line = `أثناء غيابك: المواطنون أنفقوا ${formatGoldAmountAr(12.5)}`;
ok('spent line names gold/silver', line.includes('12 ذهب و50 فضة'), line);
ok('spent line not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
ok('spent line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);
ok('spent line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31598 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
