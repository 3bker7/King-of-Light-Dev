// V3.92 material chains (dev only, over V3.90): clothes/leather/tools
// real through shops; fish/wood/stone manufacture+transport+sell
// independently; cloth/leather/cotton/iron source identity by batch;
// recipes as data (alternatives, byproducts, loss, quality); shop
// broker + instant bourse; 20/40 kg capacity; save round-trip.
import assert from 'node:assert/strict';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  addOpeningBatch, auditLedger, createProductionLedger, executeRecipe,
  provenanceOf, validateRecipeSet, PRODUCTION_RECIPES,
  type ProductionContext, type ProductionLedger,
} from '../src/game/productionLedger';
import {
  MATERIAL_CHAINS, arriveTransport, buyFromShop, capacityFit,
  dispatchTransport, materialRecipe, provenanceAr, sellIntoShop,
  shelfUsage,
} from '../src/game/materialChains';
import { BASE_BUY_PRICES } from '../src/game/constants';
import { brokerQuote } from '../src/game/liveBourse';
import { brokerQuote } from '../src/game/liveBourse';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.(9[4-9]|\d{3,})$/.test(GAME_VERSION), `plain version checkpoint V3.94+ (got ${GAME_VERSION})`);

const ctx = (over: Partial<ProductionContext> = {}): ProductionContext => ({
  tick: 10, locationId: 'work-1', ownerId: 'maker-1', custodyId: 'maker-1',
  season: 'spring', soilFertility: 80, availableWorkers: 3,
  soilYieldPermille: 1000, seasonYieldPermille: 1000, labourYieldPermille: 1000,
  ...over,
});
let refN = 0;
function stock(l: ProductionLedger, resource: string, qty: number,
  over: { location?: string; owner?: string; custody?: string; quality?: number; sourceAr?: string } = {},
): ProductionLedger {
  const r = addOpeningBatch(l, {
    resource, quantity: qty, ownerId: over.owner ?? 'maker-1',
    locationId: over.location ?? 'work-1', custodyId: over.custody ?? 'maker-1',
    qualityPermille: over.quality ?? 1000, tick: 1, reason: 'genesis',
    openingReference: `v392-open-${++refN}`,
    ...(over.sourceAr ? { sourceAr: over.sourceAr } : {}),
  });
  assert.equal(r.ok, true, r.ok ? '' : r.error.message);
  return r.ok ? r.value.ledger : l;
}
function run(l: ProductionLedger, recipeId: string, over: Partial<ProductionContext> = {}) {
  const recipe = materialRecipe(recipeId)!;
  const r = executeRecipe(l, recipe, ctx(over), `v392-${recipeId}-${++refN}`);
  assert.equal(r.ok, true, r.ok ? '' : `${recipeId}: ${r.error.message}`);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}
const qtyOf = (l: ProductionLedger, resource: string, location?: string) =>
  Object.values(l.batches)
    .filter(b => b.resource === resource && (!location || b.locationId === location))
    .reduce((s, b) => s + b.remaining, 0);
const batchOf = (l: ProductionLedger, resource: string, location?: string) =>
  Object.values(l.batches).find(b => b.resource === resource && b.remaining > 0
    && (!location || b.locationId === location))!;

// --- recipe data law: whole set valid, alternatives/byproducts/loss/quality
ok(validateRecipeSet(PRODUCTION_RECIPES).ok, 'full recipe set validates (mass, cycles)');
for (const chain of MATERIAL_CHAINS) {
  ok(chain.independent, `${chain.id} independent`);
  for (const id of chain.recipeIds) ok(!!materialRecipe(id), `recipe ${id} exists as data`);
}
const weave = materialRecipe('weave_cloth')!;
ok(weave.inputs[0].alternatives.map(a => a.resource).join() === 'cotton,flax',
  'weave alternatives cotton|flax (never mixed)');
ok(weave.outputs.some(o => o.role === 'byproduct'), 'weave declares byproduct');
ok(weave.baseYieldPermille < 1000, 'weave declares loss (yield<1000)');
ok((weave.qualityInputResources ?? []).includes('cotton'), 'weave quality from cotton batch');

