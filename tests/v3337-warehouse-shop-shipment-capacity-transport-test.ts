// V3.337 — warehouse/shop shipment/capacity/transport honesty:
// one view over the same facilities and transport jobs the panels
// and chain engine read. A shop is 20 kg/40 L and a built
// warehouse 40 kg/80 L; inbound shipments reserve destination
// shelf room from dispatch, so remaining room counts shelf stock
// plus inbound-reserved (the old panels read shelf stock alone
// and overstated the room). Goods are counted once and stock
// rises only at delivery; a warehouse serves only its owner's
// linked shops; same-owner legs are free, cross-owner legs settle
// their frozen order at delivery, and the recorded transport
// cost is the carrier wage share, never deducted alone. Only a
// phased replenishment leg cancels, now reachable from the shop
// panel too. The palace central reserve is a separate store.
// No numbers changed.
import { readFileSync } from 'node:fs';
import { CARRY_BATCH, MAX_ACTIVE_JOBS } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { shopHouseView, warehouseHouseView } from '../src/game/houses';
import {
  CARRIER_CAPACITY,
  SHOP_CAPACITY,
  WAREHOUSE_CAPACITY,
  deriveStorageFacilities,
} from '../src/game/storageDistribution';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import type { GameState, TransportJob } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.337 (${GAME_VERSION})`);
ok(SHOP_CAPACITY.weightGrams === 20000 && SHOP_CAPACITY.volumeMl === 40000 &&
  WAREHOUSE_CAPACITY.weightGrams === 40000 &&
  WAREHOUSE_CAPACITY.volumeMl === 80000 &&
  CARRIER_CAPACITY.weightGrams === 20000 &&
  CARRIER_CAPACITY.volumeMl === 20000 &&
  CARRY_BATCH === 4 && MAX_ACTIVE_JOBS === 120,
  'capacity/carrier/batch/job numbers unchanged');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const emptyStore = {
  seeds: 0, wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
  clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
  fish: 0, crops: 0, fruit: 0, dates: 0, honey: 0, tea: 0, wool: 0,
  brick: 0, glass: 0, coal: 0, steel: 0, rubber: 0, gears: 0, lamb: 0,
  beef: 0, oil: 0, jewelry: 0,
};

// Fresh shop: empty shelf, broker reserve for chain inputs named.
const freshView = warehouseShopShipmentCapacityTransportView(fresh, 129, 0);
ok(freshView.titleAr === 'المخزن والمحل — شحنة وسعة ونقل' &&
  freshView.kind === 'shop' && freshView.capacityKg === 20 &&
  freshView.capacityLitres === 40 && freshView.stockUnits === 0 &&
  freshView.remainingKg === 20 && freshView.remainingLitres === 40 &&
  freshView.brokerReserveKg === 7.4 && freshView.brokerReserveLitres === 11.1 &&
  freshView.centralReserveUnits === 180 && freshView.linesAr.length === 6,
  'fresh shop capacity and broker reserve read live', freshView);
ok(freshView.linesAr.join(' ').includes('مفيش شركة شحن مستقلة') &&
  freshView.linesAr.join(' ').includes('احتياطي قصر الشعب المركزي مخزن تاني') &&
  freshView.linesAr.join(' ').includes('مش وصول مضمون بتاريخ'),
  'no shipping company, central reserve separate, no arrival promise');

// Shop with stock + inbound replenishment + waiting sale leg:
// remaining room counts the inbound reservation, not shelf alone.
const replenishment: TransportJob = {
  id: 1, resource: 'bread', amount: 4, fromKey: '143:0', toKey: '129:0',
  fromCubeId: 143, toCubeId: 129, departTick: 0, arriveTick: 20,
  carrierCitizenId: 1, pathCells: 4, phase: 'to_dest',
  transportCostSilver: 2.5,
};
const sale: TransportJob = {
  id: 2, resource: 'wheat', amount: 2, fromKey: '128:0', toKey: '129:0',
  fromCubeId: 128, toCubeId: 129, departTick: 0, arriveTick: 20,
  carrierCitizenId: null,
  carrierWaitReasonAr: 'النقل ينتظر مواطنًا حقيقيًا حرًّا يحمله',
  pathCells: 2, transportCostSilver: 1.5,
  order: { payer: 'treasury', payee: 1, priceSilver: 30 },
};
const withWarehouse: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === 143 ? { ...c, themeId: 'warehouse_bldg' as const } : c
  ),
  chains: {
    ...fresh.chains,
    tick: 10,
    stores: {
      '129:0': { ...emptyStore, bread: 10 },
      '143:0': { ...emptyStore, bread: 10 },
    },
    jobs: [replenishment, sale],
  },
};
const shopView = warehouseShopShipmentCapacityTransportView(withWarehouse, 129, 0);
ok(shopView.stockUnits === 10 && shopView.stockKg === 2.5 &&
  shopView.stockLitres === 9 && shopView.inboundShipments === 2 &&
  shopView.inboundUnits === 6 && shopView.inboundKg === 2 &&
  shopView.inboundLitres === 4.9 && shopView.remainingKg === 15.5 &&
  shopView.remainingLitres === 26.1 && shopView.waitingShipments === 1 &&
  shopView.cancellableShipments === 1 &&
  shopView.transportCostSilver === 4 && shopView.orderPriceSilver === 30 &&
  shopView.linkedSameOwner === 1,
  'inbound reservation counted in remaining room', shopView);
ok(shopView.shipments[0].labelAr.includes('جاية للمحل: عيش × 4') &&
  shopView.shipments[0].cancellable &&
  !shopView.shipments[1].cancellable &&
  shopView.shipments[1].stateAr.includes('ينتظر مواطنًا'),
  'replenishment cancellable, waiting sale leg named not cancellable',
  shopView.shipments);
ok(shopView.linesAr.join(' ').includes('حصة أجر الحمّال بس') &&
  shopView.linesAr.join(' ').includes('مش بتتخصم لوحدها') &&
  shopView.linesAr.join(' ').includes('الملك ما يقدرش يسحب من مخزن مواطن'),
  'transport cost and owner limits declared');

// Defect fix: house panels count inbound-reserved room too.
const shopCube = withWarehouse.cubes.find((c) => c.id === 129)!;
const shopHouse = shopHouseView({
  cube: shopCube,
  stock: { bread: 10 },
  ownerNameAr: null,
  reserved: { bread: 4, wheat: 2 },
});
ok(shopHouse.reservedKg === 2 && shopHouse.reservedLitres === 4.9 &&
  shopHouse.remainingAr.includes('15.5') &&
  shopHouse.remainingAr.includes('26.1'),
  'shop panel remaining room counts inbound reservation', shopHouse);
const facilities = deriveStorageFacilities(
  withWarehouse.cubes, withWarehouse.chains.stores, makeSlotKey
);
const warehouseFacility = facilities.find((f) => f.key === '143:0')!;
const warehouseHouse = warehouseHouseView({
  warehouse: { ...warehouseFacility, stock: { bread: 160 } },
  facilities,
  inbound: [{ resource: 'flour', amount: 10, fromKey: 'warehouse' }],
  shipments: [],
  ownerNameAr: null,
});
ok(warehouseHouse.reservedKg === 4 && warehouseHouse.reservedLitres === 7 &&
  warehouseHouse.surplusExitOnly &&
  warehouseHouse.remainingAr.includes('-4'),
  'warehouse panel surplus counts inbound reservation', warehouseHouse);

// Warehouse view: outbound leg, owner network, 40/80 capacity.
const warehouseView = warehouseShopShipmentCapacityTransportView(
  withWarehouse, 143, 0
);
ok(warehouseView.kind === 'warehouse' && warehouseView.capacityKg === 40 &&
  warehouseView.capacityLitres === 80 &&
  warehouseView.outboundShipments === 1 &&
  warehouseView.outboundUnits === 4 && warehouseView.remainingKg === 37.5 &&
  warehouseView.linkedSameOwner === 2 &&
  warehouseView.linesAr.join(' ').includes('بيخدم محلات صاحبه المرتبطة بيه بس'),
  'warehouse capacity, outbound leg and owner network read live',
  warehouseView);

// Private warehouse: owner named, king withdrawal refused in text.
const citizen = fresh.citizens[0];
const privateWarehouse: GameState = {
  ...withWarehouse,
  cubes: withWarehouse.cubes.map((c) =>
    c.id === 143 ? { ...c, privateOwnerId: citizen.id } : c
  ),
};
const privateView = warehouseShopShipmentCapacityTransportView(
  privateWarehouse, 143, 0
);
ok(privateView.isPrivate && privateView.ownerNameAr === citizen.name &&
  privateView.linesAr.join(' ').includes(citizen.name),
  'private warehouse owner named honestly', privateView);

// Real engine: cancelling after loading returns the load, gold intact.
const cancelled = gameReducer(withWarehouse, {
  type: 'CANCEL_SHIPMENT', jobId: 1,
});
const cancelledJob = cancelled.chains.jobs.find((j) => j.id === 1)!;
ok(cancelledJob.phase === 'returning' && cancelledJob.toKey === '143:0' &&
  cancelled.gold === withWarehouse.gold,
  'cancel after loading returns load with no gold deduction');
const returnView = warehouseShopShipmentCapacityTransportView(cancelled, 143, 0);
ok(returnView.inboundShipments === 1 &&
  returnView.shipments[0].labelAr.includes('جاية للمخزن') &&
  !returnView.shipments[0].cancellable,
  'returning load reads as inbound to its warehouse', returnView.shipments);

// Real engine: destination stock rises only when unloading completes.
const unloading: GameState = {
  ...withWarehouse,
  chains: {
    ...withWarehouse.chains,
    jobs: [{ ...replenishment, phase: 'unloading' as const, arriveTick: 10 }],
  },
};
ok(unloading.chains.stores['129:0'].bread === 10,
  'stock not raised before unloading completes');
const delivered = gameReducer(unloading, { type: 'TICK' });
ok(delivered.chains.stores['129:0'].bread === 14,
  'stock rises by the load at delivery', delivered.chains.stores['129:0']);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = warehouseShopShipmentCapacityTransportView(sim, 129, 0);
ok(sim.population === sim.citizens.length && sim.satisfaction === 92 &&
  sim.gold === 1430 && simView.stockUnits === 12 &&
  simView.stockKg === 3.6 && simView.remainingKg === 16.4 &&
  simView.linesAr.length === 6,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length, simView });

// Wiring: both panels read the one view, shop cancel reaches engine.
const panels = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8'
);
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8'
);
ok(panels.includes('warehouseShopShipmentCapacityTransportView') &&
  panels.includes('WarehouseShopCard') &&
  panels.includes('incomingReservedFor(state.chains.jobs, key)') &&
  panels.includes('view.reservedKg') &&
  inspector.includes(
    '<ShopHousePanel state={gameState} cube={cube} slot={slot} onCancelShipment={onCancelShipment} />'
  ),
  'both panels read the one view and shop cancel is wired');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3337 warehouse/shop shipment/capacity/transport: all ok');
