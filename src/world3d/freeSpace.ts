// FREE-SPACE LAW — placement half (owner, 2026-12-05 22:38).
//
// The door-jam fix (2026-12-05) covered ROUTING: corridor-respecting
// paths go around gaps narrower than two citizens abreast. This module
// is the LAYOUT half, the rule the owner stated in his own words:
// «انا قايل يكون فيه مساحه فراغ بين المباني بتتعمل تلقائي عشان يعدوا»
// — the free space between buildings is made AUTOMATICALLY, so citizens
// can pass. Two laws, one number:
//
//   MIN_CORRIDOR_FREE_WIDTH = 2.0 (streetPathing.ts): a gap between
//   two building footprints must be at least 2.0 units wide — two
//   citizens abreast (passing centre distance 1.05 + two body radii
//   0.46) — and a building's doorstep and entrance lane must each be
//   a lawful standing point under the same rule.
//
// What this module does:
//   1. measureSeams — every pairwise building gap in a layout, with
//      pass/fail against the 2.0 rule (the genesis audit, §b).
//   2. auditDoorsteps — every doorstep + entrance lane against the
//      lawful-standing rule (freeSpansAt max >= passing distance).
//   3. validateFreeSpaceForCandidate — the placement validator (§a):
//      a trial building is refused when its footprint would kill a
//      two-abreast corridor, when its own doorstep/entrance would sit
//      in a pinch, or when it would pinch a neighbour's doorstep that
//      is lawful today. Existing layouts are never re-judged — only
//      the trial placement (grandfathering, like the door-reachability
//      clearance in validatePlacementClearance).
//
// Scope notes:
//   - Worked fields ARE walls to everyone except their own farmer (owner
//     farm law, 2026-12-07): their rects are obstacles, a field
//     candidate obeys the seam check, and a building beside a field
//     must leave the same walking corridor as beside a building.
//   - Widened spacing (owner, 2026-12-07 «وسع كمان تباعد اكتر بين
//     المباني تلقائي عشان ناس تمشي براحتها»): a NEW placement must
//     leave WIDE_BUILDING_SEAM (2.6u, was 2.0) against every other
//     building/field, with ONE exception: the two halves of the
//     SAME plot (duplex pair on one cube, seam 2.098) keep the 2.0
//     corridor law — that gap is one plot's diagonal corner, not a
//     street. A half building on the NEXT cube facing a duplex is
//     a street seam and obeys 2.6 like everything else (senior
//     review blocker 3). Existing layouts are never moved or
//     re-judged.
//   - Sea is water, not a building: a sea candidate is exempt here —
//     sea placement is governed by the door-reachability clearance.
//     A land building's doorstep/entrance is still checked against
//     water (a lane over water is not a lane).
//   - Rects are the footprint rects from anchors.ts — the same rects
//     the movement layer measures spans against — so the layout law
//     and the routing law can never disagree about a gap.
import { GRID_SIZE, THEMES } from '../game/constants';
import type { Cube, SlotIndex, ThemeId } from '../game/types';
import {
  getBuildingAnchors,
  getBuildingFootprintRect,
  isPointOverWater,
  type AnchorPoint,
  type FootprintRect,
} from './anchors';
import {
  buildStreetGrid,
  CITIZEN_PASSING_CENTRE_DISTANCE,
  freeSpansAt,
  MIN_CORRIDOR_FREE_WIDTH,
  WIDE_BUILDING_SEAM,
  type StreetGrid,
} from './streetPathing';
import { cellToWorldCenter, PLAYABLE_HALF } from './worldMath';

/** Float slack: a seam computed as exactly 2.0 must pass, not fail on binary noise. */
const EPS = 1e-9;

export interface PlacedBuilding {
  key: string;
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  rect: FootprintRect;
}

function buildingKey(cubeId: number, slot: SlotIndex): string {
  return `${cubeId}:${slot}`;
}

/**
 * Every solid player-owned building on the board (both slots),
 * fields included (farm law: a field edge is a wall to the town).
 * Sea is water, not a building, and is not listed.
 */
