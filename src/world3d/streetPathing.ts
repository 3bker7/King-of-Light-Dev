import { GRID_SIZE, THEMES } from '../game/constants';
import type { Cube, ThemeId } from '../game/types';
import {
  type AnchorPoint,
  type FootprintRect,
  getBuildingAnchors,
  getBuildingFootprintRect,
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
  WALKABLE_FIELD_THEMES,
} from './anchors';
import { CELL_SIZE, cellToWorldCenter, worldToCell } from './worldMath';

export interface GridCoord {
  row: number;
  col: number;
}

export interface StreetGrid {
  /** blocked[row * GRID_SIZE + col] === true means transit through this cell is forbidden */
  blocked: Uint8Array;
  cubes: Cube[];
  seaCoords: AnchorPoint[];
  /**
   * Door-jam/corridor fix (owner rule, 2026-12-05): pinchCells[idx] === 1
   * means the cell's centre is NOT a lawful passage — the free span
   * there fits less than two citizens side by side (see
   * MIN_CORRIDOR_FREE_WIDTH), so corridor-respecting routing treats
   * the cell like a building and goes around. Purely additive: the
   * blocked map (and every game-logic caller) is unchanged.
   */
  pinchCells: Uint8Array;
  /** Solid obstacle rectangles (building footprints + sea cells), each expanded by CITIZEN_BODY_RADIUS — spans are measured for a citizen's centre against these. */
  obstacleRects: FootprintRect[];
}

/**
 * THE FREE WALKING SPACE RULE (owner, 2026-12-05): «مساحه مجانية
 * للمشي بتتسع لدخول شخصين بجانب بعض» — a walkable corridor must fit
 * TWO citizens side by side plus a passing margin; anything narrower
 * is not a passage. Derived from the live citizen rig in
 * peopleAgents.ts: the widest body part is the dress cone, bottom
 * radius 0.46 (diameter 0.92), and two citizens pass with their
 * centres at the separation personal radius 1.05 — so the raw
 * wall-to-wall width a two-abreast passage needs is
 * 1.05 + 2 x 0.46 = 1.97, stated as 2.0.
 *
 * Measurement is body-aware: spans are computed for a citizen's
 * CENTRE against footprints EXPANDED by the body radius, so the
 * centre-span a passage must offer is exactly the passing centre
 * distance (1.05). Expansion is what closes the diagonal slits a
 * zero-width ray would thread — at the duplex house cell the two
 * half houses leave 0.3/0.5-unit gaps whose expanded footprints
 * overlap, sealing the centre completely.
 */
export const CITIZEN_BODY_RADIUS = 0.46;
export const CITIZEN_PASSING_CENTRE_DISTANCE = 1.05;
export const MIN_CORRIDOR_FREE_WIDTH = 2.0;

/**
 * Free centre-span through (x, z) along one axis: the length of the
 * interval a citizen's centre can occupy on the line through the
 * point, bounded by the expanded obstacle rects crossing that line.
 * 0 when the point itself sits inside an expanded rect. Each side
 * is capped at the passing centre distance — enough to decide the
 * corridor rule exactly.
 */
function axisCentreSpan(
  rects: FootprintRect[],
  x: number,
  z: number,
  axis: 'x' | 'z'
): number {
  const pos = axis === 'x' ? x : z;
  const fixed = axis === 'x' ? z : x;
  let lo = -Infinity;
  let hi = Infinity;
  for (const r of rects) {
    const crossMin = axis === 'x' ? r.minZ : r.minX;
    const crossMax = axis === 'x' ? r.maxZ : r.maxX;
    if (fixed < crossMin || fixed > crossMax) continue;
    const aMin = axis === 'x' ? r.minX : r.minZ;
    const aMax = axis === 'x' ? r.maxX : r.maxZ;
    if (aMin < pos && pos < aMax) return 0;
    if (aMax <= pos && aMax > lo) lo = aMax;
    if (aMin >= pos && aMin < hi) hi = aMin;
  }
  const cap = CITIZEN_PASSING_CENTRE_DISTANCE;
  const west = lo === -Infinity ? cap : Math.min(cap, pos - lo);
  const east = hi === Infinity ? cap : Math.min(cap, hi - pos);
  return west + east;
}

