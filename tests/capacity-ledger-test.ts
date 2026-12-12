// V3.79 — Gemini capacityLedger draft, hardened + merged (dev only).
// Failing-first for the known draft flaws: unknown good ignored,
// negative current/reserved freeing capacity, 'both' reason naming
// weight only, direct-to-buyer-warehouse sale without a network /
// destination decision, invented 120/300 L capacities (rejected:
// shop 20kg/40L, warehouse 40kg/80L calibration stays).
// Run: bun tests/capacity-ledger-test.ts
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY,
  acceptDecision, executeCrossOwnerStorageSale, validateStockMap,
  type StorageFacility,
} from '../src/game/storageDistribution';
import {
  calculateCapacity, CapacityLedger, planInternalTransfer,
  executeConfirmedCrossOwnerSale,
} from '../src/game/capacityLedger';
import { createInitialPrices } from '../src/game/constants';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const shop = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}, row = 0, col = 0): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop', kind: 'shop', owner, row, col, stock });
const warehouse = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}, row = 0, col = 0): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'warehouse_bldg', kind: 'warehouse', owner, row, col, stock });

// 1) Capacities: Gemini 120/300L rejected, calibration 40/80L stays.
check('shop stays 20kg/40L (not Gemini 120L)', SHOP_CAPACITY.weightGrams === 20000 && SHOP_CAPACITY.volumeMl === 40000);
check('warehouse stays 40kg/80L (not Gemini 300L)', WAREHOUSE_CAPACITY.weightGrams === 40000 && WAREHOUSE_CAPACITY.volumeMl === 80000);

// 2) calculateCapacity strict: unknown / negative / NaN / Infinity rejected.
{
  const unknown = calculateCapacity({ capacity: SHOP_CAPACITY, current: { unobtainium: 5 } as never, reserved: {} });
  check('unknown good in current rejected, not ignored', !unknown.ok && unknown.errorsAr.length > 0, JSON.stringify(unknown));
  const neg = calculateCapacity({ capacity: SHOP_CAPACITY, current: { bread: -10 }, reserved: {} });
  check('negative current rejected (cannot free capacity)', !neg.ok, JSON.stringify(neg));
  const negRes = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: { bread: -10 } });
  check('negative reserved rejected (cannot free capacity)', !negRes.ok, JSON.stringify(negRes));
  const nan = calculateCapacity({ capacity: SHOP_CAPACITY, current: { bread: NaN }, reserved: {} });
  check('NaN current rejected', !nan.ok);
  const inf = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: { wheat: Infinity } });
  check('Infinity reserved rejected', !inf.ok);
  const badIncoming = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'bread', qty: -3 } });
  check('negative incoming rejected', !badIncoming.ok && badIncoming.qtyAllowed === 0);
  const nanIncoming = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'bread', qty: NaN } });
  check('NaN incoming rejected', !nanIncoming.ok && nanIncoming.qtyAllowed === 0);
  const unknownIncoming = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'unobtainium' as never, qty: 1 } });
  check('unknown incoming good rejected', !unknownIncoming.ok && unknownIncoming.qtyAllowed === 0);
  check('validateStockMap flags unknown+negative+NaN together',
    !validateStockMap({ bread: -1, wheat: NaN, zzz: 2 } as never).ok
    && validateStockMap({ bread: -1, wheat: NaN, zzz: 2 } as never).errorsAr.length >= 3);
  check('validateStockMap accepts clean stock', validateStockMap({ bread: 3, wheat: 0 }).ok);
}

// 3) Weight AND volume bind; reserved counts; 'both' reason names both.
{
  // water: 1000g/1000ml -> shop 20kg/40L allows 20 by weight, 40 by volume.
  const byWeight = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'water', qty: 99 } });
  check('weight-bound qty exact', byWeight.ok && byWeight.qtyAllowed === 20 && byWeight.binding === 'weight', JSON.stringify(byWeight));
  // bread: 250g/900ml -> 80 by weight, 44 by volume.
  const byVolume = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: {}, incoming: { good: 'bread', qty: 99 } });
  check('volume-bound qty exact', byVolume.qtyAllowed === 44 && byVolume.binding === 'volume', JSON.stringify(byVolume));
  // reserved bread eats volume before incoming is judged.
  const withReserved = calculateCapacity({ capacity: SHOP_CAPACITY, current: {}, reserved: { bread: 44 }, incoming: { good: 'bread', qty: 1 } });
  check('destination reservation blocks overfill', withReserved.qtyAllowed === 0, JSON.stringify(withReserved));
  // both bind equally: capacity 2kg/2L, water 1kg/1L -> 2 by each.
  const both = calculateCapacity({ capacity: { weightGrams: 2000, volumeMl: 2000 }, current: {}, reserved: {}, incoming: { good: 'water', qty: 5 } });
  check("binding 'both' when weight and volume tie", both.binding === 'both' && both.qtyAllowed === 2, JSON.stringify(both));
  check("'both' reason mentions weight AND volume", /وزن/.test(both.reasonAr) && /حجم/.test(both.reasonAr), both.reasonAr);
  const bothAccept = acceptDecision({ stock: {}, reserved: {}, good: 'water', qty: 5, capacity: { weightGrams: 2000, volumeMl: 2000 }, facilityAr: 'المحل' });
  check("acceptDecision 'both' reason mentions weight AND volume",
    bothAccept.binding === 'both' && /وزن/.test(bothAccept.reasonAr) && /حجم/.test(bothAccept.reasonAr), JSON.stringify(bothAccept));
  // acceptDecision hardened inputs.
  check('acceptDecision rejects NaN qty', !acceptDecision({ stock: {}, reserved: {}, good: 'bread', qty: NaN, capacity: SHOP_CAPACITY, facilityAr: 'المحل' }).ok);
  check('acceptDecision rejects negative qty', !acceptDecision({ stock: {}, reserved: {}, good: 'bread', qty: -5, capacity: SHOP_CAPACITY, facilityAr: 'المحل' }).ok);
  check('acceptDecision rejects unknown good', !acceptDecision({ stock: {}, reserved: {}, good: 'zzz' as never, qty: 1, capacity: SHOP_CAPACITY, facilityAr: 'المحل' }).ok);
  check('acceptDecision rejects negative stock (no freed capacity)',
    acceptDecision({ stock: { stone: -100 }, reserved: {}, good: 'stone', qty: 999, capacity: SHOP_CAPACITY, facilityAr: 'المحل' }).qtyAllowed === 0);
}