export function listSolidBuildingRects(cubes: Cube[]): PlacedBuilding[] {
  const out: PlacedBuilding[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const cellCenter = cellToWorldCenter(cube.row, cube.col);
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const entry of slots) {
      const themeId = entry.themeId;
      if (!themeId || themeId === 'sea') continue;
      out.push({
        key: buildingKey(cube.id, entry.slot),
        cubeId: cube.id,
        slot: entry.slot,
        themeId,
        rect: getBuildingFootprintRect(
          themeId,
          THEMES[themeId].footprint,
          entry.slot,
          cellCenter
        ),
      });
    }
  }
  return out;
}

/**
 * Shortest distance between two footprint rects: the axis gaps when
 * the rects are separated on an axis (0 on an overlapping axis),
 * combined as a corner distance. Two rects side by side return their
 * wall-to-wall gap; two rects diagonal to each other return the
 * corner-to-corner distance — the narrowest passage between them.
 */
export function rectSeamWidth(a: FootprintRect, b: FootprintRect): number {
  const gapX = Math.max(b.minX - a.maxX, a.minX - b.maxX);
  const gapZ = Math.max(b.minZ - a.maxZ, a.minZ - b.maxZ);
  return Math.hypot(Math.max(gapX, 0), Math.max(gapZ, 0));
}

/**
 * The seam a NEW placement must leave against this pair: wide
 * (2.6) for every pair except the two halves of the same cube
 * (the within-plot duplex pair), which keeps the classic
 * two-abreast corridor (2.0). Cross-plot half/half seams are
 * streets and obey the widened law.
 */
export function requiredSeamWidth(a: PlacedBuilding, b: PlacedBuilding): number {
  const samePlotDuplex =
    a.cubeId === b.cubeId &&
    THEMES[a.themeId].footprint === 'half' &&
    THEMES[b.themeId].footprint === 'half';
  return samePlotDuplex ? MIN_CORRIDOR_FREE_WIDTH : WIDE_BUILDING_SEAM;
}

export interface SeamMeasurement {
  a: PlacedBuilding;
  b: PlacedBuilding;
  /** Wall-to-wall (or corner-to-corner) free width between the footprints. */
  width: number;
  passes: boolean;
}

/** Every pairwise seam in the layout, narrowest first. */
export function measureSeams(cubes: Cube[]): SeamMeasurement[] {
  const buildings = listSolidBuildingRects(cubes);
  const out: SeamMeasurement[] = [];
  for (let i = 0; i < buildings.length; i++) {
    for (let j = i + 1; j < buildings.length; j++) {
      const width = rectSeamWidth(buildings[i].rect, buildings[j].rect);
      out.push({
        a: buildings[i],
        b: buildings[j],
        width,
        passes: width >= MIN_CORRIDOR_FREE_WIDTH - EPS,
      });
    }
  }
  out.sort((x, y) => x.width - y.width);
  return out;
}

export function seamViolations(cubes: Cube[]): SeamMeasurement[] {
  return measureSeams(cubes).filter((s) => !s.passes);
}

function seaCoordsOf(cubes: Cube[]): AnchorPoint[] {
  return cubes
    .filter(
      (c) =>
        c.owner === 'player' &&
        (c.themeId === 'sea' || c.secondThemeId === 'sea')
    )
    .map((c) => cellToWorldCenter(c.row, c.col));
}

export interface DoorstepMeasurement {
  key: string;
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  doorstep: AnchorPoint;
  /** Two-abreast centre span at the doorstep (lawful when >= passing distance). */
  doorstepSpanMax: number;
  /** Points stepping out from the doorstep along its approach, 0.85 apart. */
  entranceLane: Array<{ point: AnchorPoint; spanMax: number; lawful: boolean }>;
  lawful: boolean;
}

function isLawfulStandingPoint(
  grid: StreetGrid,
  seaCoords: AnchorPoint[],
  x: number,
  z: number
): { spanMax: number; lawful: boolean } {
  if (seaCoords.length > 0 && isPointOverWater(x, z, seaCoords)) {
    return { spanMax: 0, lawful: false };
  }
  const spanMax = freeSpansAt(grid, x, z).max;
  return {
    spanMax,
    lawful: spanMax >= CITIZEN_PASSING_CENTRE_DISTANCE - EPS,
  };
}

/**
 * Every solid building's doorstep + entrance lane against the
 * lawful-standing rule. A doorstep is lawful when a citizen can stand
 * on it two-abreast and take one step out of the door; further lane
 * steps are reported for the audit but do not fail the building (see
 * auditDoorsteps — the full straight lane would demand ~3.9 units,
 * not the 2.0 rule).
 */
