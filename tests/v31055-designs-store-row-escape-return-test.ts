// V3.1055 — two confirmed defects (ChatGPT on V3.1053, Instinct
// live on V3.1052): (1) no «متجر الماس» row in the TopBar menu on
// phone or desktop — the store had no menu entry at all; (2) the
// side «ارجع» pill survived Escape: Escape-closing a panel
// registered that same panel as the return target, so the pill
// reopened what Escape just closed (or an older stale panel).
// Fix: TopBar row + one App handler (close menu/phone panels,
// open once); Escape panel-closes explicitly cancel the return
// destination and are not registered by the tracking effect,
// while ordinary closes still register. No economy numbers.
import { readFileSync } from 'node:fs';
import {
  panelJustClosed, sideReturnVisible, lastPanelLabelAr,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

// ── 1) «متجر الماس» row exists in the TopBar cluster (the same
// cluster is the desktop header row and the phone side menu, so
// one row serves both — it must not be hidden at either band).
check('TopBar prop onOpenDesignsStore declared',
  /onOpenDesignsStore\?: \(\) => void;/.test(topBar));
const rowMatch = topBar.match(
  /\{onOpenDesignsStore && \([\s\S]{0,900}?متجر الماس[\s\S]{0,200}?\)\}/);
check('متجر الماس row rendered when handler present', !!rowMatch);
check('row not hidden on desktop (no 2xl:hidden)',
  !!rowMatch && !rowMatch[0].includes('2xl:hidden'));
check('row not hidden on phone (no max-2xl:hidden)',
  !!rowMatch && !rowMatch[0].includes('max-2xl:hidden'));
check('row press closes the menu then opens via handler once',
  !!rowMatch &&
  /setSideMenuOpen\(false\);\s*onOpenDesignsStore\(\);/.test(rowMatch[0]) &&
  (rowMatch[0].match(/onOpenDesignsStore\(\)/g) ?? []).length === 1);

// App: one handler closes phone scene panels, opens exactly once.
const handlerMatch = app.match(
  /onOpenDesignsStore=\{\(\) => \{([\s\S]{0,300}?)\}\}/);
check('App passes onOpenDesignsStore to TopBar', !!handlerMatch);
check('App handler closes phone panels then opens store once',
  !!handlerMatch &&
  handlerMatch[1].includes('closeScenePanelsOnPhone();') &&
  (handlerMatch[1].match(/setDesignsStoreOpen\(true\)/g) ?? []).length === 1 &&
  handlerMatch[1].indexOf('closeScenePanelsOnPhone();') <
    handlerMatch[1].indexOf('setDesignsStoreOpen(true)'));

// ── 2) Escape panel-close cancels the return destination and is
// not registered by the tracking effect (V3.1061: the split pair
// of trackers became one unified tracker consuming the marker).
check('escape-close marker defined (suppress + clear destination)',
  /const markEscapePanelClose = \(\) => \{\s*escapePanelCloseRef\.current = true;\s*setLastPanel\(null\);\s*\};/.test(app));
const suppressChecks =
  app.match(/const escapeClose = escapePanelCloseRef\.current;\s*escapePanelCloseRef\.current = false;/g) ?? [];
check('the one unified tracker honours the escape marker',
  suppressChecks.length === 1, `found ${suppressChecks.length}`);

// Every tracked panel Escape branch marks the close explicitly:
// designs, market, bank, settings, embassy (acceptance set) plus
// the rest of the tracked stack.
for (const [name, branch] of [
  ['designs store', /else if \(designsStoreOpen\) \{\s*markEscapePanelClose\(\);/],
  ['market', /else if \(marketOverlayOpen\) \{\s*markEscapePanelClose\(\);/],
  ['bank', /else if \(bankOverlayOpen\) \{\s*markEscapePanelClose\(\);/],
  ['settings', /else if \(settingsModalOpen\) \{\s*markEscapePanelClose\(\);/],
  ['embassy', /else if \(embassyOverlayOpen\) \{\s*markEscapePanelClose\(\);/],
  ['search', /else if \(searchPanelOpen\) \{\s*markEscapePanelClose\(\);/],
  ['hud detail', /else if \(hudDetail\) \{\s*markEscapePanelClose\(\);/],
  ['stock', /else if \(stockOpen\) \{\s*markEscapePanelClose\(\);/],
  ['world map', /else if \(worldMapOpen\) \{\s*markEscapePanelClose\(\);/],
  ['shared world', /else if \(sharedWorldOpen\) \{\s*markEscapePanelClose\(\);/],
  ['advisor', /else if \(advisorOverlayOpen\) \{\s*markEscapePanelClose\(\);/],
  ['offices', /else if \(openOfficeTab !== null\) \{\s*markEscapePanelClose\(\);/],
  ['provinces', /else if \(provincesOpen\) \{\s*markEscapePanelClose\(\);/],
  ['objectives', /else if \(objectivesOpen\) \{\s*markEscapePanelClose\(\);/],
  ['bourse', /else if \(bourseModalOpen\) \{\s*markEscapePanelClose\(\);/],
  ['notifications', /else if \(notificationsOpen\) \{\s*markEscapePanelClose\(\);/],
] as const) {
  check(`Escape closing ${name} marks escape-close`, branch.test(app));
}
// Build-category and palace branches only mark when the tracked
// state itself is actually closing (no lingering suppression).
check('Escape build layer marks only when a category closes',
  app.includes('if (openBuildCategory !== null) markEscapePanelClose();'));
check('Escape palace layer marks only when palace panel closes',
  app.includes('if (palacePanelOpen) markEscapePanelClose();'));

// ── 3) Ordinary close still registers the return target, named
// by the literal panel title, consumed on press.
const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
};
for (const [key, kind] of [
  ['designsOpen', 'designs'], ['marketOpen', 'market'],
  ['bankOpen', 'bank'], ['settingsOpen', 'settings'],
  ['embassyOpen', 'embassy'],
] as const) {
  const target = panelJustClosed(
    { ...closed, [key]: true }, { ...closed, [key]: false });
  check(`ordinary close of ${kind} registers return target`,
    target?.kind === kind);
}
const designs = panelJustClosed(
  { ...closed, designsOpen: true }, { ...closed, designsOpen: false });
check('return pill names it متجر الماس',
  designs !== null && lastPanelLabelAr(designs) === 'متجر الماس');
check('pill visible after ordinary store close',
  sideReturnVisible(designs, { ...closed, designsOpen: false }));
check('pill hidden while store open',
  !sideReturnVisible(designs, { ...closed, designsOpen: true }));
check('return press consumes the target',
  app.includes('const target = lastPanel;') &&
  app.includes('setLastPanel(null);') &&
  app.includes("else if (target.kind === 'designs') setDesignsStoreOpen(true);"));

check('boot stamp V3.1055', GAME_VERSION === 'V3.1055', GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
