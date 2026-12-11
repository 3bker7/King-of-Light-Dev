// V3.7 open world (owner 2026-12-10): infinite map, kingdoms beside
// each other visible on the ground and the map, ~50 plots of border,
// brother adjacent without search, visit a kingdom, search a king by
// kingdom name or ID, own ID atop the map (copy) and in settings.
// Each kingdom: at most 50 plots wide, 200 long, castle centred
// 100 front / 100 behind. Terrain patterns: 20 distinct neighbouring
// identities repeating every 20 (21 takes 1, 37 takes 17). Pure logic
// only — rendering/UI consume this, so expansion is deterministic and
// old kingdoms never move when new players arrive.
import type { WorldKingdom, WorldPos } from '../net/worldTypes';
import type { KingdomShape } from './kingdomShape';

export const OPEN_WORLD_WIDTH_PLOTS = 50;
export const OPEN_WORLD_FRONT_PLOTS = 100;
export const OPEN_WORLD_BACK_PLOTS = 100;
export const OPEN_WORLD_LENGTH_PLOTS =
  OPEN_WORLD_FRONT_PLOTS + OPEN_WORLD_BACK_PLOTS;
export const OPEN_WORLD_BORDER_PLOTS = 50;
export const OPEN_WORLD_PATTERN_COUNT = 20;

/** Stable terrain seed bound to the player's identity (uid or guest ID). */
export function terrainSeedForIdentity(identity: string): number {
  const id = identity && identity.trim() ? identity.trim() : 'guest';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h === 0 ? 1 : h;
}

/** 1-based kingdom order in BFS/spiral expansion from the origin. */
export function kingdomIndexForPos(pos: WorldPos): number {
  const wx = Math.trunc(pos.wx), wy = Math.trunc(pos.wy);
  const ring = Math.max(Math.abs(wx), Math.abs(wy));
  if (ring === 0) return 1;
  const inner = (2 * ring - 1) * (2 * ring - 1);
  const ringCells: WorldPos[] = [];
  for (let y = -ring; y <= ring; y++)
    for (let x = -ring; x <= ring; x++)
      if (Math.max(Math.abs(x), Math.abs(y)) === ring) ringCells.push({ wx: x, wy: y });
  const offset = ringCells.findIndex((c) => c.wx === wx && c.wy === wy);
  return inner + offset + 1;
}

/** 0-based pattern; repeats every 20 kingdoms (21->1st, 37->17th). */
export function terrainPatternForKingdomIndex(index1Based: number): number {
  const i = Math.max(1, Math.trunc(index1Based));
  return (i - 1) % OPEN_WORLD_PATTERN_COUNT;
}

/** First n world slots in expansion order; prefix-stable as n grows. */
export function expandWorldSlots(count: number): WorldPos[] {
  const n = Math.max(0, Math.trunc(count));
  const slots: WorldPos[] = [];
  for (let ring = 0; slots.length < n; ring++) {
    for (let wy = -ring; wy <= ring && slots.length < n; wy++)
      for (let wx = -ring; wx <= ring && slots.length < n; wx++)
        if (Math.max(Math.abs(wx), Math.abs(wy)) === ring) slots.push({ wx, wy });
  }
  return slots;
}

export interface NeighbourPlacement {
  uid: string;
  nameAr: string;
  dx: number;
  dy: number;
  borderPlots: number;
  patternIndex: number;
  seed: number;
  /** V3.20: his real buildings/layout, when published. */
  shape: KingdomShape | null;
  population: number;
}

/** Adjacent kingdoms (Chebyshev 1) placed on the ground around me.
 *  V3.35: the kingdom being VISITED is always placed, wherever it
 *  sits in the world — before, visiting a non-adjacent brother
 *  rendered nothing (empty land/grey blocks) because placements
 *  dropped him and camera focus found no kingdom. He stands in the
 *  adjacent slot toward his real direction (free slot on clash),
 *  full scale with his buildings/skins/people; his world position
 *  itself never moves. */
