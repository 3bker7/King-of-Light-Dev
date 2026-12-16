/**
 * Pure header-layout helpers (header-menus3 senior-review fix round,
 * 2026-12-08). Kept dependency-free so the geometry probe
 * (tests/header-menus3-test.ts) can import and exercise the exact
 * shipped functions instead of modelling copies of them.
 *
 * B1: the FPS quality menu was anchored `right-0` below lg on the
 * assumption the chip sits at the RTL start/right edge. It does not:
 * vitals + stock precede it in the RTL row, so at 640/480px extremes
 * (and with the developer badge) a 224px menu extending left from
 * the chip's right edge leaves the viewport. The menu position is
 * therefore MEASURED from the chip's real rect and clamped inside
 * the viewport at every width/orientation.
 *
 * B2: Intl compact with maximumFractionDigits:1 renders 999949 as
 * "999.9K" (~37.4px @12px), so the portrait one-row extremes were
 * ~355px of 360 (slack ~5), not the certified >=12. The formatter
 * below caps the text by construction: at most three integer digits
 * plus a unit letter ("999K" / "999M" ~29.8px worst case), a
 * fraction only below 10 of a unit ("1.2M"), and truncation rather
 * than rounding so the header never overstates the treasury.
 * Negative values compact by magnitude ("-999K") instead of
 * rendering every digit.
 */

/** Viewport x of the quality menu's left edge: right-aligned to the
 * chip when that fits, clamped to an 8px viewport margin otherwise.
 * `menuWidth` is the shipped CSS width, min(224px, 100vw - 1rem). */
export function qualityMenuViewportLeft(
  chipRight: number,
  viewportWidth: number,
  menuWidth: number,
  margin = 8
): number {
  const preferred = chipRight - menuWidth;
  const maxLeft = Math.max(margin, viewportWidth - margin - menuWidth);
  return Math.min(Math.max(preferred, margin), maxLeft);
}

const COMPACT_UNITS = ['', 'K', 'M', 'B', 'T'] as const;

/** Compact gold/population text for phone widths. Full number below
 * five digits; above that at most "999K"-class text (see header). */
export function compactHeaderNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs < 10000) return String(value);
  let unit = 0;
  while (unit < COMPACT_UNITS.length - 1 && abs >= 1000 ** (unit + 1)) {
    unit += 1;
  }
  const scaled = abs / 1000 ** unit;
  const text =
    scaled < 10
      ? String(Math.floor(scaled * 10 + 1e-9) / 10)
      : String(Math.floor(scaled + 1e-9));
  return `${sign}${text}${COMPACT_UNITS[unit]}`;
}

/** V3.424 movable header: drag offset clamped so the bar can never
 * leave the viewport or cover the bottom dock. */
export function clampHeaderOffset(offset: number, viewportHeight: number): number {
  if (!Number.isFinite(offset)) return 0;
  const max = Math.max(0, Math.floor(viewportHeight * 0.6));
  return Math.min(Math.max(0, Math.round(offset)), max);
}
export const HEADER_OFFSET_KEY = 'noor:header-offset-y';
