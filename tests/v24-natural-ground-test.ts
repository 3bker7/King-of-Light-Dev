// V2.4 dev-only (Ahmed 2026-12-10 14:06-14:08): plateaus and the
// whole ground read as filth, not nature; improve the full map
// ground harmoniously, but leave the brick-drawn kingdom alone.
// Root causes measured on V2.3: brown sand-ripple texture stripes
// multiplied over every biome, landform weights switching up to
// 0.97 in one world unit (hard dirt-patch borders + height cliffs),
// and MeshBasicMaterial plateau colour with no slope/strata read.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import {
  cellToWorldCenter, getBaseDesertHeight, getLandformWeightsAt,
  getSeaBasinBlendAt, getTerrainHeightAt, setOwnedCoordsForTerrain,
  TERRAIN_SEGMENTS, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(GAME_VERSION === 'V3.3', `plain version is V3.3 (got ${GAME_VERSION})`);
ok(TERRAIN_SEGMENTS <= 144, 'terrain mesh not heavier');

// Smooth harmonious transitions: no hard dirt-patch borders and no
// height cliffs anywhere on the map (V2.3: 0.97 weight/unit and
// 17.7 height/unit measured).
let maxDw = 0;
let maxDh = 0;
for (let x = -120; x <= 160; x += 2) {
  for (let z = -120; z <= 160; z += 2) {
    const w = getLandformWeightsAt(x, z);
    const wx = getLandformWeightsAt(x + 1, z);
    const wz = getLandformWeightsAt(x, z + 1);
    maxDw = Math.max(maxDw,
      Math.abs(w.plateau - wx.plateau), Math.abs(w.plain - wx.plain),
      Math.abs(w.plateau - wz.plateau), Math.abs(w.plain - wz.plain));
    const h = getBaseDesertHeight(x, z);
    maxDh = Math.max(maxDh,
      Math.abs(h - getBaseDesertHeight(x + 1, z)),
      Math.abs(h - getBaseDesertHeight(x, z + 1)));
  }
}
ok(maxDw < 0.3, `landform transitions smooth (max ${maxDw.toFixed(3)}/unit)`);
ok(maxDh < 1.6, `no terrain height cliffs (max ${maxDh.toFixed(2)}/unit)`);

// Biomes still share the kingdom annulus; forests stay on green.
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
  ok(seen[k] / total > 0.18, `${k} present around kingdom (${(100 * seen[k] / total).toFixed(1)}%)`);

const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
for (const c of forests) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(getLandformWeightsAt(p.x, p.z).plain > 0.5, `forest still on green plain ${c.row},${c.col}`);
}
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea still quarter price');

// Plateau reads as a plateau: high ground exists with a broad
// near-flat top, not a dirt stain or a spike field.
let topN = 0;
let topFlat = 0;
let maxPlateauH = 0;
for (let x = -80; x <= 170; x += 2) for (let z = -80; z <= 170; z += 2) {
  if (Math.hypot(x - 45, z - 45) < 25) continue;
  const w = getLandformWeightsAt(x, z);
  if (w.plateau <= 0.8) continue;
  const h = getBaseDesertHeight(x, z);
  maxPlateauH = Math.max(maxPlateauH, h);
  topN += 1;
  const grad = Math.hypot(
    h - getBaseDesertHeight(x + 1, z), h - getBaseDesertHeight(x, z + 1));
  if (grad < 0.3) topFlat += 1;
}
ok(topN > 100 && maxPlateauH > 3.5, `plateaus still elevated (max ${maxPlateauH.toFixed(1)})`);
ok(topFlat / topN > 0.75, `plateau tops broad/flat (${(100 * topFlat / topN).toFixed(0)}%)`);

// Kingdom untouched: purchased land flat/normal, owned tint and
// original sand texture kept for owned ground only.
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }, { x: 45, z: 35 }]);
for (const [x, z] of [[45, 45], [48, 42], [55, 45], [45, 35], [58, 48]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const textures = readFileSync('src/world3d/textures.ts', 'utf8');
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.sandTexture/.test(engine),
  'kingdom ground keeps original sand texture/material');
ok(/terrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.naturalGroundTexture/.test(engine),
  'wilderness ground uses soft natural texture');
ok(engine.includes('addGroup'), 'terrain split owned/wilderness on same mesh');
// Slope + strata read for plateaus (basic material has no lighting).
ok(/plateauStrata|strataBand/.test(engine), 'plateau strata shading present');
ok(/slopeShade/.test(engine), 'slope shading present');

// Soft natural wilderness texture: no ripple stripes/speckle filth.
const natStart = textures.indexOf('createNaturalGroundTexture');
ok(natStart >= 0, 'natural ground texture exists');
const natFn = textures.slice(natStart, textures.indexOf('\nexport function', natStart + 10));
const alphas = [...natFn.matchAll(/rgba\([^)]*,\s*([0-9.]+)\)/g)]
  .map((m) => parseFloat(m[1]));
// V2.5 supersedes the alpha<=0.09/no-detail rule: it made the
// ground invisible-textured blurred patches live. Calm grain now.
ok(alphas.length > 0 && Math.max(...alphas) <= 0.16,
  `natural texture detail soft (max alpha ${Math.max(...alphas)})`);
ok(/grain/.test(natFn), 'ground grain detail present (V2.5)');

// Calm harmonious palette, biomes still distinct day and night.
const hex = (v: string) => [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
const tint = (name: string) => {
  const m = engine.match(new RegExp(`${name} = new THREE\\.Color\\((?:pharaonic \\? )?0x([0-9a-fA-F]{6})`));
  assert.ok(m, `${name} found`);
  return hex(m[1]);
};
const natBase = natFn.match(/fillStyle = '#([0-9a-fA-F]{6})'/);
assert.ok(natBase, 'natural base found');
const map = hex(natBase[1]);
const fin = (t: number[], k: number) => t.map((v, i) => v * (map[i] / 255) * k);
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sat = (c: number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
for (const [label, k] of [['day', 1], ['night', 0.62]] as const) {
  const d = fin(tint('desertTint'), k);
  const p = fin(tint('plainTint'), k);
  const t = fin(tint('plateauTint'), k);
  for (const [n, c] of [['desert', d], ['plain', p], ['plateau', t]] as const)
    ok(sat(c) < 0.55, `${n} harmonious saturation ${label} (${sat(c).toFixed(2)})`);
  ok(dist(d, p) > 35 && dist(d, t) > 28 && dist(p, t) > 28,
    `biomes distinct ${label}`);
  ok(p[1] > p[0] + 8, `plain reads green ${label}`);
}

// Sea/shore separation from V2.3 still holds.
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));
for (const sc of seaCoords) {
  ok(getTerrainHeightAt(sc.x, sc.z, seaCoords) < WATER_SURFACE_Y - 0.25,
    'seabed still below water');
  ok(getSeaBasinBlendAt(sc.x, sc.z, seaCoords) === 1, 'basin still owns sea ground');
}

console.log(`v24-natural-ground ${checks}/${checks}`);
