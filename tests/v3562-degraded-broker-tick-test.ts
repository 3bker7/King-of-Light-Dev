// V3.562: V3.554 stopped a degraded shop counting as the seed
// broker for the farm's saved-seed fallback, but the chain TICK
// still listed it in brokerSlots: wheat/flour/bread were carried
// to the stopped shop's shelf (it sells nothing — foodChannel
// excludes degraded points of sale), seed selection converted
// wheat inside it, and the warehouse-seed fallback stayed blocked.
// Same class as V3.552-V3.561.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.562', parseFloat(GAME_VERSION.slice(1)) >= 3.562, GAME_VERSION);

function run(degraded: boolean, farmStore: object, shopStore: object, warehouseSeeds: number) {
  const state = createFreshGameState(1_000_000);
  const placed: Partial<Record<ThemeId, number>> = {};
  const spots: Array<[ThemeId, number, number]> = [
    ['palace', 9, 8], ['wheat_farm', 9, 9], ['shop', 10, 9], ['mill', 11, 10],
  ];
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; }
  for (const [t, row, col] of spots) {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    if (t === 'shop') c.degraded = degraded;
    placed[t] = c.id;
  }
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(placed.wheat_farm!, 0)] = normalizeStore(farmStore as never);
  chains.stores[makeSlotKey(placed.shop!, 0)] = normalizeStore(shopStore as never);
  const warehouse = { ...state.warehouse, water: 5000, seeds: warehouseSeeds };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains,
    population: 30, citizens: state.citizens, prices: { ...state.prices },
  });
  return { res, placed };
}
const jobsTo = (r: ReturnType<typeof run>, cubeId: number, resource: string) =>
  r.res.chains.jobs.filter((j) => j.toCubeId === cubeId && j.resource === resource);

// Wheat leg: degraded shop must not receive the farm's wheat;
// the legacy direct farm -> mill leg resumes instead.
const wheatDegraded = run(true, { wheat: 10, seeds: 8 }, {}, 0);
ok('no wheat carried to degraded shop',
  jobsTo(wheatDegraded, wheatDegraded.placed.shop!, 'wheat').length === 0,
  JSON.stringify(wheatDegraded.res.chains.jobs));
ok('wheat carried farm -> mill when shop stopped',
  jobsTo(wheatDegraded, wheatDegraded.placed.mill!, 'wheat').length > 0,
  JSON.stringify(wheatDegraded.res.chains.jobs));
const wheatStanding = run(false, { wheat: 10, seeds: 8 }, {}, 0);
ok('standing shop still receives wheat',
  jobsTo(wheatStanding, wheatStanding.placed.shop!, 'wheat').length > 0,
  JSON.stringify(wheatStanding.res.chains.jobs));

// Seed selection: no conversion inside a stopped shop.
const seedDegraded = run(true, { seeds: 8 }, { wheat: 10, seeds: 0 }, 0);
ok('no seed selection in degraded shop',
  seedDegraded.res.chains.totals.seedsSelected === 0,
  String(seedDegraded.res.chains.totals.seedsSelected));
const seedStanding = run(false, { seeds: 8 }, { wheat: 10, seeds: 0 }, 0);
ok('standing shop still selects seed',
  seedStanding.res.chains.totals.seedsSelected > 0,
  String(seedStanding.res.chains.totals.seedsSelected));

// Warehouse-seed fallback: a stopped shop must not block it.
const fallback = run(true, { seeds: 0 }, {}, 10);
ok('warehouse seed reaches farm when shop stopped',
  fallback.res.chains.jobs.some(
    (j) => j.resource === 'seeds' && j.fromKey === 'warehouse'
      && j.toCubeId === fallback.placed.wheat_farm),
  JSON.stringify(fallback.res.chains.jobs));

// Restock: the central warehouse must not refill a stopped shop.
ok('no warehouse restock into degraded shop',
  fallback.res.chains.jobs.every(
    (j) => !(j.fromKey === 'warehouse' && j.toCubeId === fallback.placed.shop)),
  JSON.stringify(fallback.res.chains.jobs));

console.log(fails ? `${fails} FAIL` : 'v3562 ok');
process.exit(fails ? 1 : 0);
