/**
 * V3.53 — owner screenshot: people walk ON the sea, no bridge built.
 * Bridge build option: two kinds (wooden 1 cell / stone 2 cells);
 * V3.394/V3.1056: builds on ANY terrain, connected segments are
 * one structure; people cross on the bridge,
 * never on water without one; published in the kingdom shape so a
 * visitor sees it live and his people use it.
 */
import { readFileSync } from 'node:fs';
import {
  BRIDGE_DEFS, validateBridge, bridgeCells, planCellRoute,
  type Bridge,
} from '../src/game/bridges';
import { buildKingdomShape, sanitizeKingdomShape, kingdomShapeWire } from '../src/game/kingdomShape';
import { createNeighbourWalkers, stepNeighbourWalkers } from '../src/world3d/neighbourPeopleWalk';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

// 12x12 cubes: sea column c=6 rows 0..11 splits land west/east,
// except row 0 land bridge of nature (detour exists).
const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  const sea = c === 6 && r > 0;
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: sea ? 'sea' : null, secondThemeId: null,
    naturalFeature: sea ? 'sea' : null, pastureAnimal: null,
  });
}
const seaSet = new Set(cubes.filter((c) => c.themeId === 'sea').map((c) => `${c.row},${c.col}`));

// Two kinds, different span/cost.
check('two bridge kinds', !!BRIDGE_DEFS.wooden && !!BRIDGE_DEFS.stone);
check('wooden spans 1 cell, stone spans 2',
  BRIDGE_DEFS.wooden.span === 1 && BRIDGE_DEFS.stone.span === 2);
check('stone costs more than wooden', BRIDGE_DEFS.stone.cost > BRIDGE_DEFS.wooden.cost);

// Any terrain (owner law): dry land builds too.
const onLand = validateBridge(cubes, [], 'wooden', 5, 3, 'E');
check('bridge on dry land ok (any terrain)', onLand.ok);
// Over sea between banks -> ok.
const wooden = validateBridge(cubes, [], 'wooden', 5, 6, 'E');
check('wooden bridge over 1 sea cell between banks ok', wooden.ok);
// Stone across sea+land builds (any terrain).
check('stone across sea+land ok (any terrain)',
  validateBridge(cubes, [], 'stone', 5, 6, 'E').ok);
// Wider sea for stone.
const cubes2 = cubes.map((c) => c.col === 7 && c.row > 0
  ? { ...c, themeId: 'sea', naturalFeature: 'sea' } : c);
check('stone bridge over 2 sea cells ok',
  validateBridge(cubes2, [], 'stone', 5, 6, 'E').ok);
// Overlap refused.
const built: Bridge[] = [{ id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' }];
check('overlap with existing bridge refused',
  !validateBridge(cubes, built, 'wooden', 5, 6, 'E').ok);
check('bridgeCells wooden = its sea cell',
  JSON.stringify(bridgeCells(built[0])) === JSON.stringify([{ r: 5, c: 6 }]));

// Route: no bridge -> detour around sea (row 0), never a sea cell.
const routeNo = planCellRoute(seaSet, [], { r: 5, c: 3 }, { r: 5, c: 9 });
check('route exists around sea without bridge', !!routeNo);
check('route without bridge never enters sea',
  !!routeNo && routeNo.every((p) => !seaSet.has(`${p.r},${p.c}`)));
// Fully sealed sea -> no route (stand at bank, never swim).
const seaFull = new Set(Array.from({ length: 12 }, (_, r) => `${r},6`));
check('sealed sea without bridge = no route',
  planCellRoute(seaFull, [], { r: 5, c: 3 }, { r: 5, c: 9 }) === null);
// With bridge -> crosses on the bridge cell.
const routeYes = planCellRoute(seaFull, built, { r: 5, c: 3 }, { r: 5, c: 9 });
check('route with bridge crosses on bridge cell',
  !!routeYes && routeYes.some((p) => p.r === 5 && p.c === 6)
  && routeYes.every((p) => !seaFull.has(`${p.r},${p.c}`) || (p.r === 5 && p.c === 6)));

// Neighbour walkers: with a route planner they never stand on sea.
const cellXY = (r: number, c: number) => ({ x: c * 10, z: r * 10 });
const planner = (from: { x: number; z: number }, to: { x: number; z: number }) => {
  const route = planCellRoute(seaFull, [],
    { r: Math.round(from.z / 10), c: Math.round(from.x / 10) },
    { r: Math.round(to.z / 10), c: Math.round(to.x / 10) });
  return route ? route.map((p) => cellXY(p.r, p.c)) : null;
};
const doorsteps = [cellXY(5, 3), cellXY(5, 9), cellXY(2, 2), cellXY(8, 10)];
const walkers = createNeighbourWalkers('u1', 7, 6, doorsteps, undefined, planner);
let onSea = false;
for (let t = 0; t < 120; t++) {
  stepNeighbourWalkers(walkers, 0.5, doorsteps, planner);
  for (const w of walkers) {
    // sea column x in [55,65] (cell c=6 centre 60, half 5)
    if (w.x > 55 && w.x < 65) onSea = true;
  }
}
check('neighbour people never walk on sea without bridge', !onSea && walkers.length === 6);

// Shape publish/sanitize round-trip (visit sees the bridge live).
const shape = buildKingdomShape(cubes, 123, { population: 5, bridges: built } as any);
const wire = kingdomShapeWire(shape);
check('wire stays rules-safe keys',
  JSON.stringify(Object.keys(wire).sort()) === JSON.stringify(['cells', 'counts', 'updatedAt']));
const back = sanitizeKingdomShape(JSON.parse(JSON.stringify(wire)));
check('bridge survives publish/sanitize',
  JSON.stringify((back as any).bridges) === JSON.stringify(built));

// Wiring: build UI offers both kinds, reducer builds, engine draws.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const state = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
check('build dock offers both bridge kinds',
  /wooden/.test(dock) && /stone/.test(dock) && /كوبري/.test(dock));
check('app dispatches BUILD_BRIDGE', /BUILD_BRIDGE/.test(app));
check('reducer handles BUILD_BRIDGE with validation',
  /BUILD_BRIDGE/.test(state) && /validateBridge/.test(state));
check('engine draws bridges (own + neighbour)',
  /makeBridgeMesh|bridgeMesh/.test(engine));
check('version stamped V3.x',
  /V3\.\d+/.test(readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8')));

console.log(`v353 bridge: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