export function auditDoorsteps(
  cubes: Cube[],
  grid?: StreetGrid
): DoorstepMeasurement[] {
  const seaCoords = seaCoordsOf(cubes);
  const g = grid ?? buildStreetGrid(cubes, seaCoords);
  const out: DoorstepMeasurement[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const cellCenter = cellToWorldCenter(cube.row, cube.col);
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const entry of slots) {
      const themeId = entry.themeId;
      if (!themeId || themeId === 'sea') continue;
      const anchors = getBuildingAnchors(
        themeId,
        THEMES[themeId].footprint,
        entry.slot,
        cellCenter,
        { cubes, seaCoords, row: cube.row, col: cube.col }
      );
      const door = isLawfulStandingPoint(
        g,
        seaCoords,
        anchors.doorstep.x,
        anchors.doorstep.z
      );
      // Entrance lane: steps out of the door along its approach. The
      // lane ends at the world's edge (like the bakery queue spots,
      // it stops at the first invalid spot) — a door at the board's
      // edge is not pinched by the edge. What the law requires of the
      // entrance is that the citizen can stand at the door AND take
      // one step out of it; further steps are reported, not blocking
      // (a citizen leaving a door turns sideways — demanding the full
      // straight lane would raise the effective gap to ~3.9, which is
      // not the 2.0 rule the owner stated).
      const lane: DoorstepMeasurement['entranceLane'] = [];
      for (let k = 1; k <= 3; k++) {
        const px =
          anchors.doorstep.x + anchors.approachOffset.dCol * k * 0.85;
        const pz =
          anchors.doorstep.z + anchors.approachOffset.dRow * k * 0.85;
        if (Math.abs(px) > PLAYABLE_HALF - 0.5 || Math.abs(pz) > PLAYABLE_HALF - 0.5) break;
        const step = isLawfulStandingPoint(g, seaCoords, px, pz);
        lane.push({ point: { x: px, z: pz }, spanMax: step.spanMax, lawful: step.lawful });
      }
      out.push({
        key: buildingKey(cube.id, entry.slot),
        cubeId: cube.id,
        slot: entry.slot,
        themeId,
        doorstep: anchors.doorstep,
        doorstepSpanMax: door.spanMax,
        entranceLane: lane,
        lawful: door.lawful && (lane.length === 0 || lane[0].lawful),
      });
    }
  }
  return out;
}

export interface FreeSpaceAudit {
  seams: SeamMeasurement[];
  seamViolations: SeamMeasurement[];
  doorsteps: DoorstepMeasurement[];
  doorstepViolations: DoorstepMeasurement[];
  /** Cells whose centre is a corridor pinch (no two-abreast span on either axis). */
  pinchCells: number[];
  passes: boolean;
}

/** The whole-layout audit: seams + doorsteps + pinch cells. */
export function auditFreeSpaceLayout(cubes: Cube[]): FreeSpaceAudit {
  const seaCoords = seaCoordsOf(cubes);
  const grid = buildStreetGrid(cubes, seaCoords);
  const seams = measureSeams(cubes);
  const doorsteps = auditDoorsteps(cubes, grid);
  const pinchCells: number[] = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    if (grid.pinchCells[i] === 1) pinchCells.push(i);
  }
  const seamViolations = seams.filter((s) => !s.passes);
  const doorstepViolations = doorsteps.filter((d) => !d.lawful);
  return {
    seams,
    seamViolations,
    doorsteps,
    doorstepViolations,
    pinchCells,
    passes: seamViolations.length === 0 && doorstepViolations.length === 0,
  };
}

export type FreeSpaceViolationKind =
  | 'seam'
  | 'own-doorstep'
  | 'own-entrance'
  | 'neighbour-doorstep';

export interface FreeSpaceViolation {
  kind: FreeSpaceViolationKind;
  detail: string;
  /** The existing building this placement collides with, when one
   *  is named — so the refusal can name it to the player
   *  (V3.365: one generic «مساحة أوسع» for every plot taught
   *  nothing about what to fix). */
  otherThemeId?: ThemeId;
  otherCubeId?: number;
}

