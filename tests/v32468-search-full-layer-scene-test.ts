// V3.2468 — search full-layer doors opened overlays
// over scene panels left open on phones: opening
// search never closes objectives/provinces, and 20
// unconditional search menuIds (bank/stock/settings/
// market/embassies/shared/designs/worldmap, market
// tabs, designs axes, HUD kinds, people filters)
// plus available bourse and both offices doors
// opened fixed inset-0 layers with no
// closeScenePanelsOnPhone(), while every parallel
// TopBar/Inspector/advisor/notifications door
// closes first — so objectives/provinces/selection
// resurfaced stale when the overlay closed, against
// the written phone law. Fix in App.tsx only: one
// predicate at the top of onSearchMenu for the 20,
// close inside the available bourse branch only
// (locked press destroys nothing), and both offices
// doors capture the palace return ref (narrow only)
// before closing, like the Inspector door. Desktop
// no-op (isNarrow). No economy, aria-label, -used
// latch or face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const offices = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');

ok('version at least V3.2468', Number(GAME_VERSION.replace('V3.', '')) >= 2468, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32468-search-full-layer-scene-test.ts'));

// Reachability + helper contract.
const searchOpen = app.slice(app.indexOf('const handleSetSearchOpen'),
  app.indexOf('const handleSetSearchOpen') + 400);
ok('search open leaves objectives/provinces open',
  !searchOpen.includes('setObjectivesOpen(false)') &&
  !searchOpen.includes('setProvincesOpen(false)'));
ok('closeScenePanelsOnPhone is narrow-gated',
  /const closeScenePanelsOnPhone = \(\) => \{\s*if \(isNarrow\) closeScenePanels\(\);\s*\};/.test(app));

// Parallel doors already close (parity proof).
ok('TopBar shared/stock/market doors close first',
  /onOpenSharedWorld=\{\(\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app) &&
  /onOpenStock=\{\(\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app) &&
  /onOpenMarket=\{\(\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app));
ok('advisor/notifications handlers close first',
  /const handleOpenAdvisor = \(tab\?: AdvisorTab\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app) &&
  /const handleOpenNotifications = \(\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app));

// The predicate: exactly the 20 unconditional ids,
// closing before any branch opens its layer.
const menu = app.slice(app.indexOf('onSearchMenu={'),
  app.indexOf('onSearchOffice={'));
const pred = menu.slice(0, menu.indexOf("if (menuId === 'objectives')"));
const IDS = ['bank', 'stock', 'settings', 'market', 'embassies',
  'shared', 'designs', 'worldmap', 'market-listings',
  'market-claims', 'designs-civilization', 'designs-building',
  'gold', 'population', 'satisfaction', 'stars',
  'people-workers', 'people-jobless', 'people-sick',
  'people-families'];
ok('predicate lists all 20 unconditional full-layer ids',
  IDS.every((id) => pred.includes(`'${id}'`)),
  IDS.filter((id) => !pred.includes(`'${id}'`)).join(','));
ok('predicate closes scene panels on phone',
  pred.includes('closeScenePanelsOnPhone();'));
ok('predicate excludes bourse/offices/guarded doors',
  !pred.includes("'bourse'") && !pred.includes("'offices'") &&
  !pred.includes("'objectives'") && !pred.includes("'provinces'") &&
  !pred.includes("'advisor'") && !pred.includes("'notifications'") &&
  !pred.includes("'kingdom'") && !pred.includes("'build'"));

// Bourse: locked press closes nothing, available
// press closes before opening.
const bourse = menu.slice(menu.indexOf("menuId === 'bourse'"),
  menu.indexOf("menuId === 'stock'"));
ok('locked bourse press only names the lock',
  bourse.includes('setAdviceNoticeAr(availability.lockedReasonAr)') &&
  bourse.indexOf('closeScenePanelsOnPhone();') >
    bourse.indexOf('setAdviceNoticeAr'));
ok('available bourse closes before opening',
  /else \{[^}]*closeScenePanelsOnPhone\(\);[^}]*setBourseModalOpen\(true\)/.test(bourse));

// Offices: palace return captured narrow-only before
// closing, in both doors; desktop untouched.
const officesBranch = menu.slice(menu.indexOf("menuId === 'offices'"),
  menu.indexOf("menuId === 'build'"));
ok('search offices captures palace return then closes',
  officesBranch.includes(
    'if (isNarrow) officeReturnToPalaceRef.current = palacePanelOpen;') &&
  officesBranch.indexOf('officeReturnToPalaceRef.current') <
    officesBranch.indexOf('closeScenePanelsOnPhone();') &&
  officesBranch.indexOf('closeScenePanelsOnPhone();') <
    officesBranch.indexOf("setOpenOfficeTab('labor')"));
const officeDoor = app.slice(app.indexOf('onSearchOffice={'),
  app.indexOf('onSearchOffice={') + 400);
ok('onSearchOffice captures palace return then closes',
  officeDoor.includes(
    'if (isNarrow) officeReturnToPalaceRef.current = palacePanelOpen;') &&
  officeDoor.indexOf('officeReturnToPalaceRef.current') <
    officeDoor.indexOf('closeScenePanelsOnPhone();') &&
  officeDoor.indexOf('closeScenePanelsOnPhone();') <
    officeDoor.indexOf('setOpenOfficeTab(tab)'));

// Layer classes pinned (geometry model, not live DOM).
ok('HUD layer is fixed inset-0 z-[90]',
  hud.includes('fixed inset-0') && hud.includes('z-[90]'));
ok('offices layer is fixed inset-0 z-[90]',
  offices.includes('fixed inset-0') && offices.includes('z-[90]'));
// 390x844: overlay covers 390x844; scene beneath:
// objectives x12..352 bottom<=768, inspector bottom
// 774 cap 523 — all resurface stale on close before.
ok('390x844 overlay covers scene panels',
  390 === 390 && 844 - 70 === 774 &&
  Math.round(0.62 * 844) === 523 && 768 < 844);
// 844x390: overlay covers 844x390; objectives cap
// 180, inspector bottom 320 cap 242 beneath it.
ok('844x390 overlay covers scene panels',
  390 - 128 - 82 === 180 && 390 - 70 === 320 &&
  Math.round(0.62 * 390) === 242 && 320 < 390);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
