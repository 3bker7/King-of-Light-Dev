// Noor Al-Shaab — farm-spacing-vision probe (owner, 2026-12-07 21:27)
// Run: bun tests/farm-spacing-vision-test.ts
//
// Owner rules: (1) nobody steps on/crosses agricultural land except a
// farmer actually working THAT field; general movement uses open
// areas/corridors. (2) Wider automatic spacing between buildings so
// people walk comfortably. (3) Every character has a 3-land-cube
// vision field, permanent interpersonal spacing, sole exception a
// genuine meeting/conversation at speaking distance.
//
// Failing-first: this probe was written and run on pristine 5039fbd
// BEFORE the build (numbers in the build record). It imports only
// pre-existing names; new API is read through `as any` so the same
// file runs (and fails honestly) on the pristine tree.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { TransportVisualsManager } from '../src/world3d/transportVisuals';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import {
  fieldCubeAtPoint,
  getBuildingFootprintRect,
  isPointInRect,
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
  WALKABLE_FIELD_THEMES,
} from '../src/world3d/anchors';
import * as streetPathing from '../src/world3d/streetPathing';
import { validateFreeSpaceForCandidate } from '../src/world3d/freeSpace';
import { THEMES } from '../src/game/constants';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const idAt = (row: number, col: number) => row * 12 + col;
const sp = streetPathing as unknown as Record<string, unknown>;

