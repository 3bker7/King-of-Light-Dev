// V3.449 — Instinct V3.446/V3.447: crown fixed, but return-to-
// search still broken (result arms tool, return opens empty/zero,
// button remains, tool stays armed) and palace-panel Escape did
// not close. Root causes in code:
// 1. Search query lived only inside BuildDock while App owned
//    search-open — two owners again; a dock remount/variant swap
//    emptied the query return was meant to restore.
// 2. Opening search (return or toggle) never disarmed the build/
//    bridge tool, so Escape ate the tool layer and the search
//    panel sat over an armed placement.
// 3. Crown opened the palace without closing search or disarming
//    the bridge tool, so Escape closed those layers first and
//    the palace panel stayed.
// 4. Search input shared the toggle button's aria-label, so a
//    name-targeted press could land on the field, not the button.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { searchEverything } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');

// 1. App owns query + open together; return restores both.
check('App owns search query state',
  app.includes('const [searchQuery, setSearchQuery] = useState'));
check('App passes query to BuildDock',
  app.includes('searchQuery={searchQuery}') &&
  app.includes('onSearchQueryChange={setSearchQuery}'));
check('BuildDock query controlled by App',
  dock.includes("const searchQuery = searchQueryProp ?? '';"));
check('only X clears query',
  dock.includes("aria-label=\"إغلاق البحث\" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}"));

// 2. Opening search disarms tools (one handler for toggle+return).
check('single search-open handler disarms tools',
  app.includes('const handleSetSearchOpen = (open: boolean) => {') &&
  app.includes('onSearchOpenChange={handleSetSearchOpen}'));
const handler = app.slice(app.indexOf('const handleSetSearchOpen'));
check('handler clears theme+bridge+category on open',
  handler.indexOf('setActiveBuildTheme(null)') >= 0 &&
  handler.indexOf('setActiveBuildTheme(null)') < handler.indexOf('setSearchPanelOpen(open)') &&
  handler.includes('setActiveBridgeKind(null)') &&
  handler.includes('setOpenBuildCategory(null)'));
check('return-to-search uses the disarming handler',
  app.includes('setSearchQuery(target.query);'));

// V3.453: return press activates on click only — pointer-down
// unmounted the button mid-press and the trailing click landed
// beneath it (Instinct V3.450/V3.451 dead return).
check('return button click activation',
  app.includes('onClick={handleSideReturn}') &&
  app.includes('data-return-button="true"'));

// 3. Crown closes search + disarms bridge before opening palace.
const crown = app.slice(app.indexOf('const handleToggleKingdom'));
check('crown closes search and disarms bridge',
  crown.indexOf('setSearchPanelOpen(false)') >= 0 &&
  crown.indexOf('setSearchPanelOpen(false)') < crown.indexOf('setSelectedCubeId(palace') &&
  crown.includes('setActiveBridgeKind(null)'));

// Escape reaches palace branch: armed tool, then the visible
// full panel (search included, V3.1062 one branch), then palace
// selection — with crown clearing the first two, one Escape
// after crown closes the palace panel.
// V3.1065 one visible-layer order: armed tool z-80 above
// z-50 panels, palace scene card above selection z-30 — with
// crown clearing tool/search, one Escape closes the palace.
const escOrder = readFileSync('src/game/lastPanel.ts', 'utf8');
const orderAt = (k: string) => escOrder.indexOf(`'${k}'`,
  escOrder.indexOf('ESCAPE_LAYER_ORDER'));
check('Escape order tool -> visible full panel -> palace selection',
  orderAt('armed-tool') > orderAt('full-panel:bank') &&
  orderAt('full-panel:palace') > orderAt('selection'));

// 4. Input name distinct from toggle button name.
check('search input has its own aria-label',
  dock.includes('aria-label="حقل البحث"') &&
  (dock.match(/aria-label="بحث في كل شيء"/g) ?? []).length === 2);

// Execution: query قمح really yields results to restore.
const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
const results = searchEverything('قمح', 12, {
  citizens: sim.citizens, cubes: sim.cubes, bridges: sim.bridges ?? [],
});
check('search قمح yields restorable results', results.length > 0,
  String(results.length));

// One-minute simulation clean.
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
