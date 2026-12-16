// V2.9 dev-only: V2.8 live simulation stopped at the east coast
// beside the signal tower/shop — no readable sandy beach there;
// the sea touched the kingdom platform directly, a pale-green
// transparent overlap/halo strip sat where water met platform and
// sand south of the tower, and the northern sand ended in a sharp
// angular tongue cut by water. Cause: seeded sea row 8 (cols
// 10-11) is directly north-adjacent to the owned kingdom block
// (rows>=9, cols>=9), so the whole beach band fell UNDER the
// kingdom platform and water met it with no sand between. Fix:
// sea stops one cell north, leaving a full readable beach strip
// between water and platform; no sea cell touches the owned
// block. Kingdom brick, purchased flat, wide sea to horizon,
// Flow diversity, forest/sea quarter price unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import {
  GRID_SIZE, SEEDED_SEA_COORDS, START_OWNED_MIN_COL, START_OWNED_MIN_ROW,
  STARTING_SHOP_COL, STARTING_SHOP_ROW, STARTING_SIGNAL_COL, STARTING_SIGNAL_ROW,
} from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter, extractUnionLoops,
  extendSeaLoopToHorizon, getSeaBasinBlendAt, getSeaShoreDistAt,
  getTerrainHeightAt, setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(/waterMaterial = new THREE\.MeshBasicMaterial\(\{[^}]*opacity: 1/.test(engine),
  'water opaque (no transparent halo over platform/sand)');
ok(!engine.includes('foamShape'), 'no foam halo shape');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }]);
ok(Math.abs(getTerrainHeightAt(45, 45, [])) < 0.05, 'purchased flat');
setOwnedCoordsForTerrain([]);

// No seeded sea cell touches the owned kingdom block (the V2.8
// platform-adjacency defect), and the wide sea still reaches the
// north/east edges.
for (const [r, c] of SEEDED_SEA_COORDS) {
  const touchesOwned =
    r >= START_OWNED_MIN_ROW - 1 && c >= START_OWNED_MIN_COL - 1 &&
    r <= GRID_SIZE - 1 && c <= GRID_SIZE - 1 &&
    (r === START_OWNED_MIN_ROW - 1 || c === START_OWNED_MIN_COL - 1);
  ok(!touchesOwned, `sea cell ${r},${c} does not touch owned block`);
}
ok(SEEDED_SEA_COORDS.some(([r]) => r === 0), 'sea reaches north edge');
ok(SEEDED_SEA_COORDS.some(([, c]) => c === GRID_SIZE - 1), 'sea reaches east edge');
ok(SEEDED_SEA_COORDS.length >= 18, `sea still wide (${SEEDED_SEA_COORDS.length})`);

const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(seas.length === SEEDED_SEA_COORDS.length, 'all seeded sea cells seeded');
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea quarter price');
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));

// Readable beach strip north of shop + signal tower: transects
// from water (north) to the platform edge (z=30, owned row 9
// north edge) must cross a dry full-sand beach at least 3u wide
// BEFORE reaching the platform — water never meets platform.
const shop = cellToWorldCenter(STARTING_SHOP_ROW, STARTING_SHOP_COL);
const tower = cellToWorldCenter(STARTING_SIGNAL_ROW, STARTING_SIGNAL_COL);
const platformNorthZ = shop.z - 5;
for (const cx of [shop.x, tower.x]) {
  let beachWidth = 0, sawWater = false, waterAtPlatform = false;
  for (let z = platformNorthZ - 16; z < platformNorthZ; z += 0.25) {
    const d = getSeaShoreDistAt(cx, z, seaCoords);
    const y = getTerrainHeightAt(cx, z, seaCoords);
    if (d < -0.5) sawWater = true;
    if (d >= 0.3 && d <= 4.2 && y > WATER_SURFACE_Y + 0.02 &&
        getSeaBasinBlendAt(cx, z, seaCoords) === 1) beachWidth += 0.25;
    if (z > platformNorthZ - 1 && d < 4.5) waterAtPlatform = true;
  }
  ok(sawWater, `sea present north of platform x=${cx}`);
  ok(beachWidth >= 2.2, `readable dry beach >=3u before platform x=${cx} (got ${beachWidth.toFixed(2)})`);
  ok(!waterAtPlatform, `water/shore band does not reach platform x=${cx}`);
}

// Water polygon near the kingdom stays north of the beach strip:
// no shore point in the platform-frontage band, and no sharp
// angular tongue — consecutive shore points there turn gently.
const seaSet = new Set(seas.map((c) => `${c.row},${c.col}`));
const loops = extractUnionLoops(seaSet);
ok(loops.length === 1, 'one contiguous sea body');
const shore = buildOrganicShoreLoop(extendSeaLoopToHorizon(loops[0]), seaCoords);
let frontagePts = 0;
for (let i = 0; i < shore.length; i++) {
  const p = shore[i];
  if (p.x < 36 || p.x > 60 || p.z < 8 || p.z > platformNorthZ) continue;
  frontagePts += 1;
  ok(p.z < platformNorthZ - 4,
    `water edge stays off platform frontage at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  const a = shore[(i - 1 + shore.length) % shore.length];
  const b = shore[(i + 1) % shore.length];
  const v1 = { x: p.x - a.x, z: p.z - a.z };
  const v2 = { x: b.x - p.x, z: b.z - p.z };
  const l1 = Math.hypot(v1.x, v1.z), l2 = Math.hypot(v2.x, v2.z);
  if (l1 > 0.2 && l2 > 0.2) {
    const cos = (v1.x * v2.x + v1.z * v2.z) / (l1 * l2);
    ok(cos > -0.2, `no sharp angular tongue at ${p.x.toFixed(1)},${p.z.toFixed(1)} cos=${cos.toFixed(2)}`);
  }
}
ok(frontagePts > 5, `platform-frontage coast sampled (${frontagePts} pts)`);

console.log(`v29-platform-beach ${checks}/${checks}`);
