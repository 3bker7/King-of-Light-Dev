/**
 * V3.80 candidate — productionLedger (ChatGPT draft audited/merged).
 * Failing-first: written before the module; draft defects covered:
 * addStock reassignment, free germination floor, external quality
 * multiplier, sale without money settlement, double-planned batches,
 * custody-blind consumption, cycle ban killing wheat<->seeds loop,
 * no save/restore audit.
 */
import assert from 'node:assert/strict';
import {
  addOpeningBatch, auditLedger, createProductionLedger, deserializeLedger,
  executeRecipe, provenanceOf, serializeLedger, settleSale, spoilBatch,
  transferBatch, validateRecipeSet, PRODUCTION_RECIPES, PRODUCTION_RESOURCES,
  type ProductionContext, type ProductionLedger, type RecipeDefinition,
} from '../src/game/productionLedger';
import { germinationYieldFactor } from '../src/game/liveBourse';

let passed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { console.error(`FAIL ${name}`, e); throw e; }
}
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
  location = 'farm-1', owner = 'citizen-1', quality = 900, custody = 'farmer-1'): ProductionLedger {
  const r = addOpeningBatch(ledger, {
    resource, quantity, ownerId: owner, locationId: location, custodyId: custody,
    qualityPermille: quality, tick: 1, reason: 'genesis', openingReference: `open-${++refN}`,
  });
  assert.equal(r.ok, true, r.ok ? '' : r.error.message);
  if (!r.ok) throw new Error(r.error.message);
  return r.value.ledger; // immutable ledger: caller MUST reassign (draft bug)
}
function stockOf(ledger: ProductionLedger, resource: string, origin?: string): number {
  return Object.values(ledger.batches)
    .filter(b => b.resource === resource && (!origin || b.origin === origin))
    .reduce((s, b) => s + b.remaining, 0);
}
const sow = PRODUCTION_RECIPES.find(r => r.id === 'sow_wheat')!;

test('saved seeds grow without buying; inputs deducted, original ledger untouched', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1);
  ledger = addStock(ledger, 'water', 1);
  ledger = addStock(ledger, 'tools', 1);
  const before = JSON.stringify(ledger);
  const r = executeRecipe(ledger, sow, ctx(), 'run-saved');
  assert.equal(r.ok, true, r.ok ? '' : r.error.message);
  if (!r.ok) return;
  assert.equal(JSON.stringify(ledger), before, 'immutable input');
  // quality 900 permille germination is real: 3 * 0.9 = 2.7 wheat, straw 0.9
  assert.ok(Math.abs(stockOf(r.value.ledger, 'wheat', 'production') - 2.7) < 1e-9);
  assert.ok(Math.abs(stockOf(r.value.ledger, 'straw', 'production') - 0.9) < 1e-9);
  assert.equal(stockOf(r.value.ledger, 'seeds'), 0, 'seed consumed');
  assert.equal(stockOf(r.value.ledger, 'tools'), 1, 'tool not consumed');
  const tool = Object.values(r.value.ledger.batches).find(b => b.resource === 'tools')!;
  assert.ok(tool.qualityPermille < 900, 'tool wears instead of vanishing');
  assert.ok(r.value.run.lossGrams >= 0);
  assert.equal(r.value.run.materialInputGrams, r.value.run.outputGrams + r.value.run.lossGrams);
});

test('no seeds = no planting, nothing deducted', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'water', 5);
  ledger = addStock(ledger, 'tools', 1);
  const before = JSON.stringify(ledger);
  const r = executeRecipe(ledger, sow, ctx(), 'run-noseed');
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error.code, 'NO_INPUT');
  assert.equal(JSON.stringify(ledger), before);
});

test('dead seeds (zero quality) cannot plant; germination has no free floor', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1, 'farm-1', 'citizen-1', 0);
  ledger = addStock(ledger, 'water', 1);
  ledger = addStock(ledger, 'tools', 1);
  const r = executeRecipe(ledger, sow, ctx(), 'run-dead');
  assert.equal(r.ok, false);
  const soil = { fertility: 100, moisture: 50, salinity: 0, degradation: 0 };
  assert.equal(germinationYieldFactor(0, soil), 0, 'quality 0 germinates 0, not 40% free');
  assert.ok(germinationYieldFactor(50, soil) < germinationYieldFactor(100, soil));
});

