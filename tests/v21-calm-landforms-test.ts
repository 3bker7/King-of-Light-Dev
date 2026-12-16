// V2.1 dev-only: Ahmed 12:34 phone shot V2.0 — biomes finally
// visible but "مش مريحه للعين": saturated gold/green/red plus
// strong ripple stripes. Guard: calm natural palette (bounded
// saturation), biomes still mutually distinct day and night,
// purchased flat/normal and distinct from desert, soft texture
// detail, mesh not heavier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  getLandformWeightsAt, getTerrainHeightAt, setOwnedCoordsForTerrain,
  TERRAIN_SEGMENTS,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);
ok(TERRAIN_SEGMENTS <= 144, 'terrain mesh not heavier');

// Biomes still share the real kingdom annulus (45,45).
const seen = { desert: 0, plain: 0, plateau: 0 };
let total = 0;
for (let dx = -55; dx <= 55; dx += 2) for (let dz = -55; dz <= 55; dz += 2) {
  const r = Math.hypot(dx, dz); if (r < 18 || r > 50) continue;
  const w = getLandformWeightsAt(45 + dx, 45 + dz);
  const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
    : w.plain >= w.plateau ? 'plain' : 'plateau';
  seen[dom] += 1; total += 1;
}
for (const k of ['desert', 'plain', 'plateau'] as const)
  ok(seen[k] / total > 0.18, `${k} present around kingdom (${(100 * seen[k] / total).toFixed(1)}%)`);

// Purchased land flat and normal.
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }, { x: 45, z: 35 }]);
for (const [x, z] of [[45, 45], [48, 42], [55, 45], [45, 35], [58, 48]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(/terrainMaterial = new THREE\.MeshBasicMaterial/.test(engine),
  'terrain keeps guaranteed-visible basic material');
const hex = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
const tint = (name: string) => {
  const m = engine.match(new RegExp(`${name}[:=] new THREE.Color\\((?:pharaonic \\? )?0x([0-9a-fA-F]{6})`));
  assert.ok(m, `${name} found`); return hex(m[1]);
};
const textures = readFileSync('src/world3d/textures.ts', 'utf8');
const sandFn = textures.slice(textures.indexOf('createNaturalGroundTexture'),
  textures.indexOf('createSandBumpTexture'));
const sandBase = sandFn.match(/fillStyle = '#([0-9a-fA-F]{6})'/);
assert.ok(sandBase, 'sand base found');
const map = hex(sandBase[1]);
const final = (t: number[], k: number) => t.map((v, i) => v * (map[i] / 255) * k);
const dist = (a: number[], b: number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sat = (c: number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);

for (const [label, k] of [['day', 1], ['night', 0.62]] as const) {
  const d = final(tint('desertTint'), k);
  const p = final(tint('plainTint'), k);
  const t = final(tint('plateauTint'), k);
  const o = final(tint('ownedTint'), k);
  console.log(`final ${label} desert`, d.map(Math.round), 'plain', p.map(Math.round),
    'plateau', t.map(Math.round), 'owned', o.map(Math.round));
  // Calm: no screaming saturation (V2.0 day sat was .77/.68/.80).
  for (const [n, c] of [['desert', d], ['plain', p], ['plateau', t]] as const)
    ok(sat(c) < 0.62, `${n} calm saturation ${label} (${sat(c).toFixed(2)})`);
  // Still clearly three different biomes.
  ok(dist(d, p) > 45, `desert/plain ${label} distance ${dist(d, p).toFixed(0)}`);
  ok(dist(d, t) > 35, `desert/plateau ${label} distance ${dist(d, t).toFixed(0)}`);
  ok(dist(p, t) > 35, `plain/plateau ${label} distance ${dist(p, t).toFixed(0)}`);
  ok(p[1] > p[0] + 8, `plain reads green ${label}`);
  ok(dist(d, o) > 18, `purchased distinct from desert ${label} (${dist(d, o).toFixed(0)})`);
}

// Soft detail: no strong ripple/speckle alpha in the sand map.
const alphas = [...sandFn.matchAll(/rgba\([^)]*,\s*([0-9.]+)\)/g)]
  .map((m) => parseFloat(m[1]));
ok(alphas.length > 0 && Math.max(...alphas) <= 0.26,
  `sand detail alpha soft (max ${Math.max(...alphas)})`);
console.log(`v21-calm-landforms ${checks}/${checks}`);