export interface FreeSpaceValidation {
  ok: boolean;
  violations: FreeSpaceViolation[];
}

/**
 * Placement validator — the free-space law for ONE new building.
 * Refuses when the trial building's footprint would leave less than
 * a two-abreast corridor to any existing solid building, when its own
 * doorstep or entrance lane would sit in a pinch (or over water), or
 * when it would pinch a neighbour's doorstep that is lawful today.
 * A doorstep that is ALREADY unlawful before the placement is
 * grandfathered — this validator judges only what the new building
 * breaks, never the existing layout.
 */
export function validateFreeSpaceForCandidate(
  cubes: Cube[],
  targetCube: Cube,
  themeId: ThemeId,
  slot: SlotIndex
): FreeSpaceValidation {
  const violations: FreeSpaceViolation[] = [];
  // Sea is water, not a building — its placement is governed by the
  // door-reachability clearance, not by building-to-building seams.
  if (themeId === 'sea') return { ok: true, violations };

  const beforeDoorsteps = auditDoorsteps(cubes);
  const beforeLawful = new Map(
    beforeDoorsteps.map((d) => [d.key, d.lawful] as const)
  );

  // V3.98: the trial building stands as a player building even when
  // the target plot is still neutral — otherwise seams/doorsteps
  // (player-only lists) never see it, approval passes a plot that
  // construction then rejects forever (measured: tannery reverted).
  const trial = cubes.map((c) =>
    c.id === targetCube.id
      ? slot === 0
        ? { ...c, owner: 'player' as const, themeId }
        : { ...c, owner: 'player' as const, secondThemeId: themeId }
      : c
  );

  // (1) Footprint seams — fields included (farm law + widened
  // spacing): the candidate must leave the required seam against
  // every existing solid building/field.
  {
    const candidateKey = buildingKey(targetCube.id, slot);
    for (const seam of measureSeams(trial)) {
      if (seam.a.key !== candidateKey && seam.b.key !== candidateKey) continue;
      const required = requiredSeamWidth(seam.a, seam.b);
      if (seam.width >= required - EPS) continue;
      const other = seam.a.key === candidateKey ? seam.b : seam.a;
      violations.push({
        kind: 'seam',
        otherThemeId: other.themeId,
        otherCubeId: other.cubeId,
        detail:
          `seam ${themeId}@${targetCube.id}s${slot} ↔ ` +
          `${other.themeId}@${other.cubeId}s${other.slot} is ` +
          `${seam.width.toFixed(2)} (< ${required.toFixed(1)})`,
      });
    }
  }

  // (2) Own doorstep + entrance lane, and (3) neighbours' doorsteps.
  const afterDoorsteps = auditDoorsteps(trial);
  const candidateKey = buildingKey(targetCube.id, slot);
  for (const d of afterDoorsteps) {
    if (d.key === candidateKey) {
      if (d.doorstepSpanMax < CITIZEN_PASSING_CENTRE_DISTANCE - EPS) {
        violations.push({
          kind: 'own-doorstep',
          detail:
            `doorstep of ${themeId}@${targetCube.id}s${slot} ` +
            `(${d.doorstep.x.toFixed(2)}, ${d.doorstep.z.toFixed(2)}) ` +
            `has centre span ${d.doorstepSpanMax.toFixed(2)} ` +
            `(< ${CITIZEN_PASSING_CENTRE_DISTANCE})`,
        });
      }
      const badStep = d.entranceLane.length > 0 && !d.entranceLane[0].lawful
        ? d.entranceLane[0]
        : undefined;
      if (badStep) {
        violations.push({
          kind: 'own-entrance',
          detail:
            `entrance lane of ${themeId}@${targetCube.id}s${slot} ` +
            `is pinched at (${badStep.point.x.toFixed(2)}, ${badStep.point.z.toFixed(2)})`,
        });
      }
    } else if (beforeLawful.get(d.key) === true && !d.lawful) {
      violations.push({
        kind: 'neighbour-doorstep',
        otherThemeId: d.themeId,
        otherCubeId: d.cubeId,
        detail:
          `doorstep of ${d.themeId}@${d.cubeId}s${d.slot} ` +
          `would be pinched by ${themeId}@${targetCube.id}s${slot}`,
      });
    }
  }

  return { ok: violations.length === 0, violations };
}
