/**
 * V3.20/V3.33 — the public LIVE visual snapshot of a kingdom.
 * Owner 2026-12-11: kingdom 1 and kingdom 2 SEE each other for
 * real — his buildings, his terrain, his skins, his people moving
 * — never an illusion or a static picture, so skins sell by
 * psychological marketing. Privacy: visual data only (themes,
 * slots, skin package per building, herd kind, population count)
 * — never gold, warehouse, or citizen identities.
 *
 * Firestore live rules pin shape top-level keys to
 * cells/counts/updatedAt, so kingdom-level visual data rides as
 * sentinel entries inside counts (_pkg/_pop) and per-building
 * data inside each cell. sanitize extracts and strips them.
 */
import { STRINGS } from './strings';
import {
  DEFAULT_VISUAL_SELECTION,
  resolveBuildingPackage,
  type PackageId,
  type VisualSelection,
} from './themePackages';
import type { Cube, ThemeId } from './types';

export interface KingdomShapeCell {
  r: number;
  c: number;
  theme: ThemeId;
  /** Real slot inside the cube (0/1) — same placement as his own view. */
  s?: 0 | 1;
  /** His resolved skin package for this building. */
  p?: PackageId;
  /** Pasture herd kind. */
  a?: 'sheep' | 'cattle';
}
export interface KingdomShapeVisual {
  packageId: PackageId;
  population: number;
}
/**
 * V3.45 — his REAL land, cell by cell (owner: «الارضية وتضاريس
 * اللاعب المجاور مش حقيقية»). Row bitmasks over the 12x12 grid:
 * owned = every player cube (empty bought land included — the
 * brick floor stands on ALL of it, not only building cells);
 * sea = owner-view water (bought sea + natural ready sea);
 * forest = natural forest cells. pattern = his identity terrain
 * pattern (seed % 20), the same one his own view renders.
 * partial = genesis fallback: founding land only, purchases
 * unknown and never invented until he publishes.
 */
export interface KingdomShapeLand {
  owned: number[];
  sea: number[];
  forest: number[];
  pattern: number | null;
  partial?: boolean;
}
export interface KingdomShape {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  updatedAt: number;
  /** Parsed from counts sentinels; never written as a top-level key. */
  visual?: KingdomShapeVisual;
  /** V3.45: parsed from counts sentinels; never a top-level key. */
  land?: KingdomShapeLand;
}

const MAX_CELLS = 288; // 12x12 grid, two slots per cube
const VALID_THEMES = new Set(Object.keys(STRINGS.themes));

export function buildKingdomShape(
  cubes: readonly Pick<Cube, 'owner' | 'row' | 'col' | 'themeId' | 'secondThemeId' | 'pastureAnimal' | 'naturalFeature'>[],
  now = Date.now(),
  opts?: { visualSelection?: VisualSelection; population?: number; terrainSeed?: number }
): KingdomShape {
  const selection = opts?.visualSelection ?? DEFAULT_VISUAL_SELECTION;
  const cells: KingdomShapeCell[] = [];
  const counts: Record<string, number> = {};
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const entries: Array<[ThemeId | null, 0 | 1]> = [
      [cube.themeId, 0],
      [cube.secondThemeId, 1],
    ];
    for (const [theme, slot] of entries) {
      if (!theme || cells.length >= MAX_CELLS) continue;
      const cell: KingdomShapeCell = {
        r: cube.row, c: cube.col, theme, s: slot,
        p: resolveBuildingPackage(selection, theme),
      };
      if (theme === 'pasture') cell.a = cube.pastureAnimal ?? 'sheep';
      cells.push(cell);
      counts[theme] = (counts[theme] ?? 0) + 1;
    }
  }
  // V3.45: publish his real land inside counts sentinels — live
  // Firestore rules pin shape keys to cells/counts/updatedAt and
  // counts is an unrestricted map, so this needs NO rules change
  // and old public clients simply ignore the unknown keys.
  const land: KingdomShapeLand = {
    owned: new Array(12).fill(0),
    sea: new Array(12).fill(0),
    forest: new Array(12).fill(0),
    pattern: typeof opts?.terrainSeed === 'number' && opts.terrainSeed
      ? ((Math.trunc(opts.terrainSeed) % 20) + 20) % 20 : null,
  };
  for (const cube of cubes) {
    if (cube.row < 0 || cube.row > 11 || cube.col < 0 || cube.col > 11) continue;
    const bit = 1 << cube.col;
    if (cube.owner === 'player') land.owned[cube.row] |= bit;
    if ((cube.owner === 'player' && cube.themeId === 'sea')
      || (cube.naturalFeature === 'sea' && cube.owner !== 'player'))
      land.sea[cube.row] |= bit;
    if (cube.naturalFeature === 'forest') land.forest[cube.row] |= bit;
  }
  for (let r = 0; r < 12; r++) {
    counts[`_o${r}`] = land.owned[r];
    counts[`_s${r}`] = land.sea[r];
    counts[`_f${r}`] = land.forest[r];
  }
  counts._pat = land.pattern === null ? 0 : land.pattern + 1;
  counts._pkg = selection.packageId === 'pharaonic' ? 1 : 0;
  counts._pop = Math.max(0, Math.min(100000, Math.floor(opts?.population ?? 0)));
  return {
    cells,
    counts: counts as Partial<Record<ThemeId, number>>,
    updatedAt: Math.trunc(now),
    visual: { packageId: selection.packageId, population: counts._pop },
    land,
  };
}

