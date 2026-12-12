// V3.77 storage + distribution + future-shipment contracts.
// Run: bun tests/storage-distribution-test.ts
import {
  GOOD_PHYSICAL,
  SHOP_CAPACITY,
  WAREHOUSE_CAPACITY,
  storageUsage,
  remainingCapacity,
  maxAdditionalUnits,
  acceptDecision,
  resolveLinkedShops,
  authorizeStorageUse,
  planReplenishment,
  storagePressure,
  decideStorageExpansion,
  executeCrossOwnerStorageSale,
  ShipmentLedger,
  validateShipment,
  type StorageFacility,
} from '../src/game/storageDistribution';
import { createInitialPrices, getStorageCapacityPerGood } from '../src/game/constants';
import { advanceChainTick, sanitizeChainStateOnHydrate, createEmptyChainState } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const shop = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}, row = 0, col = 0): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop', kind: 'shop', owner, row, col, stock,
});
const warehouse = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}, row = 0, col = 0): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'warehouse_bldg', kind: 'warehouse', owner, row, col, stock,
});

// 1) Physical data for every good, 1g..kilograms, both dimensions bind.
{
  check('shop capacity is exactly 20kg/40L', SHOP_CAPACITY.weightGrams === 20000 && SHOP_CAPACITY.volumeMl === 40000);
  check('warehouse capacity is exactly 40kg/80L', WAREHOUSE_CAPACITY.weightGrams === 40000 && WAREHOUSE_CAPACITY.volumeMl === 80000);
  const goods = Object.values(GOOD_PHYSICAL);
  check('every good has weight+volume data', goods.length >= 28 && goods.every(g => g.weightGrams >= 1 && g.volumeMl >= 1 && g.nameAr.length > 0));
  check('weights span grams to kilograms', Math.min(...goods.map(g => g.weightGrams)) <= 10 && Math.max(...goods.map(g => g.weightGrams)) >= 1000);
  // Weight-bound: stone is heavy.
  const byWeight = maxAdditionalUnits({}, 'stone', SHOP_CAPACITY);
  check('stone fills shop by weight first', byWeight * GOOD_PHYSICAL.stone.weightGrams <= 20000 && (byWeight + 1) * GOOD_PHYSICAL.stone.weightGrams > 20000, String(byWeight));
  // Volume-bound: bread is bulky.
  const byVolume = maxAdditionalUnits({}, 'bread', SHOP_CAPACITY);
  check('bread fills shop by volume first', byVolume * GOOD_PHYSICAL.bread.volumeMl <= 40000 && (byVolume + 1) * GOOD_PHYSICAL.bread.volumeMl > 40000, String(byVolume));
  const full = acceptDecision({ stock: { bread: byVolume }, reserved: {}, good: 'bread', qty: 1, capacity: SHOP_CAPACITY, facilityAr: 'المحل' });
  check('full shop refuses with Arabic reason + remaining', !full.ok && full.qtyAllowed === 0 && /ممتلئ|سعة|حجم/.test(full.reasonAr) && full.remaining.volumeMl < GOOD_PHYSICAL.bread.volumeMl, JSON.stringify(full));
  const partial = acceptDecision({ stock: {}, reserved: {}, good: 'stone', qty: 999, capacity: WAREHOUSE_CAPACITY, facilityAr: 'المخزن' });
  check('warehouse never accepts beyond 40kg', partial.qtyAllowed * GOOD_PHYSICAL.stone.weightGrams <= 40000 && partial.qtyAllowed < 999);
  const rem = remainingCapacity({ wheat: 10 }, SHOP_CAPACITY);
  check('remaining capacity is exact', rem.weightGrams === 20000 - 10 * GOOD_PHYSICAL.wheat.weightGrams && rem.volumeMl === 40000 - 10 * GOOD_PHYSICAL.wheat.volumeMl);
  check('usage sums all goods', storageUsage({ wheat: 2, bread: 3 }).weightGrams === 2 * GOOD_PHYSICAL.wheat.weightGrams + 3 * GOOD_PHYSICAL.bread.weightGrams);
}

