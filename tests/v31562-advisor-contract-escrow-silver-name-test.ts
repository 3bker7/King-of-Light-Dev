// V3.1562 — supply-contract escrow is quantity × unit price in
// silver and routinely passes one gold; the offer/accept/settle
// faces name gold and silver (V3.1556), but the advisor contract
// card still named the raw silver count («ضمان 300 فضة»),
// hiding the gold part from the player.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1562, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31562-advisor-contract-escrow-silver-name-test.ts'"));

// Escrow really passes one gold: quantity × unit price (supplyContracts).
ok('escrow can pass one gold', 20 * 15 === 300 && formatSilverAr(300) === '3 ذهب');
ok('mixed escrow named gold and silver', formatSilverAr(250.5) === '2 ذهب و50.5 فضة');
ok('under-gold escrow keeps half named', formatSilverAr(99.5) === '99.5 فضة');

const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('contract card escrow uses gold-and-silver formatter',
  src.includes('ضمان {formatSilverAr(c.escrowSilver)}'),
  'contract escrow still raw silver');
ok('contract card escrow not raw silver interpolation',
  !src.includes('ضمان {c.escrowSilver} فضة'));

for (const escrow of [300, 250.5, 99.5, 0]) {
  const line = `سُلّم 5/20، ضمان ${formatSilverAr(escrow)}`;
  ok('line under 12 words',
    line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    line);
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31562 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
