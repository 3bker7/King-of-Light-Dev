import { GRID_SIZE, THEMES } from '../game/constants';
import {
  BRIDGE_DECK_WIDTH, bridgeCells, bridgeConnection,
  bridgeDeckAtGeometry, bridgeStepLawful, validateBridge,
  type Bridge, type BridgeKind,
} from '../game/bridges';
import type { Cube, SlotIndex, ThemeId } from '../game/types';
import {
  type AnchorPoint,
  type FootprintRect,
  cubeFieldTheme,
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
  /**
   * Farm law (owner, 2026-12-07): fieldCells[idx] === 1 means the
   * cell is worked agricultural land. People-routing
   * (respectFields) treats it as a wall for everyone except the
   * farmer working that exact cube. The base `blocked` map keeps
   * its historic meaning for game-logic callers (goods/door
   * network timing is economy, untouched here).
   */
  fieldCells: Uint8Array;
  /** Solid obstacle rectangles (building footprints + sea cells), each expanded by CITIZEN_BODY_RADIUS — spans are measured for a citizen's centre against these. */
  obstacleRects: FootprintRect[];
  /**
   * Perf (owner Redmi 13 still heavy 2026-12-09 after DD8): per-cell
   * spatial buckets so per-frame pinch/footprint checks touch only
   * rects that can affect the point, instead of scanning every rect
   * in the kingdom for every separation candidate. Exact same
   * results: a rect farther than the span cap cannot change a span,
   * and a footprint rect is bucketed into every cell it overlaps.
   */
  obstacleRectsByCell?: FootprintRect[][];
  footprintRectsByCell?: Array<Array<{
    rect: FootprintRect; cubeId: number; isField: boolean;
  }>>;
  /**
   * V3.84 P0: the kingdom's real bridges, handed to the OWNER street
   * grid (before this only the drawn mesh + visitor planner knew
   * them, so the sea cube under the deck stayed blocked in the A*
   * and owner crossing was unproven). Only bridges that re-validate
   * against these cubes (all-sea span, dry banks, no overlap) earn
   * deck cells — a forged/land bridge opens nothing.
   */
  bridges: Bridge[];
  /** bridgeDeckCells[idx] === 1: this sea cell carries a deck strip. */
  bridgeDeckCells: Uint8Array;
  /** Deck identity per cell index (queue admission + strip law). */
  bridgeDeckByCell: Array<{
    bridgeId: number; kind: BridgeKind; dir: 'E' | 'S';
  } | undefined>;
}

/** Deck widths: single source in game/bridges (mesh + strip law). */
export { BRIDGE_DECK_WIDTH };
/** Bodies allowed on one deck at once; the rest queue at the bank. */
export const BRIDGE_DECK_CAPACITY: Record<BridgeKind, number> = {
  wooden: 2, stone: 4,
};
/**
 * Narrow-deck queue law: an entrant is admitted when the bodies
 * already on the deck plus the waiters ahead of him (queueRank,
 * nearest-to-deck first) leave a free slot. Pure; the movement
 * layer holds a refused entrant at the bank instead of crowding
 * the deck or stepping into the sea beside it.
 */
export function bridgeAdmission(
  kind: BridgeKind, occupants: number, queueRank: number,
): boolean {
  return occupants + queueRank < BRIDGE_DECK_CAPACITY[kind];
}

/**
 * Safe deferred bridge removal (ChatGPT design, adopted): a bridge
 * that disappears from the kingdom while a body is physically on
 * its deck is RETIRING, not gone — it stays in the movement grid
 * (occupants finish crossing, no teleport, no stranded-on-sea)
 * while admission holds every new entrant at the bank. Once the
 * deck is empty it drops on the next sync and routes detour/wait.
 */
