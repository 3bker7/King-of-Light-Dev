// V3.566: with no broker shop standing, the kingdom-warehouse
// seed leg still carried genesis seed to a degraded
// (maintenance-stopped) wheat farm that sows nothing, draining
// the crown seed stock onto a stopped farm's store. Every other
// chain leg already requires a standing target (V3.562-V3.565);
// the warehouse-seed leg now does the same.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.566', parseFloat(GAME_VERSION.slice(1)) >= 3.566, GAME_VERSION);

function run(farmDegraded: boolean) {
  const state = createFreshGameState(1_000_000);
  const placed: Record<string, number> = {};
  const spots: Array<[string, number, number]> = [['palace', 9, 8], ['wheat_farm', 9, 9]];
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  for (const [t, row, col] of spots) {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t as never; c.secondThemeId = null; c.builtAt = 1;
    if (t === 'wheat_farm' && farmDegraded) c.degraded = true;
    placed[t] = c.id;
  }
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(placed.wheat_farm, 0)] = normalizeStore({ wheat: 0, seeds: 0 } as never);
  const warehouse = { ...state.warehouse, water: 5000, seeds: 20 };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains,
    population: 30, citizens: state.citizens, prices: { ...state.prices },
  });
  return { res, placed };
}
const seedJobsToFarm = (r: ReturnType<typeof run>) =>
  r.res.chains.jobs.filter((j) => j.toCubeId === r.placed.wheat_farm && j.resource === 'seeds');

const degraded = run(true);
ok('degraded wheat farm receives no warehouse seed',
  seedJobsToFarm(degraded).length === 0,
  JSON.stringify(degraded.res.chains.jobs));
ok('crown seed stock not drained to stopped farm',
  (degraded.res.warehouse.seeds ?? 0) === 20,
  String(degraded.res.warehouse.seeds));
const standing = run(false);
ok('standing wheat farm still receives warehouse seed',
  seedJobsToFarm(standing).length > 0,
  JSON.stringify(standing.res.chains.jobs));

if (fails) { console.log(`${fails} FAILURES`); process.exit(1); }
console.log('v3566 degraded farm seeds: all pass');
