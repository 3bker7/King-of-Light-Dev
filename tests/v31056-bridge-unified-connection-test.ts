// V3.1056 — one bridge-connection definition matching deck geometry.
// Side-by-side touch alone is NOT a connection (decks have a real
// gap); collinear end-to-end and perpendicular end-to-side (with a
// junction apron + rail gap) are. Wood/stone collinear joints widen
// gradually (transition flare). Route law (cell route + street A*)
// never steps side-to-side between decks or into a sea deck's side;
// sampled route points are on land or on a real deck surface.
import { readFileSync } from 'node:fs';
import {
  BRIDGE_DEFS, BRIDGE_DECK_WIDTH, bridgeConnection, bridgesConnected,
  bridgeNeighbours, bridgeStructures, bridgeJoins, bridgeDeckPlan,
  bridgeDeckWidthAt, isPointOnBridgeDeckGeometry, validateBridge,
  planCellRoute, type Bridge,
} from '../src/game/bridges';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  buildStreetGrid, computeStreetPath, isPointOnBridgeDeck,
} from '../src/world3d/streetPathing';
import { cellToWorldCenter, worldToCell } from '../src/world3d/worldMath';
import { findChainPathCellList } from '../src/game/chains';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

check('version at least V3.1056', Number(GAME_VERSION.match(/^V3\.(\d+)$/)?.[1]) >= 1056, GAME_VERSION);
check('costs unchanged', BRIDGE_DEFS.wooden.cost === 50
  && BRIDGE_DEFS.stone.cost === 120);
check('deck widths single source', BRIDGE_DECK_WIDTH.wooden === 3.2
  && BRIDGE_DECK_WIDTH.stone === 4.6);
check('bridge descriptions under 12 words',
  words(BRIDGE_DEFS.wooden.descAr) < 12
  && words(BRIDGE_DEFS.stone.descAr) < 12,
  `${BRIDGE_DEFS.wooden.descAr} / ${BRIDGE_DEFS.stone.descAr}`);

const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, isVillage: false,
    privateOwnerId: null,
  });
}
const W = (id: number, row: number, col: number, dir: 'E' | 'S' = 'E'): Bridge =>
  ({ id, kind: 'wooden', row, col, dir });
const S = (id: number, row: number, col: number, dir: 'E' | 'S' = 'E'): Bridge =>
  ({ id, kind: 'stone', row, col, dir });

// --- Side-by-side parallel: touch alone is not a connection ---
const parallel = [W(1, 5, 3), W(2, 6, 3)];
check('side-by-side not connected',
  !bridgesConnected(parallel[0], parallel[1])
  && bridgeConnection(parallel[0], parallel[1]) === null);
check('side-by-side two structures, no joins',
  bridgeStructures(parallel).length === 2
  && bridgeJoins(parallel).length === 0
  && bridgeNeighbours(parallel, parallel[0]).length === 0);
const sideVerdict = validateBridge(cubes, [W(1, 5, 3)], 'wooden', 6, 3, 'E');
check('side-touch build preview claims no join',
  sideVerdict.ok && (sideVerdict.joinsBridgeIds ?? []).length === 0
  && !sideVerdict.messageAr.includes('هيكل واحد'), sideVerdict.messageAr);
check('parallel decks keep free abutments (no phantom join)',
  bridgeDeckPlan(parallel[0], parallel).length === 15
  && !bridgeDeckPlan(parallel[0], parallel).joinedStart
  && !bridgeDeckPlan(parallel[0], parallel).joinedEnd);

// --- Collinear end-to-end: one structure, decks meet exactly ---
const row = [W(1, 5, 3), W(2, 5, 4), W(3, 5, 5)];
check('end-to-end connected, one structure',
  bridgeConnection(row[0], row[1])?.kind === 'end-to-end'
  && bridgeStructures(row).length === 1
  && bridgeJoins(row).length === 2);
const planL = bridgeDeckPlan(row[0], row);
const planM = bridgeDeckPlan(row[1], row);
check('collinear decks meet at boundary, no gap/overlap',
  planL.centerOffset + planL.length / 2
    === 10 + planM.centerOffset - planM.length / 2);
const joinVerdict = validateBridge(cubes, [W(1, 5, 3)], 'wooden', 5, 4, 'E');
check('preview names one structure, under 12 words',
  joinVerdict.ok && joinVerdict.messageAr.includes('هيكل واحد')
  && words(joinVerdict.messageAr) < 12, joinVerdict.messageAr);