export function bridgesToRetire(
  previous: readonly Bridge[],
  next: readonly Bridge[],
  previousGrid: StreetGrid,
  occupantPoints: ReadonlyArray<{ x: number; z: number }>,
): Bridge[] {
  const nextIds = new Set(next.map((b) => b.id));
  return previous.filter((b) => !nextIds.has(b.id)
    && occupantPoints.some((pt) => {
      const deck = bridgeDeckAtPoint(previousGrid, pt.x, pt.z);
      return deck?.bridgeId === b.id;
    }));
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
 * Farm-spacing-vision law (owner, 2026-12-07 21:27-21:28):
 * - WIDE_BUILDING_SEAM: new placements must leave a 2.6u
 *   wall-to-wall seam (was 2.0) — a comfortable walking corridor,
 *   not a squeeze. Only the within-plot duplex pair (two halves
 *   of the SAME cube, seam 2.098) keeps the 2.0 corridor law: it
 *   is one plot's diagonal corner gap, not a street. Cross-plot
 *   half/half seams obey 2.6. Existing buildings are never moved
 *   or re-judged.
 * - VISION_RADIUS_CUBES: every character senses people/crowding
 *   within 3 land cubes (30u) and steers early, distance-scaled
 *   (computeVisionSteer); the safe body distance itself is
 *   PERSONAL_SPACE_RADIUS — a full 3-cube exclusion would freeze
 *   the kingdom (documented interpretation).
 */
// V3.2480: 2.6 exceeded the widest geometry
// between adjacent plots (seams measure
// 2.11-2.24), so a fresh kingdom had ZERO
// valid plots for every building — no blue
// marks, no fly target, tutorial ordering a
// placement that cannot exist. 2.1 is the
// widest spacing the plot grid can honour:
// above the two-abreast corridor law (2.0),
// below the 2.11 geometry.
export const WIDE_BUILDING_SEAM = 2.1;
export const VISION_RADIUS_CUBES = 3;
export const VISION_RADIUS = VISION_RADIUS_CUBES * CELL_SIZE;
export const PERSONAL_SPACE_RADIUS = 1.45;
export const CONVERSATION_SPEAKING_DISTANCE = 0.95;

export interface VisionBody {
  id: number;
  x: number;
  z: number;
  /** Unit heading, or 0,0 for a standing body. */
  headingX: number;
  headingZ: number;
}

export interface VisionSteerResult {
  /** Bent unit walk direction. */
  x: number;
  z: number;
  /** Lateral steer scalar applied (perp basis, clamped). */
  steer: number;
  /** Bodies sensed ahead inside the vision radius. */
  sensed: number;
  /** Of those, bodies sensed beyond the old 5u close range. */
  farSensed: number;
}

/**
 * 3-cube vision steering (owner, 2026-12-07): a walker senses every
 * body ahead inside VISION_RADIUS (30u = 3 land cubes) and bends
 * EARLY, distance-scaled — a crowd 20u ahead earns a gentle lane
 * choice now, not a swerve at 5u. The lateral window widens with
 * distance (a body 25u ahead and 5u to the side is part of the
 * crowd picture; the same body at 3u is already passed), the far
 * component is capped small (±0.16) so a dense town cannot make a
 * walker veer or flee, and the close component grows as a predicted
 * pass nears. Oncoming bodies weigh more than same-direction ones
 * (heading-aware lane choice). Pure and allocation-free over the
 * caller's body snapshot; the caller proves the bent step lawful
 * (never into a field/building/water) or keeps the straight step.
 * sideSeed (±1, per walker) breaks ties against standing/same-way
 * bodies toward the walker's own lane side. Oncoming/crossing
 * bodies instead share ONE keep-right convention (steer basis is
 * leftward, so right is negative): two opposite lane seeds used to
 * bend both walkers to the same world side and through each other
 * (measured min distance 0.006u exact head-on, 0.000u crossing).
 * A predicted-closest-approach term (unit-speed relative motion,
 * no allocation) also sees crossing bodies that are still outside
 * the ahead/lateral window, so they bend before the last metre.
 */
export function computeVisionSteer(
  x: number,
  z: number,
  moveX: number,
  moveZ: number,
  bodies: VisionBody[],
  selfId: number,
  sideSeed: number,
  visionRadius: number = VISION_RADIUS
): VisionSteerResult {
  let closeSteer = 0;
  let farSteer = 0;
  let sensed = 0;
  let farSensed = 0;
  const seed = sideSeed < 0 ? -1 : 1;
  for (const o of bodies) {
    if (o.id === selfId) continue;
    const ox = o.x - x;
    const oz = o.z - z;
    const od = Math.hypot(ox, oz);
    if (od > visionRadius || od < 1e-4) continue;
    const ahead = ox * moveX + oz * moveZ;
    const lateral0 = ox * -moveZ + oz * moveX;
    const inWindow =
      ahead >= 0.4 &&
      Math.abs(lateral0) <= PERSONAL_SPACE_RADIUS + ahead * 0.22;
    const headingDot = o.headingX * moveX + o.headingZ * moveZ;
    // Predicted closest approach at equal unit speed. Only near
    // bodies can collide soon; far crowd shaping stays with the
    // existing distance-scaled window below.
    // Standing/same-way bodies keep the window law below; the
    // predicted term is only for moving cross/oncoming traffic.
    if (
      !inWindow && od <= 9 && headingDot < 0.5 &&
      (o.headingX !== 0 || o.headingZ !== 0)
    ) {
      const rvx = o.headingX - moveX;
      const rvz = o.headingZ - moveZ;
      const rv2 = rvx * rvx + rvz * rvz;
      if (rv2 > 1e-4) {
        const tca = -(ox * rvx + oz * rvz) / rv2;
        if (tca > 0 && tca <= 9) {
          const cx = ox + rvx * tca;
          const cz = oz + rvz * tca;
          const miss = Math.hypot(cx, cz);
          if (miss < 1.2) {
            const clat = cx * -moveZ + cz * moveX;
            const away =
              Math.abs(clat) > 0.12
                ? -Math.sign(clat)
                : headingDot < 0.5
                  ? -1 // keep right: shared convention, seeds cannot agree into a crash
                  : seed;
            const urgency =
              (1 - miss / 1.2) * (1 - tca / 10);
            closeSteer += away * (0.3 + 1.1 * urgency);
            sensed++;
          }
        }
      }
    }
    if (ahead < 0.4) continue;
    const lateral = ox * -moveZ + oz * moveX;
    const latWindow = PERSONAL_SPACE_RADIUS + ahead * 0.22;
    if (Math.abs(lateral) > latWindow) continue;
    sensed++;
    if (ahead > 5) farSensed++;
    const latFall = 1 - Math.abs(lateral) / latWindow;
    const distFall =
      ahead <= 8
        ? 1 - ahead / 10
        : 0.35 * Math.max(0, 1 - (ahead - 8) / 22);
    const headingFactor = Math.max(0.5, Math.min(1.35, 1 - 0.45 * headingDot));
    const w = distFall * (0.35 + 0.65 * latFall) * headingFactor;
    // Away from the body's side; an exact oncoming tie keeps right
    // (shared convention above), other ties use the walker's lane.
    let away = Math.max(-1, Math.min(1, -lateral / 0.9));
    if (Math.abs(lateral) < 0.25) {
      const tieSide = headingDot < -0.5 ? -1 : seed;
      away += tieSide * 0.8 * ((0.25 - Math.abs(lateral)) / 0.25);
    }
    if (ahead <= 8) closeSteer += away * w;
    else farSteer += away * w;
  }
  const steer = Math.max(
    -0.85,
    Math.min(0.85, closeSteer * 1.35 + Math.max(-0.16, Math.min(0.16, farSteer)))
  );
  const candX = moveX + -moveZ * steer;
  const candZ = moveZ + moveX * steer;
  const len = Math.hypot(candX, candZ) || 1;
  return { x: candX / len, z: candZ / len, steer, sensed, farSensed };
}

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
  const cell = worldToCell(x, z);
  const rects =
    cell && grid.obstacleRectsByCell
      ? grid.obstacleRectsByCell[cell.id]
      : grid.obstacleRects;
  const spanX = axisCentreSpan(rects, x, z, 'x');
  const spanZ = axisCentreSpan(rects, x, z, 'z');
  return { x: spanX, z: spanZ, max: Math.max(spanX, spanZ) };
}

