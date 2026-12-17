// V3.374 — owner defect: tapping a building or a person sometimes
// opened something else. The tap must open the visible thing aimed
// at: when both a person and a building are under the tap ray, the
// NEARER one is what the player sees on top and must win. Ground is
// only the fallback when neither is hit.
export interface TapTargetHit {
  kind: 'citizen' | 'building';
  /** citizen agentId or building cubeId, by kind. */
  id: number;
  /** Ray distance of the hit; smaller is nearer the camera. */
  distance: number;
  /** Direct ray hit on the body (citizen only), not screen fallback. */
  exact?: boolean;
}

export function pickNearestTapTarget(
  citizen: TapTargetHit | null,
  building: TapTargetHit | null
): TapTargetHit | null {
  if (!citizen) return building;
  if (!building) return citizen;
  // V3.550: a direct body hit is the visible thing aimed at; the
  // roof behind/above him can be nearer the isometric camera and
  // must not steal the tap (Instinct V3.538 land panel). Screen
  // fallback hits keep nearest-wins for armed placement.
  if (citizen.exact) return citizen;
  return citizen.distance <= building.distance ? citizen : building;
}

// V3.407 — Instinct reconfirmed on V3.404: pressing a person model
// opened the land panel under him («أرض (12 ، 12)»). Two holes:
// (1) the citizen raycast was skipped entirely while a build tool
// was armed — and the tool stays in hand after building (owner
// law), so the next person tap fell through to the ground;
// (2) a person is small and moving: between pointer-down and
// pointer-up he can step out of the exact ray, and at zoom-out
// his whole body is a few pixels. The alert badge already has a
// forgiving screen-space pick (V3.373); the person gets the same.
// The tap opens the visible thing aimed at, armed tool or not —
// opening the citizen card disarms the tool in App, exactly like
// the alert badge. Ground stays the fallback.
export interface CitizenScreenPoint {
  agentId: number;
  x: number;
  y: number;
  /** Camera distance of the body; smaller is nearer. */
  distance: number;
}

export const CITIZEN_TAP_RADIUS_PX = 34;

export function pickCitizenAtScreenPoint(
  points: CitizenScreenPoint[],
  clientX: number,
  clientY: number,
  radiusPx: number = CITIZEN_TAP_RADIUS_PX
): TapTargetHit | null {
  let best: CitizenScreenPoint | null = null;
  let bestDist = radiusPx;
  for (const point of points) {
    const dist = Math.hypot(point.x - clientX, point.y - clientY);
    if (dist <= bestDist) {
      bestDist = dist;
      best = point;
    }
  }
  return best
    ? { kind: 'citizen', id: best.agentId, distance: best.distance }
    : null;
}
