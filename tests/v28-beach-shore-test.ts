// V2.8 dev-only: owner on V2.7 «حاسس بتداخل بين البحر واليابس»
// + «مش معمول زي شاطي كده». Cause: three different shoreline
// definitions disagreed — water polygon offset by its own noise,
// basin colour fading 1.5→8.5u (green/sand mixing at the edge),
// and terrain crossing the water level ~4u landward of the cell
// edge — so water, wet tint and land overlapped. Fix: ONE
// shoreline distance rules all three: water edge = dist 0 contour,
// terrain crosses water level at dist 0, and a real readable dry
// sandy beach band (dist 0→3.5, fully sand-coloured, above water)
// sits between sea and land. No transparent water over land.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import { GRID_SIZE, SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter, extractUnionLoops,
  extendSeaLoopToHorizon, getLandformWeightsAt, getSeaBasinBlendAt,
  getSeaShoreDistAt, getTerrainHeightAt, setOwnedCoordsForTerrain,
  WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');

// Kingdom untouched, purchased flat.
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }]);
ok(Math.abs(getTerrainHeightAt(45, 45, [])) < 0.05, 'purchased flat');
setOwnedCoordsForTerrain([]);

// Wide sea to edges preserved; forest/sea quarter price preserved.
ok(SEEDED_SEA_COORDS.some(([r]) => r === 0), 'sea reaches north edge');
ok(SEEDED_SEA_COORDS.some(([, c]) => c === GRID_SIZE - 1), 'sea reaches east edge');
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

const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));

// ONE shoreline: scan the coast band. Inside (dist<-0.5) seabed is
// below water; the beach band (0.3..3.2) is DRY sand above water
// with full basin ownership (no green/desert colour mixing in);
// just landward of the beach the basin releases gradually.
let beachPts = 0, seaPts = 0, crossPts = 0;
for (let x = -58; x <= 58; x += 1.3) {
  for (let z = -58; z <= 58; z += 1.3) {
    const d = getSeaShoreDistAt(x, z, seaCoords);
    const y = getTerrainHeightAt(x, z, seaCoords);
    if (d < -0.5 && d > -12) {
      seaPts += 1;
      ok(y < WATER_SURFACE_Y - 0.05, `seabed below water at ${x},${z} d=${d.toFixed(1)} y=${y.toFixed(2)}`);
      ok(getSeaBasinBlendAt(x, z, seaCoords) === 1, `basin owns sea at ${x},${z}`);
    }
    if (d >= 0.3 && d <= 3.2) {
      beachPts += 1;
      ok(y > WATER_SURFACE_Y + 0.02, `dry beach above water at ${x},${z} d=${d.toFixed(1)} y=${y.toFixed(2)}`);
      ok(getSeaBasinBlendAt(x, z, seaCoords) === 1, `beach fully sand, no land colour mix at ${x},${z} d=${d.toFixed(1)}`);
    }
    if (Math.abs(d) <= 0.3) {
      crossPts += 1;
      ok(Math.abs(y - WATER_SURFACE_Y) < 0.35, `terrain crosses water level at shoreline ${x},${z} y=${y.toFixed(2)}`);
    }
  }
}
ok(beachPts > 40, `readable beach band exists (${beachPts} pts)`);
ok(seaPts > 40, `sea band sampled (${seaPts} pts)`);
ok(crossPts > 10, `shoreline crossing sampled (${crossPts} pts)`);

// Water polygon edge follows the SAME dist=0 contour (coast side;
// horizon extension excluded): no water pushed over the beach,
// no gap of wet tint between water and sand.
const seaSet = new Set(seas.map((c) => `${c.row},${c.col}`));
const loops = extractUnionLoops(seaSet);
ok(loops.length === 1, 'one contiguous sea body');
const shore = buildOrganicShoreLoop(extendSeaLoopToHorizon(loops[0]), seaCoords);
let coastPts = 0;
for (const p of shore) {
  if (p.x > 50 || p.z < -50) continue; // east/north horizon run, not the readable coast
  coastPts += 1;
  const d = getSeaShoreDistAt(p.x, p.z, seaCoords);
  ok(Math.abs(d) < 1.4, `water edge on shoreline contour at ${p.x.toFixed(1)},${p.z.toFixed(1)} d=${d.toFixed(2)}`);
}
ok(coastPts > 30, `coast water edge sampled (${coastPts} pts)`);

// No sand seams inside the sea along cell borders.
for (const a of seaCoords) for (const b of seaCoords) {
  if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) !== 10) continue;
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  if (getSeaShoreDistAt(mx, mz, seaCoords) < -1)
    ok(getTerrainHeightAt(mx, mz, seaCoords) < WATER_SURFACE_Y,
      `no beach seam inside sea at ${mx},${mz}`);
}

// No transparent water overlapping land; distinct dry beach sand.
ok(/waterMaterial = new THREE\.MeshBasicMaterial\(\{[^}]*opacity: 1/.test(engine),
  'water opaque (no transparent overlap over land)');
ok(engine.includes('beachSandTint'), 'distinct dry beach sand tint');
ok(!engine.includes('foamShape'), 'no foam halo shape');

// Flow tiles inspected before overlay: atlas + water assets exist,
// opaque JPEG, light; forest tile rejected (not shipped).
for (const p of ['public/textures/ground-atlas.jpg', 'public/textures/water-flow.jpg']) {
  ok(existsSync(p), `Flow asset exists ${p}`);
  const b = readFileSync(p);
  ok(b[0] === 0xff && b[1] === 0xd8, `Flow asset opaque JPEG ${p}`);
  ok(statSync(p).size < 300_000, `Flow asset light ${p}`);
}
ok(!existsSync('public/textures/forest-flow.jpg'), 'rejected forest tile not shipped');

console.log(`v28-beach-shore ${checks}/${checks}`);
