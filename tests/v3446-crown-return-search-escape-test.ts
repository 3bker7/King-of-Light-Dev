// V3.446 — Instinct V3.444/V3.445: crown dead, aria-pressed stuck
// false; «ارجع: البحث» did not open/restore and instead armed a
// wheat farm; Escape did not cancel the tool.
// Root causes fixed:
// 1. Return button z-40 sat UNDER the BuildDock stacking context
//    (wrapper z-[60]); the build sheet inside it intercepted the
//    press and armed the wheat-farm card beneath. Return is now
//    z-[65], above the dock, below search/modals.
// 2. Search-open lived in BuildDock while App acted on signal
//    counters — two sources that could desync (return/Escape acted
//    on a state the panel did not show). App now owns search-open;
//    BuildDock is controlled; query still survives close for return.
// 3. Escape never cancelled an armed bridge tool (branch listed
//    only theme/category/inspected). Bridge included now.
// 4. Crown activates on pointer-down (click can be swallowed by a
//    layout shift between down/up), dedupes the click, keeps
//    keyboard click, exposes aria-expanded/controls; and never
//    selects the genesis fallback cube when it is not a palace.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { palaceCubeForCrown } from '../src/game/production';
import { panelJustClosed, sideReturnVisible } from '../src/game/lastPanel';
import { openGoalRewardCostSilver, openGoalRewardGrantSilver } from '../src/game/openGoals';
import { kingsCoinFundingView } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');

// 1. Return above dock stacking context.
ok(app.includes('data-return-button="true"') && app.includes('z-[95]'),
  'return button above BuildDock z-[60] stacking context');
ok(!app.includes('bottom-[calc(150px+env(safe-area-inset-bottom))] z-40'),
  'return button no longer z-40 under build sheet');

// 2. Single search-open source.
ok(app.includes('searchOpen={searchPanelOpen}') &&
   app.includes('setSearchQuery(target.query);') &&
   app.includes('setSearchPanelOpen(false);'),
  'App owns search-open; return/Escape act on it directly');
ok(!app.includes('searchOpenSignal') && !app.includes('searchCloseSignal') &&
   !dock.includes('searchOpenSignal') && !dock.includes('searchCloseSignal'),
  'no signal counters left to desync');
ok(dock.includes('const searchOpen = searchOpenProp ?? false;'),
  'BuildDock search is controlled by App');
ok(dock.includes('keep the query — «ارجع: البحث»') &&
   dock.includes("aria-label=\"إغلاق البحث\" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}"),
  'query survives close for return; only X clears');

// Return tracking execution: search close registers, visible while closed.
const closed = panelJustClosed(
  { objectivesOpen: false, provincesOpen: false, openBuildCategory: null, searchOpen: true },
  { objectivesOpen: false, provincesOpen: false, openBuildCategory: null, searchOpen: false },
);
ok(closed?.kind === 'search', 'search close registers return target');
ok(!!closed && sideReturnVisible(closed,
  { objectivesOpen: false, provincesOpen: false, openBuildCategory: null, searchOpen: false }),
  'return visible while search closed');
ok(!!closed && !sideReturnVisible(closed,
  { objectivesOpen: false, provincesOpen: false, openBuildCategory: null, searchOpen: true }),
  'return hidden while search open');

// 3. Escape cancels every armed tool, bridge included.
ok(app.includes('activeBridgeKind !== null') &&
   app.includes('setActiveBridgeKind(null);'),
  'Escape branch includes and clears bridge tool');

const sim0: GameState = createFreshGameState(1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
// Escape order (V3.1065 one visible-layer order): armed-tool
// banner z-80 sits above search z-70 and TopBar menus z-40.
const escOrder = readFileSync('src/game/lastPanel.ts', 'utf8');
const orderAt = (k: string) => escOrder.indexOf(`'${k}'`,
  escOrder.indexOf('ESCAPE_LAYER_ORDER'));
ok(orderAt('armed-tool') > orderAt('full-panel:search') &&
   orderAt('armed-tool') > orderAt('topbar-menu'),
  'Escape cancels armed tool before search/TopBar layers');
ok(app.includes("window.addEventListener('keydown', onKeyDown, true)"),
  'Escape listener capture phase, cannot be swallowed');

// King's Coin grant law (ChatGPT V3.445): no treasury funding text.
const chains = readFileSync('src/game/chains.ts', 'utf8');
ok(chains.includes('الجوائز منحة') &&
   !chains.includes('بتموّلها الخزينة'),
  'advisor card: goal coins are a grant, not treasury-funded');
ok(openGoalRewardCostSilver(
  { coins: 5, goldPerCitizen: 45, silverPerCitizen: 0, goldFlat: 0 }, 29, 1000) === 0,
  'monthly coin reward treasury cost zero');
ok(openGoalRewardGrantSilver(
  { coins: 5, goldPerCitizen: 45, silverPerCitizen: 0, goldFlat: 0 }, 29, 1000)
  === 45 * 100 * 29 + 5000,
  'grant value still exact: citizens + coin reserve');
ok(kingsCoinFundingView(sim0.kingsCoin).linesAr.join(' ')
  .includes('من غير خصم من الخزينة'),
  'funding view declares grant, no deduction');

// 4. Crown press path.
ok((dock.match(/onPointerDown=\{handleCrownPointerDown\}/g) ?? []).length === 2 &&
   (dock.match(/aria-expanded=\{kingdomOpen\}/g) ?? []).length === 2 &&
   (dock.match(/data-crown-button="true"/g) ?? []).length === 2,
  'both crown variants: pointer-down activation + aria-expanded');
ok(dock.includes('Date.now() - crownPointerAtRef.current < 700'),
  'click after pointer-down deduped; keyboard click still works');
ok(inspector.includes('id="palace-panel"') && dock.includes('aria-controls="palace-panel"'),
  'crown controls the palace panel by id');
ok(app.includes('const palace = palaceCubeForCrown(state.cubes);'),
  'crown handler uses palace-only lookup');

// Execution: palace lookup never returns a non-palace fallback.
const T0 = 1_700_000_000_000;
let sim: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
const palace = palaceCubeForCrown(sim.cubes);
ok(!!palace && palace.themeId === 'palace', 'fresh kingdom crown finds palace');
const noPalace = sim.cubes.map((c) =>
  c.themeId === 'palace' ? { ...c, themeId: null } : c);
ok(palaceCubeForCrown(noPalace as never) === null,
  'no palace -> summary fallback, never a land card');

// One-minute simulation healthy.
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', nowMs: T0 + (i + 1) * 1000 } as never);
}
ok(sim.citizens.length > 0 && Number.isFinite(sim.gold),
  'one-minute simulation healthy', { pop: sim.citizens.length, gold: sim.gold });

if (failures > 0) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3446 crown + return-search + escape: all ok');