test('better seed quality yields strictly more; output quality never exceeds seed quality', () => {
  const grow = (q: number) => {
    let l = createProductionLedger();
    l = addStock(l, 'seeds', 1, 'farm-1', 'citizen-1', q);
    l = addStock(l, 'water', 1); l = addStock(l, 'tools', 1);
    const r = executeRecipe(l, sow, ctx(), `run-q${q}`);
    assert.equal(r.ok, true, r.ok ? '' : r.error.message);
    if (!r.ok) throw new Error('grow failed');
    return r.value.ledger;
  };
  const poor = grow(500), good = grow(1000);
  assert.ok(stockOf(good, 'wheat') > stockOf(poor, 'wheat'));
  for (const b of Object.values(poor.batches).filter(b => b.origin === 'production'))
    assert.ok(b.qualityPermille <= 500, 'no free quality upgrade');
});

test('external yield factors above 1000 permille are rejected (no free multiplier)', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1); ledger = addStock(ledger, 'water', 1); ledger = addStock(ledger, 'tools', 1);
  const r = executeRecipe(ledger, sow, ctx({ soilYieldPermille: 2000 }), 'run-free');
  assert.equal(r.ok, false);
});

test('custody matters: another custodian cannot consume the batch', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1, 'farm-1', 'citizen-1', 900, 'someone-else');
  ledger = addStock(ledger, 'water', 1); ledger = addStock(ledger, 'tools', 1);
  const r = executeRecipe(ledger, sow, ctx(), 'run-custody');
  assert.equal(r.ok, false);
});

test('optional fertilizer/manure alternative: consumed only when present, bonus capped', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1); ledger = addStock(ledger, 'water', 1);
  ledger = addStock(ledger, 'tools', 1); ledger = addStock(ledger, 'manure', 1);
  const r = executeRecipe(ledger, sow, ctx(), 'run-manure');
  assert.equal(r.ok, true, r.ok ? '' : r.error.message);
  if (!r.ok) return;
  assert.equal(stockOf(r.value.ledger, 'manure'), 0, 'alternative consumed');
  assert.ok(stockOf(r.value.ledger, 'wheat') <= 3, 'bonus never exceeds recipe base output');
});

test('same batch cannot be planned twice across input groups', () => {
  const greedy: RecipeDefinition = {
    id: 'greedy', nameAr: 'جشع', version: 1,
    inputs: [
      { required: true, alternatives: [{ resource: 'wheat', amount: 1 }] },
      { required: true, alternatives: [{ resource: 'wheat', amount: 1 }] },
    ],
    outputs: [{ resource: 'flour', amount: 1, role: 'main' }],
    tools: [], workersRequired: 1, cycleSeconds: 10, minSoilFertility: 0,
    soilFertilityCost: 0, environmentalInputGrams: 0, baseYieldPermille: 1000,
  };
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'wheat', 1); // only 1, recipe needs 2 in total
  const r = executeRecipe(ledger, greedy, ctx(), 'run-greedy');
  assert.equal(r.ok, false, 'double-planning the same unit must fail');
});

test('internal transfer splits batch, keeps owner, no trade; duplicate key rejected', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 10, 'warehouse-1');
  const src = Object.values(ledger.batches)[0];
  const t = transferBatch(ledger, {
    sourceBatchId: src.id, quantity: 4, toLocationId: 'farm-1', toCustodyId: 'farmer-1',
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 2, idempotencyKey: 'mv-1', referenceId: 'restock-1',
  });
  assert.equal(t.ok, true, t.ok ? '' : t.error.message);
  if (!t.ok) return;
  assert.equal(t.value.ledger.batches[src.id].remaining, 6);
  assert.equal(t.value.batch.ownerId, 'citizen-1');
  assert.deepEqual(t.value.batch.parentBatchIds, [src.id]);
  const dup = transferBatch(t.value.ledger, {
    sourceBatchId: src.id, quantity: 4, toLocationId: 'farm-1', toCustodyId: 'farmer-1',
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
    tick: 2, idempotencyKey: 'mv-1', referenceId: 'restock-1',
  });
  assert.equal(dup.ok, false);
  if (!dup.ok) assert.equal(dup.error.code, 'DUPLICATE_MOVEMENT');
});