/**
 * Free centre-spans through a point along both axes. A point is a
 * lawful standing/transit point when at least one axis offers the
 * two-abreast centre span (CITIZEN_PASSING_CENTRE_DISTANCE).
 */
export function freeSpansAt(
  grid: StreetGrid,
  x: number,
  z: number
): { x: number; z: number; max: number } {
  const spanX = axisCentreSpan(grid.obstacleRects, x, z, 'x');
  const spanZ = axisCentreSpan(grid.obstacleRects, x, z, 'z');
  return { x: spanX, z: spanZ, max: Math.max(spanX, spanZ) };
}

/**
 * True when a point is inside a corridor pinch: NEITHER axis offers
 * a two-abreast centre span, so no citizen may stand or pass there.
 */
export function isCorridorPinchPoint(
  grid: StreetGrid,
  x: number,
  z: number
): boolean {
  return freeSpansAt(grid, x, z).max < CITIZEN_PASSING_CENTRE_DISTANCE;
}

export interface StreetPathResult {
  reachable: boolean;
  /** Ordered world-space waypoints along free cell centers ending at the anchor (or nearest free cell if unreachable) */
  waypoints: AnchorPoint[];
  /** Intermediate free grid cells visited by the A* path */
  cellPath: GridCoord[];
}

const CARDINAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * Element 2.1: A cell is BLOCKED for transit if:
 * - it is not owned by the player,
 * - it is a sea cell (water is never walkable),
 * - it holds a full-footprint building EXCEPT walkable fields (farm, wheat_farm, orchard, pasture, forest).
 * Half-footprint cells remain walkable along their orthogonal center street lanes.
 */
export function isCellBlockedForTransit(cube: Cube | undefined): boolean {
  if (!cube || cube.owner !== 'player') return true;
  if (cube.themeId === 'sea' || cube.secondThemeId === 'sea') return true;
  if (cube.themeId !== null) {
    const def = THEMES[cube.themeId];
    if (def.footprint === 'full' && !WALKABLE_FIELD_THEMES.has(cube.themeId)) {
      return true;
    }
  }
  return false;
}

export function buildStreetGrid(
  cubes: Cube[],
  seaCoords: AnchorPoint[]
): StreetGrid {
  const blocked = new Uint8Array(GRID_SIZE * GRID_SIZE);
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (isCellBlockedForTransit(c)) {
      blocked[c.row * GRID_SIZE + c.col] = 1;
    }
  }
  // Corridor measurement: solid obstacles are building footprints
  // (walkable fields are open ground, never obstacles) and sea
  // cells (a full cell of water). A walkable cell whose centre has
  // no two-abreast span on either axis is a pinch cell — e.g. the
  // duplex house cell, where two half houses leave a ~0.3-unit slit
  // at the centre that street paths used to thread, jamming citizens
  // between the houses (owner screenshot, 2026-12-05).
  const pad = CITIZEN_BODY_RADIUS;
  const obstacleRects: FootprintRect[] = [];
  for (const c of cubes) {
    const cc = cellToWorldCenter(c.row, c.col);
    if (c.themeId === 'sea' || c.secondThemeId === 'sea') {
      obstacleRects.push({
        minX: cc.x - CELL_SIZE / 2 - pad,
        maxX: cc.x + CELL_SIZE / 2 + pad,
        minZ: cc.z - CELL_SIZE / 2 - pad,
        maxZ: cc.z + CELL_SIZE / 2 + pad,
      });
      continue;
    }
    if (c.themeId !== null && !WALKABLE_FIELD_THEMES.has(c.themeId)) {
      const r = getBuildingFootprintRect(
        c.themeId,
        THEMES[c.themeId].footprint,
        0,
        cc
      );
      obstacleRects.push({
        minX: r.minX - pad,
        maxX: r.maxX + pad,
        minZ: r.minZ - pad,
        maxZ: r.maxZ + pad,
      });
    }
    if (
      c.secondThemeId !== null &&
      c.secondThemeId !== undefined &&
      !WALKABLE_FIELD_THEMES.has(c.secondThemeId)
    ) {
      const r = getBuildingFootprintRect(
        c.secondThemeId,
        THEMES[c.secondThemeId].footprint,
        1,
        cc
      );
      obstacleRects.push({
        minX: r.minX - pad,
        maxX: r.maxX + pad,
        minZ: r.minZ - pad,
        maxZ: r.maxZ + pad,
      });
    }
  }
  const grid: StreetGrid = {
    blocked,
    cubes,
    seaCoords,
    pinchCells: new Uint8Array(GRID_SIZE * GRID_SIZE),
    obstacleRects,
  };
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    const idx = c.row * GRID_SIZE + c.col;
    if (blocked[idx] === 1) continue;
    const cc = cellToWorldCenter(c.row, c.col);
    if (isCorridorPinchPoint(grid, cc.x, cc.z)) {
      grid.pinchCells[idx] = 1;
    }
  }
  return grid;
}

