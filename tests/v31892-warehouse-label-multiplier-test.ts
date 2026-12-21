// V3.1892 — warehouse stock/inbound/shipment labels glued a bare
// multiplier to the counted noun («في المخزن: عيش × 2 وحدتان»,
// «طالعة من المخزن: عيش × 3 وحدات») while sibling faces name it
// plainly (market offers V3.1872, visit summary V3.1871, advisor
// delta V3.1891). Drop the multiplier in houses.ts and its
// warehouseShopView twin; same counted form. Display only; no
// price or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { warehouseHouseView } from '../src/game/houses';
import { createSeededRng } from '../src/game/rng';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1892, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31892-warehouse-label-multiplier-test.ts'"));

function view(stockQty: number, inboundQty: number, shipQty: number) {
  const wh: StorageFacility = {
    key: '9:0', cubeId: 9, slot: 0, themeId: 'warehouse_bldg',
    kind: 'warehouse', owner: 'treasury', row: 0, col: 0,
    stock: { bread: stockQty },
  };
  return warehouseHouseView({
    warehouse: wh, facilities: [wh],
    inbound: [{ resource: 'bread', amount: inboundQty, fromKey: '1:0' }],
    shipments: [{
      id: 1, resource: 'bread', amount: shipQty, direction: 'out',
      phase: 'to_dest', transportCostSilver: 10,
    } as never],
    ownerNameAr: null,
  });
}

const v2 = view(2, 2, 2);
const batches2 = v2.batches.map((b) => b.labelAr);
ok('stock two named plainly',
  batches2.includes('في المخزن: عيش 2 وحدتان'), batches2.join(' | '));
ok('inbound two named plainly',
  batches2.some((l) => l.startsWith('في الطريق للمخزن: عيش 2 وحدتان')),
  batches2.join(' | '));
ok('shipment two named plainly',
  v2.shipments[0].labelAr.startsWith('طالعة من المخزن: عيش 2 وحدتان'),
  v2.shipments[0].labelAr);

const v3 = view(3, 3, 3);
ok('stock three named plainly',
  v3.batches.map((b) => b.labelAr).includes('في المخزن: عيش 3 وحدات'),
  v3.batches.map((b) => b.labelAr).join(' | '));
ok('shipment three named plainly',
  v3.shipments[0].labelAr.startsWith('طالعة من المخزن: عيش 3 وحدات'),
  v3.shipments[0].labelAr);

const v11 = view(11, 11, 11);
ok('stock eleven named plainly',
  v11.batches.map((b) => b.labelAr).includes('في المخزن: عيش 11 وحدة'),
  v11.batches.map((b) => b.labelAr).join(' | '));

const allLabels = [v2, v3, v11].flatMap((v) => [
  ...v.batches.map((b) => b.labelAr),
  ...v.shipments.map((s) => s.labelAr),
]);
ok('no bare multiplier on warehouse labels',
  allLabels.every((l) => !l.includes('×')), allLabels.join(' | '));
ok('label lines under 12 words',
  allLabels.every((l) => l.split('\n').every((p) => words(p) < 12)),
  allLabels.join(' | '));

// Source scan: multiplier glue gone from both label files. The
// last-deal arithmetic («2 وحدتان × 9 فضة») is a real product
// and stays.
const houses = readFileSync('src/game/houses.ts', 'utf8');
ok('houses source has no multiplier label',
  !houses.includes('× ${unitsCountAr'), 'multiplier label remains');
const twin = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('twin source has no multiplier label',
  !twin.includes('× ${unitsCountAr'), 'multiplier label remains');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31892 OK ${pass}/${pass}` : `v31892 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
