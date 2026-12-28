// V3.2769 — bread chain must not deadlock behind a full broker
// (dev only). Food/water sim 2026-12-26: wheat farm full, mill
// no wheat despite general wheat 42, bakery no flour despite
// flour 337 at the mill. Reproduced: a shop shelf holding 270
// bread (over its 20kg capacity) leaves freeUnitsFor<=0, so
// farm wheat and mill flour legs to the broker never dispatch,
// warehouse overflow caps at 240, and the whole chain stops
// with flourProduced=breadProduced=0 over 2000 ticks. The shop
// is the broker, never a hostage lock: when no broker has room
// the remainder rides the direct farm->mill / mill->bakery leg.
// Broker priority when it has room is unchanged. No economy
// numbers changed. Public V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, getBuildingStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2769',
  Number(GAME_VERSION.replace('V3.', '')) >= 2769, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32769-bread-broker-full-fallback-test.ts'"));

function kingdom(shopBread: number) {
  const s = createFreshGameState(1000000);
  const farm = s.cubes.find((c) => c.themeId === 'wheat_farm')!;
  const mill = s.cubes.find((c) => c.themeId === 'mill')!;
  const bakery = s.cubes.find((c) => c.secondThemeId === 'bakery')!;
  const shop = s.cubes.find((c) => c.themeId === 'shop')!;
  for (const c of s.cubes) {
    if (c.id !== shop.id && c.secondThemeId === 'shop') c.secondThemeId = null;
  }
  s.warehouse.wheat = 42; s.warehouse.flour = 240;
  s.warehouse.bread = 240; s.warehouse.water = 500;
  s.chains.stores[makeSlotKey(farm.id, 0)] =
    { wheat: 600, flour: 0, bread: 0, seeds: 4 } as never;
  s.chains.stores[makeSlotKey(mill.id, 0)] =
    { wheat: 0, flour: 337, bread: 0 } as never;
  s.chains.stores[makeSlotKey(bakery.id, 1)] =
    { wheat: 0, flour: 0, bread: 0 } as never;
  s.chains.stores[makeSlotKey(shop.id, 0)] =
    { wheat: 0, flour: 0, bread: shopBread } as never;
  return { s, farm, mill, bakery, shop };
}

function run(k: ReturnType<typeof kingdom>, ticks: number) {
  let cur = k.s;
  for (let t = 0; t < ticks; t++) {
    const r = advanceChainTick({
      cubes: cur.cubes, warehouse: cur.warehouse, chains: cur.chains,
      population: cur.population, citizens: cur.citizens,
      totalMonths: cur.totalMonths, prices: cur.prices,
      bridges: cur.bridges,
    });
    cur = { ...cur, cubes: r.cubes, warehouse: r.warehouse, chains: r.chains };
  }
  return cur;
}

// Full broker: chain must keep moving via the direct legs.
{
  const k = kingdom(270);
  const after = run(k, 500);
  ok('full broker: mill ground flour', after.chains.totals.flourProduced > 0,
    `flourProduced=${after.chains.totals.flourProduced}`);
  ok('full broker: bakery baked bread', after.chains.totals.breadProduced > 0,
    `breadProduced=${after.chains.totals.breadProduced}`);
  ok('full broker: bakery received flour',
    getBuildingStore(after.chains, k.bakery.id, 1).flour > 0
    || after.chains.totals.flourConsumedByBakery > 0);
  ok('full broker: farm wheat drained by carriers',
    getBuildingStore(after.chains, k.farm.id, 0).wheat < 600);
}

// Broker with room keeps priority: first wheat leg goes to shop.
{
  const k = kingdom(0);
  const after = run(k, 1);
  const wheatJob = after.chains.jobs.find((j) => j.resource === 'wheat');
  ok('broker priority: wheat leg targets shop',
    wheatJob?.toKey === makeSlotKey(k.shop.id, 0),
    `to=${wheatJob?.toKey}`);
}

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