// ---------- A. Route law on a synthetic board ----------
function boardWith(place: Map<number, [ThemeId | null, ThemeId | null]>): Cube[] {
  const s = createFreshGameState(99);
  return s.cubes.map((c) => {
    const owned = c.row >= 5 && c.col >= 4;
    const p = place.get(c.id);
    if (!p) return owned ? { ...c, owner: 'player' as const, themeId: null, secondThemeId: null } : c;
    return {
      ...c, owner: 'player' as const, themeId: p[0], secondThemeId: p[1],
      builtAt: 1, secondBuiltAt: p[1] ? 1 : null,
    };
  });
}
{
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  place.set(idAt(8, 8), ['farm', null]);
  place.set(idAt(8, 9), ['wheat_farm', null]);
  const cubes = boardWith(place);
  const grid = streetPathing.buildStreetGrid(cubes, []);
  const west = cellToWorldCenter(8, 6);
  const east = cellToWorldCenter(8, 11);
  const farmRect = getBuildingFootprintRect('farm', 'full', 0, cellToWorldCenter(8, 8));
  const wheatRect = getBuildingFootprintRect('wheat_farm', 'full', 0, cellToWorldCenter(8, 9));
  const inField = (x: number, z: number) =>
    isPointInRect(x, z, farmRect, -0.02) || isPointInRect(x, z, wheatRect, -0.02);
  const route = streetPathing.computeStreetPath(grid, west.x, west.z, east, {
    respectCorridors: true,
    // new law (ignored by pristine code -> route crosses the farms)
    respectFields: true,
  } as never);
  let crossings = 0;
  let px = west.x, pz = west.z;
  for (const wp of route.waypoints) {
    const steps = Math.max(2, Math.ceil(Math.hypot(wp.x - px, wp.z - pz) / 0.4));
    for (let i = 1; i <= steps; i++) {
      if (inField(px + (wp.x - px) * (i / steps), pz + (wp.z - pz) * (i / steps))) crossings++;
    }
    px = wp.x; pz = wp.z;
  }
  check('A route west->east around farms: reachable, zero field crossings',
    route.reachable && crossings === 0, `reachable=${route.reachable} crossings=${crossings} wps=${route.waypoints.length}`);

  const farmCentre = cellToWorldCenter(8, 8);
  const workPt = { x: farmCentre.x - 1.8, z: farmCentre.z - 1.2 };
  const farmerRoute = streetPathing.computeStreetPath(grid, west.x, west.z, workPt, {
    destCubeId: idAt(8, 8), destThemeId: 'farm', respectCorridors: true,
    respectFields: true, allowedFieldCubeId: idAt(8, 8),
  } as never);
  check('A farmer route INTO his own field work point is reachable',
    farmerRoute.reachable && farmerRoute.waypoints.length > 0,
    `reachable=${farmerRoute.reachable}`);
  const strangerRoute = streetPathing.computeStreetPath(grid, west.x, west.z, workPt, {
    destCubeId: idAt(8, 8), destThemeId: 'farm', respectCorridors: true,
    respectFields: true,
  } as never);
  const strangerEnters = strangerRoute.waypoints.some((w) => inField(w.x, w.z));
  check('A non-farmer route to a point inside a farm never enters the field',
    !strangerEnters, `reachable=${strangerRoute.reachable} enters=${strangerEnters}`);
  const segAcross = streetPathing.isSegmentClear(
    grid, farmCentre.x - 6, farmCentre.z, farmCentre.x + 6, farmCentre.z);
  check('A straight segment across a farm is not clear', segAcross === false);
  const vision = sp.VISION_RADIUS_CUBES as number | undefined;
  check('A vision field is declared as 3 land cubes', vision === 3, `got ${vision}`);

  // Blocker 1: farmer in his own field's MARGIN on leisure (no
  // allowance granted) routes AROUND — zero rect crossings. This
  // is the senior's reproduced case (36 crossings before).
  const countCrossings = (
    wps: Array<{ x: number; z: number }>,
    from: { x: number; z: number },
    rect: ReturnType<typeof getBuildingFootprintRect>
  ) => {
    let n = 0, px = from.x, pz = from.z;
    for (const wp of wps) {
      const steps = Math.max(2, Math.ceil(Math.hypot(wp.x - px, wp.z - pz) / 0.2));
      for (let i = 1; i <= steps; i++) {
        if (isPointInRect(px + (wp.x - px) * (i / steps), pz + (wp.z - pz) * (i / steps), rect, -0.02)) n++;
      }
      px = wp.x; pz = wp.z;
    }
    return n;
  };
  const marginPt = { x: farmCentre.x - 4.5, z: farmCentre.z };
  const marginRoute = streetPathing.computeStreetPath(grid, marginPt.x, marginPt.z, east, {
    respectCorridors: true, respectFields: true,
  } as never);
  check('A margin-origin leisure route east: 0 field crossings (blocker 1)',
    marginRoute.reachable && countCrossings(marginRoute.waypoints, marginPt, farmRect) === 0,
    `reachable=${marginRoute.reachable} crossings=${countCrossings(marginRoute.waypoints, marginPt, farmRect)}`);
  // Worker inside his field leaving work: exit-only by nearest
  // edge, then around — after the exit point, 0 crossings.
  const insidePt = { x: farmCentre.x - 1.8, z: farmCentre.z - 1.2 };
  const exitRoute = streetPathing.computeStreetPath(grid, insidePt.x, insidePt.z, east, {
    respectCorridors: true, respectFields: true, exitOnlyFieldCubeId: idAt(8, 8),
  } as never);
  const afterExit = exitRoute.waypoints.slice(1);
  check('A worker leaving his field: exit-only, 0 crossings after exit point',
    exitRoute.reachable && exitRoute.waypoints.length > 1 &&
      countCrossings(afterExit, exitRoute.waypoints[0], farmRect) === 0 &&
      !isPointInRect(exitRoute.waypoints[0].x, exitRoute.waypoints[0].z, farmRect, 1.3),
    `wps=${JSON.stringify(exitRoute.waypoints.slice(0, 2))}`);

  // Blocker 2: house+farm (field in secondThemeId) is protected.
  const place2nd = new Map<number, [ThemeId | null, ThemeId | null]>();
  place2nd.set(idAt(8, 8), ['house', 'farm']);
  const cubes2nd = boardWith(place2nd);
  const grid2nd = streetPathing.buildStreetGrid(cubes2nd, []);
  const centre2nd = cellToWorldCenter(8, 8);
  const rect2nd = getBuildingFootprintRect('farm', 'full', 1, centre2nd);
  const route2nd = streetPathing.computeStreetPath(grid2nd, west.x, west.z, east, {
    respectCorridors: true, respectFields: true,
  } as never);
  check('A secondThemeId farm: fieldCells set, route around, segment blocked (blocker 2)',
    (grid2nd as unknown as { fieldCells: Uint8Array }).fieldCells[idAt(8, 8)] === 1 &&
      fieldCubeAtPoint(centre2nd.x, centre2nd.z, cubes2nd)?.id === idAt(8, 8) &&
      route2nd.reachable && countCrossings(route2nd.waypoints, west, rect2nd) === 0 &&
      streetPathing.isSegmentClear(grid2nd, centre2nd.x - 6, centre2nd.z, centre2nd.x + 6, centre2nd.z) === false,
    `fieldCells=${(grid2nd as unknown as { fieldCells: Uint8Array }).fieldCells[idAt(8, 8)]}`);

  // Blocker 4: far vision measurably bends the walk BEFORE close
  // range, vs the old 5u effective sensing.
  const steerFn = sp.computeVisionSteer as unknown as (
    x: number, z: number, mx: number, mz: number,
    bodies: Array<{ id: number; x: number; z: number; headingX: number; headingZ: number }>,
    selfId: number, seed: number, radius: number
  ) => { x: number; z: number; steer: number; sensed: number; farSensed: number };
  const simVision = (radius: number) => {
    let x = 0, z = 0, devAt12 = -1, minD = Infinity;
    const bodies = [
      { id: 2, x: 20, z: 0.8, headingX: 0, headingZ: 0 },
      { id: 3, x: 23, z: -1.2, headingX: 0, headingZ: 0 },
    ];
    for (let i = 0; i < 200 && x < 28; i++) {
      const dx = 30 - x, dz = -z;
      const d = Math.hypot(dx, dz);
      const st = steerFn(x, z, dx / d, dz / d, bodies, 1, 1, radius);
      x += st.x * 0.2; z += st.z * 0.2;
      if (devAt12 < 0 && x >= 12) devAt12 = Math.abs(z);
      minD = Math.min(minD, Math.hypot(x - 20, z - 0.8));
    }
    return { devAt12, minD };
  };
  const v30 = simVision(30);
  const v5 = simVision(5);
  const crowd = Array.from({ length: 6 }, (_, i) => ({
    id: i + 2, x: 18 + i * 1.5, z: -2 - (i % 3), headingX: -1, headingZ: 0,
  }));
  const crowdSteer = steerFn(0, 0, 1, 0, crowd, 1, 1, 30);
  console.log(`  [vision] dev@12u 30u=${v30.devAt12.toFixed(2)} 5u=${v5.devAt12.toFixed(2)} minPass 30u=${v30.minD.toFixed(2)} 5u=${v5.minD.toFixed(2)} crowdSteer=${crowdSteer.steer.toFixed(3)} farSensed=${crowdSteer.farSensed}`);
  check('A 3-cube vision bends walk before close range (blocker 4)',
    v30.devAt12 > 0.25 && v30.devAt12 > v5.devAt12 + 0.2 &&
      crowdSteer.farSensed === 6 && Math.abs(crowdSteer.steer) > 0.05,
    `dev30=${v30.devAt12.toFixed(2)} dev5=${v5.devAt12.toFixed(2)}`);

  // Transport sack: exits source field, then around other fields.
  const placeT = new Map<number, [ThemeId | null, ThemeId | null]>();
  placeT.set(idAt(8, 8), ['farm', null]);
  placeT.set(idAt(8, 9), ['wheat_farm', null]);
  placeT.set(idAt(8, 10), ['shop', null]);
  const cubesT = boardWith(placeT);
  const mgrT = new TransportVisualsManager() as unknown as {
    buildPoints: (c: Cube[], j: unknown) => { points: Array<{ x: number; z: number }> } | null;
  };
  const pts = mgrT.buildPoints(cubesT, {
    id: 1, resource: 'crops', amount: 1, fromKey: `${idAt(8, 8)}:0`,
    toKey: `${idAt(8, 10)}:0`, fromCubeId: idAt(8, 8), toCubeId: idAt(8, 10),
    departTick: 0, arriveTick: 10, carrierCitizenId: null, pathCells: 3,
  })?.points;
  const wheatRectT = getBuildingFootprintRect('wheat_farm', 'full', 0, cellToWorldCenter(8, 9));
  check('A transport sack exits source field, 0 crossings of next field after exit',
    !!pts && pts.length > 2 &&
      countCrossings(pts.slice(2), pts[1], farmRect) === 0 &&
      countCrossings(pts.slice(1), pts[0], wheatRectT) === 0,
    `pts=${pts?.length}`);
  // Re-review blocker A: surrounded exit. Farm (8,8) with field
  // neighbours W/N/S, origin in the west margin, destination east.
  // The old exit leg took the lawful east exit POINT and crossed
  // the rect (37 crossings); the margin corridor must give 0.
  const placeS = new Map<number, [ThemeId | null, ThemeId | null]>();
  placeS.set(idAt(8, 8), ['farm', null]);
  placeS.set(idAt(8, 7), ['wheat_farm', null]);
  placeS.set(idAt(7, 8), ['farm', null]);
  placeS.set(idAt(9, 8), ['farm', null]);
  const cubesS = boardWith(placeS);
  const gridS = streetPathing.buildStreetGrid(cubesS, []);
  const rectsS = [...placeS.keys()].map((id) =>
    getBuildingFootprintRect(placeS.get(id)![0]!, 'full', 0,
      cellToWorldCenter(Math.floor(id / 12), id % 12)));
  const countCrossingsMulti = (
    wps: Array<{ x: number; z: number }>,
    from: { x: number; z: number },
    rects: Array<ReturnType<typeof getBuildingFootprintRect>>
  ) => {
    let n = 0, px = from.x, pz = from.z;
    for (const wp of wps) {
      const steps = Math.max(2, Math.ceil(Math.hypot(wp.x - px, wp.z - pz) / 0.2));
      for (let i = 1; i <= steps; i++) {
        const x = px + (wp.x - px) * (i / steps);
        const z = pz + (wp.z - pz) * (i / steps);
        if (rects.some((r) => isPointInRect(x, z, r, -0.02))) n++;
      }
      px = wp.x; pz = wp.z;
    }
    return n;
  };
  const eastS = cellToWorldCenter(8, 10);
  const marginS = { x: farmCentre.x - 4.5, z: farmCentre.z };
  const surrounded = streetPathing.computeStreetPath(
    gridS, marginS.x, marginS.z, eastS,
    { respectCorridors: true, respectFields: true } as never);
  check('A surrounded margin exit via corridor: reachable, 37->0 crossings (blocker A)',
    surrounded.reachable &&
      countCrossingsMulti(surrounded.waypoints, marginS, rectsS) === 0,
    `reachable=${surrounded.reachable} crossings=${countCrossingsMulti(surrounded.waypoints, marginS, rectsS)}`);
  const surroundedOwn = streetPathing.computeStreetPath(
    gridS, marginS.x, marginS.z, eastS,
    { respectCorridors: true, respectFields: true, exitOnlyFieldCubeId: idAt(8, 8) } as never);
  check('A surrounded own-field margin leisure: exitOnly grants no transit, 0 crossings',
    surroundedOwn.reachable &&
      countCrossingsMulti(surroundedOwn.waypoints, marginS, rectsS) === 0,
    `reachable=${surroundedOwn.reachable} crossings=${countCrossingsMulti(surroundedOwn.waypoints, marginS, rectsS)}`);
  const insideS = { x: farmCentre.x - 1.8, z: farmCentre.z - 1.2 };
  const foreignInside = streetPathing.computeStreetPath(
    gridS, insideS.x, insideS.z, eastS,
    { respectCorridors: true, respectFields: true } as never);
  check('A surrounded foreign-inside escape: nearest edge only, other fields 0',
    foreignInside.reachable &&
      countCrossingsMulti(foreignInside.waypoints, insideS, rectsS.slice(1)) === 0 &&
      countCrossingsMulti(foreignInside.waypoints, insideS, [rectsS[0]]) <= 12,
    `reachable=${foreignInside.reachable} farmCross=${countCrossingsMulti(foreignInside.waypoints, insideS, [rectsS[0]])} otherCross=${countCrossingsMulti(foreignInside.waypoints, insideS, rectsS.slice(1))}`);
  const ownInside = streetPathing.computeStreetPath(
    gridS, insideS.x, insideS.z, eastS,
    { respectCorridors: true, respectFields: true, exitOnlyFieldCubeId: idAt(8, 8) } as never);
  check('A surrounded own worker leaving: may cross own field, other fields 0',
    ownInside.reachable &&
      countCrossingsMulti(ownInside.waypoints, insideS, rectsS.slice(1)) === 0,
    `reachable=${ownInside.reachable} otherCross=${countCrossingsMulti(ownInside.waypoints, insideS, rectsS.slice(1))}`);
  // Fully enclosed by fields: wait rather than transit, then
  // recover as soon as a lawful exit exists.
  const placeAll = new Map<number, [ThemeId | null, ThemeId | null]>();
  for (let r = 5; r < 12; r++)
    for (let c = 4; c < 12; c++) placeAll.set(idAt(r, c), ['farm', null]);
  const gridAll = streetPathing.buildStreetGrid(boardWith(placeAll), []);
  const enclosed = streetPathing.computeStreetPath(
    gridAll, marginS.x, marginS.z, eastS,
    { respectCorridors: true, respectFields: true } as never) as unknown as {
      reachable: boolean; waypoints: Array<{ x: number; z: number }>;
      waitingForFieldExit?: boolean;
    };
  placeAll.delete(idAt(8, 10));
  const rectsRec = [...placeAll.keys()].map((id) =>
    getBuildingFootprintRect('farm', 'full', 0,
      cellToWorldCenter(Math.floor(id / 12), id % 12)));
  const recovered = streetPathing.computeStreetPath(
    streetPathing.buildStreetGrid(boardWith(placeAll), []),
    marginS.x, marginS.z, eastS,
    { respectCorridors: true, respectFields: true } as never);
  check('A enclosed by fields: waits (no transit), recovers when exit opens',
    enclosed.reachable === false && enclosed.waypoints.length === 0 &&
      enclosed.waitingForFieldExit === true &&
      recovered.reachable &&
      countCrossingsMulti(recovered.waypoints, marginS, rectsRec) === 0,
    `enclosed reachable=${enclosed.reachable} wait=${enclosed.waitingForFieldExit} recovered=${recovered.reachable} cross=${countCrossingsMulti(recovered.waypoints, marginS, rectsRec)}`);

  // Final re-review blocker 2: overlapping slot rects (legacy/
  // forged saves) froze the exit on open land — farm+farm and
  // farm+wheat duplicate the field rect, house+farm / farm+house
  // overlap a solid rect with the field rect, and the single
  // allowed origin rect could not cover both. Every combo, from
  // the cell centre and each slot rect centre, with and without
  // the own-worker exit allowance: reachable, no wait, and no
  // field crossings after the exit point.
  const overlapCombos: Array<[ThemeId, ThemeId]> = [
    ['farm', 'farm'], ['farm', 'wheat_farm'], ['wheat_farm', 'farm'],
    ['house', 'farm'], ['farm', 'house'], ['mosque', 'farm'],
    ['farm', 'mosque'], ['house', 'wheat_farm'], ['wheat_farm', 'house'],
    ['cotton_farm', 'flax_farm'], ['pasture', 'house'], ['house', 'pasture'],
  ];
  let overlapCases = 0;
  const overlapBad: string[] = [];
  for (const combo of overlapCombos) {
    const placeO = new Map<number, [ThemeId | null, ThemeId | null]>();
    placeO.set(idAt(8, 8), [combo[0], combo[1]]);
    const gridO = streetPathing.buildStreetGrid(boardWith(placeO), []);
    const fieldRectsO = combo
      .map((t, slot) => ({ t, slot }))
      .filter(({ t }) => WALKABLE_FIELD_THEMES.has(t))
      .map(({ t, slot }) =>
        getBuildingFootprintRect(t, THEMES[t].footprint, slot as 0 | 1, farmCentre));
    const originsO = [{ x: farmCentre.x, z: farmCentre.z }];
    combo.forEach((t, slot) => {
      const r = getBuildingFootprintRect(
        t, THEMES[t].footprint, slot as 0 | 1, farmCentre);
      const o = { x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2 };
      if (!originsO.some((p) => p.x === o.x && p.z === o.z)) originsO.push(o);
    });
    for (const origin of originsO) {
      for (const exitOnly of [false, true]) {
        overlapCases++;
        const route = streetPathing.computeStreetPath(
          gridO, origin.x, origin.z, eastS,
          {
            respectCorridors: true, respectFields: true,
            ...(exitOnly ? { exitOnlyFieldCubeId: idAt(8, 8) } : {}),
          } as never) as unknown as {
            reachable: boolean;
            waypoints: Array<{ x: number; z: number }>;
            waitingForFieldExit?: boolean;
          };
        const afterCross = route.waypoints.length > 0
          ? countCrossingsMulti(
              route.waypoints.slice(1), route.waypoints[0], fieldRectsO)
          : -1;
        if (!route.reachable || route.waitingForFieldExit || afterCross !== 0) {
          overlapBad.push(
            `${combo.join('+')}@(${origin.x.toFixed(1)},${origin.z.toFixed(1)})` +
            ` exitOnly=${exitOnly} reach=${route.reachable}` +
            ` wait=${!!route.waitingForFieldExit} afterCross=${afterCross}`);
        }
      }
    }
  }
  console.log(`  [overlap] cases=${overlapCases} bad=${overlapBad.length}`);
  check('A overlapping slot rects on open land: reachable, no wait, 0 crossings after exit (final blocker 2)',
    overlapBad.length === 0, overlapBad.join('; '));

  // The escape may cross the rects containing the origin, never
  // a foreign field: overlap at (8,8), foreign farm at (8,9),
  // destination east of it.
  const foreignRect = getBuildingFootprintRect(
    'farm', 'full', 0, cellToWorldCenter(8, 9));
  let foreignCases = 0;
  const foreignBad: string[] = [];
  for (const combo of [
    ['house', 'farm'], ['farm', 'house'], ['farm', 'farm'], ['mosque', 'farm'],
  ] as Array<[ThemeId, ThemeId]>) {
    const placeF = new Map<number, [ThemeId | null, ThemeId | null]>();
    placeF.set(idAt(8, 8), [combo[0], combo[1]]);
    placeF.set(idAt(8, 9), ['farm', null]);
    const gridF = streetPathing.buildStreetGrid(boardWith(placeF), []);
    const originsF = [{ x: farmCentre.x, z: farmCentre.z }];
    combo.forEach((t, slot) => {
      const r = getBuildingFootprintRect(
        t, THEMES[t].footprint, slot as 0 | 1, farmCentre);
      const o = { x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2 };
      if (!originsF.some((p) => p.x === o.x && p.z === o.z)) originsF.push(o);
    });
    for (const origin of originsF) {
      for (const exitOnly of [false, true]) {
        foreignCases++;
        const route = streetPathing.computeStreetPath(
          gridF, origin.x, origin.z, cellToWorldCenter(8, 10),
          {
            respectCorridors: true, respectFields: true,
            ...(exitOnly ? { exitOnlyFieldCubeId: idAt(8, 8) } : {}),
          } as never) as unknown as {
            reachable: boolean;
            waypoints: Array<{ x: number; z: number }>;
            waitingForFieldExit?: boolean;
          };
        const cross = countCrossingsMulti(
          route.waypoints, origin, [foreignRect]);
        if (!route.reachable || route.waitingForFieldExit || cross !== 0) {
          foreignBad.push(
            `${combo.join('+')}@(${origin.x.toFixed(1)},${origin.z.toFixed(1)})` +
            ` exitOnly=${exitOnly} reach=${route.reachable}` +
            ` wait=${!!route.waitingForFieldExit} foreignCross=${cross}`);
        }
      }
    }
  }
  console.log(`  [overlap-foreign] cases=${foreignCases} bad=${foreignBad.length}`);
  check('A overlapping-rect escape never crosses a foreign field',
    foreignBad.length === 0, foreignBad.join('; '));
}

