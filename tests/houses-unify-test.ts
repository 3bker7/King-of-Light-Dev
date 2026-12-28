/**
 * Houses unification (dev only, over V3.84/01397e8): people house with
 * Arabic search/filter/pagination/explicit ownership (no silent 50
 * cut), shop 20kg/40L + warehouse 40kg/80L single volume source (no
 * 45/90), legacy 600 never masquerading as weight/volume stop, shop
 * ledger from real retail deals, bourse last instant receipt + real
 * volume/offers/requests/movement reason, warehouse batches/surplus
 * exit-only/owner shops/king cannot withdraw from a citizen.
 * Run: bun tests/houses-unify-test.ts
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizeArabic, peopleHouseView, capacityStop, shopHouseView,
  warehouseHouseView, bourseHouseView, recordBourseReceipts,
} from '../src/game/houses';
import {
  SHOP_CAPACITY, WAREHOUSE_CAPACITY, CAPACITY_CALIBRATION,
  authorizeStorageUse, type StorageFacility,
} from '../src/game/storageDistribution';
import { VOLUME_CALIBRATION_DECISION } from '../src/game/unitCalibration';
import { getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD } from '../src/game/constants';
import type { Citizen, Cube } from '../src/game/types';

let passed = 0;
function test(name: string, fn: () => void): void {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (e) { console.error(`FAIL ${name}`); throw e; }
}

const citizen = (id: number, name: string, over: Partial<Citizen> = {}): Citizen => ({
  id, name, gender: 'm', birthMonth: -30, householdId: id, homeCubeId: 1,
  spouseId: null, parentIds: null, jobCubeId: null, jobThemeId: null,
  wealth: 10, attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: {} as Citizen['traits'], memories: [], opinionOfKing: 0,
  needHistory7: [], preferredVenueCubeId: null, cvFiled: false,
  housingRequestMonth: null, ...over,
});
const cube = (id: number, over: Partial<Cube> = {}): Cube => ({
  id, row: 0, col: id, owner: 'player', themeId: 'shop', secondThemeId: null,
  builtAt: 0, secondBuiltAt: null, progress: 0, secondProgress: 0,
  shortage: null, secondShortage: null, isRocky: false, isVillage: false,
  villageName: null, villageLoyaltyDays: 0, ...over,
});

test('people: no silent 50 cut — pagination covers everyone, Arabic search normalizes', () => {
  const people = Array.from({ length: 73 }, (_, i) =>
    citizen(i + 1, i === 70 ? 'إبراهيم الشاذلى' : `مواطن ${i + 1}`));
  const p1 = peopleHouseView(people, [], { query: '', filter: 'all', page: 0, pageSize: 20, totalMonths: 0 });
  assert.equal(p1.total, 73); assert.equal(p1.filteredTotal, 73);
  assert.equal(p1.pageCount, 4); assert.equal(p1.rows.length, 20);
  const p4 = peopleHouseView(people, [], { query: '', filter: 'all', page: 3, pageSize: 20, totalMonths: 0 });
  assert.equal(p4.rows.length, 13);
  assert.match(p4.rangeAr, /61.*73.*73/);
  // Page beyond end clamps, never empty-silent.
  assert.equal(peopleHouseView(people, [], { query: '', filter: 'all', page: 99, pageSize: 20, totalMonths: 0 }).page, 3);
  assert.equal(normalizeArabic('إبراهيم الشاذلى'), normalizeArabic('ابراهيم الشاذلي'));
  const found = peopleHouseView(people, [], { query: 'ابراهيم', filter: 'all', page: 0, pageSize: 20, totalMonths: 0 });
  assert.equal(found.filteredTotal, 1); assert.equal(found.rows[0].citizen.id, 71);
});

test('people: filter + explicit ownership (owner vs worker vs none)', () => {
  const owner = citizen(1, 'مالك', { jobThemeId: 'shop', jobCubeId: 5 });
  const worker = citizen(2, 'عامل', { jobThemeId: 'shop', jobCubeId: 5, jobSlot: 0, employerId: 1 });
  const homeless = citizen(3, 'بلا سكن', { homeCubeId: null });
  const cubes = [cube(1, { themeId: 'house' }), cube(5, { privateOwnerId: 1 }), cube(6, { themeId: 'warehouse_bldg', privateOwnerId: 1 })]; // V3.2773 real house for housed rows
  const all = peopleHouseView([owner, worker, homeless], cubes, { query: '', filter: 'all', page: 0, pageSize: 20, totalMonths: 0 });
  assert.match(all.rows[0].ownershipAr, /يملك/);
  assert.match(all.rows[1].ownershipAr, /لا يملك/);
  assert.match(all.rows[1].ownershipAr, /يعمل عند مالك/);
  const owners = peopleHouseView([owner, worker, homeless], cubes, { query: '', filter: 'owner', page: 0, pageSize: 20, totalMonths: 0 });
  assert.deepEqual(owners.rows.map(r => r.citizen.id), [1]);
  const noHome = peopleHouseView([owner, worker, homeless], cubes, { query: '', filter: 'homeless', page: 0, pageSize: 20, totalMonths: 0 });
  assert.deepEqual(noHome.rows.map(r => r.citizen.id), [3]);
});

test('capacity: 20/40kg and volume single source 40/80L, no 45/90 anywhere in src', () => {
  assert.deepEqual(SHOP_CAPACITY, { weightGrams: 20_000, volumeMl: 40_000 });
  assert.deepEqual(WAREHOUSE_CAPACITY, { weightGrams: 40_000, volumeMl: 80_000 });
  assert.equal(CAPACITY_CALIBRATION.adoptedTestVolumeMl.shop, SHOP_CAPACITY.volumeMl);
  assert.equal(CAPACITY_CALIBRATION.adoptedTestVolumeMl.warehouse, WAREHOUSE_CAPACITY.volumeMl);
  assert.equal(VOLUME_CALIBRATION_DECISION.proposalAdopted, false);
  assert.equal('proposalVolumeMl' in VOLUME_CALIBRATION_DECISION, false);
  for (const f of ['src/game/storageDistribution.ts', 'src/game/unitCalibration.ts', 'src/game/houses.ts']) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.equal(/45_000|90_000/.test(src), false, f);
  }
});

test('legacy 600: physical stop names weight/volume; 600-only stop says so honestly', () => {
  // Seeds are light: 600 seeds = 15kg/21L, shop still has room — a
  // stop here is the legacy count, NOT weight/volume fullness.
  const legacy = capacityStop({ stock: { seeds: 600 }, reserved: {}, good: 'seeds', kind: 'shop' });
  assert.equal(legacy.binding, 'legacy600');
  assert.match(legacy.reasonAr, /600/);
  assert.match(legacy.reasonAr, /حد قديم/);
  assert.ok(legacy.physicalRoomUnits > 0);
  // Stone is dense: weight binds long before 600.
  const weight = capacityStop({ stock: { stone: 4 }, reserved: {}, good: 'stone', kind: 'shop' });
  assert.equal(weight.binding, 'weight'); assert.match(weight.reasonAr, /الوزن/);
  // Cotton is fluffy: volume binds first.
  const volume = capacityStop({ stock: { cotton: 26 }, reserved: {}, good: 'cotton', kind: 'shop' });
  assert.equal(volume.binding, 'volume'); assert.match(volume.reasonAr, /الحجم/);
  const room = capacityStop({ stock: {}, reserved: {}, good: 'bread', kind: 'warehouse' });
  assert.equal(room.binding, null);
});

test('built warehouse never expands palace reserve by 1000/good (40kg owner law)', () => {
  const withWh = [cube(1, { themeId: 'warehouse_bldg' }), cube(2, { themeId: 'warehouse_bldg', privateOwnerId: 7 })];
  assert.equal(getStorageCapacityPerGood(withWh), STORAGE_BASE_PER_GOOD);
  const info = readFileSync(new URL('../src/components/BuildingInfoCard.tsx', import.meta.url), 'utf8');
  assert.equal(info.includes('يوسّع مخزن المملكة'), false);
});

const facility = (key: string, kind: 'shop' | 'warehouse', owner: StorageFacility['owner'], stock: StorageFacility['stock']): StorageFacility =>
  ({ key, cubeId: Number(key.split(':')[0]), slot: 0, themeId: kind === 'shop' ? 'shop' : 'warehouse_bldg', kind, owner, row: 0, col: 0, stock });

test('warehouse house: batches, surplus exit-only, owner shops only, king cannot withdraw from citizen', () => {
  const wh = facility('9:0', 'warehouse', 7, { bread: 100 }); // 25kg/90L > 40kg? bread 250g/900ml: 25kg, 90L > 80L surplus volume
  const ownShop = facility('10:0', 'shop', 7, { bread: 2 });
  const kingShop = facility('11:0', 'shop', 'treasury', {});
  const view = warehouseHouseView({
    warehouse: wh, facilities: [wh, ownShop, kingShop],
    inbound: [{ resource: 'wheat', amount: 4, fromKey: '12:0', phase: 'to_dest' }],
    ownerNameAr: 'سارة',
  });
  assert.match(view.ownerAr, /سارة/);
  assert.equal(view.capacityKg, 40); assert.equal(view.capacityLitres, 80);
  assert.equal(view.surplusExitOnly, true);
  assert.match(view.surplusAr, /خروج بس، بلا مصادرة/);
  assert.deepEqual(view.ownerShopKeys, ['10:0']);
  assert.ok(view.batches.some(b => b.good === 'bread' && b.qty === 100));
  assert.ok(view.batches.some(b => b.good === 'wheat' && b.inbound));
  assert.match(view.kingWithdrawAr, /ممنوع/);
  const auth = authorizeStorageUse({ actorOwner: 'treasury', facility: wh, tick: 0 });
  assert.equal(auth.allowed, false);
});

test('shop house: ledger from real books, owner explicit, signed capacity', () => {
  const shopCube = cube(5, {
    privateOwnerId: 7,
    privateBooks: { sales: 12.5, purchases: 5, wages: 2, upkeep: 1, tax: 0.5 },
    privateBooksLastMonth: { sales: 20, purchases: 8, wages: 3, upkeep: 1, tax: 0 },
  });
  const view = shopHouseView({ cube: shopCube, stock: { bread: 10 }, ownerNameAr: 'سارة' });
  assert.match(view.ownerAr, /سارة/);
  assert.equal(view.capacityKg, 20); assert.equal(view.capacityLitres, 40);
  assert.equal(view.ledger.running.net, 4);
  assert.equal(view.ledger.lastMonth?.net, 8);
  assert.match(view.ledger.sourceAr, /مبيعات ناقص مشتريات/);
  const crown = shopHouseView({ cube: cube(6), stock: {}, ownerNameAr: null });
  assert.match(crown.ownerAr, /الملك/);
  assert.match(crown.ledger.sourceAr, /الخزينة/);
});

test('bourse: instant receipt chain, real volume, offers/requests, movement reason without invention', () => {
  const first = recordBourseReceipts(undefined, [
    { resource: 'wheat', qty: 4, side: 'demand', priceSilver: 9, day: 3, sourceAr: 'محل اشترى من مزارع' },
    { resource: 'wheat', qty: 2, side: 'supply', priceSilver: 9, day: 3, sourceAr: 'مزارع باع لمحل' },
  ]);
  assert.equal(first.seq, 2);
  assert.equal(first.lastByResource.wheat?.qty, 2);
  assert.equal(first.volumeToday.wheat, 6);
  assert.ok(first.lastByResource.wheat!.hash.length >= 8);
  const second = recordBourseReceipts(first, [
    { resource: 'bread', qty: 1, side: 'demand', priceSilver: 20, day: 3, sourceAr: 'مواطن اشترى عيشًا' },
  ]);
  assert.equal(second.seq, 3);
  assert.equal(second.lastByResource.bread?.prevHash, first.lastByResource.wheat?.hash);
  // New day resets today's volume, keeps last receipt.
  const nextDay = recordBourseReceipts(second, [
    { resource: 'bread', qty: 1, side: 'demand', priceSilver: 20, day: 4, sourceAr: 'مواطن اشترى عيشًا' },
  ]);
  assert.equal(nextDay.volumeToday.bread, 1);
  assert.equal(nextDay.volumeToday.wheat ?? 0, 0);

  const shop = facility('10:0', 'shop', 'treasury', { wheat: 10 });
  const emptyShop = facility('11:0', 'shop', 7, { wheat: 1 });
  const view = bourseHouseView({
    resource: 'wheat', priceSilver: 9, previousPriceSilver: 8.5,
    receipts: first, facilities: [shop, emptyShop],
    cashSilverOf: (o) => (o === 'treasury' ? 100_000 : 100_000),
    dailyBought: 4, dailySold: 2, livePressure: 0.2, marketStoryAr: null,
  });
  assert.match(view.lastDealAr, /آخر صفقة/);
  assert.match(view.volumeAr, /6/);
  assert.ok(view.offersQty >= 10); // shelf stock offered for sale
  assert.ok(view.requestsQty > 0); // empty shop deficit = buy request
  assert.match(view.movementReasonAr, /طلب|عرض/);
  const quiet = bourseHouseView({
    resource: 'gem', priceSilver: 100, previousPriceSilver: 100,
    receipts: undefined, facilities: [], cashSilverOf: () => 0,
    dailyBought: 0, dailySold: 0, livePressure: 0, marketStoryAr: null,
  });
  assert.match(quiet.lastDealAr, /لا صفقة مسجلة/);
  assert.match(quiet.movementReasonAr, /لا سبب مخترع/);
});

console.log(`\n${passed} houses tests passed`);
