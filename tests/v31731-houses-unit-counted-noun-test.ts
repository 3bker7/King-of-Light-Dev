// V3.1731 — warehouse and bourse house faces printed one fixed
// counted form for every count: «في المخزن: خبز × 3 وحدة»,
// «طلب 3 وحدة، عرض 2 وحدة», «آخر صفقة: 3 وحدة», while the
// counted noun 3-10 takes the plural and 2 the dual. Now via
// unitsCountAr («3 وحدات», «2 وحدتان», «11 وحدة»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bourseHouseView, warehouseHouseView } from '../src/game/houses';
import { createSeededRng } from '../src/game/rng';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1731, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31731-houses-unit-counted-noun-test.ts'"));

const wh: StorageFacility = {
  key: '9:0', cubeId: 9, slot: 0, themeId: 'warehouse_bldg',
  kind: 'warehouse', owner: 'treasury', row: 0, col: 0,
  stock: { bread: 3 },
};
const view = warehouseHouseView({
  warehouse: wh, facilities: [wh],
  inbound: [{ resource: 'bread', amount: 2, fromKey: '1:0' }],
  shipments: [{
    id: 1, resource: 'bread', amount: 3, direction: 'out',
    phase: 'to_dest', transportCostSilver: 10,
  } as never],
  ownerNameAr: null,
});
const labels = view.batches.map((b) => b.labelAr).join(' | ');
ok('warehouse stock 3 plural', labels.includes('عيش 3 وحدات'), labels);
ok('warehouse inbound 2 dual', labels.includes('عيش 2 وحدتان'), labels);
const shipLabels = view.shipments.map((s) => s.labelAr).join(' | ');
ok('shipment 3 plural', shipLabels.includes('عيش 3 وحدات'), shipLabels);

const bourse = bourseHouseView({
  resource: 'bread' as never,
  priceSilver: 5, previousPriceSilver: 5,
  receipts: {
    seq: 1, headHash: 'x', day: 1,
    lastByResource: { bread: { qty: 3, unitPriceSilver: 5, day: 1 } },
    volumeToday: { bread: 11 },
  } as never,
  facilities: [], cashSilverOf: () => 0,
  dailyBought: 3, dailySold: 2, livePressure: 0, marketStoryAr: null,
});
ok('last deal 3 plural', bourse.lastDealAr.includes('3 وحدات'), bourse.lastDealAr);
ok('volume 11 singular', bourse.volumeAr.includes('11 وحدة'), bourse.volumeAr);
ok('movement 3/2 forms',
  bourse.movementReasonAr.includes('طلب 3 وحدات')
  && bourse.movementReasonAr.includes('عرض 2 وحدتان'),
  bourse.movementReasonAr);

const houses = readFileSync('src/game/houses.ts', 'utf8');
ok('no fixed unit forms left',
  !houses.includes('${job.amount} وحدة')
  && !houses.includes('${qty} وحدة')
  && !houses.includes('${physicalRoomUnits} وحدة')
  && !houses.includes('${args.dailyBought} وحدة')
  && !houses.includes('${args.dailySold} وحدة')
  && !houses.includes('${volumeToday} وحدة')
  && !houses.includes('${last.qty} وحدة')
  && !houses.includes('${offersQty} وحدة')
  && !houses.includes('${requestsQty} وحدة'));

const twin = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('twin counted',
  twin.includes('unitsCountAr(job.amount)')
  && twin.includes('shipmentsCountAr(inboundJobs.length)')
  && twin.includes('unitsCountAr(stockUnits)')
  && twin.includes('unitsCountAr(centralReserveUnits)')
  && !twin.includes('${job.amount} وحدة')
  && !twin.includes('${stockUnits} وحدة'));

for (const line of [labels, shipLabels, bourse.lastDealAr,
  bourse.volumeAr, bourse.movementReasonAr]) {
  for (const part of line.split('\n')) {
    ok('line under 12 words', words(part) < 12, part);
  }
}

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
