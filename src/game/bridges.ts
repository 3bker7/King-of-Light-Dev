/**
 * V3.53 — bridges (owner screenshot 2026-12-11: «ازاي بيمشوا ع
 * البحر ومفيش كبري اتبنا»). A bridge is infrastructure, not a
 * building theme: it never produces, employs, or eats a plot's
 * economy. Two kinds the king chooses between: wooden (spans 1
 * cell, cheap) and stone (spans 2 cells, dearer, wider deck).
 *
 * V3.394 owner law (2026-12-16): «كوبري يتعمل ف اي مكان مش شرط
 * بحر» — a bridge builds on ANY terrain (dry land, sea, river),
 * not sea only, and connected segments merge into ONE structure
 * logically and visually like a real bridge: continuous deck and
 * rails with no gap or overlap, a shared support at the joint
 * (never duplicated), and the placement preview names the
 * connection before building. Demolishing a middle segment splits
 * the structure cleanly; the remaining segments keep their own
 * free-end abutments. People cross on the deck; without a bridge
 * water is never walkable.
 *
 * V3.1056 — ONE connection definition, matching deck geometry
 * (bridgeConnection): collinear end-to-end, or perpendicular
 * end-to-side with a junction apron reaching the side deck's edge
 * and a matching rail gap. Side-by-side touch alone is NOT a
 * connection — parallel decks keep a real gap of water/ground
 * between them, so they are separate structures and no route may
 * step between them over sea. A wood/stone collinear joint widens
 * the narrow deck gradually (transition flare) to the wide width.
 */
import type { Cube } from './types';

export type BridgeKind = 'wooden' | 'stone';
export type BridgeDir = 'E' | 'S';

export interface Bridge {
  id: number;
  kind: BridgeKind;
  /** First spanned cell. */
  row: number;
  col: number;
  /** Span direction: E = east across columns, S = south across rows. */
  dir: BridgeDir;
}

export const BRIDGE_DEFS: Record<
  BridgeKind,
  { kind: BridgeKind; nameAr: string; span: 1 | 2; cost: number; descAr: string }
> = {
  wooden: {
    kind: 'wooden', nameAr: 'كوبري خشبي', span: 1, cost: 50,
    descAr: 'يعبر قطعة، يتصل من طرفه بالمجاور',
  },
  stone: {
    kind: 'stone', nameAr: 'كوبري حجري', span: 2, cost: 120,
    descAr: 'يعبر قطعتين بسطح أوسع، يتصل من طرفه',
  },
};

/** Drawn deck widths (world units) — single source for mesh,
 *  street strip law and junction geometry. */
export const BRIDGE_DECK_WIDTH: Record<BridgeKind, number> = {
  wooden: 3.2, stone: 4.6,
};

export function bridgeCells(b: Bridge): Array<{ r: number; c: number }> {
  const span = BRIDGE_DEFS[b.kind].span;
  const out: Array<{ r: number; c: number }> = [];
  for (let i = 0; i < span; i++) {
    out.push(b.dir === 'E'
      ? { r: b.row, c: b.col + i }
      : { r: b.row + i, c: b.col });
  }
  return out;
}

export function isSeaCube(
  cube: Pick<Cube, 'themeId' | 'secondThemeId' | 'naturalFeature'> | undefined,
): boolean {
  // V3.588: both slots — a sea built in the second slot is water.
  return !!cube && (cube.themeId === 'sea' || cube.secondThemeId === 'sea'
    || cube.naturalFeature === 'sea');
}

/** Terrain a deck may cross: anything except a standing building,
 *  a village, or private property. Sea/forest themes are terrain. */
function bridgeBlockedByBuilding(cube: Cube): boolean {
  const terrain = (t: string | null | undefined) =>
    !t || t === 'sea' || t === 'forest';
  return !terrain(cube.themeId) || !terrain(cube.secondThemeId)
    || cube.isVillage === true
    || typeof cube.privateOwnerId === 'number';
}

export type BridgeConnectionKind = 'end-to-end' | 'end-to-side';

export interface BridgeConnection {
  kind: BridgeConnectionKind;
  aId: number;
  bId: number;
  /** end-to-side only: segment whose END meets the other's side. */
  endBridgeId?: number;
  /** end-to-side only: segment whose SIDE is met. */
  sideBridgeId?: number;
  /** end-to-side only: which end of endBridge meets the side. */
  end?: 'start' | 'end';
  /** end-to-side only: side-bridge cell the junction lands on. */
  junctionCell?: { r: number; c: number };
}

