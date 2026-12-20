// V3.1563 — People's Bank portfolio value is holdings × bourse
// price in silver and routinely passes one gold, but the bank
// face named the raw silver count («250.5 فضة»), hiding the gold
// part beside the bank net-worth line naming gold and silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1563, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31563-bank-portfolio-silver-name-test.ts'"));

// Portfolio value really passes one gold: holdings × price.
ok('portfolio can pass one gold', 25 * 10 === 250 && formatSilverAr(250) === '2 ذهب و50 فضة');
ok('mixed portfolio named gold and silver', formatSilverAr(250.5) === '2 ذهب و50.5 فضة');
ok('under-gold portfolio keeps half named', formatSilverAr(99.5) === '99.5 فضة');

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('portfolio value uses gold-and-silver formatter',
  src.includes('{formatSilverAr(portfolioTotalVal)}'),
  'portfolio value still raw silver');
ok('portfolio value not raw silver interpolation',
  !src.includes('{portfolioTotalVal} فضة'));

for (const value of [250, 250.5, 99.5, 0]) {
  const line = `قيمة سلعه في البورصة ${formatSilverAr(value)}`;
  ok('line under 12 words',
    line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    line);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31563 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
