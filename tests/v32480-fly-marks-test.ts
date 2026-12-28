// V3.2480 — Instinct live 14:13 on V3.2478:
// choosing the well card flew nowhere
// (best-shift 0,0), zero blue marks, zero
// glow. Team audit proved two stacked roots:
// (1) App calls worldRef.current
// .cameraTargetWorld()/focusOnWorldPoint()
// but WorldCanvasHandle never exposed them —
// TypeError on every card press since V3.2475,
// arming applied, fly died before computing
// the nearest mark. Text-includes guards
// passed over the live break for 3 versions.
// (2) A fresh kingdom has ZERO valid plots
// for every building: WIDE_BUILDING_SEAM 2.6
// exceeds the widest geometry between
// adjacent plots (seams measure 2.11-2.24),
// so building beside any building is
// impossible and the tutorial orders placing
// on a mark that cannot exist. Choice
// recorded: seam 2.1 — above the two-abreast
// corridor law 2.0, below the 2.11 geometry —
// widest spacing the plot grid can honour,
// restoring blue marks/fly/tutorial while
// citizens still pass two abreast. Plus
// validPlotsMesh frustumCulled=false (stale
// bounding sphere could cull later marks)
// and the highlight cache signature saved
// only after a successful compute.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { validPlacementPlots } from '../src/game/placementValidity';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2480', Number(GAME_VERSION.replace('V3.', '')) >= 2480, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32480-fly-marks-test.ts'));

// Every worldRef method App calls must exist on
// the handle interface AND the imperative handle.
const called = [...new Set(
  [...app.matchAll(/worldRef\.current\?\.\s*(\w+)\(/g)]
    .map((m) => m[1]))];
const iface = canvas.slice(canvas.indexOf('interface WorldCanvasHandle'),
  canvas.indexOf('\n}', canvas.indexOf('interface WorldCanvasHandle')));
const impl = canvas.slice(canvas.indexOf('useImperativeHandle'),
  canvas.indexOf('useEffect', canvas.indexOf('useImperativeHandle')));
ok('app calls world handle methods', called.length >= 6,
  called.join(','));
for (const m of called) {
  ok(`handle exposes ${m}`,
    iface.includes(`${m}:`) && impl.includes(`${m}:`));
}
ok('fly methods forwarded to engine',
  impl.includes('engineRef.current?.cameraTargetWorld()') &&
  impl.includes('engineRef.current?.focusOnWorldPoint(x, z)'));

// Genesis buildability: blue marks exist for
// the tutorial well and other first buildings,
// and every highlighted plot really builds.
const fresh: any = createFreshGameState(7);
const ctx: any = {
  cubes: fresh.cubes, level: fresh.level,
  embassyPlotCubeIds: fresh.embassyPlots.map((p: any) => p.cubeId),
  farmObjectiveDone: false, seaObjectiveDone: false,
};
// farm is full-footprint: the one empty genesis
// plot is sea-reserved (clearance), by design.
for (const t of ['well', 'house', 'bakery']) {
  const plots = validPlacementPlots(ctx, t as never);
  ok(`genesis blue marks for ${t}`, plots.length > 0,
    `count=${plots.length}`);
}
const wellPlots = validPlacementPlots(ctx, 'well' as never);
let built = 0;
for (const { cube } of wellPlots) {
  const after: any = gameReducer(fresh, {
    type: 'PLACE_THEME', cubeId: cube.id, themeId: 'well',
  } as never);
  const c = after.cubes[cube.id];
  if (c.themeId === 'well' || c.secondThemeId === 'well') built++;
}
ok('every highlighted well plot builds',
  wellPlots.length > 0 && built === wellPlots.length,
  `${built}/${wellPlots.length}`);

ok('marks mesh never frustum culled',
  engine.includes('this.validPlotsMesh.frustumCulled = false'));
const sigAt = engine.indexOf('if (signature === this.lastValidPlotsSignature) return;');
const saveAt = engine.indexOf('this.lastValidPlotsSignature = signature;', sigAt);
const computeAt = engine.indexOf('validPlacementPlots(ctx, themeId)', sigAt);
ok('cache signature saved after compute',
  sigAt > 0 && computeAt > sigAt && saveAt > computeAt);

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