export function neighbourPlacements(
  me: WorldPos & { uid?: string | null },
  kingdoms: readonly WorldKingdom[],
  visitingUid?: string | null
): NeighbourPlacement[] {
  const out: NeighbourPlacement[] = [];
  const taken = new Set<string>();
  const place = (k: WorldKingdom, dx: number, dy: number) => {
    taken.add(`${dx},${dy}`);
    out.push({
      uid: k.uid, nameAr: k.nameAr, dx, dy,
      borderPlots: OPEN_WORLD_BORDER_PLOTS,
      // V3.45: his pattern is bound to his IDENTITY (owner view:
      // kingdomTerrainPatternIndex(seed)), never to his world
      // position — position pattern made his colours not his.
      patternIndex: k.shape?.land?.pattern
        ?? (terrainSeedForIdentity(k.uid) % OPEN_WORLD_PATTERN_COUNT),
      seed: terrainSeedForIdentity(k.uid),
      shape: k.shape ?? null,
      population: k.population ?? 0,
    });
  };
  // V3.43: one kingdom per uid and per slot — a duplicated entry
  // or two kingdoms claiming one slot rendered overlapping
  // buildings (the extra red house). The visited kingdom wins
  // its slot so the visit always shows him, never a leak.
  const seenUids = new Set<string>();
  const ordered = [...kingdoms].sort((a, b) =>
    Number(b?.uid === visitingUid) - Number(a?.uid === visitingUid));
  for (const k of ordered) {
    if (!k || (me.uid && k.uid === me.uid)) continue;
    if (seenUids.has(k.uid)) continue;
    const dx = Math.trunc(k.wx) - Math.trunc(me.wx);
    const dy = Math.trunc(k.wy) - Math.trunc(me.wy);
    if (dx === 0 && dy === 0) continue;
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== 1) continue;
    if (taken.has(`${dx},${dy}`)) continue;
    seenUids.add(k.uid);
    place(k, dx, dy);
  }
  if (visitingUid && !out.some((n) => n.uid === visitingUid)) {
    const k = kingdoms.find((x) => x && x.uid === visitingUid && x.uid !== me.uid);
    if (k) {
      const sx = Math.sign(Math.trunc(k.wx) - Math.trunc(me.wx));
      const sy = Math.sign(Math.trunc(k.wy) - Math.trunc(me.wy));
      const slots: Array<[number, number]> = [
        [sx || 1, sy], [sx || 1, 0], [0, sy || 1], [1, 0], [0, 1], [-1, 0],
        [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
      ];
      const slot = slots.find(([dx, dy]) => (dx || dy) && !taken.has(`${dx},${dy}`));
      if (slot) place(k, slot[0], slot[1]);
    }
  }
  return out.sort((a, b) => a.dy - b.dy || a.dx - b.dx || a.uid.localeCompare(b.uid));
}

/** Search a king by kingdom name, ruler name, or ID. */
export function searchKingdoms(
  kingdoms: readonly WorldKingdom[],
  query: string,
  excludeUid?: string | null
): WorldKingdom[] {
  const q = query.trim().toLowerCase();
  const pool = kingdoms.filter((k) => k && k.uid !== excludeUid);
  if (!q) return pool;
  return pool.filter((k) =>
    k.nameAr.toLowerCase().includes(q) ||
    k.rulerName.toLowerCase().includes(q) ||
    k.uid.toLowerCase().includes(q));
}

const GUEST_ID_KEY = 'noor:player-id';
interface IdStorage { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** Persistent local player ID for guests (signed-in players use uid). */
export function localPlayerId(storage?: IdStorage | null): string {
  const store: IdStorage | null = storage ??
    (typeof localStorage !== 'undefined' ? localStorage : null);
  try {
    const existing = store?.getItem(GUEST_ID_KEY);
    if (existing && existing.trim().length >= 8) return existing.trim();
  } catch { /* storage unavailable: fall through */ }
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const id = `guest-${rand}`;
  try { store?.setItem(GUEST_ID_KEY, id); } catch { /* keep in-memory id */ }
  return id;
}
