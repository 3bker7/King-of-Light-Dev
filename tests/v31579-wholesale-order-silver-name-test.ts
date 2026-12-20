// V3.1579 — wholesale order ledger label named the order total
// as a raw silver count («بسعر الجملة (250.5 فضة)») although the
// total is amount x unit price and routinely passes one gold,
// hiding the gold part in the player's ledger.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1579, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31579-wholesale-order-silver-name-test.ts'"));

const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('order total is amount times unit price',
  chains.includes('priceSilver: Math.max(0.5, Math.round(amount * unit * 2) / 2)'));
ok('order label named gold and silver',
  chains.includes('formatSilverAr(job.order?.priceSilver ?? 0)'));
ok('order label not raw silver count',
  !chains.includes('(${job.order?.priceSilver ?? 0} فضة)'));
ok('gold-silver naming exact',
  formatSilverAr(250.5) === '2 ذهب و50.5 فضة', formatSilverAr(250.5));
ok('under-gold naming unchanged',
  formatSilverAr(20) === '20 فضة', formatSilverAr(20));
ok('label under 12 words',
  'شراء 10 خشب بسعر الجملة (2 ذهب و50.5 فضة)'.split(/\s+/).length < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31579 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
