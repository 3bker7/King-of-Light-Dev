// V2.6 dev-only: Gemini ground images inspected before overlay,
// cropped/adjusted by us; sea reshaped from 1-wide strip to a bay.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import { SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter, extractUnionLoops,
  getLandformWeightsAt, getSeaBasinBlendAt, getTerrainHeightAt,
  setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(GAME_VERSION === 'V3.0', `plain version is V3.0 (got ${GAME_VERSION})`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const textures = readFileSync('src/world3d/textures.ts', 'utf8');

// Gemini atlas asset: inspected, opaque JPEG, light detail (no darken).
const atlasPath = 'public/textures/ground-atlas.jpg';
ok(existsSync(atlasPath), 'Gemini ground atlas asset exists');
if (existsSync(atlasPath)) {
  const bytes = readFileSync(atlasPath);
  ok(bytes[0] === 0xff && bytes[1] === 0xd8, 'atlas is opaque JPEG (no alpha)');
  ok(statSync(atlasPath).size < 600_000, 'atlas stays light for mobile');
}
ok(textures.includes('ground-atlas.jpg'), 'atlas loaded as ground texture');
ok(/aBiome/.test(engine), 'per-vertex biome weights feed atlas blend');
ok(/onBeforeCompile/.test(engine), 'atlas quadrants blended in shader');

// Kingdom untouched.
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.sandTexture/.test(engine),
  'kingdom ground keeps original sand texture/material');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }]);
for (const [x, z] of [[45, 45], [55, 45], [48, 42]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

// Sea is a bay, not a 1-wide strip: spans >=2 rows and >=2 cols.
const seaRows = new Set(SEEDED_SEA_COORDS.map(([r]) => r));
const seaCols = new Set(SEEDED_SEA_COORDS.map(([, c]) => c));
ok(seaRows.size >= 2 && seaCols.size >= 2,
  `sea spans rows=${seaRows.size} cols=${seaCols.size} (not a strip)`);

const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(seas.length === SEEDED_SEA_COORDS.length, 'all seeded sea cells seeded');
for (const c of forests) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(getLandformWeightsAt(p.x, p.z).plain > 0.45, `forest on green ${c.row},${c.col}`);
}
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea quarter price');

// Organic shore, basin owns sea, plateau separated.
const seaSet = new Set(seas.map((c) => `${c.row},${c.col}`));
const loops = extractUnionLoops(seaSet);
ok(loops.length === 1, 'one contiguous sea body');
const shore = buildOrganicShoreLoop(loops[0]);
ok(shore.length >= 40, `shore subdivided (${shore.length})`);
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));
for (const sc of seaCoords) {
  ok(getSeaBasinBlendAt(sc.x, sc.z, seaCoords) === 1, 'basin owns sea centre');
  ok(getTerrainHeightAt(sc.x, sc.z, seaCoords) < WATER_SURFACE_Y - 0.25,
    'seabed below water');
}
ok(!engine.includes('foamShape'), 'no foam halo shape');

console.log(`v26-gemini-ground ${checks}/${checks}`);