// 4) Destination reservation ledger: owner network, king vs citizen warehouse.
{
  const ledger = new CapacityLedger();
  const kingShop = shop('2:0', 'treasury', { bread: 40 });
  const r1 = ledger.reserve({ id: 'r1', facility: kingShop, good: 'bread', qty: 4, actorOwner: 'treasury', networkKeys: [kingShop.key] });
  check('reserve within remaining volume (40 bread = 36L, room 4)', r1.ok && r1.qtyReserved === 4, JSON.stringify(r1));
  const r2 = ledger.reserve({ id: 'r2', facility: kingShop, good: 'bread', qty: 1, actorOwner: 'treasury', networkKeys: [kingShop.key] });
  check('second reservation cannot overfill destination', !r2.ok && r2.qtyReserved === 0, JSON.stringify(r2));
  check('duplicate reservation id rejected', !ledger.reserve({ id: 'r1', facility: kingShop, good: 'seeds', qty: 1, actorOwner: 'treasury', networkKeys: [kingShop.key] }).ok);
  check('release frees destination capacity', ledger.release('r1').ok
    && ledger.reserve({ id: 'r3', facility: kingShop, good: 'bread', qty: 4, actorOwner: 'treasury', networkKeys: [kingShop.key] }).ok);
  check('confirm releases reservation (stock now counted by caller)', ledger.confirm('r3').ok && !ledger.confirm('r3').ok);
  check('unknown reservation release rejected', !ledger.release('nope').ok);
  const citizenWh = warehouse('6:0', 77, {});
  check('king cannot reserve/draw citizen warehouse', !ledger.reserve({ id: 'r4', facility: citizenWh, good: 'bread', qty: 1, actorOwner: 'treasury', networkKeys: [citizenWh.key] }).ok);
  check('citizen reserves own warehouse', ledger.reserve({ id: 'r5', facility: citizenWh, good: 'bread', qty: 1, actorOwner: 77, networkKeys: [citizenWh.key] }).ok);
  check('facility outside owner network rejected',
    !ledger.reserve({ id: 'r6', facility: shop('9:0', 'treasury', {}), good: 'bread', qty: 1, actorOwner: 'treasury', networkKeys: ['2:0', '3:0'] }).ok);
  check('negative/NaN reservation qty rejected',
    !ledger.reserve({ id: 'r7', facility: kingShop, good: 'bread', qty: -1, actorOwner: 'treasury', networkKeys: [kingShop.key] }).ok
    && !ledger.reserve({ id: 'r8', facility: kingShop, good: 'bread', qty: NaN, actorOwner: 'treasury', networkKeys: [kingShop.key] }).ok);
}

// 5) Internal transfer: same owner, no deal/receipt; cross-owner refused.
{
  const wh = warehouse('1:0', 'treasury', { bread: 20 });
  const own = shop('2:0', 'treasury', {});
  const internal = planInternalTransfer({ from: wh, to: own, good: 'bread', qty: 4, destinationReserved: {}, networkKeys: [wh.key, own.key] });
  check('internal warehouse->own shop planned, no price/receipt',
    internal.ok && internal.qty === 4 && internal.mode === 'internal' && !('receipt' in internal) && !('totalSilver' in internal), JSON.stringify(internal));
  const citizenWh = warehouse('6:0', 77, { bread: 20 });
  check('king drawing citizen warehouse is not internal', !planInternalTransfer({ from: citizenWh, to: own, good: 'bread', qty: 4, destinationReserved: {}, networkKeys: [citizenWh.key, own.key] }).ok);
  check('internal transfer respects destination capacity (partial)',
    planInternalTransfer({ from: wh, to: shop('2:0', 'treasury', { bread: 44 }), good: 'bread', qty: 4, destinationReserved: {}, networkKeys: [wh.key, '2:0'] }).qty === 0);
  check('internal transfer cannot exceed source stock',
    planInternalTransfer({ from: warehouse('1:0', 'treasury', { bread: 2 }), to: own, good: 'bread', qty: 4, destinationReserved: {}, networkKeys: ['1:0', own.key] }).qty === 2);
}

