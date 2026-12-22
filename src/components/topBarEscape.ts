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
  /** V3.2344: clock/speed live inside the side menu,
   *  hidden below 2xl while it is closed — an invisible
   *  layer must never eat the Escape meant for the
   *  visible sheet (Instinct trade panel, two presses). */
  sideVisible?: boolean;
  /** Folded header hides every menu inside it. */
  headerFolded?: boolean;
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
  if (state.headerFolded) return null;
  const sideVisible = state.sideVisible ?? true;
  if (state.speedMenuOpen && sideVisible) return 'speed';
  if (state.fpsMenuOpen) return 'fps';
  if (state.clockTipOpen && sideVisible) return 'clock';
  if (state.sideMenuOpen) return 'side';
  return null;
}
