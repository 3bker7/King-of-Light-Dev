// V3.2704: static owned 390/489 main-pass calls at V3.2702.
// Each street lamp issued six post meshes; collar+bracket+cap share
// poleMat and cast no shadow, so they must merge into one draw per
// lamp without changing triangles, materials, glass, pool, halo, or
// the two shadow-casting parts (plinth + pole).
import assert from 'node:assert/strict';

let checks = 0;
const ok = (cond: boolean, msg: string) => {
  assert.ok(cond, msg);
  checks += 1;
};

const { StreetLampsManager } = await import('../src/world3d/streetLamps');

function fakeCubes(count: number): any[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    row: Math.floor(i / 6),
    col: i % 6,
    owner: 'player',
    isRocky: false,
    themeId: null,
    secondThemeId: null,
  }));
}

function meshesOf(manager: any): any[] {
  const meshes: any[] = [];
  manager.group.traverse((o: any) => {
    if (o.isMesh) meshes.push(o);
  });
  return meshes;
}

function triangles(mesh: any): number {
  const geo = mesh.geometry;
  return (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
}

for (const touchSafe of [true, false]) {
  const lamps: any = new (StreetLampsManager as any)(touchSafe);
  lamps.sync(fakeCubes(36), [], 45, 45);
  ok(lamps.getLampCount() === 6, `36 owned lands -> 6 lamps (touch=${touchSafe})`);

  const meshes = meshesOf(lamps);
  // V3.2717: plinth+pole+trim+glass+pool+halo are six
  // InstancedMesh total; no per-lamp mesh remains.
  ok(meshes.length === 6, `6 lamps -> 6 meshes, got ${meshes.length} (touch=${touchSafe})`);
  ok(
    meshes.filter((m) => m.name === 'lamp-trim-instances').length === 1,
    `one merged pole-trim InstancedMesh total (touch=${touchSafe})`
  );
  ok(
    meshes
      .filter((m) => m.name === 'lamp-trim-instances')
      .every((m) => m.count === 6 && triangles(m) === 56 && !m.castShadow && m.frustumCulled === false),
    `merged trim keeps 56 triangles/lamp, no shadow cast, never culled (touch=${touchSafe})`
  );
  ok(
    meshes.filter((m) => m.castShadow).length === 2,
    `plinth+pole instanced casters (touch=${touchSafe})`
  );
  ok(
    meshes
      .filter((m) => m.castShadow)
      .reduce((sum, m) => sum + triangles(m) * (m.count ?? 1), 0) === 6 * 56,
    `shadow triangles unchanged at 56/lamp (touch=${touchSafe})`
  );
  ok(meshes.filter((m) => m.name === 'lamp-glass-instances').length === 1, 'glass one InstancedMesh total');
  ok(meshes.filter((m) => m.name === 'lamp-pool-instances').length === 1, 'pool one InstancedMesh total');
  ok(meshes.filter((m) => m.name === 'lamp-halo-instances').length === 1, 'halo one InstancedMesh total');
  if (touchSafe) {
    ok(
      meshes.every((m) => m.material?.isMeshBasicMaterial),
      'touch lamp meshes all basic material'
    );
  }

  // Trim geometry is built once and shared by every lamp: resync
  // must not dispose it, manager dispose must dispose it once.
  const merged = meshes.filter((m) => m.name === 'lamp-trim-instances');
  ok(merged.length === 1, 'trim geometry in one shared InstancedMesh');
  let disposed = 0;
  merged[0].geometry.addEventListener('dispose', () => { disposed += 1; });
  lamps.sync(fakeCubes(12), [], 45, 45);
  ok(lamps.getLampCount() === 2, '12 owned lands -> 2 lamps after resync');
  ok(disposed === 0, 'resync keeps shared trim geometry alive');
  lamps.dispose();
  ok(disposed === 1, `manager dispose disposed shared trim once, got ${disposed}`);
}

console.log(`v32704-lamp-post-merge ${checks}/${checks}`);
