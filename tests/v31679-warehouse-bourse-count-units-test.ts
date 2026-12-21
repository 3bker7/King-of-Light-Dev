// V3.1679 — warehouse/bourse house quantities printed bare («عيش × 4»,
// «في المخزن: عيش × 5», «طلب 4، عرض 2», «آخر صفقة: 6×9 فضة») while
// neighbouring lines name «وحدة». Name the unit everywhere. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  warehouseHouseView, warehouseShipmentLine, bourseHouseView,
  recordBourseReceipts,
} from '../src/game/houses';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1679, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31679-warehouse-bourse-count-units-test.ts'"));

const facility = (
  key: string, kind: 'shop' | 'warehouse',
  owner: StorageFacility['owner'], stock: StorageFacility['stock'],
): StorageFacility => ({
  key, cubeId: Number(key.split(':')[0]), slot: 0,
  themeId: kind === 'shop' ? 'shop' : 'warehouse_bldg',
  kind, owner, row: 0, col: 0, stock,
});

// Shipment label names the unit.
const ship = warehouseShipmentLine({
  id: 1, resource: 'bread', amount: 4, direction: 'out',
  phase: 'to_source', transportCostSilver: 2.5,
});
ok('shipment qty names unit', ship.labelAr.includes('عيش 4 وحدات'), ship.labelAr);
ok('shipment line under 12 words',
  ship.labelAr.split('\n').every((l) => words(l) < 12), ship.labelAr);

// Warehouse batches: shelf stock and inbound name the unit.
const wh = facility('9:0', 'warehouse', 'treasury', { bread: 5 });
const shop = facility('10:0', 'shop', 'treasury', {});
const view = warehouseHouseView({
  warehouse: wh, facilities: [wh, shop],
  inbound: [{ resource: 'wheat', amount: 3, fromKey: '1:0' }],
  shipments: [], ownerNameAr: null,
});
ok('shelf batch qty names unit',
  view.batches.some((b) => b.labelAr.includes('عيش 5 وحدات')),
  view.batches.map((b) => b.labelAr).join(' | '));
ok('inbound batch qty names unit',
  view.batches.some((b) => b.labelAr.includes('قمح 3 وحدات')),
  view.batches.map((b) => b.labelAr).join(' | '));
ok('batch lines under 12 words',
  view.batches.every((b) => words(b.labelAr) < 12),
  view.batches.map((b) => b.labelAr).join(' | '));

// Bourse house: last deal, volume demand/supply, movement reason.
const receipts = recordBourseReceipts(undefined, [{
  resource: 'wheat', qty: 6, side: 'demand', priceSilver: 9,
  day: 3, sourceAr: 'محل',
}]);
const bourse = bourseHouseView({
  resource: 'wheat', priceSilver: 9, previousPriceSilver: 8.5,
  receipts, facilities: [shop],
  cashSilverOf: () => 100_000,
  dailyBought: 4, dailySold: 2, livePressure: 0.2, marketStoryAr: null,
});
ok('last deal qty names unit',
  bourse.lastDealAr.includes('6 وحدات'), bourse.lastDealAr);
ok('volume demand/supply name unit',
  bourse.volumeAr.includes('طلب 4 وحدات')
    && bourse.volumeAr.includes('عرض 2 وحدتان'),
  bourse.volumeAr);
ok('movement demand/supply name unit',
  bourse.movementReasonAr.includes('طلب 4 وحدات')
    && bourse.movementReasonAr.includes('عرض 2 وحدتان'),
  bourse.movementReasonAr);
ok('bourse lines under 12 words',
  [bourse.lastDealAr, bourse.volumeAr, bourse.movementReasonAr]
    .every((l) => words(l) < 12),
  [bourse.lastDealAr, bourse.volumeAr, bourse.movementReasonAr].join(' | '));

// Shop/warehouse twin shipment label names the unit too.
const twin = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('shop shipment qty names unit',
  twin.includes('${nameAr} ${unitsCountAr(job.amount)}\\n${stateAr}'), 'bare twin');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31679 OK ${pass}/${pass}` : `v31679 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