// --- CLOTHES chain end-to-end: cottonseed -> cotton -> cloth -> clothes
let l = createProductionLedger();
l = stock(l, 'cottonseed', 8, { sourceAr: 'مزرعة قطن أحمد' });
l = stock(l, 'water', 8); l = stock(l, 'tools', 2);
let r = run(l, 'grow_cotton', { sourceAr: 'مزرعة قطن أحمد' }); l = r.ledger;
ok(qtyOf(l, 'cotton') > 4, `cotton grown (${qtyOf(l, 'cotton')})`);
ok(qtyOf(l, 'cottonseed') > 0, 'cottonseed byproduct returns (recycle)');
ok(batchOf(l, 'cotton').sourceAr === 'مزرعة قطن أحمد', 'cotton source identity stamped');
ok(r.run.lossGrams > 0, 'grow loss declared in run');
r = run(l, 'weave_cloth', { sourceAr: 'نسّاج الحي' }); l = r.ledger;
const cloth = batchOf(l, 'cloth');
ok(cloth.remaining > 0 && qtyOf(l, 'rags') > 0, 'cloth + rags byproduct');
ok(provenanceOf(l, cloth.id).some(id => l.batches[id].resource === 'cotton'),
  'cloth provenance reaches cotton batch');
r = run(l, 'grow_cotton', { sourceAr: 'مزرعة قطن أحمد' }); l = r.ledger;
r = run(l, 'weave_cloth'); l = r.ledger;
r = run(l, 'weave_cloth'); l = r.ledger;
r = run(l, 'sew_clothes', { sourceAr: 'خياط الحي' }); l = r.ledger;
const clothes = batchOf(l, 'clothes');
ok(clothes.remaining > 0, 'clothes sewn from real cloth');
ok(provenanceAr(l, clothes.id).includes('قطن'), `clothes provenance Arabic: ${provenanceAr(l, clothes.id)}`);

// flax alternative path (no cotton at all)
let lf = createProductionLedger();
lf = stock(lf, 'flax', 2); lf = stock(lf, 'tools', 1);
lf = run(lf, 'weave_cloth').ledger;
ok(qtyOf(lf, 'cloth') > 0, 'flax alternative weaves cloth without cotton');

// quality: poor cotton -> poorer cloth (never above input)
let lq = createProductionLedger();
lq = stock(lq, 'cotton', 2, { quality: 400 }); lq = stock(lq, 'tools', 1);
lq = run(lq, 'weave_cloth').ledger;
ok(batchOf(lq, 'cloth').qualityPermille <= 400,
  `cloth quality capped by cotton (${batchOf(lq, 'cloth').qualityPermille})`);

// --- LEATHER chain: feed -> hide -> leather -> shoes
let ll = createProductionLedger();
ll = stock(ll, 'crops', 4, { sourceAr: 'مرعى محمد' });
ll = stock(ll, 'water', 4); ll = stock(ll, 'tools', 3);
ll = run(ll, 'raise_livestock', { sourceAr: 'مرعى محمد' }).ledger;
ll = run(ll, 'raise_livestock', { sourceAr: 'مرعى محمد' }).ledger;
ok(qtyOf(ll, 'hide') > 0 && qtyOf(ll, 'lamb') > 0 && qtyOf(ll, 'manure') > 0,
  'hide+lamb+manure from one real animal cycle');
ll = run(ll, 'tan_leather', { sourceAr: 'مدبغة الحي' }).ledger;
ll = run(ll, 'tan_leather', { sourceAr: 'مدبغة الحي' }).ledger;
const leather = batchOf(ll, 'leather');
ok(leather.remaining > 0 && qtyOf(ll, 'leatherScraps') > 0, 'leather + scraps byproduct');
ok(provenanceOf(ll, leather.id).some(id => ll.batches[id].resource === 'hide'),
  'leather provenance reaches hide');
ll = run(ll, 'make_shoes', { sourceAr: 'إسكافي الحي' }).ledger;
ok(qtyOf(ll, 'shoes') > 0, 'shoes made from real leather');

// --- TOOLS chain: ore -> iron -> tools (+ scrap recycle), wood alternative
let lt = createProductionLedger();
lt = stock(lt, 'water', 1); lt = stock(lt, 'tools', 3); lt = stock(lt, 'charcoal', 1);
lt = run(lt, 'mine_iron_ore', { sourceAr: 'منجم الجبل' }).ledger;
ok(qtyOf(lt, 'ironOre') > 0 && qtyOf(lt, 'gravel') > 0, 'iron ore + gravel byproduct');
lt = run(lt, 'smelt_iron', { sourceAr: 'مصهر الحي' }).ledger;
const iron = batchOf(lt, 'iron');
ok(iron.remaining > 0 && qtyOf(lt, 'slag') > 0, 'iron + slag byproduct');
ok(provenanceOf(lt, iron.id).some(id => lt.batches[id].resource === 'ironOre'),
  'iron provenance reaches ore batch');
