/**
 * Orientation-aware camera framing (owner refinement, 2026-12-06
 * 15:31: «في الدوران تكون كأنها مصممة للعب دوران» — each orientation
 * must feel NATIVELY designed, never a stretched/rotated zoom).
 *
 * The camera is a fixed-angle isometric orthographic camera
 * (azimuth 45°, elevation 32°). A square territory patch of span S
 * projects to a diamond WIDER than it is tall:
 *   projected width  = √2 · S            ≈ 1.414 · S
 *   projected height = √2 · sin(32°) · S ≈ 0.749 · S
 *
 * The historical framing rule set the frustum height from the span
 * alone (span × 1.35, clamped [40, 84]) and never looked at the
 * aspect. That is correct for portrait — the owner's reference view —
 * but on a wide, short landscape screen the same frustum height is
 * spread over ~2.6× fewer canvas pixels: the kingdom collapses to a
 * small diamond lost in empty land (measured: at span 45 on an
 * 844×286 canvas it filled 55% of the height and only 35% of the
 * width, 4.7 px per world unit vs portrait's 12.0).
 *
 * The composed rule, per orientation:
 * - Tall / square viewports (aspect < 1.6): the historical rule,
 *   byte-for-byte — portrait is the owner's accepted reference and
 *   does not move.
 * - Wide viewports (aspect ≥ 1.6): frame by the territory's
 *   PROJECTED HEIGHT with a 1.25 margin, so the kingdom fills ~80%
 *   of the short screen height and ~half the width — a landscape
 *   composition, not a rotation. The zoom floor drops to 26 in wide
 *   viewports (a short screen may legitimately sit closer); the
 *   ceiling stays 84.
 *
 * Pure functions only — no THREE, no DOM, no state. WorldEngine
 * applies the result to its damped desired frustum, so rotating the
 * device glides to the new orientation's framing (decision 134:
 * reflow without reload).
 */

export const WIDE_ASPECT_THRESHOLD = 1.6;
export const FRAMING_SPAN_FACTOR = 1.35;
export const FRAMING_MIN_TALL = 40;
export const FRAMING_MIN_WIDE = 26;
export const FRAMING_MAX = 84;
export const WIDE_HEIGHT_MARGIN = 1.25;

const ISO_PROJECTED_WIDTH = Math.SQRT2; // × span
const ISO_PROJECTED_HEIGHT = Math.SQRT2 * Math.sin((32 * Math.PI) / 180); // × span

export function projectedExtents(span: number): {
  width: number;
  height: number;
} {
  return {
    width: ISO_PROJECTED_WIDTH * span,
    height: ISO_PROJECTED_HEIGHT * span,
  };
}

export function isWideAspect(aspect: number): boolean {
  return aspect >= WIDE_ASPECT_THRESHOLD;
}

/** The closest frustum height the player may zoom to in this aspect. */
export function minFrustumForAspect(aspect: number): number {
  return isWideAspect(aspect) ? FRAMING_MIN_WIDE : FRAMING_MIN_TALL;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * The frustum height that frames a territory of the given span in a
 * viewport of the given aspect, composed for that orientation.
 */
/**
 * V3.2494: shift a framing target the minimum amount
 * so a world point (the advisor) projects inside the
 * safe frame (90% of half extents). Asymmetric
 * expansion reframed on owned cells alone and left
 * him outside; span growth alone cannot fix portrait
 * (frustum height caps at FRAMING_MAX), so the target
 * itself moves toward him. No shift when already in.
 */
export function targetIncludingPoint(
  center: { x: number; z: number },
  point: { x: number; z: number },
  frustumHeight: number,
  aspect: number
): { x: number; z: number } {
  const sinEl = Math.sin((32 * Math.PI) / 180);
  const dx = point.x - center.x;
  const dz = point.z - center.z;
  const px = (dx - dz) / Math.SQRT2;
  const py = ((dx + dz) / Math.SQRT2) * sinEl;
  const safeW = (frustumHeight * aspect) / 2 * 0.9;
  const safeH = frustumHeight / 2 * 0.9;
  const ex = Math.abs(px) > safeW
    ? px - Math.sign(px) * safeW : 0;
  const ey = Math.abs(py) > safeH
    ? py - Math.sign(py) * safeH : 0;
  if (ex === 0 && ey === 0) return center;
  // Inverse iso projection of the excess shift.
  const u = ex * Math.SQRT2;
  const v = (ey * Math.SQRT2) / sinEl;
  return {
    x: center.x + (u + v) / 2,
    z: center.z + (v - u) / 2,
  };
}

export function framedFrustumHeight(span: number, aspect: number): number {
  if (!isWideAspect(aspect)) {
    return clamp(span * FRAMING_SPAN_FACTOR, FRAMING_MIN_TALL, FRAMING_MAX);
  }
  const { height } = projectedExtents(span);
  return clamp(
    height * WIDE_HEIGHT_MARGIN,
    FRAMING_MIN_WIDE,
    FRAMING_MAX
  );
}
