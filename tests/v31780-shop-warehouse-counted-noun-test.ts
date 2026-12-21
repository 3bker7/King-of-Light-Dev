// V3.1780 — warehouse faces printed a fixed shop/warehouse
// singular for every linked count: «(2 محل)», «(3 محل)»,
// «(2 مخزن)», while the counted noun 2 takes the dual, 3-10
// the plural and 11-99 the accusative singular. Now via
// shopsCountAr / warehousesCountAr («محلان», «3 محلات»,
// «11 محلًا», «2 مخزنان»). Display only, no link rule changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { warehouseHouseView } from '../src/game/houses';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1780, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31780-shop-warehouse-counted-noun-test.ts'"));

const wh: StorageFacility = {
  key: '9:0', cubeId: 9, slot: 0, themeId: 'warehouse_bldg',
  kind: 'warehouse', owner: 'treasury', row: 0, col: 0,
  stock: {},
};
const shopsAr = (n: number): string => warehouseHouseView({
  warehouse: wh,
  facilities: [wh, ...Array.from({ length: n }, (_, i): StorageFacility => ({
    key: `${20 + i}:0`, cubeId: 20 + i, slot: 0, themeId: 'shop_bldg',
    kind: 'shop', owner: 'treasury', row: 0, col: i, stock: {},
  }))],
  inbound: [], shipments: [], ownerNameAr: null,
}).ownerShopsAr;

ok('one shop singular', shopsAr(1).includes('(1 محل)'), shopsAr(1));
ok('two shops dual', shopsAr(2).includes('(محلان)') && !shopsAr(2).includes('2 محلان'), shopsAr(2));
ok('three shops plural', shopsAr(3).includes('(3 محلات)'), shopsAr(3));
ok('eleven shops accusative', shopsAr(11).includes('(11 محلًا)'), shopsAr(11));
ok('no fixed shop singular',
  !shopsAr(2).includes('(2 محل)') && !shopsAr(3).includes('(3 محل)'));

const houses = readFileSync('src/game/houses.ts', 'utf8');
ok('houses source counted', !houses.includes('${ownerShops.length} محل'));
const twin = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('twin source counted',
  !twin.includes('${linkedSameOwner} محل')
  && !twin.includes('${linkedSameOwner} مخزن')
  && twin.includes('shopsCountAr(linkedSameOwner)')
  && twin.includes('warehousesCountAr(linkedSameOwner)'));

for (const n of [1, 2, 3, 11])
  for (const line of shopsAr(n).split('\n'))
    ok(`line under 12 words: ${line}`,
      line.trim().split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