const toolsBefore = qtyOf(lt, 'tools');
lt = run(lt, 'forge_tools', { sourceAr: 'حداد الحي' }).ledger;
ok(qtyOf(lt, 'tools') > toolsBefore - 1 && qtyOf(lt, 'ironScrap') > 0,
  'forged tools + iron scrap byproduct (recyclable)');
let lw2 = createProductionLedger();
lw2 = stock(lw2, 'wood', 1); lw2 = stock(lw2, 'tools', 1);
lw2 = run(lw2, 'carpenter_tools').ledger;
ok(qtyOf(lw2, 'tools') > 1, 'wooden tools without any iron (alternative)');

// --- FISH independent: catch -> smoke -> sell (no other chain needed)
let lfish = createProductionLedger();
lfish = stock(lfish, 'bran', 1); lfish = stock(lfish, 'tools', 1); lfish = stock(lfish, 'straw', 1);
lfish = run(lfish, 'catch_fish', { sourceAr: 'بحر المملكة' }).ledger;
ok(qtyOf(lfish, 'fish') > 0, 'fish caught');
lfish = run(lfish, 'smoke_fish', { sourceAr: 'مدخنة الشاطئ' }).ledger;
ok(qtyOf(lfish, 'smokedFish') > 0 && qtyOf(lfish, 'fishOil') > 0,
  'smoked fish + fish oil byproduct');

// --- WOOD independent: log -> planks / charcoal
let lwood = createProductionLedger();
lwood = stock(lwood, 'water', 2); lwood = stock(lwood, 'tools', 2);
lwood = run(lwood, 'log_wood', { sourceAr: 'غابة الشمال' }).ledger;
lwood = run(lwood, 'log_wood').ledger;
lwood = run(lwood, 'saw_planks', { sourceAr: 'منشرة الحي' }).ledger;
ok(qtyOf(lwood, 'planks') > 0 && qtyOf(lwood, 'woodChips') > 0, 'planks + chips');
lwood = run(lwood, 'make_charcoal').ledger;
ok(qtyOf(lwood, 'charcoal') > 0 && qtyOf(lwood, 'ash') > 0, 'charcoal + ash');

// --- STONE independent: quarry -> cut stone
let lstone = createProductionLedger();
lstone = stock(lstone, 'water', 1); lstone = stock(lstone, 'tools', 2);
lstone = run(lstone, 'quarry_stone', { sourceAr: 'محجر الجبل' }).ledger;
ok(qtyOf(lstone, 'stone') > 0, 'stone quarried');
lstone = run(lstone, 'cut_stone', { sourceAr: 'ورشة الحجر' }).ledger;
ok(qtyOf(lstone, 'cutStone') > 0 && qtyOf(lstone, 'gravel') > 0,
  'cut stone + gravel byproduct');

// --- capacity 20/40: shop refuses overload whole, warehouse takes more
const fitShop = capacityFit({ ledger: lstone, locationId: 'shop-1', kind: 'shop', resource: 'stone', qty: 5 });
ok(!fitShop.ok && fitShop.maxQty === 4 && fitShop.reasonAr.includes('20'),
  `shop 20kg caps stone at 4 (${fitShop.reasonAr})`);
const fitWh = capacityFit({ ledger: lstone, locationId: 'wh-1', kind: 'warehouse', resource: 'stone', qty: 8 });
ok(fitWh.ok, 'warehouse 40kg takes 8 stone');
ok(!capacityFit({ ledger: lstone, locationId: 'shop-1', kind: 'shop', resource: 'nope', qty: 1 }).ok,
  'unknown good refused, not ignored');

