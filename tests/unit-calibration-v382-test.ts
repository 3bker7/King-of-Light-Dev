/**
 * V3.82 — Gemini unit-calibration draft audited (dev only).
 * Packages = separate layer over unchanged base units; migration
 * deletes nothing; 45/90 L not adopted without a composed real
 * play basket. Run: bun tests/unit-calibration-v382-test.ts
 */
import assert from 'node:assert/strict';
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY, planReplenishment,
  type StorageFacility,
} from '../src/game/storageDistribution';
import {
  CANONICAL_PACKAGES, VOLUME_CALIBRATION_DECISION, baseUnitChangeImpact,
  packBaseUnits, packagePhysical, planUnitMigration, playBasket,
  unpackPackages,
} from '../src/game/unitCalibration';
import { CHAIN_RECIPES } from '../src/game/chains';
import { PRODUCTION_RECIPES } from '../src/game/productionLedger';
import { BASE_BUY_PRICES } from '../src/game/constants';

let passed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { console.error(`FAIL ${name}`); throw e; }
}

test('base units unchanged: recipes and prices still read the same unit', () => {
  assert.equal(GOOD_PHYSICAL.seeds.weightGrams, 25);
  assert.equal(GOOD_PHYSICAL.wheat.weightGrams, 500);
  assert.equal(GOOD_PHYSICAL.bread.weightGrams, 250);
  assert.equal(CHAIN_RECIPES.wheat_farm?.inputAmount, 1);
  assert.equal(CHAIN_RECIPES.wheat_farm?.outputAmount, 3);
  assert.equal(CHAIN_RECIPES.mill?.inputAmount, 2);
  assert.equal(CHAIN_RECIPES.bakery?.outputAmount, 2);
  assert.equal(BASE_BUY_PRICES.seeds, 6);
  assert.equal(BASE_BUY_PRICES.wheat, 9);
  assert.equal(BASE_BUY_PRICES.bread, 20);
  // Production-ledger mass balance on current units: seed selection
  // 1 wheat (500g) -> 2 seeds (50g) + 0.3 bran (45g), declared loss.
  const sel = PRODUCTION_RECIPES.find(r => r.id === 'seed_selection')!;
  assert.equal(sel.outputs[0].amount, 2);
});

test('1kg/100g base redefinition would silently reprice per kg: rejected', () => {
  const wheat = baseUnitChangeImpact('wheat', 1000);
  assert.equal(wheat.silverPerKgBefore, 18);
  assert.equal(wheat.silverPerKgAfter, 9);
  assert.equal(wheat.pricePerKgFactor, 0.5);
  const seeds = baseUnitChangeImpact('seeds', 100);
  assert.equal(seeds.silverPerKgBefore, 240);
  assert.equal(seeds.silverPerKgAfter, 60);
  assert.equal(seeds.pricePerKgFactor, 0.25);
  const bread = baseUnitChangeImpact('bread', 1000);
  assert.equal(bread.pricePerKgFactor, 0.25);
});

test('packages are a separate exact layer: 100g seeds, 1kg wheat/bread', () => {
  for (const pack of CANONICAL_PACKAGES) {
    const p = packagePhysical(pack.good, 1);
    assert.equal(p.ok, true, pack.good);
    const expected = pack.good === 'seeds' ? 100 : 1000;
    assert.equal(p.physical!.weightGrams, expected, `${pack.good} pack mass`);
    assert.equal(p.physical!.volumeMl,
      pack.baseUnitsPerPackage * GOOD_PHYSICAL[pack.good].volumeMl);
  }
  // Price derives from base units: no hidden discount/premium.
  assert.equal(packagePhysical('seeds', 1).physical!.anchorPriceSilver, 4 * 6);
  assert.equal(packagePhysical('wheat', 1).physical!.anchorPriceSilver, 2 * 9);
  assert.equal(packagePhysical('bread', 3).physical!.anchorPriceSilver, 12 * 20);
  // No invented fractional package for goods without an exact pack.
  assert.equal(packagePhysical('flour', 1).ok, false);
  assert.equal(packagePhysical('wheat', 0).ok, false);
  assert.equal(packagePhysical('wheat', 1.5).ok, false);
  assert.equal(packagePhysical('wheat', NaN).ok, false);
});

test('pack/unpack conserves base units; refusal moves nothing', () => {
  const stock = { seeds: 10, wheat: 5 };
  const packed = packBaseUnits(stock, 'seeds', 2); // 8 base units
  assert.equal(packed.ok, true);
  assert.equal(packed.stock.seeds, 2);
  assert.equal(stock.seeds, 10, 'input not mutated');
  const back = unpackPackages(packed.stock, 'seeds', 2);
  assert.equal(back.ok, true);
  assert.equal(back.stock.seeds, 10, 'exact inverse, nothing created/lost');
  const short = packBaseUnits({ wheat: 1 }, 'wheat', 1);
  assert.equal(short.ok, false);
  assert.equal(short.stock.wheat, 1);
  assert.equal(packBaseUnits({ wheat: NaN }, 'wheat', 1).ok, false);
});

