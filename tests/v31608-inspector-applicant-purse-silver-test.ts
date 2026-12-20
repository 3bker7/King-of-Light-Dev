// V3.1608 — the Inspector land-request card named the applicant's
// wealth in whole gold only («الثروة: 19 ذهب»), hiding his real
// wageSilver purse (19 gold + 99.5 silver), while the advisor twin
// face already names the exact purse since V3.1604. The king judges
// the request on this line, so the silver must be named.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { purseExactGold } from '../src/game/investmentFinance';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1608, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31608-inspector-applicant-purse-silver-test.ts'"));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector wealth line names exact purse',
  inspector.includes('formatGoldAmountAr(\n                          applicant ? purseExactGold(applicant) : 0\n                        )') ||
  /الثروة:[\s\S]{0,200}purseExactGold\(applicant\)/.test(inspector));
ok('inspector wealth line no longer whole-gold only',
  !inspector.includes('{applicant?.wealth ?? 0} ذهب'));

const exact = formatGoldAmountAr(purseExactGold({ wealth: 19, wageSilver: 99.5 }));
ok('applicant wealth names gold and silver',
  exact === '19 ذهب و99.5 فضة', exact);

const silverOnly = formatGoldAmountAr(purseExactGold({ wealth: 0, wageSilver: 99.5 }));
ok('silver-only applicant wealth stays silver',
  silverOnly === '99.5 فضة', silverOnly);

const forged = formatGoldAmountAr(purseExactGold({ wealth: 19, wageSilver: 500 }));
ok('forged purse silver clamped at fraction cap',
  forged === '19 ذهب و99.5 فضة', forged);

const nan = formatGoldAmountAr(purseExactGold({ wealth: 19, wageSilver: NaN }));
ok('NaN purse silver reads zero', nan === '19 ذهب', nan);

for (const line of [`الثروة: ${exact}`, `الثروة: ${silverOnly}`]) {
  ok('wealth line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('wealth line grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31608 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
