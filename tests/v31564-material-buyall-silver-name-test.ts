// V3.1564 — the buy-all-missing button total is the sum of every
// missing material at bourse price in silver and routinely passes
// one gold, but its chip named the raw silver count («242 فضة»),
// hiding the gold part beside the same card's cost/shortage/escrow
// lines naming gold and silver since V3.1554.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1564, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31564-material-buyall-silver-name-test.ts'"));

// Buy-all total really passes one gold: missing qty × unit price.
ok('total can pass one gold', 22 * 11 === 242 && formatSilverAr(242) === '2 ذهب و42 فضة');
ok('mixed total named gold and silver', formatSilverAr(250.5) === '2 ذهب و50.5 فضة');
ok('under-gold total keeps half named', formatSilverAr(99.5) === '99.5 فضة');

const src = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('buy-all chip uses gold-and-silver formatter',
  src.includes('<span>{formatSilverAr(totalMissingSilver)}</span>'),
  'buy-all chip still raw silver');
ok('buy-all chip not raw silver interpolation',
  !src.includes('<span>{totalMissingSilver} فضة</span>'));

for (const value of [242, 250.5, 99.5, 0]) {
  const line = `اشترِ الناقص من البورصة ${formatSilverAr(value)}`;
  ok('line under 12 words',
    line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    line);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31564 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