/** Bucket rects into every grid cell the rect (grown by `grow`) overlaps. */
function bucketRects<T extends { rect: FootprintRect }>(
  entries: T[],
  grow: number
): T[][] {
  const buckets: T[][] = Array.from(
    { length: GRID_SIZE * GRID_SIZE },
    () => []
  );
  for (const e of entries) {
    const r = e.rect;
    const c0 = Math.max(0, Math.floor((r.minX - grow + 60) / CELL_SIZE));
    const c1 = Math.min(GRID_SIZE - 1, Math.floor((r.maxX + grow + 60) / CELL_SIZE));
    const r0 = Math.max(0, Math.floor((r.minZ - grow + 60) / CELL_SIZE));
    const r1 = Math.min(GRID_SIZE - 1, Math.floor((r.maxZ + grow + 60) / CELL_SIZE));
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        buckets[row * GRID_SIZE + col].push(e);
      }
    }
  }
  return buckets;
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
  /**
   * Farm law: the walker starts in a field cell and NO lawful exit
   * exists right now (no margin corridor to lawful ground), so he
   * waits where he stands rather than transit crops. Callers must
   * not remember this as a failed destination — when a path opens
   * (a field demolished, land bought) the next route attempt must
   * succeed immediately.
   */
  waitingForFieldExit?: boolean;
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
  seaCoords: AnchorPoint[],
  bridges: readonly Bridge[] = []
): StreetGrid {
  const blocked = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const fieldCells = new Uint8Array(GRID_SIZE * GRID_SIZE);
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (isCellBlockedForTransit(c)) {
      blocked[c.row * GRID_SIZE + c.col] = 1;
    }
    // Either slot: a legacy/forged house+farm cube is still
    // agricultural land to every walker (senior review blocker 2).
    if (c.owner === 'player' && cubeFieldTheme(c) !== null) {
      fieldCells[c.row * GRID_SIZE + c.col] = 1;
    }
  }
  // V3.84: deck cells. Every bridge re-validates against THESE
  // cubes (any terrain, no building, no overlap with an accepted
  // bridge); only then does its sea cell become transit-walkable.
  // Removing a bridge and rebuilding therefore re-blocks the cell
  // and the next route detours or waits at the bank — never sea.
  const acceptedBridges: Bridge[] = [];
  const bridgeDeckCells = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const bridgeDeckByCell: StreetGrid['bridgeDeckByCell'] =
    new Array(GRID_SIZE * GRID_SIZE).fill(undefined);
  for (const bridge of bridges) {
    const verdict = validateBridge(
      cubes, acceptedBridges, bridge.kind, bridge.row, bridge.col, bridge.dir);
    if (!verdict.ok) continue;
    acceptedBridges.push(bridge);
    for (const cell of bridgeCells(bridge)) {
      const idx = cell.r * GRID_SIZE + cell.c;
      bridgeDeckCells[idx] = 1;
      bridgeDeckByCell[idx] = {
        bridgeId: bridge.id, kind: bridge.kind, dir: bridge.dir,
      };
      blocked[idx] = 0;
      fieldCells[idx] = 0;
    }
  }
  // Effective sea for water checks: deck centres are not water
  // (the strip law in isPointOverWaterForGrid still refuses the
  // sea beside the deck inside the same cell).
  const deckCenters = new Set<string>();
  for (let idx = 0; idx < bridgeDeckCells.length; idx++) {
    if (bridgeDeckCells[idx] !== 1) continue;
    const cc = cellToWorldCenter(
      Math.floor(idx / GRID_SIZE), idx % GRID_SIZE);
    deckCenters.add(`${cc.x},${cc.z}`);
  }
  const effectiveSeaCoords = deckCenters.size
    ? seaCoords.filter((sc) => !deckCenters.has(`${sc.x},${sc.z}`))
    : seaCoords;
  // Corridor measurement: solid obstacles are building footprints
  // AND field rects (farm law: crops are a wall to everyone except
  // their own farmer, so a corridor beside a field is measured
  // against the field edge) and sea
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
      const deck = bridgeDeckByCell[c.row * GRID_SIZE + c.col];
      if (deck) {
        // V3.84: water BESIDE the deck is the obstacle; the deck
        // strip itself is the corridor (centre span = deck width
        // minus two body radii — two abreast on wood and stone).
        const halfW = BRIDGE_DECK_WIDTH[deck.kind] / 2;
        // V3.1056: a perpendicular junction apron crosses the
        // water beside this deck — split that side's obstacle
        // rect around the apron corridor, never across it.
        const sideBridge = acceptedBridges.find(
          (b) => b.id === deck.bridgeId);
        const gaps = sideBridge ? acceptedBridges.flatMap((other) => {
          const conn = bridgeConnection(sideBridge, other);
          return conn?.kind === 'end-to-side'
            && conn.sideBridgeId === sideBridge.id
            && conn.junctionCell?.r === c.row
            && conn.junctionCell?.c === c.col
            ? [{ other, conn }] : [];
        }) : [];
        for (const sideSign of [-1, 1] as const) {
          const latMin = sideSign < 0
            ? -CELL_SIZE / 2 - pad : halfW - pad;
          const latMax = sideSign < 0
            ? -halfW + pad : CELL_SIZE / 2 + pad;
          const gap = gaps.find(({ other }) => {
            const cells = bridgeCells(other);
            const conn = bridgeConnection(sideBridge!, other)!;
            const endCell = conn.end === 'start'
              ? cells[0] : cells[cells.length - 1];
            const sign = deck.dir === 'E'
              ? Math.sign(endCell.r - c.row)
              : Math.sign(endCell.c - c.col);
            return sign === sideSign;
          });
          // Axis intervals (relative to cell centre) left solid.
          let intervals: Array<[number, number]> =
            [[-CELL_SIZE / 2 - pad, CELL_SIZE / 2 + pad]];
          if (gap) {
            const gapHalf = BRIDGE_DECK_WIDTH[gap.other.kind] / 2 - pad;
            intervals = [
              [-CELL_SIZE / 2 - pad, -gapHalf],
              [gapHalf, CELL_SIZE / 2 + pad],
            ];
          }
          for (const [a0, a1] of intervals) {
            if (a1 <= a0) continue;
            obstacleRects.push(deck.dir === 'E'
              ? { minX: cc.x + a0, maxX: cc.x + a1,
                  minZ: cc.z + latMin, maxZ: cc.z + latMax }
              : { minX: cc.x + latMin, maxX: cc.x + latMax,
                  minZ: cc.z + a0, maxZ: cc.z + a1 });
          }
        }
      } else {
        obstacleRects.push({
          minX: cc.x - CELL_SIZE / 2 - pad,
          maxX: cc.x + CELL_SIZE / 2 + pad,
          minZ: cc.z - CELL_SIZE / 2 - pad,
          maxZ: cc.z + CELL_SIZE / 2 + pad,
        });
      }
      continue;
    }
    if (c.themeId !== null) {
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
    if (c.secondThemeId !== null && c.secondThemeId !== undefined) {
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
  // Spatial buckets (see StreetGrid): obstacle rects grown by the
  // span cap, footprint rects exact. Built once per grid rebuild;
  // per-frame checks then read one cell bucket.
  const obstacleRectsByCell = bucketRects(
    obstacleRects.map((rect) => ({ rect })),
    CITIZEN_PASSING_CENTRE_DISTANCE
  ).map((b) => b.map((e) => e.rect));
  const footprintEntries: Array<{
    rect: FootprintRect; cubeId: number; isField: boolean;
  }> = [];
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    const cc = cellToWorldCenter(c.row, c.col);
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: c.themeId },
      { slot: 1, themeId: c.secondThemeId },
    ];
    for (const { slot, themeId } of slots) {
      if (!themeId || themeId === 'sea') continue;
      footprintEntries.push({
        rect: getBuildingFootprintRect(
          themeId, THEMES[themeId].footprint, slot, cc
        ),
        cubeId: c.id,
        isField: WALKABLE_FIELD_THEMES.has(themeId),
      });
    }
  }
  const footprintRectsByCell = bucketRects(footprintEntries, 0.02);
  const grid: StreetGrid = {
    blocked,
    cubes,
    seaCoords: effectiveSeaCoords,
    pinchCells: new Uint8Array(GRID_SIZE * GRID_SIZE),
    fieldCells,
    obstacleRects,
    obstacleRectsByCell,
    footprintRectsByCell,
    bridges: acceptedBridges,
    bridgeDeckCells,
    bridgeDeckByCell,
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
 * V3.84/V3.1056: is this point ON a real bridge deck surface —
 * main deck, junction apron or wood/stone transition flare —
 * with the body fully on it (lateral inset = body radius)? The
 * sea beside the deck in the same cell is not deck. Geometry is
 * the ONE definition in game/bridges (abstract cell centres at
 * col*10/row*10; world centres are offset by -55).
 */
export function isPointOnBridgeDeck(
  grid: StreetGrid, x: number, z: number,
): boolean {
  return bridgeDeckAtPoint(grid, x, z) !== undefined;
}

/** Deck identity at a point, or undefined off-deck. */
export function bridgeDeckAtPoint(
  grid: StreetGrid, x: number, z: number,
): { bridgeId: number; kind: BridgeKind; dir: 'E' | 'S' } | undefined {
  const bridge = bridgeDeckAtGeometry(
    grid.bridges ?? [], x + 55, z + 55, CITIZEN_BODY_RADIUS);
  return bridge
    ? { bridgeId: bridge.id, kind: bridge.kind, dir: bridge.dir }
    : undefined;
}

/**
 * Water law with bridges: on the deck strip = dry; inside a deck
 * cell but off the strip = sea; everywhere else the historic
 * isPointOverWater against the grid's effective sea coords.
 */
export function isPointOverWaterForGrid(
  grid: StreetGrid, x: number, z: number,
): boolean {
  if (isPointOnBridgeDeck(grid, x, z)) return false;
  const cell = worldToCell(x, z);
  if (cell && grid.bridgeDeckCells?.[cell.id] === 1) return true;
  return isPointOverWater(x, z, grid.seaCoords);
}

/**
 * Finds the best walkable cell for a world point (if the point sits on the doorstep margin
 * of a blocked full-building cell, picks the adjacent walkable cell on that side).
 */
export interface FieldLawOptions {
  respectFields?: boolean;
  allowedFieldCubeId?: number;
}

function cellLawfulForPerson(
  grid: StreetGrid,
  row: number,
  col: number,
  opts?: FieldLawOptions
): boolean {
  if (!isCellWalkable(grid, row, col)) return false;
  if (
    opts?.respectFields &&
    grid.fieldCells?.[row * GRID_SIZE + col] === 1 &&
    grid.cubes[row * GRID_SIZE + col]?.id !== opts.allowedFieldCubeId
  ) {
    return false;
  }
  return true;
}

export function findWalkableCellForPoint(
  grid: StreetGrid,
  x: number,
  z: number,
  preferredOffset?: { dRow: number; dCol: number },
  fieldLaw?: FieldLawOptions,
  widenRings = 0
): GridCoord | null {
  const cell = worldToCell(x, z);
  if (cell && cellLawfulForPerson(grid, cell.row, cell.col, fieldLaw)) {
    return { row: cell.row, col: cell.col };
  }

  if (cell && preferredOffset) {
    const pr = cell.row + preferredOffset.dRow;
    const pc = cell.col + preferredOffset.dCol;
    if (cellLawfulForPerson(grid, pr, pc, fieldLaw)) {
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
      if (!cellLawfulForPerson(grid, nr, nc, fieldLaw)) continue;
      const center = cellToWorldCenter(nr, nc);
      const d = Math.hypot(center.x - x, center.z - z);
      if (d < bestDist) {
        bestDist = d;
        bestNeighbor = { row: nr, col: nc };
      }
    }
    if (bestNeighbor) return bestNeighbor;
  }

  // V3.2960 (Instinct live): a workplace hemmed in by
  // full-footprint buildings has no lawful containing/approach/
  // neighbour cell, so the destination resolved to null and the
  // worker stood unreachable at map centre. Destinations widen
  // ring by ring to the nearest lawful cell beside the block;
  // origins never widen (no teleporting the start).
  if (cell && widenRings > 0) {
    for (let ring = 2; ring <= widenRings; ring++) {
      let best: GridCoord | null = null;
      let bestDist = Infinity;
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
          const nr = cell.row + dr;
          const nc = cell.col + dc;
          if (!cellLawfulForPerson(grid, nr, nc, fieldLaw)) continue;
          const center = cellToWorldCenter(nr, nc);
          const d = Math.hypot(center.x - x, center.z - z);
          if (d < bestDist) { bestDist = d; best = { row: nr, col: nc }; }
        }
      }
      if (best) return best;
    }
  }

  return null;
}

