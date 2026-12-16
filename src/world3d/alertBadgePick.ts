// V3.373: forgiving tap pick for the floating «!» alert marks.
// The sprite quad is small on a phone and bobs while the finger
// lands; a tap near the mark the player aimed at must still open
// its alert card instead of falling to the ground beneath
// (Instinct on V3.371: 4 attempts reached the plot, not the card).
export interface AlertBadgeScreenPoint {
  cubeId: number;
  x: number;
  y: number;
}

export const ALERT_BADGE_TAP_RADIUS_PX = 30;

export function pickAlertBadgeAtScreenPoint(
  points: AlertBadgeScreenPoint[],
  clientX: number,
  clientY: number,
  radiusPx: number = ALERT_BADGE_TAP_RADIUS_PX
): number | null {
  let best: number | null = null;
  let bestDist = radiusPx;
  for (const point of points) {
    const dist = Math.hypot(point.x - clientX, point.y - clientY);
    if (dist <= bestDist) {
      bestDist = dist;
      best = point.cubeId;
    }
  }
  return best;
}

/**
 * V3.406 owner zoom law: the «!» badge keeps a near-constant screen
 * size at any zoom — world scale follows the frustum height, capped
 * so zooming in never lets it cover the building and zooming out
 * never shrinks it away. At the default frustum (~48) it matches
 * the old fixed 2.1 world units.
 */
export function alertBadgeScaleForFrustum(frustumHeight: number): number {
  if (!Number.isFinite(frustumHeight) || frustumHeight <= 0) return 2.1;
  return Math.min(2.1, Math.max(0.55, frustumHeight * 0.044));
}