/** Rules-safe wire form: only cells/counts/updatedAt leave the client. */
export function kingdomShapeWire(shape: KingdomShape): {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  updatedAt: number;
} {
  return { cells: shape.cells, counts: shape.counts, updatedAt: shape.updatedAt };
}

export function sanitizeKingdomShape(raw: unknown): KingdomShape {
  const out: KingdomShape = { cells: [], counts: {}, updatedAt: 0 };
  if (!raw || typeof raw !== 'object') return out;
  const rec = raw as Record<string, unknown>;
  const rawCells = Array.isArray(rec.cells) ? rec.cells : [];
  // V3.43: one building per physical slot. A duplicated house cell
  // in a published shape rendered a 6th building (3 red houses)
  // while counts announced 5 — dedupe here so rendered == announced.
  const seenSlots = new Set<string>();
  for (const cell of rawCells) {
    if (out.cells.length >= MAX_CELLS) break;
    if (!cell || typeof cell !== 'object') continue;
    const { r, c, theme, s, p, a } = cell as Record<string, unknown>;
    if (
      typeof r !== 'number' || typeof c !== 'number' ||
      !Number.isInteger(r) || !Number.isInteger(c) ||
      r < 0 || r > 11 || c < 0 || c > 11 ||
      typeof theme !== 'string' || !VALID_THEMES.has(theme)
    ) continue;
    const t = theme as ThemeId;
    const slotKey = (s === 0 || s === 1)
      ? `${r},${c},${s}` : `${r},${c},-,${t}`;
    if (seenSlots.has(slotKey)) continue;
    seenSlots.add(slotKey);
    const clean: KingdomShapeCell = { r, c, theme: t };
    if (s === 0 || s === 1) clean.s = s;
    if (p === 'base' || p === 'pharaonic') clean.p = p;
    if (a === 'sheep' || a === 'cattle') clean.a = a;
    out.cells.push(clean);
    out.counts[t] = (out.counts[t] ?? 0) + 1;
  }
  const rawCounts = (rec.counts && typeof rec.counts === 'object')
    ? rec.counts as Record<string, unknown> : {};
  // V3.34: published counts are his real buildings too. When cells
  // are absent (older/partial publish), keep the counts instead of
  // discarding them and showing fake empty land on visit.
  if (out.cells.length === 0) {
    for (const [theme, n] of Object.entries(rawCounts)) {
      if (!VALID_THEMES.has(theme)) continue;
      if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) continue;
      out.counts[theme as ThemeId] = Math.min(MAX_CELLS, Math.floor(n));
    }
  }
  // V3.45: land sentinels. Absent (old publish) => no land; the
  // visitor declares that instead of inventing his floor.
  if ('_pat' in rawCounts || '_o0' in rawCounts) {
    const mask = (prefix: string) => Array.from({ length: 12 }, (_, r) => {
      const v = rawCounts[`${prefix}${r}`];
      return typeof v === 'number' && Number.isFinite(v)
        ? Math.trunc(v) & 0xfff : 0;
    });
    const pat = rawCounts._pat;
    out.land = {
      owned: mask('_o'), sea: mask('_s'), forest: mask('_f'),
      pattern: typeof pat === 'number' && pat >= 1 && pat <= 20
        ? Math.trunc(pat) - 1 : null,
    };
  }
  out.visual = {
    packageId: rawCounts._pkg === 1 ? 'pharaonic' : 'base',
    population: typeof rawCounts._pop === 'number' && Number.isFinite(rawCounts._pop)
      ? Math.max(0, Math.min(100000, Math.floor(rawCounts._pop))) : 0,
  };
  out.updatedAt =
    typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
      ? Math.trunc(rec.updatedAt)
      : 0;
  return out;
}

/**
 * V3.34: materialise his REAL published buildings when only counts
 * were published (owner has not logged in again to publish cell
 * layout). Building types/counts/skins are his published data,
 * rendered through the same real models; positions spiral from
 * his palace centre until his next login publishes exact layout,
 * which then replaces this untouched (cells always win).
 */
