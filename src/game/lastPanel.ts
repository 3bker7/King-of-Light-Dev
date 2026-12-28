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
  /** Land/building Inspector card open (scene card, not a panel). */
  selectionOpen?: boolean;
  /** Centred modal open (away report, building info, level, offer). */
  modalOpen?: boolean;
  /** Advice notice open (bottom bar, «فهمت» button at the left). */
  noticeOpen?: boolean;
  /** Any TopBar layer open (dev menu bottom-left, PRO modal). */
  topBarOpen?: boolean;
  /** Admin console open (full-screen, developer only). */
  adminOpen?: boolean;
  /** Placement tool armed (banner owns cancel/return). */
  armedOpen?: boolean;
  /** Building-info card open (detour from build sheet). */
  infoOpen?: boolean;
  tutorialOptionsOpen?: boolean;
  /** Visiting another kingdom (visit bar owns the bottom). */
  visitOpen?: boolean;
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

/** V3.2517 Instinct V3.2515: cancel already delivered
 * the return to the sheet, so closing that returned
 * sheet must not mint a fresh «ارجع» destination
 * (orphan pill duplicating the dock door). Source
 * marker law: only the returned category is marked;
 * dismissing it (close to nothing, or replaced by
 * another panel) registers nothing and keeps any
 * older destination; arming/switching category is a
 * new voluntary journey and clears the marker with
 * normal registration; a building-info detour keeps
 * the marker across the round trip; Escape clears
 * it so it never suppresses a later voluntary close.
 * Ordinary voluntary closes still register (V3.403). */