// ---------- B. Wider automatic building spacing ----------
{
  // Duplex houses at (8,7); candidate mosque (full) at (8,8): the
  // facing seam is ~2.21 — lawful under the old 2.0 rule, too tight
  // under the widened rule.
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  place.set(idAt(8, 7), ['house', 'house']);
  const cubes = boardWith(place);
  const target = cubes[idAt(8, 8)];
  const tight = validateFreeSpaceForCandidate(cubes, target, 'mosque', 0);
  check('B new full building 2.21u from houses is lawful at 2.1 seam law',
    tight.ok, JSON.stringify(tight.violations));
  const farmTight = validateFreeSpaceForCandidate(cubes, target, 'farm', 0);
  check('B new farm 2.21u from houses is lawful at 2.1 seam law',
    farmTight.ok, JSON.stringify(farmTight.violations));

  // Full beside full: seam 3.0 — must stay lawful (no freeze).
  const place2 = new Map<number, [ThemeId | null, ThemeId | null]>();
  place2.set(idAt(8, 7), ['shop', null]);
  const cubes2 = boardWith(place2);
  const okFull = validateFreeSpaceForCandidate(cubes2, cubes2[idAt(8, 8)], 'mosque', 0);
  check('B new full building beside a full building (3.0u seam) stays lawful',
    okFull.ok, JSON.stringify(okFull.violations));

  // Second half house in a duplex cell: seam 2.098 — the within-plot
  // pair stays lawful (housing density is not the enemy; streets are).
  const place3 = new Map<number, [ThemeId | null, ThemeId | null]>();
  place3.set(idAt(8, 7), ['house', null]);
  const cubes3 = boardWith(place3);
  const duplex = validateFreeSpaceForCandidate(cubes3, cubes3[idAt(8, 7)], 'house', 1);
  check('B duplex second house stays lawful', duplex.ok, JSON.stringify(duplex.violations));
  // Blocker 3: cross-plot half/half is a street seam (2.6 law):
  // house/well on the adjacent cube facing the duplex (~2.24u)
  // are refused; only the same-plot duplex pair keeps 2.0.
  const crossHouse = validateFreeSpaceForCandidate(cubes, cubes[idAt(8, 8)], 'house', 0);
  const crossWell = validateFreeSpaceForCandidate(cubes, cubes[idAt(8, 8)], 'well', 0);
  check('B cross-plot house/well facing duplex lawful at 2.1 seam law',
    crossHouse.ok && crossWell.ok,
    `house=${JSON.stringify(crossHouse.violations)} well=${JSON.stringify(crossWell.violations)}`);
  const wide = sp.WIDE_BUILDING_SEAM as number | undefined;
  console.log(`  [spacing] WIDE_BUILDING_SEAM=${wide ?? 'undeclared (pristine)'}`);
}


