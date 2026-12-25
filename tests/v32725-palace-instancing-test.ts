// V3.2725: palace-only instancing of exactly identical static parts.
// Base palace measured headless: 125 body meshes, 80 exact
// geometry+material instances in 22 groups -> 67 body meshes (-58
// main and -58 shadow casters), triangles unchanged. Pharaonic:
// 101 -> 64 (-37). No mergeBodies, no cross-building merge, cloth
// and transparent god-ray/glow parts stay live originals.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const grad = { addColorStop() {} };
const ctx: any = new Proxy(
  {},
  {
    get: (_t, p) =>
      p === 'createLinearGradient' || p === 'createRadialGradient'
        ? () => grad
        : p === 'measureText'
          ? () => ({ width: 10 })
          : () => {},
    set: () => true,
  }
);
(globalThis as any).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }),
};

const THREE = await import('three');
const {
  createBuildingLibrary,
  createBuildingVisual,
  applyUnstaffedVisual,
  disposeBuildingVisual,
} = await import('../src/world3d/buildings');

let checks = 0;
const ok = (cond: boolean, msg: string) => {
  assert.ok(cond, msg);
  checks += 1;
};

function bodyMeshes(handle: any): any[] {
  const meshes: any[] = [];
  handle.bodyGroup.traverse((o: any) => {
    if (o.isMesh) meshes.push(o);
  });
  return meshes;
}
function triangles(meshes: any[]): number {
  return meshes.reduce((sum, mesh) => {
    const geo = mesh.geometry;
    const per = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    return sum + per * (mesh.isInstancedMesh ? mesh.count : 1);
  }, 0);
}

const tex = new THREE.CanvasTexture({ width: 4, height: 4 } as any);
const cases = [
  { pkg: 'base', before: 125, after: 67, groups: 22, instances: 80, castBefore: 109, tris: 6209, cloth: 4 },
  { pkg: 'pharaonic', before: 101, after: 64, groups: 19, instances: 56, castBefore: 85, tris: 4891, cloth: 2 },
] as const;

for (const c of cases) {
  const lib = createBuildingLibrary(tex, tex);
  const h = createBuildingVisual(lib, 'k', 1, 0, 'palace', false, c.pkg, {
    mergeBodies: false,
  });
  const meshes = bodyMeshes(h);
  const instanced = meshes.filter((m) => m.isInstancedMesh);
  ok(meshes.length === c.after,
    `${c.pkg} palace body ${c.before}->${c.after}, got ${meshes.length}`);
  ok(instanced.length === c.groups,
    `${c.pkg} palace ${c.groups} instanced groups, got ${instanced.length}`);
  ok(instanced.reduce((s, m) => s + m.count, 0) === c.instances,
    `${c.pkg} palace ${c.instances} instances`);
  ok(meshes.filter((m) => m.castShadow).length === c.castBefore - (c.before - c.after),
    `${c.pkg} palace shadow casters save ${c.before - c.after}`);
  ok(triangles(meshes) === c.tris,
    `${c.pkg} palace triangles unchanged ${c.tris}, got ${triangles(meshes)}`);
  ok(instanced.every((m) => m.name === 'palaceInstancedParts'),
    `${c.pkg} instanced parts named for raycast/dispose truth`);
  ok(instanced.every((m) => m.frustumCulled === false && m.matrixAutoUpdate === true),
    `${c.pkg} instanced parts live matrix, never culled`);
  ok(instanced.every((m) => !m.material.transparent && m.renderOrder === 0),
    `${c.pkg} instanced parts opaque renderOrder 0`);
  ok(h.clothWaves.length === c.cloth && h.clothWaves.every((w: any) => !w.mesh.isInstancedMesh),
    `${c.pkg} cloth banners stay live originals`);
  ok(meshes.filter((m) => m.material.transparent).length === 15,
    `${c.pkg} transparent beams/glow stay originals`);
  ok(!meshes.some((m) => m.name === 'mergedStatic' || m.name === 'mergedVertexColored'),
    `${c.pkg} palace never body-merged`);

  // Tap truth: an instanced part raycasts and resolves to the plot.
  h.root.position.set(10, 0, 20);
  h.root.updateMatrixWorld(true);
  const firstMatrix = new THREE.Matrix4();
  instanced[0].getMatrixAt(0, firstMatrix);
  const firstPos = new THREE.Vector3().setFromMatrixPosition(firstMatrix);
  const raycaster = new THREE.Raycaster(
    new THREE.Vector3(10 + firstPos.x, 30, 20 + firstPos.z),
    new THREE.Vector3(0, -1, 0)
  );
  const hits = raycaster.intersectObjects([h.root], true);
  ok(hits.some((hit: any) => hit.object.isInstancedMesh),
    `${c.pkg} instanced palace part is raycastable`);
  ok(h.root.userData.cubeId === 1, `${c.pkg} palace root keeps cubeId`);

  // Unstaffed grey + restore must survive instancing.
  const beforeGrey = instanced[0].material;
  applyUnstaffedVisual(h, lib, true, false);
  ok(instanced[0].material !== beforeGrey,
    `${c.pkg} unstaffed grey reaches instanced parts`);
  applyUnstaffedVisual(h, lib, false, false);
  ok(instanced[0].material === beforeGrey,
    `${c.pkg} staffed restore returns instanced material`);

  // Dispose releases every instance buffer exactly through the handle.
  let disposed = 0;
  for (const mesh of instanced) {
    const original = mesh.dispose.bind(mesh);
    mesh.dispose = () => { disposed += 1; original(); };
  }
  disposeBuildingVisual(h, lib);
  ok(disposed === c.groups,
    `${c.pkg} dispose releases ${c.groups} instance buffers, got ${disposed}`);
}

