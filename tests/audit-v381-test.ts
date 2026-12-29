/**
 * V3.81 — remaining Gemini/ChatGPT audit, failing-first (dev only).
 * Gemini: optional buyer/network/owner-shop fields could be deleted
 * to bypass checks; volume must be calibrated from a realistic
 * material table (40/80 L stays a declared test value, never derived
 * from the largest ml/g); corrupt maxVolumeMl must be rejected
 * strictly without throwing.
 * ChatGPT: owner vs custody separation, reserved stock is never
 * consumed, batch origin survives split AND merge, gram/ml units,
 * atomic idempotent settlement, crop quality = seed base with
 * separate tool/fertilizer/soil/water factors, never above seed
 * quality without a real consumed input.
 * Run: bun tests/audit-v381-test.ts
 */
import assert from 'node:assert/strict';
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY, CAPACITY_CALIBRATION,
  acceptDecision, executeCrossOwnerStorageSale, remainingCapacity,
  resolveLinkedShops, signedCapacityAr, storagePressure,
  validateShipment, type StorageFacility,
} from '../src/game/storageDistribution';
import {
  calculateCapacity, CapacityLedger, planInternalTransfer,
  executeConfirmedCrossOwnerSale,
} from '../src/game/capacityLedger';
import {
  addOpeningBatch, auditLedger, createProductionLedger, deserializeLedger,
  executeRecipe, mergeBatches, provenanceOf, releaseReservation,
  reserveBatch, serializeLedger, settleSale, spoilBatch, transferBatch,
  PRODUCTION_RECIPES, PRODUCTION_RESOURCES,
  type ProductionContext, type ProductionLedger,
} from '../src/game/productionLedger';
import { createInitialPrices } from '../src/game/constants';

let passed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { console.error(`FAIL ${name}`); throw e; }
}
const shop = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop', kind: 'shop', owner, row: 0, col: 0, stock });
const warehouse = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'warehouse_bldg', kind: 'warehouse', owner, row: 0, col: 0, stock });
const prices = createInitialPrices();
const saleArgs = () => ({
  seller: shop('2:0', 77, { bread: 20 }), buyer: shop('3:0', 'treasury', {}),
  good: 'bread' as const, qty: 4, prices, pressure: {}, buyerCashSilver: 100000,
  tick: 60, seq: 1, receiptId: 'audit-1', prevReceipt: null,
  allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77,
});

// ── Gemini 1: deleting optional fields must not bypass checks ───────
test('sale: buyer network / destination decision / reserved are mandatory', () => {
  assert.equal(executeCrossOwnerStorageSale(saleArgs()).ok, true, 'complete sale ok');
  for (const field of ['buyerNetworkKeys', 'allowWarehouseDestination', 'buyerReserved', 'executorOwner'] as const) {
    const args: Record<string, unknown> = { ...saleArgs(), receiptId: `audit-del-${field}` };
    delete args[field]; // the bypass: delete the field, skip the check
    const r = executeCrossOwnerStorageSale(args as never);
    assert.equal(r.ok, false, `sale without ${field} must be refused`);
    assert.equal(r.sellerStock.bread, 20, 'stock untouched');
    assert.equal(r.receipt, null);
  }
  // Empty/wrong-typed network is also a refusal, not a pass.
  assert.equal(executeCrossOwnerStorageSale({ ...saleArgs(), buyerNetworkKeys: [] }).ok, false);
  assert.equal(executeCrossOwnerStorageSale({ ...saleArgs(), buyerNetworkKeys: '3:0' as never }).ok, false);
  assert.equal(executeCrossOwnerStorageSale({ ...saleArgs(), allowWarehouseDestination: 'yes' as never }).ok, false);
  // Merge decision: only the seller (source owner) executes; the
  // buyer executing out of the seller's shop is refused until an
  // explicit delegation/contract feature exists.
  const buyerExecutes = executeCrossOwnerStorageSale({ ...saleArgs(), receiptId: 'audit-buyer-exec', executorOwner: 'treasury' });
  assert.equal(buyerExecutes.ok, false, 'buyer cannot execute the sale');
  assert.equal(buyerExecutes.sellerStock.bread, 20);
  assert.equal(executeCrossOwnerStorageSale({ ...saleArgs(), receiptId: 'audit-third-exec', executorOwner: 99 }).ok, false,
    'third party cannot execute either');
  // Confirmed-sale wrapper inherits the same law.
  const ledger = new CapacityLedger();
  const noNet: Record<string, unknown> = { ...saleArgs() };
  delete noNet.buyerNetworkKeys;
  assert.equal(executeConfirmedCrossOwnerSale(ledger, noNet as never).ok, false);
  assert.equal(ledger.hasConfirmedDeal('audit-1'), false, 'refused sale does not burn deal id');
});