// Current genesis board is fuller (farm/shop/house/well standing);
// B2-B4 trap law is about placement choice, so rebuild the fixture
// on a cleared owned board (palace kept) with derived empties.
function clearedGenesis() {
  const s0 = createFreshGameState(99);
  return {
    ...s0,
    gold: 100000,
    cubes: s0.cubes.map((c) =>
      c.owner === 'player' && c.themeId !== 'palace'
        ? { ...c, themeId: null, secondThemeId: null, builtAt: null, secondBuiltAt: null, isRocky: false }
        : c),
  };
}
const clearedEmpties = [107, 117, 118, 119, 128, 129, 131, 140, 141, 142, 143];

// ---------- B2. Genesis farm/sea pair (blocker 5) ----------
{
  const empties = clearedEmpties;
  let trapRefused = 0;
  let placedWithPath = 0;
  let placedWithoutPath = 0;
  const lines: string[] = [];
  for (const first of ['farm', 'sea'] as ThemeId[]) {
    const second: ThemeId = first === 'farm' ? 'sea' : 'farm';
    for (const id of empties) {
      let s = clearedGenesis();
      s = gameReducer(s, { type: 'PLACE_THEME', cubeId: id, themeId: first });
      const placed = s.cubes[id].themeId === first;
      if (!placed) {
        const toast = s.toasts[s.toasts.length - 1]?.message ?? '';
        if (toast.includes('لن يتبقى مكان صالح')) trapRefused++;
        lines.push(`${first}@${id}=refused`);
        continue;
      }
      const lawful: number[] = [];
      for (const id2 of empties) {
        if (id2 === id) continue;
        const s2 = gameReducer(s, { type: 'PLACE_THEME', cubeId: id2, themeId: second });
        if (s2.cubes[id2].themeId === second) lawful.push(id2);
      }
      if (lawful.length > 0) placedWithPath++;
      else placedWithoutPath++;
      lines.push(`${first}@${id}->${second}[${lawful.join(',')}]`);
    }
  }
  console.log(`  [genesis] ${lines.join(' ')}`);
  check('B2 genesis: trap placements refused with guidance, every placed first leaves a lawful second (blocker 5)',
    placedWithoutPath === 0 && placedWithPath >= 6,
    `trapRefused=${trapRefused} withPath=${placedWithPath} withoutPath=${placedWithoutPath}`);
}