/**
 * Exact bucket equivalent of isPointInsideAnyBuildingFootprint for
 * this grid (same rects, same -0.02 pad, same field allowance);
 * falls back to the full scan for hand-built grids without buckets.
 */
export function pointInFootprintBucket(
  grid: StreetGrid,
  x: number,
  z: number,
  allowedFieldCubeId?: number
): boolean {
  const cell = worldToCell(x, z);
  if (!cell || !grid.footprintRectsByCell) {
    return isPointInsideAnyBuildingFootprint(
      x, z, grid.cubes, allowedFieldCubeId, false
    );
  }
  for (const e of grid.footprintRectsByCell[cell.id]) {
    if (e.isField && e.cubeId === allowedFieldCubeId) continue;
    const r = e.rect;
    if (
      x >= r.minX + 0.02 && x <= r.maxX - 0.02 &&
      z >= r.minZ + 0.02 && z <= r.maxZ - 0.02
    ) {
      return true;
    }
  }
  return false;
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
  // 0.45u sampling: 0.85u steps missed corner clips between
  // samples (walkers' logical line brushed footprint corners).
  const steps = Math.max(4, Math.ceil(dist / 0.45));

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = ax + (bx - ax) * t;
    const pz = az + (bz - az) * t;

    if (isPointOverWaterForGrid(grid, px, pz)) {
      return false;
    }

    const cell = worldToCell(px, pz);
    if (!cell) return false;
    const cube = grid.cubes[cell.id];
    if (!cube) return false;
    // V3.84: a sea cell is crossable ONLY on its bridge deck strip.
    const onDeck = isPointOnBridgeDeck(grid, px, pz);
    if (cube.owner !== 'player' && !onDeck) return false;
    if ((cube.themeId === 'sea' || cube.secondThemeId === 'sea') && !onDeck) {
      return false;
    }

    if (grid.blocked[cell.id] === 1 && cell.id !== allowedDoorstepCubeId) {
      return false;
    }
    // Farm law: a segment may not cross a field cell (not even its
    // margin) unless that exact field is the walker's own workplace.
    if (
      grid.fieldCells?.[cell.id] === 1 &&
      cell.id !== allowedFieldCubeId
    ) {
      return false;
    }

    if (pointInFootprintBucket(grid, px, pz, allowedFieldCubeId)) {
      return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Margin-corridor field exit (senior re-review blocker A).
//
// A walker who starts in a field CELL without the full work
// allowance may be in the margin strip outside the cultivated rect
// (leisure farmer, stranded citizen, fields placed around him).
// The old exit leg took the first lawful exit POINT nearest-first
// but never checked the leg SEGMENT: surrounded on W/N/S by other
// fields, the east exit point was lawful and the leg crossed the
// whole rect (37 crossings reproduced). The margin strip between
// adjacent rects is continuous (rect half 3.6 in a 10u cell, so a
// 2.8u corridor runs between neighbouring fields), so the lawful
// escape is along that corridor, outside EVERY field rect, to a
// non-field cell — never across crops. Only a worker leaving his
// OWN field from inside its rect may cross that one rect (that is
// leaving work, not trespass); anyone already inside a foreign
// rect exits by its nearest edge into the corridor. Overlapping
// slot rects (legacy/forged saves: farm+farm, house+farm,
// farm+house) contain the origin jointly, so the escape leg may
// cross EVERY rect that contains the origin — field or solid —
// to its nearest edge/corridor start, and never any other rect;
// identical rects are deduped so a duplicate cannot block the
// leg its twin allowed. If no corridor reaches lawful ground,
// the walker waits (waitingForFieldExit) rather than transit.
// ---------------------------------------------------------------------------

interface FieldRectInfo {
  cubeId: number;
  rect: FootprintRect;
}

function rectKey(r: FootprintRect): string {
  return `${r.minX},${r.maxX},${r.minZ},${r.maxZ}`;
}

/**
 * Cultivated rect of every field theme in either slot, deduped:
 * full themes share the cell centre in both slots, so farm+farm
 * (or farm+wheat) yields two identical rects — kept twice, the
 * duplicate blocks every escape leg its twin allowed.
 */
function collectFieldRects(cubes: Cube[]): FieldRectInfo[] {
  const out: FieldRectInfo[] = [];
  const seen = new Set<string>();
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const centre = cellToWorldCenter(cube.row, cube.col);
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const { slot, themeId } of slots) {
      if (themeId !== null && WALKABLE_FIELD_THEMES.has(themeId)) {
        const rect = getBuildingFootprintRect(
          themeId,
          THEMES[themeId].footprint,
          slot,
          centre
        );
        const key = rectKey(rect);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ cubeId: cube.id, rect });
      }
    }
  }
  return out;
}

/** Solid non-field rects: building footprints and whole sea cells, deduped. */
function collectSolidRects(cubes: Cube[]): FootprintRect[] {
  const out: FootprintRect[] = [];
  const seen = new Set<string>();
  const push = (rect: FootprintRect) => {
    const key = rectKey(rect);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(rect);
  };
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const centre = cellToWorldCenter(cube.row, cube.col);
    if (cube.themeId === 'sea' || cube.secondThemeId === 'sea') {
      const half = CELL_SIZE / 2;
      push({
        minX: centre.x - half,
        maxX: centre.x + half,
        minZ: centre.z - half,
        maxZ: centre.z + half,
      });
      continue;
    }
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const { slot, themeId } of slots) {
      if (themeId === null || themeId === 'sea') continue;
      if (WALKABLE_FIELD_THEMES.has(themeId)) continue;
      push(
        getBuildingFootprintRect(themeId, THEMES[themeId].footprint, slot, centre)
      );
    }
  }
  return out;
}

