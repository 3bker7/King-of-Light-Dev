// V1.9 dev-only: V1.8 night check — biomes invisible, surroundings a
// uniform dark void, purchased flat/normal. Root cause class: tests
// asserted tint presence, but the live colour is vertexTint x sandMap
// (a brown map multiplies green/red biomes toward black) then night
// light then fog. This guard simulates that final colour.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  getLandformWeightsAt, getTerrainHeightAt, setOwnedCoordsForTerrain,
  TERRAIN_SEGMENTS,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V2.6 (got ${GAME_VERSION})`);
ok(TERRAIN_SEGMENTS <= 144, 'terrain mesh not heavier');

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const textures = readFileSync('src/world3d/textures.ts', 'utf8');
const hex = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
const tint = (name: string) => {
  const m = engine.match(new RegExp(`${name}[:=] new THREE.Color\\((?:pharaonic \\? )?0x([0-9a-fA-F]{6})`));
  assert.ok(m, `${name} found`); return hex(m[1]);
};
// Sand map base colour (multiplies every vertex colour in the shader).
const sandFn = textures.slice(textures.indexOf('createNaturalGroundTexture'));
const sandBase = sandFn.match(/fillStyle = '#([0-9a-fA-F]{6})'/);
assert.ok(sandBase, 'sand base found');
const map = hex(sandBase[1]);
const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const srgb = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
// Final night colour at far-ring depth: tint x map, night light ~0.8,
// then fog blend toward night fog 0x3d4148 at depth 230.
const fogM = engine.match(/new THREE.Fog\(HORIZON_COLOR, (\d+), (\d+)\)/);
assert.ok(fogM, 'fog range found');
const fogNear = +fogM[1], fogFar = +fogM[2];
const fogT = Math.min(1, Math.max(0, (230 - fogNear) / (fogFar - fogNear)));
const nightFog = hex('3d4148').map(lin);
const finalNight = (t: number[]) => t.map((v, i) => {
  const lit = lin(v) * lin(map[i]) * 0.8;
  return srgb(lit * (1 - fogT) + nightFog[i] * fogT);
});
const d = finalNight(tint('desertTint'));
const p = finalNight(tint('plainTint'));
const t = finalNight(tint('plateauTint'));
const dist = (a: number[], b: number[]) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
console.log('final night desert', d.map(Math.round), 'plain', p.map(Math.round), 'plateau', t.map(Math.round), 'fogT', fogT.toFixed(2));
ok(dist(d, p) > 55, `desert/plain final night distance ${dist(d,p).toFixed(0)}`);
ok(dist(d, t) > 45, `desert/plateau final night distance ${dist(d,t).toFixed(0)}`);
ok(dist(p, t) > 45, `plain/plateau final night distance ${dist(p,t).toFixed(0)}`);
ok(p[1] > p[0] + 12, 'plain still reads green at night after map+fog');
ok(Math.max(...t) > 55, 'plateau not near-black at night');
ok(fogNear >= 200, `fog starts beyond surrounding ring (near ${fogNear})`);

// Biomes present + plateau silhouette in visible ring; purchased flat.
const seen = { desert: 0, plain: 0, plateau: 0 };
let total = 0, plateauH = -Infinity, plainMax = -Infinity;
for (let x = -95; x <= 95; x += 2.5) for (let z = -95; z <= 95; z += 2.5) {
  const r = Math.hypot(x, z); if (r < 35 || r > 95) continue;
  const w = getLandformWeightsAt(x, z);
  const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'desert'
    : w.plain >= w.plateau ? 'plain' : 'plateau';
  seen[dom] += 1; total += 1;
  const h = getTerrainHeightAt(x, z, []);
  if (dom === 'plateau') plateauH = Math.max(plateauH, h);
  if (dom === 'plain') plainMax = Math.max(plainMax, h);
}
for (const k of ['desert', 'plain', 'plateau'] as const)
  ok(seen[k] / total > 0.15, `${k} present in ring (${(100*seen[k]/total).toFixed(1)}%)`);
ok(plateauH > 4, `plateau silhouette elevated (max ${plateauH.toFixed(2)})`);
ok(plainMax < 2.5, `plain low (max ${plainMax.toFixed(2)})`);
setOwnedCoordsForTerrain([{ x: 0, z: 0 }, { x: 10, z: 0 }]);
for (const [x, z] of [[0,0],[3,-3],[-4,4],[10,0],[13,3]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);
console.log(`v19-landforms-live ${checks}/${checks}`);
