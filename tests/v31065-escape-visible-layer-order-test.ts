// V3.1065 — one Escape order for every visible layer (ChatGPT
// ruling on V3.1063, still open after V3.1064): App checked the
// build tools / openBuildCategory BEFORE visibleFullPanel, and
// the full-panel order excluded the build menu, so with the
// build sheet open under a full panel Escape closed the hidden
// sheet first instead of the panel the player sees. The same
// split order put the side menu, citizen card, search and the
// armed tool in hand-written branches that did not match the
// real render order. Fix: one pure order (real z + DOM order,
// bottom to top) decides the single layer each Escape closes —
// full panels incl. palace, build menu, armed tool, side menu,
// search, citizen card; the «ارجع» pill (z-130) is not a
// closable layer and never swallows the press. Escape still
// registers no return destination; an ordinary close still
// does (V3.1061–V3.1064 laws kept). No economy, no new text.
import { readFileSync } from 'node:fs';
import {
  resolveReturnTarget, sideReturnVisible,
  type PanelOpenState,
} from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const mod = await import('../src/game/lastPanel') as Record<string, unknown>;
type Layer = { kind: string; panel?: string };
type EscapeState = Record<string, unknown> & { panels: PanelOpenState };
const topmostEscapeLayer = mod.topmostEscapeLayer as
  ((s: EscapeState) => Layer | null) | undefined;
const closeEscapeLayer = mod.closeEscapeLayer as
  ((s: EscapeState, l: Layer) => EscapeState) | undefined;
const order = mod.ESCAPE_LAYER_ORDER as string[] | undefined;
check('one Escape order exported from lastPanel',
  typeof topmostEscapeLayer === 'function' &&
  typeof closeEscapeLayer === 'function' &&
  Array.isArray(order) && order.length > 10);

const closedPanels: PanelOpenState = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
  advisorOpen: false, bankOpen: false, bourseOpen: false,
  settingsOpen: false, notificationsOpen: false, stockOpen: false,
  hudDetail: null, marketOpen: false, embassyOpen: false,
  sharedOpen: false, worldMapOpen: false, designsOpen: false,
  searchOpen: false, searchQuery: '', officeTab: null, palaceOpen: false,
  citizenOpen: false,
};
const base = (): EscapeState => ({
  panels: { ...closedPanels },
  armedToolOpen: false, inspectedThemeOpen: false,
  topBarLayer: null, buildingInfoOpen: false, bulkBuyOpen: false,
  landOfferOpen: false, selectionOpen: false, adviceNoticeOpen: false,
  awayReportOpen: false, adminOpen: false,
  level2Open: false, level3Open: false, returnPillVisible: false,
});
const withPanels = (patch: Partial<PanelOpenState>): EscapeState =>
  ({ ...base(), panels: { ...closedPanels, ...patch } });

