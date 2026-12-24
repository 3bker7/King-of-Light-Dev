// V3.2697 — entry/smoothness only: a ResizeObserver
// first callback and the first same-tier
// applyQualityTier must not clear the drawing buffer
// and synchronously redraw the whole scene when the
// viewport, scaled buffer and pixel ratio are all
// already applied. Three.js setSize/setPixelRatio
// resize (and clear) the buffer even for identical
// values, and updateSize then repainted 490-904 draw
// calls on the entry path. A real size/DPR change,
// first sizing and context restore still repaint.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2697', num(GAME_VERSION) >= 2697,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32697-unchanged-size-no-redraw-test.ts'"));

const q: any = await import('../src/game/qualityGovernor');
const needed = q.rendererSizeApplicationNeeded;
ok('size-application helper exported',
  typeof needed === 'function');

const applied = {
  viewportWidth: 390, viewportHeight: 844,
  bufferWidth: 390, bufferHeight: 844,
  pixelRatio: 1.35,
};
const same = { ...applied };
ok('first sizing always applies',
  typeof needed === 'function' && needed(null, same) === true);
ok('identical viewport/buffer/DPR is a no-op',
  typeof needed === 'function' && needed(applied, same) === false);
ok('viewport change applies',
  typeof needed === 'function' &&
  needed(applied, { ...same, viewportWidth: 844,
    viewportHeight: 390, bufferWidth: 844,
    bufferHeight: 390 }) === true);
ok('scaled buffer change applies',
  typeof needed === 'function' &&
  needed(applied, { ...same, bufferWidth: 293,
    bufferHeight: 633 }) === true);
ok('pixel-ratio change applies',
  typeof needed === 'function' &&
  needed(applied, { ...same, pixelRatio: 1.5 }) === true);
ok('invalid next size never claims no-op',
  typeof needed === 'function' &&
  needed(applied, { ...same, viewportWidth: NaN }) === true &&
  needed(applied, { ...same, pixelRatio: 0 }) === true);

// Entry sequence model: constructor sizing, first
// ResizeObserver callback, first same-tier apply.
// Only the constructor application may clear/redraw.
let applications = 0;
let last: any = null;
for (const next of [same, same, same]) {
  if (typeof needed === 'function' && needed(last, next)) {
    applications++;
    last = next;
  }
}
ok('entry same-size sequence applies once',
  applications === 1, `applications=${applications}`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const updateSize = engine.slice(
  engine.indexOf('private updateSize()'),
  engine.indexOf('private updateCameraProjection()'));
ok('updateSize consults applied-size guard',
  /rendererSizeApplicationNeeded\(\s*this\.lastAppliedRendererSize/.test(updateSize));
ok('unchanged size returns before setSize',
  updateSize.indexOf('rendererSizeApplicationNeeded') >= 0 &&
  updateSize.indexOf('return;') >= 0 &&
  updateSize.indexOf('return;') <
    updateSize.indexOf('this.renderer.setSize('));
ok('real resize still setSize + synchronous repaint',
  /this\.renderer\.setSize\(/.test(updateSize) &&
  /presentedFrames > 0/.test(updateSize) &&
  /this\.renderer\.render\(this\.scene, this\.camera\)/.test(updateSize));
ok('orientation framing retained on real resize',
  /wide !== this\.wideAspect/.test(updateSize) &&
  /updateCameraProjection\(\)/.test(updateSize));

const applyTier = engine.slice(
  engine.indexOf('public applyQualityTier'),
  engine.indexOf('private applyCitizenShadowTier'));
ok('same pixel ratio does not call setPixelRatio',
  /nextPixelRatio !== this\.renderer\.getPixelRatio\(\)/.test(applyTier) &&
  /this\.renderer\.setPixelRatio\(nextPixelRatio\)/.test(applyTier));
ok('first same-tier apply still applies tier flags',
  /qualityAppliedOnce = true/.test(applyTier) &&
  /applyCitizenShadowTier\(\)/.test(applyTier) &&
  /setWeatherEnabled\(s\.weather\)/.test(applyTier));
ok('context restore still repaints explicitly',
  /handleContextRestored[\s\S]*?this\.updateSize\(\);[\s\S]*?this\.renderer\.render\(this\.scene, this\.camera\)/
    .test(engine));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32697: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
