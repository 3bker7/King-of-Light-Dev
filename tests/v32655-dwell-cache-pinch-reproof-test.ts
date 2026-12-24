// V3.2655 — a cached dwell point that became a corridor
// pinch is evicted, not returned forever. Independent
// source audit, movement/claim family: dwellPoints persist
// on the reused agent across syncs, and a building raised
// beside a booked home/personal point can shrink its free
// span below CITIZEN_PASSING_CENTRE_DISTANCE (1.05) without
// putting it in a footprint or over water. dwellPointAround
// re-proved only footprint + water, so the citizen kept
// parking in the sub-two-abreast slit — the door jam the
// corridor rule forbids — while venueDwellPoint's identical
// re-proof already included the pinch clause. Fix smallest:
// the same pinch clause in dwellPointAround's cached
// re-proof; slot search, separation and claims untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2655', num(GAME_VERSION) >= 2655,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32655-dwell-cache-pinch-reproof-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const dwellAt = agents.indexOf('private dwellPointAround(');
ok('dwellPointAround found', dwellAt > 0);
const cachedAt = agents.indexOf('const cached = agent.dwellPoints.get(key);', dwellAt);
const cachedBlock = agents.slice(cachedAt,
  agents.indexOf('let chosen: AnchorPoint = anchor;', cachedAt));
ok('cached re-proof still checks footprint + water',
  cachedBlock.includes('!this.pointInFootprintNear(cached.x, cached.z)') &&
  cachedBlock.includes('!isPointOverWater(cached.x, cached.z, this.seaCoords)'));
ok('cached re-proof evicts a corridor pinch (the fix)',
  cachedBlock.includes(
    '!(this.streetGrid && isCorridorPinchPoint(this.streetGrid, cached.x, cached.z))'));
ok('evicted claim is deleted before re-search',
  cachedBlock.includes('agent.dwellPoints.delete(key);') &&
  cachedBlock.indexOf('isCorridorPinchPoint') > 0 &&
  cachedBlock.indexOf('isCorridorPinchPoint') <
    cachedBlock.indexOf('agent.dwellPoints.delete(key);'));
ok('venue re-proof pinch clause intact (the mirrored law)',
  agents.slice(agents.indexOf('private venueDwellPoint('))
    .includes('!(this.streetGrid && isCorridorPinchPoint(this.streetGrid, cached.x, cached.z))'));
ok('fresh slot search still pinch-filters candidates',
  agents.slice(dwellAt).includes(
    'if (isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;'));
const street = readFileSync('src/world3d/streetPathing.ts', 'utf8');
ok('pinch geometry: free span under 1.05 two-abreast',
  street.includes('CITIZEN_PASSING_CENTRE_DISTANCE = 1.05') &&
  street.includes('freeSpansAt(grid, x, z).max < CITIZEN_PASSING_CENTRE_DISTANCE'));
ok('dwell claims persist on reused agents (reachability)',
  agents.includes('existing.homeSpot = home;') &&
  !agents.includes('existing.dwellPoints = new Map()'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32655: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
