// V3.1556 — supply-contract escrow is quantity x unit price in
// silver and routinely passes one gold, but the offer line, accept
// toast and settle toast named the raw silver count («ضمان 300
// فضة»), hiding the gold part beside faces that already name gold
// and silver (V3.1554/V3.1555).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { formatSilverAr } from '../src/game/silver';
import {
  acceptSupplyOffer, deliverSupplyContract, deriveSupplyOffers,
  settleSupplyContract,
} from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1556, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31556-supply-contract-silver-name-test.ts'"));

const s: any = createFreshGameState(1767225600000, 11, createSeededRng(11));
const owner = s.citizens[0];
owner.wealth = 500; owner.wageSilver = 0;
const cube = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
const emptyStore = Object.fromEntries(
  ['seeds','wheat','flour','bread','cotton','flax','cloth','clothes','hide','leather','shoes','tools','meal','drink','fish','crops','fruit','lamb','beef']
    .map((k) => [k, 0]));
s.chains.stores[`${cube.id}:0`] = { ...emptyStore, crops: 0, bread: 30 };
s.warehouse.crops = 50; s.warehouse.bread = 0;
s.prices = { ...s.prices, crops: 30 };
s.supplyContracts = [];

const offer = deriveSupplyOffers(s).find((o) => o.kind === 'supply');
ok('supply offer derived', !!offer, JSON.stringify(deriveSupplyOffers(s).map((o) => o.kind)));
const escrow = offer?.escrowSilver ?? 0;
const cap = offer?.compensationCapSilver ?? 0;
ok('escrow past a gold', escrow > 100, String(escrow));
ok('offer escrow named gold and silver',
  !!offer && offer.lineAr.includes(`ضمان ${formatSilverAr(escrow)}`),
  offer?.lineAr);
ok('offer escrow not raw silver count',
  !!offer && !offer.lineAr.includes(`${escrow} فضة`), offer?.lineAr);
ok('offer cap named gold and silver',
  !!offer && offer.lineAr.includes(`بسقف ${formatSilverAr(cap)}`),
  offer?.lineAr);

const accepted = acceptSupplyOffer(s, offer?.id ?? '');
ok('accept ok', accepted.ok, accepted.toastAr);
ok('accept escrow named gold and silver',
  accepted.toastAr.includes(`الضمان ${formatSilverAr(escrow)}`),
  accepted.toastAr);
ok('accept escrow not raw silver count',
  !accepted.toastAr.includes(`${escrow} فضة`), accepted.toastAr);

const delivered = deliverSupplyContract(accepted.state, offer?.id ?? '');
ok('deliver ok', delivered.ok, delivered.toastAr);
const settled = settleSupplyContract(delivered.state, offer?.id ?? '');
ok('settle ok', settled.ok, settled.toastAr);
ok('settle value named gold and silver',
  settled.toastAr.includes(`سُوّي العقد: ${formatSilverAr(escrow)}`),
  settled.toastAr);
ok('settle value not raw silver count',
  !settled.toastAr.includes(`${escrow} فضة`), settled.toastAr);

// Partial breach: delivered value, refund and cap all named.
const partialState: any = {
  ...accepted.state,
  totalMonths: (accepted.state.totalMonths ?? 0) + 2,
  supplyContracts: (accepted.state.supplyContracts ?? []).map((c: any) => ({
    ...c, deliveredQuantity: 4, status: 'promised',
  })),
};
const deliveredValue = 4 * (offer?.unitPriceSilver ?? 0);
const refund = escrow - deliveredValue;
const partial = settleSupplyContract(partialState, offer?.id ?? '');
ok('partial settle ok', partial.ok, partial.toastAr);
ok('partial paid named gold and silver',
  partial.toastAr.includes(`دُفع ${formatSilverAr(deliveredValue)}`),
  partial.toastAr);
ok('partial refund named gold and silver',
  partial.toastAr.includes(`رُد ${formatSilverAr(refund)}`),
  partial.toastAr);
ok('partial cap named gold and silver',
  partial.toastAr.includes(`بسقف ${formatSilverAr(cap)}`),
  partial.toastAr);

ok('every line under 12 words',
  [offer?.lineAr ?? '', accepted.toastAr, settled.toastAr, partial.toastAr]
    .flatMap((m) => m.split('\n'))
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  [offer?.lineAr, accepted.toastAr, settled.toastAr, partial.toastAr].join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31556 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