// 6) Cross-owner sale: partial pays accepted only, one confirmed deal,
//    warehouse destination needs decision+network, third party refused.
{
  const prices = createInitialPrices();
  const seller = shop('2:0', 77, { bread: 20 }, 0, 0);
  const buyerNearlyFull = shop('3:0', 'treasury', { bread: 40 }, 0, 2); // room for 4
  const partial = executeCrossOwnerStorageSale({
    seller, buyer: buyerNearlyFull, good: 'bread', qty: 10, prices, pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 1, receiptId: 'p1', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: [buyerNearlyFull.key], buyerReserved: {}, executorOwner: 77,
  });
  check('partial acceptance sells only what fits', partial.ok && partial.qtyAccepted === 4 && partial.sellerStock.bread === 16 && partial.buyerStock.bread === 44, JSON.stringify(partial));
  const full = executeCrossOwnerStorageSale({
    seller, buyer: buyerNearlyFull, good: 'bread', qty: 4, prices, pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 2, receiptId: 'p2', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: [buyerNearlyFull.key], buyerReserved: {}, executorOwner: 77,
  });
  check('partial pays accepted only (less than 10-unit price would be)',
    partial.totalSilver < full.totalSilver * 1.5 && partial.totalSilver > 0, `${partial.totalSilver} vs full4 ${full.totalSilver}`);
  check('NaN qty sale refused, stock untouched',
    !executeCrossOwnerStorageSale({ seller, buyer: shop('3:0', 'treasury', {}), good: 'bread', qty: NaN, prices, pressure: {}, buyerCashSilver: 1e9, tick: 1, seq: 1, receiptId: 'n', prevReceipt: null, allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77 }).ok);
  check('negative-stock seller cannot sell from nothing',
    !executeCrossOwnerStorageSale({ seller: shop('2:0', 77, { bread: -5 }), buyer: shop('3:0', 'treasury', {}), good: 'bread', qty: 1, prices, pressure: {}, buyerCashSilver: 1e9, tick: 1, seq: 1, receiptId: 'n2', prevReceipt: null, allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77 }).ok);

  // Direct to buyer warehouse: needs explicit destination decision + network.
  const buyerWh = warehouse('8:0', 'treasury', {}, 0, 3);
  const noDecision = executeCrossOwnerStorageSale({
    seller, buyer: buyerWh, good: 'bread', qty: 4, prices, pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 3, receiptId: 'w1', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: ['3:0', '8:0'], buyerReserved: {}, executorOwner: 77,
  });
  check('sale direct to buyer warehouse without decision refused', !noDecision.ok && /مخزن|وجهة|شبكة/.test(noDecision.reasonAr), noDecision.reasonAr);
  const withDecision = executeCrossOwnerStorageSale({
    seller, buyer: buyerWh, good: 'bread', qty: 4, prices, pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 3, receiptId: 'w1', prevReceipt: null,
    allowWarehouseDestination: true, buyerNetworkKeys: ['3:0', '8:0'], buyerReserved: {}, executorOwner: 77,
  });
  check('sale to buyer warehouse with decision+network ok', withDecision.ok && withDecision.buyerStock.bread === 4, JSON.stringify(withDecision));
  const thirdParty = executeCrossOwnerStorageSale({
    seller, buyer: buyerWh, good: 'bread', qty: 4, prices, pressure: {},
    buyerCashSilver: 100000, tick: 50, seq: 3, receiptId: 'w2', prevReceipt: null,
    allowWarehouseDestination: true, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77,
  });
  check('destination outside buyer network (third party) refused', !thirdParty.ok, thirdParty.reasonAr);

  // One confirmed deal: same deal id cannot execute twice.
  const ledger = new CapacityLedger();
  const args = {
    seller: shop('2:0', 77, { bread: 20 }, 0, 0), buyer: shop('3:0', 'treasury', {}, 0, 2),
    good: 'bread' as const, qty: 4, prices, pressure: {}, buyerCashSilver: 100000,
    tick: 60, seq: 1, receiptId: 'deal-1', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77,
  };
  const first = executeConfirmedCrossOwnerSale(ledger, args);
  check('confirmed cross-owner deal executes once with receipt', first.ok && !!first.receipt, JSON.stringify(first));
  const again = executeConfirmedCrossOwnerSale(ledger, args);
  check('same deal id cannot execute twice (no double sale)', !again.ok && again.sellerStock.bread === 20, JSON.stringify(again));
  check('destination reservation released after confirmed deal',
    ledger.reservedFor('3:0').bread === undefined || ledger.reservedFor('3:0').bread === 0);
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