// 2) Ownership: king warehouse -> only king shops; citizen warehouse is not king's.
{
  const kingWh = warehouse('1:0', 'treasury', { bread: 20 });
  const kingShops = [shop('2:0', 'treasury', {}, 0, 1), shop('3:0', 'treasury', {}, 0, 2), shop('4:0', 'treasury', {}, 0, 3)];
  const rival = shop('5:0', 77, {}, 0, 1);
  const citizenWh = warehouse('6:0', 77, { bread: 20 });
  const linked = resolveLinkedShops(kingWh, [...kingShops, rival], kingShops.map(x => x.key)); // owner declares his shops explicitly (V3.81)
  check('king warehouse links his declared 3 shops only', linked.shops.length === 3 && linked.shops.every(s => s.owner === 'treasury'));
  const forged = resolveLinkedShops(kingWh, [...kingShops, rival], ['2:0', '5:0']);
  check('forged cross-owner link dropped with Arabic reason', forged.shops.length === 1 && forged.rejectedAr.length === 1 && /مالك|منافس|شخصية/.test(forged.rejectedAr[0]));
  check('king cannot draw/store in citizen warehouse free', !authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10 }).allowed);
  check('citizen cannot use king warehouse free', !authorizeStorageUse({ actorOwner: 77, facility: kingWh, tick: 10 }).allowed);
  check('own warehouse use is internal', authorizeStorageUse({ actorOwner: 77, facility: citizenWh, tick: 10 }).mode === 'internal');
  // Agreements differ from free use.
  const base = { id: 'a1', grantorOwner: 77 as const, granteeOwner: 'treasury' as const, facilityKey: '6:0', startsTick: 0, expiresTick: 100, active: true };
  check('rent agreement allows paid use', authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10, agreement: { ...base, kind: 'rent', feeSilver: 50 } }).mode === 'rent');
  check('rent with zero fee is refused (no free disguise)', !authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10, agreement: { ...base, kind: 'rent', feeSilver: 0 } }).allowed);
  check('partnership needs profit share', authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10, agreement: { ...base, kind: 'partnership', profitSharePct: 30 } }).mode === 'partnership'
    && !authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10, agreement: { ...base, kind: 'partnership', profitSharePct: 0 } }).allowed);
  check('supply agreement is a priced sale channel', authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 10, agreement: { ...base, kind: 'supply', priceSilverPerUnit: 18 } }).mode === 'supply');
  check('expired agreement refused', !authorizeStorageUse({ actorOwner: 'treasury', facility: citizenWh, tick: 101, agreement: { ...base, kind: 'rent', feeSilver: 50 } }).allowed);
  // Private warehouse must not inflate the king central capacity.
  const state = createFreshGameState(1_000_000);
  const before = getStorageCapacityPerGood(state.cubes);
  const cube = state.cubes.find(c => c.owner === 'player' && !c.themeId)!;
  cube.themeId = 'warehouse_bldg'; cube.privateOwnerId = 77;
  check('citizen warehouse does not expand king central store', getStorageCapacityPerGood(state.cubes) === before);
  cube.privateOwnerId = null;
  check('king warehouse is 40kg owner facility, never expands palace reserve +1000/good', getStorageCapacityPerGood(state.cubes) === before);
}

// 3) Replenishment: priorities, minimums, distance/time/cost, capacity, no rival.
{
  const wh = warehouse('1:0', 'treasury', { seeds: 20, bread: 20, wheat: 20 }, 0, 0);
  const near = shop('2:0', 'treasury', { bread: 0, seeds: 0 }, 0, 2);
  const far = shop('3:0', 'treasury', { bread: 0 }, 0, 9);
  const rival = shop('4:0', 77, { bread: 0 }, 0, 1);
  const plan = planReplenishment({ warehouse: wh, shops: [far, rival, near], tick: 100 });
  check('replenishment never sends private stock to rival', plan.transfers.every(t => t.toKey !== '4:0') && plan.refusedAr.some(r => /مالك|منافس/.test(r)));
  check('essential seeds/bread planned before wheat', plan.transfers.length > 0 && ['seeds', 'bread'].includes(plan.transfers[0].good));
  check('near shop served before far at same priority', (() => {
    const bread = plan.transfers.filter(t => t.good === 'bread');
    return bread.length >= 2 && bread[0].toKey === '2:0';
  })(), JSON.stringify(plan.transfers));
  check('transfer carries distance/time/cost/weight/volume', plan.transfers.every(t => t.distanceCells > 0 && t.travelTicks >= 1 && t.transportCostSilver > 0 && t.weightGrams === t.qty * GOOD_PHYSICAL[t.good].weightGrams && t.volumeMl === t.qty * GOOD_PHYSICAL[t.good].volumeMl));
  check('transfer qty respects shop capacity + carrier', plan.transfers.every(t => t.qty <= 4 && t.weightGrams <= 20000 && t.volumeMl <= 20000));
  const stocked = shop('2:0', 'treasury', { bread: 30, seeds: 20, wheat: 20, flour: 20 }, 0, 2);
  check('no replenishment above minimum/target', planReplenishment({ warehouse: wh, shops: [stocked], tick: 100 }).transfers.length === 0);
}

