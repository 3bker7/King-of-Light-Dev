// V3.450 — palace offices (دواوين المملكة) is a large panel, but
// it was never registered in last-panel return tracking: closing
// it (X, backdrop, or Escape) showed no «ارجع» button, unlike
// every other large panel tracked since V3.427/V3.435. The return
// must reopen the SAME office tab the player left, tab switches
// inside the overlay must not register a close, and the button
// must hide while any office tab is open again.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  lastPanelLabelAr,
  panelJustClosed,
  sideReturnVisible,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const base = {
  objectivesOpen: false,
  provincesOpen: false,
  openBuildCategory: null,
} as const;

// Closing the housing office registers a return to that tab.
const closed = panelJustClosed(
  { ...base, officeTab: 'housing' },
  { ...base, officeTab: null },
);
check('closing office registers return', closed?.kind === 'office',
  JSON.stringify(closed));
check('return remembers the exact tab',
  closed?.kind === 'office' && closed.tab === 'housing');
check('return label names the offices',
  closed !== null && lastPanelLabelAr(closed).includes('دواوين'),
  closed ? lastPanelLabelAr(closed) : 'null');

// Switching tabs inside the overlay is not a close.
check('tab switch is not a close',
  panelJustClosed(
    { ...base, officeTab: 'labor' },
    { ...base, officeTab: 'housing' },
  ) === null);
// Opening registers nothing.
check('opening office registers nothing',
  panelJustClosed(
    { ...base, officeTab: null },
    { ...base, officeTab: 'labor' },
  ) === null);

// Button visible only while no office tab is open.
check('return visible after office closed',
  closed !== null &&
  sideReturnVisible(closed, { ...base, officeTab: null }));
check('return hidden while office open again',
  closed !== null &&
  !sideReturnVisible(closed, { ...base, officeTab: 'labor' }));

// App wiring: tracking effect, visibility arg, return handler.
const app = readFileSync('src/App.tsx', 'utf8');
check('App tracks office tab in return effect',
  app.includes('officeTab: openOfficeTab') &&
  app.includes('openOfficeTab, palacePanelOpen]);'));
check('App passes office tab to return visibility',
  app.includes('officeTab: openOfficeTab,'));
check('return handler reopens the same office tab',
  // V3.454: same tab reopened; marker cleared so closing these
  // offices does not resurrect the palace behind the return.
  app.includes("else if (target.kind === 'office') {") &&
  app.includes('setOpenOfficeTab(target.tab);'));

// Instinct V3.448/V3.449: return-to-search still opened empty
// with the tool armed, first Escape did not cancel the tool, and
// locked PRO 5x read as disabled with no subscription message.
const searchClosed = panelJustClosed(
  { ...base, searchOpen: true, searchQuery: 'قمح' },
  { ...base, searchOpen: false, searchQuery: 'قمح' },
);
check('search return carries query snapshot',
  searchClosed?.kind === 'search' && searchClosed.query === 'قمح',
  JSON.stringify(searchClosed));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
check('BuildDock has no internal search owner',
  !dock.includes('searchOpenInternal') &&
  !dock.includes('searchQueryInternal'));
check('return restores snapshot query before opening',
  app.includes('setSearchQuery(target.query);'));
check('return button above search panel layer',
  app.includes('z-[130] min-h-11 rounded-full border border-[#C9962E]'));
check('Escape handler stops propagation in capture phase',
  app.includes('e.preventDefault();') &&
  app.includes('e.stopPropagation();'));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
check('locked PRO rung is not declared disabled',
  !top.includes('aria-disabled={locked}'));
check('locked PRO rung names subscription in label',
  top.includes('مقفلة باشتراك PRO'));
check('locked PRO rung activates on pointer-down',
  top.includes('onPointerDown={() => handleProRungPress(speed, locked)}'));
check('PRO panel gives explicit subscription message',
  top.includes('من مزايا اشتراك PRO'));

// One-minute simulation clean.
const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
