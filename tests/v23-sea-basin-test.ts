// V2.3 dev-only (Ahmed phone 2026-12-10 14:00): «ازاي هضاب
// مدغوشه. داخله ع بحر» — raised plateau terrain/colour was
// entering the sea. Sea basin + shore must be a clean low zone:
// zero plateau height, zero plateau colour inside water/shore.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import {
  cellToWorldCenter,
  getLandformWeightsAt,
  getSeaBasinBlendAt,
  getSeaShoreDistAt,
  getTerrainHeightAt,
  WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);

const s = createFreshGameState(1700000000000);
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(seas.length >= 3, `ready sea exists (${seas.length})`);
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));
// Sea still one contiguous body at quarter price.
const seaKeys = new Set(seas.map((c) => `${c.row},${c.col}`));
const seen = new Set<string>();
const stack = [`${seas[0].row},${seas[0].col}`];
while (stack.length) {
  const k = stack.pop() as string;
  if (seen.has(k)) continue;
  seen.add(k);
  const [r, col] = k.split(',').map(Number);
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const nk = `${r + dr},${col + dc}`;
    if (seaKeys.has(nk)) stack.push(nk);
  }
}
ok(seen.size === seas.length, 'sea still one contiguous body');
for (const c of seas)
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'sea still quarter price');

// Box distance to nearest sea cell (negative inside), mirroring
// the basin definition the renderer must honour.
const seaDist = (x: number, z: number) => {
  let best = Infinity;
  for (const sc of seaCoords) {
    const dx = Math.max(Math.abs(x - sc.x) - 5, 0);
    const dz = Math.max(Math.abs(z - sc.z) - 5, 0);
    const d = dx === 0 && dz === 0
      ? -Math.min(5 - Math.abs(x - sc.x), 5 - Math.abs(z - sc.z))
      : Math.hypot(dx, dz);
    if (d < best) best = d;
  }
  return best;
};

let plateauNearSea = 0;
for (let x = 20; x <= 95; x += 0.8) {
  for (let z = 20; z <= 95; z += 0.8) {
    const d = seaDist(x, z);
    if (d > 9) continue;
    const y = getTerrainHeightAt(x, z, seaCoords);
    const basin = getSeaBasinBlendAt(x, z, seaCoords);
    const plateau = getLandformWeightsAt(x, z).plateau;
    if (plateau > 0.25 && d <= 9) plateauNearSea += 1;
    if (d <= 0) {
      // Inside the sea cells: basin fully in charge so no plateau
      // height/colour can show through. V2.8: the shoreline contour
      // (getSeaShoreDistAt) decides water vs dry beach cove.
      const sd = getSeaShoreDistAt(x, z, seaCoords);
      if (sd < -0.5) ok(y < WATER_SURFACE_Y - 0.05, `seabed below water at ${x},${z} y=${y.toFixed(2)}`);
      else ok(y <= 0.45, `beach cove low, no plateau wall at ${x},${z} y=${y.toFixed(2)}`);
      if (sd <= 4.5) ok(basin === 1, `basin blend 1 inside sea at ${x},${z}`); // V3.1 corner cove beyond beach band releases
    } else if (getSeaShoreDistAt(x, z, seaCoords) <= 2.5) { // V3.1 filleted corner: measure from real shoreline
      // Shore ring: low clean sand, never a plateau wall in water.
      ok(y <= 0.5, `shore low at ${x},${z} d=${d.toFixed(1)} y=${y.toFixed(2)}`);
      ok(basin >= 0.85, `basin dominates shore colour at ${x},${z} b=${basin.toFixed(2)}`);
    }
    // Effective plateau colour after basin override ~zero in basin.
    if (getSeaShoreDistAt(x, z, seaCoords) <= 2.5) ok(plateau * (1 - basin) <= 0.15, `no plateau colour in basin/shore ${x},${z}`);
  }
}
ok(plateauNearSea > 0, 'test really samples plateau weight near the sea (non-vacuous)');

// Plateau still exists away from the sea (biomes not deleted).
let plateauFar = 0;
for (let dx = -55; dx <= 55; dx += 3) for (let dz = -55; dz <= 55; dz += 3) {
  const r = Math.hypot(dx, dz); if (r < 18 || r > 50) continue;
  const x = 45 + dx, z = 45 + dz;
  if (seaDist(x, z) > 9 && getLandformWeightsAt(x, z).plateau > 0.5) plateauFar += 1;
}
ok(plateauFar > 0, 'plateaus remain away from sea');

// Renderer colour path must use the basin override (not height only).
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(/getSeaBasinBlendAt/.test(engine), 'ground colour uses sea-basin override');
const math = readFileSync('src/world3d/worldMath.ts', 'utf8');
ok(/getSeaBasinBlendAt/.test(math), 'basin blend defined in worldMath');

console.log(`v23-sea-basin ${checks}/${checks}`);
