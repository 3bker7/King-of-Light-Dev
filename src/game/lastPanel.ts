import type { ThemeCategory } from './types';
import { STRINGS } from './strings';

/**
 * V3.403 owner law (احمد 2026-12-16 19:34): leaving a large screen
 * must not lose the way back — «اعمل زر في جانب كده برده احتياطي».
 * The last large panel that closed is remembered by name; a fixed
 * side-edge button reopens it. Pure presentation memory: no game
 * state, no numbers, Escape/closing behaviour unchanged.
 */
export type LastPanel =
  | { kind: 'objectives' }
  | { kind: 'provinces' }
  | { kind: 'build'; category: ThemeCategory };

export interface PanelOpenState {
  objectivesOpen: boolean;
  provincesOpen: boolean;
  openBuildCategory: ThemeCategory | null;
}

/**
 * Given the previous and current open-state of the three large
 * panels, return the panel that just closed (to remember), or null
 * when nothing closed. Closing because another panel replaced it
 * still counts — that is exactly when the player wants a way back.
 */
export function panelJustClosed(
  prev: PanelOpenState,
  next: PanelOpenState,
): LastPanel | null {
  if (prev.objectivesOpen && !next.objectivesOpen)
    return { kind: 'objectives' };
  if (prev.provincesOpen && !next.provincesOpen)
    return { kind: 'provinces' };
  if (
    prev.openBuildCategory !== null &&
    next.openBuildCategory !== prev.openBuildCategory
  )
    return { kind: 'build', category: prev.openBuildCategory };
  return null;
}

export function lastPanelLabelAr(panel: LastPanel): string {
  if (panel.kind === 'objectives') return 'الأهداف';
  if (panel.kind === 'provinces') return 'الولايات والقرى';
  return STRINGS.categories[panel.category];
}

/** The side button shows only when there is somewhere to return to
 *  and that panel is not already open. */
export function sideReturnVisible(
  panel: LastPanel | null,
  open: PanelOpenState,
): boolean {
  if (!panel) return false;
  if (panel.kind === 'objectives') return !open.objectivesOpen;
  if (panel.kind === 'provinces') return !open.provincesOpen;
  return open.openBuildCategory !== panel.category;
}
