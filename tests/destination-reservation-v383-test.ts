// V3.83 — destination capacity reservation at dispatch (incomingReservedKg)
// + return_blocked when a loaded cancellation has nowhere to return to.
// ChatGPT's inline correction was never run and its package was defective,
// so this is built on the live storageDistribution/capacityLedger instead:
// two shipments to one destination must never promise past its weight OR
// volume, and a blocked return holds its claim instead of vanishing or
// fake-delivering. Failing-first. Run: bun tests/destination-reservation-v383-test.ts
import {
  GOOD_PHYSICAL, ShipmentLedger, transportIncidentAr,
  type Shipment, type StorageFacility,
} from '../src/game/storageDistribution';
import { CapacityLedger, incomingReservedFor } from '../src/game/capacityLedger';
import {
  advanceChainTick, cancelReplenishmentJob, createEmptyChainState,
  sanitizeChainStateOnHydrate,
} from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const shop = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'shop', kind: 'shop', owner, row: 0, col: 0, stock });
const warehouse = (key: string, owner: 'treasury' | number, stock: StorageFacility['stock'] = {}): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: 'warehouse_bldg', kind: 'warehouse', owner, row: 0, col: 0, stock });
const carrier = { carrierId: 'c1', owner: 88, maxWeightGrams: 100000, maxVolumeMl: 100000, reputation: 50 };
const mk = (id: string, batchId: string, good: Shipment['good'], qty: number, toKey = '3:0'): Shipment => ({
  id, batchId, good, qty,
  weightGrams: qty * GOOD_PHYSICAL[good].weightGrams,
  volumeMl: qty * GOOD_PHYSICAL[good].volumeMl,
  ownerBefore: 77, ownerAfter: 'treasury', custodianOwner: 77, carrierOwner: 88,
  fromKey: '2:0', toKey, routeCells: 6, departTick: 10, etaTick: 12,
  transportFeeSilver: 12, goodsPriceSilver: 80, paymentMode: 'cod',
  escrowSilver: 92, insuranceSilver: 5, guaranteeSilver: 20,
});

// 1) Two shipments, one destination: the second may not promise past capacity.
{
  const ledger = new ShipmentLedger();
  // Shop 20kg/40L holding 36 bread = 9kg/32.4L. Room: 11kg / 7.6L.
  const dest = shop('3:0', 'treasury', { bread: 36 });
  const s1 = ledger.reserve(mk('s1', 'b1', 'bread', 4), carrier, dest); // +1kg/3.6L
  check('first shipment reserves destination room', s1.ok, JSON.stringify(s1));
  check('record stamps incomingReservedKg/volume', ledger.get('s1')?.incomingReservedKg === 1
    && ledger.get('s1')?.incomingReservedVolumeMl === 3600, JSON.stringify(ledger.get('s1')));
  check('ledger reports incomingReservedKg for destination',
    ledger.incomingReservedKgFor('3:0') === 1 && ledger.incomingReservedVolumeMlFor('3:0') === 3600);
  // Second: 5 bread = 1.25kg/4.5L -> volume 32.4+3.6+4.5 = 40.5L > 40L.
  const s2 = ledger.reserve(mk('s2', 'b2', 'bread', 5), carrier, dest);
  check('second shipment cannot exceed destination volume', !s2.ok && /سعة|حجم|محجوز/.test(s2.reasonAr), JSON.stringify(s2));
  check('refused shipment holds no claim', ledger.get('s2') === null && ledger.incomingReservedKgFor('3:0') === 1);
  // Exactly the remaining room still fits (4 bread = 3.6L; total 39.6L).
  check('shipment that exactly fits remaining room accepted',
    ledger.reserve(mk('s3', 'b3', 'bread', 4), carrier, dest).ok
    && ledger.incomingReservedKgFor('3:0') === 2);
  // Weight binds too: water 1kg/1L into a shop with 19kg stock, 1L used.
  const heavy = new ShipmentLedger();
  const heavyDest = shop('3:0', 'treasury', { water: 19 });
  check('weight-bound first shipment fits', heavy.reserve(mk('w1', 'bw1', 'water', 1), carrier, heavyDest).ok);
  check('weight-bound second shipment refused (21kg > 20kg)',
    !heavy.reserve(mk('w2', 'bw2', 'water', 1), carrier, heavyDest).ok);
  // Deleting the destination must not bypass the reservation check.
  check('reserve without destination refused (no deletion bypass)',
    !(ledger.reserve as (...a: unknown[]) => { ok: boolean })(mk('s9', 'b9', 'bread', 1), carrier).ok);
  check('destination key mismatch refused',
    !ledger.reserve(mk('s10', 'b10', 'bread', 1), carrier, shop('9:0', 'treasury', {})).ok);
  check('destination owned by a third party refused',
    !ledger.reserve(mk('s11', 'b11', 'bread', 1), carrier, shop('3:0', 55, {})).ok);
  // Cancelling before pickup frees the destination claim for the next shipment.
  check('cancel before pickup frees incoming reservation',
    ledger.transition('s1', 'cancelled', { tick: 10 }).ok
    && ledger.incomingReservedKgFor('3:0') === 1
    && ledger.reserve(mk('s4', 'b4', 'bread', 4), carrier, dest).ok);
}

