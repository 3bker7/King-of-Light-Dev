// V3.2494 — GLB shemagh widened x1.5 alone (it read
// half the procedural scarf width at phone size) and
// the advisor stays inside the framed territory when
// expansion is asymmetric (village-join reframe).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getOwnedTerritoryBounds } from '../src/world3d/worldMath';
import { framedFrustumHeight, targetIncludingPoint }
  from '../src/world3d/framingCamera';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2494', Number(GAME_VERSION.replace('V3.', '')) >= 2494);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32494-shemagh-advisor-frame-test.ts'));

// --- GLB shemagh geometry, measured from the binary ---
const glb = readFileSync('public/models/citizen-quaternius-pruned.glb');
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
const binOff = 20 + jsonLen + 8;
const extent = (material: number) => {
  const prim = gltf.meshes[0].primitives
    .find((p: { material: number }) => p.material === material);
  const acc = gltf.accessors[prim.attributes.POSITION];
  const view = gltf.bufferViews[acc.bufferView];
  const base = binOff + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < acc.count; i++) {
    for (let a = 0; a < 3; a++) {
      const v = glb.readFloatLE(base + i * 12 + a * 4);
      if (v < min[a]) min[a] = v;
      if (v > max[a]) max[a] = v;
    }
  }
  return { min, max, w: max[0] - min[0], d: max[1] - min[1],
    h: max[2] - min[2] };
};
const shemaghMat = gltf.materials
  .findIndex((m: { name: string }) => m.name === 'Shemagh');
const shirtMat = gltf.materials
  .findIndex((m: { name: string }) => m.name === 'Shirt');
const shemagh = extent(shemaghMat);
const shirt = extent(shirtMat);
// Pre-slice shemagh: width 0.0076, depth 0.0088 (half
// the procedural scarf). x1.5 alone: 0.0114 / 0.0132.
ok('shemagh width widened x1.5', shemagh.w >= 0.0113);
ok('shemagh depth widened x1.5', shemagh.d >= 0.0131);
ok('shemagh height unchanged', Math.abs(shemagh.h - 0.0132) < 0.0002);
ok('shemagh still covers face band',
  shemagh.min[2] > 0.035 && shemagh.max[2] > 0.048);
ok('shirt geometry untouched', Math.abs(shirt.w - 0.017257) < 0.00001);

// --- Advisor inside frame on asymmetric expansion ---
// Owned cells run east only; advisor stands west of
// the palace at the old edge, outside owned bounds.
const cubes = [] as never[];
for (let col = 4; col <= 9; col++)
  cubes.push({ owner: 'player', row: 4, col } as never);
const advisor = { x: -28, z: -15 };
const plain = getOwnedTerritoryBounds(cubes);
const framed = getOwnedTerritoryBounds(cubes,
  { ...advisor, margin: 2.5 });
ok('plain bounds exclude advisor (defect)',
  Math.abs(advisor.x - plain.centerX) > plain.span / 2);
ok('framed bounds include advisor',
  Math.abs(advisor.x - framed.centerX) <= framed.span / 2 - 2.5 + 0.001 &&
  Math.abs(advisor.z - framed.centerZ) <= framed.span / 2 - 2.5 + 0.001);
// Iso projection (azimuth 45, elevation 32): advisor
// offset must fit the frustum at both phone sizes.
const project = (dx: number, dz: number) => ({
  px: (dx - dz) / Math.SQRT2,
  py: (dx + dz) / Math.SQRT2 * Math.sin(32 * Math.PI / 180),
});
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const fh = framedFrustumHeight(framed.span, w / h);
  const target = targetIncludingPoint(
    { x: framed.centerX, z: framed.centerZ }, advisor, fh, w / h);
  const p = project(advisor.x - target.x, advisor.z - target.z);
  ok(`advisor in frame ${w}x${h}`,
    Math.abs(p.px) <= fh * (w / h) / 2 &&
    Math.abs(p.py) <= fh / 2);
}
const engine = read('src/world3d/WorldEngine.ts');
ok('engine frames including advisor',
  engine.includes('advisorWorldPosition') &&
  engine.includes('margin: 2.5'));
ok('peopleAgents exposes advisor position',
  read('src/world3d/peopleAgents.ts')
    .includes('advisorWorldPosition'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