test('transfer/reserve: owner network + destination reserved are mandatory', () => {
  const wh = warehouse('1:0', 'treasury', { bread: 20 });
  const own = shop('2:0', 'treasury', {});
  const full = { from: wh, to: own, good: 'bread' as const, qty: 4, destinationReserved: {}, networkKeys: ['1:0', '2:0'] };
  assert.equal(planInternalTransfer(full).ok, true);
  for (const field of ['networkKeys', 'destinationReserved'] as const) {
    const args: Record<string, unknown> = { ...full };
    delete args[field];
    assert.equal(planInternalTransfer(args as never).ok, false, `transfer without ${field} refused`);
  }
  // Reserved shelf deleted = overfill; declared reserved blocks it.
  const nearlyFull = shop('2:0', 'treasury', { bread: 40 }); // room 4
  assert.equal(planInternalTransfer({ ...full, to: nearlyFull, destinationReserved: { bread: 4 } }).qty, 0);
  const ledger = new CapacityLedger();
  assert.equal(ledger.reserve({ id: 'a1', facility: own, good: 'bread', qty: 1, actorOwner: 'treasury', networkKeys: ['2:0'] }).ok, true);
  const noNet: Record<string, unknown> = { id: 'a2', facility: own, good: 'bread', qty: 1, actorOwner: 'treasury' };
  assert.equal(ledger.reserve(noNet as never).ok, false, 'reserve without network refused');
  assert.equal(ledger.reserve({ id: 'a3', facility: own, good: 'bread', qty: 0.5, actorOwner: 'treasury', networkKeys: ['2:0'] }).ok, false,
    'fractional reservation qty refused (no zero-qty reservation)');
});

test('owner shop list (storageLinks) is mandatory at the API', () => {
  const wh = warehouse('1:0', 'treasury', {});
  const shops = [shop('2:0', 'treasury'), shop('5:0', 77)];
  const explicit = resolveLinkedShops(wh, shops, ['2:0', '5:0']);
  assert.deepEqual(explicit.shops.map(s => s.key), ['2:0'], 'cross-owner link still rejected');
  const deleted = resolveLinkedShops(wh, shops, undefined as never);
  assert.equal(deleted.shops.length, 0, 'deleted owner-shop list serves nobody');
  assert.ok(deleted.rejectedAr.length > 0);
  assert.equal(resolveLinkedShops(wh, shops, '2:0' as never).shops.length, 0);
  assert.deepEqual(resolveLinkedShops(wh, shops, []).shops, [], 'explicit empty group = owner chose none');
});

test('capacity calc: reserved must be declared; corrupt capacity never throws', () => {
  assert.equal(calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'bread', qty: 1 } }).ok, true);
  const noRes: Record<string, unknown> = { capacity: SHOP_CAPACITY, current: {}, incoming: { good: 'bread', qty: 1 } };
  assert.equal(calculateCapacity(noRes as never).ok, false, 'deleted reserved refused');
  const noResAccept: Record<string, unknown> = { stock: {}, good: 'bread', qty: 1, capacity: SHOP_CAPACITY, facilityAr: 'المحل' };
  assert.equal(acceptDecision(noResAccept as never).ok, false, 'acceptDecision without reserved refused');
  for (const bad of [null, undefined, {}, { weightGrams: NaN, volumeMl: 40000 }, { weightGrams: 20000 }, 'x']) {
    let out: ReturnType<typeof calculateCapacity> | undefined;
    assert.doesNotThrow(() => { out = calculateCapacity({ capacity: bad as never, current: {}, reserved: {} }); });
    assert.equal(out!.ok, false, `corrupt capacity ${JSON.stringify(bad)} rejected`);
    assert.doesNotThrow(() => acceptDecision({ stock: {}, reserved: {}, good: 'bread', qty: 1, capacity: bad as never, facilityAr: 'المحل' }));
  }
});

