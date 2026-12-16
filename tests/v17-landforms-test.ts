// V1.7 dev-only (owner 2026-12-10 12:13): land represents desert,
// plains and plateaus around the kingdom; purchased land stays flat
// and normal. No visible grid/cubes; same terrain mesh (speed kept).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  getLandformWeightsAt,
  getTerrainHeightAt,
  setOwnedCoordsForTerrain,
  TERRAIN_SEGMENTS,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V1.7 (got ${GAME_VERSION})`);
ok(TERRAIN_SEGMENTS <= 144, `terrain mesh not heavier (segments ${TERRAIN_SEGMENTS})`);

// All three landforms present around the kingdom, smooth weights.
const seen = { desert: 0, plain: 0, plateau: 0 };
let plateauH = -Infinity, plainH = Infinity, desertSpread = 0;
const desertHs: number[] = [];
for (let x = -110; x <= 110; x += 5) {
  for (let z = -110; z <= 110; z += 5) {
    if (Math.max(Math.abs(x), Math.abs(z)) < 35) continue;
    const w = getLandformWeightsAt(x, z);
    ok(Math.abs(w.desert + w.plain + w.plateau - 1) < 1e-6, 'weights sum to 1');
    const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
      : w.plain >= w.plateau ? 'plain' : 'plateau';
    seen[dom] += 1;
    const h = getTerrainHeightAt(x, z, []);
    if (dom === 'plateau') plateauH = Math.max(plateauH, h);
    if (dom === 'plain') plainH = Math.min(plainH, h);
    if (dom === 'desert') desertHs.push(h);
  }
}
ok(seen.desert > 20, `desert present around kingdom (${seen.desert})`);
ok(seen.plain > 20, `plains present around kingdom (${seen.plain})`);
ok(seen.plateau > 20, `plateaus present around kingdom (${seen.plateau})`);
desertSpread = Math.max(...desertHs) - Math.min(...desertHs);
ok(plateauH > 2.5, `plateau visibly elevated (max ${plateauH.toFixed(2)})`);
ok(plainH < 1.2, `plain stays low (min ${plainH.toFixed(2)})`);
ok(desertSpread > 1, `desert undulates (spread ${desertSpread.toFixed(2)})`);

// Purchased land: flat and normal even where a plateau would rise.
setOwnedCoordsForTerrain([{ x: 0, z: 0 }, { x: 10, z: 0 }]);
for (const [x, z] of [[0, 0], [3, -3], [-4, 4], [10, 0], [13, 3]] as const) {
  const h = getTerrainHeightAt(x, z, []);
  ok(Math.abs(h) < 0.05, `purchased land flat at ${x},${z} (h ${h.toFixed(3)})`);
}
setOwnedCoordsForTerrain([]);

// Engine paints the three landforms with natural contrast, owned normal.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('getLandformWeightsAt'), 'engine uses landform weights');
ok(/desertTint/.test(engine) && /plainTint/.test(engine) && /plateauTint/.test(engine),
  'desert/plain/plateau tints present');
ok(/ownedTint/.test(engine), 'purchased land keeps normal tint');

console.log(`v17-landforms ${checks}/${checks}`);