/** Cell just beyond a segment end (start = before first cell). */
function bridgeEndBeyond(
  b: Bridge, end: 'start' | 'end',
): { r: number; c: number } {
  const cells = bridgeCells(b);
  const cell = end === 'start' ? cells[0] : cells[cells.length - 1];
  const step = end === 'start' ? -1 : 1;
  return b.dir === 'E'
    ? { r: cell.r, c: cell.c + step }
    : { r: cell.r + step, c: cell.c };
}

/**
 * THE connection definition (V3.1056), matching deck geometry:
 * - end-to-end: same axis, same line, cell intervals adjacent —
 *   decks meet exactly at the shared cell boundary.
 * - end-to-side: one segment's end faces the other's side cell —
 *   its junction apron reaches that deck's edge (bridgeDeckPlan)
 *   and the side rail opens a gap there, so the surface is one.
 * Side-by-side parallel touch and diagonal touch are NOT
 * connections: parallel decks keep a real gap between them.
 */
export function bridgeConnection(
  a: Bridge, b: Bridge,
): BridgeConnection | null {
  if (a.id === b.id && a.id !== 0) return null;
  const cellsA = bridgeCells(a);
  const cellsB = bridgeCells(b);
  const inCells = (cells: Array<{ r: number; c: number }>,
    p: { r: number; c: number }) =>
    cells.some((c) => c.r === p.r && c.c === p.c);
  if (a.dir === b.dir) {
    const sameLine = a.dir === 'E' ? a.row === b.row : a.col === b.col;
    if (!sameLine) return null;
    const endToEnd =
      inCells(cellsB, bridgeEndBeyond(a, 'start'))
      || inCells(cellsB, bridgeEndBeyond(a, 'end'));
    return endToEnd
      ? { kind: 'end-to-end', aId: a.id, bId: b.id } : null;
  }
  for (const [endBridge, sideBridge, sideCells] of [
    [a, b, cellsB], [b, a, cellsA],
  ] as const) {
    for (const end of ['start', 'end'] as const) {
      const beyond = bridgeEndBeyond(endBridge, end);
      if (inCells(sideCells, beyond)) {
        return {
          kind: 'end-to-side', aId: a.id, bId: b.id,
          endBridgeId: endBridge.id, sideBridgeId: sideBridge.id,
          end, junctionCell: beyond,
        };
      }
    }
  }
  return null;
}

export function bridgesConnected(a: Bridge, b: Bridge): boolean {
  return bridgeConnection(a, b) !== null;
}

/** Bridges truly connected to this candidate (deck geometry). */
export function bridgeNeighbours(
  bridges: readonly Bridge[],
  candidate: Bridge,
): Bridge[] {
  return bridges.filter((b) => bridgesConnected(b, candidate));
}

/** Every joined pair (connected segments = one structure). */
export function bridgeJoins(
  bridges: readonly Bridge[],
): Array<{ aId: number; bId: number }> {
  const out: Array<{ aId: number; bId: number }> = [];
  for (let i = 0; i < bridges.length; i++) {
    for (const n of bridgeNeighbours(bridges.slice(i + 1), bridges[i])) {
      out.push({ aId: bridges[i].id, bId: n.id });
    }
  }
  return out;
}

/** Connected components: each array is ONE merged structure. */
export function bridgeStructures(bridges: readonly Bridge[]): Bridge[][] {
  const byId = new Map(bridges.map((b) => [b.id, b]));
  const seen = new Set<number>();
  const out: Bridge[][] = [];
  for (const b of bridges) {
    if (seen.has(b.id)) continue;
    const comp: Bridge[] = [];
    const queue = [b];
    seen.add(b.id);
    while (queue.length) {
      const cur = queue.pop()!;
      comp.push(cur);
      for (const n of bridgeNeighbours(bridges, cur)) {
        if (!seen.has(n.id) && byId.has(n.id)) {
          seen.add(n.id);
          queue.push(n);
        }
      }
    }
    out.push(comp);
  }
  return out;
}