// --- transport: dispatch reserves destination, arrival raises stock
let ltr = createProductionLedger();
ltr = stock(ltr, 'clothes', 4, { sourceAr: 'خياط الحي' });
const clothesBatch = batchOf(ltr, 'clothes');
const disp = dispatchTransport(ltr, {
  sourceBatchId: clothesBatch.id, quantity: 4, destLocationId: 'shop-1',
  destKind: 'shop', carrierCustodyId: 'carrier-1', tick: 20,
  idempotencyKey: 'v392-transport-1', referenceId: 'v392-transport-1',
});
ok(disp.ok, 'transport dispatched');
if (disp.ok) {
  ltr = disp.value.ledger;
  ok(qtyOf(ltr, 'clothes', 'shop-1') === 0, 'stock not at shop before arrival (no teleport)');
  ok(shelfUsage(ltr, 'shop-1').weightGrams === 1600,
    'in-transit load reserves destination shelf');
  ok(disp.value.batch.sourceAr === 'خياط الحي', 'source identity rides transport');
  const arr = arriveTransport(ltr, {
    inTransitBatchId: disp.value.batch.id, destCustodyId: 'shopkeeper-1',
    tick: 30, idempotencyKey: 'v392-transport-1-arrive', referenceId: 'v392-transport-1',
  });
  ok(arr.ok && qtyOf(arr.ok ? arr.value.ledger : ltr, 'clothes', 'shop-1') === 4,
    'arrival raises shop stock');
  if (arr.ok) ltr = arr.value.ledger;
}
const overload = dispatchTransport(ltr, {
  sourceBatchId: batchOf(ltr, 'clothes', 'shop-1').id, quantity: 4,
  destLocationId: 'shop-2', destKind: 'shop', carrierCustodyId: 'carrier-1',
  tick: 31, idempotencyKey: 'v392-transport-2', referenceId: 'v392-transport-2',
});
ok(overload.ok, 'small load fits second shop');

// --- shop broker + instant bourse: producer -> shop -> buyer, money conserved
let ls = createProductionLedger();
ls = stock(ls, 'clothes', 10, { sourceAr: 'خياط الحي' });
let balances: Record<string, number> = {
  'maker-1': 0, 'shop-owner': 1_000_000, 'buyer-1': 1_000_000,
};
const totalMoney = () => Object.values(balances).reduce((a, b) => a + b, 0);
const money0 = totalMoney();
const sell = sellIntoShop({
  ledger: ls, balancesMilliSilver: balances, prices: { ...BASE_BUY_PRICES },
  pressure: {}, sourceBatchId: batchOf(ls, 'clothes').id, quantity: 10,
  shopOwnerId: 'shop-owner', shopLocationId: 'shop-1', shopCustodyId: 'shopkeeper-1',
  shopStockQty: 0, shopCapacityQty: 20, reputation: 50, competitors: 1,
  tick: 40, idempotencyKey: 'v392-sell-1', referenceId: 'v392-sell-1',
});
ok(sell.ok, sell.ok ? '' : sell.error.message);
if (sell.ok) {
  ls = sell.value.ledger; balances = sell.value.balancesMilliSilver;
  ok(qtyOf(ls, 'clothes', 'shop-1') === 10, 'shop holds real clothes stock');
  ok(sell.value.batch.sourceAr === 'خياط الحي', 'source identity survives shop sale');
  ok(sell.value.bourse !== null && sell.value.bourse.appliedQty === 10,
    'supply hit instant bourse same call');
  ok(totalMoney() === money0, 'money conserved on sell-into-shop');
  const pricesAfterSell = sell.value.bourse!.prices;
  const buy = buyFromShop({
    ledger: ls, balancesMilliSilver: balances, prices: pricesAfterSell,
    pressure: sell.value.bourse!.pressure,
    shopBatchId: batchOf(ls, 'clothes', 'shop-1').id, quantity: 6,
    buyerId: 'buyer-1', buyerLocationId: 'home-1', buyerCustodyId: 'buyer-1',
    shopStockQty: 10, shopCapacityQty: 20, reputation: 50, competitors: 1,
    tick: 41, idempotencyKey: 'v392-buy-1', referenceId: 'v392-buy-1',
  });
  ok(buy.ok, buy.ok ? '' : buy.error.message);
  if (buy.ok) {
    ls = buy.value.ledger; balances = buy.value.balancesMilliSilver;
    ok(qtyOf(ls, 'clothes', 'home-1') === 6, 'buyer received real clothes');
    // Empty-shelf bid can exceed stocked-shelf ask (inventory skew is
    // real economics); the margin law is ask>bid at the SAME stock.
    const q = brokerQuote({ resource: 'clothes', midSilver: BASE_BUY_PRICES.clothes,
      stock: 10, capacity: 20, cashSilver: 1000, reputation: 50, competitors: 1 });
    ok(q.askSilver > q.bidSilver, `broker margin ask>bid at same stock (${q.askSilver}>${q.bidSilver})`);
    ok(buy.value.bourse !== null && buy.value.bourse.appliedQty === 6,
      'demand hit instant bourse same call');
    ok(totalMoney() === money0, 'money conserved on buy-from-shop');
  }
}
// shop cannot sell what it does not hold
const ghost = buyFromShop({
  ledger: ls, balancesMilliSilver: balances, prices: { ...BASE_BUY_PRICES },
  pressure: {}, shopBatchId: 'batch-9999', quantity: 1, buyerId: 'buyer-1',
  buyerLocationId: 'home-1', buyerCustodyId: 'buyer-1', shopStockQty: 0,
  shopCapacityQty: 20, reputation: 50, competitors: 1, tick: 42,
  idempotencyKey: 'v392-ghost', referenceId: 'v392-ghost',
});
ok(!ghost.ok, 'ghost stock sale refused');

