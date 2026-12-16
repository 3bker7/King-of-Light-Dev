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