test('sale settles money atomically: buyer pays, seller receives, total conserved, one bourse trade', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 10, 'shop-1', 'shop-owner', 900, 'shopkeeper');
  const src = Object.values(ledger.batches)[0];
  const balances = { 'citizen-1': 100_000, 'shop-owner': 5_000 }; // milli-silver
  const sale = settleSale(ledger, balances, {
    sourceBatchId: src.id, quantity: 2, buyerId: 'citizen-1', sellerCustodyId: 'shopkeeper', executorId: 'shop-owner',
    toLocationId: 'farm-1', toCustodyId: 'farmer-1', tick: 3,
    idempotencyKey: 'sale-1', referenceId: 'deal-1', priceMilliSilverPerUnit: 6_000,
  });
  assert.equal(sale.ok, true, sale.ok ? '' : sale.error.message);
  if (!sale.ok) return;
  assert.equal(sale.value.balances['citizen-1'], 100_000 - 12_000);
  assert.equal(sale.value.balances['shop-owner'], 5_000 + 12_000);
  assert.equal(sale.value.batch.ownerId, 'citizen-1');
  assert.equal(sale.value.trade.resource, 'seeds');
  assert.equal(sale.value.trade.qty, 2);
  assert.equal(balances['citizen-1'], 100_000, 'input balances untouched');
  // duplicate deal cannot settle twice
  const dup = settleSale(sale.value.ledger, sale.value.balances, {
    sourceBatchId: src.id, quantity: 2, buyerId: 'citizen-1', sellerCustodyId: 'shopkeeper', executorId: 'shop-owner',
    toLocationId: 'farm-1', toCustodyId: 'farmer-1', tick: 3,
    idempotencyKey: 'sale-1', referenceId: 'deal-1', priceMilliSilverPerUnit: 6_000,
  });
  assert.equal(dup.ok, false);
  // insufficient funds: no goods move, no money created
  const broke = settleSale(ledger, { 'citizen-1': 100, 'shop-owner': 0 }, {
    sourceBatchId: src.id, quantity: 2, buyerId: 'citizen-1', sellerCustodyId: 'shopkeeper', executorId: 'shop-owner',
    toLocationId: 'farm-1', toCustodyId: 'farmer-1', tick: 3,
    idempotencyKey: 'sale-2', referenceId: 'deal-2', priceMilliSilverPerUnit: 6_000,
  });
  assert.equal(broke.ok, false);
  if (!broke.ok) assert.equal(broke.error.code, 'INSUFFICIENT_FUNDS');
  // self-sale rejected
  const self = settleSale(ledger, balances, {
    sourceBatchId: src.id, quantity: 1, buyerId: 'shop-owner', sellerCustodyId: 'shopkeeper', executorId: 'shop-owner',
    toLocationId: 'shop-1', toCustodyId: 'shopkeeper', tick: 3,
    idempotencyKey: 'sale-3', referenceId: 'deal-3', priceMilliSilverPerUnit: 6_000,
  });
  assert.equal(self.ok, false);
});

test('duplicate production run rejected; spoil is declared loss', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 2); ledger = addStock(ledger, 'water', 2); ledger = addStock(ledger, 'tools', 1);
  const first = executeRecipe(ledger, sow, ctx(), 'run-once');
  assert.equal(first.ok, true, first.ok ? '' : first.error.message);
  if (!first.ok) return;
  const second = executeRecipe(first.value.ledger, sow, ctx(), 'run-once');
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.error.code, 'DUPLICATE_RUN');
  const wheat = Object.values(first.value.ledger.batches).find(b => b.resource === 'wheat')!;
  const spoiled = spoilBatch(first.value.ledger, {
    batchId: wheat.id, quantity: 0.7, tick: 11, idempotencyKey: 'spoil-1', referenceId: 'rot-1',
    actorOwnerId: 'citizen-1', actorCustodyId: 'farmer-1',
  });
  assert.equal(spoiled.ok, true, spoiled.ok ? '' : spoiled.error.message);
  if (spoiled.ok) assert.ok(auditLedger(spoiled.value.ledger).ok, auditLedger(spoiled.value.ledger).problems.join(';'));
});

