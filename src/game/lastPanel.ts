import type { PalaceOfficeTab, ThemeCategory } from './types';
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
  | { kind: 'advisor' }
  | { kind: 'bank' }
  | { kind: 'bourse' }
  | { kind: 'settings' }
  | { kind: 'notifications' }
  | { kind: 'stock' }
  | { kind: 'hud'; detail: 'gold' | 'population' | 'satisfaction' | 'stars' }
  | { kind: 'market' }
  | { kind: 'embassy' }
  | { kind: 'shared' }
  | { kind: 'worldmap' }
  | { kind: 'designs' }
  | { kind: 'search'; query: string }
  | { kind: 'office'; tab: PalaceOfficeTab }
  | { kind: 'palace' }
  | { kind: 'build'; category: ThemeCategory };

export interface PanelOpenState {
  objectivesOpen: boolean;
  provincesOpen: boolean;
  openBuildCategory: ThemeCategory | null;
  advisorOpen?: boolean;
  bankOpen?: boolean;
  bourseOpen?: boolean;
  settingsOpen?: boolean;
  notificationsOpen?: boolean;
  stockOpen?: boolean;
  hudDetail?: 'gold' | 'population' | 'satisfaction' | 'stars' | null;
  marketOpen?: boolean;
  embassyOpen?: boolean;
  sharedOpen?: boolean;
  worldMapOpen?: boolean;
  designsOpen?: boolean;
  searchOpen?: boolean;
  searchQuery?: string;
  officeTab?: PalaceOfficeTab | null;
  palaceOpen?: boolean;
  citizenOpen?: boolean;
}

/**
 * Given the previous and current open-state of every large panel,
 * return the panel that just closed (to remember), or null when
 * nothing closed. Closing because another panel replaced it still
 * counts — that is exactly when the player wants a way back. When
 * several close in one transition, the order below is the single
 * deciding rule (V3.1061: App used to run two split trackers, so
 * simultaneous closes were decided by effect order instead).
 */
export function panelJustClosed(
  prev: PanelOpenState,
  next: PanelOpenState,
): LastPanel | null {
  if (prev.objectivesOpen && !next.objectivesOpen)
    return { kind: 'objectives' };
  if (prev.provincesOpen && !next.provincesOpen)
    return { kind: 'provinces' };
  // V3.427 Instinct: return button never appeared — only 3 panels
  // were tracked. Every large panel now counts.
  if (prev.advisorOpen && !next.advisorOpen) return { kind: 'advisor' };
  if (prev.bankOpen && !next.bankOpen) return { kind: 'bank' };
  if (prev.bourseOpen && !next.bourseOpen) return { kind: 'bourse' };
  if (prev.settingsOpen && !next.settingsOpen) return { kind: 'settings' };
  if (prev.notificationsOpen && !next.notificationsOpen) return { kind: 'notifications' };
  if (prev.stockOpen && !next.stockOpen) return { kind: 'stock' };
  // V3.435 Instinct: population/investment/search closings showed
  // no return button — hud details, market, embassy, shared world,
  // world map, designs store and search were never tracked.
  if (prev.hudDetail && prev.hudDetail !== next.hudDetail)
    return { kind: 'hud', detail: prev.hudDetail };
  if (prev.marketOpen && !next.marketOpen) return { kind: 'market' };
  if (prev.embassyOpen && !next.embassyOpen) return { kind: 'embassy' };
  if (prev.sharedOpen && !next.sharedOpen) return { kind: 'shared' };
  if (prev.worldMapOpen && !next.worldMapOpen) return { kind: 'worldmap' };
  if (prev.designsOpen && !next.designsOpen) return { kind: 'designs' };
  // V3.450 Instinct V3.449: return opened an empty field — the
  // query snapshot travels inside the return target itself, so
  // no second owner can empty it between close and return.
  if (prev.searchOpen && !next.searchOpen)
    return { kind: 'search', query: prev.searchQuery ?? '' };
  // V3.450: palace offices (دواوين المملكة) is a large panel too —
  // closing it registered no return. Tab switches are not closes;
  // only leaving the overlay counts, remembering the exact tab.
  if (prev.officeTab && !next.officeTab)
    return { kind: 'office', tab: prev.officeTab };
  // V3.451: the palace panel (crown / palace building) is a large
  // panel too — closing it registered no return. Effective state
  // (kingdom summary card or selected palace cube) is derived in
  // App; here only the open->closed edge counts.
  if (prev.palaceOpen && !next.palaceOpen) return { kind: 'palace' };
  if (
    prev.openBuildCategory !== null &&
    next.openBuildCategory !== prev.openBuildCategory
  )
    return { kind: 'build', category: prev.openBuildCategory };
  return null;
}