export function isCellWalkable(
  grid: StreetGrid,
  row: number,
  col: number
): boolean {
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return false;
  return grid.blocked[row * GRID_SIZE + col] === 0;
}

/**
 * Finds the best walkable cell for a world point (if the point sits on the doorstep margin
 * of a blocked full-building cell, picks the adjacent walkable cell on that side).
 */
export function findWalkableCellForPoint(
  grid: StreetGrid,
  x: number,
  z: number,
  preferredOffset?: { dRow: number; dCol: number }
): GridCoord | null {
  const cell = worldToCell(x, z);
  if (cell && isCellWalkable(grid, cell.row, cell.col)) {
    return { row: cell.row, col: cell.col };
  }

  if (cell && preferredOffset) {
    const pr = cell.row + preferredOffset.dRow;
    const pc = cell.col + preferredOffset.dCol;
    if (isCellWalkable(grid, pr, pc)) {
      return { row: pr, col: pc };
    }
  }

  // Try orthogonal neighbors of the containing cell first (nearest to point)
  if (cell) {
    let bestNeighbor: GridCoord | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < CARDINAL_DIRS.length; i++) {
      const nr = cell.row + CARDINAL_DIRS[i][0];
      const nc = cell.col + CARDINAL_DIRS[i][1];
      if (!isCellWalkable(grid, nr, nc)) continue;
      const center = cellToWorldCenter(nr, nc);
      const d = Math.hypot(center.x - x, center.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestNeighbor = { row: nr, col: nc };
      }
    }
    if (bestNeighbor) return bestNeighbor;
  }

  return null;
}

/**
 * Checks whether a straight line segment (ax, az) -> (bx, bz) stays clear of:
 * - all sea cells / water planes,
 * - all blocked full-building cells (except an optional doorstep cell margin outside its footprint),
 * - all building footprint rectangles (except allowed field interiors).
 */
