import type { Cube, ThemeId } from './types';

/**
 * Playtest law (2026-12-09): placement success is detected from an ACTUAL build. A refused tap (occupied, spacing, clearance,
 * materials, funding, land leg — every reducer gate) keeps the king
 * in placement mode so he can tap another plot; V3.197 keeps the same building armed for repeat placement, guarded by the big animated cancel X and affordability disarm. Success is read from the real cube the reducer
 * produced — never predicted by re-checking a subset of the gates
 * in the UI, which would drift from the reducer's own rules.
 */
export interface PlacementSnapshot {
  cubeId: number;
  themeId: ThemeId;
  builtAt: number | null;
  secondBuiltAt: number | null;
}

export function snapshotPlacement(cube: Cube, themeId: ThemeId): PlacementSnapshot {
  return {
    cubeId: cube.id,
    themeId,
    builtAt: cube.builtAt,
    secondBuiltAt: cube.secondBuiltAt,
  };
}

export function placementSucceeded(
  snapshot: PlacementSnapshot,
  cube: Cube | null | undefined
): boolean {
  if (!cube || cube.id !== snapshot.cubeId) return false;
  const builtInFirstSlot =
    cube.themeId === snapshot.themeId &&
    cube.builtAt !== null &&
    cube.builtAt !== snapshot.builtAt;
  const builtInSecondSlot =
    cube.secondThemeId === snapshot.themeId &&
    cube.secondBuiltAt !== null &&
    cube.secondBuiltAt !== snapshot.secondBuiltAt;
  return builtInFirstSlot || builtInSecondSlot;
}
