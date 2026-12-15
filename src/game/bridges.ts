/**
 * V3.53 — bridges (owner screenshot 2026-12-11: «ازاي بيمشوا ع
 * البحر ومفيش كبري اتبنا»). A bridge is infrastructure OVER sea
 * cells, not a building theme: it never produces, employs, or
 * eats a plot's economy. Two kinds the king chooses between:
 * wooden (spans 1 sea cell, cheap) and stone (spans 2 sea cells,
 * dearer, wider deck). Law: every spanned cell must be sea and
 * both ends must land on dry banks — no sea, no bridge. People
 * cross on the deck; without a bridge water is never walkable
 * (route detours around, or no route and they stay at the bank).
 */
import type { Cube } from './types';

export type BridgeKind = 'wooden' | 'stone';
export type BridgeDir = 'E' | 'S';

export interface Bridge {
  id: number;
  kind: BridgeKind;
  /** First spanned sea cell. */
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
    descAr: 'يعبر قطعة بحر واحدة بين ضفتين — الناس تمشي عليه بدل البحر',
  },
  stone: {
    kind: 'stone', nameAr: 'كوبري حجري', span: 2, cost: 120,
    descAr: 'يعبر قطعتين من البحر بين ضفتين بسطح أوسع — الناس تمشي عليه بدل البحر',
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
  cube: Pick<Cube, 'themeId' | 'naturalFeature'> | undefined,
): boolean {
  return !!cube && (cube.themeId === 'sea' || cube.naturalFeature === 'sea');
}

export interface BridgeVerdict {
  ok: boolean;
  messageAr: string;
  bridge?: Bridge;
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
  const cells = bridgeCells({ id: 0, kind, row, col, dir });
  for (const cell of cells) {
    if (!isSeaCube(at(cell.r, cell.c))) {
      return {
        ok: false,
        messageAr: def.span === 1
          ? 'الكوبري يتبني على البحر بس — اختر قطعة بحر بين ضفتين'
          : 'الكوبري الحجري يحتاج قطعتين متتاليتين من البحر بين ضفتين',
      };
    }
  }
  const before = dir === 'E' ? at(row, col - 1) : at(row - 1, col);
  const last = cells[cells.length - 1];
  const after = dir === 'E' ? at(last.r, last.c + 1) : at(last.r + 1, last.c);
  if (!before || isSeaCube(before) || !after || isSeaCube(after)) {
    return {
      ok: false,
      messageAr: 'الكوبري لازم يوصل بين ضفتين أرض — الطرفين لازم يكونوا يابس',
    };
  }
  const taken = new Set(
    bridges.flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`)),
  );
  if (cells.some((c) => taken.has(`${c.r},${c.c}`))) {
    return { ok: false, messageAr: 'فيه كوبري مبني هنا أصلًا' };
  }
  return {
    ok: true,
    messageAr: `موضع صالح — ${def.nameAr} بـ${def.cost} ذهب`,
    bridge: { id: 0, kind, row, col, dir },
  };
}

/** Best valid bridge starting at (or covering) a tapped sea cell. */
export function bridgeAtCell(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
  row: number,
  col: number,
): BridgeVerdict {
  const span = BRIDGE_DEFS[kind].span;
  let firstReason = '';
  for (const dir of ['E', 'S'] as BridgeDir[]) {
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

/** Every sea cell where this kind can start (placement preview). */
export function validBridgeCells(
  cubes: readonly Cube[],
  bridges: readonly Bridge[],
  kind: BridgeKind,
): Array<{ r: number; c: number }> {
  const out: Array<{ r: number; c: number }> = [];
  for (const cube of cubes) {
    if (!isSeaCube(cube)) continue;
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
