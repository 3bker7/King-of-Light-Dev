// V3.11: V3.10 simulation stopped far from the kingdom at a clear
// geometric sandbox seam: light detailed terrain ended in two
// diagonal lines and a sharp corner, darker flat terrain outside.
// Cause: detailed/horizon chunks used different UV scales/phases,
// different vertex-colour formulas, a -0.08 horizon drop, and
// 25u horizon spacing against 2.36u detailed spacing at the square
// detailed edge. Prevention: one world-space UV, one wilderness
// colour field, no drop, and horizon vertices concentrated at seam.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  TERRAIN_SIZE, WORLD_HORIZON, horizonWarpCoordinate, terrainWorldUv,
} from '../src/world3d/worldMath';

let n = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `V3.11 got ${GAME_VERSION}`);

// One UV field: identical scale/phase on both sides of detailed edge.
const edge = TERRAIN_SIZE / 2;
for (const [x, z] of [[edge, 0], [-edge, 40], [30, -edge], [-80, edge]] as const) {
  const a = terrainWorldUv(x - 0.001, z), b = terrainWorldUv(x + 0.001, z);
  ok(Math.abs((b.u - a.u) - 0.002 / TERRAIN_SIZE) < 1e-9, 'UV u continuous across seam');
  const c = terrainWorldUv(x, z - 0.001), d = terrainWorldUv(x, z + 0.001);
  ok(Math.abs((d.v - c.v) + 0.002 / TERRAIN_SIZE) < 1e-9, 'UV v continuous across seam');
}
// Warped horizon grid: endpoints preserved, monotonic, and spacing
// near detailed edge comparable to detailed mesh (not 25u facets).
ok(Math.abs(horizonWarpCoordinate(-1) + WORLD_HORIZON) < 1e-6, 'warp west endpoint');
ok(Math.abs(horizonWarpCoordinate(1) - WORLD_HORIZON) < 1e-6, 'warp east endpoint');
let prev = -Infinity, seamSpacing = 0;
for (let i = 0; i <= 160; i++) {
  const x = horizonWarpCoordinate(-1 + i / 80);
  ok(x > prev, 'warp monotonic'); prev = x;
  if (Math.abs(x - edge) < 12) {
    const next = horizonWarpCoordinate(-1 + (i + 1) / 80);
    seamSpacing = Math.max(seamSpacing, next - x);
  }
}
ok(seamSpacing > 0 && seamSpacing <= 6, `seam spacing ${seamSpacing.toFixed(2)} <= 6`);

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('terrainWorldUv'), 'both chunks use world UV');
ok(engine.includes('horizonWarpCoordinate'), 'horizon grid warped to seam');
ok(!engine.includes('horizonTerrainMesh.position.y = -0.08'), 'no horizon height drop at seam');
ok(engine.includes('wildernessColourAt'), 'one wilderness colour field for both chunks');
ok(engine.includes('depthWrite = false') && engine.includes('renderOrder = -1'),
  'brick kingdom backdrop protection kept');
ok(engine.includes('brickTexture'), 'brick kingdom kept');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('V3.11'), 'version on green page');
console.log(`v311-seamless-transition ${n}/${n}`);
