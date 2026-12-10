// V2.5 dev-only: V2.4 live check failed — ground still blurred
// green/brown patches with no natural texture, sea a regular blue
// strip/rectangle with a pale halo (no natural shore), plateau a
// sharp-edged geometric surface dissolving into the blur. Owner:
// whole-map ground natural/harmonious, brick kingdom left alone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import {
  buildOrganicShoreLoop, cellToWorldCenter, extractUnionLoops,
  getBaseDesertHeight, getLandformWeightsAt, getSeaBasinBlendAt,
  getTerrainHeightAt, setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(GAME_VERSION === 'V3.2', `plain version is V3.2 (got ${GAME_VERSION})`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const textures = readFileSync('src/world3d/textures.ts', 'utf8');
const math = readFileSync('src/world3d/worldMath.ts', 'utf8');

// Kingdom untouched.
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.sandTexture/.test(engine),
  'kingdom ground keeps original sand texture/material');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }]);
for (const [x, z] of [[45, 45], [55, 45], [48, 42]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

// Real ground texture at viewing scale: fine grain repeated at
// ~one tile per land plot, not one 85-unit airbrushed tile.
const natStart = textures.indexOf('createNaturalGroundTexture');
const natFn = textures.slice(natStart, textures.indexOf('\nexport function', natStart + 10));
const repeat = natFn.match(/tex\.repeat\.set\((\d+), (\d+)\)/);
ok(!!repeat && Number(repeat[1]) >= 16,
  `natural texture repeats at ground scale (got ${repeat?.[1]})`);
ok(/grain|speckle|fleck/i.test(natFn), 'fine grain detail drawn');
const alphas = [...natFn.matchAll(/rgba\([^)]*,\s*([0-9.]+)\)/g)]
  .map((m) => parseFloat(m[1]));
ok(Math.max(...alphas) <= 0.16, `grain stays calm (max alpha ${Math.max(...alphas)})`);

// Organic biome boundaries: domain-warped weights, gentle sharpening
// (no smooth airbrush blobs with hard patch cores).
ok(/domainWarp|warpX/.test(math), 'landform weights domain-warped');
const exponent = math.match(/desert \*\* ([0-9.]+)/);
ok(!!exponent && Number(exponent[1]) <= 1.3,
  `biome sharpening gentle (got ${exponent?.[1]})`);

// Biomes + forests + quarter price survive the warp.
const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
for (const c of forests) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(getLandformWeightsAt(p.x, p.z).plain > 0.45, `forest still on green ${c.row},${c.col}`);
}
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea still quarter price');
const seen = { desert: 0, plain: 0, plateau: 0 };
let total = 0;
for (let dx = -55; dx <= 55; dx += 2) for (let dz = -55; dz <= 55; dz += 2) {
  const r = Math.hypot(dx, dz);
  if (r < 18 || r > 50) continue;
  const w = getLandformWeightsAt(45 + dx, 45 + dz);
  seen[w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
    : w.plain >= w.plateau ? 'plain' : 'plateau'] += 1;
  total += 1;
}
for (const k of ['desert', 'plain', 'plateau'] as const)
  ok(seen[k] / total > 0.15, `${k} present around kingdom (${(100 * seen[k] / total).toFixed(1)}%)`);

// Organic shore: subdivided, noise-offset loop — no rectangle strip,
// no long straight runs, still encloses the sea cells.
const seaSet = new Set(seas.map((c) => `${c.row},${c.col}`));
const loops = extractUnionLoops(seaSet);
ok(loops.length >= 1, 'sea loop exists');
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));
const shore = buildOrganicShoreLoop(loops[0], seaCoords);
ok(shore.length >= 40, `shore subdivided (${shore.length} points)`);
let maxStraight = 0;
let run = 0;
let startAng: number | null = null;
for (let i = 0; i < shore.length; i++) {
  const a = shore[i];
  const b = shore[(i + 1) % shore.length];
  const c = shore[(i + 2) % shore.length];
  if (a.x > 58 || a.z < -58) { run = 0; startAng = null; continue; } // map-edge run
  const ang = Math.atan2(b.z - a.z, b.x - a.x);
  let dev = startAng === null ? 0 : Math.abs(ang - startAng);
  if (dev > Math.PI) dev = 2 * Math.PI - dev;
  if (startAng !== null && dev < 0.12) run += Math.hypot(b.x - a.x, b.z - a.z);
  else { run = Math.hypot(b.x - a.x, b.z - a.z); startAng = ang; }
  maxStraight = Math.max(maxStraight, run);
}
ok(maxStraight < 50, // V3.2 gentle curve; V3.0 constant-width beach frontage is gently straight by design
   `no long straight shore run (max ${maxStraight.toFixed(1)}u)`);
const xs = shore.map((p) => p.x);
const zs = shore.map((p) => p.z);
for (const c of seas) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(p.x > Math.min(...xs) && p.x < Math.max(...xs) &&
     p.z > Math.min(...zs) && p.z < Math.max(...zs), 'shore encloses sea cell');
}
// No pale foam halo shape larger than the water.
ok(!engine.includes('foamShape'), 'no foam halo shape');
ok(engine.includes('buildOrganicShoreLoop'), 'water uses organic shore loop');

// Shore basin edge irregular too (no uniform pale ring), while the
// sea itself stays fully owned by the basin (plateau separation).
for (const sc of seaCoords) {
  ok(getSeaBasinBlendAt(sc.x, sc.z, seaCoords) === 1, 'basin owns sea centre');
  ok(getTerrainHeightAt(sc.x, sc.z, seaCoords) < WATER_SURFACE_Y - 0.25,
    'seabed below water');
}
const shoreBlends: number[] = [];
for (let t = -30; t <= 30; t += 2) {
  // Probe a line east of the sea at fixed box distance ~4.
  const east = Math.max(...seaCoords.map((c) => c.x)) + 9;
  shoreBlends.push(getSeaBasinBlendAt(east, 45 + t, seaCoords));
}
const spread = Math.max(...shoreBlends) - Math.min(...shoreBlends);
ok(spread > 0.15, `shore blend edge irregular (spread ${spread.toFixed(2)})`);

// Plateau: elevated, broad top with natural undulation (not a flat
// geometric slab), readable slopes, no cliffs.
let topN = 0;
let topGradSum = 0;
let maxPlateauH = 0;
let maxDh = 0;
for (let x = -80; x <= 170; x += 2) for (let z = -80; z <= 170; z += 2) {
  const h = getBaseDesertHeight(x, z);
  maxDh = Math.max(maxDh,
    Math.abs(h - getBaseDesertHeight(x + 1, z)),
    Math.abs(h - getBaseDesertHeight(x, z + 1)));
  if (Math.hypot(x - 45, z - 45) < 25) continue;
  if (getLandformWeightsAt(x, z).plateau <= 0.8) continue;
  maxPlateauH = Math.max(maxPlateauH, h);
  topN += 1;
  topGradSum += Math.hypot(
    h - getBaseDesertHeight(x + 1, z), h - getBaseDesertHeight(x, z + 1));
}
ok(topN > 50 && maxPlateauH > 3.2, `plateaus elevated (max ${maxPlateauH.toFixed(1)})`);
const meanTopGrad = topGradSum / Math.max(1, topN);
ok(meanTopGrad > 0.03 && meanTopGrad < 0.45,
  `plateau top naturally undulating (mean grad ${meanTopGrad.toFixed(3)})`);
ok(maxDh < 1.6, `no terrain cliffs (max ${maxDh.toFixed(2)}/unit)`);

console.log(`v25-organic-ground ${checks}/${checks}`);