export interface BridgeDeckPlan {
  /** Deck length along its axis (world units, cell = 10). */
  length: number;
  /** Deck centre offset along its axis from the segment centre. */
  centerOffset: number;
  /** Base deck width (BRIDGE_DECK_WIDTH of this kind). */
  width: number;
  joinedStart: boolean;
  joinedEnd: boolean;
  /** Extension past the start/end cell boundary: free abutment
   *  2.5, end-to-end joint 0, end-to-side junction apron reaching
   *  the side deck's edge (5 - sideWidth/2). */
  startExtension: number;
  endExtension: number;
  /** Rail-post offsets along the axis; an end-to-end joint post
   *  is owned by the lower bridge id only, never drawn twice. */
  postOffsets: number[];
  /** Pier offsets along the axis; same shared-joint ownership. */
  pierOffsets: number[];
  /** Rail openings where a perpendicular segment joins this
   *  deck's side: side -1/+1 (lateral sign), centre offset along
   *  the axis, opening width = joining deck width. */
  railGaps: Array<{ side: -1 | 1; centerOffset: number; width: number }>;
  /** Wood/stone collinear joints: the narrow deck widens
   *  gradually over `length` to the wide deck's width at the
   *  joint — a visible transition, never an abrupt step. */
  transitions: Array<{
    end: 'start' | 'end'; fromWidth: number; toWidth: number;
    length: number;
  }>;
}

/** Deck width at an axis offset (transition flare included). */
export function bridgeDeckWidthAt(
  plan: BridgeDeckPlan, axisOffset: number,
): number {
  let width = plan.width;
  for (const t of plan.transitions) {
    // Joint boundary sits at the span end; flare runs inward.
    const joint = t.end === 'end'
      ? plan.centerOffset + plan.length / 2 - plan.endExtension
      : plan.centerOffset - plan.length / 2 + plan.startExtension;
    const inward = t.end === 'end' ? joint - axisOffset : axisOffset - joint;
    if (inward >= 0 && inward <= t.length) {
      const f = 1 - inward / t.length;
      width = Math.max(width,
        t.fromWidth + (t.toWidth - t.fromWidth) * f);
    }
  }
  return width;
}

/**
 * Merged-deck geometry for one segment, from the ONE connection
 * definition. Free end: 2.5-unit abutment onto the ground.
 * End-to-end joint: extends 0, decks meet exactly at the cell
 * boundary. End-to-side junction: apron extends to the side
 * deck's edge and that deck's rail opens a gap, so the walking
 * surface is continuous with no gap and no overlap.
 */