// Touch path: instancing happens before touchSafe material conversion,
// so opaque instanced parts still use the guaranteed-visible basic path.
{
  const lib = createBuildingLibrary(tex, tex, { touchSafe: true });
  const h = createBuildingVisual(lib, 'k', 1, 0, 'palace', false, 'base', {
    mergeBodies: false,
    touchSafe: true,
  });
  const meshes = bodyMeshes(h);
  const instanced = meshes.filter((m) => m.isInstancedMesh);
  ok(meshes.length === 67 && instanced.length === 22,
    'touch palace instanced 125->67 in 22 groups');
  ok(instanced.every((m) => m.material.isMeshBasicMaterial),
    'touch instanced opaque parts use basic material');
  ok(instanced.every((m) => m.frustumCulled === false && m.matrixAutoUpdate === true),
    'touch instanced parts live matrix, never culled');
}

// Non-palace buildings are untouched by the palace-only path.
{
  const lib = createBuildingLibrary(tex, tex);
  const h = createBuildingVisual(lib, 'k', 1, 0, 'house', false, 'base', {
    mergeBodies: false,
  });
  ok(!bodyMeshes(h).some((m) => m.name === 'palaceInstancedParts'),
    'house has no palace instancing');
}

const buildingsSrc = readFileSync('src/world3d/buildings.ts', 'utf8');
const mergeSrc = readFileSync('src/world3d/mergeStatic.ts', 'utf8');
const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(mergeSrc.includes('export function instanceIdenticalBuildingParts'),
  'instancing helper exists');
ok(buildingsSrc.includes("themeId === 'palace'"),
  'instancing is palace-only');
ok(buildingsSrc.includes('instanceIdenticalBuildingParts(bodyGroup'),
  'palace body instanced in createBuildingVisual');
ok(buildingsSrc.includes('(mesh as THREE.InstancedMesh).dispose()'),
  'dispose releases instance buffers');
ok(guardSrc.includes("GAME_VERSION = 'V3.2726'"), 'version V3.2726');

console.log(`v32725 palace instancing: ${checks}/${checks}`);