// ── Gemini 2: volume calibration from realistic material table ──────
test('volume: 40/80L is a declared test value, not max ml/g derivation', () => {
  assert.equal(SHOP_CAPACITY.volumeMl, 40_000);
  assert.equal(WAREHOUSE_CAPACITY.volumeMl, 80_000);
  const maxMlPerGram = Math.max(...Object.values(GOOD_PHYSICAL).map(p => p.volumeMl / p.weightGrams));
  // Deriving shop volume from the fluffiest good (cotton) would give
  // 20,000 g * 7.5 ml/g = 150 L — the huge invented number, rejected.
  assert.ok(maxMlPerGram > 7);
  assert.notEqual(SHOP_CAPACITY.volumeMl, Math.round(SHOP_CAPACITY.weightGrams * maxMlPerGram));
  assert.equal(CAPACITY_CALIBRATION.shopVolumeIsTestValue, true);
  assert.equal(CAPACITY_CALIBRATION.warehouseVolumeIsTestValue, true);
  assert.equal(CAPACITY_CALIBRATION.averageMlPerGram, 2, '40L/20kg and 80L/40kg both = 2 ml/g average');
  // Weighted median of materials (by target stock) is 1.5 ml/g:
  // the play-calibration proposal range is 1.5-2.0 ml/g (shop
  // 30-40 L, warehouse 60-80 L), a proposal, not owner constants.
  assert.equal(CAPACITY_CALIBRATION.weightedMedianMlPerGram, 1.5);
  assert.deepEqual([...CAPACITY_CALIBRATION.proposalRangeMlPerGram], [1.5, 2]);
  assert.equal(CAPACITY_CALIBRATION.isOwnerDecision, false);
  assert.equal(CAPACITY_CALIBRATION.isPlayCalibrationProposal, true);
  // ONE adopted test calibration: 40/80 L. Gemini 65/140 L rejected;
  // his 27-material heavy-unit table is not adopted as-is.
  assert.deepEqual(CAPACITY_CALIBRATION.adoptedTestVolumeMl, { shop: 40_000, warehouse: 80_000 });
  assert.notEqual(SHOP_CAPACITY.volumeMl, CAPACITY_CALIBRATION.rejectedVolumeMl.shop);
  assert.notEqual(WAREHOUSE_CAPACITY.volumeMl, CAPACITY_CALIBRATION.rejectedVolumeMl.warehouse);
  // Small base units stay: heavy Gemini units (stone 8kg, wood 6kg,
  // wheat/iron 5kg) would break recipes/prices and a 20kg shop.
  assert.equal(GOOD_PHYSICAL.wheat.weightGrams, 500);
  assert.equal(GOOD_PHYSICAL.iron.weightGrams, 3000);
  assert.equal(GOOD_PHYSICAL.wood.weightGrams, 2000);
  assert.equal(GOOD_PHYSICAL.stone.weightGrams, 5000);
  for (const [good, phys] of Object.entries(GOOD_PHYSICAL))
    assert.ok(phys.weightGrams <= 5000, `${good} base unit stays small (<=5kg)`);
  assert.ok(Math.floor(SHOP_CAPACITY.weightGrams / GOOD_PHYSICAL.stone.weightGrams) >= 4,
    'heaviest unit still allows several units in a 20kg shop');
  // Realistic bulk densities (g/ml): water 1, stone denser, bread and
  // cotton lighter; every good inside a physical band, none absurd.
  const density = (g: keyof typeof GOOD_PHYSICAL) => GOOD_PHYSICAL[g].weightGrams / GOOD_PHYSICAL[g].volumeMl;
  assert.equal(density('water'), 1);
  assert.ok(density('stone') > density('water') && density('water') > density('bread') && density('bread') > density('cotton'));
  for (const [good, p] of Object.entries(GOOD_PHYSICAL)) {
    assert.ok(Number.isFinite(p.weightGrams) && p.weightGrams > 0, `${good} grams`);
    assert.ok(Number.isFinite(p.volumeMl) && p.volumeMl > 0, `${good} ml`);
    assert.ok(density(good as never) >= 0.1 && density(good as never) <= 5, `${good} density realistic`);
  }
});

