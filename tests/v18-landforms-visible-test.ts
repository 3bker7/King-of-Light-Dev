// V1.8 dev-only: V1.7 night check showed land around kingdom dark,
// empty, near-uniform — no distinct desert/plains/plateaus. The three
// biomes must be visibly present in the ring the camera actually sees
// (35..95 units), day and night; purchased land flat and normal.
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

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V2.6 (got ${GAME_VERSION})`);
ok(TERRAIN_SEGMENTS <= 144, `terrain mesh not heavier (segments ${TERRAIN_SEGMENTS})`);

// Dominant-biome share in the visible ring around the kingdom.
const seen = { desert: 0, plain: 0, plateau: 0 };
let total = 0, decisive = 0, plateauH = -Infinity, plainMax = -Infinity;
for (let x = -95; x <= 95; x += 2.5) {
  for (let z = -95; z <= 95; z += 2.5) {
    const r = Math.hypot(x, z);
    if (r < 35 || r > 95) continue;
    const w = getLandformWeightsAt(x, z);
    ok(Math.abs(w.desert + w.plain + w.plateau - 1) < 1e-6, 'weights sum to 1');
    const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
      : w.plain >= w.plateau ? 'plain' : 'plateau';
    if (Math.max(w.desert, w.plain, w.plateau) > 0.55) decisive += 1;
    seen[dom] += 1; total += 1;
    const h = getTerrainHeightAt(x, z, []);
    if (dom === 'plateau') plateauH = Math.max(plateauH, h);
    if (dom === 'plain') plainMax = Math.max(plainMax, h);
  }
}
for (const k of ['desert', 'plain', 'plateau'] as const) {
  ok(seen[k] / total > 0.15, `${k} visibly present in ring (${(100 * seen[k] / total).toFixed(1)}%)`);
}
ok(decisive / total > 0.7, `decisive dominance most of ring (${(100*decisive/total).toFixed(1)}%)`);
ok(plateauH > 3, `plateau elevated in ring (max ${plateauH.toFixed(2)})`);
ok(plainMax < 2.5, `plain low in ring (max ${plainMax.toFixed(2)})`);

// Purchased land flat and normal.
setOwnedCoordsForTerrain([{ x: 0, z: 0 }, { x: 10, z: 0 }]);
for (const [x, z] of [[0, 0], [3, -3], [-4, 4], [10, 0], [13, 3]] as const) {
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
}
setOwnedCoordsForTerrain([]);

// Tint separation strong enough to read at night: parse engine tints,
// require pairwise colour distance and a green-dominant plain.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const tint = (name: string) => {
  const m = engine.match(new RegExp(`${name}[:=] new THREE.Color\\((?:pharaonic \\? )?0x([0-9a-fA-F]{6})`));
  assert.ok(m, `${name} found`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const d = tint('desertTint'), p = tint('plainTint'), t = tint('plateauTint');
const dist = (a: number[], b: number[]) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
ok(dist(d, p) > 70, `desert/plain tint distance ${dist(d,p).toFixed(0)}`);
ok(dist(d, t) > 55, `desert/plateau tint distance ${dist(d,t).toFixed(0)}`);
ok(dist(p, t) > 55, `plain/plateau tint distance ${dist(p,t).toFixed(0)}`);
ok(p[1] > p[0], 'plain reads green');
ok(/ownedTint/.test(engine), 'purchased land keeps normal tint');

console.log(`v18-landforms-visible ${checks}/${checks}`);