export function bridgeDeckPlan(
  bridge: Bridge,
  bridges: readonly Bridge[],
): BridgeDeckPlan {
  const span = BRIDGE_DEFS[bridge.kind].span;
  const half = span * 5;
  const cells = bridgeCells(bridge);
  const width = BRIDGE_DECK_WIDTH[bridge.kind];
  type EndJoin = {
    other: Bridge; kind: BridgeConnectionKind;
  } | undefined;
  let startJoin: EndJoin;
  let endJoin: EndJoin;
  const railGaps: BridgeDeckPlan['railGaps'] = [];
  for (const other of bridges) {
    if (other.id === bridge.id) continue;
    const conn = bridgeConnection(bridge, other);
    if (!conn) continue;
    if (conn.kind === 'end-to-end') {
      const beyondStart = bridgeEndBeyond(bridge, 'start');
      const otherCells = bridgeCells(other);
      if (otherCells.some((c) => c.r === beyondStart.r
        && c.c === beyondStart.c)) {
        startJoin = { other, kind: conn.kind };
      } else {
        endJoin = { other, kind: conn.kind };
      }
    } else if (conn.endBridgeId === bridge.id) {
      if (conn.end === 'start') startJoin = { other, kind: conn.kind };
      else endJoin = { other, kind: conn.kind };
    } else if (conn.sideBridgeId === bridge.id && conn.junctionCell) {
      // Junction centre along this axis = joining segment's
      // centreline; side = which lateral side it approaches from.
      const otherCells = bridgeCells(other);
      const endCell = conn.end === 'start'
        ? otherCells[0] : otherCells[otherCells.length - 1];
      const first = cells[0];
      const last = cells[cells.length - 1];
      const centerOffset = bridge.dir === 'E'
        ? (conn.junctionCell.c - (first.c + last.c) / 2) * 10
        : (conn.junctionCell.r - (first.r + last.r) / 2) * 10;
      const side = (bridge.dir === 'E'
        ? Math.sign(endCell.r - bridge.row)
        : Math.sign(endCell.c - bridge.col)) as -1 | 1;
      railGaps.push({
        side, centerOffset, width: BRIDGE_DECK_WIDTH[other.kind],
      });
    }
  }
  const extension = (join: EndJoin): number => {
    if (!join) return 2.5;
    if (join.kind === 'end-to-end') return 0;
    return 5 - BRIDGE_DECK_WIDTH[join.other.kind] / 2;
  };
  const startExtension = extension(startJoin);
  const endExtension = extension(endJoin);
  const start = -half - startExtension;
  const end = half + endExtension;
  // Posts every 5 units from the start boundary; an end-to-end
  // joint post belongs to the lower id so the pair shares one.
  const postOffsets: number[] = [];
  for (let x = start; x <= end + 0.001; x += 5) {
    const atStartJoint = startJoin?.kind === 'end-to-end'
      && Math.abs(x - start) < 0.001;
    const atEndJoint = endJoin?.kind === 'end-to-end'
      && Math.abs(x - end) < 0.001;
    if (atStartJoint && startJoin && bridge.id > startJoin.other.id) continue;
    if (atEndJoint && endJoin && bridge.id > endJoin.other.id) continue;
    postOffsets.push(Math.round(x * 10) / 10);
  }
  // Piers under each spanned cell centre, plus one under each
  // joint boundary (end-to-end: lower id owns the shared pier;
  // junction apron: the end segment owns its boundary pier).
  const pierOffsets: number[] = cells.map((_, i) => -half + 5 + i * 10);
  if (startJoin && (startJoin.kind === 'end-to-side'
    || bridge.id < startJoin.other.id)) {
    pierOffsets.push(-half);
  }
  if (endJoin && (endJoin.kind === 'end-to-side'
    || bridge.id < endJoin.other.id)) {
    pierOffsets.push(half);
  }
  // Wood/stone transition: only the narrow deck flares.
  const transitions: BridgeDeckPlan['transitions'] = [];
  for (const [endName, join] of [
    ['start', startJoin], ['end', endJoin],
  ] as const) {
    if (join?.kind === 'end-to-end'
      && BRIDGE_DECK_WIDTH[join.other.kind] > width) {
      transitions.push({
        end: endName, fromWidth: width,
        toWidth: BRIDGE_DECK_WIDTH[join.other.kind],
        length: Math.min(5, span * 10),
      });
    }
  }
  return {
    length: end - start,
    centerOffset: (start + end) / 2,
    width,
    joinedStart: !!startJoin,
    joinedEnd: !!endJoin,
    startExtension,
    endExtension,
    postOffsets,
    pierOffsets: pierOffsets.sort((a, b) => a - b),
    railGaps,
    transitions,
  };
}

/**
 * Is an abstract point (cell centre = col*10, row*10) on any of
 * these bridges' real deck surfaces — main deck, junction apron
 * and transition flare included? `inset` shrinks the surface
 * (body radius) on the lateral sides only.
 */
export function isPointOnBridgeDeckGeometry(
  bridges: readonly Bridge[], x: number, z: number, inset = 0,
): boolean {
  return bridgeDeckAtGeometry(bridges, x, z, inset) !== undefined;
}

/** The bridge whose deck surface carries the point, if any. */
export function bridgeDeckAtGeometry(
  bridges: readonly Bridge[], x: number, z: number, inset = 0,
): Bridge | undefined {
  const rawAt = (px: number, pz: number, shrink: number) => {
    for (const bridge of bridges) {
      const plan = bridgeDeckPlan(bridge, bridges);
      const cells = bridgeCells(bridge);
      const cx = (cells[0].c + cells[cells.length - 1].c) / 2 * 10;
      const cz = (cells[0].r + cells[cells.length - 1].r) / 2 * 10;
      const axis = bridge.dir === 'E' ? px - cx : pz - cz;
      const lateral = bridge.dir === 'E' ? pz - cz : px - cx;
      const start = plan.centerOffset - plan.length / 2;
      const end = plan.centerOffset + plan.length / 2;
      if (axis < start || axis > end) continue;
      if (Math.abs(lateral)
        <= bridgeDeckWidthAt(plan, axis) / 2 - shrink) return bridge;
    }
    return undefined;
  };
  const direct = rawAt(x, z, inset);
  if (direct || inset <= 0) return direct;
  // Junction seam: the body disc may straddle two deck surfaces
  // (apron + side deck) while fitting neither alone with the
  // lateral inset. It is on deck iff its centre and disc boundary
  // all lie on some real deck surface (the union).
  const centre = rawAt(x, z, 0);
  if (!centre) return undefined;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    if (!rawAt(x + Math.cos(a) * inset, z + Math.sin(a) * inset, 0)) {
      return undefined;
    }
  }
  return centre;
}

