// V3.594: warehouse->shop replenishment still planned transfers
// out of a degraded stopped warehouse and into a degraded stopped
// shop, although a stopped building serves nobody (broker shop
// V3.562, dispatchFlow V3.563, overflow warehouse V3.565).
// Replenishment now reads standing facilities only.
import { GAME_VERSION } from '../src/game/updateGuard';
import { planReplenishment, type StorageFacility } from '../src/game/storageDistribution';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.594', parseFloat(GAME_VERSION.slice(1)) >= 3.594, GAME_VERSION);

const wh = (over: Partial<StorageFacility> = {}): StorageFacility => ({
  key: '1:0', cubeId: 1, slot: 0, themeId: 'warehouse_bldg', kind: 'warehouse',
  owner: 'treasury', row: 0, col: 0, stock: { bread: 20, seeds: 20 }, ...over,
});
const shop = (over: Partial<StorageFacility> = {}): StorageFacility => ({
  key: '2:0', cubeId: 2, slot: 0, themeId: 'shop', kind: 'shop',
  owner: 'treasury', row: 0, col: 2, stock: { bread: 0, seeds: 0 }, ...over,
});

ok('degraded warehouse distributes nothing',
  planReplenishment({ warehouse: wh({ degraded: true }), shops: [shop()], tick: 100 })
    .transfers.length === 0);
ok('degraded shop receives nothing',
  planReplenishment({ warehouse: wh(), shops: [shop({ degraded: true })], tick: 100 })
    .transfers.length === 0);
ok('mixed: only the standing shop is served', (() => {
  const plan = planReplenishment({
    warehouse: wh(),
    shops: [shop({ degraded: true }), shop({ key: '3:0', cubeId: 3, col: 3 })],
    tick: 100,
  });
  return plan.transfers.length > 0 && plan.transfers.every((t) => t.toKey === '3:0');
})());
ok('control: standing warehouse serves standing shop',
  planReplenishment({ warehouse: wh(), shops: [shop()], tick: 100 }).transfers.length > 0);

console.log(fails ? `${fails} FAIL` : 'v3594 ok');
process.exit(fails ? 1 : 0);