// ── Gemini 3: corrupt maxVolumeMl / carrier strict, never throws ────
test('shipment: carrier mandatory; corrupt maxVolumeMl rejected, no throw', () => {
  const phys = GOOD_PHYSICAL.bread;
  const mk = () => ({
    id: 's1', batchId: 'b1', good: 'bread' as const, qty: 2,
    weightGrams: 2 * phys.weightGrams, volumeMl: 2 * phys.volumeMl,
    ownerBefore: 'treasury' as const, ownerAfter: 77, custodianOwner: 'treasury' as const,
    carrierOwner: 88, fromKey: '1:0', toKey: '3:0', routeCells: 5,
    departTick: 1, etaTick: 5, transportFeeSilver: 3, goodsPriceSilver: 20,
    paymentMode: 'cod' as const, escrowSilver: 20, insuranceSilver: 2, guaranteeSilver: 0,
  });
  const carrier = { carrierId: 'c1', owner: 88, maxWeightGrams: 20000, maxVolumeMl: 20000, reputation: 50 };
  assert.equal(validateShipment(mk(), carrier).ok, true);
  assert.equal(validateShipment(mk(), undefined as never).ok, false, 'deleted carrier cannot bypass capacity');
  for (const bad of [NaN, undefined, null, '20000', -1, 0, Infinity]) {
    let out: ReturnType<typeof validateShipment> | undefined;
    assert.doesNotThrow(() => { out = validateShipment(mk(), { ...carrier, maxVolumeMl: bad as never }); },
      `maxVolumeMl=${String(bad)} must not throw`);
    assert.equal(out!.ok, false, `maxVolumeMl=${String(bad)} rejected (NaN comparison must not pass)`);
    assert.doesNotThrow(() => { out = validateShipment(mk(), { ...carrier, maxWeightGrams: bad as never }); });
    assert.equal(out!.ok, false, `maxWeightGrams=${String(bad)} rejected`);
  }
  for (const badShipment of [null, undefined, {}, { ...mk(), qty: NaN }, { ...mk(), transportFeeSilver: NaN },
    { ...mk(), escrowSilver: NaN, guaranteeSilver: NaN }, { ...mk(), etaTick: NaN }, { ...mk(), good: 'zzz' }]) {
    let out: ReturnType<typeof validateShipment> | undefined;
    assert.doesNotThrow(() => { out = validateShipment(badShipment as never, carrier); });
    assert.equal(out!.ok, false, `corrupt shipment rejected: ${JSON.stringify(badShipment)}`);
  }
});

// ── ChatGPT: production ledger ──────────────────────────────────────
function ctx(over: Partial<ProductionContext> = {}): ProductionContext {
  return {
    tick: 10, locationId: 'farm-1', ownerId: 'citizen-1', custodyId: 'farmer-1',
    season: 'spring', soilFertility: 80, availableWorkers: 2,
    soilYieldPermille: 1000, seasonYieldPermille: 1000, labourYieldPermille: 1000,
    ...over,
  };
}
let refN = 0;
function addStock(ledger: ProductionLedger, resource: string, quantity: number,
  quality = 900, owner = 'citizen-1', custody = 'farmer-1', location = 'farm-1'): ProductionLedger {
  const r = addOpeningBatch(ledger, {
    resource, quantity, ownerId: owner, locationId: location, custodyId: custody,
    qualityPermille: quality, tick: 1, reason: 'genesis', openingReference: `v381-open-${++refN}`,
  });
  assert.equal(r.ok, true, r.ok ? '' : r.error.message);
  if (!r.ok) throw new Error(r.error.message);
  return r.value.ledger;
}
const batchOf = (l: ProductionLedger, resource: string) =>
  Object.values(l.batches).find(b => b.resource === resource && b.remaining > 0)!;
const sow = PRODUCTION_RECIPES.find(r => r.id === 'sow_wheat')!;

test('units are grams and millilitres everywhere, no kg/L confusion', () => {
  assert.equal(PRODUCTION_RESOURCES.water.massGramsPerUnit, 1000);
  assert.equal(PRODUCTION_RESOURCES.water.volumeMlPerUnit, 1000, '1 unit water = 1000 g = 1000 ml');
  assert.equal(PRODUCTION_RESOURCES.seeds.massGramsPerUnit, GOOD_PHYSICAL.seeds.weightGrams);
  assert.equal(PRODUCTION_RESOURCES.seeds.volumeMlPerUnit, GOOD_PHYSICAL.seeds.volumeMl);
  for (const def of Object.values(PRODUCTION_RESOURCES)) {
    assert.ok(Number.isFinite(def.massGramsPerUnit) && def.massGramsPerUnit > 0, `${def.id} g`);
    assert.ok(Number.isFinite(def.volumeMlPerUnit) && def.volumeMlPerUnit > 0, `${def.id} ml`);
  }
  assert.equal(SHOP_CAPACITY.weightGrams, 20_000, '20 kg stored as grams');
  assert.equal(WAREHOUSE_CAPACITY.volumeMl, 80_000, '80 L stored as ml');
});

