// V3.1555 — material-request escrow is quantity x unit price in
// silver and routinely passes one gold, but the publish (market
// and ally) and cancel messages named the raw silver count
// («بضمان 242 فضة»), hiding the gold part beside a material card
// that already names gold and silver (V3.1554).
import { readFileSync } from 'node:fs';
import {
  cancelMaterialRequest,
  publishMaterialRequest,
} from '../src/game/materialRequests';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1555, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31555-material-request-escrow-silver-name-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const rich: any = {
  ...fresh,
  gold: 1000,
  treasurySilver: 0,
  prices: { ...fresh.prices, wood: 60.5 },
  warehouse: { ...fresh.warehouse, wood: 0 },
  materialRequests: [],
};

const market = publishMaterialRequest(rich, 'market', 'wood', 4, 0);
const escrow = market.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('market publish ok', market.ok, market.messageAr);
ok('escrow past a gold', escrow > 100, String(escrow));
ok('market publish escrow named gold and silver',
  market.messageAr.includes(`بضمان ${formatSilverAr(escrow)}`),
  market.messageAr);
ok('market publish escrow not raw silver count',
  !market.messageAr.includes(`${escrow} فضة`), market.messageAr);

const ally = publishMaterialRequest(rich, 'alliance', 'wood', 4, 1);
ok('ally publish ok', ally.ok, ally.messageAr);
ok('ally publish escrow named gold and silver',
  ally.messageAr.includes(`بضمان ${formatSilverAr(escrow)}`),
  ally.messageAr);
ok('ally publish escrow not raw silver count',
  !ally.messageAr.includes(`${escrow} فضة`), ally.messageAr);

const cancel = cancelMaterialRequest(
  market.state, market.state.materialRequests?.[0]?.id ?? '');
ok('cancel ok', cancel.ok, cancel.messageAr);
ok('cancel escrow named gold and silver',
  cancel.messageAr.includes(`الضمان ${formatSilverAr(escrow)} للخزنة`),
  cancel.messageAr);
ok('cancel escrow not raw silver count',
  !cancel.messageAr.includes(`${escrow} فضة`), cancel.messageAr);

const small: any = {
  ...rich,
  prices: { ...fresh.prices, wood: 5 },
};
const smallPub = publishMaterialRequest(small, 'alliance', 'wood', 2, 1);
const smallEscrow = smallPub.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('whole silver under a gold unchanged',
  smallEscrow > 0 && smallEscrow < 100
  && smallPub.messageAr.includes(`بضمان ${smallEscrow} فضة`),
  `${smallEscrow} ${smallPub.messageAr}`);

ok('every line under 12 words',
  [market.messageAr, ally.messageAr, cancel.messageAr]
    .flatMap((m) => m.split('\n'))
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  [market.messageAr, ally.messageAr, cancel.messageAr].join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31555 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