// --- Perpendicular end-to-side T: apron to side deck edge + rail gap ---
const tee = [S(1, 5, 3), W(2, 4, 4, 'S')]; // stone cells (5,3)(5,4)
const teeConn = bridgeConnection(tee[0], tee[1]);
check('T junction connected end-to-side, one structure',
  teeConn?.kind === 'end-to-side' && teeConn.endBridgeId === 2
  && teeConn.sideBridgeId === 1 && bridgeStructures(tee).length === 1);
const teeEnd = bridgeDeckPlan(tee[1], tee);
check('T apron extends exactly to stone deck edge',
  teeEnd.joinedEnd && Math.abs(teeEnd.endExtension - (5 - 4.6 / 2)) < 1e-9,
  JSON.stringify(teeEnd));
const teeSide = bridgeDeckPlan(tee[0], tee);
check('T side rail has one gap at junction, apron width',
  teeSide.railGaps.length === 1 && teeSide.railGaps[0].side === -1
  && Math.abs(teeSide.railGaps[0].centerOffset - 5) < 1e-9
  && Math.abs(teeSide.railGaps[0].width - 3.2) < 1e-9,
  JSON.stringify(teeSide.railGaps));

// --- Perpendicular L corner ---
const ell = [W(1, 5, 3), W(2, 5, 4, 'S')];
check('L corner connected end-to-side',
  bridgeConnection(ell[0], ell[1])?.kind === 'end-to-side'
  && bridgeStructures(ell).length === 1);
check('L apron reaches side deck edge, rail gap on west side',
  Math.abs(bridgeDeckPlan(ell[0], ell).endExtension - (5 - 3.2 / 2)) < 1e-9
  && bridgeDeckPlan(ell[1], ell).railGaps[0]?.side === -1);

// --- Wood/stone collinear: visible gradual transition ---
const mixed = [W(1, 5, 3), S(2, 5, 4)];
check('wood-stone end-to-end connected',
  bridgesConnected(mixed[0], mixed[1])
  && bridgeStructures(mixed).length === 1);
const woodPlan = bridgeDeckPlan(mixed[0], mixed);
check('narrow deck flares to stone width at joint',
  woodPlan.transitions.length === 1
  && woodPlan.transitions[0].end === 'end'
  && woodPlan.transitions[0].fromWidth === 3.2
  && woodPlan.transitions[0].toWidth === 4.6
  && Math.abs(bridgeDeckWidthAt(woodPlan, 5) - 4.6) < 1e-9
  && Math.abs(bridgeDeckWidthAt(woodPlan, 0) - 3.2) < 1e-9,
  JSON.stringify(woodPlan.transitions));
check('wide deck needs no flare',
  bridgeDeckPlan(mixed[1], mixed).transitions.length === 0);

// --- Demolition: middle split, junction cleanup ---
const afterMiddle = [row[0], row[2]];
check('demolishing middle splits into two structures',
  bridgeStructures(afterMiddle).length === 2
  && bridgeDeckPlan(afterMiddle[0], afterMiddle).length === 15);
check('demolishing junction end closes side rail gap',
  bridgeDeckPlan(tee[0], [tee[0]]).railGaps.length === 0);
check('demolishing side bridge restores free abutment',
  bridgeDeckPlan(tee[1], [tee[1]]).length === 15
  && !bridgeDeckPlan(tee[1], [tee[1]]).joinedEnd);

// --- Honest hint, any terrain ---
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
check('no sea-only hint; honest hint under 12 words',
  !dock.includes('البحر المضيء')
  && dock.includes('اختار أي مكان مضيء للكوبري')
  && words('اختار أي مكان مضيء للكوبري') < 12);
check('bridge builds on dry land and sea alike',
  validateBridge(cubes, [], 'wooden', 5, 3, 'E').ok
  && validateBridge(cubes, [], 'stone', 5, 3, 'S').ok);

// --- Cell route law: land-to-land over decks, samples on deck/land ---
const sampleRoute = (
  route: Array<{ r: number; c: number }> | null,
  sea: ReadonlySet<string>, bridges: Bridge[],
) => {
  if (!route) return false;
  for (let i = 0; i + 1 < route.length; i++) {
    for (let k = 0; k <= 40; k++) {
      const r = route[i].r + (route[i + 1].r - route[i].r) * k / 40;
      const c = route[i].c + (route[i + 1].c - route[i].c) * k / 40;
      const cell = `${Math.round(r)},${Math.round(c)}`;
      // Abstract coords: cell centre = (col*10, row*10).
      if (sea.has(cell)
        && !isPointOnBridgeDeckGeometry(bridges, c * 10, r * 10)) return false;
    }
  }
  return true;
};
// Offset halves over a 2-wide sea: no lawful crossing (gap is water).
const sea2 = new Set<string>();
for (let r = 0; r < 12; r++) { sea2.add(`${r},6`); sea2.add(`${r},7`); }
check('offset parallel halves give no crossing',
  planCellRoute(sea2, [W(1, 5, 6), W(2, 6, 7)], { r: 5, c: 3 }, { r: 5, c: 9 }) === null);
