// V3.1565 — the estate remainder to the People's Palace is the
// unclaimed pool in silver and routinely passes one gold, but its
// ledger label named the raw silver count («250.5 فضة»), hiding
// the gold part beside the estate faces naming gold and silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1565, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31565-estate-palace-silver-name-test.ts'"));

ok('mixed remainder named gold and silver', formatSilverAr(250.5) === '2 ذهب و50.5 فضة');
ok('whole-gold remainder named gold', formatSilverAr(300) === '3 ذهب');
ok('under-gold remainder keeps half named', formatSilverAr(99.5) === '99.5 فضة');

const src = readFileSync('src/game/inheritance.ts', 'utf8');
ok('palace remainder label uses gold-and-silver formatter',
  src.includes('بقية تركة إلى قصر الشعب — ${record.name} (${formatSilverAr(toPalaceSilver)})'),
  'palace remainder label still raw silver');
ok('palace remainder label not raw silver interpolation',
  !src.includes('(${toPalaceSilver} فضة)'));

for (const value of [250.5, 300, 99.5]) {
  const line = `بقية تركة إلى قصر الشعب — محمد (${formatSilverAr(value)})`;
  ok('line under 12 words',
    line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    line);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31565 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
