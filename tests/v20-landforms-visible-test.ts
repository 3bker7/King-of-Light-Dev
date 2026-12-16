// V2.0 dev-only: V1.9 live check 12:25 — biomes invisible, uniform
// grey-brown void around the kingdom, purchased flat/normal.
// Root causes the old guards missed: (1) they sampled the ring
// around (0,0), but the founding kingdom sits at world (45,45)
// (rows/cols 9..11), where plateau was ~7% of the visible annulus;
// (2) terrain was MeshStandardMaterial, so night PBR lighting
// washed vertex biome colours into one grey-brown. This guard
// samples the REAL kingdom annulus and requires the guaranteed-
// visible basic terrain material (same isolation as buildings /
// people / lamps) with a darkness tint, day and night.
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

// Real visible annulus around the founding kingdom centre (45,45):
// purchased block spans 30..60, camera frustum ~40-48 tall.
const seen = { desert: 0, plain: 0, plateau: 0 };
let total = 0, plateauH = -Infinity, plainMax = -Infinity;
for (let dx = -55; dx <= 55; dx += 2) for (let dz = -55; dz <= 55; dz += 2) {
  const r = Math.hypot(dx, dz); if (r < 18 || r > 50) continue;
  const x = 45 + dx, z = 45 + dz;
  const w = getLandformWeightsAt(x, z);
  const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
    : w.plain >= w.plateau ? 'plain' : 'plateau';
  seen[dom] += 1; total += 1;
  const h = getTerrainHeightAt(x, z, []);
  if (dom === 'plateau') plateauH = Math.max(plateauH, h);
  if (dom === 'plain') plainMax = Math.max(plainMax, h);
}
for (const k of ['desert', 'plain', 'plateau'] as const)
  ok(seen[k] / total > 0.18, `${k} present around kingdom (${(100 * seen[k] / total).toFixed(1)}%)`);
ok(plateauH > 3.5, `plateau silhouette elevated near kingdom (max ${plateauH.toFixed(2)})`);
ok(plainMax < 2.5, `plain low near kingdom (max ${plainMax.toFixed(2)})`);

// Purchased land flat and normal at the real founding block.
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }, { x: 45, z: 35 }]);
for (const [x, z] of [[45, 45], [48, 42], [55, 45], [45, 35], [58, 48]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

// Colour path data -> live scene: basic terrain material (vertex
// colours reach the screen unwashed), darkness tint in sky cycle.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(/terrainMaterial = new THREE\.MeshBasicMaterial/.test(engine),
  'terrain uses guaranteed-visible basic material');
ok(/terrainMaterial\.color\.copy\(this\.terrainSkinTint\)\s*\.multiplyScalar/.test(engine),
  'terrain tinted by darkness in sky cycle');
const hex = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
const tint = (name: string) => {
  const m = engine.match(new RegExp(`${name}[:=] new THREE.Color\\((?:pharaonic \\? )?0x([0-9a-fA-F]{6})`));
  assert.ok(m, `${name} found`); return hex(m[1]);
};
const textures = readFileSync('src/world3d/textures.ts', 'utf8');
const sandFn = textures.slice(textures.indexOf('createNaturalGroundTexture'));
const sandBase = sandFn.match(/fillStyle = '#([0-9a-fA-F]{6})'/);
assert.ok(sandBase, 'sand base found');
const map = hex(sandBase[1]);
// Final colour: tint x neutral map x material tint (day 1, night 0.62).
const final = (t: number[], k: number) => t.map((v, i) => v * (map[i] / 255) * k);
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const [label, k] of [['day', 1], ['night', 0.62]] as const) {
  const d = final(tint('desertTint'), k);
  const p = final(tint('plainTint'), k);
  const t = final(tint('plateauTint'), k);
  console.log(`final ${label} desert`, d.map(Math.round), 'plain', p.map(Math.round), 'plateau', t.map(Math.round));
  ok(dist(d, p) > 45, `desert/plain ${label} distance ${dist(d, p).toFixed(0)}`);
  ok(dist(d, t) > 35, `desert/plateau ${label} distance ${dist(d, t).toFixed(0)}`);
  ok(dist(p, t) > 35, `plain/plateau ${label} distance ${dist(p, t).toFixed(0)}`);
  ok(p[1] > p[0] + 8, `plain reads green ${label}`);
  ok(Math.max(...t) > 55, `plateau not near-black ${label}`);
}
console.log(`v20-landforms-visible ${checks}/${checks}`);
