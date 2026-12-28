// V3.2475 — owner defect 2026-12-23: «المفروض
// يضغط على الحاجة توديه ليها… العلامة الزرقاء
// بتروح منطقة تانية». Choosing a building card
// armed placement but never moved the camera, so
// blue marks appeared wherever the camera sat (or
// off-frame); hover decal stuck to the finger
// during pan and stayed stale after touch lift.
// Fix: arming flies once to nearest valid blue
// plot (same validPlacementPlots verdict the
// marks use), else nearest valid yellow, else no
// fake fly; hover cleared on touch up and hidden
// while drag-panning.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2475', Number(GAME_VERSION.replace('V3.', '')) >= 2475, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32475-fly-to-blue-mark-test.ts'));

const select = app.slice(app.indexOf('const handleSelectBuildTheme'),
  app.indexOf('const handleToggleCategory'));
// V3.2477: fly target is the mark's slot position
// (focusOnWorldPoint), nearest measured from camera.
ok('arming flies to a plot',
  select.includes('V3.2475') &&
  select.includes('validPlacementPlots') &&
  select.includes('focusOnWorldPoint'));
ok('blue before yellow',
  select.indexOf('validPlacementPlots') >= 0 &&
  select.indexOf('validPlacementPlots') <
    select.indexOf('assumeOwned'));
ok('no fake fly when none valid',
  select.includes('if (target)'));
ok('validPlacementPlots imported',
  app.includes('validPlacementPlots,') ||
  app.includes('validPlacementPlots\n') ||
  /import \{[^}]*validPlacementPlots/.test(app));

const up = engine.slice(engine.indexOf('private handlePointerUp'),
  engine.indexOf('private handlePointerLeave'));
ok('touch up clears hover',
  up.includes('V3.2475') &&
  up.includes('this.hoveredCubeId = null'));
const move = engine.slice(engine.indexOf('private handlePointerMove'),
  engine.indexOf('private handlePointerUp'));
ok('drag pan hides hover decal',
  move.includes('hoverDecalMesh.visible = false'));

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
