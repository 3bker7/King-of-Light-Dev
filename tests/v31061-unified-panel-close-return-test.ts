// V3.1061 — unified panel-close tracking for the «ارجع» pill
// (ChatGPT ruling on V3.1059, still open on V3.1060): App ran two
// split close trackers — one for objectives/provinces/build, one
// for the extra panels with the first three stubbed false. Two
// effects meant the Escape marker was consumed by whichever ran
// first and simultaneous closes were decided by effect order
// (extra overwrote main), not by one rule. Fix: ONE tracker in
// App passing the complete PanelOpenState prev/next to
// resolveReturnTarget; Escape still cancels the destination and
// never registers, ordinary close (X / press-outside / replaced)
// registers the correct named destination, opening a panel from
// search or advisor advice registers only what actually closed,
// the press consumes the destination and a fresh close
// re-registers it, and returning to search restores its query.
// No economy numbers, no new player-facing text.
import { readFileSync } from 'node:fs';
import {
  panelJustClosed, sideReturnVisible, lastPanelLabelAr,
  type LastPanel, type PanelOpenState,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const app = readFileSync('src/App.tsx', 'utf8');
const lastPanelSrc = readFileSync('src/game/lastPanel.ts', 'utf8');

// The unified resolver must exist in the pure layer.
const mod = await import('../src/game/lastPanel') as Record<string, unknown>;
const resolve = mod.resolveReturnTarget as
  | ((prev: PanelOpenState, next: PanelOpenState,
      escapeClose: boolean, current: LastPanel | null) => LastPanel | null)
  | undefined;
check('resolveReturnTarget exported from lastPanel', typeof resolve === 'function');

const closedAll: PanelOpenState = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
  advisorOpen: false, bankOpen: false, bourseOpen: false,
  settingsOpen: false, notificationsOpen: false, stockOpen: false,
  hudDetail: null, marketOpen: false, embassyOpen: false,
  sharedOpen: false, worldMapOpen: false, designsOpen: false,
  searchOpen: false, searchQuery: '', officeTab: null, palaceOpen: false,
};

// Every supported panel: open patch -> expected kind + label.
const panels: Array<[string, Partial<PanelOpenState>, string]> = [
  ['objectives', { objectivesOpen: true }, 'الأهداف'],
  ['provinces', { provincesOpen: true }, 'الولايات والقرى'],
  ['advisor', { advisorOpen: true }, 'المستشار'],
  ['bank', { bankOpen: true }, 'البنك'],
  ['bourse', { bourseOpen: true }, 'البورصة'],
  ['settings', { settingsOpen: true }, 'الإعدادات'],
  ['notifications', { notificationsOpen: true }, 'الإشعارات'],
  ['stock', { stockOpen: true }, 'المخزون'],
  ['hud', { hudDetail: 'gold' }, 'الذهب'],
  ['market', { marketOpen: true }, 'سوق اللاعبين'],
  ['embassy', { embassyOpen: true }, 'السفارات الثنائية'],
  ['shared', { sharedOpen: true }, 'العالم المشترك'],
  ['worldmap', { worldMapOpen: true }, 'خريطة العالم'],
  ['designs', { designsOpen: true }, 'صندوق الماس'],
  ['search', { searchOpen: true, searchQuery: 'قمح' }, 'البحث'],
  ['office', { officeTab: 'labor' }, 'دواوين المملكة'],
  ['palace', { palaceOpen: true }, 'القصر'],
  ['build', { openBuildCategory: 'food' }, 'الغذاء والزراعة'],
];