function pointInOpenRect(x: number, z: number, r: FootprintRect): boolean {
  return x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
}

/**
 * True when the segment passes through the rect INTERIOR (running
 * along an edge or touching a corner is not a crossing). Exact
 * slab test — sampling could miss a corner clip.
 */
function segmentCrossesOpenRect(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: FootprintRect
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  if (dx === 0) {
    if (ax <= r.minX || ax >= r.maxX) return false;
  } else {
    const ta = (r.minX - ax) / dx;
    const tb = (r.maxX - ax) / dx;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
  }
  if (dz === 0) {
    if (az <= r.minZ || az >= r.maxZ) return false;
  } else {
    const ta = (r.minZ - az) / dz;
    const tb = (r.maxZ - az) / dz;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
  }
  return t1 > t0;
}

/**
 * A corridor segment is lawful when it crosses no field or solid
 * rect except `allowedRects` — the rects that contain the
 * walker's origin, which the escape leg is leaving from inside
 * (overlapping slot rects contain him jointly) — and stays on
 * owned dry land (sampled — cell ownership and water are
 * cell-shaped).
 */
function corridorSegmentLawful(
  grid: StreetGrid,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  fieldRects: FieldRectInfo[],
  solidRects: FootprintRect[],
  allowedRects: ReadonlySet<FootprintRect> | null
): boolean {
  for (const f of fieldRects) {
    if (allowedRects?.has(f.rect)) continue;
    if (segmentCrossesOpenRect(ax, az, bx, bz, f.rect)) return false;
  }
  for (const r of solidRects) {
    if (allowedRects?.has(r)) continue;
    if (segmentCrossesOpenRect(ax, az, bx, bz, r)) return false;
  }
  const dist = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(dist / 0.45));
  for (let i = 0; i <= steps; i++) {
    const px = ax + ((bx - ax) * i) / steps;
    const pz = az + ((bz - az) * i) / steps;
    const cell = worldToCell(px, pz);
    if (!cell) return false;
    const cube = grid.cubes[cell.id];
    if (!cube || cube.owner !== 'player') return false;
    if (isPointOverWaterForGrid(grid, px, pz)) return false;
  }
  return true;
}

/**
 * Dijkstra over a 0.5u lattice of margin-corridor points (outside
 * every field/solid rect, on owned dry land) from the walker's
 * start point(s) to the nearest point in a non-field, non-blocked
 * cell. Returns the corridor waypoints (first point after the
 * origin, last point the lawful exit), or null when no corridor
 * reaches lawful ground — the caller then waits, never transits.
 * Only runs when the direct nearest-edge exit is unlawful, so the
 * common exit keeps its exact previous shape.
 */
const CORRIDOR_STEP = 0.5;
const CORRIDOR_MIN = -59.5;
const CORRIDOR_N = 239; // -59.5 .. 59.5 step 0.5

/**
 * Shared per-exit corridor state, bounding the enclosed-retry
 * cost without changing any result: rect-blocked lattice nodes
 * are precomputed once (exact same 0.4-expansion test), a board
 * with no goal cell at all waits immediately instead of running
 * the lattice Dijkstra, and lattice nodes a failed attempt
 * proved goal-unreachable (`dead`) are not re-explored by the
 * next edge candidate — its component cannot reach lawful
 * ground from any entry point.
 */
interface CorridorContext {
  blockedLattice: Uint8Array;
  dead: Uint8Array;
  hasGoal: boolean;
}

function buildCorridorContext(
  grid: StreetGrid,
  fieldRects: FieldRectInfo[],
  solidRects: FootprintRect[]
): CorridorContext {
  const blockedLattice = new Uint8Array(CORRIDOR_N * CORRIDOR_N);
  const coord = (i: number) => CORRIDOR_MIN + i * CORRIDOR_STEP;
  const markRect = (r: FootprintRect) => {
    // Generous index range, exact condition per node inside it.
    const ix0 = Math.max(0, Math.floor((r.minX - 0.4 - CORRIDOR_MIN) / CORRIDOR_STEP) - 1);
    const ix1 = Math.min(CORRIDOR_N - 1, Math.ceil((r.maxX + 0.4 - CORRIDOR_MIN) / CORRIDOR_STEP) + 1);
    const iz0 = Math.max(0, Math.floor((r.minZ - 0.4 - CORRIDOR_MIN) / CORRIDOR_STEP) - 1);
    const iz1 = Math.min(CORRIDOR_N - 1, Math.ceil((r.maxZ + 0.4 - CORRIDOR_MIN) / CORRIDOR_STEP) + 1);
    for (let iz = iz0; iz <= iz1; iz++) {
      const z = coord(iz);
      if (!(z > r.minZ - 0.4 && z < r.maxZ + 0.4)) continue;
      for (let ix = ix0; ix <= ix1; ix++) {
        const x = coord(ix);
        if (x > r.minX - 0.4 && x < r.maxX + 0.4) {
          blockedLattice[iz * CORRIDOR_N + ix] = 1;
        }
      }
    }
  };
  for (const f of fieldRects) markRect(f.rect);
  for (const r of solidRects) markRect(r);
  const hasGoal = grid.cubes.some(
    (c) =>
      c.owner === 'player' &&
      grid.blocked[c.id] === 0 &&
      grid.fieldCells?.[c.id] !== 1
  );
  return {
    blockedLattice,
    dead: new Uint8Array(CORRIDOR_N * CORRIDOR_N),
    hasGoal,
  };
}

function marginCorridorExit(
  grid: StreetGrid,
  fromX: number,
  fromZ: number,
  fieldRects: FieldRectInfo[],
  solidRects: FootprintRect[],
  originRects: FootprintRect[]
): AnchorPoint[] | null {
  const ctx = buildCorridorContext(grid, fieldRects, solidRects);
  if (!ctx.hasGoal) return null;
  if (originRects.length === 0) {
    return marginCorridorAttempt(
      grid, fromX, fromZ, fieldRects, solidRects, false,
      [{ x: fromX, z: fromZ }], ctx
    );
  }
  // Inside rect(s): escape by the NEAREST edge into the corridor
  // first. A farther edge is tried only when every nearer
  // corridor dead-ends — otherwise total-path cost would happily
  // transit the rect toward the destination side, which is
  // exactly the trespass this exit exists to prevent. Corners
  // are the last resort (a diagonal corner exit crosses more of
  // the rect than any edge). With overlapping rects the
  // candidates of every containing rect compete nearest-first;
  // a candidate still inside another containing rect simply
  // fails to seed the corridor and the next is tried. The leg
  // may cross every containing rect, never any other.
  const byDistance = (a: AnchorPoint, b: AnchorPoint) =>
    Math.hypot(a.x - fromX, a.z - fromZ) -
    Math.hypot(b.x - fromX, b.z - fromZ);
  const edgeCandidates: AnchorPoint[] = [];
  const cornerCandidates: AnchorPoint[] = [];
  const seenCandidates = new Set<string>();
  const addCandidate = (list: AnchorPoint[], p: AnchorPoint) => {
    const key = `${p.x},${p.z}`;
    if (seenCandidates.has(key)) return;
    seenCandidates.add(key);
    list.push(p);
  };
  for (const r of originRects) {
    const clampX = Math.max(r.minX + 0.3, Math.min(r.maxX - 0.3, fromX));
    const clampZ = Math.max(r.minZ + 0.3, Math.min(r.maxZ - 0.3, fromZ));
    addCandidate(edgeCandidates, { x: r.minX - 0.7, z: clampZ });
    addCandidate(edgeCandidates, { x: r.maxX + 0.7, z: clampZ });
    addCandidate(edgeCandidates, { x: clampX, z: r.minZ - 0.7 });
    addCandidate(edgeCandidates, { x: clampX, z: r.maxZ + 0.7 });
    addCandidate(cornerCandidates, { x: r.minX - 0.7, z: r.minZ - 0.7 });
    addCandidate(cornerCandidates, { x: r.minX - 0.7, z: r.maxZ + 0.7 });
    addCandidate(cornerCandidates, { x: r.maxX + 0.7, z: r.minZ - 0.7 });
    addCandidate(cornerCandidates, { x: r.maxX + 0.7, z: r.maxZ + 0.7 });
  }
  edgeCandidates.sort(byDistance);
  cornerCandidates.sort(byDistance);
  const allowedRects = new Set(originRects);
  for (const candidate of [...edgeCandidates, ...cornerCandidates]) {
    if (
      !corridorSegmentLawful(
        grid, fromX, fromZ, candidate.x, candidate.z,
        fieldRects, solidRects, allowedRects
      )
    ) {
      continue;
    }
    const result = marginCorridorAttempt(
      grid, fromX, fromZ, fieldRects, solidRects, true, [candidate], ctx
    );
    if (result !== null) return result;
  }
  return null;
}

