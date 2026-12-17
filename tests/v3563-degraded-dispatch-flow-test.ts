// V3.563: V3.562 removed the degraded shop from brokerSlots, but
// dispatchFlow still carried goods into and out of degraded
// buildings generally: orchard fruit rode to a stopped shop's
// shelf (it sells nothing), cotton to a stopped weaver (it
// processes nothing), and a stopped shop sold tea onward to a
// cafe. Same class as V3.552-V3.562: a maintenance-stopped
// building neither receives nor dispatches chain goods; the
// warehouse overflow leg takes the surplus instead.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.563', parseFloat(GAME_VERSION.slice(1)) >= 3.563, GAME_VERSION);

function run(degradedTheme: ThemeId | null, stores: Partial<Record<ThemeId, object>>) {
  const state = createFreshGameState(1_000_000);
  const placed: Partial<Record<ThemeId, number>> = {};
  const spots: Array<[ThemeId, number, number]> = [
    ['palace', 9, 8], ['orchard', 9, 9], ['shop', 10, 9], ['cafe', 11, 10],
    ['cotton_farm', 9, 10], ['weaver', 10, 10],
  ];
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; }
  for (const [t, row, col] of spots) {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    if (t === degradedTheme) c.degraded = true;
    placed[t] = c.id;
  }
  const chains = createEmptyChainState();
  for (const [t, store] of Object.entries(stores)) {
    chains.stores[makeSlotKey(placed[t as ThemeId]!, 0)] = normalizeStore(store as never);
  }
  const warehouse = { ...state.warehouse, water: 5000 };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains,
    population: 30, citizens: state.citizens, prices: { ...state.prices },
  });
  return { res, placed };
}
const jobsTo = (r: ReturnType<typeof run>, cubeId: number, resource: string) =>
  r.res.chains.jobs.filter((j) => j.toCubeId === cubeId && j.resource === resource);
const jobsFrom = (r: ReturnType<typeof run>, cubeId: number, resource: string) =>
  r.res.chains.jobs.filter((j) => j.fromCubeId === cubeId && j.resource === resource);

// Fruit: degraded shop must not receive orchard fruit.
const fruitDegraded = run('shop', { orchard: { fruit: 10 } });
ok('no fruit carried to degraded shop',
  jobsTo(fruitDegraded, fruitDegraded.placed.shop!, 'fruit').length === 0,
  JSON.stringify(fruitDegraded.res.chains.jobs));
const fruitStanding = run(null, { orchard: { fruit: 10 } });
ok('standing shop still receives fruit',
  jobsTo(fruitStanding, fruitStanding.placed.shop!, 'fruit').length > 0,
  JSON.stringify(fruitStanding.res.chains.jobs));

// Cotton: degraded weaver must not receive cotton it cannot process.
const cottonDegraded = run('weaver', { cotton_farm: { cotton: 10 } });
ok('no cotton carried to degraded weaver',
  jobsTo(cottonDegraded, cottonDegraded.placed.weaver!, 'cotton').length === 0,
  JSON.stringify(cottonDegraded.res.chains.jobs));
const cottonStanding = run(null, { cotton_farm: { cotton: 10 } });
ok('standing weaver still receives cotton',
  jobsTo(cottonStanding, cottonStanding.placed.weaver!, 'cotton').length > 0,
  JSON.stringify(cottonStanding.res.chains.jobs));

// Onward sale: a degraded shop must not dispatch tea to a cafe.
const teaDegraded = run('shop', { shop: { tea: 10 } });
ok('degraded shop dispatches no tea onward',
  jobsFrom(teaDegraded, teaDegraded.placed.shop!, 'tea').length === 0,
  JSON.stringify(teaDegraded.res.chains.jobs));
const teaStanding = run(null, { shop: { tea: 10 } });
ok('standing shop still sends tea to cafe',
  jobsTo(teaStanding, teaStanding.placed.cafe!, 'tea').length > 0,
  JSON.stringify(teaStanding.res.chains.jobs));

console.log(fails ? `${fails} FAIL` : 'v3563 ok');
process.exit(fails ? 1 : 0);