if (resolve) {
  for (const [kind, openPatch, label] of panels) {
    const open: PanelOpenState = { ...closedAll, ...openPatch };
    // Ordinary close registers the destination, correctly named.
    const registered = resolve(open, closedAll, false, null);
    check(`${kind}: ordinary close registers return destination`,
      registered?.kind === kind, JSON.stringify(registered));
    check(`${kind}: destination named «${label}» under 12 words`,
      registered !== null && lastPanelLabelAr(registered) === label &&
      label.split(/\s+/).length < 12);
    check(`${kind}: pill visible after close, hidden while open`,
      sideReturnVisible(registered, closedAll) &&
      !sideReturnVisible(registered, open));
    // Escape close cancels and never registers — even over an
    // older destination.
    check(`${kind}: Escape close registers nothing`,
      resolve(open, closedAll, true, null) === null);
    check(`${kind}: Escape close cancels older destination`,
      resolve(open, closedAll, true, { kind: 'settings' }) === null);
    // Press consumes (App sets null); reopening alone creates no
    // destination; closing again re-registers a fresh one.
    check(`${kind}: reopening after consume creates no destination`,
      resolve(closedAll, open, false, null) === null);
    check(`${kind}: fresh close after consume re-registers`,
      resolve(open, closedAll, false, null)?.kind === kind);
    // No transition keeps the existing destination untouched.
    check(`${kind}: idle transition keeps destination`,
      resolve(open, open, false, { kind: 'bank' })?.kind === 'bank');
  }

  // Search query travels with the destination and is restored.
  const searchClosed = resolve(
    { ...closedAll, searchOpen: true, searchQuery: 'قمح' },
    { ...closedAll, searchQuery: 'قمح' }, false, null);
  check('search: query snapshot kept for return',
    searchClosed?.kind === 'search' && searchClosed.query === 'قمح',
    JSON.stringify(searchClosed));

  // Opening a panel from search: only search closed, so the
  // destination is search (with query) — never the opened panel.
  const fromSearch = resolve(
    { ...closedAll, searchOpen: true, searchQuery: 'بنك' },
    { ...closedAll, bankOpen: true, searchQuery: 'بنك' }, false, null);
  check('open bank from search: destination is search, not bank',
    fromSearch?.kind === 'search' && fromSearch.query === 'بنك',
    JSON.stringify(fromSearch));

  // Opening a panel from advisor advice: advisor closed, market
  // opened — destination is the advisor, not the market.
  const fromAdvice = resolve(
    { ...closedAll, advisorOpen: true },
    { ...closedAll, marketOpen: true }, false, null);
  check('open market from advisor: destination is advisor, not market',
    fromAdvice?.kind === 'advisor', JSON.stringify(fromAdvice));

  // Simultaneous closes (the split-tracker defect): one rule
  // decides, panelJustClosed order — objectives beats advisor,
  // and the result is a single destination, never overwritten.
  const both = resolve(
    { ...closedAll, objectivesOpen: true, advisorOpen: true },
    closedAll, false, null);
  check('simultaneous objectives+advisor close: one destination',
    both?.kind === 'objectives', JSON.stringify(both));
  const bothExtra = resolve(
    { ...closedAll, settingsOpen: true, openBuildCategory: 'food' },
    closedAll, false, null);
  check('simultaneous settings+build close: one destination',
    bothExtra?.kind === 'settings', JSON.stringify(bothExtra));
}

// panelJustClosed itself still agrees on every panel.
for (const [kind, openPatch] of panels) {
  check(`${kind}: panelJustClosed agrees`,
    panelJustClosed({ ...closedAll, ...openPatch }, closedAll)?.kind === kind);
}

// ── App wiring: exactly ONE close tracker, complete states.
const trackerCalls = app.match(/panelJustClosed\(|resolveReturnWithCancelMarker\(/g) ?? [];
check('App has exactly one close-tracking call site',
  trackerCalls.length === 1, `found ${trackerCalls.length}`);
check('no stubbed-false partial state passed to the tracker',
  !app.includes('objectivesOpen: false, provincesOpen: false, openBuildCategory: null, ...'));
check('old split extra-panels ref gone', !app.includes('prevExtraPanelsRef'));
const suppressChecks =
  app.match(/escapePanelCloseRef\.current/g) ?? [];
check('escape marker consumed in exactly one tracker',
  suppressChecks.length <= 3, `found ${suppressChecks.length}`);
// The unified snapshot carries every PanelOpenState field.
for (const field of [
  'objectivesOpen', 'provincesOpen', 'openBuildCategory',
  'advisorOpen: advisorOverlayOpen', 'bankOpen: bankOverlayOpen',
  'bourseOpen: bourseModalOpen', 'settingsOpen: settingsModalOpen',
  'notificationsOpen', 'stockOpen', 'hudDetail',
  'marketOpen: marketOverlayOpen', 'embassyOpen: embassyOverlayOpen',
  'sharedOpen: sharedWorldOpen', 'worldMapOpen',
  'designsOpen: designsStoreOpen', 'searchOpen: searchPanelOpen',
  'searchQuery', 'officeTab: openOfficeTab', 'palaceOpen: palacePanelOpen',
]) {
  check(`unified snapshot includes ${field}`, app.includes(field));
}
// Return press still consumes and restores the search query.
check('return press consumes the destination',
  app.includes('const target = lastPanel;') &&
  app.includes('setLastPanel(null);'));
check('return to search restores query then opens',
  /else if \(target\.kind === 'search'\) \{\s*setSearchQuery\(target\.query\);\s*handleSetSearchOpen\(true\);/.test(app));
check('resolver documented in lastPanel', lastPanelSrc.includes('resolveReturnTarget'));

check('boot stamp V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
