// V3.1062 — one owner/order for the active full panel (ChatGPT
// ruling on V3.1060, still open after V3.1061 unified only the
// close tracking): opening a full panel did not always close the
// previous one, choosing bank/advisor from search left search
// open, Escape could close a panel hidden under the visible one
// (store, then search, then bank), and the «ارجع» pill (z-130)
// covered the bottom-left of full panels on a 390x844 phone
// (y≈650; advisor 86dvh, bank 92dvh). Fix: ONE owner rule in
// lastPanel.ts — a newly opened full panel is the only one kept,
// every other full panel (search included) closes; Escape closes
// the visible (topmost by real render order) panel only and
// registers no return destination (V3.1061 law stands); the pill
// hides while any full panel is open and returns after it if a
// destination remains; an ordinary close still registers the
// return destination. No economy numbers, no new player text.
import { readFileSync } from 'node:fs';
import {
  sideReturnVisible, resolveReturnTarget,
  type LastPanel, type PanelOpenState,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const app = readFileSync('src/App.tsx', 'utf8');

const mod = await import('../src/game/lastPanel') as Record<string, unknown>;
type FullKind = string;
const openFullPanels = mod.openFullPanels as
  ((s: PanelOpenState) => FullKind[]) | undefined;
const topmostFullPanel = mod.topmostFullPanel as
  ((s: PanelOpenState) => FullKind | null) | undefined;
const resolveFullPanelOwner = mod.resolveFullPanelOwner as
  ((prev: PanelOpenState, next: PanelOpenState) =>
    { keep: FullKind | null; close: FullKind[] }) | undefined;
const closeFullPanel = mod.closeFullPanel as
  ((s: PanelOpenState, kind: FullKind) => PanelOpenState) | undefined;
check('full-panel owner rule exported from lastPanel',
  typeof openFullPanels === 'function' &&
  typeof topmostFullPanel === 'function' &&
  typeof resolveFullPanelOwner === 'function' &&
  typeof closeFullPanel === 'function');

const closedAll: PanelOpenState = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
  advisorOpen: false, bankOpen: false, bourseOpen: false,
  settingsOpen: false, notificationsOpen: false, stockOpen: false,
  hudDetail: null, marketOpen: false, embassyOpen: false,
  sharedOpen: false, worldMapOpen: false, designsOpen: false,
  searchOpen: false, searchQuery: '', officeTab: null, palaceOpen: false,
};

// Every full panel: kind -> open patch.
const fullPanels: Array<[string, Partial<PanelOpenState>]> = [
  ['designs', { designsOpen: true }],
  ['bank', { bankOpen: true }],
  ['advisor', { advisorOpen: true }],
  ['shared', { sharedOpen: true }],
  ['market', { marketOpen: true }],
  ['embassy', { embassyOpen: true }],
  ['worldmap', { worldMapOpen: true }],
  ['bourse', { bourseOpen: true }],
  ['settings', { settingsOpen: true }],
  ['notifications', { notificationsOpen: true }],
  ['stock', { stockOpen: true }],
  ['search', { searchOpen: true, searchQuery: 'بنك' }],
  ['hud', { hudDetail: 'gold' }],
  ['office', { officeTab: 'labor' }],
];
const openPatch = (kind: string) =>
  fullPanels.find(([k]) => k === kind)![1];

