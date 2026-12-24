// V3.2692 — smoothness: hide the horizon terrain
// layer when the detailed terrain already covers
// the whole viewport. Instinct live: GPU p95
// 147.7-151.7ms matched unattributed 141.7-165ms
// while sim was ~1ms and render CPU ~4-6ms; FPS
// 6.77/6.84/6.91 even at Low. Independent source
// audit GO: horizonTerrainMesh (3200x3200,
// 160x160 segments = 51,200 triangles, renderOrder
// -1, depthWrite false) always drew first with the
// same 5-texture-sample terrain shader, then the
// opaque detailed terrain covered it completely at
// entry framing — a full-screen overdraw layer no
// quality tier ever shed. Fix smallest: pure
// coverage test in worldMath (screen corners
// projected on the ground plane inside the detailed
// square shrunk by a 16-unit safety margin) and
// horizon visible only when not covered. Zoomed
// out / panned / visit views keep the horizon
// exactly as today. No shadow, citizen, DPR,
// simulation, economy, save or player-face change.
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

ok('version at least V3.2692', num(GAME_VERSION) >= 2692,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32692-horizon-overdraw-test.ts'"));

const covers = wm.terrainCoversViewport;
ok('pure coverage function exported',
  typeof covers === 'function');
if (typeof covers === 'function') {
  const portrait = 390 / 844;
  const landscape = 844 / 390;
  // Entry framing: target (45,45), frustum 48.
  ok('entry portrait covered (horizon hidden)',
    covers(45, 45, 48, portrait) === true);
  ok('entry landscape covered (horizon hidden)',
    covers(45, 45, 48, landscape) === true);
  ok('centre close view covered',
    covers(0, 0, 40, portrait) === true &&
    covers(0, 0, 40, landscape) === true);
  // Max zoom-out must keep the horizon.
  ok('max zoom-out portrait keeps horizon',
    covers(45, 45, 136, portrait) === false);
  ok('max zoom-out landscape keeps horizon',
    covers(0, 0, 136, landscape) === false);
  // Panned to the pan limit / visiting: horizon stays.
  ok('pan limit keeps horizon',
    covers(280, 280, 48, portrait) === false &&
    covers(-280, 0, 48, landscape) === false);
  ok('near detailed edge keeps horizon',
    covers(150, 45, 48, portrait) === false);
  // Invalid input never hides the horizon.
  ok('invalid input keeps horizon',
    covers(NaN, 0, 48, portrait) === false &&
    covers(0, 0, 0, portrait) === false &&
    covers(0, 0, 48, 0) === false &&
    covers(0, 0, Infinity, portrait) === false);
  // Monotonic: zooming out only loses coverage.
  let mono = true, seenFalse = false;
  for (let h = 26; h <= 136; h += 2) {
    const c = covers(45, 45, h, portrait);
    if (seenFalse && c) mono = false;
    if (!c) seenFalse = true;
  }
  ok('coverage monotonic in frustum height', mono);
}

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('engine imports coverage test',
  /terrainCoversViewport/.test(engine));
ok('horizon visibility bound to coverage, not constant',
  /horizonTerrainMesh\.visible\s*=\s*!covered/.test(engine) ||
  /horizonTerrainMesh\.visible\s*=\s*!terrainCoversViewport\(/
    .test(engine));
ok('horizon still drawn first without depth write',
  /horizonTerrainMesh\.renderOrder = -1/.test(engine) &&
  /horizonTerrainMaterial\.depthWrite = false/.test(engine));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32692: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
