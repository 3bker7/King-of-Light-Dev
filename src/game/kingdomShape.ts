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
export interface KingdomShape {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  updatedAt: number;
  /** Parsed from counts sentinels; never written as a top-level key. */
  visual?: KingdomShapeVisual;
}

const MAX_CELLS = 288; // 12x12 grid, two slots per cube
const VALID_THEMES = new Set(Object.keys(STRINGS.themes));

export function buildKingdomShape(
  cubes: readonly Pick<Cube, 'owner' | 'row' | 'col' | 'themeId' | 'secondThemeId' | 'pastureAnimal'>[],
  now = Date.now(),
  opts?: { visualSelection?: VisualSelection; population?: number }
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
  counts._pkg = selection.packageId === 'pharaonic' ? 1 : 0;
  counts._pop = Math.max(0, Math.min(100000, Math.floor(opts?.population ?? 0)));
  return {
    cells,
    counts: counts as Partial<Record<ThemeId, number>>,
    updatedAt: Math.trunc(now),
    visual: { packageId: selection.packageId, population: counts._pop },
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
    const clean: KingdomShapeCell = { r, c, theme: t };
    if (s === 0 || s === 1) clean.s = s;
    if (p === 'base' || p === 'pharaonic') clean.p = p;
    if (a === 'sheep' || a === 'cattle') clean.a = a;
    out.cells.push(clean);
    out.counts[t] = (out.counts[t] ?? 0) + 1;
  }
  const rawCounts = (rec.counts && typeof rec.counts === 'object')
    ? rec.counts as Record<string, unknown> : {};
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

/** «قصر الحاكم · ٤ بيوت · عيادة · مزرعة…» — the real buildings, named. */
export function shapeBuildingSummaryAr(shape: KingdomShape | null | undefined): string {
  if (!shape || shape.cells.length === 0) return '';
  const parts = Object.entries(shape.counts)
    .filter(([theme]) => !theme.startsWith('_'))
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 8)
    .map(([theme, n]) => {
      const name = STRINGS.themes[theme as ThemeId]?.name ?? theme;
      return (n ?? 0) > 1 ? `${name} ×${n}` : name;
    });
  return parts.join(' · ');
}
