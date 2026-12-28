// V3.2470 — two selection doors stacked the
// inspector card over scene panels on phones:
// handleAlertBadgeClick (world «!» badge) never
// closed objectives/provinces, while tapping the
// world/citizen closes both narrow-only; and
// handleFocusToast closed objectives/build/citizen/
// kingdom but omitted provinces from its own close
// list. Closing the card returned the panel
// unchanged, against the one-big-panel phone law.
// Fix in App.tsx only, two lines: narrow-only
// objectives+provinces close before selection in
// the badge handler (desktop multi-panel law kept,
// mirroring handleCubeClick), and
// setProvincesOpen(false) beside the objectives
// close in the toast handler (its other closes are
// already ungated). No economy, aria-label, -used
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
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');

ok('version at least V3.2470', Number(GAME_VERSION.replace('V3.', '')) >= 2470, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32470-alert-toast-scene-test.ts'));

const badge = app.slice(app.indexOf('const handleAlertBadgeClick'),
  app.indexOf('const handleCubeClick'));
const toast = app.slice(app.indexOf('const handleFocusToast'),
  app.indexOf('const handleFixHint'));
const cube = app.slice(app.indexOf('const handleCubeClick'),
  app.indexOf('const handleCubeClick') + 1200);

// Parity anchor: world tap closes both narrow-only.
ok('world tap closes objectives+provinces narrow-only (parity)',
  /if \(isNarrow\) \{\s*setObjectivesOpen\(false\);\s*setProvincesOpen\(false\);\s*\}/.test(cube));

// Badge: same narrow-only close, before selection
// (selection setter last), existing disarm kept.
ok('badge closes objectives+provinces narrow-only',
  /if \(isNarrow\) \{\s*setObjectivesOpen\(false\);\s*setProvincesOpen\(false\);\s*\}/.test(badge));
ok('badge close precedes selection, disarm kept',
  badge.indexOf('setProvincesOpen(false)') >= 0 &&
  badge.indexOf('setProvincesOpen(false)') <
    badge.indexOf('setSelectedCubeId(cubeId)') &&
  badge.includes('setActiveBuildTheme(null)') &&
  badge.includes('setPendingLandBuild(null)') &&
  badge.includes('setOpenBuildCategory(null)') &&
  badge.includes('clearCitizenSelection()') &&
  badge.includes('setKingdomCardOpen(false)'));

// Toast: provinces joins its own close list, before
// selection; focus + dismiss kept.
ok('toast closes provinces beside objectives',
  /setObjectivesOpen\(false\);\s*setProvincesOpen\(false\);/.test(toast));
ok('toast close precedes selection, focus/dismiss kept',
  toast.indexOf('setProvincesOpen(false)') >= 0 &&
  toast.indexOf('setProvincesOpen(false)') <
    toast.indexOf('setSelectedCubeId(toast.focusCubeId)') &&
  toast.includes('worldRef.current?.focusOnCube(toast.focusCubeId)') &&
  toast.includes("dispatch({ type: 'DISMISS_TOAST', id: toast.id })"));

// Inspector card classes pinned (geometry model,
// not live DOM): fixed bottom-[70px] inset-x-2
// max-h-[62dvh] z-30.
ok('inspector card classes pinned',
  inspector.includes('fixed bottom-[70px] inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  inspector.includes('z-30'));
// 390x844: card bottom 774, cap 523, width 374,
// over objectives 340 / provinces 332 panels.
ok('390x844 card stacks over scene panels',
  844 - 70 === 774 && Math.round(0.62 * 844) === 523 &&
  390 - 16 === 374 && 374 > 340 && 774 > 523);
// 844x390: card bottom 320, cap 242, over panel
// cap 180.
ok('844x390 card stacks over scene panels',
  390 - 70 === 320 && Math.round(0.62 * 390) === 242 &&
  320 > 180 && 242 > 180);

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