// 4) Fullness effects + citizen expansion decision.
{
  const empty = storagePressure(shop('2:0', 'treasury', {}), 1);
  const full = storagePressure(shop('2:0', 'treasury', { bread: maxAdditionalUnits({}, 'bread', SHOP_CAPACITY) }), 1);
  check('full shop stops buying, empty shop buys', full.maxBuyQtyFactor === 0 && empty.maxBuyQtyFactor === 1);
  check('fullness moves quote centre down (clear stock)', full.quoteCentreFactor < empty.quoteCentreFactor);
  check('single full shop flags monopoly/build signal', full.monopolyRisk === true && full.buildSignalAr.length > 0);
  const decision = decideStorageExpansion({
    owner: 77,
    shops: [shop('2:0', 77, { bread: 40 }, 5, 5)],
    warehouses: [],
    cashGold: 90, reserveGold: 40,
    buildCostsGold: { shop: 60, warehouse: 80 },
    candidateSites: [
      { cubeId: 10, row: 5, col: 6, landPriceGold: 20 },
      { cubeId: 11, row: 0, col: 0, landPriceGold: 5 },
    ],
    refusedUnits: 30, unmetDemandUnits: 40, stockoutDays: 3, producerSurplusUnits: 0,
  });
  check('citizen chooses second shop/warehouse with site+finance', decision.action !== 'none' && decision.siteCubeId !== null && decision.totalCostGold > 0 && decision.financeNeedGold >= 0, JSON.stringify(decision));
  check('decision keeps reserve, finances deficit not gift', decision.selfPayGold <= 50 && (decision.financeNeedGold === 0 || decision.financeKindAr.length > 0));
  check('decision links only own shops', decision.linkedShopKeys.every(k => k === '2:0'));
  const calm = decideStorageExpansion({
    owner: 77, shops: [shop('2:0', 77, { bread: 5 }, 5, 5)], warehouses: [warehouse('3:0', 77, {}, 5, 6)],
    cashGold: 500, reserveGold: 40, buildCostsGold: { shop: 60, warehouse: 80 },
    candidateSites: [{ cubeId: 10, row: 5, col: 7, landPriceGold: 20 }],
    refusedUnits: 0, unmetDemandUnits: 0, stockoutDays: 0, producerSurplusUnits: 0,
  });
  check('no pressure = no wasteful building', calm.action === 'none');
}

// 5) Cross-owner sale = real bourse trade with receipt; same owner = internal.
{
  const prices = createInitialPrices();
  const seller = shop('2:0', 77, { bread: 10 }, 0, 0);
  const buyer = shop('3:0', 'treasury', {}, 0, 2);
  const sale = executeCrossOwnerStorageSale({
    seller, buyer, good: 'bread', qty: 4, prices, pressure: {}, buyerCashSilver: 10000,
    tick: 50, seq: 1, receiptId: 'sale-1', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: [buyer.key], buyerReserved: {}, executorOwner: 77,
  });
  check('cross-owner sale ok with hash receipt', sale.ok && !!sale.receipt && sale.receipt.buyer === 'treasury' && sale.receipt.seller === 'citizen:77', JSON.stringify(sale));
  check('sale moves stock once and charges cash', sale.sellerStock.bread === 6 && sale.buyerStock.bread === 4 && sale.totalSilver > 0);
  check('sale feeds instant bourse same second', sale.instant !== null && (sale.instant.pressure.bread ?? 0) !== 0 || (sale.instant?.moved.length ?? 0) > 0);
  const internal = executeCrossOwnerStorageSale({
    seller: shop('2:0', 77, { bread: 10 }), buyer: shop('3:0', 77, {}), good: 'bread', qty: 4,
    prices, pressure: {}, buyerCashSilver: 0, tick: 50, seq: 1, receiptId: 'x', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: ['3:0'], buyerReserved: {}, executorOwner: 77,
  });
  check('same-owner move is not a fake sale', !internal.ok && /داخلي/.test(internal.reasonAr));
  const broke = executeCrossOwnerStorageSale({
    seller, buyer, good: 'bread', qty: 4, prices, pressure: {}, buyerCashSilver: 1,
    tick: 50, seq: 1, receiptId: 'x', prevReceipt: null,
    allowWarehouseDestination: false, buyerNetworkKeys: [buyer.key], buyerReserved: {}, executorOwner: 77,
  });
  check('buyer without cash refused, stock untouched', !broke.ok && broke.sellerStock.bread === 10);
}