export interface BridgeVerdict {
  ok: boolean;
  messageAr: string;
  bridge?: Bridge;
  /** Existing bridges this segment would merge with. */
  joinsBridgeIds?: number[];
}

export function validateBridge(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
  row: number,
  col: number,
  dir: BridgeDir,
  shareCubeIds?: ReadonlySet<number>,
): BridgeVerdict {
  const def = BRIDGE_DEFS[kind];
  const at = (r: number, c: number) =>
    cubes.find((x) => x.row === r && x.col === c);
  const candidate: Bridge = { id: 0, kind, row, col, dir };
  const cells = bridgeCells(candidate);
  for (const cell of cells) {
    const cube = at(cell.r, cell.c);
    if (!cube) {
      return {
        ok: false,
        messageAr: 'الكوبري لازم يكون جوه أرض المملكة — الموضع ده بره الخريطة',
      };
    }
    // V3.2277: no NEW deck over an estate-record
    // plot — the heirs' land even with seat empty.
    // Existing decks re-validate without the set
    // (street pathing), so standing bridges keep
    // their walkers.
    if (shareCubeIds && shareCubeIds.has(cube.id)) {
      return {
        ok: false,
        messageAr: 'دي تركة ورثة بأنصبة — الكوبري ما يتعملش\nفوق أرضهم، اختار مكان فاضي تاني',
      };
    }
    if (bridgeBlockedByBuilding(cube)) {
      return {
        ok: false,
        messageAr: 'فيه مبنى قائم هنا — الكوبري يتعمل في\nأي مكان فاضي، يابس أو بحر، بس مش\nفوق مبنى',
      };
    }
  }
  const taken = new Set(
    bridges.flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`)),
  );
  if (cells.some((c) => taken.has(`${c.r},${c.c}`))) {
    return { ok: false, messageAr: 'فيه كوبري مبني هنا أصلًا' };
  }
  const joins = bridgeNeighbours(bridges, candidate);
  return {
    ok: true,
    messageAr: joins.length > 0
      ? `موضع صالح — ${def.nameAr} بـ${def.cost} ذهب، هيكل واحد مع المجاور`
      : `موضع صالح — ${def.nameAr} بـ${def.cost} ذهب`,
    bridge: candidate,
    joinsBridgeIds: joins.map((b) => b.id),
  };
}

/**
 * Best valid bridge starting at (or covering) a tapped cell.
 * A placement that truly connects wins; direction aligns with an
 * adjacent existing bridge first, so a continuation segment runs
 * the same way as its neighbour.
 */
export function bridgeAtCell(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
  row: number,
  col: number,
  shareCubeIds?: ReadonlySet<number>,
): BridgeVerdict {
  const span = BRIDGE_DEFS[kind].span;
  const alignedDirs: BridgeDir[] = [];
  for (const b of bridges) {
    const touches = bridgeCells(b).some((c) =>
      Math.abs(c.r - row) + Math.abs(c.c - col) === 1);
    if (touches && !alignedDirs.includes(b.dir)) alignedDirs.push(b.dir);
  }
  const dirs = [...alignedDirs,
    ...(['E', 'S'] as BridgeDir[]).filter((d) => !alignedDirs.includes(d))];
  let firstReason = '';
  let firstOk: BridgeVerdict | undefined;
  for (const dir of dirs) {
    for (let back = 0; back < span; back++) {
      const r = dir === 'S' ? row - back : row;
      const c = dir === 'E' ? col - back : col;
      const verdict = validateBridge(
        cubes, bridges, kind, r, c, dir, shareCubeIds);
      if (verdict.ok) {
        // A placement that truly connects (deck geometry) wins
        // over a merely side-touching one.
        if ((verdict.joinsBridgeIds ?? []).length > 0) return verdict;
        firstOk ??= verdict;
      }
      if (!firstReason) firstReason = verdict.messageAr;
    }
  }
  return firstOk
    ?? { ok: false, messageAr: firstReason || 'لا يمكن بناء كوبري هنا' };
}

/** Every cell where this kind can start (placement preview). */
export function validBridgeCells(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
  shareCubeIds?: ReadonlySet<number>,
): Array<{ r: number; c: number }> {
  const out: Array<{ r: number; c: number }> = [];
  for (const cube of cubes) {
    if (bridgeAtCell(
      cubes, bridges, kind, cube.row, cube.col, shareCubeIds).ok) {
      out.push({ r: cube.row, c: cube.col });
    }
  }
  return out;
}

/**
 * May a walker step between two adjacent cells under deck law?
 * Entering/leaving a SEA deck cell is lawful only along that
 * deck's axis (through its end/abutment, or within the segment),
 * or across a true junction to a connected bridge's deck cell.
 * Side entry, side exit and side-to-side steps between parallel
 * decks cross the water beside the deck — never lawful. A deck
 * over dry land has ground beside it, so no restriction there.
 */
export function bridgeStepLawful(
  seaSet: ReadonlySet<string>,
  bridges: readonly Bridge[],
  from: { r: number; c: number },
  to: { r: number; c: number },
): boolean {
  const deckAt = (p: { r: number; c: number }) => bridges.find((b) =>
    bridgeCells(b).some((c) => c.r === p.r && c.c === p.c));
  const fromDeck = deckAt(from);
  const toDeck = deckAt(to);
  if (fromDeck && toDeck && fromDeck.id !== toDeck.id
    && bridgesConnected(fromDeck, toDeck)) return true;
  const alongAxis = (b: Bridge) => b.dir === 'E'
    ? from.r === to.r : from.c === to.c;
  if (fromDeck && seaSet.has(`${from.r},${from.c}`)
    && !alongAxis(fromDeck)) return false;
  if (toDeck && seaSet.has(`${to.r},${to.c}`)
    && !alongAxis(toDeck)) return false;
  return true;
}

/**
 * Cell route that never enters sea except on a bridge deck.
 * BFS over the 12x12 grid under bridgeStepLawful; null = no
 * lawful way across (the person stays at the bank — never
 * swims, never teleports, never steps between parallel decks).
 */
export function planCellRoute(
  seaSet: ReadonlySet<string>,
  bridges: readonly Bridge[],
  from: { r: number; c: number },
  to: { r: number; c: number },
): Array<{ r: number; c: number }> | null {
  const deck = new Set(
    bridges.flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`)),
  );
  const walkable = (r: number, c: number) =>
    r >= 0 && r < 12 && c >= 0 && c < 12
    && (!seaSet.has(`${r},${c}`) || deck.has(`${r},${c}`));
  if (!walkable(from.r, from.c) || !walkable(to.r, to.c)) return null;
  const prev = new Map<string, string>();
  const queue = [`${from.r},${from.c}`];
  prev.set(queue[0], '');
  while (queue.length) {
    const key = queue.shift()!;
    if (key === `${to.r},${to.c}`) break;
    const [r, c] = key.split(',').map(Number);
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nr = r + dr, nc = c + dc, nk = `${nr},${nc}`;
      if (!walkable(nr, nc) || prev.has(nk)) continue;
      if (!bridgeStepLawful(seaSet, bridges,
        { r, c }, { r: nr, c: nc })) continue;
      prev.set(nk, key);
      queue.push(nk);
    }
  }
  if (!prev.has(`${to.r},${to.c}`)) return null;
  const route: Array<{ r: number; c: number }> = [];
  let key = `${to.r},${to.c}`;
  while (key) {
    const [r, c] = key.split(',').map(Number);
    route.unshift({ r, c });
    key = prev.get(key) ?? '';
  }
  return route;
}

export function sanitizeBridges(raw: unknown): Bridge[] {
  if (!Array.isArray(raw)) return [];
  const out: Bridge[] = [];
  const taken = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    if (b.kind !== 'wooden' && b.kind !== 'stone') continue;
    if (b.dir !== 'E' && b.dir !== 'S') continue;
    const row = Math.trunc(Number(b.row));
    const col = Math.trunc(Number(b.col));
    if (!Number.isFinite(row) || !Number.isFinite(col)) continue;
    if (row < 0 || row > 11 || col < 0 || col > 11) continue;
    const bridge: Bridge = {
      id: Number.isFinite(Number(b.id)) ? Math.trunc(Number(b.id)) : out.length + 1,
      kind: b.kind, row, col, dir: b.dir,
    };
    const cells = bridgeCells(bridge);
    if (cells.some((c) => c.r > 11 || c.c > 11)) continue;
    if (cells.some((c) => taken.has(`${c.r},${c.c}`))) continue;
    cells.forEach((c) => taken.add(`${c.r},${c.c}`));
    out.push(bridge);
    if (out.length >= 24) break;
  }
  return out;
}