// 2) Cancel after loading with no return room -> return_blocked, claim held.
{
  const ledger = new ShipmentLedger();
  const dest = shop('3:0', 'treasury', {});
  check('shipment dispatched', ledger.reserve(mk('s1', 'b1', 'bread', 4), carrier, dest).ok);
  ledger.transition('s1', 'picked_up', { tick: 10 });
  ledger.transition('s1', 'in_transit', { tick: 11 });
  // Return warehouse (40kg/80L) is full of bread: 88 bread = 22kg/79.2L,
  // room 0.8L < the 3.6L load coming back.
  const fullReturn = warehouse('2:0', 77, { bread: 88 });
  const blocked = ledger.cancelAfterLoading('s1', fullReturn);
  check('cancel after loading with no return room is return_blocked',
    blocked.ok && blocked.state === 'return_blocked' && ledger.get('s1')?.state === 'return_blocked',
    JSON.stringify(blocked));
  check('return_blocked reason is Arabic and names the state',
    /return_blocked|عودة/.test(blocked.reasonAr) && /محجوز|سعة|مكان/.test(blocked.reasonAr), blocked.reasonAr);
  check('blocked load is not lost and ownership did not move',
    ledger.get('s1')?.qty === 4 && ledger.get('s1')?.currentOwner === 77);
  // The claim moved: original destination is free again, the return
  // destination now carries the incoming reservation (priority claim).
  check('claim transfers from destination to return destination',
    ledger.incomingReservedKgFor('3:0') === 0 && ledger.incomingReservedKgFor('2:0') === 1);
  check('new shipment into the blocked return destination cannot jump the claim',
    !ledger.reserve({ ...mk('s2', 'b2', 'bread', 1, '2:0'), ownerAfter: 77 }, carrier, fullReturn).ok);
  check('retry while still full stays return_blocked',
    ledger.retryReturn('s1', fullReturn).state === 'return_blocked');
  // Stock drains: now the return fits and completes.
  const drained = warehouse('2:0', 77, { bread: 80 });
  const retry = ledger.retryReturn('s1', drained);
  check('retry after room frees -> returning', retry.ok && retry.state === 'returning', JSON.stringify(retry));
  check('returning completes to returned and frees the claim',
    ledger.transition('s1', 'returned', { tick: 14 }).ok && ledger.incomingReservedKgFor('2:0') === 0);
  check('transportIncidentAr names return_blocked',
    /return_blocked|عودة/.test(transportIncidentAr('return_blocked')));
  // With room from the start, cancel after loading goes straight to returning.
  const ledger2 = new ShipmentLedger();
  ledger2.reserve(mk('s1', 'b1', 'bread', 4), carrier, dest);
  ledger2.transition('s1', 'picked_up', { tick: 10 });
  const straight = ledger2.cancelAfterLoading('s1', warehouse('2:0', 77, {}));
  check('cancel after loading with return room -> returning',
    straight.ok && straight.state === 'returning', JSON.stringify(straight));
  // Direct transition may not bypass the return-room check.
  const ledger4 = new ShipmentLedger();
  ledger4.reserve(mk('s1', 'b1', 'bread', 4), carrier, dest);
  ledger4.transition('s1', 'picked_up', { tick: 10 });
  check('direct transition to returning/return_blocked refused (room check cannot be bypassed)',
    !ledger4.transition('s1', 'returning', { tick: 11 }).ok
    && !ledger4.transition('s1', 'return_blocked', { tick: 11 }).ok
    && ledger4.get('s1')?.state === 'picked_up');
  // Before pickup it is a plain cancellation, never return_blocked.
  const ledger3 = new ShipmentLedger();
  ledger3.reserve(mk('s1', 'b1', 'bread', 4), carrier, dest);
  check('cancel before loading is cancelled, claim freed',
    ledger3.cancelAfterLoading('s1', warehouse('2:0', 77, { bread: 88 })).state === 'cancelled'
    && ledger3.incomingReservedKgFor('3:0') === 0);
}

