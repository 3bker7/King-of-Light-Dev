/**
 * V3.53 — bridges (owner screenshot 2026-12-11: «ازاي بيمشوا ع
 * البحر ومفيش كبري اتبنا»). A bridge is infrastructure, not a
 * building theme: it never produces, employs, or eats a plot's
 * economy. Two kinds the king chooses between: wooden (spans 1
 * cell, cheap) and stone (spans 2 cells, dearer, wider deck).
 *
 * V3.394 owner law (2026-12-16): «كوبري يتعمل ف اي مكان مش شرط
 * بحر» — a bridge builds on ANY terrain (dry land, sea, river),
 * not sea only, and adjacent segments merge into ONE structure
 * logically and visually like a real bridge: continuous deck and
 * rails with no gap or overlap, a shared support at the joint
 * (never duplicated), the new segment's direction aligns with
 * its neighbour, and the placement preview names the connection
 * before building. Demolishing a middle segment splits the
 * structure cleanly; the remaining segments keep their own
 * free-end abutments. People cross on the deck; without a bridge
 * water is never walkable.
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
    descAr: 'يعبر قطعة واحدة، يتصل بالكوبري المجاور',
  },
  stone: {
    kind: 'stone', nameAr: 'كوبري حجري', span: 2, cost: 120,
    descAr: 'يعبر قطعتين بسطح أوسع، يتصل بالمجاور',
  },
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

/** Bridges whose cells touch this candidate orthogonally. */
export function bridgeNeighbours(
  bridges: readonly Bridge[],
  candidate: Bridge,
): Bridge[] {
  const cells = bridgeCells(candidate);
  return bridges.filter((b) => {
    if (b.id === candidate.id && candidate.id !== 0) return false;
    return bridgeCells(b).some((bc) =>
      cells.some((cc) => Math.abs(bc.r - cc.r) + Math.abs(bc.c - cc.c) === 1));
  });
}

/** Every joined pair (adjacent segments = one structure). */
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
  joinedStart: boolean;
  joinedEnd: boolean;
  /** Rail-post offsets along the axis; a joint post is owned by
   *  the lower bridge id only, so it is never drawn twice. */
  postOffsets: number[];
  /** Pier offsets along the axis; same shared-joint ownership. */
  pierOffsets: number[];
}

/**
 * Merged-deck geometry for one segment. A free end extends 2.5
 * units as an abutment onto the ground; a joined end extends 0,
 * so two merged decks meet exactly at the cell boundary — no
 * gap, no overlap, rails continuous at the same height/offset.
 */
export function bridgeDeckPlan(
  bridge: Bridge,
  bridges: readonly Bridge[],
): BridgeDeckPlan {
  const span = BRIDGE_DEFS[bridge.kind].span;
  const half = span * 5;
  const cells = bridgeCells(bridge);
  const first = cells[0];
  const last = cells[cells.length - 1];
  const before = bridge.dir === 'E'
    ? { r: first.r, c: first.c - 1 } : { r: first.r - 1, c: first.c };
  const after = bridge.dir === 'E'
    ? { r: last.r, c: last.c + 1 } : { r: last.r + 1, c: last.c };
  const ownerAt = (p: { r: number; c: number }) => bridges.find((b) =>
    b.id !== bridge.id
    && bridgeCells(b).some((c) => c.r === p.r && c.c === p.c));
  const startNeighbour = ownerAt(before);
  const endNeighbour = ownerAt(after);
  const joinedStart = !!startNeighbour;
  const joinedEnd = !!endNeighbour;
  const start = -half - (joinedStart ? 0 : 2.5);
  const end = half + (joinedEnd ? 0 : 2.5);
  // Posts every 5 units from the start boundary; the joint post
  // belongs to the lower id so the pair shares exactly one.
  const postOffsets: number[] = [];
  for (let x = start; x <= end + 0.001; x += 5) {
    const atStartJoint = joinedStart && Math.abs(x - start) < 0.001;
    const atEndJoint = joinedEnd && Math.abs(x - end) < 0.001;
    if (atStartJoint && startNeighbour && bridge.id > startNeighbour.id) continue;
    if (atEndJoint && endNeighbour && bridge.id > endNeighbour.id) continue;
    postOffsets.push(Math.round(x * 10) / 10);
  }
  // Piers under each spanned cell centre, plus one shared pier
  // under each joint boundary (lower id owns it).
  const pierOffsets: number[] = cells.map((_, i) => -half + 5 + i * 10);
  if (joinedStart && startNeighbour && bridge.id < startNeighbour.id) {
    pierOffsets.push(-half);
  }
  if (joinedEnd && endNeighbour && bridge.id < endNeighbour.id) {
    pierOffsets.push(half);
  }
  return {
    length: end - start,
    centerOffset: (start + end) / 2,
    joinedStart,
    joinedEnd,
    postOffsets,
    pierOffsets: pierOffsets.sort((a, b) => a - b),
  };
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
      ? `موضع صالح — ${def.nameAr} بـ${def.cost} ذهب، وهيتصل\nبالكوبري المجاور كهيكل واحد`
      : `موضع صالح — ${def.nameAr} بـ${def.cost} ذهب`,
    bridge: candidate,
    joinsBridgeIds: joins.map((b) => b.id),
  };
}

/**
 * Best valid bridge starting at (or covering) a tapped cell.
 * Direction aligns with an adjacent existing bridge first, so a
 * continuation segment runs the same way as its neighbour.
 */
export function bridgeAtCell(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
  row: number,
  col: number,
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
  for (const dir of dirs) {
    for (let back = 0; back < span; back++) {
      const r = dir === 'S' ? row - back : row;
      const c = dir === 'E' ? col - back : col;
      const verdict = validateBridge(cubes, bridges, kind, r, c, dir);
      if (verdict.ok) return verdict;
      if (!firstReason) firstReason = verdict.messageAr;
    }
  }
  return { ok: false, messageAr: firstReason || 'لا يمكن بناء كوبري هنا' };
}

/** Every cell where this kind can start (placement preview). */
export function validBridgeCells(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
): Array<{ r: number; c: number }> {
  const out: Array<{ r: number; c: number }> = [];
  for (const cube of cubes) {
    if (bridgeAtCell(cubes, bridges, kind, cube.row, cube.col).ok) {
      out.push({ r: cube.row, c: cube.col });
    }
  }
  return out;
}

/**
 * Cell route that never enters sea except on a bridge deck.
 * BFS over the 12x12 grid; null = no lawful way across (the
 * person stays at the bank — never swims, never teleports).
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