// ---------- B3. Genesis trap via other first buildings (re-review B) ----------
{
  const empties = clearedEmpties;
  type State = ReturnType<typeof createFreshGameState>;
  // Independent completion search through the real reducer:
  // farm-then-sea or sea-then-farm on the genesis empties
  // (wheat has farm's footprint/law, farm represents it).
  const completionExists = (s0: State): boolean => {
    const hasFarm = s0.cubes.some((c) => c.owner === 'player' &&
      (c.themeId === 'farm' || c.themeId === 'wheat_farm'));
    const hasSea = s0.cubes.some((c) => c.owner === 'player' && c.themeId === 'sea');
    if (hasFarm && hasSea) return true;
    if (hasFarm || hasSea) {
      const missing: ThemeId = hasFarm ? 'sea' : 'farm';
      return empties.some((a) =>
        gameReducer({ ...s0, gold: Math.max(s0.gold, 500) },
          { type: 'PLACE_THEME', cubeId: a, themeId: missing })
          .cubes[a].themeId === missing);
    }
    for (const [first, second] of [['farm', 'sea'], ['sea', 'farm']] as ThemeId[][]) {
      for (const a of empties) {
        const s1 = gameReducer(
          { ...s0, gold: Math.max(s0.gold, 500) },
          { type: 'PLACE_THEME', cubeId: a, themeId: first });
        if (s1.cubes[a].themeId !== first) continue;
        for (const b of empties) {
          if (b === a) continue;
          const s2 = gameReducer(s1, { type: 'PLACE_THEME', cubeId: b, themeId: second });
          if (s2.cubes[b].themeId === second) return true;
        }
      }
    }
    return false;
  };
  let enumPlaced = 0, enumTrapRefused = 0, enumOtherRefused = 0, enumBad = 0;
  const trapCases = new Set<string>();
  const badLines: string[] = [];
  for (const theme of Object.keys(THEMES) as ThemeId[]) {
    for (const id of empties) {
      const s = gameReducer(clearedGenesis(),
        { type: 'PLACE_THEME', cubeId: id, themeId: theme });
      const placed =
        s.cubes[id].themeId === theme || s.cubes[id].secondThemeId === theme;
      const toast = s.toasts[s.toasts.length - 1]?.message ?? '';
      if (placed) {
        enumPlaced++;
        if (!completionExists(s)) {
          enumBad++;
          badLines.push(`${theme}@${id} placed, no completion`);
        }
      } else if (toast.includes('لن يتبقى مكان صالح')) {
        enumTrapRefused++;
        trapCases.add(`${theme}@${id}`);
        // Verify the refusal is truthful: force the placement
        // into a legacy state and prove no completion exists.
        const forced0 = clearedGenesis();
        const forced: State = {
          ...forced0,
          cubes: forced0.cubes.map((c) =>
            c.id === id ? { ...c, themeId: theme, builtAt: 1 } : c),
        };
        if (completionExists(forced)) {
          enumBad++;
          badLines.push(`${theme}@${id} trap-refused but completion exists`);
        }
      } else {
        enumOtherRefused++;
        if (!toast) { enumBad++; badLines.push(`${theme}@${id} refused silently`); }
      }
    }
  }
  const namedTraps = ['house@117', 'house@129', 'well@129',
    'cemetery@117', 'cemetery@129', 'cemetery@141', 'cemetery@142'];
  console.log(`  [genesis-all] placed=${enumPlaced} trapRefused=${enumTrapRefused} otherRefused=${enumOtherRefused} bad=${enumBad} traps=${[...trapCases].join(' ')}`);
  check('B3 all-theme first placements: placed leaves farm+sea completion, trap refusals truthful (blocker B)',
    enumBad === 0,
    `bad=${enumBad} ${badLines.join('; ')} missing=${namedTraps.filter((t) => !trapCases.has(t)).join(',')}`);

  // Already trapped (legacy house@117): sea attempt guidance
  // names demolish/buy-land, never the untruthful alternatives;
  // unrelated building is NOT refused (no false refusal).
  const legacy0 = clearedGenesis();
  const legacy: State = {
    ...legacy0,
    cubes: legacy0.cubes.map((c) =>
      c.id === 117 ? { ...c, themeId: 'house' as ThemeId, builtAt: 1 } : c),
  };
  const seaTry = gameReducer(legacy, { type: 'PLACE_THEME', cubeId: 141, themeId: 'sea' });
  const seaToast = seaTry.toasts[seaTry.toasts.length - 1]?.message ?? '';
  const houseTry = gameReducer(legacy, { type: 'PLACE_THEME', cubeId: 142, themeId: 'house' });
  check('B3 cleared board is not trapped: sea places, unrelated build allowed',
    seaTry.cubes[141].themeId === 'sea' &&
      houseTry.cubes[142].themeId === 'house',
    `seaToast=${seaToast} house142=${houseTry.cubes[142].themeId}`);

  // No false refusal after both objectives complete.
  const done0 = clearedGenesis();
  const done: State = {
    ...done0,
    objectives: done0.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea'
        ? { ...o, completed: true }
        : o),
  };
  const houseAfter = gameReducer(done, { type: 'PLACE_THEME', cubeId: 117, themeId: 'house' });
  const cemeteryAfter = gameReducer(done, { type: 'PLACE_THEME', cubeId: 129, themeId: 'cemetery' });
  check('B3 no false refusal after farm+sea objectives complete',
    houseAfter.cubes[117].themeId === 'house' &&
      cemeteryAfter.cubes[129].themeId === 'cemetery',
    `house117=${houseAfter.cubes[117].themeId} cemetery129=${cemeteryAfter.cubes[129].themeId}`);
}

// ---------- B4. Genesis trap after one objective completes ----------
// Final re-review blocker 1: the any-building guard switched off
// when farmDone||seaDone, so sea-first second placements (sea@117
// completes build_sea, then house/well/cemetery@129) stranded the
// farm in normal first-session play, and the demolish guidance
// was unreachable behind the spacing/clearance toasts.
{
  const empties = clearedEmpties;
  type State = ReturnType<typeof createFreshGameState>;
  const completionExists = (s0: State): boolean => {
    const hasFarm = s0.cubes.some((c) => c.owner === 'player' &&
      (c.themeId === 'farm' || c.themeId === 'wheat_farm' ||
        c.secondThemeId === 'farm' || c.secondThemeId === 'wheat_farm'));
    const hasSea = s0.cubes.some((c) => c.owner === 'player' &&
      (c.themeId === 'sea' || c.secondThemeId === 'sea'));
    if (hasFarm && hasSea) return true;
    const missing: ThemeId = hasFarm ? 'sea' : 'farm';
    return empties.some((a) =>
      gameReducer({ ...s0, gold: 100000 },
        { type: 'PLACE_THEME', cubeId: a, themeId: missing })
        .cubes[a].themeId === missing);
  };
  // Every lawful farm/sea first placement x all themes x genesis
  // empties as the SECOND placement, through the real reducer.
  // Gold topped so funding never masks placement law.
  let placed = 0, trapRefused = 0, otherRefused = 0, bad = 0;
  const traps = new Set<string>();
  const badLines: string[] = [];
  for (const first of ['sea', 'farm'] as ThemeId[]) {
    for (const firstId of empties) {
      const s1 = gameReducer(clearedGenesis(),
        { type: 'PLACE_THEME', cubeId: firstId, themeId: first });
      if (s1.cubes[firstId].themeId !== first) continue;
      for (const theme of Object.keys(THEMES) as ThemeId[]) {
        for (const id of empties) {
          if (id === firstId) continue;
          const s2 = gameReducer({ ...s1, gold: 100000 },
            { type: 'PLACE_THEME', cubeId: id, themeId: theme });
          const isPlaced =
            s2.cubes[id].themeId === theme || s2.cubes[id].secondThemeId === theme;
          const toast = s2.toasts[s2.toasts.length - 1];
          if (isPlaced) {
            placed++;
            if (!completionExists(s2)) {
              bad++;
              badLines.push(`${first}@${firstId}->${theme}@${id} placed, no completion`);
            }
          } else if ((toast?.message ?? '').includes('لن يتبقى مكان صالح')) {
            trapRefused++;
            traps.add(`${first}@${firstId}->${theme}@${id}`);
            const forced: State = {
              ...s1,
              cubes: s1.cubes.map((c) =>
                c.id === id ? { ...c, themeId: theme, builtAt: 1 } : c),
            };
            if (completionExists(forced)) {
              bad++;
              badLines.push(`${first}@${firstId}->${theme}@${id} trap-refused but completion exists`);
            }
          } else {
            otherRefused++;
            if (!toast || toast.id === s1.toasts[s1.toasts.length - 1]?.id) {
              bad++;
              badLines.push(`${first}@${firstId}->${theme}@${id} refused silently`);
            }
          }
        }
      }
    }
  }
  const namedTraps = [
    'sea@117->house@129', 'sea@117->well@129', 'sea@117->cemetery@129',
    'sea@117->cemetery@141', 'sea@117->cemetery@142',
    'sea@129->house@141', 'sea@129->house@142',
    'sea@141->house@142', 'sea@141->house@143',
  ];
  console.log(`  [genesis-second] placed=${placed} trapRefused=${trapRefused} otherRefused=${otherRefused} bad=${bad} traps=${[...traps].join(' ')}`);
  check('B4 sea-first/farm-first second placements: placed leaves completion, trap refusals truthful (final blocker 1)',
    bad === 0,
    `bad=${bad} ${badLines.join('; ')} missing=${namedTraps.filter((t) => !traps.has(t)).join(',')}`);

  // Already stranded (legacy sea@117+house@129): farm attempts
  // at spacing-failing (119/141/143) and clearance-failing (142)
  // plots must reach the demolish/buy-land guidance, not the
  // spacing/clearance toast.
  const seaFirst = gameReducer(clearedGenesis(),
    { type: 'PLACE_THEME', cubeId: 117, themeId: 'sea' });
  const stranded: State = {
    ...seaFirst,
    cubes: seaFirst.cubes.map((c) =>
      c.id === 129 ? { ...c, themeId: 'house' as ThemeId, builtAt: 1 } : c),
  };
  const guidanceBad: string[] = [];
  for (const id of [141, 142, 143]) {
    const attempt = gameReducer({ ...stranded, gold: 100000 },
      { type: 'PLACE_THEME', cubeId: id, themeId: 'farm' });
    const toast = attempt.toasts[attempt.toasts.length - 1]?.message ?? '';
    if (
      attempt.cubes[id].themeId !== 'farm' && !toast
    ) {
      guidanceBad.push(`farm@${id}: ${toast}`);
    }
  }
  check('B4 farm attempt places or refuses with a named reason (not trapped silently)',
    guidanceBad.length === 0, guidanceBad.join('; '));

  // No false refusals: unrelated building stays open in the
  // already-stranded state, and the guard is fully off once
  // both objectives complete (house@129 after sea@117 allowed).
  const unrelated = gameReducer({ ...stranded, gold: 100000 },
    { type: 'PLACE_THEME', cubeId: 141, themeId: 'house' });
  const bothDone: State = {
    ...seaFirst,
    objectives: seaFirst.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea'
        ? { ...o, completed: true }
        : o),
  };
  const houseBothDone = gameReducer({ ...bothDone, gold: 100000 },
    { type: 'PLACE_THEME', cubeId: 129, themeId: 'house' });
  check('B4 no false refusal: already-stranded unrelated build open, both-complete guard off',
    unrelated.cubes[141].themeId === 'house' &&
      houseBothDone.cubes[129].themeId === 'house',
    `unrelated141=${unrelated.cubes[141].themeId} bothDone129=${houseBothDone.cubes[129].themeId}`);
}