/**
 * V3.1061 unified close tracking: the one rule App applies to
 * every complete prev/next PanelOpenState transition.
 * - Escape close: the destination is cancelled and the panel
 *   Escape just closed is never registered (V3.1055 law).
 * - Ordinary close (X, press-outside, replaced by another panel
 *   opened from search or advisor advice): the panel that
 *   actually closed becomes the destination — never the one
 *   that opened.
 * - No close: the current destination stands (the return press
 *   consumes it in App; the next ordinary close re-registers).
 */
export function resolveReturnTarget(
  prev: PanelOpenState,
  next: PanelOpenState,
  escapeClose: boolean,
  current: LastPanel | null,
): LastPanel | null {
  if (escapeClose) return null;
  return panelJustClosed(prev, next) ?? current;
}

export function lastPanelLabelAr(panel: LastPanel): string {
  if (panel.kind === 'objectives') return 'الأهداف';
  if (panel.kind === 'provinces') return 'الولايات والقرى';
  if (panel.kind === 'advisor') return 'المستشار';
  if (panel.kind === 'bank') return 'البنك';
  if (panel.kind === 'bourse') return 'البورصة';
  if (panel.kind === 'settings') return 'الإعدادات';
  if (panel.kind === 'notifications') return 'الإشعارات';
  if (panel.kind === 'stock') return 'المخزون';
  if (panel.kind === 'hud')
    return { gold: 'الذهب', population: 'السكان', satisfaction: 'الرضا', stars: 'النجوم' }[panel.detail];
  if (panel.kind === 'market') return 'سوق اللاعبين';
  if (panel.kind === 'embassy') return 'السفارات الثنائية';
  if (panel.kind === 'shared') return 'العالم المشترك';
  if (panel.kind === 'worldmap') return 'خريطة العالم';
  if (panel.kind === 'designs') return 'متجر الماس'; // V3.1045 Instinct: literal panel title
  if (panel.kind === 'search') return 'البحث';
  if (panel.kind === 'office') return 'دواوين المملكة';
  if (panel.kind === 'palace') return 'القصر';
  return STRINGS.categories[panel.category];
}

/**
 * V3.1062 one owner/order for the active full panel (ChatGPT
 * ruling on V3.1060): opening a full panel did not always close
 * the previous one, choosing bank/advisor from search left
 * search open, Escape could close a panel hidden under the
 * visible one, and the «ارجع» pill (z-130) covered the
 * bottom-left of full panels on a 390x844 phone. Full panels
 * are the fixed full-screen overlays below; scene panels
 * (objectives, provinces, build sheet) are not full panels and
 * keep their desktop behaviour. V3.1064 Instinct live: the
 * palace card was excluded too, so opening the palace over the
 * designs store (crown rail z-60 above the store z-50) opened
 * it hidden underneath and it never took ownership — palace
 * joins the owner at the bottom of the order, as the scene
 * card under every z-50 overlay. The order is
 * the real render order, bottom to top: every z-50 overlay in
 * App DOM order, then search (z-70), then hud and offices
 * (z-90, offices later in the DOM). The last open entry is the
 * panel the player actually sees.
 */
export type FullPanelKind =
  | 'palace' | 'designs' | 'bank' | 'advisor' | 'shared' | 'market'
  | 'embassy' | 'worldmap' | 'bourse' | 'settings'
  | 'notifications' | 'stock' | 'search' | 'hud' | 'office';

export const FULL_PANEL_ORDER: FullPanelKind[] = [
  'palace', 'designs', 'bank', 'advisor', 'shared', 'market', 'embassy',
  'worldmap', 'bourse', 'settings', 'notifications', 'stock',
  'search', 'hud', 'office',
];

function fullPanelIsOpen(state: PanelOpenState, kind: FullPanelKind): boolean {
  switch (kind) {
    case 'palace': return Boolean(state.palaceOpen);
    case 'designs': return Boolean(state.designsOpen);
    case 'bank': return Boolean(state.bankOpen);
    case 'advisor': return Boolean(state.advisorOpen);
    case 'shared': return Boolean(state.sharedOpen);
    case 'market': return Boolean(state.marketOpen);
    case 'embassy': return Boolean(state.embassyOpen);
    case 'worldmap': return Boolean(state.worldMapOpen);
    case 'bourse': return Boolean(state.bourseOpen);
    case 'settings': return Boolean(state.settingsOpen);
    case 'notifications': return Boolean(state.notificationsOpen);
    case 'stock': return Boolean(state.stockOpen);
    case 'search': return Boolean(state.searchOpen);
    case 'hud': return Boolean(state.hudDetail);
    case 'office': return Boolean(state.officeTab);
  }
}

