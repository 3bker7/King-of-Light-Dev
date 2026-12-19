/**
 * V3.84 P0 — owner citizens must actually cross his bridge.
 * Defect: WorldEngine drew the deck and filtered its centre out of
 * seaCoords, but PeopleAgentsManager/buildStreetGrid never received
 * the bridges, so the sea cube stayed blocked in the street A* and
 * crossing was unproven. Visitor law (planCellRoute) already worked.
 * Law: deck strip walkable, sea beside/away from deck never walkable,
 * removal reroutes (detour or wait at bank), narrow wooden deck queues.
 */
import { readFileSync } from 'node:fs';
import { planCellRoute, type Bridge } from '../src/game/bridges';
import { createFreshGameState } from '../src/game/gameState';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import {
  buildStreetGrid, computeStreetPath, isCellWalkable, isPointOnBridgeDeck,
  isSegmentClear, offsetStreetWaypoints, bridgeAdmission, bridgesToRetire,
  freeSpansAt, isCorridorPinchPoint,
} from '../src/world3d/streetPathing';
import {
  createNeighbourWalkers, stepNeighbourWalkers, makeNeighbourStreetPlanner,
} from '../src/world3d/neighbourPeopleWalk';
import { cellToWorldCenter, worldToCell } from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

// Sea column c=6 all rows seals west/east; row0 detour variant below.
const fresh = createFreshGameState(7);
const mkCubes = (detour: boolean) => fresh.cubes.map((c) => {
  const sea = c.col === 6 && (!detour || c.row > 0);
  return {
    ...c, owner: 'player' as const,
    themeId: sea ? 'sea' as const : null, secondThemeId: null,
    naturalFeature: sea ? 'sea' as const : null,
  };
});
const cubes = mkCubes(false);
const seaCoords = cubes.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const wooden: Bridge[] = [{ id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' }];
const west = cellToWorldCenter(5, 3);
const east = cellToWorldCenter(5, 9);
const deck = cellToWorldCenter(5, 6);
const opts = { respectCorridors: true, respectFields: true };

// --- Owner street grid receives bridges ---
const grid = buildStreetGrid(cubes as never, seaCoords, wooden);
check('deck cell walkable in owner street grid', isCellWalkable(grid, 5, 6));
check('sea cell without deck stays blocked', !isCellWalkable(grid, 4, 6));
const path = computeStreetPath(grid, west.x, west.z, east, opts);
check('owner route reachable across sealed sea via bridge', path.reachable);
check('owner route cellPath crosses deck cell 5,6',
  path.cellPath.some((c) => c.row === 5 && c.col === 6),
  JSON.stringify(path.cellPath));
check('owner route never enters non-deck sea',
  path.cellPath.every((c) => c.col !== 6 || c.row === 5));
check('waypoints include deck centre',
  path.waypoints.some((w) => Math.hypot(w.x - deck.x, w.z - deck.z) < 0.01),
  JSON.stringify(path.waypoints));
// Every sampled point of every leg: on land or on deck strip, never sea.
let seaSamples = 0;
let prev = west;
for (const wp of path.waypoints) {
  for (let i = 0; i <= 40; i++) {
    const x = prev.x + (wp.x - prev.x) * i / 40;
    const z = prev.z + (wp.z - prev.z) * i / 40;
    const cell = worldToCell(x, z);
    if (cell && cell.col === 6 && !isPointOnBridgeDeck(grid, x, z)) seaSamples++;
  }
  prev = wp;
}
check('owner walked line never samples sea off deck', seaSamples === 0, `${seaSamples}`);
check('segment bank->deck centre clear',
  isSegmentClear(grid, cellToWorldCenter(5, 5).x, deck.z, deck.x, deck.z));
check('segment across sea beside deck refused',
  !isSegmentClear(grid, cellToWorldCenter(4, 5).x, cellToWorldCenter(4, 5).z,
    cellToWorldCenter(4, 7).x, cellToWorldCenter(4, 7).z));
check('point on deck strip lawful, beside deck in same cell is sea',
  isPointOnBridgeDeck(grid, deck.x, deck.z)
  && !isPointOnBridgeDeck(grid, deck.x, deck.z + 3.5));
// Lane offset (max 1.6) must not push a citizen off the wooden deck.
const laned = offsetStreetWaypoints(grid, path.waypoints, 1.6, west);
const deckWp = laned.find((w) => Math.abs(w.x - deck.x) < 2.5);
check('lane offset keeps deck waypoint on deck strip',
  !!deckWp && isPointOnBridgeDeck(grid, deckWp.x, deckWp.z),
  JSON.stringify(deckWp));
// Any-terrain law: a bridge standing on dry land is a real deck.
const forged = buildStreetGrid(cubes as never, seaCoords,
  [{ id: 9, kind: 'wooden', row: 5, col: 3, dir: 'E' }]);
check('bridge over dry land is a real deck (any terrain)',
  isPointOnBridgeDeck(forged, west.x, west.z));

// --- No bridge: sealed = unreachable, never sea ---
const gridNo = buildStreetGrid(cubes as never, seaCoords, []);
const pathNo = computeStreetPath(gridNo, west.x, west.z, east, opts);
check('sealed sea without bridge unreachable for owner', !pathNo.reachable);
check('no-bridge fallback never enters sea',
  pathNo.cellPath.every((c) => c.col !== 6));

// --- Removal reroutes: detour exists -> around; sealed -> wait ---
const cubesD = mkCubes(true);
const seaD = cubesD.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const withB = computeStreetPath(
  buildStreetGrid(cubesD as never, seaD, wooden), west.x, west.z, east, opts);
check('with bridge owner takes deck (short way)',
  withB.reachable && withB.cellPath.some((c) => c.row === 5 && c.col === 6));
const removed = computeStreetPath(
  buildStreetGrid(cubesD as never, seaD, []), west.x, west.z, east, opts);
check('bridge removed: owner reroutes around sea, reachable',
  removed.reachable && removed.cellPath.every((c) => c.col !== 6 || c.row === 0),
  JSON.stringify(removed.cellPath));

// --- PeopleAgentsManager itself receives bridges (the P0 wiring) ---
const mgr = new PeopleAgentsManager(null);
mgr.sync(cubes as never, 0, 60, new Set(), seaCoords,
  undefined, [], 8 * 3600, 0, null, 1, undefined, wooden);
const mgrGrid = (mgr as unknown as { streetGrid: typeof grid }).streetGrid;
const mgrPath = computeStreetPath(mgrGrid, west.x, west.z, east, opts);
check('PeopleAgentsManager grid crosses owner bridge',
  mgrPath.reachable && mgrPath.cellPath.some((c) => c.row === 5 && c.col === 6));
// Removal through the manager: same sync without bridges reroutes/waits.
mgr.sync(cubes as never, 0, 60, new Set(), seaCoords,
  undefined, [], 8 * 3600, 0, null, 1, undefined, []);
const mgrGrid2 = (mgr as unknown as { streetGrid: typeof grid }).streetGrid;
check('manager rebuilds grid on bridge removal (deck blocked again)',
  !isCellWalkable(mgrGrid2, 5, 6)
  && !computeStreetPath(mgrGrid2, west.x, west.z, east, opts).reachable);

// --- Narrow-deck queue admission (pure law) ---
check('wooden deck admits up to capacity 2',
  bridgeAdmission('wooden', 0, 0) && bridgeAdmission('wooden', 1, 0)
  && !bridgeAdmission('wooden', 2, 0));
check('queue rank: nearest waiter admitted first when a slot frees',
  bridgeAdmission('wooden', 1, 0) && !bridgeAdmission('wooden', 1, 1));
check('stone deck wider: capacity 4',
  bridgeAdmission('stone', 3, 0) && !bridgeAdmission('stone', 4, 0));

// --- Visitor: crosses on deck, never sea; removal reroutes walker ---
const seaFull = new Set(Array.from({ length: 12 }, (_, r) => `${r},6`));
const plannerWith = (from: { x: number; z: number }, to: { x: number; z: number }) => {
  const route = planCellRoute(seaFull, wooden,
    { r: Math.round(from.z / 10 + 5.5), c: Math.round(from.x / 10 + 5.5) },
    { r: Math.round(to.z / 10 + 5.5), c: Math.round(to.x / 10 + 5.5) });
  return route ? route.map((p) => cellToWorldCenter(p.r, p.c)) : null;
};
const plannerNo = (from: { x: number; z: number }, to: { x: number; z: number }) => {
  const route = planCellRoute(seaFull, [],
    { r: Math.round(from.z / 10 + 5.5), c: Math.round(from.x / 10 + 5.5) },
    { r: Math.round(to.z / 10 + 5.5), c: Math.round(to.x / 10 + 5.5) });
  return route ? route.map((p) => cellToWorldCenter(p.r, p.c)) : null;
};
const doorsteps = [west, east];
let crossedDeck = false, visitorSea = false, reachedEast = false;
for (let seed = 1; seed <= 6 && !reachedEast; seed++) {
  const walkers = createNeighbourWalkers('u1', seed, 4, doorsteps, undefined, plannerWith);
  for (let t = 0; t < 400; t++) {
    stepNeighbourWalkers(walkers, 0.25, doorsteps, plannerWith);
    for (const w of walkers) {
      const cell = worldToCell(w.x, w.z);
      if (cell && cell.col === 6) {
        if (cell.row === 5) crossedDeck = true; else visitorSea = true;
      }
      if (Math.hypot(w.x - east.x, w.z - east.z) < 6) reachedEast = true;
    }
  }
}
check('visitor people cross on the deck cell', crossedDeck);
check('visitor people never on non-deck sea', !visitorSea);
// Removal mid-visit: resumed walker with a deck route must replan.
const w0 = createNeighbourWalkers('u2', 3, 1, doorsteps, undefined, plannerWith)[0];
w0.x = west.x; w0.z = west.z; w0.pause = 0;
w0.route = [deck, east]; w0.toX = deck.x; w0.toZ = deck.z;
const resumed = createNeighbourWalkers('u2', 3, 1, doorsteps, [w0], plannerNo);
let removalSea = false;
for (let t = 0; t < 200; t++) {
  stepNeighbourWalkers(resumed, 0.25, doorsteps, plannerNo);
  const cell = worldToCell(resumed[0].x, resumed[0].z);
  if (cell && cell.col === 6) removalSea = true;
}
check('bridge removed: visitor walker never enters sea (waits/reroutes)',
  !removalSea, JSON.stringify({ x: resumed[0].x, z: resumed[0].z }));


// --- Stone bridge, south span, wider deck ---
const cubesS = fresh.cubes.map((c) => {
  const sea = c.row === 5 || c.row === 6;
  return { ...c, owner: 'player' as const,
    themeId: sea ? 'sea' as const : null, secondThemeId: null,
    naturalFeature: sea ? 'sea' as const : null };
});
const seaS = cubesS.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const stoneS: Bridge[] = [{ id: 2, kind: 'stone', row: 5, col: 6, dir: 'S' }];
const gridS = buildStreetGrid(cubesS as never, seaS, stoneS);
const north = cellToWorldCenter(3, 6), south = cellToWorldCenter(8, 6);
const pathS = computeStreetPath(gridS, north.x, north.z, south, opts);
check('stone south bridge: owner crosses both deck cells',
  pathS.reachable
  && pathS.cellPath.some((c) => c.row === 5 && c.col === 6)
  && pathS.cellPath.some((c) => c.row === 6 && c.col === 6)
  && pathS.cellPath.every((c) => (c.row !== 5 && c.row !== 6) || c.col === 6));

// --- Queue hold inside the manager (integration) ---
mgr.sync(cubes as never, 0, 60, new Set(), seaCoords,
  undefined, [], 8 * 3600, 0, null, 1, undefined, wooden);
const priv = mgr as unknown as {
  agents: Array<Record<string, unknown>>;
  bridgeQueueHold: (a: Record<string, unknown>) => boolean;
};
const fakeAgent = (id: number, x: number, z: number, wps: Array<{x:number;z:number}>) => ({
  id, x, z, waypoints: wps, waypointIdx: 0,
  group: { visible: true }, insideBuilding: false,
});
const bank = cellToWorldCenter(5, 5);
const waiter = fakeAgent(30, bank.x, bank.z, [deck, east]);
priv.agents = [
  fakeAgent(31, deck.x, deck.z - 0.5, [east]),
  fakeAgent(32, deck.x, deck.z + 0.5, [east]),
  waiter,
];
check('manager holds waiter at bank when wooden deck full (2)',
  priv.bridgeQueueHold(waiter) === true);
priv.agents = [fakeAgent(31, deck.x, deck.z, [east]), waiter];
check('manager admits waiter when a deck slot is free',
  priv.bridgeQueueHold(waiter) === false);
priv.agents = [];


// --- Unified movement law parity: owner / visitor / transport ---
// Same layout, same street grid law: deck crossed, sea/field never.
const cubesF = cubes.map((c) => c.row === 5 && c.col === 8
  ? { ...c, themeId: 'wheat_farm' as const } : c);
const gridF = buildStreetGrid(cubesF as never, seaCoords, wooden);
const ownerF = computeStreetPath(gridF, west.x, west.z, east, opts);
check('parity owner: crosses deck, never farm/sea transit',
  ownerF.reachable
  && ownerF.cellPath.some((c) => c.row === 5 && c.col === 6)
  && ownerF.cellPath.every((c) => !(c.row === 5 && c.col === 8))
  && ownerF.cellPath.every((c) => c.col !== 6 || c.row === 5),
  JSON.stringify(ownerF.cellPath));
const visitorPlanner = makeNeighbourStreetPlanner(cubesF as never, seaCoords, wooden);
const visitorRoute = visitorPlanner(west, east);
const visitorCells = (visitorRoute ?? []).map((w) => worldToCell(w.x, w.z));
check('parity visitor: same grid law crosses deck, never farm/sea',
  !!visitorRoute
  && visitorCells.some((c) => c && c.row === 5 && c.col === 6)
  && visitorCells.every((c) => c && !(c.row === 5 && c.col === 8)
    && (c.col !== 6 || c.row === 5)),
  JSON.stringify(visitorCells));
// Transport carrier uses this same grid+path (transportVisuals);
// its route on the identical layout must agree on the deck cell.
const transportGrid = buildStreetGrid(cubesF as never, seaCoords, wooden);
const transportPath = computeStreetPath(transportGrid, west.x, west.z, east, opts);
check('parity transport: carrier route crosses same deck cell',
  transportPath.reachable
  && transportPath.cellPath.some((c) => c.row === 5 && c.col === 6));
check('transport visuals build grid with bridges (source)',
  /buildStreetGrid\(cubes, seaCoords, bridges\)/.test(
    readFileSync(new URL('../src/world3d/transportVisuals.ts', import.meta.url), 'utf8')));
// Corridor law on the deck: centre span fits two abreast
// (wooden deck 3.2 wide), deck centre is not a pinch cell, and
// the strip beside the deck is not a lawful corridor.
check('corridor: wooden deck centre span >= two-abreast, not pinch',
  freeSpansAt(grid, deck.x, deck.z).z >= 1.05
  && !isCorridorPinchPoint(grid, deck.x, deck.z)
  && grid.pinchCells[5 * 12 + 6] === 0,
  JSON.stringify(freeSpansAt(grid, deck.x, deck.z)));

// --- Safe deferred bridge removal ---
const retire = bridgesToRetire(wooden, [], grid, [deck]);
check('deferred removal: bridge with occupant on deck is kept retiring',
  retire.length === 1 && retire[0].id === 1);
check('deferred removal: empty deck bridge drops immediately',
  bridgesToRetire(wooden, [], grid, [west]).length === 0);
check('deferred removal: bridge still present is not retiring',
  bridgesToRetire(wooden, wooden, grid, [deck]).length === 0);
// Manager: retiring deck admits no new entrants (queue at bank),
// occupants finish; once empty the next sync drops it.
mgr.sync(cubes as never, 0, 60, new Set(), seaCoords,
  undefined, [], 8 * 3600, 0, null, 1, undefined, wooden);
const priv2 = mgr as unknown as {
  agents: Array<Record<string, unknown>>;
  retiringBridgeIds: Set<number>;
  bridgeQueueHold: (a: Record<string, unknown>) => boolean;
};
priv2.retiringBridgeIds = new Set([1]);
priv2.agents = [waiter];
check('retiring bridge: new entrant held at bank even when deck empty',
  priv2.bridgeQueueHold(waiter) === true);
priv2.retiringBridgeIds = new Set();
priv2.agents = [];
check('manager wires deferred removal into sync (source)',
  /bridgesToRetire/.test(
    readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8')));
// Visitor on deck when bridge removed: exits to a bank, never
// stranded on sea, never enters another sea cell.
const plannerGone = makeNeighbourStreetPlanner(cubes as never, seaCoords, []);
const wDeck = createNeighbourWalkers('u3', 5, 1, doorsteps, undefined, plannerWith)[0];
wDeck.x = deck.x; wDeck.z = deck.z; wDeck.pause = 0;
wDeck.route = [east]; wDeck.toX = east.x; wDeck.toZ = east.z;
const exiting = createNeighbourWalkers('u3', 5, 1, doorsteps, [wDeck], plannerGone);
let exitSea = false;
for (let t = 0; t < 120; t++) {
  stepNeighbourWalkers(exiting, 0.25, doorsteps, plannerGone);
  const cell = worldToCell(exiting[0].x, exiting[0].z);
  if (cell && cell.col === 6 && cell.row !== 5) exitSea = true;
}
const endCell = worldToCell(exiting[0].x, exiting[0].z);
check('visitor deferred removal: exits deck to land, no other sea',
  !exitSea && !!endCell && endCell.col !== 6,
  JSON.stringify({ x: exiting[0].x, z: exiting[0].z }));

// --- Wiring + version ---
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const people = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
check('engine passes kingdom bridges to peopleAgents.sync',
  /peopleAgents\.sync\([\s\S]{0,600}payload\.bridges/.test(engine));
check('peopleAgents builds street grid with bridges',
  /buildStreetGrid\(cubes, seaCoords, bridges\)/.test(people));
check('version stamped checkpoint V3.94+',
  /V3\.(9[4-9]|\d{3,})/.test(readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8')));

console.log(`v384 bridge owner crossing: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
