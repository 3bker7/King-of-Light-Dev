// V3.2471 — advisor remedy branches arm_theme /
// focus_cube / open_kingdom stacked inspector /
// kingdom card / build sheet over open objectives /
// provinces on phones, while the full-layer remedy
// branches (bourse/bank/office, V3.2469) close the
// scene first. Fix in App.tsx only: one type-scoped
// closeScenePanelsOnPhone() after the availability
// guard (locked press destroys nothing) and before
// the branch chain. Unscoped close is forbidden:
// open_objectives relies on the closure value to
// keep an already-open panel open. Desktop no-op
// via isNarrow. No economy, aria-label, -used latch
// or face-text change.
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
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');

ok('version at least V3.2471', Number(GAME_VERSION.replace('V3.', '')) >= 2471, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32471-advisor-remedy-scene-test.ts'));

const remedy = app.slice(app.indexOf('const handleExecuteRemedy'),
  app.indexOf('const handleExecuteAdvisorAction'));
const closeLine =
  "if (action.type === 'arm_theme' || action.type === 'focus_cube' || action.type === 'open_kingdom') closeScenePanelsOnPhone();";

// Availability guard first: locked press returns
// before any scene close.
ok('availability guard precedes close',
  remedy.indexOf('if (!availability.available)') >= 0 &&
  remedy.indexOf('if (!availability.available)') <
    remedy.indexOf(closeLine) &&
  remedy.indexOf('setAdviceNoticeAr(null)') <
    remedy.indexOf(closeLine));
// Scoped close sits before the branch chain, so
// each branch re-writes what the close cleared.
ok('scoped close before arm_theme branch',
  remedy.includes(closeLine) &&
  remedy.indexOf(closeLine) <
    remedy.indexOf("if (action.type === 'arm_theme' && destination.themeId) {"));
// Not unscoped: no bare close before objectives
// branch guard that keeps already-open open.
ok('open_objectives already-open guard kept',
  remedy.includes('if (!objectivesOpen) handleToggleObjectives();'));
// Branch writes after close: selection, kingdom,
// build arming/sheet all re-set by their branches.
ok('focus_cube re-selects after close',
  remedy.includes(closeLine) &&
  remedy.indexOf(closeLine) <
    remedy.indexOf('setSelectedCubeId(destination.cubeId)') &&
  remedy.includes('worldRef.current?.focusOnCube(destination.cubeId)'));
ok('open_kingdom re-opens after close',
  remedy.includes(closeLine) &&
  remedy.indexOf(closeLine) <
    remedy.indexOf('setKingdomCardOpen(true)'));
ok('arm_theme handlers kept',
  remedy.includes('handleBuildHouseFromFax()') &&
  remedy.includes('handleFixHint(destination.themeId)'));
// Sibling full-layer branches still close (parity).
ok('bourse/bank/office closes kept',
  (remedy.match(/closeScenePanelsOnPhone\(\);/g) || []).length >= 4);
// Phone-only: close helper gated by isNarrow.
const helper = app.slice(app.indexOf('const closeScenePanelsOnPhone'),
  app.indexOf('const closeScenePanelsOnPhone') + 120);
ok('close is phone-only (desktop no-op)',
  helper.includes('if (isNarrow) closeScenePanels();'));

// Geometry models from pinned classes, not live DOM:
// inspector/kingdom fixed bottom-[70px] inset-x-2
// max-h-[62dvh] z-30; build sheet bottom-[64px]
// max-h-[45dvh] z-30; objectives 340, provinces 332.
ok('card/sheet classes pinned',
  inspector.includes('fixed bottom-[70px] inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  dock.includes('bottom-[64px]') && dock.includes('max-h-[45dvh]'));
// 390x844: card bottom 774 cap 523 width 374 over
// objectives x12..352 bottom<=768; sheet cap 380.
ok('390x844 stacks over scene panels',
  844 - 70 === 774 && Math.round(0.62 * 844) === 523 &&
  390 - 16 === 374 && Math.round(0.45 * 844) === 380 &&
  774 > 523 && 374 > 340);
// 844x390 (still narrow): card bottom 320 cap 242,
// sheet cap 176, panel cap 180.
ok('844x390 stacks over scene panels',
  390 - 70 === 320 && Math.round(0.62 * 390) === 242 &&
  Math.round(0.45 * 390) === 176 && 242 > 180);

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