test('reserved batch quantity is never consumed, transferred, sold or spoiled', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1); ledger = addStock(ledger, 'water', 1); ledger = addStock(ledger, 'tools', 1);
  const seed = batchOf(ledger, 'seeds');
  const res = reserveBatch(ledger, {
    id: 'res-1', batchId: seed.id, quantity: 1, ownerId: 'citizen-1',
    custodyId: 'farmer-1', tick: 2, referenceId: 'order-1',
  });
  assert.equal(res.ok, true, res.ok ? '' : res.error.message);
  if (!res.ok) return;
  ledger = res.value.ledger;
  assert.equal(executeRecipe(ledger, sow, ctx(), 'run-reserved').ok, false, 'reserved seed cannot be planted');
  assert.equal(transferBatch(ledger, {
    sourceBatchId: seed.id, quantity: 1, toLocationId: 'farm-2', toCustodyId: 'farmer-1',
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 3, idempotencyKey: 'mv-reserved', referenceId: 'r',
  }).ok, false, 'reserved seed cannot move');
  assert.equal(settleSale(ledger, { buyer: 1_000_000, 'citizen-1': 0 }, {
    sourceBatchId: seed.id, quantity: 1, buyerId: 'buyer', sellerCustodyId: 'farmer-1', executorId: 'citizen-1',
    toLocationId: 'farm-2', toCustodyId: 'buyer', tick: 3,
    idempotencyKey: 'sale-reserved', referenceId: 'd', priceMilliSilverPerUnit: 6000,
  }).ok, false, 'reserved seed cannot be sold');
  assert.equal(spoilBatch(ledger, {
    batchId: seed.id, quantity: 1, actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 3, idempotencyKey: 'spoil-reserved', referenceId: 'rot',
  }).ok, false, 'reserved seed cannot spoil away');
  // Wrong owner/custody cannot reserve; over-reserve and dup id refused.
  assert.equal(reserveBatch(ledger, {
    id: 'res-2', batchId: seed.id, quantity: 1, ownerId: 'citizen-1', custodyId: 'thief',
    tick: 2, referenceId: 'x',
  }).ok, false);
  assert.equal(reserveBatch(ledger, {
    id: 'res-1', batchId: seed.id, quantity: 0.5, ownerId: 'citizen-1', custodyId: 'farmer-1',
    tick: 2, referenceId: 'x',
  }).ok, false, 'duplicate reservation id');
  // Release frees it; then planting works. Double release refused.
  const rel = releaseReservation(ledger, 'res-1');
  assert.equal(rel.ok, true, rel.ok ? '' : rel.error.message);
  if (!rel.ok) return;
  assert.equal(releaseReservation(rel.value.ledger, 'res-1').ok, false);
  assert.equal(executeRecipe(rel.value.ledger, sow, ctx(), 'run-after-release').ok, true);
  // Reservation survives save/restore and still blocks consumption.
  const restored = deserializeLedger(serializeLedger(ledger));
  assert.equal(restored.ok, true, restored.ok ? '' : restored.error.message);
  if (restored.ok) assert.equal(executeRecipe(restored.value, sow, ctx(), 'run-restored-res').ok, false);
});

test('owner vs custody: only the custodian acting for the owner moves stock', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 10, 900, 'citizen-1', 'farmer-1', 'warehouse-1');
  const src = batchOf(ledger, 'seeds');
  const move = (actorOwnerId: string, actorCustodyId: string, key: string) => transferBatch(ledger, {
    sourceBatchId: src.id, quantity: 4, toLocationId: 'farm-1', toCustodyId: 'carrier-1',
    actorOwnerId, actorCustodyId, tick: 2, idempotencyKey: key, referenceId: 'restock',
  });
  assert.equal(move('citizen-1', 'thief', 'mv-thief').ok, false, 'non-custodian cannot move');
  assert.equal(move('other-owner', 'farmer-1', 'mv-other').ok, false, 'custodian of another owner cannot move');
  const okMove = move('citizen-1', 'farmer-1', 'mv-ok');
  assert.equal(okMove.ok, true, okMove.ok ? '' : okMove.error.message);
  if (okMove.ok) {
    assert.equal(okMove.value.batch.ownerId, 'citizen-1', 'custody changed, owner did not');
    assert.equal(okMove.value.batch.custodyId, 'carrier-1');
  }
  // Sale: seller custody must match; buyer becomes owner AND custodian side.
  assert.equal(settleSale(ledger, { buyer: 1_000_000, 'citizen-1': 0 }, {
    sourceBatchId: src.id, quantity: 1, buyerId: 'buyer', sellerCustodyId: 'thief', executorId: 'citizen-1',
    toLocationId: 'farm-1', toCustodyId: 'buyer', tick: 3,
    idempotencyKey: 'sale-thief', referenceId: 'd', priceMilliSilverPerUnit: 6000,
  }).ok, false);
});