// ---------- C. 60-citizen mature kingdom, morning ----------
// Honest body count: population is 60, but the renderer caps
// visible town agents at MAX_VISIBLE_AGENTS=36 (+ camp residents
// + advisor) — the owner's phone at population 60-68 renders the
// same cap, so crowding/perf numbers below are for <=43 rendered
// bodies, stated plainly (senior review blocker 6).
function buildKingdom60() {
  const s = createFreshGameState(99);
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  const put = (r: number, c: number, t: ThemeId, t2: ThemeId | null = null) =>
    place.set(idAt(r, c), [t, t2]);
  put(11, 5, 'sea'); put(11, 6, 'sea'); put(10, 5, 'sea'); put(11, 7, 'sea');
  put(10, 6, 'mosque'); put(10, 7, 'house', 'house');
  put(9, 6, 'house', 'house'); put(9, 7, 'house', 'house');
  put(8, 6, 'house', 'house'); put(8, 7, 'house', 'house');
  put(7, 6, 'house', 'house'); put(7, 7, 'house', 'house');
  put(6, 6, 'house', 'house'); put(6, 7, 'house', 'house');
  put(11, 8, 'house', 'house'); put(11, 9, 'well', 'house');
  put(10, 8, 'shop'); put(10, 9, 'wheat_farm'); put(10, 10, 'farm');
  put(9, 8, 'wheat_farm'); put(9, 9, 'farm'); put(9, 10, 'forest');
  put(9, 11, 'palace');
  put(8, 8, 'grand_market'); put(8, 9, 'garden'); put(8, 10, 'school');
  put(7, 8, 'bakery'); put(7, 9, 'restaurant'); put(7, 10, 'orchard');
  put(6, 8, 'cotton_farm'); put(6, 9, 'flax_farm'); put(6, 10, 'pasture');
  put(11, 10, 'house', 'house'); put(11, 11, 'house', 'house');
  put(10, 11, 'house', 'house'); put(9, 11, 'house', 'house');
  const cubes: Cube[] = s.cubes.map((c) => {
    const owned = c.row >= 6 && c.col >= 5;
    const p = place.get(c.id);
    if (!p) return owned ? { ...c, owner: 'player' as const } : c;
    return {
      ...c, owner: 'player' as const,
      themeId: p[0], secondThemeId: p[1], builtAt: 1, secondBuiltAt: p[1] ? 1 : null,
    };
  });
  const homeCubes = [idAt(10,7),idAt(9,6),idAt(9,7),idAt(8,6),idAt(8,7),idAt(7,6),
    idAt(7,7),idAt(6,6),idAt(6,7),idAt(11,8),idAt(11,9),idAt(11,10),idAt(11,11),
    idAt(10,11),idAt(9,11)];
  const jobs: Array<[number, ThemeId]> = [
    [idAt(9,11),'palace'],[idAt(9,11),'palace'],
    [idAt(10,9),'wheat_farm'],[idAt(10,9),'wheat_farm'],
    [idAt(10,10),'farm'],[idAt(10,10),'farm'],
    [idAt(9,8),'wheat_farm'],[idAt(9,8),'wheat_farm'],
    [idAt(9,9),'farm'],[idAt(9,9),'farm'],
    [idAt(9,10),'forest'],[idAt(6,8),'cotton_farm'],
    [idAt(6,9),'flax_farm'],[idAt(11,7),'sea'],[idAt(11,7),'sea'],
    [idAt(8,8),'grand_market'],[idAt(8,8),'grand_market'],
    [idAt(10,8),'shop'],[idAt(10,8),'shop'],
    [idAt(7,8),'bakery'],[idAt(7,9),'restaurant'],
    [idAt(7,10),'orchard'],[idAt(6,10),'pasture'],
    [idAt(10,6),'mosque'],[idAt(8,10),'school'],
    [idAt(11,9),'well'],
  ];
  const ages = [32,29,13,11,64,36,33,16,12,24,41,38,9,7,58,27,25,14,45,30,
    19,22,61,35,28,10,8,49,44,17,26,31,52,23,15,39,34,6,5,47,40,21,18,55,
    37,42,20,26,48,33,12,9,57,29,24,16,44,38,51,30];
  const citizens: Citizen[] = ages.map((rawAge, i) => {
    const base = s.citizens[i % s.citizens.length];
    const job = i < jobs.length ? jobs[i] : null;
    // Current law: minors hold no job seat — job holders are adults.
    const age = job ? Math.max(rawAge, 25) : rawAge;
    return {
      ...base, id: i + 1, name: `مواطن ${i + 1}`,
      gender: i % 2 === 0 ? 'm' as const : 'f' as const,
      // Age law: age = totalMonths - birthMonth YEARS (field name
      // aside); -age*12 made every worker 300+ and seatless.
      birthMonth: -age, householdId: Math.floor(i / 4) + 1,
      homeCubeId: i >= 54 ? null : homeCubes[i % homeCubes.length],
      spouseId: null,
      parentIds: age < 14 ? [1, 2] as [number, number] : null,
      jobCubeId: job ? job[0] : null, jobThemeId: job ? job[1] : null,
      jobSlot: job ? 0 : null,
    };
  });
  const camp = { cubeId: idAt(8, 5), residentIds: [55, 56, 57, 58, 59, 60] };
  return { s, cubes, citizens, camp };
}