const straight = [W(1, 5, 6), W(2, 5, 7)];
const routeStraight = planCellRoute(sea2, straight, { r: 5, c: 3 }, { r: 5, c: 9 });
check('collinear halves cross land-to-land, samples on deck',
  !!routeStraight && sampleRoute(routeStraight, sea2, straight));
// T junction crossing: stone over sea cols 6-7 row5, wooden north (4,7).
const seaT = new Set<string>([...sea2].filter((k) => k.endsWith(',6')));
seaT.add('5,7'); seaT.add('4,7');
const teeSea = [S(1, 5, 6), W(2, 4, 7, 'S')];
const routeT = planCellRoute(seaT, teeSea, { r: 5, c: 3 }, { r: 3, c: 7 });
check('T junction route transfers at junction, samples on deck',
  !!routeT && routeT.some((p, i) => i > 0
    && routeT[i - 1].r === 5 && routeT[i - 1].c === 7
    && p.r === 4 && p.c === 7)
  && sampleRoute(routeT, seaT, teeSea),
  JSON.stringify(routeT));
// Side entry into a sea deck refused: single sea cell with deck,
// land north/south; route must go around or via an end, never side.
const sea1 = new Set(['5,6']);
const routeSide = planCellRoute(sea1, [W(1, 5, 6)], { r: 4, c: 6 }, { r: 6, c: 6 });
check('no side entry/exit through sea deck',
  !!routeSide && !routeSide.some((p, i) => i > 0
    && ((routeSide[i - 1].r === 4 && p.r === 5 && p.c === 6)
      || (routeSide[i - 1].r === 5 && routeSide[i - 1].c === 6 && p.r === 6)))
  && sampleRoute(routeSide, sea1, [W(1, 5, 6)]),
  JSON.stringify(routeSide));

// --- Street A*: same law, sampled waypoints never on water ---
const fresh = createFreshGameState(7);
const mkSeaCubes = (sea: ReadonlySet<string>) => fresh.cubes.map((c) => {
  const isSea = sea.has(`${c.row},${c.col}`);
  return {
    ...c, owner: 'player' as const,
    themeId: isSea ? 'sea' as const : null, secondThemeId: null,
    naturalFeature: isSea ? 'sea' as const : null,
  };
});
const seaCoordsOf = (sea: ReadonlySet<string>) =>
  [...sea].map((k) => {
    const [r, c] = k.split(',').map(Number);
    return cellToWorldCenter(r, c);
  });
const opts = { respectCorridors: true, respectFields: true };
const west = cellToWorldCenter(5, 3);
const east = cellToWorldCenter(5, 9);
const gridOffset = buildStreetGrid(
  mkSeaCubes(sea2) as never, seaCoordsOf(sea2), [W(1, 5, 6), W(2, 6, 7)]);
// Carrier route (chains BFS) obeys the same deck law.
{
  const seaCubes = mkSeaCubes(sea2) as never[];
  const at = (r: number, c: number) => seaCubes[r * 12 + c] as never;
  check('carrier route: offset halves give no crossing',
    findChainPathCellList(seaCubes as never, at(5, 3), at(5, 9),
      [W(1, 5, 6), W(2, 6, 7)]) === null);
  check('carrier route: collinear halves cross',
    !!findChainPathCellList(seaCubes as never, at(5, 3), at(5, 9), straight));
}
check('street A*: offset halves unreachable across sea',
  !computeStreetPath(gridOffset, west.x, west.z, east, opts).reachable);
const gridStraight = buildStreetGrid(
  mkSeaCubes(sea2) as never, seaCoordsOf(sea2), straight);