test('split and merge keep batch origin; merge conserves and never upgrades quality', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'wheat', 10, 800, 'citizen-1', 'farmer-1', 'warehouse-1');
  const src = batchOf(ledger, 'wheat');
  const split = transferBatch(ledger, {
    sourceBatchId: src.id, quantity: 4, toLocationId: 'warehouse-1', toCustodyId: 'farmer-1',
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 2, idempotencyKey: 'split-1', referenceId: 'split',
  });
  assert.equal(split.ok, true, split.ok ? '' : split.error.message);
  if (!split.ok) return;
  ledger = split.value.ledger;
  assert.deepEqual(split.value.batch.parentBatchIds, [src.id], 'split child names its origin');
  const merged = mergeBatches(ledger, {
    sourceBatchIds: [src.id, split.value.batch.id], actorOwnerId: 'citizen-1',
    actorCustodyId: 'farmer-1', tick: 3, idempotencyKey: 'merge-1', referenceId: 'merge',
  });
  assert.equal(merged.ok, true, merged.ok ? '' : merged.error.message);
  if (!merged.ok) return;
  assert.equal(merged.value.batch.remaining, 10, 'merge conserves quantity');
  assert.deepEqual([...merged.value.batch.parentBatchIds].sort(), [src.id, split.value.batch.id].sort());
  assert.ok(provenanceOf(merged.value.ledger, merged.value.batch.id).includes(src.id));
  assert.ok(auditLedger(merged.value.ledger).ok, auditLedger(merged.value.ledger).problems.join(';'));
  assert.equal(mergeBatches(merged.value.ledger, {
    sourceBatchIds: [src.id, split.value.batch.id], actorOwnerId: 'citizen-1',
    actorCustodyId: 'farmer-1', tick: 4, idempotencyKey: 'merge-1', referenceId: 'merge',
  }).ok, false, 'duplicate merge key refused');
  // Mixed quality merge: weighted floor, never above the best input.
  let l2 = createProductionLedger();
  l2 = addStock(l2, 'wheat', 1, 1000); l2 = addStock(l2, 'wheat', 3, 500);
  const ids = Object.values(l2.batches).map(b => b.id);
  const m2 = mergeBatches(l2, {
    sourceBatchIds: ids, actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 3, idempotencyKey: 'merge-q', referenceId: 'merge',
  });
  assert.equal(m2.ok, true, m2.ok ? '' : m2.error.message);
  if (m2.ok) assert.equal(m2.value.batch.qualityPermille, 625, 'weighted average, no free upgrade');
  // Different custody cannot merge (owner/custody separation).
  let l3 = createProductionLedger();
  l3 = addStock(l3, 'wheat', 1, 900, 'citizen-1', 'farmer-1');
  l3 = addStock(l3, 'wheat', 1, 900, 'citizen-1', 'someone-else');
  assert.equal(mergeBatches(l3, {
    sourceBatchIds: Object.values(l3.batches).map(b => b.id),
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 3, idempotencyKey: 'merge-custody', referenceId: 'merge',
  }).ok, false);
});

