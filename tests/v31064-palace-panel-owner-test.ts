// V3.1064 — palace takes panel ownership (Instinct live on
// V3.1062, 2026-12-19): designs store open, then palace (crown
// rail z-60 sits above the store z-50, so the press lands) —
// the palace never appeared and never took ownership, because
// palace was not a FullPanelKind and handleToggleKingdom closed
// no full panel; the palace card opened hidden under the store.
// Reverse (palace, then store) worked on phone only. Fix: palace
// joins the one owner/order at the bottom of the render order
// (scene card under every z-50 overlay): opening palace closes
// the previous panel, opening any panel closes palace, Escape
// closes the visible topmost only. Also Instinct: the «ارجع»
// pill (z-130) stayed over an open citizen card covering its
// content — the pill now hides while a citizen card is open.
// No economy numbers, no new player text.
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

// Every owned panel, palace included: kind -> open patch.
const panels: Array<[string, Partial<PanelOpenState>]> = [
  ['palace', { palaceOpen: true }],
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
  ['search', { searchOpen: true, searchQuery: 'قصر' }],
  ['hud', { hudDetail: 'gold' }],
  ['office', { officeTab: 'labor' }],
];
const openPatch = (kind: string) =>
  panels.find(([k]) => k === kind)![1];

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

  // Instinct acceptance, exact order: store -> palace.
  const store = pressOpen(closedAll, 'designs').settled;
  const toPalace = pressOpen(store, 'palace');
  check('store->palace: palace kept, store closed',
    toPalace.owner.keep === 'palace' &&
    toPalace.owner.close.includes('designs'),
    JSON.stringify(toPalace.owner));
  check('store->palace: only the palace remains open',
    JSON.stringify(openFullPanels(toPalace.settled)) === '["palace"]',
    JSON.stringify(openFullPanels(toPalace.settled)));
  check('store replaced by palace registers the store as return',
    resolveReturnTarget(store, toPalace.settled, false, null)?.kind
      === 'designs');

  // Reverse: palace -> store leaves only the store, and the
  // palace close registers as the return destination.
  const palace = pressOpen(closedAll, 'palace').settled;
  const toStore = pressOpen(palace, 'designs');
  check('palace->store: only the store remains open',
    JSON.stringify(openFullPanels(toStore.settled)) === '["designs"]',
    JSON.stringify(openFullPanels(toStore.settled)));
  check('palace replaced by store registers the palace as return',
    resolveReturnTarget(palace, toStore.settled, false, null)?.kind
      === 'palace');

  // Exhaustive: every ordered pair among all 15 owned panels —
  // opening the second always leaves exactly that panel.
  let pairFailures = 0;
  for (const [first] of panels) {
    for (const [second] of panels) {
      if (first === second) continue;
      const settled = pressOpen(pressOpen(closedAll, first).settled, second)
        .settled;
      if (JSON.stringify(openFullPanels(settled)) !==
          JSON.stringify([second])) pairFailures++;
    }
  }
  check('every ordered pair (palace included) leaves only the new panel',
    pairFailures === 0, `${pairFailures} pairs left a hidden panel`);

  // Render order: palace is the scene card under every z-50
  // overlay, so in a legacy stack Escape targets the overlay
  // the player sees, never the hidden palace.
  check('topmost of palace+store is the store (z-50 over scene card)',
    topmostFullPanel({ ...closedAll, palaceOpen: true, designsOpen: true })
      === 'designs');
  check('topmost of palace alone is palace (Escape closes it)',
    topmostFullPanel({ ...closedAll, palaceOpen: true }) === 'palace');
  const afterEscape = closeFullPanel(palace, 'palace');
  check('one Escape closes the palace only',
    openFullPanels(afterEscape).length === 0 &&
    afterEscape.palaceOpen === false);
  check('Escape registers no return destination (V3.1061 law)',
    resolveReturnTarget(palace, afterEscape, true,
      { kind: 'designs' }) === null);
}

// Pill: hidden while a citizen card is open (Instinct), hidden
// while the palace itself is open, back after both close.
const destination: LastPanel = { kind: 'designs' };
check('pill hidden while citizen card open',
  !sideReturnVisible(destination,
    { ...closedAll, citizenOpen: true } as PanelOpenState));
check('pill hidden while palace open',
  !sideReturnVisible(destination, { ...closedAll, palaceOpen: true }));
check('pill returns after citizen card and palace close',
  sideReturnVisible(destination, closedAll));

// ── App wiring: the real open paths, not only the pure rule.
// Crown/side-menu/search kingdom all funnel to handleToggleKingdom;
// the owner effect must be able to close the palace, and the pill
// gate must receive the citizen-card state.
check('App owner effect can close the palace',
  /kind === 'palace'/.test(app));
check('crown press opens palace via handleToggleKingdom',
  app.includes('onToggleKingdom={handleToggleKingdom}'));
check('search kingdom destination opens palace via handleToggleKingdom',
  /menuId === 'kingdom'\) handleToggleKingdom\(\)/.test(app));
check('pill gate receives citizen-card state',
  /citizenOpen: citizenInfo !== null/.test(app));
check('App still has exactly one full-panel owner call site',
  (app.match(/resolveFullPanelOwner\(/g) ?? []).length === 1);

check('boot stamp V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
