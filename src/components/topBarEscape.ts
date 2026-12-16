// V3.440: Escape closes exactly one TopBar-local layer. These menus
// live inside TopBar, so App's Escape stack cannot see them; without
// this order the side/pause menu stayed open over the scene and over
// the search rail (Instinct live reports V3.405 and V3.437).
export interface TopBarEscapeState {
  proStubOpen: boolean;
  devMenuOpen: boolean;
  speedMenuOpen: boolean;
  fpsMenuOpen: boolean;
  clockTipOpen: boolean;
  sideMenuOpen: boolean;
}

export type TopBarEscapeLayer =
  | 'pro'
  | 'dev'
  | 'speed'
  | 'fps'
  | 'clock'
  | 'side';

/** Topmost first: modal, dropdowns, tooltip, then the side menu
 *  that contains the speed/FPS/clock controls. */
export function topBarEscapeLayer(
  state: TopBarEscapeState
): TopBarEscapeLayer | null {
  if (state.proStubOpen) return 'pro';
  if (state.devMenuOpen) return 'dev';
  if (state.speedMenuOpen) return 'speed';
  if (state.fpsMenuOpen) return 'fps';
  if (state.clockTipOpen) return 'clock';
  if (state.sideMenuOpen) return 'side';
  return null;
}
