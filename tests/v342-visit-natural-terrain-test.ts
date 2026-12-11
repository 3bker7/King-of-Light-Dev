// V3.42: V3.41 sim — Mohamed's buildings/skins/people complete,
// but his terrain was a pale flat diamond slab floating over fog,
// no grass/trees/roads/water, and a huge flagpole/name sign
// extending past the slab. Root cause: neighbour patch used a
// bare MeshBasicMaterial({vertexColors, fog:false}) — no natural
// ground atlas, no biome shader, no fog — with capped relief and
// a hard square edge meeting nothing; sign sprite was 15u wide
// with depthTest:false on a 16u pole.
import { readFileSync } from 'node:fs';
import {
  neighbourPatchEdgeBlend,
  neighbourPatchHeightAt,
  neighbourTerrainHeightAt,
} from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const owned = [{ x: 45, z: 45 }, { x: 55, z: 45 }, { x: 45, z: 35 }, { x: 55, z: 35 }];
// Inside his kingdom: fully his terrain, flat at his buildings.
ok(neighbourPatchEdgeBlend(0, 0) === 1, 'patch centre fully his terrain');
ok(neighbourPatchEdgeBlend(60, -60) === 1, 'inside 68u fully his terrain');
ok(Math.abs(neighbourPatchHeightAt(0, 0, owned, 3.3)) < 0.1,
  'his capital stays flat (surrounding height ignored inside)');
// At the patch border: exactly the surrounding world height, so
// the patch meets the ground with no floating edge / visible rim.
for (const [px, pz] of [[92.5, 0], [-92.5, 40], [30, 92.5], [92.5, 92.5]] as const) {
  ok(neighbourPatchEdgeBlend(px, pz) === 0, `border (${px},${pz}) fully surrounding terrain`);
  ok(Math.abs(neighbourPatchHeightAt(px, pz, owned, 2.7) - 2.66) < 1e-9,
    `border height meets surrounding ground (${px},${pz})`);
}
// Blend is gradual, never a cliff: sample the east rim.
let prev = neighbourPatchHeightAt(60, 0, owned, 3.0);
let maxStep = 0;
for (let px = 61; px <= 92.5; px += 1) {
  const h = neighbourPatchHeightAt(px, 0, owned, 3.0);
  maxStep = Math.max(maxStep, Math.abs(h - prev));
  prev = h;
}
ok(maxStep < 0.35, `rim blends gradually, no cliff (max step ${maxStep.toFixed(3)}/u)`);
// His relief still exists away from owned land (not a flat slab).
let reliefMax = 0;
for (let x = -40; x <= 130; x += 3) for (let z = -40; z <= 130; z += 3) {
  reliefMax = Math.max(reliefMax, neighbourTerrainHeightAt(x, z, owned));
}
ok(reliefMax > 0.4, `his terrain has real relief away from buildings (${reliefMax.toFixed(2)})`);

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const neighbourBlock = engine.slice(engine.indexOf('private syncNeighbourKingdoms'), engine.indexOf('private updateNeighbourPeople'));
ok(neighbourBlock.includes('makeTerrainMaterial(n.patternIndex'),
  'neighbour terrain uses same natural atlas/biome material as mine, his pattern');
ok(neighbourBlock.includes("'aBiome'"), 'neighbour terrain carries biome weights like mine');
ok(neighbourBlock.includes('terrainWorldUv(wx, wz)'), 'neighbour terrain world-space UV like mine');
ok(!neighbourBlock.includes('vertexColors: true, fog: false'),
  'no bare fog-exempt slab material for neighbour terrain');
ok(neighbourBlock.includes('neighbourPatchHeightAt'), 'patch height blends into surrounding ground');
ok(neighbourBlock.includes('wildernessColourAt'), 'neighbour colours from same wilderness colour field');
ok(neighbourBlock.includes('InstancedMesh'), 'his terrain has instanced trees/rocks/scrub props');
ok(engine.includes('sprite.scale.set(9, 2.25, 1)'), 'name sign reduced to 9u wide');
ok(!engine.includes('depthTest: false })\n  );\n  sprite.scale.set(15'),
  'name sign no longer depth-exempt huge sprite');
ok(neighbourBlock.includes('CylinderGeometry(0.14, 0.14, 9, 6)'),
  'flagpole reduced to 9u');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.42'"), 'version stamped V3.42');

console.log(`v342: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