export function resolveReturnWithCancelMarker(
  prev: PanelOpenState,
  next: PanelOpenState,
  escapeClose: boolean,
  current: LastPanel | null,
  marker: ThemeCategory | null,
): { target: LastPanel | null;
     marker: ThemeCategory | null } {
  if (escapeClose) return { target: null, marker: null };
  if (marker !== null &&
      prev.openBuildCategory === marker &&
      next.openBuildCategory !== marker) {
    if (next.infoOpen)
      return { target: current, marker };
    if (next.openBuildCategory === null &&
        !next.armedOpen)
      return { target: current, marker: null };
    return {
      target: resolveReturnTarget(prev, next, false, current),
      marker: null,
    };
  }
  if (marker !== null &&
      prev.infoOpen && !next.infoOpen &&
      next.openBuildCategory === marker)
    return { target: current, marker };
  return {
    target: resolveReturnTarget(prev, next, false, current),
    marker,
  };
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
  if (panel.kind === 'designs') return 'صندوق الماس'; // V3.1045 Instinct: literal panel title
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
  // V3.1338: same over the land/building Inspector card — the
  // pill (bottom 150px, z-130) covered its content and the
  // demolish button on احمد's phone screenshot.
  if (open.selectionOpen) return false;
  // V3.1339: the scene sheets reach the pill's zone too — the
  // mobile build sheet (bottom 56px, max-h 45dvh, z-30) and
  // the portrait goals panel (top 210px, left-3) run under
  // bottom 150px, so the pill covered their cards. It yields
  // to every open sheet/panel and returns after it closes.
  if (open.openBuildCategory !== null) return false;
  if (open.objectivesOpen || open.provincesOpen) return false;
  // V3.1340: centred modals (away report, building info, level
  // 2/3 — fixed inset-0, z-50) and the wrapping land-build
  // offer bar run under the pill (z-130) too, so it floated
  // over their content/buttons.
  if (open.modalOpen) return false;
  // V3.1341: the advice notice (inset-x-3, bottom-24, z-95)
  // puts its «فهمت» button at the left in RTL, under the pill.
  if (open.noticeOpen) return false;
  // V3.1342: the TopBar's own layers run under the pill too —
  // the developer menu opens upward from the bottom-left chip
  // (bottom 92px, z-50) exactly under it, the PRO modal is
  // centred (z-70), and the admin console is full-screen
  // (z-90). The pill yields to them and returns after.
  if (open.topBarOpen) return false;
  if (open.adminOpen) return false;
  // V3.2514 Instinct V3.2512: pill returned the sheet
  // without cancelling, orphaning the armed banner
  // under it. While armed the banner owns the way
  // back (cancel returns the sheet, V3.2510).
  if (open.armedOpen) return false;
  // V3.2784 overlay inventory: the visit bar (bottom-24 /
  // sm:bottom-20, max-h-[48vh], z-30) reaches the pill band
  // (bottom 150px, z-[130]) at 390x844 in both orientations,
  // even in its shortest title+button form, so the pill
  // covered visit text and stole its touch. An open visit is
  // an open surface: yield, then return after it closes.
  if (open.visitOpen) return false;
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

/**
 * V3.1065 one Escape order for every visible layer (ChatGPT
 * ruling on V3.1063, still open after V3.1064): App checked the
 * build tools / openBuildCategory before visibleFullPanel, and
 * the full-panel order excluded the build menu, so with the
 * build sheet open under a full panel Escape closed the hidden
 * sheet first instead of the panel the player sees. The side
 * menu, citizen card, search and armed tool sat in hand-written
 * branches that did not match the real render order either.
 * This is the single order, bottom to top by real z-index and
 * DOM order: objectives/provinces (z-20), build sheet and the
 * Inspector scene cards (z-30, Inspector later in the DOM),
 * palace scene card, TopBar menus (z-40), z-50 overlays in DOM
 * order, PRO modal and search (z-70), armed-tool banner (z-80),
 * hud/offices/admin (z-90). The «ارجع» pill (z-130) is not a
 * closable layer: it is never in this order, so it can never
 * swallow a press. The advice notice is a non-modal status
 * line (V3.453): it yields to every real layer and closes only
 * when nothing else is open. One Escape closes exactly the
 * topmost entry; the next press walks one step down.
 */
export type TopBarLayerKind =
  | 'pro' | 'dev' | 'speed' | 'fps' | 'clock' | 'side';

export interface EscapeLayerState {
  panels: PanelOpenState;
  armedToolOpen?: boolean;
  inspectedThemeOpen?: boolean;
  topBarLayer?: TopBarLayerKind | null;
  buildingInfoOpen?: boolean;
  bulkBuyOpen?: boolean;
  landOfferOpen?: boolean;
  selectionOpen?: boolean;
  adviceNoticeOpen?: boolean;
  awayReportOpen?: boolean;
  adminOpen?: boolean;
  level2Open?: boolean;
  level3Open?: boolean;
  tutorialOptionsOpen?: boolean;
  tutorialGuideOpen?: boolean;
  /** Visible but never closable by Escape — see above. */
  returnPillVisible?: boolean;
}

export type EscapeLayer =
  | { kind: 'full-panel'; panel: FullPanelKind }
  | { kind: 'objectives' | 'provinces' | 'advice-notice' }
  | { kind: 'build-menu' | 'inspected-theme' | 'armed-tool' }
  | { kind: 'bulk-buy' | 'land-offer' | 'selection' | 'citizen-card' }
  | { kind: 'topbar-menu' | 'topbar-modal' }
  | { kind: 'building-info' | 'away-report' | 'admin' }
  | { kind: 'level2' | 'level3' }
  | { kind: 'tutorial-options' | 'tutorial-guide' };

/** Bottom to top; full panels appear by their render slot. */
export const ESCAPE_LAYER_ORDER: string[] = [
  'objectives', 'provinces', 'advice-notice',
  'build-menu', 'inspected-theme', 'bulk-buy', 'land-offer',
  'selection', 'citizen-card', 'full-panel:palace',
  'topbar-menu',
  'full-panel:designs', 'full-panel:bank', 'full-panel:advisor',
  'full-panel:shared', 'building-info', 'full-panel:market',
  'full-panel:embassy', 'full-panel:worldmap', 'away-report',
  'full-panel:bourse', 'level2', 'level3', 'full-panel:settings',
  'full-panel:notifications', 'full-panel:stock',
  'topbar-modal', 'full-panel:search',
  'armed-tool',
  'full-panel:hud', 'full-panel:office', 'admin',
  // V3.2295: tutorial card z-95 sits above admin z-90.
  'tutorial-options',
  // V3.2316: kingdom guide z-96 dialog above the card.
  'tutorial-guide',
];

function escapeLayerIsOpen(
  state: EscapeLayerState,
  key: string,
): EscapeLayer | null {
  const p = state.panels;
  if (key.startsWith('full-panel:')) {
    const panel = key.slice('full-panel:'.length) as FullPanelKind;
    return fullPanelIsOpen(p, panel) ? { kind: 'full-panel', panel } : null;
  }
  switch (key) {
    case 'objectives': return p.objectivesOpen ? { kind: 'objectives' } : null;
    case 'provinces': return p.provincesOpen ? { kind: 'provinces' } : null;
    case 'advice-notice':
      return state.adviceNoticeOpen ? { kind: 'advice-notice' } : null;
    case 'build-menu':
      return p.openBuildCategory !== null ? { kind: 'build-menu' } : null;
    case 'inspected-theme':
      return state.inspectedThemeOpen ? { kind: 'inspected-theme' } : null;
    case 'bulk-buy': return state.bulkBuyOpen ? { kind: 'bulk-buy' } : null;
    case 'land-offer':
      return state.landOfferOpen ? { kind: 'land-offer' } : null;
    case 'selection':
      return state.selectionOpen ? { kind: 'selection' } : null;
    case 'citizen-card':
      return p.citizenOpen ? { kind: 'citizen-card' } : null;
    case 'topbar-menu':
      return state.topBarLayer && state.topBarLayer !== 'pro'
        ? { kind: 'topbar-menu' } : null;
    case 'topbar-modal':
      return state.topBarLayer === 'pro' ? { kind: 'topbar-modal' } : null;
    case 'building-info':
      return state.buildingInfoOpen ? { kind: 'building-info' } : null;
    case 'away-report':
      return state.awayReportOpen ? { kind: 'away-report' } : null;
    case 'level2': return state.level2Open ? { kind: 'level2' } : null;
    case 'level3': return state.level3Open ? { kind: 'level3' } : null;
    case 'armed-tool':
      return state.armedToolOpen ? { kind: 'armed-tool' } : null;
    case 'admin': return state.adminOpen ? { kind: 'admin' } : null;
    case 'tutorial-options':
      return state.tutorialOptionsOpen
        ? { kind: 'tutorial-options' } : null;
    case 'tutorial-guide':
      return state.tutorialGuideOpen
        ? { kind: 'tutorial-guide' } : null;
    default: return null;
  }
}

/** The one visible layer an Escape press closes, or null. */
export function topmostEscapeLayer(
  state: EscapeLayerState,
): EscapeLayer | null {
  for (let i = ESCAPE_LAYER_ORDER.length - 1; i >= 0; i--) {
    const layer = escapeLayerIsOpen(state, ESCAPE_LAYER_ORDER[i]);
    if (layer) return layer;
  }
  return null;
}

/** The same state with exactly that one layer closed. */
export function closeEscapeLayer(
  state: EscapeLayerState,
  layer: EscapeLayer,
): EscapeLayerState {
  const p = state.panels;
  switch (layer.kind) {
    case 'full-panel':
      return { ...state, panels: closeFullPanel(p, layer.panel) };
    case 'objectives':
      return { ...state, panels: { ...p, objectivesOpen: false } };
    case 'provinces':
      return { ...state, panels: { ...p, provincesOpen: false } };
    case 'build-menu':
      return { ...state, panels: { ...p, openBuildCategory: null } };
    case 'citizen-card':
      return { ...state, panels: { ...p, citizenOpen: false } };
    case 'advice-notice': return { ...state, adviceNoticeOpen: false };
    case 'inspected-theme': return { ...state, inspectedThemeOpen: false };
    case 'bulk-buy': return { ...state, bulkBuyOpen: false };
    case 'land-offer': return { ...state, landOfferOpen: false };
    case 'selection': return { ...state, selectionOpen: false };
    case 'topbar-menu':
    case 'topbar-modal': return { ...state, topBarLayer: null };
    case 'building-info': return { ...state, buildingInfoOpen: false };
    case 'away-report': return { ...state, awayReportOpen: false };
    case 'level2': return { ...state, level2Open: false };
    case 'level3': return { ...state, level3Open: false };
    case 'armed-tool': return { ...state, armedToolOpen: false };
    case 'admin': return { ...state, adminOpen: false };
    case 'tutorial-options':
      return { ...state, tutorialOptionsOpen: false };
    case 'tutorial-guide':
      return { ...state, tutorialGuideOpen: false };
  }
}