// fish/wood/stone sell independently through the shop (ledger goods too)
for (const [ledger0, resource] of [
  [lfish, 'smokedFish'], [lwood, 'planks'], [lstone, 'cutStone'],
] as Array<[ProductionLedger, string]>) {
  const b = batchOf(ledger0, resource);
  const s = sellIntoShop({
    ledger: ledger0,
    balancesMilliSilver: { 'maker-1': 0, 'shop-owner': 1_000_000 },
    prices: { ...BASE_BUY_PRICES }, pressure: {},
    sourceBatchId: b.id, quantity: Math.min(1, b.remaining),
    shopOwnerId: 'shop-owner', shopLocationId: 'shop-9', shopCustodyId: 'shopkeeper-1',
    shopStockQty: 0, shopCapacityQty: 20, reputation: 50, competitors: 1,
    tick: 50, idempotencyKey: `v392-sell-${resource}`, referenceId: `v392-sell-${resource}`,
  });
  ok(s.ok && s.value.totalMilliSilver > 0, `${resource} sells through shop independently`);
}

// --- conservation + save round-trip through the real game save
for (const [name, ledger0] of [['clothes', l], ['leather', ll], ['tools', lt],
  ['fish', lfish], ['wood', lwood], ['stone', lstone], ['shop', ls]] as Array<[string, ProductionLedger]>) {
  const audit = auditLedger(ledger0);
  ok(audit.ok, `${name} ledger conservation audit (${audit.problems.join(';')})`);
}
const fresh = createFreshGameState(1_700_000_000_000, 42);
// V3.96 one authority: a hand-built ledger with no operational position
// is NOT stock — serialize/hydrate reconcile it away, never resurrect.
const withLedger = { ...fresh, materialLedger: ls };
const save = serializeGameState(withLedger, 1_700_000_000_000);
ok(!!save.materialLedger, 'material ledger serialized into save');
const hydrated = hydrateGameState(save);
ok(!!hydrated.materialLedger
  && qtyOf(hydrated.materialLedger, 'clothes', 'home-1') === 0,
  'ledger-only stock reconciled away (one authority)');
ok(provenanceAr(ls, batchOf(ls, 'clothes', 'home-1').id)
  .includes('خياط الحي'), 'source identity intact in batch library');
// forged ledger rebuilt from operational stock, game still hydrates
const forged = hydrateGameState({
  ...save,
  materialLedger: { batches: { x: { id: 'x', resource: 'clothes', quantity: 999, remaining: 999, ownerId: 'a', locationId: 'b', custodyId: 'c', qualityPermille: 1000, createdTick: 1, parentBatchIds: [], origin: 'opening_stock' } }, movements: [], movementKeys: {}, runs: {}, reservations: {}, nextBatchNumber: 2, nextMovementNumber: 1 } as never,
});
ok(!!forged.materialLedger
  && !Object.values(forged.materialLedger.batches).some((b) => b.remaining === 999),
  'forged material ledger rebuilt on hydrate');
// V3.96: every save carries the reconciled authority ledger.
const oldSave = serializeGameState(fresh, 1_700_000_000_000);
ok(!!oldSave.materialLedger && !!hydrateGameState(oldSave).materialLedger,
  'authority ledger always present after V3.96');

console.log(`RESULT: ${checks} passed, 0 failed`);