test('settlement is atomic and idempotent; zero-total sale moves nothing', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 10, 900, 'shop-owner', 'shopkeeper', 'shop-1');
  const src = batchOf(ledger, 'seeds');
  const balances = { 'citizen-1': 100_000, 'shop-owner': 5_000 };
  const args = {
    sourceBatchId: src.id, quantity: 2, buyerId: 'citizen-1', sellerCustodyId: 'shopkeeper', executorId: 'shop-owner',
    toLocationId: 'farm-1', toCustodyId: 'farmer-1', tick: 3,
    idempotencyKey: 'sale-atomic', referenceId: 'deal-atomic', priceMilliSilverPerUnit: 6_000,
  };
  const sale = settleSale(ledger, balances, args);
  assert.equal(sale.ok, true, sale.ok ? '' : sale.error.message);
  if (!sale.ok) return;
  assert.equal(sale.value.balances['citizen-1'] + sale.value.balances['shop-owner'], 105_000, 'total conserved');
  const dup = settleSale(sale.value.ledger, sale.value.balances, args);
  assert.equal(dup.ok, false, 'same settlement key never settles twice');
  if (!dup.ok) assert.equal(dup.error.code, 'DUPLICATE_MOVEMENT');
  // Tiny quantity rounding to a zero total = free goods: refused.
  assert.equal(settleSale(ledger, balances, {
    ...args, quantity: 0.000001, idempotencyKey: 'sale-tiny', priceMilliSilverPerUnit: 1,
  }).ok, false, 'zero milli-silver total refused');
  assert.equal(ledger.batches[src.id].remaining, 10, 'original ledger untouched by all of it');
  // Buyer executing the settlement out of the seller's batch: refused
  // (delegation/contract is a later explicit feature).
  assert.equal(settleSale(ledger, balances, { ...args, executorId: 'citizen-1', idempotencyKey: 'sale-buyer-exec' }).ok, false,
    'buyer cannot execute settlement');
  const noExec: Record<string, unknown> = { ...args, idempotencyKey: 'sale-no-exec' };
  delete noExec.executorId;
  assert.equal(settleSale(ledger, balances, noExec as never).ok, false, 'deleted executor refused');
});

test('crop quality: seed base, separate tool/fertilizer/soil/water factors', () => {
  const grow = (over: {
    seedQ?: number; waterQ?: number; toolQ?: number; fertQ?: number | null;
    soil?: number;
  }, runId: string) => {
    let l = createProductionLedger();
    l = addStock(l, 'seeds', 1, over.seedQ ?? 900);
    l = addStock(l, 'water', 1, over.waterQ ?? 900);
    l = addStock(l, 'tools', 1, over.toolQ ?? 900);
    if (over.fertQ !== null && over.fertQ !== undefined) l = addStock(l, 'fertilizer', 1, over.fertQ);
    const r = executeRecipe(l, sow, ctx({ soilYieldPermille: over.soil ?? 1000 }), runId);
    assert.equal(r.ok, true, r.ok ? '' : r.error.message);
    if (!r.ok) throw new Error('grow failed');
    return r.value;
  };
  const base = grow({}, 'run-factors-base');
  const f = base.run.qualityFactors;
  assert.equal(f.seedPermille, 900, 'seed quality is the base');
  for (const k of ['toolPermille', 'soilPermille', 'waterPermille'] as const)
    assert.ok(f[k] >= 0 && f[k] <= 1000, `${k} separate factor capped at 1000`);
  assert.equal(f.fertilizerBonusPermille, 0, 'no fertilizer consumed = no bonus');
  const wheatOf = (l: ProductionLedger) =>
    Object.values(l.batches).filter(b => b.resource === 'wheat').reduce((s, b) => s + b.remaining, 0);
  const qualityOf = (l: ProductionLedger) =>
    Object.values(l.batches).find(b => b.resource === 'wheat')!.qualityPermille;
  assert.ok(qualityOf(base.ledger) <= 900, 'output quality never above seed');
  // Each factor independently bites.
  assert.ok(wheatOf(grow({ toolQ: 150 }, 'run-factors-tool').ledger) < wheatOf(base.ledger), 'worn tool reduces yield');
  assert.ok(wheatOf(grow({ waterQ: 200 }, 'run-factors-water').ledger) < wheatOf(base.ledger), 'poor water reduces yield');
  assert.ok(wheatOf(grow({ soil: 500 }, 'run-factors-soil').ledger) < wheatOf(base.ledger), 'poor soil reduces yield');
  // Worthless fertilizer (quality 0) grants no bonus; real fertilizer
  // grants a bonus, but output QUALITY still never exceeds the seed.
  const junk = grow({ fertQ: 0 }, 'run-factors-junkfert');
  assert.equal(junk.run.qualityFactors.fertilizerBonusPermille, 0, 'quality-0 fertilizer = no real input');
  assert.equal(wheatOf(junk.ledger), wheatOf(base.ledger));
  const real = grow({ fertQ: 1000 }, 'run-factors-realfert');
  assert.ok(real.run.qualityFactors.fertilizerBonusPermille > 0);
  assert.ok(wheatOf(real.ledger) > wheatOf(base.ledger), 'real fertilizer raises yield');
  assert.ok(qualityOf(real.ledger) <= 900, 'even with fertilizer, quality <= seed quality');
  // Gemini boundary: seed quality is a MULTIPLICATIVE gate. A damaged
  // seed (43 permille) with excellent tools/fertilizer/water/soil
  // yields at most ~4.79% of a good crop — inputs cannot rescue it.
  const damaged = grow({ seedQ: 43, fertQ: 1000, toolQ: 1000, waterQ: 1000 }, 'run-factors-damaged');
  const goodCrop = grow({ seedQ: 1000, fertQ: 1000, toolQ: 1000, waterQ: 1000 }, 'run-factors-goodcrop');
  const ratio = wheatOf(damaged.ledger) / wheatOf(goodCrop.ledger);
  assert.ok(ratio <= 0.0479 + 1e-9, `damaged seed ratio ${ratio} must stay <= 4.79% of good crop`);
  assert.ok(ratio > 0, 'damaged seed is tiny, not magically zero or rescued');
  // Zero seeds = zero crop; zero-quality seed = zero crop.
  let noSeed = createProductionLedger();
  noSeed = addStock(noSeed, 'water', 1); noSeed = addStock(noSeed, 'tools', 1);
  assert.equal(executeRecipe(noSeed, sow, ctx(), 'run-zero-seeds').ok, false, 'zero seeds, zero crop');
  let deadSeed = createProductionLedger();
  deadSeed = addStock(deadSeed, 'seeds', 1, 0); deadSeed = addStock(deadSeed, 'water', 1); deadSeed = addStock(deadSeed, 'tools', 1);
  assert.equal(executeRecipe(deadSeed, sow, ctx(), 'run-zero-quality').ok, false, 'zero-quality seed, zero crop');
});