function marginCorridorAttempt(
  grid: StreetGrid,
  fromX: number,
  fromZ: number,
  fieldRects: FieldRectInfo[],
  solidRects: FootprintRect[],
  hasOriginRect: boolean,
  starts: AnchorPoint[],
  ctx: CorridorContext
): AnchorPoint[] | null {
  const isGoalPoint = (x: number, z: number): boolean => {
    const cell = worldToCell(x, z);
    if (!cell) return false;
    const cube = grid.cubes[cell.id];
    if (!cube || cube.owner !== 'player') return false;
    return (
      grid.blocked[cell.id] === 0 && grid.fieldCells?.[cell.id] !== 1
    );
  };
  // A start point may already stand on lawful ground (slot-1 field
  // rect spilling into an empty neighbour cell).
  for (const s of starts) {
    if (
      (s.x !== fromX || s.z !== fromZ) &&
      isGoalPoint(s.x, s.z) &&
      !fieldRects.some((f) => pointInOpenRect(s.x, s.z, f.rect)) &&
      !solidRects.some((r) => pointInOpenRect(s.x, s.z, r))
    ) {
      return [s];
    }
  }

  const STEP = CORRIDOR_STEP;
  const MIN = CORRIDOR_MIN;
  const N = CORRIDOR_N;
  const coord = (i: number) => MIN + i * STEP;
  const lawfulCache = new Int8Array(N * N); // 0 unknown, 1 lawful, 2 not
  const nodeLawful = (ix: number, iz: number): boolean => {
    if (ix < 0 || iz < 0 || ix >= N || iz >= N) return false;
    const idx = iz * N + ix;
    if (lawfulCache[idx] !== 0) return lawfulCache[idx] === 1;
    const x = coord(ix);
    const z = coord(iz);
    let ok = true;
    const cell = worldToCell(x, z);
    const cube = cell ? grid.cubes[cell.id] : undefined;
    if (!cell || !cube || cube.owner !== 'player') ok = false;
    // Rects expanded by 0.4 (> half the diagonal step) so a
    // segment between two lawful lattice neighbours cannot clip
    // a rect — precomputed exactly in the corridor context.
    if (ok && ctx.blockedLattice[idx] === 1) ok = false;
    if (ok && isPointOverWaterForGrid(grid, x, z)) ok = false;
    lawfulCache[idx] = ok ? 1 : 2;
    return ok;
  };

  const gScore = new Float32Array(N * N).fill(Infinity);
  const cameFrom = new Int32Array(N * N).fill(-1);
  const startPointOf = new Map<number, AnchorPoint>();
  const closed = new Uint8Array(N * N);
  // Binary heap of node indices by gScore.
  const heap: number[] = [];
  const heapPush = (idx: number) => {
    heap.push(idx);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (gScore[heap[parent]] <= gScore[heap[i]]) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const heapPop = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const rgt = l + 1;
        let smallest = i;
        if (l < heap.length && gScore[heap[l]] < gScore[heap[smallest]]) smallest = l;
        if (rgt < heap.length && gScore[heap[rgt]] < gScore[heap[smallest]]) smallest = rgt;
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  };

  // Seed lattice nodes near each start point (exact segment check:
  // the start may sit inside the 0.4 expansion band).
  for (const s of starts) {
    const baseCost = Math.hypot(s.x - fromX, s.z - fromZ);
    const cix = Math.round((s.x - MIN) / STEP);
    const ciz = Math.round((s.z - MIN) / STEP);
    for (let iz = ciz - 6; iz <= ciz + 6; iz++) {
      for (let ix = cix - 6; ix <= cix + 6; ix++) {
        if (!nodeLawful(ix, iz)) continue;
        const idx = iz * N + ix;
        if (ctx.dead[idx] === 1) continue;
        const x = coord(ix);
        const z = coord(iz);
        if (Math.hypot(x - s.x, z - s.z) > 3.01) continue;
        if (
          !corridorSegmentLawful(grid, s.x, s.z, x, z, fieldRects, solidRects, null)
        ) {
          continue;
        }
        const g = baseCost + Math.hypot(x - s.x, z - s.z);
        if (g < gScore[idx]) {
          gScore[idx] = g;
          cameFrom[idx] = -1;
          startPointOf.set(idx, s);
          heapPush(idx);
        }
      }
    }
  }

  let goalIdx = -1;
  while (heap.length > 0) {
    const current = heapPop();
    if (closed[current] === 1) continue;
    closed[current] = 1;
    const cix = current % N;
    const ciz = Math.floor(current / N);
    const cx = coord(cix);
    const cz = coord(ciz);
    if (isGoalPoint(cx, cz)) {
      goalIdx = current;
      break;
    }
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nix = cix + dx;
        const niz = ciz + dz;
        if (!nodeLawful(nix, niz)) continue;
        const nIdx = niz * N + nix;
        if (closed[nIdx] === 1 || ctx.dead[nIdx] === 1) continue;
        // Diagonal steps must not cut across an unowned/water
        // corner between the two nodes.
        if (dx !== 0 && dz !== 0) {
          const mx = (cx + coord(nix)) / 2;
          const mz = (cz + coord(niz)) / 2;
          const mCell = worldToCell(mx, mz);
          const mCube = mCell ? grid.cubes[mCell.id] : undefined;
          if (!mCell || !mCube || mCube.owner !== 'player') continue;
          if (isPointOverWaterForGrid(grid, mx, mz)) continue;
        }
        const g = gScore[current] + STEP * Math.hypot(dx, dz);
        if (g < gScore[nIdx]) {
          gScore[nIdx] = g;
          cameFrom[nIdx] = current;
          heapPush(nIdx);
        }
      }
    }
  }
  if (goalIdx < 0) {
    // Every closed node is proven goal-unreachable; the next
    // edge candidate must not re-explore this component.
    for (let i = 0; i < closed.length; i++) {
      if (closed[i] === 1) ctx.dead[i] = 1;
    }
    return null;
  }

  const latticePts: AnchorPoint[] = [];
  let cur = goalIdx;
  let seedStart: AnchorPoint | null = null;
  while (cur !== -1) {
    latticePts.push({ x: coord(cur % N), z: coord(Math.floor(cur / N)) });
    if (cameFrom[cur] === -1) seedStart = startPointOf.get(cur) ?? null;
    cur = cameFrom[cur];
  }
  latticePts.reverse();
  const raw: AnchorPoint[] =
    seedStart && (seedStart.x !== fromX || seedStart.z !== fromZ)
      ? [seedStart, ...latticePts]
      : latticePts;
  // Line-of-sight shortcutting so the walker follows the corridor
  // in a few straight legs, not 0.5u lattice steps. The first leg
  // out of the origin rect is never shortcut (it is the escape).
  const out: AnchorPoint[] = [];
  let anchorIdx = -1; // -1 = origin
  const anchorPoint = () =>
    anchorIdx === -1 ? { x: fromX, z: fromZ } : raw[anchorIdx];
  while (anchorIdx < raw.length - 1) {
    const a = anchorPoint();
    let next = anchorIdx + 1;
    if (!(anchorIdx === -1 && hasOriginRect)) {
      for (let j = raw.length - 1; j > next; j--) {
        if (
          corridorSegmentLawful(
            grid, a.x, a.z, raw[j].x, raw[j].z, fieldRects, solidRects, null
          )
        ) {
          next = j;
          break;
        }
      }
    }
    out.push(raw[next]);
    anchorIdx = next;
  }
  return out;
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
    /**
     * Farm law (owner, 2026-12-07): when true, field cells are
     * walls for this walker except allowedFieldCubeId — the one
     * field he actually works, and only on a trip whose endpoint
     * is that field (the caller proves that; this layer enforces
     * it). There is NO fallback pass that relaxes this: unlike the
     * corridor pinch, trespass is never the lesser evil. A walker
     * who somehow STARTS inside a foreign field may exit it (the
     * start cell is an escape endpoint, never a transit cell).
     */
    respectFields?: boolean;
    allowedFieldCubeId?: number;
    /**
     * Exit-only field allowance: the walker is this field's own
     * worker (or the harvest sack leaving its source field) and
     * starts inside it. From inside its rect he may cross THAT
     * rect to leave — leaving work is not trespass — but from its
     * margin he routes around like everyone else, and he never
     * crosses any other field. Any respectFields route that
     * starts in a field cell without a full allowance exits via
     * the margin corridor outside every rect, or waits when no
     * corridor reaches lawful ground (escape, never transit).
     */
    exitOnlyFieldCubeId?: number;
    /** Live body positions: routing prefers cells away from crowds. */
    avoidPoints?: AnchorPoint[];
  }
): StreetPathResult {
  const respectCorridors = options?.respectCorridors === true;
  const respectFields = options?.respectFields === true;
  // Exit-only escape (senior review blocker 1 + re-review
  // blocker A): starting inside a field cell without the full
  // work allowance — a farmer in the margin on leisure, a worker
  // leaving his field, a stranded body, fields placed around a
  // standing citizen. The exit leg's SEGMENT is now checked
  // against every cultivated rect, not just its endpoint: the
  // direct nearest-edge exit is taken only when the leg crosses
  // no rect (margin origin), or only the rects he already stands
  // in by their nearest edge (foreign escape; overlapping slot
  // rects contain him jointly), or only his OWN rect — plus any
  // solid rect overlapping it — when he is its worker leaving
  // from inside it. Otherwise
  // he leaves along the margin corridor outside every rect
  // (marginCorridorExit), and when no corridor reaches lawful
  // ground he WAITS where he stands — transit across crops is
  // never the fallback, and there is no escape-endpoint A*
  // fallthrough that could route him across.
  if (respectFields) {
    const originCell = worldToCell(fromX, fromZ);
    if (
      originCell &&
      grid.fieldCells?.[originCell.id] === 1 &&
      // Starting in his OWN allowed field on a work trip is the
      // one case that needs no exit leg; any other field origin
      // (foreign margin, leaving work, stranded) exits first.
      originCell.id !== options?.allowedFieldCubeId
    ) {
      const fieldRects = collectFieldRects(grid.cubes);
      const solidRects = collectSolidRects(grid.cubes);
      // Every rect containing the origin, field or solid:
      // overlapping slot rects (farm+farm deduped above,
      // house+farm, farm+house) contain him jointly, and the
      // escape leg may cross each of them to leave — never any
      // rect he is not already inside.
      const originFieldRects = fieldRects.filter((f) =>
        pointInOpenRect(fromX, fromZ, f.rect)
      );
      const originRects: FootprintRect[] = [
        ...originFieldRects.map((f) => f.rect),
        ...solidRects.filter((r) => pointInOpenRect(fromX, fromZ, r)),
      ];
      const ownRect =
        options?.exitOnlyFieldCubeId !== undefined &&
        originFieldRects.some(
          (f) => f.cubeId === options.exitOnlyFieldCubeId
        );
      const centre = cellToWorldCenter(originCell.row, originCell.col);
      const half = CELL_SIZE / 2;
      const clampIn = (v: number, c: number) =>
        Math.max(c - half + 0.3, Math.min(c + half - 0.3, v));
      const exits: AnchorPoint[] = [
        { x: centre.x - half - 0.35, z: clampIn(fromZ, centre.z) },
        { x: centre.x + half + 0.35, z: clampIn(fromZ, centre.z) },
        { x: clampIn(fromX, centre.x), z: centre.z - half - 0.35 },
        { x: clampIn(fromX, centre.x), z: centre.z + half + 0.35 },
      ].sort(
        (a, b) =>
          Math.hypot(a.x - fromX, a.z - fromZ) -
          Math.hypot(b.x - fromX, b.z - fromZ)
      );
      const finishFromExit = (
        exitPts: AnchorPoint[]
      ): StreetPathResult => {
        const exit = exitPts[exitPts.length - 1];
        const rest = computeStreetPath(grid, exit.x, exit.z, destAnchor, {
          ...options,
          exitOnlyFieldCubeId: undefined,
        });
        const restPts =
          rest.waypoints.length > 0 &&
          Math.hypot(
            rest.waypoints[0].x - exit.x,
            rest.waypoints[0].z - exit.z
          ) < 0.35
            ? rest.waypoints.slice(1)
            : rest.waypoints;
        return {
          reachable: rest.reachable,
          waypoints: [...exitPts, ...restPts],
          cellPath: [
            { row: originCell.row, col: originCell.col },
            ...rest.cellPath,
          ],
        };
      };
      for (let i = 0; i < exits.length; i++) {
        const exit = exits[i];
        const exitCell = worldToCell(exit.x, exit.z);
        if (!exitCell) continue;
        const exitCube = grid.cubes[exitCell.id];
        if (!exitCube || exitCube.owner !== 'player') continue;
        if (grid.blocked[exitCell.id] === 1) continue;
        if (grid.fieldCells?.[exitCell.id] === 1) continue;
        if (isPointOverWaterForGrid(grid, exit.x, exit.z)) continue;
        if (
          isPointInsideAnyBuildingFootprint(exit.x, exit.z, grid.cubes)
        ) {
          continue;
        }
        // Segment law (blocker A): the leg itself, not just the
        // exit point. Foreign containing rects may be crossed
        // only as the nearest-edge escape from inside them
        // (i === 0 in nearest-first order); his own field rect
        // (and any solid rect overlapping it) may be crossed to
        // leave it; every other rect is a wall.
        const allowedRects =
          originRects.length > 0 && (ownRect || i === 0)
            ? new Set(originRects)
            : null;
        if (
          !corridorSegmentLawful(
            grid, fromX, fromZ, exit.x, exit.z,
            fieldRects, solidRects, allowedRects
          )
        ) {
          continue;
        }
        return finishFromExit([exit]);
      }
      const corridor = marginCorridorExit(
        grid, fromX, fromZ, fieldRects, solidRects, originRects
      );
      if (corridor !== null && corridor.length > 0) {
        return finishFromExit(corridor);
      }
      // No lawful exit exists right now: wait where he stands
      // rather than transit crops. Not a failed destination —
      // the next route attempt after a path opens succeeds.
      return {
        reachable: false,
        waypoints: [],
        cellPath: [{ row: originCell.row, col: originCell.col }],
        waitingForFieldExit: true,
      };
    }
  }
  const fieldLaw: FieldLawOptions = {
    respectFields,
    allowedFieldCubeId: options?.allowedFieldCubeId,
  };
  let startCell = findWalkableCellForPoint(
    grid,
    fromX,
    fromZ,
    options?.originApproachOffset,
    fieldLaw
  );
  if (!startCell && respectFields) {
    // Escape endpoint: already inside a field he may not be in
    // (spawn/stranding/legacy save) — he walks OUT, never across.
    const c = worldToCell(fromX, fromZ);
    if (c && grid.fieldCells?.[c.id] === 1) startCell = { row: c.row, col: c.col };
  }

  // If the agent somehow started on an isolated blocked cell with no walkable neighbor, stay put & wait
  if (!startCell) {
    return { reachable: false, waypoints: [], cellPath: [] };
  }

  const destCell = findWalkableCellForPoint(
    grid,
    destAnchor.x,
    destAnchor.z,
    options?.destApproachOffset,
    fieldLaw,
    4
  );

  const destCubeId = options?.destCubeId;
  const isFieldDest =
    options?.destThemeId != null && WALKABLE_FIELD_THEMES.has(options.destThemeId);
  const allowedFieldCubeId =
    options?.allowedFieldCubeId ??
    (!respectFields && isFieldDest ? destCubeId : undefined);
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
  // V3.1056 deck step law (same definition as planCellRoute):
  // no side entry/exit of a sea deck, no side-to-side step
  // between parallel decks; junction transfer is lawful.
  const seaSet = new Set(grid.cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => `${c.row},${c.col}`));

  // Open-area preference (owner: «يمشوا في مناطق الفارغه»): a cell
  // hugging buildings/fields/water, a pinch cell, or a cell with
  // bodies in it costs extra, so equal-length routes choose the
  // open corridor and the uncrowded street. Minimum step stays 1,
  // so the Manhattan heuristic remains admissible.
  const cellPenalty = new Float32Array(total);
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const idx = r * GRID_SIZE + c;
      let pen = 0;
      for (const [dr, dc] of CARDINAL_DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
        const nIdx = nr * GRID_SIZE + nc;
        if (grid.blocked[nIdx] === 1 || grid.fieldCells?.[nIdx] === 1) pen += 0.22;
      }
      if (grid.pinchCells[idx] === 1) pen += 0.6;
      cellPenalty[idx] = Math.min(pen, 1.2);
    }
  }
  if (options?.avoidPoints) {
    for (const pt of options.avoidPoints) {
      const cell = worldToCell(pt.x, pt.z);
      if (cell) {
        cellPenalty[cell.id] = Math.min(cellPenalty[cell.id] + 0.9, 2.4);
      }
    }
  }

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
        if (!bridgeStepLawful(seaSet, grid.bridges ?? [],
          { r: cr, c: cc }, { r: nr, c: nc })) continue;
        const nIdx = nr * GRID_SIZE + nc;
        if (closed[nIdx]) continue;
        // Farm law: never expand into a field cell that is not the
        // walker's own workplace field (goal included — a stranger
        // whose destination sits inside a farm simply cannot arrive
        // there; the fallback waits on lawful ground).
        if (
          respectFields &&
          grid.fieldCells?.[nIdx] === 1 &&
          grid.cubes[nIdx]?.id !== options?.allowedFieldCubeId
        ) {
          continue;
        }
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

        const tentativeG = gScore[current] + 1 + cellPenalty[nIdx];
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
    // Wider detour corners before giving up the point: an unchecked
    // straight push could cross a field/building (farm law) — a
    // lawful near point beats a trespassing exact one.
    for (const off of [2, -2, 4, -4]) {
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz) || 1;
      const mid: AnchorPoint = {
        x: (ax + bx) / 2 + (-dz / len) * off,
        z: (az + bz) / 2 + (dx / len) * off,
      };
      if (
        isSegmentClear(grid, ax, az, mid.x, mid.z, allowDoorCubeId, allowFieldCubeId) &&
        isSegmentClear(grid, mid.x, mid.z, bx, bz, allowDoorCubeId, allowFieldCubeId)
      ) {
        out.push(mid, { x: bx, z: bz });
        return;
      }
    }
    // No lawful connection to the exact point exists from here:
    // omit it rather than trespass. The walker resolves at the
    // last lawful waypoint (documented farm-law fallback).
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
      appendSafeTransition(
        waypoints, curX, curZ, center.x, center.z, originCubeId,
        originCubeId !== undefined && originCubeId === allowedFieldCubeId
          ? originCubeId
          : allowedFieldCubeId
      );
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
  destCubeId?: number,
  allowedFieldCubeId?: number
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
      !isPointOverWaterForGrid(grid, cand.x, cand.z) &&
      !isPointInsideAnyBuildingFootprint(
        cand.x, cand.z, grid.cubes, allowedFieldCubeId, false
      );
    const okIn =
      endpointLawful &&
      isSegmentClear(grid, prev.x, prev.z, cand.x, cand.z, undefined, allowedFieldCubeId);
    const okOut = isSegmentClear(
      grid,
      cand.x,
      cand.z,
      next.x,
      next.z,
      isFinalLeg ? destCubeId : undefined,
      allowedFieldCubeId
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
        // Farm law: a door's serving cell may not be someone else's
        // field; a field's own door is served by its own cube (its
        // farmer) or the lawful margin beside it.
        cell: findWalkableCellForPoint(
          g,
          anchors.doorstep.x,
          anchors.doorstep.z,
          anchors.approachOffset,
          {
            respectFields: true,
            allowedFieldCubeId: WALKABLE_FIELD_THEMES.has(themeId)
              ? cube.id
              : undefined,
          }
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
      // Farm law: fields are not transit for the town — components
      // are built over lawful walking cells only.
      if (grid.fieldCells?.[row * GRID_SIZE + col] === 1) continue;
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
          if (grid.fieldCells?.[nr * GRID_SIZE + nc] === 1) continue;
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
  const unreachable = doors.filter((d) => {
    if (!d.cell) return true;
    if (comp[d.cell.row * GRID_SIZE + d.cell.col] === mainComp) return false;
    // A field's own door stands in its field cell: reachable when a
    // lawful walking cell of the main component touches the field
    // (its farmer steps in from the street; nobody crosses through).
    if (grid.fieldCells?.[d.cell.row * GRID_SIZE + d.cell.col] === 1) {
      for (const [dr, dc] of CARDINAL_DIRS) {
        const nr = d.cell.row + dr;
        const nc = d.cell.col + dc;
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
        if (comp[nr * GRID_SIZE + nc] === mainComp) return false;
      }
    }
    return true;
  });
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