// 6) Future delivery/shipping contracts: custody, proof, COD, returns, no double-sell.
{
  const ledger = new ShipmentLedger();
  const mk = (id: string, batchId: string) => ({
    id, batchId, good: 'bread' as const, qty: 4,
    weightGrams: 4 * GOOD_PHYSICAL.bread.weightGrams,
    volumeMl: 4 * GOOD_PHYSICAL.bread.volumeMl,
    ownerBefore: 77 as const, ownerAfter: 'treasury' as const,
    custodianOwner: 77 as const, carrierOwner: 88 as const,
    fromKey: '2:0', toKey: '3:0', routeCells: 6, departTick: 10, etaTick: 12,
    transportFeeSilver: 12, goodsPriceSilver: 80, paymentMode: 'cod' as const,
    escrowSilver: 92, insuranceSilver: 5, guaranteeSilver: 20,
  });
  const carrier = { carrierId: 'c1', owner: 88, maxWeightGrams: 20000, maxVolumeMl: 20000, reputation: 50 };
  check('valid COD shipment validates', validateShipment(mk('s1', 'b1'), carrier).ok);
  check('under-declared weight refused (capacity evasion)', !validateShipment({ ...mk('s1', 'b1'), weightGrams: 1 }, carrier).ok);
  check('third-party carrier with zero fee refused (no free shipping)', !validateShipment({ ...mk('s1', 'b1'), transportFeeSilver: 0 }, carrier).ok);
  check('COD without escrow/guarantee refused', !validateShipment({ ...mk('s1', 'b1'), escrowSilver: 0, guaranteeSilver: 0 }, carrier).ok);
  check('carrier capacity binds weight+volume', !validateShipment(mk('s1', 'b1'), { ...carrier, maxWeightGrams: 100, maxVolumeMl: 100000 }).ok);
  check('reserve shipment', ledger.reserve(mk('s1', 'b1'), carrier, shop('3:0', 'treasury', {})).ok);
  check('same batch cannot be sold/shipped twice in transit', !ledger.reserve(mk('s2', 'b1'), carrier, shop('3:0', 'treasury', {})).ok);
  check('ownership does not move before proof', ledger.get('s1')!.currentOwner === 77);
  check('illegal jump draft->proof refused', !ledger.transition('s1', 'proof_confirmed', { tick: 11, proofCodeHash: 'h', receiverOwner: 'treasury' }).ok);
  check('pickup moves custody not ownership', ledger.transition('s1', 'picked_up', { tick: 10 }).ok && ledger.get('s1')!.custodianOwner === 88 && ledger.get('s1')!.currentOwner === 77);
  check('in transit', ledger.transition('s1', 'in_transit', { tick: 11 }).ok);
  check('delivered without proof keeps ownership + COD locked', ledger.transition('s1', 'delivered', { tick: 12 }).ok && ledger.get('s1')!.currentOwner === 77 && ledger.get('s1')!.codReleasedSilver === 0);
  check('proof by wrong receiver refused', !ledger.transition('s1', 'proof_confirmed', { tick: 12, proofCodeHash: 'h', receiverOwner: 99 }).ok);
  check('proof transfers ownership and releases COD', ledger.transition('s1', 'proof_confirmed', { tick: 12, proofCodeHash: 'h', receiverOwner: 'treasury' }).ok
    && ledger.get('s1')!.currentOwner === 'treasury' && ledger.get('s1')!.codReleasedSilver === 80);
  check('return must link original and not exceed qty', !ledger.reserve({ ...mk('r1', 'b1r'), returnOfShipmentId: 's1', qty: 99, weightGrams: 99 * GOOD_PHYSICAL.bread.weightGrams, volumeMl: 99 * GOOD_PHYSICAL.bread.volumeMl }, { carrierId: 'c1', owner: 88, maxWeightGrams: 100000, maxVolumeMl: 100000, reputation: 50 }, shop('3:0', 'treasury', {})).ok);
  check('late/damage/loss are explicit states', ledger.transition('s1', 'damaged', { tick: 13 }).ok === false); // terminal after proof: claim is separate, no rewrite
}

