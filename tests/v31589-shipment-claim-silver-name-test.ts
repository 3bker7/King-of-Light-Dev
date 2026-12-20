// V3.1589 — the lost/damaged shipment claim named the
// insurance+guarantee compensation as a raw silver count
// («تعويضك 2xx فضة» for a jewelry shipment, base 220 silver)
// although the compensation passes one gold, hiding the gold
// part, while market/bourse/storage-sale money already names
// gold and silver. The claim now names gold/silver through
// formatSilverAr; under-gold stays silver.
import { readFileSync } from 'node:fs';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { formatSilverAr } from '../src/game/silver';
import {
  GOOD_PHYSICAL,
  ShipmentLedger,
  type StorageFacility,
} from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1589, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31589-shipment-claim-silver-name-test.ts'"));

const prices = createInitialPrices();
ok('jewelry base passes gold', prices.jewelry === 220, String(prices.jewelry));

const dest: StorageFacility = {
  key: '3:0', cubeId: 3, slot: 0, themeId: 'shop', kind: 'shop',
  owner: 'treasury', row: 0, col: 2, stock: {},
};
const carrier = {
  carrierId: 'c1', owner: 88, maxWeightGrams: 20000,
  maxVolumeMl: 20000, reputation: 50,
};
const mk = (id: string, insuranceSilver: number, guaranteeSilver: number) => ({
  id, batchId: `b-${id}`, good: 'jewelry' as const, qty: 1,
  weightGrams: GOOD_PHYSICAL.jewelry.weightGrams,
  volumeMl: GOOD_PHYSICAL.jewelry.volumeMl,
  ownerBefore: 77 as const, ownerAfter: 'treasury' as const,
  custodianOwner: 77 as const, carrierOwner: 88 as const,
  fromKey: '2:0', toKey: '3:0', routeCells: 6, departTick: 10, etaTick: 12,
  transportFeeSilver: 12, goodsPriceSilver: prices.jewelry,
  paymentMode: 'cod' as const, escrowSilver: prices.jewelry,
  insuranceSilver, guaranteeSilver,
});

for (const [state, word] of [['lost', 'ضاعت'], ['damaged', 'اتلفت']] as const) {
  const ledger = new ShipmentLedger();
  ok(`${state} shipment reserved`,
    ledger.reserve(mk(state, 200.5, 50), carrier, dest).ok);
  ok(`${state} picked up`, ledger.transition(state, 'picked_up', { tick: 10 }).ok);
  const claim = ledger.transition(state, state, { tick: 11 });
  ok(`${state} claim ok`, claim.ok, claim.reasonAr);
  ok(`${state} claim names gold part`,
    claim.reasonAr.includes(word) && /تعويضك \d+ ذهب/.test(claim.reasonAr),
    claim.reasonAr);
  ok(`${state} claim not raw silver count`,
    !/تعويضك \d{3}/.test(claim.reasonAr), claim.reasonAr);
  ok(`${state} claim keeps half silver`,
    claim.reasonAr.includes('2 ذهب و50.5 فضة'), claim.reasonAr);
  for (const line of claim.reasonAr.split('\n')) {
    ok('grammar gate passes', checkGrammar(line).pass, line);
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

const small = new ShipmentLedger();
small.reserve(mk('small', 5, 20), carrier, dest);
small.transition('small', 'picked_up', { tick: 10 });
const smallClaim = small.transition('small', 'lost', { tick: 11 });
ok('under-gold compensation stays silver',
  /تعويضك 25 فضة/.test(smallClaim.reasonAr)
    && !smallClaim.reasonAr.includes('ذهب'), smallClaim.reasonAr);

ok('half silver named by its half',
  formatSilverAr(250.5) === '2 ذهب و50.5 فضة', formatSilverAr(250.5));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31589 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
