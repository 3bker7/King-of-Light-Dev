import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { totalWorldSilver } from '../src/game/goldLedger';
import { deriveSupplyOffers, deriveInterdependenceLines } from '../src/game/supplyContracts';
import { isPrivateFrontierCube } from '../src/game/privateLand';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const BASE = 1767225600000;
let s = createFreshGameState(BASE, 11, createSeededRng(11));
// Frontier depth 2 exists beyond adjacent purchasable ring.
check('private frontier depth<=2 non-village exists',
  s.cubes.some((c) => isPrivateFrontierCube(s.cubes, c)));
check('frontier never village', s.cubes.filter((c) => isPrivateFrontierCube(s.cubes, c)).every((c) => !c.isVillage));

// Real private shop owner with a real store.
const owner = s.citizens[0]; const worker = s.citizens[1];
owner.wealth = 500; worker.wealth = 10;
s.citizenWealth = s.citizens.reduce((a, c) => a + Math.floor(c.wealth), 0);
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
const emptyStore = Object.fromEntries(
  ['seeds','wheat','flour','bread','cotton','flax','cloth','clothes','hide','leather','shoes','tools','meal','drink','fish','crops','fruit','lamb','beef']
    .map((k) => [k, 0]));
s.chains.stores[`${cube.id}:0`] = { ...emptyStore, crops: 0, bread: 30 } as never;
s.warehouse.crops = 50; s.warehouse.bread = 0;
s.hungerFlag = true; s.lastMonthStats.unmetFood = 12;
s.privateAds = [{ id: 'ad-test', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: worker.id }];

const offers = deriveSupplyOffers(s);
check('supply offer from real shortage+warehouse', offers.some((o) => o.kind === 'supply'));
check('rescue offer from hunger+surplus', offers.some((o) => o.kind === 'rescue'));
check('labor offer from filled seat', offers.some((o) => o.kind === 'labor_shift'));
check('no fake reward language', offers.every((o) => !/جائزة|نقاط/.test(o.lineAr)));

const silver0 = totalWorldSilver(s);
for (const kind of ['supply', 'rescue', 'labor_shift'] as const) {
  const offer = deriveSupplyOffers(s).find((o) => o.kind === kind)!;
  s = gameReducer(s, { type: 'ACCEPT_SUPPLY_OFFER', offerId: offer.id });
  const contract = s.supplyContracts!.find((c) => c.id === offer.id)!;
  check(`${kind} promised with escrow`, contract.status === 'promised' && contract.escrowSilver > 0);
  s = gameReducer(s, { type: 'DELIVER_SUPPLY_CONTRACT', contractId: offer.id });
  s = gameReducer(s, { type: 'SETTLE_SUPPLY_CONTRACT', contractId: offer.id });
  const settled = s.supplyContracts!.find((c) => c.id === offer.id)!;
  check(`${kind} settled once escrow zero`, settled.status === 'settled' && settled.escrowSilver === 0);
  const before = totalWorldSilver(s);
  s = gameReducer(s, { type: 'SETTLE_SUPPLY_CONTRACT', contractId: offer.id });
  check(`${kind} double settle no-op silver`, totalWorldSilver(s) === before);
}
check('silver conserved through promise/execute/settle', totalWorldSilver(s) === silver0,
  `${silver0} -> ${totalWorldSilver(s)}`);
check('specialization/reputation from records', deriveInterdependenceLines(s).join(' ').includes('تخصص مثبت'));
check('warehouse received rescue bread', s.warehouse.bread > 0);
check('owner store received supply crops', (s.chains.stores[`${cube.id}:0`].crops ?? 0) > 0);

// Save/hydrate + absence preserve contracts and escrow.
const offer = deriveSupplyOffers(s).find((o) => o.kind === 'state_supply' || o.kind === 'rescue');
if (offer) s = gameReducer(s, { type: 'ACCEPT_SUPPLY_OFFER', offerId: offer.id });
const persisted = serializeGameState(s, BASE);
check('contracts serialized', (persisted.supplyContracts?.length ?? 0) >= 3);
const hydrated = hydrateGameState(JSON.parse(JSON.stringify(persisted)));
check('contracts hydrate', (hydrated.supplyContracts?.length ?? 0) === (persisted.supplyContracts?.length ?? 0));
const { restored } = simulateOfflineProgress(persisted, BASE + 30 * 3600 * 1000);
check('contracts survive absence', (restored.supplyContracts?.length ?? 0) >= 3,
  JSON.stringify(restored.supplyContracts?.length));

// Forged contract dropped / escrow capped.
const forged = JSON.parse(JSON.stringify(persisted));
forged.supplyContracts.push({ id: 'forged', kind: 'supply', counterpartyCitizenId: 999999, resource: 'crops', quantity: 99, unitPriceSilver: 9, escrowSilver: 99999, status: 'promised' });
const clean = hydrateGameState(forged);
check('forged counterparty contract dropped', !clean.supplyContracts?.some((c) => c.id === 'forged'));

console.log(`v399-interdependence: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
