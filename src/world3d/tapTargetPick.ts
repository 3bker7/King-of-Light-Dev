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
}

export function pickNearestTapTarget(
  citizen: TapTargetHit | null,
  building: TapTargetHit | null
): TapTargetHit | null {
  if (!citizen) return building;
  if (!building) return citizen;
  return citizen.distance <= building.distance ? citizen : building;
}