export function isSegmentClear(
  grid: StreetGrid,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  allowedDoorstepCubeId?: number,
  allowedFieldCubeId?: number
): boolean {
  const dist = Math.hypot(bx - ax, bz - az);
  if (dist < 0.05) return true;
  const steps = Math.max(4, Math.ceil(dist / 0.85));

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const pz = az + (bz - az) * t;

    if (isPointOverWater(px, pz, grid.seaCoords)) {
      return false;
    }

    const cell = worldToCell(px, pz);
    if (!cell) return false;
    const cube = grid.cubes[cell.id];
    if (!cube || cube.owner !== 'player') return false;
    if (cube.themeId === 'sea' || cube.secondThemeId === 'sea') return false;

    if (grid.blocked[cell.id] === 1 && cell.id !== allowedDoorstepCubeId) {
      return false;
    }

    if (
      isPointInsideAnyBuildingFootprint(
        px,
        pz,
        grid.cubes,
        allowedFieldCubeId,
        true
      )
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Element 2.2 & 2.5: 4-connected A* over the 12x12 grid.
 * Never enters a sea cell or a blocked full-building cell.
 * Returns free cell-center waypoints followed by the final approach to destAnchor,
 * or routes to the nearest reachable free cell if isolated (reachable = false).
 */
export function computeStreetPath(
  grid: StreetGrid,
  fromX: number,
  fromZ: number,
  destAnchor: AnchorPoint,
  options?: {
    destCubeId?: number;
    destThemeId?: ThemeId | null;
    destApproachOffset?: { dRow: number; dCol: number };
    originApproachOffset?: { dRow: number; dCol: number };
    /**
     * Door-jam/corridor fix (owner rule, 2026-12-05): when true, the
     * A* may not transit pinch cells (free span under two citizens
     * abreast) and their centres never become waypoints — routing
     * goes around, exactly as it goes around water and buildings.
     * The start and goal cells are exempt as endpoints (a citizen may
     * stand at his own door inside such a cell). OPT-IN: only the
     * visual movement layer passes it, so game-logic callers
     * (arrivalCamp reachability) keep byte-identical behaviour.
     */
    respectCorridors?: boolean;
  }
): StreetPathResult {
  const respectCorridors = options?.respectCorridors === true;
  const startCell = findWalkableCellForPoint(
    grid,
    fromX,
    fromZ,
    options?.originApproachOffset
  );

  // If the agent somehow started on an isolated blocked cell with no walkable neighbor, stay put & wait
  if (!startCell) {
    return { reachable: false, waypoints: [], cellPath: [] };
  }

  const destCell = findWalkableCellForPoint(
    grid,
    destAnchor.x,
    destAnchor.z,
    options?.destApproachOffset
  );

  const destCubeId = options?.destCubeId;
  const isFieldDest =
    options?.destThemeId != null && WALKABLE_FIELD_THEMES.has(options.destThemeId);
  const allowedFieldCubeId = isFieldDest ? destCubeId : undefined;
  const allowedDoorstepCubeId =
    options?.destThemeId && options.destThemeId !== 'sea' ? destCubeId : undefined;

  // Run 4-connected A* from startCell to destCell (or full flood if destCell is null)
  const total = GRID_SIZE * GRID_SIZE;
  const startIdx = startCell.row * GRID_SIZE + startCell.col;
  const goalIdx = destCell ? destCell.row * GRID_SIZE + destCell.col : -1;

  const gScore = new Float32Array(total);
  const fScore = new Float32Array(total);
  const cameFrom = new Int16Array(total);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const heuristic = (r: number, c: number) =>
    destCell ? Math.abs(r - destCell.row) + Math.abs(c - destCell.col) : 0;

  // One A* pass. banPinch = the corridor rule is enforced on this
  // pass (pinch cells are not passages). Returns whether the goal
  // was reached and the closest popped cell (the fallback anchor).
  const runSearch = (
    banPinch: boolean
  ): { reachedGoal: boolean; bestFallbackIdx: number } => {
    gScore.fill(Infinity);
    fScore.fill(Infinity);
    cameFrom.fill(-1);
    closed.fill(0);
    inOpen.fill(0);

    gScore[startIdx] = 0;
    fScore[startIdx] = heuristic(startCell.row, startCell.col);
    const openList: number[] = [startIdx];
    inOpen[startIdx] = 1;

    let reachedGoal = false;
    let bestFallbackIdx = startIdx;
    let bestFallbackDist = Infinity;

    while (openList.length > 0) {
      // Find lowest fScore in openList (12x12 -> max 144 nodes, linear scan is < 1 microsecond)
      let bestPos = 0;
      let bestF = fScore[openList[0]];
      for (let i = 1; i < openList.length; i++) {
        const f = fScore[openList[i]];
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }

      const current = openList[bestPos];
      openList[bestPos] = openList[openList.length - 1];
      openList.pop();
      inOpen[current] = 0;
      closed[current] = 1;

      const cr = Math.floor(current / GRID_SIZE);
      const cc = current % GRID_SIZE;
      const cWorld = cellToWorldCenter(cr, cc);
      const dToDest = Math.hypot(cWorld.x - destAnchor.x, cWorld.z - destAnchor.z);
      if (dToDest < bestFallbackDist) {
        bestFallbackDist = dToDest;
        bestFallbackIdx = current;
      }

      if (current === goalIdx) {
        reachedGoal = true;
        break;
      }

      for (let d = 0; d < CARDINAL_DIRS.length; d++) {
        const nr = cr + CARDINAL_DIRS[d][0];
        const nc = cc + CARDINAL_DIRS[d][1];
        if (!isCellWalkable(grid, nr, nc)) continue;
        const nIdx = nr * GRID_SIZE + nc;
        if (closed[nIdx]) continue;
        // Corridor rule: a pinch cell is not a passage — never expand
        // into one (the goal cell is exempt: a destination door may
        // stand inside one, reached from its lawful side).
        if (
          banPinch &&
          nIdx !== goalIdx &&
          grid.pinchCells[nIdx] === 1
        ) {
          continue;
        }

        const tentativeG = gScore[current] + 1;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = current;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + heuristic(nr, nc);
          if (!inOpen[nIdx]) {
            openList.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }
    return { reachedGoal, bestFallbackIdx };
  };

  // Two-pass law: the corridor rule governs whenever a lawful route
  // exists; when none does, the no-disappear law outranks it — a
  // citizen squeezes through a narrow gap rather than never arriving
  // (the pre-fix behaviour, kept as the last resort only).
  let activeBan = respectCorridors;
  let search = runSearch(activeBan);
  if (respectCorridors && !search.reachedGoal) {
    activeBan = false;
    search = runSearch(false);
  }
  const reachedGoal = search.reachedGoal;
  const bestFallbackIdx = search.bestFallbackIdx;

  const reconstructCells = (endIdx: number): GridCoord[] => {
    const cells: GridCoord[] = [];
    let cur = endIdx;
    let safety = 0;
    while (cur !== -1 && safety < 200) {
      safety += 1;
      cells.push({ row: Math.floor(cur / GRID_SIZE), col: cur % GRID_SIZE });
      cur = cameFrom[cur];
    }
    cells.reverse();
    return cells;
  };

  // Helper: connect (ax, az) -> (bx, bz) safely without clipping building corners (uses L-shaped sidewalk corner if diagonal clips)
  const appendSafeTransition = (
    out: AnchorPoint[],
    ax: number,
    az: number,
    bx: number,
    bz: number,
    allowDoorCubeId?: number,
    allowFieldCubeId?: number
  ) => {
    if (Math.hypot(bx - ax, bz - az) < 0.25) return;
    if (isSegmentClear(grid, ax, az, bx, bz, allowDoorCubeId, allowFieldCubeId)) {
      out.push({ x: bx, z: bz });
      return;
    }
    // Try both axis-aligned L-corners (x-first vs z-first) along the cell street lanes
    const corner1: AnchorPoint = { x: bx, z: az };
    if (
      isSegmentClear(grid, ax, az, corner1.x, corner1.z, allowDoorCubeId, allowFieldCubeId) &&
      isSegmentClear(grid, corner1.x, corner1.z, bx, bz, allowDoorCubeId, allowFieldCubeId)
    ) {
      out.push(corner1, { x: bx, z: bz });
      return;
    }
    const corner2: AnchorPoint = { x: ax, z: bz };
    if (
      isSegmentClear(grid, ax, az, corner2.x, corner2.z, allowDoorCubeId, allowFieldCubeId) &&
      isSegmentClear(grid, corner2.x, corner2.z, bx, bz, allowDoorCubeId, allowFieldCubeId)
    ) {
      out.push(corner2, { x: bx, z: bz });
      return;
    }
    // Fallback via start cell's orthogonal center lane if available
    out.push({ x: bx, z: bz });
  };

  // Element 2.5: Unreachable destination -> walk to nearest reachable free cell center, then wait
  if (!reachedGoal || !destCell) {
    const fallbackCells = reconstructCells(bestFallbackIdx);
    const waypoints: AnchorPoint[] = [];
    let curX = fromX;
    let curZ = fromZ;
    let firstKept = true;
    for (let i = 0; i < fallbackCells.length; i++) {
      const c = fallbackCells[i];
      // Corridor rule: the no-disappear fallback waits at the
      // nearest lawful point OUTSIDE a corridor — a pinch centre
      // (possibly the citizen's own start cell) is skipped, never
      // parked on.
      if (
        activeBan &&
        grid.pinchCells[c.row * GRID_SIZE + c.col] === 1
      ) {
        continue;
      }
      const center = cellToWorldCenter(c.row, c.col);
      if (firstKept) {
        firstKept = false;
        if (Math.hypot(center.x - curX, center.z - curZ) < 0.7) {
          continue;
        }
        appendSafeTransition(waypoints, curX, curZ, center.x, center.z);
      } else {
        waypoints.push(center);
      }
      curX = center.x;
      curZ = center.z;
    }
    return {
      reachable: false,
      waypoints,
      cellPath: fallbackCells,
    };
  }

  const cellPath = reconstructCells(goalIdx);

  // Element 2.2: If origin and destination are in the same or adjacent cells AND the direct segment
  // is strictly clear of water and building footprints, go straight to the anchor.
  // Corridor rule: never take the straight shortcut across a pinch
  // cell — a segment can be footprint-clear yet thread a sub-two-
  // abreast slit (the duplex centre), so the bridged path below
  // decides instead. A citizen already standing AT his anchor
  // (distance under the arrival radius) traverses no corridor at
  // all — the shortcut is his arrival, and skipping it would leave
  // him with an empty path and no resolution.
  if (
    cellPath.length <= 2 &&
    !(
      activeBan &&
      Math.hypot(destAnchor.x - fromX, destAnchor.z - fromZ) > 0.35 &&
      (grid.pinchCells[startIdx] === 1 || grid.pinchCells[goalIdx] === 1)
    )
  ) {
    const startCellNow = worldToCell(fromX, fromZ);
    const sameOrAdj =
      startCellNow !== null &&
      Math.abs(startCellNow.row - destCell.row) +
        Math.abs(startCellNow.col - destCell.col) <=
        1;
    if (
      sameOrAdj &&
      isSegmentClear(
        grid,
        fromX,
        fromZ,
        destAnchor.x,
        destAnchor.z,
        allowedDoorstepCubeId,
        allowedFieldCubeId
      )
    ) {
      return {
        reachable: true,
        waypoints: [{ x: destAnchor.x, z: destAnchor.z }],
        cellPath,
      };
    }
  }

  // Convert free A* cell path into cell-center waypoints (with L-corner sidewalk transitions at both ends)
  const waypoints: AnchorPoint[] = [];
  let curX = fromX;
  let curZ = fromZ;

  // Determine if origin is standing at a full-building doorstep margin so its exit step is allowed
  const originCellNow = worldToCell(fromX, fromZ);
  const originCubeId = originCellNow ? originCellNow.id : undefined;

  let firstKept = true;
  for (let i = 0; i < cellPath.length; i++) {
    const c = cellPath[i];
    // Corridor rule: a pinch cell's centre is never a waypoint —
    // the neighbouring kept centres bridge around it through
    // appendSafeTransition / the final approach instead. Only the
    // start or goal cell of a path can be a pinch cell (the A* never
    // transits one), so kept centres stay mutually adjacent.
    if (
      activeBan &&
      grid.pinchCells[c.row * GRID_SIZE + c.col] === 1
    ) {
      continue;
    }
    const center = cellToWorldCenter(c.row, c.col);
    if (firstKept) {
      firstKept = false;
      if (Math.hypot(center.x - curX, center.z - curZ) < 0.35) {
        continue;
      }
      appendSafeTransition(waypoints, curX, curZ, center.x, center.z, originCubeId, originCubeId);
    } else {
      waypoints.push(center);
    }
    curX = center.x;
    curZ = center.z;
  }

  // Final approach segment from last free cell center to the destination anchor
  if (Math.hypot(destAnchor.x - curX, destAnchor.z - curZ) > 0.25) {
    appendSafeTransition(
      waypoints,
      curX,
      curZ,
      destAnchor.x,
      destAnchor.z,
      allowedDoorstepCubeId,
      allowedFieldCubeId
    );
  }

  return {
    reachable: true,
    waypoints,
    cellPath,
  };
}

/**
 * Citizen-life fix (owner, 2026-12-05): «مش تخلي الشخصيات تمشي ورا بعض
 * رايحه جايه» — computeStreetPath returns CELL-CENTER waypoints, so
 * every citizen walking the same origin/destination pair traced the
 * exact same polyline: a single-file queue on rails. This shifts the
 * INTERMEDIATE waypoints sideways by one citizen's constant lane
 * offset (his own place in the street, fixed per citizen), never the
 * final waypoint — a doorstep anchor is a point, not a lane. Both
 * segments adjacent to a shifted point are re-validated with
 * isSegmentClear (the destination's doorstep allowance applies only
 * to the final approach leg); a point whose shifted position would
 * clip water or a building footprint keeps its original position.
 * The route stays the same fixed street route — no pathfinding was
 * added; only the cloning of the walking line is removed.
 */
export function offsetStreetWaypoints(
  grid: StreetGrid,
  waypoints: AnchorPoint[],
  laneOffset: number,
  origin: AnchorPoint,
  destCubeId?: number
): AnchorPoint[] {
  if (!Number.isFinite(laneOffset) || Math.abs(laneOffset) < 0.05) {
    return waypoints;
  }
  if (waypoints.length < 2) return waypoints;
  const out: AnchorPoint[] = [];
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    if (i === waypoints.length - 1) {
      out.push(wp);
      break;
    }
    const prev = i === 0 ? origin : out[i - 1];
    const next = waypoints[i + 1];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) {
      out.push(wp);
      continue;
    }
    const cand: AnchorPoint = {
      x: wp.x + (-dz / len) * laneOffset,
      z: wp.z + (dx / len) * laneOffset,
    };
    const isFinalLeg = i === waypoints.length - 2;
    // Crowding fix: endpoint law — segment sampling never checked
    // the lane-offset waypoint itself, so a walking line could be
    // routed through a building footprint / over water.
    const endpointLawful =
      !isPointOverWater(cand.x, cand.z, grid.seaCoords) &&
      !isPointInsideAnyBuildingFootprint(cand.x, cand.z, grid.cubes, undefined, true);
    const okIn = endpointLawful && isSegmentClear(grid, prev.x, prev.z, cand.x, cand.z);
    const okOut = isSegmentClear(
      grid,
      cand.x,
      cand.z,
      next.x,
      next.z,
      isFinalLeg ? destCubeId : undefined
    );
    out.push(okIn && okOut ? cand : wp);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Citizen-life round 2, Part 3 (owner, 2026-12-05): guaranteed
// passable clearance — «بين كل مبني وكل ارض مساحه فراغ مجانا اي حد
// يعدي منها عشان الشخصيات بتتلخبط وبترجع تاني... او بتختفي».
//
// The movement layer's walkable cells ARE the clearance: a building
// only ever occupies its own cell, and the cells around it stay
// transit-free unless another building takes them. What was missing
// was (a) an AUDIT proving every door can reach every other door
// over those cells, and (b) a placement VALIDATOR refusing a new
// building that would seal a passage or strand a door. Both live
// here, on the movement layer's own primitives (buildStreetGrid /
// findWalkableCellForPoint — the same cells citizens actually walk).
// ---------------------------------------------------------------------------

export interface BuildingDoor {
  cubeId: number;
  themeId: ThemeId;
  slot: 0 | 1;
  doorstep: AnchorPoint;
  approachOffset: { dRow: number; dCol: number };
  /** The walkable cell a citizen stands in to use this door (null = stranded). */
  cell: GridCoord | null;
}

/** Every player building's door, with the walkable cell that serves it. */
export function collectBuildingDoors(
  cubes: Cube[],
  seaCoords: AnchorPoint[],
  grid?: StreetGrid
): BuildingDoor[] {
  const g = grid ?? buildStreetGrid(cubes, seaCoords);
  const doors: BuildingDoor[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const slotThemes: Array<{ slot: 0 | 1; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const { slot, themeId } of slotThemes) {
      if (!themeId || themeId === 'sea') continue;
      const def = THEMES[themeId];
      const center = cellToWorldCenter(cube.row, cube.col);
      const anchors = getBuildingAnchors(themeId, def.footprint, slot, center, {
        cubes,
        seaCoords,
        row: cube.row,
        col: cube.col,
      });
      doors.push({
        cubeId: cube.id,
        themeId,
        slot,
        doorstep: anchors.doorstep,
        approachOffset: anchors.approachOffset,
        cell: findWalkableCellForPoint(
          g,
          anchors.doorstep.x,
          anchors.doorstep.z,
          anchors.approachOffset
        ),
      });
    }
  }
  return doors;
}

export interface DoorReachabilityAudit {
  doors: BuildingDoor[];
  /** Doors whose cell is missing or outside the main component. */
  unreachable: BuildingDoor[];
  components: number;
  mainComponentSize: number;
}

/**
 * BFS over walkable cells: the main component is the palace door's
 * component (the town's heart; the largest component when no palace
 * door resolves). Every door outside it is a door a citizen can
 * never walk to — the audit names them.
 */
export function auditDoorReachability(
  cubes: Cube[],
  seaCoords: AnchorPoint[]
): DoorReachabilityAudit {
  const grid = buildStreetGrid(cubes, seaCoords);
  const doors = collectBuildingDoors(cubes, seaCoords, grid);
  const comp = new Int32Array(GRID_SIZE * GRID_SIZE).fill(-1);
  const sizes: number[] = [];
  let compCount = 0;
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!isCellWalkable(grid, row, col)) continue;
      if (comp[row * GRID_SIZE + col] !== -1) continue;
      const id = compCount++;
      let size = 0;
      const queue: GridCoord[] = [{ row, col }];
      comp[row * GRID_SIZE + col] = id;
      while (queue.length > 0) {
        const cur = queue.pop()!;
        size++;
        for (const [dr, dc] of CARDINAL_DIRS) {
          const nr = cur.row + dr;
          const nc = cur.col + dc;
          if (!isCellWalkable(grid, nr, nc)) continue;
          if (comp[nr * GRID_SIZE + nc] !== -1) continue;
          comp[nr * GRID_SIZE + nc] = id;
          queue.push({ row: nr, col: nc });
        }
      }
      sizes.push(size);
    }
  }
  let mainComp = -1;
  const palaceDoor = doors.find((d) => d.themeId === 'palace' && d.cell);
  if (palaceDoor && palaceDoor.cell) {
    mainComp = comp[palaceDoor.cell.row * GRID_SIZE + palaceDoor.cell.col];
  }
  if (mainComp < 0 && sizes.length > 0) {
    mainComp = sizes.indexOf(Math.max(...sizes));
  }
  const unreachable = doors.filter(
    (d) =>
      !d.cell || comp[d.cell.row * GRID_SIZE + d.cell.col] !== mainComp
  );
  return {
    doors,
    unreachable,
    components: compCount,
    mainComponentSize: mainComp >= 0 ? sizes[mainComp] : 0,
  };
}

export type PlacementClearanceResult =
  | { ok: true }
  | {
      ok: false;
      reason: 'own-door-unreachable' | 'seals-existing-door';
      sealedCubeId?: number;
    };

/**
 * Placement-side clearance validation (Part 3 requirement 2): a NEW
 * building is refused when its own door would be stranded, or when
 * placing it would strand a door that is reachable today. Existing
 * layouts are never touched — this only judges the trial placement.
 */
export function validatePlacementClearance(
  cubes: Cube[],
  seaCoords: AnchorPoint[],
  row: number,
  col: number,
  themeId: ThemeId,
  slot: 0 | 1
): PlacementClearanceResult {
  const target = cubes.find((c) => c.row === row && c.col === col);
  if (!target) return { ok: false, reason: 'own-door-unreachable' };
  const keyOf = (d: BuildingDoor) => `${d.cubeId}:${d.slot}`;
  const before = auditDoorReachability(cubes, seaCoords);
  const beforeUnreachable = new Set(before.unreachable.map(keyOf));
  const trial = cubes.map((c) =>
    c.id === target.id
      ? slot === 0
        ? { ...c, themeId }
        : { ...c, secondThemeId: themeId }
      : c
  );
  const after = auditDoorReachability(trial, seaCoords);
  const newDoorKey = `${target.id}:${slot}`;
  for (const d of after.unreachable) {
    const key = keyOf(d);
    if (key === newDoorKey) {
      return { ok: false, reason: 'own-door-unreachable' };
    }
    if (!beforeUnreachable.has(key)) {
      return { ok: false, reason: 'seals-existing-door', sealedCubeId: d.cubeId };
    }
  }
  return { ok: true };
}