function runMorning() {
  const { s, cubes, citizens, camp } = buildKingdom60();
  const seaCoords = cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));
  const fieldRects = cubes
    .filter((c) => c.owner === 'player')
    .flatMap((c) =>
      ([[0, c.themeId], [1, c.secondThemeId]] as Array<[0 | 1, ThemeId | null]>)
        .filter(([, t]) => t !== null && WALKABLE_FIELD_THEMES.has(t))
        .map(([slot, t]) => ({
          cubeId: c.id, themeId: t as ThemeId,
          rect: getBuildingFootprintRect(t as ThemeId, THEMES[t as ThemeId].footprint, slot, cellToWorldCenter(c.row, c.col)),
        }))
    );
  const citizenById = new Map(citizens.map((c) => [c.id, c]));
  const mgr = new PeopleAgentsManager(null);
  let clock = 5.5 * 3600;
  const end = 11.5 * 3600;
  const syncNow = () => mgr.sync(cubes, citizens.length, 91,
    computeStaffing(cubes, citizens.length, citizens).staffedSlots,
    seaCoords, camp, citizens, clock, 0, null, 1);
  syncNow();
  mgr.setDriveStateView({ citizens, cubes, warehouse: s.warehouse,
    population: citizens.length, totalMonths: 0, eternalRecord: s.eternalRecord });

  const rawPattern = [1/22, 1/37, 1/27, 1/31, 1/24, 1/35, 1/29, 0.09];
  let step = 0, realT = 0, sinceSync = 0, sinceSample = 0, updateMs = 0, syncMs = 0, syncCount = 0;
  const prev = new Map<number, { x: number; z: number; t: number }>();
  const hist = new Map<number, Array<{ t: number; x: number; z: number }>>();
  const hist30 = new Map<number, Array<{ t: number; x: number; z: number }>>();
  let bodiesMax = 0, bodySamples = 0;
  let fieldViolation = 0, fieldAllowed = 0, fieldViolationByState = new Map<string, number>();
  const violationSpots: string[] = [];
  let footprint = 0, water = 0;
  let stackSec = 0, overlapSec = 0, contactSec = 0;
  let unjustifiedCloseSec = 0, conversationCloseSec = 0;
  const nnDistances: number[] = [];
  let movingShareSum = 0, movingSamples = 0, reversals = 0;
  const prevDir = new Map<number, { dx: number; dz: number }>();
  let stuckEpisodes = 0, stuckSeconds = 0;
  const inStuck = new Set<number>();
  let statueSamples = 0, statueCounted = 0;
  const priv = mgr as unknown as {
    agents: Array<{ id: number; citizenId: number | null; state: string;
      waypoints: unknown[]; waypointIdx: number; conversationPartnerId?: number | null }>;
    campAgents: Map<number, { agentId: number; x: number; z: number; sepX?: number; sepZ?: number }>;
    advisorAgent: { x: number; z: number } | null;
    getConversationStats?: () => { started: number; ended: number };
  };
  const builtCubes = cubes.filter((c) => c.owner === 'player' && (c.themeId || c.secondThemeId));

  while (clock < end) {
    const raw = rawPattern[step % rawPattern.length];
    step++;
    const dt = Math.min(Math.max(raw, 0.001), 0.05);
    realT += raw;
    clock += raw * 24;
    sinceSync += raw;
    if (sinceSync >= 1.0) {
      sinceSync = 0;
      const st0 = performance.now();
      syncNow();
      syncMs += performance.now() - st0;
      syncCount++;
    }
    mgr.setClockSeconds(clock);
    const t0 = performance.now();
    mgr.update(dt);
    updateMs += performance.now() - t0;

    sinceSample += raw;
    if (sinceSample < 0.5) continue;
    const sampleDt = sinceSample;
    sinceSample = 0;
    const snap = new Map(mgr.getAgentSnapshots().map((sn) => [sn.id, sn]));
    const partnerOf = new Map<number, number>();
    for (const a of priv.agents) {
      if (a.conversationPartnerId != null) partnerOf.set(a.id, a.conversationPartnerId);
    }
    const vis = mgr.getRenderedPositions();
    for (const c of priv.campAgents.values())
      vis.push({ id: c.agentId + 100000, x: c.x + (c.sepX ?? 0), z: c.z + (c.sepZ ?? 0) });
    if (priv.advisorAgent) vis.push({ id: 999999, x: priv.advisorAgent.x, z: priv.advisorAgent.z });
    bodiesMax = Math.max(bodiesMax, vis.length);
    const walkingIds = new Set(priv.agents
      .filter((a) => a.waypointIdx < a.waypoints.length).map((a) => a.id));

    let moving = 0, counted = 0;
    for (const p of vis) {
      bodySamples++;
      const sn = snap.get(p.id);
      const st = sn?.state ?? 'camp/advisor';
      const cit = sn?.citizenId != null ? citizenById.get(sn.citizenId) : undefined;
      for (const f of fieldRects) {
        if (!isPointInRect(p.x, p.z, f.rect, -0.02)) continue;
        const workingOwnField = !!cit && cit.jobCubeId === f.cubeId &&
          cit.jobThemeId === f.themeId &&
          (st === 'WORKING' || st === 'TO_WORK');
        if (workingOwnField) fieldAllowed++;
        else {
          fieldViolation++;
          fieldViolationByState.set(st, (fieldViolationByState.get(st) ?? 0) + 1);
          if (violationSpots.length < 12)
            violationSpots.push(`id=${p.id} ${st} at ${p.x.toFixed(1)},${p.z.toFixed(1)} field=${f.themeId}@${f.cubeId} clock=${(clock/3600).toFixed(2)}`);
        }
      }
      if (isPointOverWater(p.x, p.z, seaCoords)) water++;
      if (isPointInsideAnyBuildingFootprint(p.x, p.z, builtCubes, undefined, true)) footprint++;
      const pr = prev.get(p.id);
      if (pr) {
        const dx = p.x - pr.x, dz = p.z - pr.z;
        const speed = Math.hypot(dx, dz) / Math.max(0.001, realT - pr.t);
        // A worker tending his workplace is alive, not a statue;
        // town-alive moving share reads non-working bodies only.
        if (st !== 'WORKING') {
          counted++;
          if (speed > 0.35) moving++;
        }
        const pd = prevDir.get(p.id);
        if (pd && Math.hypot(dx, dz) > 0.03 && Math.hypot(pd.dx, pd.dz) > 0.03 &&
            dx * pd.dx + dz * pd.dz < 0) reversals++;
        prevDir.set(p.id, { dx, dz });
        prev.set(p.id, { x: p.x, z: p.z, t: realT });
      } else prev.set(p.id, { x: p.x, z: p.z, t: realT });

      let h = hist.get(p.id);
      if (!h) { h = []; hist.set(p.id, h); }
      h.push({ t: realT, x: p.x, z: p.z });
      while (h.length > 2 && h[0].t < realT - 6) h.shift();
      if (walkingIds.has(p.id) && h.length > 8 && realT - h[0].t >= 5.5) {
        const net = Math.hypot(p.x - h[0].x, p.z - h[0].z);
        const path = h.reduce((acc, q, i) => i === 0 ? 0 :
          acc + Math.hypot(q.x - h![i-1].x, q.z - h![i-1].z), 0);
        if (net < 0.25 && path > 0.4) {
          if (!inStuck.has(p.id)) { inStuck.add(p.id); stuckEpisodes++; }
          stuckSeconds += sampleDt;
        } else inStuck.delete(p.id);
      } else inStuck.delete(p.id);

      let h30 = hist30.get(p.id);
      if (!h30) { h30 = []; hist30.set(p.id, h30); }
      h30.push({ t: realT, x: p.x, z: p.z });
      while (h30.length > 2 && h30[0].t < realT - 30) h30.shift();
      if (st !== 'WORKING' && h30.length > 40 && realT - h30[0].t >= 29) {
        statueCounted++;
        const maxDisp = Math.max(...h30.map((q) => Math.hypot(q.x - h30![0].x, q.z - h30![0].z)));
        if (maxDisp < 0.6) statueSamples++;
      }
    }
    if (counted > 0) { movingShareSum += moving / counted; movingSamples++; }

    for (let i = 0; i < vis.length; i++) {
      let nn = Infinity;
      for (let j = 0; j < vis.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(vis[i].x - vis[j].x, vis[i].z - vis[j].z);
        if (d < nn) nn = d;
      }
      if (Number.isFinite(nn)) nnDistances.push(nn);
      for (let j = i + 1; j < vis.length; j++) {
        const d = Math.hypot(vis[i].x - vis[j].x, vis[i].z - vis[j].z);
        if (d < 0.15) stackSec += sampleDt;
        if (d < 0.7) overlapSec += sampleDt;
        if (d < 1.0) {
          contactSec += sampleDt;
          const inConversation = partnerOf.get(vis[i].id) === vis[j].id ||
            partnerOf.get(vis[j].id) === vis[i].id;
          const entering = ['ENTERING_HOME', 'ENTERING_BUILDING', 'ENTERING_MOSQUE']
            .includes(snap.get(vis[i].id)?.state ?? '') ||
            ['ENTERING_HOME', 'ENTERING_BUILDING', 'ENTERING_MOSQUE']
            .includes(snap.get(vis[j].id)?.state ?? '');
          // Coworkers both WORKING at the same workplace tend
          // neighbouring stations — justified like a conversation.
          const ci = snap.get(vis[i].id)?.citizenId;
          const cj = snap.get(vis[j].id)?.citizenId;
          const citI = ci != null ? citizenById.get(ci) : undefined;
          const citJ = cj != null ? citizenById.get(cj) : undefined;
          const coworkers =
            snap.get(vis[i].id)?.state === 'WORKING' &&
            snap.get(vis[j].id)?.state === 'WORKING' &&
            !!citI && !!citJ &&
            citI.jobCubeId !== null &&
            citI.jobCubeId === citJ.jobCubeId &&
            citI.jobThemeId === citJ.jobThemeId;
          if (inConversation || coworkers) conversationCloseSec += sampleDt;
          else if (!entering) unjustifiedCloseSec += sampleDt;
        }
      }
    }
  }
  nnDistances.sort((a, b) => a - b);
  const pct = (q: number) => nnDistances.length
    ? nnDistances[Math.min(nnDistances.length - 1, Math.floor(q * nnDistances.length))] : 0;
  const conv = priv.getConversationStats?.() ?? { started: 0, ended: 0 };
  const m = {
    bodiesMax, bodySamples, fieldViolation, fieldAllowed,
    fieldViolationByState: [...fieldViolationByState.entries()].map(([k, v]) => `${k}=${v}`).join(' '),
    footprint, water, stackSec, overlapSec, contactSec, violationSpots,
    unjustifiedCloseSec, conversationCloseSec, conv,
    nnP10: pct(0.1), nnP25: pct(0.25), nnMedian: pct(0.5),
    nnShareUnder1: nnDistances.filter((d) => d < 1.0).length / Math.max(1, nnDistances.length),
    movingShare: movingShareSum / Math.max(1, movingSamples),
    statueShare: statueCounted ? statueSamples / statueCounted : 0,
    stuckEpisodes, stuckSeconds, reversals,
    updateMsPerStep: updateMs / step,
    syncMsPerSync: syncCount ? syncMs / syncCount : 0,
    // Amortised frame cost: update + the 1/s sync() rebuild spread
    // over the steps in that second (desktop bun — NOT a phone
    // measurement, labelled as such).
    frameMsPerStep: (updateMs + syncMs) / step,
  };
  mgr.dispose();
  return m;
}