// 3) capacityLedger surface: incomingReservedFor + ledger kg reporting.
{
  const jobs = [
    { toKey: '3:0', resource: 'bread' as const, amount: 4 },
    { toKey: '3:0', resource: 'water' as const, amount: 2 },
    { toKey: '9:0', resource: 'bread' as const, amount: 10 },
  ];
  const inc = incomingReservedFor(jobs, '3:0');
  check('incomingReservedFor sums kg/volume/stock for one destination',
    inc.incomingReservedKg === 3 && inc.incomingReservedVolumeMl === 5600
    && inc.incomingReserved.bread === 4 && inc.incomingReserved.water === 2,
    JSON.stringify(inc));
  const ledger = new CapacityLedger();
  const dest = shop('3:0', 'treasury', { bread: 36 });
  const r = ledger.reserve({ id: 'r1', facility: dest, good: 'bread', qty: 4, actorOwner: 'treasury', networkKeys: ['3:0'] });
  check('CapacityLedger.reserve reports incomingReservedKg after',
    r.ok && r.incomingReservedKg === 1, JSON.stringify(r));
  check('CapacityLedger.incomingReservedKgFor', ledger.incomingReservedKgFor('3:0') === 1);
}

// 4) Live replenishment job: cancel after loading, warehouse full -> return_blocked;
//    the tick unblocks it when room frees; goods conserved throughout.
{
  const empty = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
  const state = createFreshGameState(1_000_000);
  const place = (row: number, col: number, theme: ThemeId): Cube => {
    const c = state.cubes.find(x => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = theme; c.secondThemeId = null; c.builtAt = 1; c.privateOwnerId = null;
    return c;
  };
  const whCube = place(11, 9, 'warehouse_bldg');
  const shopCube = place(10, 9, 'shop');
  const whKey = makeSlotKey(whCube.id, 0);
  const shopKey = makeSlotKey(shopCube.id, 0);
  // Isolate the pair: the founding kingdom's other chains legitimately
  // drain the full warehouse and free return room behind the test.
  for (const c of state.cubes) {
    if (c !== whCube && c !== shopCube) { c.themeId = null; c.secondThemeId = null; }
  }
  const base = createEmptyChainState();
  base.tick = 20;
  base.nextJobId = 2;
  // Warehouse full by volume: 88 bread = 79.2L of 80L; the 4-bread load
  // (3.6L) cannot come back yet.
  base.stores[whKey] = { ...empty, bread: 88 };
  // Shop full by volume (44 bread = 39.6L) so replenishment cannot
  // drain the warehouse and free return room behind the test's back.
  base.stores[shopKey] = { ...empty, bread: 44 };
  base.jobs = [{
    id: 1, resource: 'bread', amount: 4, fromKey: whKey, toKey: shopKey,
    fromCubeId: whCube.id, toCubeId: shopCube.id, departTick: 18, arriveTick: 24,
    carrierCitizenId: null, pathCells: 2, phase: 'to_dest', requestId: 'r1',
    weightGrams: 1000, volumeMl: 3600, incomingReservedKg: 1, incomingReservedVolumeMl: 3600,
  }];
  const cancelled = cancelReplenishmentJob(base, 1);
  check('live cancel after loading, no return room -> return_blocked',
    cancelled.ok && cancelled.blocked === true
    && cancelled.chains.jobs[0].phase === 'return_blocked'
    && cancelled.chains.jobs[0].toKey === whKey,
    JSON.stringify(cancelled.chains.jobs[0]));
  check('blocked job keeps its incomingReservedKg claim on the warehouse',
    cancelled.chains.jobs[0].incomingReservedKg === 1);
  // Tick while still full: stays blocked, load neither delivered nor lost.
  const gold = { gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: state.ledger, day: 1, citizens: state.citizens };
  let ch = cancelled.chains;
  let cubes = state.cubes; let wh = { ...state.warehouse };
  for (let t = 0; t < 3; t++) {
    const res = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
    cubes = res.cubes; wh = res.warehouse; ch = res.chains;
  }
  const held = ch.jobs.find(j => j.id === 1);
  check('tick keeps return_blocked while warehouse full, load held once',
    held?.phase === 'return_blocked' && held.amount === 4
    && (ch.stores[shopKey]?.bread ?? 0) === 44 && (ch.stores[whKey]?.bread ?? 0) === 88, JSON.stringify(held));
  // Drain the warehouse; the tick must unblock -> returning -> unloading -> stock back.
  ch = { ...ch, stores: { ...ch.stores, [whKey]: { ...empty, bread: 80 } } };
  let sawReturning = false;
  for (let t = 0; t < 12; t++) {
    const res = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
    cubes = res.cubes; wh = res.warehouse; ch = res.chains;
    if (ch.jobs.find(j => j.id === 1)?.phase === 'returning') sawReturning = true;
    if (!ch.jobs.find(j => j.id === 1)) break;
  }
  check('tick unblocks return when room frees and load lands back',
    sawReturning && !ch.jobs.find(j => j.id === 1)
    && (ch.stores[whKey]?.bread ?? 0) >= 84,
    `wh=${ch.stores[whKey]?.bread} jobs=${JSON.stringify(ch.jobs)}`);
  // Save/restore: return_blocked survives, forged stamp is recomputed.
  const forged = sanitizeChainStateOnHydrate({
    ...base,
    jobs: [{ ...base.jobs[0], phase: 'return_blocked', toKey: whKey, toCubeId: whCube.id, incomingReservedKg: 999 }],
  }, state.cubes);
  check('hydrate keeps return_blocked and recomputes incomingReservedKg',
    forged.jobs[0]?.phase === 'return_blocked' && forged.jobs[0]?.incomingReservedKg === 1,
    JSON.stringify(forged.jobs[0]));
  const forgedDest = sanitizeChainStateOnHydrate({
    ...base,
    jobs: [{ ...base.jobs[0], phase: 'return_blocked' }],
  }, state.cubes);
  check('hydrate forces a blocked return home (forged shop destination corrected)',
    forgedDest.jobs[0]?.toKey === whKey && forgedDest.jobs[0]?.toCubeId === whCube.id,
    JSON.stringify(forgedDest.jobs[0]));
}

// 5) Engine invariant: every dispatched job is stamped, and stock + incoming
//    reserved never exceeds destination weight/volume at any tick.
{
  const empty = { seeds:0,wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 };
  const state = createFreshGameState(1_000_000);
  const place = (row: number, col: number, theme: ThemeId): Cube => {
    const c = state.cubes.find(x => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = theme; c.secondThemeId = null; c.builtAt = 1; c.privateOwnerId = null;
    return c;
  };
  const bakery = place(9, 9, 'bakery');
  const kingShop = place(10, 9, 'shop');
  const kingWh = place(11, 9, 'warehouse_bldg');
  state.warehouse.water = 5000;
  let ch = createEmptyChainState();
  ch.stores[makeSlotKey(bakery.id, 0)] = { ...empty, bread: 100 };
  ch.stores[makeSlotKey(kingWh.id, 0)] = { ...empty, seeds: 20, bread: 20 };
  const gold = { gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: state.ledger, day: 1, citizens: state.citizens };
  let cubes = state.cubes; let wh = { ...state.warehouse };
  let stamped = true; let invariant = true; let sawJob = false;
  const usage = (stock: Record<string, number>) => Object.entries(stock).reduce(
    (a, [g, q]) => {
      const p = GOOD_PHYSICAL[g as keyof typeof GOOD_PHYSICAL];
      return p && q > 0 ? { w: a.w + p.weightGrams * q, v: a.v + p.volumeMl * q } : a;
    }, { w: 0, v: 0 });
  for (let t = 0; t < 30; t++) {
    const res = advanceChainTick({ cubes, warehouse: wh, chains: ch, population: 30, citizens: state.citizens, prices: state.prices, gold });
    cubes = res.cubes; wh = res.warehouse; ch = res.chains;
    for (const job of ch.jobs) {
      sawJob = true;
      const p = GOOD_PHYSICAL[job.resource];
      if (job.incomingReservedKg !== (job.amount * p.weightGrams) / 1000
        || job.incomingReservedVolumeMl !== job.amount * p.volumeMl) stamped = false;
    }
    for (const [key, cap] of [[makeSlotKey(kingShop.id, 0), { w: 20000, v: 40000 }],
      [makeSlotKey(kingWh.id, 0), { w: 40000, v: 80000 }]] as const) {
      const stockUse = usage((ch.stores[key] ?? {}) as Record<string, number>);
      const inc = incomingReservedFor(ch.jobs, key);
      if (stockUse.w + inc.incomingReservedKg * 1000 > cap.w + 1e-9
        || stockUse.v + inc.incomingReservedVolumeMl > cap.v + 1e-9) invariant = false;
    }
  }
  check('engine dispatched jobs in the scenario', sawJob);
  check('every dispatched job stamped incomingReservedKg/volume', stamped);
  check('stock + incoming reserved never exceeds shop/warehouse capacity', invariant);
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
