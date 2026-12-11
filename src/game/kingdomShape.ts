/**
 * V3.20 — the public shape of a kingdom: its real buildings and their
 * layout, so visiting a brother/neighbour shows HIS kingdom, not a
 * generic white castle. Privacy: building themes + grid positions
 * only — never gold, warehouse, or citizens.
 */
import { STRINGS } from './strings';
import type { Cube, ThemeId } from './types';

export interface KingdomShapeCell {
  r: number;
  c: number;
  theme: ThemeId;
}
export interface KingdomShape {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  updatedAt: number;
}

const MAX_CELLS = 288; // 12x12 grid, two slots per cube
const VALID_THEMES = new Set(Object.keys(STRINGS.themes));

export function buildKingdomShape(
  cubes: readonly Pick<Cube, 'owner' | 'row' | 'col' | 'themeId' | 'secondThemeId'>[],
  now = Date.now()
): KingdomShape {
  const cells: KingdomShapeCell[] = [];
  const counts: Partial<Record<ThemeId, number>> = {};
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const theme of [cube.themeId, cube.secondThemeId]) {
      if (!theme || cells.length >= MAX_CELLS) continue;
      cells.push({ r: cube.row, c: cube.col, theme });
      counts[theme] = (counts[theme] ?? 0) + 1;
    }
  }
  return { cells, counts, updatedAt: Math.trunc(now) };
}

export function sanitizeKingdomShape(raw: unknown): KingdomShape {
  const out: KingdomShape = { cells: [], counts: {}, updatedAt: 0 };
  if (!raw || typeof raw !== 'object') return out;
  const rec = raw as Record<string, unknown>;
  const rawCells = Array.isArray(rec.cells) ? rec.cells : [];
  for (const cell of rawCells) {
    if (out.cells.length >= MAX_CELLS) break;
    if (!cell || typeof cell !== 'object') continue;
    const { r, c, theme } = cell as Record<string, unknown>;
    if (
      typeof r !== 'number' || typeof c !== 'number' ||
      !Number.isInteger(r) || !Number.isInteger(c) ||
      r < 0 || r > 11 || c < 0 || c > 11 ||
      typeof theme !== 'string' || !VALID_THEMES.has(theme)
    ) continue;
    const t = theme as ThemeId;
    out.cells.push({ r, c, theme: t });
    out.counts[t] = (out.counts[t] ?? 0) + 1;
  }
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
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 8)
    .map(([theme, n]) => {
      const name = STRINGS.themes[theme as ThemeId]?.name ?? theme;
      return (n ?? 0) > 1 ? `${name} ×${n}` : name;
    });
  return parts.join(' · ');
}
