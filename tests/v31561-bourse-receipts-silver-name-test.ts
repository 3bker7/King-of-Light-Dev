// V3.1561 — bourse receipt totals accumulate every deal's exact
// half-silver price and routinely pass one gold, but the bourse face
// named the raw silver count («و250.5 فضة مسجلة»), hiding the gold
// part beside treasury/palace lines already naming gold and silver.
import { readFileSync } from 'node:fs';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1561, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31561-bourse-receipts-silver-name-test.ts'"));

const T0 = 1_700_000_000_000;
const lineFor = (totalSilver: number) => {
  const state: any = createFreshGameState(T0, 4242);
  state.bourseReceipts = {
    seq: 3,
    headHash: 'test',
    day: 1,
    lastByResource: {},
    volumeToday: {},
    totalDeals: 3,
    totalQty: 30,
    totalSilver,
  };
  return boursePriceDealSourceView(state).linesAr
    .find((line) => line.includes('مسجلة'));
};

const mixed = lineFor(250.5);
ok('mixed receipt total named gold and silver',
  mixed === `و${formatSilverAr(250.5)} مسجلة.`, String(mixed));
ok('mixed receipt total not raw silver count',
  !!mixed && !mixed.includes('250.5 فضة'), String(mixed));

const wholeGold = lineFor(300);
ok('whole-gold receipt total named gold',
  wholeGold === `و${formatSilverAr(300)} مسجلة.`, String(wholeGold));
ok('whole-gold receipt total not raw silver count',
  !!wholeGold && !wholeGold.includes('300 فضة'), String(wholeGold));

const underGold = lineFor(99.5);
ok('under-gold receipt total keeps half named',
  underGold === `و${formatSilverAr(99.5)} مسجلة.`, String(underGold));

const zero = lineFor(0);
ok('zero receipt total stays plain',
  zero === `و${formatSilverAr(0)} مسجلة.`, String(zero));

const src = readFileSync('src/game/bourseView.ts', 'utf8');
ok('receipt total uses gold-and-silver formatter',
  src.includes('و${formatSilverAr(book?.totalSilver ?? 0)} مسجلة.'),
  'receipt total still raw silver');
ok('receipt total not raw silver interpolation',
  !src.includes('و${book?.totalSilver ?? 0} فضة مسجلة.'));

for (const line of [mixed, wholeGold, underGold, zero]) {
  ok('line under 12 words',
    !!line && line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    String(line));
}

let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31561 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