if (openFullPanels && topmostFullPanel && resolveFullPanelOwner && closeFullPanel) {
  // Simulate App: a press opens `kind` on top of `state`; the one
  // owner effect then closes everything the rule names.
  const pressOpen = (state: PanelOpenState, kind: string) => {
    const next: PanelOpenState = { ...state, ...openPatch(kind) };
    const owner = resolveFullPanelOwner(state, next);
    let settled = next;
    for (const k of owner.close) settled = closeFullPanel(settled, k);
    return { owner, settled };
  };

  // Acceptance: store -> bank leaves the bank alone.
  const store = pressOpen(closedAll, 'designs').settled;
  const toBank = pressOpen(store, 'bank');
  check('store->bank: bank kept, store closed',
    toBank.owner.keep === 'bank' && toBank.owner.close.includes('designs'));
  check('store->bank: only the bank remains open',
    JSON.stringify(openFullPanels(toBank.settled)) === '["bank"]',
    JSON.stringify(openFullPanels(toBank.settled)));

  // Acceptance: bank -> advisor leaves the advisor alone.
  const toAdvisor = pressOpen(toBank.settled, 'advisor');
  check('bank->advisor: only the advisor remains open',
    JSON.stringify(openFullPanels(toAdvisor.settled)) === '["advisor"]',
    JSON.stringify(openFullPanels(toAdvisor.settled)));

  // Acceptance: search -> destination leaves no search behind.
  for (const dest of ['bank', 'advisor', 'settings', 'office', 'hud']) {
    const search = pressOpen(closedAll, 'search').settled;
    const landed = pressOpen(search, dest);
    check(`search->${dest}: search closed, only ${dest} open`,
      JSON.stringify(openFullPanels(landed.settled)) ===
        JSON.stringify([dest]),
      JSON.stringify(openFullPanels(landed.settled)));
  }

  // Exhaustive: every ordered pair — opening the second full
  // panel always leaves exactly that panel, nothing hidden pending.
  let pairFailures = 0;
  for (const [first] of fullPanels) {
    for (const [second] of fullPanels) {
      if (first === second) continue;
      const settled = pressOpen(pressOpen(closedAll, first).settled, second)
        .settled;
      if (JSON.stringify(openFullPanels(settled)) !==
          JSON.stringify([second])) pairFailures++;
    }
  }
  check('every ordered full-panel pair leaves only the new panel',
    pairFailures === 0, `${pairFailures} pairs left a hidden panel`);

  // The reported stack can no longer form: store, then search,
  // then bank — each step leaves one panel; one Escape then
  // closes the visible bank only and registers no destination.
  let state = pressOpen(closedAll, 'designs').settled;
  state = pressOpen(state, 'search').settled;
  check('store->search: only search open',
    JSON.stringify(openFullPanels(state)) === '["search"]');
  state = pressOpen(state, 'bank').settled;
  check('store->search->bank: only bank open, nothing hidden',
    JSON.stringify(openFullPanels(state)) === '["bank"]',
    JSON.stringify(openFullPanels(state)));
  const visible = topmostFullPanel(state);
  check('Escape target is the visible bank', visible === 'bank');
  const afterEscape = closeFullPanel(state, visible!);
  check('one Escape closes the visible panel only',
    openFullPanels(afterEscape).length === 0);
  check('Escape registers no return destination (V3.1061 law)',
    resolveReturnTarget(state, afterEscape, true,
      { kind: 'designs' }) === null);

  // Render order is real: among legacy simultaneous panels the
  // topmost is what the player sees (bank renders after the
  // store at the same z-50; search z-70 and offices/hud z-90
  // sit above every z-50 panel).
  check('topmost of store+bank is bank (later render, same z)',
    topmostFullPanel({ ...closedAll, designsOpen: true, bankOpen: true })
      === 'bank');
  check('topmost of bank+search is search (z-70 over z-50)',
    topmostFullPanel({ ...closedAll, bankOpen: true, searchOpen: true })
      === 'search');
  check('topmost of search+office is office (z-90 over z-70)',
    topmostFullPanel({ ...closedAll, searchOpen: true, officeTab: 'labor' })
      === 'office');
  check('no full panel open: topmost is null',
    topmostFullPanel(closedAll) === null);

  // Ordinary close still registers the return destination, and
  // replacement registers the panel that actually closed.
  check('ordinary bank close registers bank',
    resolveReturnTarget(toBank.settled, closedAll, false, null)?.kind
      === 'bank');
  check('store replaced by bank registers the store',
    resolveReturnTarget(store, toBank.settled, false, null)?.kind
      === 'designs');
}

// Acceptance (phone 390x844): the pill sits at bottom:150px,
// min-height 44px, so its top edge is y=844-150-44=650. Advisor
// (86dvh≈726px tall, centred) and bank (92dvh≈776px) both cover
// y=650 at the left edge — so while either is open the pill must
// be hidden, and it returns after close if a destination remains.
const pillTopY = 844 - 150 - 44;
check('phone geometry: pill top y=650 inside advisor/bank span',
  pillTopY === 650 &&
  (844 - 0.86 * 844) / 2 < pillTopY &&
  (844 - 0.92 * 844) / 2 < pillTopY);
const destination: LastPanel = { kind: 'designs' };
check('pill hidden while advisor open on phone',
  !sideReturnVisible(destination, { ...closedAll, advisorOpen: true }));
check('pill hidden while bank open on phone',
  !sideReturnVisible(destination, { ...closedAll, bankOpen: true }));
check('pill hidden while any full panel open, whatever the destination',
  fullPanels.every(([, patch]) =>
    !sideReturnVisible(destination, { ...closedAll, ...patch })));
check('pill returns after the full panel closes',
  sideReturnVisible(destination, closedAll));

// ── App wiring: one owner effect, Escape reads the same order,
// search destinations close search even when not full panels.
check('App has exactly one full-panel owner call site',
  (app.match(/resolveFullPanelOwner\(/g) ?? []).length === 1);
// V3.1065: Escape decides via the one visible-layer order,
// whose full-panel slots keep this render order.
check('Escape closes via topmostEscapeLayer',
  (app.match(/topmostEscapeLayer\(/g) ?? []).length === 1);
check('search menu destination closes search first',
  /onSearchMenu=\{\(menuId\) => \{\s*setSearchPanelOpen\(false\);/.test(app));
check('search land destination closes search first',
  /onSearchLand=\{\(cubeId, themeId\) => \{[^}]*setSearchPanelOpen\(false\);/.test(app));
check('pill still gated by sideReturnVisible at z-130',
  app.includes('sideReturnVisible(lastPanel,') && app.includes('z-[130]'));

check('boot stamp V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
