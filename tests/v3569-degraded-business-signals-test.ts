// V3.569: business signals counted degraded (maintenance-stopped)
// buildings as standing supply/demand/existence — a stopped wheat
// farm read as oversupply blocking new founding, a stopped producer
// pruned a pending duplicate as if it stood, and a stopped shop
// silenced the missing-broker signal although it sells nothing
// (same class as V3.552-V3.568). Standing buildings unchanged.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  computeBusinessSignals,
  duplicateIntermediateWithoutDownstream,
  intermediateOversupplied,
} from '../src/game/businessSignals';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import type { Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.569', Number(GAME_VERSION.replace('V3.', '')) >= 569, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubeTemplate = fresh.cubes[0];
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player', ...over,
});
const farm = (degraded: boolean) => mkCube({ id: 90, themeId: 'wheat_farm', degraded });
const mill = (degraded: boolean) => mkCube({ id: 91, themeId: 'mill', degraded });

// Phantom supply: stopped farm + standing mill is NOT oversupply.
ok('degraded farm is not standing oversupply',
  intermediateOversupplied([farm(true), mill(false)], 'wheat_farm') === false);
ok('standing farm still oversupplies one mill',
  intermediateOversupplied([farm(false), mill(false)], 'wheat_farm') === true);
// Phantom demand: stopped mill demands nothing.
ok('degraded mill creates no downstream demand',
  intermediateOversupplied([farm(false), mill(true)], 'wheat_farm') === false);
// Pending duplicate: stopped producer does not make it stale.
ok('degraded producer does not prune pending duplicate',
  duplicateIntermediateWithoutDownstream([farm(true)], 'wheat_farm') === false);
ok('standing producer without downstream still prunes',
  duplicateIntermediateWithoutDownstream([farm(false)], 'wheat_farm') === true);

// Missing broker: only shop stopped -> missing_service shop signal.
function shopSignal(degraded: boolean) {
  const state = createFreshGameState(21);
  const cubes = [mkCube({ id: 92, themeId: 'shop', degraded })];
  const signals = computeBusinessSignals({
    cubes,
    chains: createEmptyChainState(),
    warehouse: state.warehouse,
    citizens: state.citizens,
    totalMonths: state.totalMonths,
    lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  } as Parameters<typeof computeBusinessSignals>[0]);
  return signals.some((s) => s.themeId === 'shop' && s.source === 'missing_service');
}
ok('degraded-only shop still signals missing broker', shopSignal(true) === true);
ok('standing shop silences missing broker', shopSignal(false) === false);

console.log(fails ? `${fails} FAIL` : 'v3569 ok');
process.exit(fails ? 1 : 0);