if (topmostEscapeLayer && closeEscapeLayer && order) {
  // One press = close the topmost visible layer only; repeat
  // presses walk down the same order until nothing is open.
  const press = (s: EscapeState) => {
    const layer = topmostEscapeLayer(s);
    return { layer, next: layer ? closeEscapeLayer(s, layer) : s };
  };
  const drain = (s: EscapeState): string[] => {
    const kinds: string[] = [];
    let cur = s;
    for (let i = 0; i < 40; i++) {
      const { layer, next } = press(cur);
      if (!layer) break;
      kinds.push(layer.panel ? `${layer.kind}:${layer.panel}` : layer.kind);
      if (JSON.stringify(next) === JSON.stringify(cur)) break;
      cur = next;
    }
    return kinds;
  };
  const seq = (name: string, s: EscapeState, want: string[]) => {
    const got = drain(s);
    check(name, JSON.stringify(got) === JSON.stringify(want),
      `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
  };

  // The ruled defect: build sheet (z-30) under a full panel
  // (z-50) — the visible panel closes first, sheet next.
  seq('build menu under bank: bank first, then build menu',
    withPanels({ openBuildCategory: 'food', bankOpen: true }),
    ['full-panel:bank', 'build-menu']);
  seq('build menu under palace card: palace first',
    withPanels({ openBuildCategory: 'food', palaceOpen: true }),
    ['full-panel:palace', 'build-menu']);
  seq('build menu under search (z-70): search first',
    withPanels({ openBuildCategory: 'food', searchOpen: true }),
    ['full-panel:search', 'build-menu']);
  seq('build menu under offices (z-90): offices first',
    withPanels({ openBuildCategory: 'food', officeTab: 'labor' }),
    ['full-panel:office', 'build-menu']);

  // Side menu (z-40): above the build sheet and citizen card
  // (z-30), below every full panel (z-50+) and search (z-70).
  seq('side menu over build menu: side first',
    { ...withPanels({ openBuildCategory: 'food' }), topBarLayer: 'side' },
    ['topbar-menu', 'build-menu']);
  seq('side menu under bank: bank first, then side',
    { ...withPanels({ bankOpen: true }), topBarLayer: 'side' },
    ['full-panel:bank', 'topbar-menu']);
  seq('side menu under search: search first, then side',
    { ...withPanels({ searchOpen: true }), topBarLayer: 'side' },
    ['full-panel:search', 'topbar-menu']);
  // PRO stub is a z-70 modal inside TopBar, not the z-40 menu.
  seq('PRO modal over bank: modal first, then bank',
    { ...withPanels({ bankOpen: true }), topBarLayer: 'pro' },
    ['topbar-modal', 'full-panel:bank']);

  // Citizen card lives in the Inspector (z-30, DOM after the
  // build dock): over the build sheet, under side menu/panels.
  seq('citizen card over build menu: citizen first',
    withPanels({ openBuildCategory: 'food', citizenOpen: true }),
    ['citizen-card', 'build-menu']);
  seq('citizen card under bank: bank first, then citizen',
    withPanels({ citizenOpen: true, bankOpen: true }),
    ['full-panel:bank', 'citizen-card']);
  seq('citizen card under side menu: side first, then citizen',
    { ...withPanels({ citizenOpen: true }), topBarLayer: 'side' },
    ['topbar-menu', 'citizen-card']);
  seq('citizen card alone closes', withPanels({ citizenOpen: true }),
    ['citizen-card']);

  // Armed tool banner is z-80: over z-50 panels and search
  // (its own text promises Escape cancels it), under hud /
  // offices / admin (z-90). Cancelling it leaves the build
  // sheet for the next press — one layer per press.
  seq('armed tool over bank: tool first, then bank',
    { ...withPanels({ bankOpen: true }), armedToolOpen: true },
    ['armed-tool', 'full-panel:bank']);
  seq('armed tool over search: tool first, then search',
    { ...withPanels({ searchOpen: true }), armedToolOpen: true },
    ['armed-tool', 'full-panel:search']);
  seq('armed tool under offices: offices first, then tool',
    { ...withPanels({ officeTab: 'labor' }), armedToolOpen: true },
    ['full-panel:office', 'armed-tool']);
  seq('armed tool + build sheet: tool only, sheet next press',
    { ...withPanels({ openBuildCategory: 'food' }), armedToolOpen: true },
    ['armed-tool', 'build-menu']);
  seq('inspected theme + build sheet: inspected only first',
    { ...withPanels({ openBuildCategory: 'food' }),
      inspectedThemeOpen: true },
    ['inspected-theme', 'build-menu']);

  // Search alone, palace alone, objectives under build sheet.
  seq('search alone closes', withPanels({ searchOpen: true }),
    ['full-panel:search']);
  seq('palace alone closes', withPanels({ palaceOpen: true }),
    ['full-panel:palace']);
  seq('objectives (z-20) under build sheet: sheet first',
    withPanels({ objectivesOpen: true, openBuildCategory: 'food' }),
    ['build-menu', 'objectives']);
  seq('building info (z-50) over side menu: info first',
    { ...base(), buildingInfoOpen: true, topBarLayer: 'side' },
    ['building-info', 'topbar-menu']);

  // «ارجع» pill (z-130) is not closable: it never swallows
  // Escape, and alone Escape is a true no-op (destination kept).
  seq('return pill over bank: bank closes, pill untouched',
    { ...withPanels({ bankOpen: true }), returnPillVisible: true },
    ['full-panel:bank']);
  seq('return pill over build menu: build menu closes',
    { ...withPanels({ openBuildCategory: 'food' }),
      returnPillVisible: true },
    ['build-menu']);
  check('return pill alone: Escape has no layer to close',
    topmostEscapeLayer({ ...base(), returnPillVisible: true }) === null);
  check('nothing open: Escape has no layer to close',
    topmostEscapeLayer(base()) === null);

  // Every layer in the order is reachable and drains exactly
  // once: no swallowing, no hidden double-close.
  const everything: EscapeState = {
    panels: {
      ...closedPanels, objectivesOpen: true, provincesOpen: true,
      openBuildCategory: 'food', bankOpen: true, searchOpen: true,
      officeTab: 'labor', palaceOpen: true, citizenOpen: true,
    },
    armedToolOpen: true, inspectedThemeOpen: true,
    topBarLayer: 'side', buildingInfoOpen: true, bulkBuyOpen: true,
    landOfferOpen: true, selectionOpen: true, adviceNoticeOpen: true,
    awayReportOpen: true, adminOpen: true,
    level2Open: true, level3Open: true, returnPillVisible: true,
  };
  const drained = drain(everything);
  check('full stack drains one layer per press, no repeats',
    new Set(drained).size === drained.length && drained.length >= 15,
    JSON.stringify(drained));
  check('full stack: admin (z-90, last in DOM) closes first',
    drained[0] === 'admin', JSON.stringify(drained));
  check('full stack: objectives (z-20) close last',
    drained[drained.length - 1] === 'objectives',
    JSON.stringify(drained));

  // Return-destination law kept: Escape close registers
  // nothing; the same ordinary close registers the panel.
  const bankState = withPanels({ bankOpen: true });
  const afterEscape = press(bankState).next.panels;
  check('Escape bank close registers no return destination',
    resolveReturnTarget(bankState.panels, afterEscape, true,
      { kind: 'search', query: 'بنك' }) === null);
  check('ordinary bank close registers bank as return',
    resolveReturnTarget(bankState.panels, afterEscape, false, null)
      ?.kind === 'bank');
  const buildState = withPanels({ openBuildCategory: 'food' });
  const afterBuildEscape = press(buildState).next.panels;
  check('Escape build-menu close registers no return destination',
    resolveReturnTarget(buildState.panels, afterBuildEscape, true,
      null) === null);
  check('ordinary build-menu close registers its category',
    resolveReturnTarget(buildState.panels, afterBuildEscape, false, null)
      ?.kind === 'build');
  // Pill visibility law kept (V3.1062/V3.1064).
  check('pill hidden during full panel, citizen card, palace',
    !sideReturnVisible({ kind: 'bank' },
      { ...closedPanels, designsOpen: true }) &&
    !sideReturnVisible({ kind: 'bank' },
      { ...closedPanels, citizenOpen: true }) &&
    !sideReturnVisible({ kind: 'bank' },
      { ...closedPanels, palaceOpen: true }) &&
    sideReturnVisible({ kind: 'bank' }, closedPanels));
}

// ── App wiring: one order call decides; no hand-written branch
// checks build tools before the visible panel any more.
const app = readFileSync('src/App.tsx', 'utf8');
const escapeAt = app.indexOf('const handleEscape');
const stack = app.slice(escapeAt, escapeAt + 4000);
check('App Escape decides via topmostEscapeLayer once',
  (stack.match(/topmostEscapeLayer\(/g) ?? []).length === 1);
check('App Escape no longer checks build tools before panels',
  !stack.includes('openBuildCategory !== null ||'));
check('App reports TopBar layer kind, not only open boolean',
  app.includes('topBarLayer') &&
  readFileSync('src/components/TopBar.tsx', 'utf8')
    .includes('onMenuLayerChange'));
check('exactly one Escape keydown listener in App',
  (app.match(/addEventListener\('keydown'/g) ?? []).length === 1);

// One-minute simulation (احمد law) — game logic untouched.
const T = Date.UTC(2026, 11, 19, 8);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} citizens=${sim.citizens.length}`);

check('boot stamp V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
