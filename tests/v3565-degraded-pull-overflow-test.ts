// V3.565: a degraded (maintenance-stopped) building still took
// part in two chain legs: a private consumer pulled recipe inputs
// from the crown warehouse at wholesale (paying for stock it can
// never process), and producer surplus overflowed into a degraded
// warehouse building. dispatchFlow/direct legs already require
// standing source and target (V3.563/V3.564); pullSlots and the
// overflow warehouse index now do the same.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceChainTick, createEmptyChainState, normalizeStore } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.565', parseFloat(GAME_VERSION.slice(1)) >= 3.565, GAME_VERSION);

function run(degradedTheme: ThemeId | ThemeId[] | null, opts: { privateMill?: boolean; warehouseWheat?: number } = {}) {
  const state = createFreshGameState(1_000_000);
  const placed: Partial<Record<ThemeId, number>> = {};
  const spots: Array<[ThemeId, number, number]> = [
    ['palace', 9, 8], ['wheat_farm', 9, 9], ['mill', 10, 9], ['warehouse_bldg', 11, 10],
  ];
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  for (const [t, row, col] of spots) {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    if (Array.isArray(degradedTheme) ? degradedTheme.includes(t) : t === degradedTheme) c.degraded = true;
    if (t === 'mill' && opts.privateMill) c.privateOwnerId = state.citizens[0].id;
    placed[t] = c.id;
  }
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(placed.wheat_farm!, 0)] = normalizeStore({ wheat: 10, seeds: 4 } as never);
  const warehouse = { ...state.warehouse, water: 5000, wheat: opts.warehouseWheat ?? 0 };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains,
    population: 30, citizens: state.citizens, prices: { ...state.prices },
  });
  return { res, placed };
}
const jobsTo = (r: ReturnType<typeof run>, cubeId: number, resource: string) =>
  r.res.chains.jobs.filter((j) => j.toCubeId === cubeId && j.resource === resource);

// Pull: degraded private mill must not pull crown wheat wholesale.
const pullDegraded = run('mill', { privateMill: true, warehouseWheat: 100 });
ok('degraded private mill pulls no crown wheat',
  jobsTo(pullDegraded, pullDegraded.placed.mill!, 'wheat').length === 0,
  JSON.stringify(pullDegraded.res.chains.jobs));
const pullStanding = run(null, { privateMill: true, warehouseWheat: 100 });
ok('standing private mill still pulls crown wheat',
  jobsTo(pullStanding, pullStanding.placed.mill!, 'wheat').length > 0,
  JSON.stringify(pullStanding.res.chains.jobs));

// Overflow: farm surplus (mill degraded, direct leg closed) must
// not overflow into a degraded warehouse building.
const overflowDegraded = run(['mill', 'warehouse_bldg']);
ok('no overflow into degraded warehouse building',
  jobsTo(overflowDegraded, overflowDegraded.placed.warehouse_bldg!, 'wheat').length === 0,
  JSON.stringify(overflowDegraded.res.chains.jobs));
const overflowStanding = run('mill');
ok('standing warehouse building still receives overflow',
  jobsTo(overflowStanding, overflowStanding.placed.warehouse_bldg!, 'wheat').length > 0,
  JSON.stringify(overflowStanding.res.chains.jobs));

if (fails) { console.log(`${fails} FAILURES`); process.exit(1); }
console.log('v3565 degraded pull/overflow: all pass');