test('migration deletes nothing: surplus signed, drain-only, inflow bounded', () => {
  const legacy = { bread: 50, wheat: 10 }; // 17.5kg / 51.5L in 20kg/40L shop
  const plan = planUnitMigration(legacy, SHOP_CAPACITY);
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.stock, legacy, 'quantities verbatim');
  assert.equal(plan.deletedQty, 0);
  assert.equal(plan.remaining.volumeMl, -11_500);
  assert.equal(plan.surplus.volumeMl, 11_500);
  assert.equal(plan.drainOnly, true);
  assert.equal(plan.inflowRoom.bread, 0, 'no inflow while surplus lasts');
  assert.match(plan.labelAr, /فوق السعة/);
  assert.match(plan.labelAr, /-11\.5/);
  // Inside capacity: inflow room is real and positive.
  const roomy = planUnitMigration({ bread: 4 }, SHOP_CAPACITY);
  assert.equal(roomy.drainOnly, false);
  assert.ok((roomy.inflowRoom.bread ?? 0) > 0);
  // Corrupt stock/capacity: refused as-is, never silently cleaned.
  const corrupt = planUnitMigration({ bread: -3 } as never, SHOP_CAPACITY);
  assert.equal(corrupt.ok, false);
  assert.equal(corrupt.stock.bread, -3, 'reported, not deleted');
  assert.equal(planUnitMigration({ bread: 1 }, { weightGrams: NaN, volumeMl: 1 }).ok, false);
});

test('real play baskets from game priorities fit 40/80L', () => {
  const shopBasket = playBasket(1, 'min');       // essentials at minimum
  assert.equal(shopBasket.usage.weightGrams, 15_600);
  assert.equal(shopBasket.usage.volumeMl, 25_280);
  assert.ok(shopBasket.usage.weightGrams <= SHOP_CAPACITY.weightGrams);
  assert.ok(shopBasket.usage.volumeMl <= SHOP_CAPACITY.volumeMl);
  const whBasket = playBasket(2, 'min');         // refill stock at minimum
  assert.equal(whBasket.usage.weightGrams, 38_600);
  assert.equal(whBasket.usage.volumeMl, 56_580);
  assert.ok(whBasket.usage.weightGrams <= WAREHOUSE_CAPACITY.weightGrams);
  assert.ok(whBasket.usage.volumeMl <= WAREHOUSE_CAPACITY.volumeMl);
});

test('45/90L not proven better: draft basket has no composition', () => {
  const d = VOLUME_CALIBRATION_DECISION;
  assert.equal(d.proposalAdopted, false);
  assert.equal(SHOP_CAPACITY.volumeMl, 40_000);
  assert.equal(WAREHOUSE_CAPACITY.volumeMl, 80_000);
  assert.equal(SHOP_CAPACITY.weightGrams, 20_000, 'owner weight law');
  assert.equal(WAREHOUSE_CAPACITY.weightGrams, 40_000, 'owner weight law');
  // Draft shop basket already fits 40L; warehouse basket exceeds 80L
  // but with unknown contents it cannot justify 90L.
  assert.ok(d.draftBaskets.shop.volumeMl <= SHOP_CAPACITY.volumeMl);
  assert.ok(d.draftBaskets.warehouse.volumeMl > WAREHOUSE_CAPACITY.volumeMl);
  assert.equal(d.draftBaskets.shop.compositionDeclared, false);
  assert.equal(d.draftBaskets.warehouse.compositionDeclared, false);
  // Raising volume weakens the fluffy-goods constraint for free:
  // bread 44 -> 50 units, cotton 26 -> 30 units in one shop.
  const fits = (good: 'bread' | 'cotton', volumeMl: number) =>
    Math.min(Math.floor(SHOP_CAPACITY.weightGrams / GOOD_PHYSICAL[good].weightGrams),
      Math.floor(volumeMl / GOOD_PHYSICAL[good].volumeMl));
  assert.equal(fits('bread', 40_000), 44);
  assert.equal(fits('bread', 45_000), 50);
  assert.equal(fits('cotton', 40_000), 26);
  assert.equal(fits('cotton', 45_000), 30);
});

test('basket simulation: warehouse refills empty shop within 20kg/40L', () => {
  const facility = (key: string, kind: 'shop' | 'warehouse', stock: StorageFacility['stock']): StorageFacility =>
    ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: kind === 'shop' ? 'shop' : 'warehouse_bldg', kind, owner: 'treasury', row: 0, col: 0, stock });
  const warehouse = facility('1:0', 'warehouse', { ...playBasket(2, 'min').stock });
  const shop = facility('2:0', 'shop', {});
  // Repeated replenishment rounds (carry batch 4) until minimums met
  // or warehouse drains; shop must never exceed 20kg/40L.
  let shopStock = { ...shop.stock };
  let whStock = { ...warehouse.stock };
  for (let round = 0; round < 40; round++) {
    const plan = planReplenishment({
      warehouse: facility('1:0', 'warehouse', whStock),
      shops: [facility('2:0', 'shop', shopStock)], tick: round,
    });
    if (plan.transfers.length === 0) break;
    for (const t of plan.transfers) {
      whStock = { ...whStock, [t.good]: (whStock[t.good] ?? 0) - t.qty };
      shopStock = { ...shopStock, [t.good]: (shopStock[t.good] ?? 0) + t.qty };
    }
    const usage = Object.entries(shopStock).reduce((a, [g, q]) => ({
      w: a.w + GOOD_PHYSICAL[g as keyof typeof GOOD_PHYSICAL].weightGrams * (q ?? 0),
      v: a.v + GOOD_PHYSICAL[g as keyof typeof GOOD_PHYSICAL].volumeMl * (q ?? 0),
    }), { w: 0, v: 0 });
    assert.ok(usage.w <= 20_000 && usage.v <= 40_000, `round ${round} ${JSON.stringify(usage)}`);
  }
  assert.ok((shopStock.bread ?? 0) >= GOOD_PHYSICAL.bread.minStock, 'bread minimum reached');
  assert.ok((shopStock.seeds ?? 0) >= GOOD_PHYSICAL.seeds.minStock, 'seed minimum reached');
});

console.log(`\n${passed} tests passed.`);