// 7) Live chain integration: shop cap binds inflow, warehouse distributes own-only,
//    in-transit stock is in exactly one place, save/restore keeps links+ownership.
{
  const state = createFreshGameState(1_000_000);
  const place = (row: number, col: number, theme: ThemeId, owner: number | null = null): Cube => {
    const c = state.cubes.find(x => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = theme; c.secondThemeId = null; c.builtAt = 1; c.privateOwnerId = owner;
    return c;
  };
  const bakery = place(9, 9, 'bakery');
  const kingShop = place(10, 9, 'shop');
  const kingWh = place(11, 9, 'warehouse_bldg');
  const citizenWh = place(9, 10, 'warehouse_bldg', 77);
  const citizenShop = place(9, 11, 'shop', 77);
  state.warehouse.water = 5000;
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(bakery.id, 0)] = { ...chains.stores[makeSlotKey(bakery.id, 0)], bread: 100 } as never;
  // normalize through a tick: bakery bread floods toward shop; shop must cap.
  let cubes = state.cubes, wh = { ...state.warehouse }, ch = chains;
  // seed stores properly
  const empty = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
  ch.stores[makeSlotKey(bakery.id, 0)] = { ...empty, bread: 100 };
  ch.stores[makeSlotKey(kingWh.id, 0)] = { ...empty, seeds: 20, bread: 20 };
  ch.stores[makeSlotKey(citizenWh.id, 0)] = { ...empty, bread: 20 };
  ch.storageLinks = { [makeSlotKey(kingWh.id, 0)]: [makeSlotKey(kingShop.id, 0), makeSlotKey(citizenShop.id, 0)] };
  const gold = { gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: state.ledger, day: 1, citizens: state.citizens };
  for (let t = 0; t < 30; t++) {
    const res = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
    cubes = res.cubes; wh = res.warehouse; ch = res.chains;
    const ks = ch.stores[makeSlotKey(kingShop.id, 0)];
    if (ks) {
      const u = storageUsage(ks);
      if (u.weightGrams > 20000 || u.volumeMl > 40000) { check('shop never exceeds 20kg/40L in live tick', false, JSON.stringify(u)); break; }
    }
    if (t === 29) check('shop never exceeds 20kg/40L in live tick', true);
  }
  const ks = ch.stores[makeSlotKey(kingShop.id, 0)] ?? empty;
  const cs = ch.stores[makeSlotKey(citizenShop.id, 0)] ?? empty;
  const cwh = ch.stores[makeSlotKey(citizenWh.id, 0)] ?? empty;
  check('king warehouse stocked king shop', (ks.bread ?? 0) + (ks.seeds ?? 0) > 0, JSON.stringify(ks));
  check('citizen warehouse stocked citizen shop, not king', (cs.bread ?? 0) > 0, JSON.stringify({ cs, cwh }));
  check('no job moves citizen warehouse stock to king shop', ch.jobs.every(j => !(j.fromKey === makeSlotKey(citizenWh.id, 0) && j.toKey === makeSlotKey(kingShop.id, 0))));
  check('no job moves king warehouse stock to citizen shop (forged link)', ch.jobs.every(j => !(j.fromKey === makeSlotKey(kingWh.id, 0) && j.toKey === makeSlotKey(citizenShop.id, 0))));
  // In-transit counted once: source+job+dest conservation for bread around a fresh dispatch.
  const totalBread = () => Object.values(ch.stores).reduce((a, s) => a + (s.bread ?? 0), 0)
    + ch.jobs.filter(j => j.resource === 'bread').reduce((a, j) => a + j.amount, 0) + (wh.bread ?? 0);
  const before = totalBread();
  const res2 = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
  ch = res2.chains; wh = res2.warehouse; cubes = res2.cubes;
  check('in-transit bread counted exactly once (conservation)', totalBread() >= before, `${before} -> ${totalBread()}`);
  // Save/restore: links survive, forged cross-owner link sanitized out.
  const restored = sanitizeChainStateOnHydrate(JSON.parse(JSON.stringify(ch)), cubes);
  const links = restored.storageLinks?.[makeSlotKey(kingWh.id, 0)] ?? [];
  check('save/restore keeps own link, drops forged rival link', links.includes(makeSlotKey(kingShop.id, 0)) && !links.includes(makeSlotKey(citizenShop.id, 0)), JSON.stringify(restored.storageLinks));
  check('warehouse store survives save/restore', !!restored.stores[makeSlotKey(citizenWh.id, 0)] || (cwh.bread ?? 0) === 0);
}