export function shapeFromPublishedCounts(shape: KingdomShape): KingdomShape {
  if (shape.cells.length > 0) return shape;
  const entries = Object.entries(shape.counts)
    .filter(([theme, n]) => VALID_THEMES.has(theme) && (n ?? 0) > 0)
    .map(([theme, n]) => [theme as ThemeId, Math.min(MAX_CELLS, Math.floor(n ?? 0))] as [ThemeId, number]);
  if (!entries.length) return shape;
  const pkg = shape.visual?.packageId ?? 'base';
  // Spiral slots around the capital centre (5,5); sea goes outermost.
  const positions: Array<{ r: number; c: number; s: 0 | 1 }> = [];
  const cubes: Array<{ r: number; c: number; d: number }> = [];
  for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
    cubes.push({ r, c, d: Math.max(Math.abs(r - 5), Math.abs(c - 5)) * 100 + Math.abs(r - 5) + Math.abs(c - 5) });
  }
  cubes.sort((a, b) => a.d - b.d || a.r - b.r || a.c - b.c);
  for (const cube of cubes) positions.push({ r: cube.r, c: cube.c, s: 0 }, { r: cube.r, c: cube.c, s: 1 });
  const ordered = [
    ...entries.filter(([t]) => t === 'palace'),
    ...entries.filter(([t]) => t !== 'palace' && t !== 'sea').sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    ...entries.filter(([t]) => t === 'sea'),
  ];
  const cells: KingdomShapeCell[] = [];
  let head = 0;
  let tail = positions.length - 1;
  for (const [theme, n] of ordered) {
    for (let i = 0; i < n && cells.length < MAX_CELLS; i++) {
      const pos = theme === 'sea' ? positions[tail--] : positions[head++];
      if (!pos) break;
      const cell: KingdomShapeCell = { r: pos.r, c: pos.c, theme, s: pos.s, p: pkg };
      if (theme === 'pasture') cell.a = 'sheep';
      cells.push(cell);
    }
  }
  return { ...shape, cells };
}

/**
 * V3.34: newest shape across embedded registry + legacy doc.
 * Real published layout beats counts-only; within the same class
 * the newer updatedAt wins, so a stale embedded shape can never
 * hide his current skins/people, nor an empty newer doc hide his
 * real buildings.
 */
export function pickNewerKingdomShape(
  a: KingdomShape | null | undefined,
  b: KingdomShape | null | undefined
): KingdomShape | null {
  const cand = [a, b].filter((s): s is KingdomShape => !!s);
  if (!cand.length) return null;
  const real = cand.filter((s) => s.cells.length > 0);
  const pool = real.length ? real : cand;
  const chosen = pool.reduce((best, s) => (s.updatedAt > best.updatedAt ? s : best), pool[0]);
  return shapeFromPublishedCounts(chosen);
}

/**
 * V3.37: a kingdom whose owner has not yet logged into a
 * shape-publishing build (e.g. Mohamed on the public build,
 * which predates shape publishing) has NO shape in Firestore —
 * every visit rendered empty land. But every kingdom is founded
 * with the same real genesis buildings at fixed coords
 * (createInitialCubes: palace, two houses, diamond shop, signal
 * tower; palace/shop/tower cannot be demolished). Showing those
 * real founding buildings + his published population on his
 * terrain is truth, not illusion; his published shape replaces
 * this set completely on his first shape-publishing login.
 */
export function shapeFromGenesisKingdom(population: number): KingdomShape {
  const cells: KingdomShapeCell[] = [
    { r: 10, c: 10, theme: 'palace', s: 0, p: 'base' },
    { r: 10, c: 11, theme: 'house', s: 0, p: 'base' },
    { r: 10, c: 11, theme: 'house', s: 1, p: 'base' },
    { r: 9, c: 10, theme: 'diamond_shop', s: 0, p: 'base' },
    { r: 9, c: 11, theme: 'signal_tower', s: 0, p: 'base' },
  ];
  const counts: Partial<Record<ThemeId, number>> = {};
  for (const cell of cells) counts[cell.theme] = (counts[cell.theme] ?? 0) + 1;
  const pop = Math.max(0, Math.min(100000, Math.floor(population || 0)));
  // V3.45: founding land is real for every kingdom (rows/cols
  // 9..11); his purchases/sea/forest are unknown until he enters
  // a publishing build — declared partial, never invented.
  const owned = new Array(12).fill(0);
  owned[9] = owned[10] = owned[11] = 7 << 9;
  return {
    cells,
    counts,
    updatedAt: 0,
    visual: { packageId: 'base', population: pop },
    land: {
      owned,
      sea: new Array(12).fill(0),
      forest: new Array(12).fill(0),
      pattern: null,
      partial: true,
    },
  };
}

/** «قصر الحاكم · ٤ بيوت · عيادة · مزرعة…» — the real buildings, named. */
export function shapeBuildingSummaryAr(shape: KingdomShape | null | undefined): string {
  if (!shape || shape.cells.length === 0) return '';
  // V3.43: announce the rendered cells themselves, never a stale
  // counts field — announced must equal drawn, no نقص/زيادة.
  const cellCounts: Partial<Record<ThemeId, number>> = {};
  for (const cell of shape.cells)
    cellCounts[cell.theme] = (cellCounts[cell.theme] ?? 0) + 1;
  const parts = Object.entries(cellCounts)
    .filter(([theme]) => !theme.startsWith('_'))
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 8)
    .map(([theme, n]) => {
      const name = STRINGS.themes[theme as ThemeId]?.name ?? theme;
      return (n ?? 0) > 1 ? `${name} ×${n}` : name;
    });
  return parts.join(' · ');
}
