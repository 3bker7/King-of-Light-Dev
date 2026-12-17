// V3.564: with no broker shop standing, the legacy direct
// wheat/flour/bread legs still carried goods into and out of
// degraded buildings: wheat rode farm -> stopped mill (it grinds
// nothing), flour mill -> stopped bakery (it bakes nothing), and
// a stopped farm/mill/bakery still dispatched its stock onward.
// dispatchFlow already requires standing source and target
// (V3.563); the direct legs now do the same and the surplus
// rides the warehouse overflow leg instead.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.564', parseFloat(GAME_VERSION.slice(1)) >= 3.564, GAME_VERSION);

function run(degradedTheme: ThemeId | null, stores: Partial<Record<ThemeId, object>>) {
  const state = createFreshGameState(1_000_000);
  const placed: Partial<Record<ThemeId, number>> = {};
  const spots: Array<[ThemeId, number, number]> = [
    ['palace', 9, 8], ['wheat_farm', 9, 9], ['mill', 10, 9], ['bakery', 11, 10],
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

// Wheat: degraded mill must not receive farm wheat (no broker).
const wheatDegraded = run('mill', { wheat_farm: { wheat: 10, seeds: 4 } });
ok('no wheat carried to degraded mill',
  jobsTo(wheatDegraded, wheatDegraded.placed.mill!, 'wheat').length === 0,
  JSON.stringify(wheatDegraded.res.chains.jobs));
const wheatStanding = run(null, { wheat_farm: { wheat: 10, seeds: 4 } });
ok('standing mill still receives wheat',
  jobsTo(wheatStanding, wheatStanding.placed.mill!, 'wheat').length > 0,
  JSON.stringify(wheatStanding.res.chains.jobs));

// Flour: degraded bakery must not receive mill flour (no broker).
const flourDegraded = run('bakery', { mill: { flour: 10 } });
ok('no flour carried to degraded bakery',
  jobsTo(flourDegraded, flourDegraded.placed.bakery!, 'flour').length === 0,
  JSON.stringify(flourDegraded.res.chains.jobs));
const flourStanding = run(null, { mill: { flour: 10 } });
ok('standing bakery still receives flour',
  jobsTo(flourStanding, flourStanding.placed.bakery!, 'flour').length > 0,
  JSON.stringify(flourStanding.res.chains.jobs));

// Sources: a degraded farm/mill/bakery dispatches nothing onward.
const farmDegraded = run('wheat_farm', { wheat_farm: { wheat: 10, seeds: 4 } });
ok('degraded farm dispatches no wheat',
  jobsFrom(farmDegraded, farmDegraded.placed.wheat_farm!, 'wheat').length === 0,
  JSON.stringify(farmDegraded.res.chains.jobs));
const millDegraded = run('mill', { mill: { flour: 10 } });
ok('degraded mill dispatches no flour',
  jobsFrom(millDegraded, millDegraded.placed.mill!, 'flour').length === 0,
  JSON.stringify(millDegraded.res.chains.jobs));
const bakeryDegraded = run('bakery', { bakery: { bread: 10 } });
ok('degraded bakery dispatches no bread',
  jobsFrom(bakeryDegraded, bakeryDegraded.placed.bakery!, 'bread').length === 0,
  JSON.stringify(bakeryDegraded.res.chains.jobs));
const bakeryStanding = run(null, { bakery: { bread: 10 } });
ok('standing bakery still dispatches bread',
  jobsFrom(bakeryStanding, bakeryStanding.placed.bakery!, 'bread').length > 0,
  JSON.stringify(bakeryStanding.res.chains.jobs));

console.log(fails ? `${fails} FAIL` : 'v3564 ok');
process.exit(fails ? 1 : 0);