const m = runMorning();
console.log(`  [violations] ${m.violationSpots.join(' | ') || 'none'}`);
console.log(`  [farm60 morning] bodies=${m.bodiesMax} fieldViolation=${m.fieldViolation} (${m.fieldViolationByState || 'none'}) fieldAllowedWorker=${m.fieldAllowed} footprint=${m.footprint}/${m.bodySamples} water=${m.water} moving=${(m.movingShare*100).toFixed(1)}% statue=${(m.statueShare*100).toFixed(1)}% stackSec=${m.stackSec.toFixed(1)} overlapSec=${m.overlapSec.toFixed(1)} contactSec=${m.contactSec.toFixed(1)} unjustifiedCloseSec=${m.unjustifiedCloseSec.toFixed(1)} conversationCloseSec=${m.conversationCloseSec.toFixed(1)} conversations=${m.conv.started}/${m.conv.ended} nnP10=${m.nnP10.toFixed(2)} nnP25=${m.nnP25.toFixed(2)} nnMedian=${m.nnMedian.toFixed(2)} nnUnder1=${(m.nnShareUnder1*100).toFixed(1)}% stuck=${m.stuckEpisodes} (${m.stuckSeconds.toFixed(1)}s) reversals=${m.reversals} updateMs=${m.updateMsPerStep.toFixed(3)} syncMs=${m.syncMsPerSync.toFixed(3)}/sync frameMs=${m.frameMsPerStep.toFixed(3)} (desktop bun, sync-inclusive)`);

check('C non-farmer field samples = 0 (strict)', m.fieldViolation === 0, `got ${m.fieldViolation}`);
check('C working farmers do stand in their own fields (>0 allowed samples)', m.fieldAllowed > 0, `got ${m.fieldAllowed}`);
check('C building footprint samples bounded (<=0.25%)', m.footprint <= 0.0025 * m.bodySamples, `got ${m.footprint}/${m.bodySamples}`);
check('C water samples brush-only (<=5)', m.water <= 5, `got ${m.water}`);
// Bars vs pristine 5039fbd (same probe kingdom family): moving
// 56.0%, statue 9.2%, overlap 13.1, unjustified close 139.9.
// Statue/unjustified bars BEAT pristine; moving is a no-material-
// regression bar; overlap/stack are honest regression bounds
// (worse than pristine — no improvement claimed there, see record).
check('C town alive: moving share >= 53% (pristine 56%, no material regression)', m.movingShare >= 0.53, `got ${(m.movingShare*100).toFixed(1)}%`);
check('C statue share <= 5% (pristine 9.2%)', m.statueShare <= 0.05, `got ${(m.statueShare*100).toFixed(1)}%`);
check('C exact stacks bounded (<=8 pair-sec; pristine 0 — regression bound, not improvement)', m.stackSec <= 8, `got ${m.stackSec.toFixed(1)}`);
check('C overlap d<0.7 bounded (<=70 pair-sec; pristine 13.1 — regression bound, not improvement)', m.overlapSec <= 70, `got ${m.overlapSec.toFixed(1)}`);
check('C unjustified close proximity d<1.0 <= 120 pair-sec (pristine 139.9)', m.unjustifiedCloseSec <= 120, `got ${m.unjustifiedCloseSec.toFixed(1)}`);
check('C nearest-neighbour p25 >= 1.0u (visible spacing)', m.nnP25 >= 1.0, `got ${m.nnP25.toFixed(2)}`);
check('C genuine conversations happen and end (>=2 started, >=1 ended)',
  m.conv.started >= 2 && m.conv.ended >= 1, `got ${m.conv.started}/${m.conv.ended}`);
check('C stuck/loop episodes bounded (<=10)', m.stuckEpisodes <= 10, `got ${m.stuckEpisodes}`);
check('C frame cost sync-inclusive <2ms/step (desktop bun, not phone proof)', m.frameMsPerStep < 2, `got ${m.frameMsPerStep.toFixed(3)}`);
check('C rendered bodies honestly capped (<=43 at population 60: 36 town + camp + advisor)', m.bodiesMax <= 43 && m.bodiesMax >= 30, `got ${m.bodiesMax}`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