/** Open full panels, bottom to top in render order. */
export function openFullPanels(state: PanelOpenState): FullPanelKind[] {
  return FULL_PANEL_ORDER.filter((kind) => fullPanelIsOpen(state, kind));
}

/** The full panel the player sees, or null when none is open. */
export function topmostFullPanel(
  state: PanelOpenState,
): FullPanelKind | null {
  const open = openFullPanels(state);
  return open.length ? open[open.length - 1] : null;
}

/** The same state with one full panel closed. */
export function closeFullPanel(
  state: PanelOpenState,
  kind: FullPanelKind,
): PanelOpenState {
  switch (kind) {
    case 'palace': return { ...state, palaceOpen: false };
    case 'designs': return { ...state, designsOpen: false };
    case 'bank': return { ...state, bankOpen: false };
    case 'advisor': return { ...state, advisorOpen: false };
    case 'shared': return { ...state, sharedOpen: false };
    case 'market': return { ...state, marketOpen: false };
    case 'embassy': return { ...state, embassyOpen: false };
    case 'worldmap': return { ...state, worldMapOpen: false };
    case 'bourse': return { ...state, bourseOpen: false };
    case 'settings': return { ...state, settingsOpen: false };
    case 'notifications': return { ...state, notificationsOpen: false };
    case 'stock': return { ...state, stockOpen: false };
    case 'search': return { ...state, searchOpen: false };
    case 'hud': return { ...state, hudDetail: null };
    case 'office': return { ...state, officeTab: null };
  }
}

/**
 * The one owner rule App applies to every PanelOpenState
 * transition: a newly opened full panel is the only one kept —
 * every other open full panel closes, search included, so no
 * hidden panel stays pending under the visible one. When
 * several open in one transition, the visible (topmost) one is
 * kept. With nothing newly opened, a lone open panel stands
 * and a legacy stack collapses to its visible panel.
 */
export function resolveFullPanelOwner(
  prev: PanelOpenState,
  next: PanelOpenState,
): { keep: FullPanelKind | null; close: FullPanelKind[] } {
  const openNext = openFullPanels(next);
  if (openNext.length <= 1)
    return { keep: openNext[0] ?? null, close: [] };
  const newlyOpened = openNext.filter(
    (kind) => !fullPanelIsOpen(prev, kind));
  const keep = newlyOpened.length
    ? newlyOpened[newlyOpened.length - 1]
    : openNext[openNext.length - 1];
  return { keep, close: openNext.filter((kind) => kind !== keep) };
}

/** The side button shows only when there is somewhere to return to,
 *  that panel is not already open, and no full panel is open —
 *  at z-130 it covered the bottom-left of full panels on a
 *  390x844 phone (V3.1062); it returns once the panel closes if
 *  a destination remains. */
export function sideReturnVisible(
  panel: LastPanel | null,
  open: PanelOpenState,
): boolean {
  if (!panel) return false;
  // V3.1064 Instinct: the pill stayed over an open citizen card
  // and covered its content — hide while that card is open too.
  if (open.citizenOpen) return false;
  if (openFullPanels(open).length > 0) return false;
  if (panel.kind === 'objectives') return !open.objectivesOpen;
  if (panel.kind === 'provinces') return !open.provincesOpen;
  if (panel.kind === 'advisor') return !open.advisorOpen;
  if (panel.kind === 'bank') return !open.bankOpen;
  if (panel.kind === 'bourse') return !open.bourseOpen;
  if (panel.kind === 'settings') return !open.settingsOpen;
  if (panel.kind === 'notifications') return !open.notificationsOpen;
  if (panel.kind === 'stock') return !open.stockOpen;
  if (panel.kind === 'hud') return open.hudDetail !== panel.detail;
  if (panel.kind === 'market') return !open.marketOpen;
  if (panel.kind === 'embassy') return !open.embassyOpen;
  if (panel.kind === 'shared') return !open.sharedOpen;
  if (panel.kind === 'worldmap') return !open.worldMapOpen;
  if (panel.kind === 'designs') return !open.designsOpen;
  if (panel.kind === 'search') return !open.searchOpen;
  if (panel.kind === 'office') return !open.officeTab;
  if (panel.kind === 'palace') return !open.palaceOpen;
  return open.openBuildCategory !== panel.category;
}