test('corrupt context/save rejected strictly, never throws', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1); ledger = addStock(ledger, 'water', 1); ledger = addStock(ledger, 'tools', 1);
  assert.equal(executeRecipe(ledger, sow, ctx({ soilFertility: NaN }), 'run-nan-soil').ok, false);
  assert.equal(executeRecipe(ledger, sow, ctx({ availableWorkers: NaN }), 'run-nan-workers').ok, false);
  assert.equal(executeRecipe(ledger, sow, ctx({ ownerId: '' }), 'run-no-owner').ok, false);
  const json = serializeLedger(ledger);
  for (const mutate of [
    (s: Record<string, unknown>) => { (Object.values(s.batches as object)[0] as Record<string, unknown>).parentBatchIds = 'x'; },
    (s: Record<string, unknown>) => { s.movements = [null]; },
    (s: Record<string, unknown>) => { s.reservations = { r: { id: 'r', batchId: 'ghost', quantity: 99 } }; },
    (s: Record<string, unknown>) => { s.nextBatchNumber = -1; },
  ]) {
    const tampered = JSON.parse(json) as Record<string, unknown>;
    mutate(tampered);
    let out: ReturnType<typeof deserializeLedger> | undefined;
    assert.doesNotThrow(() => { out = deserializeLedger(JSON.stringify(tampered)); });
    assert.equal(out!.ok, false, 'corrupt save rejected');
  }
});

test('signed UI data: surplus/negative shown honestly, never clipped to zero', () => {
  // Legacy over-full shop: 50 bread = 12.5kg / 45L in a 20kg/40L shop.
  const over = shop('2:0', 'treasury', { bread: 50 });
  const rem = remainingCapacity(over.stock, SHOP_CAPACITY);
  assert.equal(rem.volumeMl, -5000, 'negative remainder is signed, not clipped');
  assert.ok(rem.weightGrams > 0);
  assert.match(signedCapacityAr(rem), /فوق السعة/);
  assert.match(signedCapacityAr(rem), /-5\.0/);
  const pressure = storagePressure(over, 1);
  assert.equal(pressure.remaining.volumeMl, -5000);
  assert.equal(pressure.surplus.volumeMl, 5000, 'surplus named as positive excess');
  assert.equal(pressure.state, 'full');
  const calc = calculateCapacity({
    capacity: SHOP_CAPACITY, current: { bread: 50 }, reserved: {},
    incoming: { good: 'bread', qty: 1 },
  });
  assert.equal(calc.remaining.volumeMl, -5000, 'capacity calc remainder signed');
  assert.equal(calc.qtyAllowed, 0, 'decision quantity still clamps at zero');
  const accept = acceptDecision({
    stock: { bread: 50 }, reserved: {}, good: 'bread', qty: 1,
    capacity: SHOP_CAPACITY, facilityAr: 'المحل',
  });
  assert.equal(accept.remaining.volumeMl, -5000);
  assert.match(accept.reasonAr, /فوق السعة/);
});

console.log(`\n${passed} tests passed.`);
