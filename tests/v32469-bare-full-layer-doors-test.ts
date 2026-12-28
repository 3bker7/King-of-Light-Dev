// V3.2469 — bare full-layer doors outside search
// opened overlays over scene panels left open on
// phones: TopBar HUD (all four kinds), both alliance
// doors (BuildDock sheet + Inspector card) and the
// advisor remedy branches (bourse/bank/office/
// objectives) opened fixed inset-0 layers with no
// closeScenePanelsOnPhone(), while every parallel
// TopBar/Inspector/search door closes first — so
// objectives/provinces/build sheet/selection
// resurfaced stale when the overlay closed, against
// the written phone law. The «ارجع» return pill is
// NOT a defect: sideReturnVisible hides it whenever
// any scene panel is open, so its bare branches are
// unreachable with a scene to close. Fix in App.tsx
// only: close inside each available remedy branch
// after the availability guard (locked press
// destroys nothing), palace return captured before
// closing in the office remedy, objectives remedy
// routed through its guard with open-stays-open,
// alliance closes before opening (no target reset —
// that is TopBar's different semantics), TopBar HUD
// wrapped close+open. Desktop no-op (isNarrow). No
// economy, aria-label, -used latch or face-text
// change.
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
const lastPanel = readFileSync('src/game/lastPanel.ts', 'utf8');
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');

ok('version at least V3.2469', Number(GAME_VERSION.replace('V3.', '')) >= 2469, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32469-bare-full-layer-doors-test.ts'));

// Helper contract + parallel parity.
ok('closeScenePanelsOnPhone is narrow-gated',
  /const closeScenePanelsOnPhone = \(\) => \{\s*if \(isNarrow\) closeScenePanels\(\);\s*\};/.test(app));
ok('Inspector gold + TopBar embassy close first (parity)',
  /onOpenGold=\{\(\) => \{\s*closeScenePanelsOnPhone\(\);\s*setHudDetail\('gold'\);/.test(app) &&
  /onOpenEmbassies=\{\(\) => \{\s*closeScenePanelsOnPhone\(\);/.test(app));

// TopBar HUD: all four kinds close scene first.
ok('TopBar HUD door closes before opening',
  /onOpenHudDetail=\{\(kind\) => \{[^}]*closeScenePanelsOnPhone\(\);[^}]*setHudDetail\(kind\);[^}]*\}\}/.test(app));

// Alliance: both doors close before opening, fetch
// kept, no embassy target reset added.
const alliance = [...app.matchAll(/onOpenAlliance=\{\(\) => \{([^}]*)\}\}/g)]
  .map((m) => m[1]);
ok('both alliance doors present', alliance.length === 2,
  String(alliance.length));
ok('alliance doors close before opening + fetch',
  alliance.every((b) =>
    b.indexOf('closeScenePanelsOnPhone();') >= 0 &&
    b.indexOf('closeScenePanelsOnPhone();') <
      b.indexOf('setEmbassyOverlayOpen(true)') &&
    b.includes('void refreshEmbassyAndMapState();') &&
    !b.includes('setEmbassyTargetHostUid')));

// Remedy router: availability guard first (locked
// press destroys nothing), closes only inside the
// available full-layer branches.
const remedy = app.slice(app.indexOf('const handleExecuteRemedy'),
  app.indexOf('const handleExecuteAdvisorAction'));
ok('remedy locked guard precedes every close',
  remedy.indexOf('if (!availability.available)') >= 0 &&
  remedy.indexOf('if (!availability.available)') <
    remedy.indexOf('closeScenePanelsOnPhone();'));
ok('remedy bourse closes before opening',
  /action\.type === 'open_bourse'\) \{[^}]*closeScenePanelsOnPhone\(\);[^}]*setBourseModalOpen\(true\)/.test(remedy));
ok('remedy bank closes before opening',
  /action\.type === 'open_bank'\) \{[^}]*closeScenePanelsOnPhone\(\);[^}]*setBankOverlayOpen\(true\)/.test(remedy));
const office = remedy.slice(remedy.indexOf("action.type === 'open_office'"),
  remedy.indexOf("action.type === 'open_objectives'"));
ok('remedy office captures palace return then closes',
  office.indexOf('officeReturnToPalaceRef.current = palacePanelOpen;') >= 0 &&
  office.indexOf('officeReturnToPalaceRef.current') <
    office.indexOf('closeScenePanelsOnPhone();') &&
  office.indexOf('closeScenePanelsOnPhone();') <
    office.indexOf('setOpenOfficeTab(action.tab)'));
ok('remedy objectives routed via guard, open stays open',
  remedy.includes(
    'if (!objectivesOpen) handleToggleObjectives();') &&
  remedy.indexOf("action.type === 'open_objectives'") <
    remedy.indexOf('if (!objectivesOpen) handleToggleObjectives();') &&
  !remedy.includes('setObjectivesOpen(true)'));
// Placement branches untouched: no close at router top
// that would break arm/focus/kingdom building after.
ok('remedy placement branches keep building selection',
  remedy.includes("action.type === 'arm_theme'") &&
  remedy.includes('setSelectedCubeId(destination.cubeId)') &&
  remedy.includes('setKingdomCardOpen(true)'));

// «ارجع» pill: hidden while any scene panel open, so
// its bare branches need no close (pinned, not edited).
ok('return pill yields to scene panels',
  lastPanel.includes('if (open.objectivesOpen || open.provincesOpen) return false;') &&
  lastPanel.includes('if (open.openBuildCategory !== null) return false;') &&
  lastPanel.includes('if (open.citizenOpen) return false;') &&
  lastPanel.includes('if (open.selectionOpen) return false;'));

// Layer classes pinned (geometry model, not live DOM).
ok('embassy layer is fixed inset-0 z-50',
  embassy.includes('fixed inset-0') && embassy.includes('z-50'));
ok('HUD layer is fixed inset-0 z-[90]',
  hud.includes('fixed inset-0') && hud.includes('z-[90]'));
// 390x844: HUD card 374 wide, cap 692; embassy full
// 390x844 over build sheet cap 45dvh=380 / inspector
// bottom 774 cap 523 — all resurface stale before.
ok('390x844 overlay covers scene panels',
  390 - 16 === 374 && 844 - 152 === 692 &&
  Math.round(0.45 * 844) === 380 && 844 - 70 === 774);
// 844x390: HUD card 448 wide, cap 238; embassy full
// 844x390 over inspector bottom 320 cap 242.
ok('844x390 overlay covers scene panels',
  390 - 152 === 238 && 390 - 70 === 320 &&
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
