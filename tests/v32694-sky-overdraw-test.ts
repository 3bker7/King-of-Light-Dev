// V3.2694 — smoothness: hide the sky dome when
// the detailed terrain already covers the whole
// viewport. Instinct live: bottleneck=gpu
// confidence=1, gpuP95 147-154ms matching
// unattributed ~145/156ms, sim ~1-2ms, render CPU
// ~4-6ms, FPS ~6.7 at Low. Source audit: the sky
// dome (SphereGeometry 430, renderOrder -10,
// depthWrite false, fragment normalize+pow) draws
// a full-screen gradient first every frame, then
// the opaque detailed terrain covers it completely
// at entry framing (terrainCoversViewport, the
// V3.2692 coverage proof) — pure overdraw no
// quality tier shed. scene.background colour is
// the clear colour underneath, so hiding the dome
// only under proven coverage changes no visible
// pixel; zoomed-out/panned/visit views keep the
// dome exactly as before. No shadow, citizen, DPR,
// tier, simulation, economy, save or player-face
// change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
const wm: any = await import('../src/world3d/worldMath');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2694', num(GAME_VERSION) >= 2694,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32694-sky-overdraw-test.ts'"));

const covers = wm.terrainCoversViewport;
ok('coverage proof still exported',
  typeof covers === 'function');
if (typeof covers === 'function') {
  const portrait = 390 / 844;
  const landscape = 844 / 390;
  ok('entry portrait covered (sky hidden)',
    covers(45, 45, 48, portrait) === true);
  ok('entry landscape covered (sky hidden)',
    covers(45, 45, 48, landscape) === true);
  ok('max zoom-out keeps sky',
    covers(45, 45, 136, portrait) === false &&
    covers(0, 0, 136, landscape) === false);
  ok('pan limit keeps sky',
    covers(280, 280, 48, portrait) === false &&
    covers(-280, 0, 48, landscape) === false);
  ok('invalid input keeps sky',
    covers(NaN, 0, 48, portrait) === false &&
    covers(0, 0, 0, portrait) === false &&
    covers(0, 0, 48, 0) === false);
}

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('sky visibility bound to same coverage proof',
  /skyDome\.visible\s*=\s*!covered/.test(engine) ||
  /skyDome\.visible\s*=\s*!terrainCoversViewport\(/.test(engine));
ok('horizon visibility shares the same proof',
  /horizonTerrainMesh\.visible\s*=\s*!covered/.test(engine) ||
  /horizonTerrainMesh\.visible\s*=\s*!terrainCoversViewport\(/
    .test(engine));
ok('sky dome still first, no depth write',
  /skyDome\.renderOrder = -10/.test(engine) &&
  /depthWrite: false/.test(engine));
ok('scene background clear colour remains underneath',
  /scene\.background = this\.skyBgColor/.test(engine));
ok('visibility refreshed on projection and transform',
  /updateCameraProjection\(\): void \{[\s\S]*?updateBackdropVisibility\(\)/
    .test(engine) &&
  /updateCameraTransform\(\): void \{[\s\S]*?updateBackdropVisibility\(\)/
    .test(engine));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32694: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