const pathStraight = computeStreetPath(gridStraight, west.x, west.z, east, opts);
let seaSamples = 0;
{
  let prev = west;
  for (const wp of pathStraight.waypoints) {
    for (let i = 0; i <= 40; i++) {
      const x = prev.x + (wp.x - prev.x) * i / 40;
      const z = prev.z + (wp.z - prev.z) * i / 40;
      const cell = worldToCell(x, z);
      if (cell && sea2.has(`${cell.row},${cell.col}`)
        && !isPointOnBridgeDeck(gridStraight, x, z)) seaSamples++;
    }
    prev = wp;
  }
}
check('street A*: collinear crossing reachable, samples on deck',
  pathStraight.reachable && seaSamples === 0, `seaSamples=${seaSamples}`);
const gridT = buildStreetGrid(mkSeaCubes(seaT) as never, seaCoordsOf(seaT), teeSea);
const north = cellToWorldCenter(3, 7);
const pathT = computeStreetPath(gridT, west.x, west.z, north, opts);
let seaSamplesT = 0;
{
  let prev = west;
  for (const wp of pathT.waypoints) {
    for (let i = 0; i <= 40; i++) {
      const x = prev.x + (wp.x - prev.x) * i / 40;
      const z = prev.z + (wp.z - prev.z) * i / 40;
      const cell = worldToCell(x, z);
      if (cell && seaT.has(`${cell.row},${cell.col}`)
        && !isPointOnBridgeDeck(gridT, x, z)) seaSamplesT++;
    }
    prev = wp;
  }
}
check('street A*: T junction reachable, samples on deck not water',
  pathT.reachable && seaSamplesT === 0,
  `reachable=${pathT.reachable} seaSamples=${seaSamplesT} ${JSON.stringify(pathT.cellPath)}`);

// --- Reducer wording: joined = هيكل واحد, side touch = not joined ---
const T = Date.UTC(2026, 11, 19, 12);
const fresh2: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const emptyAt = (r: number, c: number) => fresh2.cubes.find((x: any) =>
  x.row === r && x.col === c && !x.themeId && !x.secondThemeId
  && !x.isVillage && typeof x.privateOwnerId !== 'number');
let trio: any[] = [];
for (let r = 0; r < 11 && trio.length < 3; r++) {
  for (let c = 0; c < 10; c++) {
    const cand = [emptyAt(r, c), emptyAt(r, c + 1), emptyAt(r, c + 2),
      emptyAt(r + 1, c)];
    if (cand.every(Boolean)) { trio = cand; break; }
  }
}
check('found empty plots for reducer cases', trio.length === 4);
let st: any = { ...fresh2, bridges: [], toasts: [], gold: 10000 };
st = act(st, { type: 'BUILD_BRIDGE', cubeId: trio[0].id, kind: 'wooden' });
const side = act(st, { type: 'BUILD_BRIDGE', cubeId: trio[3].id, kind: 'wooden' });
// Building on the side cell auto-orients into a true end-to-side
// junction (bridgeAtCell prefers a real connection over a mere
// side touch), so «هيكل واحد» is honest here — one structure.
check('side-cell build auto-joins truly, toast honest',
  side.bridges.length === 2 && bridgeStructures(side.bridges).length === 1
  && side.toasts.some((t: any) => t.message.includes('هيكل واحد')
    && words(t.message) < 12),
  JSON.stringify(side.toasts.map((t: any) => t.message)));
let st2: any = { ...fresh2, bridges: [], toasts: [], gold: 10000 };
st2 = act(st2, { type: 'BUILD_BRIDGE', cubeId: trio[0].id, kind: 'wooden' });
st2 = act(st2, { type: 'BUILD_BRIDGE', cubeId: trio[1].id, kind: 'wooden' });
const joinedToast = st2.toasts.find((t: any) =>
  t.message.includes('هيكل واحد'));
check('end-to-end build toast: هيكل واحد, under 12 words',
  st2.bridges.length === 2 && bridgeStructures(st2.bridges).length === 1
  && !!joinedToast && words(joinedToast.message) < 12,
  JSON.stringify(st2.toasts.map((t: any) => t.message)));
st2 = act(st2, { type: 'BUILD_BRIDGE', cubeId: trio[2].id, kind: 'wooden' });
const goldBefore = st2.gold;
st2 = act(st2, { type: 'DEMOLISH_THEME', cubeId: trio[1].id, slot: 0 });
check('demolishing middle splits, charges nothing',
  st2.bridges.length === 2 && bridgeStructures(st2.bridges).length === 2
  && st2.gold === goldBefore
  && st2.toasts.some((t: any) => t.message.includes('انفصل لجزئين')),
  JSON.stringify(st2.toasts.map((t: any) => t.message)));

// One-minute simulation clean with a junction standing.
let sim: any = { ...fresh2, bridges: tee, toasts: [] };
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\nv31056 bridge unified connection: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