test('recipe set validation: wheat<->seeds regenerative loop allowed, creation loop rejected', () => {
  const okSet = validateRecipeSet(PRODUCTION_RECIPES);
  assert.equal(okSet.ok, true, okSet.ok ? '' : okSet.error.message);
  const magic: RecipeDefinition = {
    id: 'magic', nameAr: 'سحر', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wheat', amount: 1 }] }],
    outputs: [{ resource: 'wheat', amount: 10, role: 'main' }],
    tools: [], workersRequired: 1, cycleSeconds: 10, minSoilFertility: 0,
    soilFertilityCost: 0, environmentalInputGrams: 0, baseYieldPermille: 1000,
  };
  assert.equal(validateRecipeSet([magic]).ok, false);
  const unknown: RecipeDefinition = { ...magic, id: 'u', outputs: [{ resource: 'magic_wheat', amount: 1, role: 'main' }] };
  const u = validateRecipeSet([unknown]);
  assert.equal(u.ok, false);
  if (!u.ok) assert.equal(u.error.code, 'UNKNOWN_RESOURCE');
});

test('provenance: bread traces back through flour to wheat and seed batches', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 1); ledger = addStock(ledger, 'water', 3); ledger = addStock(ledger, 'tools', 1);
  const grown = executeRecipe(ledger, sow, ctx(), 'run-prov-grow');
  assert.equal(grown.ok, true, grown.ok ? '' : grown.error.message);
  if (!grown.ok) return;
  ledger = grown.value.ledger;
  const mill = PRODUCTION_RECIPES.find(r => r.id === 'mill_wheat')!;
  const milled = executeRecipe(ledger, mill, ctx({ tick: 20 }), 'run-prov-mill');
  assert.equal(milled.ok, true, milled.ok ? '' : milled.error.message);
  if (!milled.ok) return;
  const flour = Object.values(milled.value.ledger.batches).find(b => b.resource === 'flour')!;
  const ancestors = provenanceOf(milled.value.ledger, flour.id);
  const resources = ancestors.map(id => milled.value.ledger.batches[id]?.resource);
  assert.ok(resources.includes('wheat') && resources.includes('seeds'), JSON.stringify(resources));
});

test('save/restore round-trip duplicates nothing; tampered save rejected', () => {
  let ledger = createProductionLedger();
  ledger = addStock(ledger, 'seeds', 3); ledger = addStock(ledger, 'water', 1); ledger = addStock(ledger, 'tools', 1);
  const grown = executeRecipe(ledger, sow, ctx(), 'run-save');
  assert.equal(grown.ok, true, grown.ok ? '' : grown.error.message);
  if (!grown.ok) return;
  const json = serializeLedger(grown.value.ledger);
  const restored = deserializeLedger(json);
  assert.equal(restored.ok, true, restored.ok ? '' : restored.error.message);
  if (!restored.ok) return;
  assert.deepEqual(JSON.parse(serializeLedger(restored.value)), JSON.parse(json));
  assert.ok(auditLedger(restored.value).ok);
  const tampered = JSON.parse(json);
  const firstBatch = Object.values(tampered.batches)[0] as { remaining: number };
  firstBatch.remaining += 100; // invent stock in the save
  assert.equal(deserializeLedger(JSON.stringify(tampered)).ok, false, 'invented stock rejected');
  assert.equal(deserializeLedger('not json').ok, false);
});

test('opening stock requires a declared reason; unknown resource rejected', () => {
  const ledger = createProductionLedger();
  const bad = addOpeningBatch(ledger, {
    resource: 'magic', quantity: 1, ownerId: 'x', locationId: 'y', custodyId: 'z',
    qualityPermille: 900, tick: 0, reason: 'genesis', openingReference: 'o-magic',
  });
  assert.equal(bad.ok, false);
  assert.ok(PRODUCTION_RESOURCES.seeds && PRODUCTION_RESOURCES.straw && PRODUCTION_RESOURCES.bran);
});

console.log(`\n${passed} tests passed.`);