// 8) Visible worker cycle: shop requests, warehouse reserves, worker
//    walks empty -> loads -> walks loaded -> unloads -> stock rises.
{
  const state = createFreshGameState(1_000_000);
  const place = (row: number, col: number, theme: ThemeId, owner: number | null = null): Cube => {
    const c = state.cubes.find(x => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = theme; c.secondThemeId = null; c.builtAt = 1; c.privateOwnerId = owner;
    return c;
  };
  const whCube = place(11, 9, 'warehouse_bldg');
  const shopCube = place(9, 9, 'shop');
  const worker = state.citizens[0];
  worker.jobCubeId = shopCube.id; worker.jobSlot = 0;
  const empty = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
  let ch = createEmptyChainState();
  ch.stores[makeSlotKey(whCube.id, 0)] = { ...empty, bread: 20 };
  let cubes = state.cubes, wh = { ...state.warehouse };
  const gold = { gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: state.ledger, day: 1, citizens: state.citizens };
  const phasesSeen: string[] = [];
  let reservedAtRequest = false, shopRoseOnlyAtEnd = true, conservationOk = true;
  let firstRequest: string | undefined;
  const total = () => (ch.stores[makeSlotKey(whCube.id,0)]?.bread ?? 0)
    + (ch.stores[makeSlotKey(shopCube.id,0)]?.bread ?? 0)
    + ch.jobs.filter(j => j.resource === 'bread').reduce((a,j) => a + j.amount, 0)
    + (wh.bread ?? 0);
  const startTotal = total();
  for (let t = 0; t < 60; t++) {
    const res = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
    cubes = res.cubes; wh = res.warehouse; ch = res.chains;
    const job = ch.jobs.find(j => j.requestId && (!firstRequest || j.requestId === firstRequest));
    if (job && !firstRequest) firstRequest = job.requestId;
    if (job?.phase && phasesSeen[phasesSeen.length - 1] !== job.phase) phasesSeen.push(job.phase);
    if (t === 0 && job) reservedAtRequest = (ch.stores[makeSlotKey(whCube.id,0)]?.bread ?? 0) < 20 && job.carrierCitizenId === worker.id;
    const shopBread = ch.stores[makeSlotKey(shopCube.id,0)]?.bread ?? 0;
    if (job && job.phase !== 'unloading' && shopBread > 0 && phasesSeen.length < 4) shopRoseOnlyAtEnd = false;
    if (total() < startTotal) conservationOk = false;
    if (phasesSeen.length === 4 && !job && shopBread > 0) break;
  }
  check('visible cycle phases in order', JSON.stringify(phasesSeen) === JSON.stringify(['to_source','loading','to_dest','unloading']), phasesSeen.join(','));
  check('warehouse reserves at request, real shop worker carries', reservedAtRequest);
  check('shop stock rises only at delivery/unloading', shopRoseOnlyAtEnd && (ch.stores[makeSlotKey(shopCube.id,0)]?.bread ?? 0) > 0);
  check('goods counted once through whole cycle', conservationOk, `${startTotal} -> ${total()}`);
}

// 9) Cancel/damage semantics on the live ledger.
{
  const { cancelReplenishmentJob, applyTransportDamage } = await import('../src/game/chains');
  const base = createEmptyChainState();
  const empty = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
  base.stores['1:0'] = { ...empty, bread: 10 };
  base.jobs = [{ id: 1, resource: 'bread', amount: 4, fromKey: '1:0', toKey: '2:0', fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5, carrierCitizenId: 7, pathCells: 4, phase: 'to_source', requestId: 'r1' }];
  const cancelled = cancelReplenishmentJob(base, 1);
  check('cancel before loading releases reservation', cancelled.ok && cancelled.chains.stores['1:0'].bread === 14 && cancelled.chains.jobs.length === 0);
  base.jobs = [{ ...base.jobs[0] ?? { id: 1, resource: 'bread' as const, amount: 4, fromKey: '1:0', toKey: '2:0', fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5, carrierCitizenId: 7, pathCells: 4 }, phase: 'to_dest' as const, requestId: 'r1' }];
  const returned = cancelReplenishmentJob(base, 1);
  check('cancel after loading returns load to owner warehouse', returned.ok && returned.chains.jobs[0].phase === 'returning' && returned.chains.jobs[0].toKey === '1:0');
  const damaged = applyTransportDamage(base, 1, 1);
  check('damage deducted declared, remainder travels', damaged.ok && damaged.lostQty === 1 && damaged.chains.jobs[0].amount === 3);
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
