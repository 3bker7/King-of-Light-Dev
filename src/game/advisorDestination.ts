// V3.2748 Advisor Actionability: ONE destination registry for
// every advisor/remedy action. Pressing a step takes the player
// to exactly one place and highlights exactly one target —
// never a panel plus a place, never several glowing targets.
// The App router executes this registry; surfaces must not
// invent their own destination for an action.
import type { AdvisorAction, ThemeId } from './types';

export interface AdvisorDestination {
  /** place = world target; panel = its own surface; none. */
  kind: 'place' | 'panel' | 'none';
  /** Exactly one highlight, always. */
  highlight: 'single';
  themeId?: ThemeId;
  cubeId?: number;
  panel?: string;
}

const REGISTRY: Record<AdvisorAction['type'],
  (action: AdvisorAction) => AdvisorDestination> = {
  arm_theme: (a) => ({
    kind: 'place', highlight: 'single',
    themeId: (a as { themeId: ThemeId }).themeId,
  }),
  focus_cube: (a) => ({
    kind: 'place', highlight: 'single',
    cubeId: (a as { cubeId: number }).cubeId,
  }),
  open_bourse: () => ({ kind: 'panel', highlight: 'single', panel: 'bourse' }),
  open_bank: () => ({ kind: 'panel', highlight: 'single', panel: 'bank' }),
  open_build_dock: () => ({
    kind: 'panel', highlight: 'single', panel: 'build_dock',
  }),
  open_office: (a) => ({
    kind: 'panel', highlight: 'single',
    panel: `office:${(a as { tab: string }).tab}`,
  }),
  open_kingdom: () => ({ kind: 'panel', highlight: 'single', panel: 'kingdom' }),
  open_objectives: () => ({
    kind: 'panel', highlight: 'single', panel: 'objectives',
  }),
  none: () => ({ kind: 'none', highlight: 'single' }),
};

export function advisorDestinationFor(
  action: AdvisorAction
): AdvisorDestination {
  return REGISTRY[action.type](action);
}
