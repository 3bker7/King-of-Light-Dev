// V3.2717: lamp halos per lamp -> one InstancedMesh total (last
// per-lamp lamp mesh). Saves (Hv-1) main calls while glowing;
// shadow/day unchanged, positions/renderOrder/material preserved.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const { StreetLampsManager } = await import('../src/world3d/streetLamps');
const fakeCubes = (n: number): any[] => Array.from({ length: n }, (_, i) => ({
  id: i, row: Math.floor(i / 6), col: i % 6, owner: 'player',
  isRocky: false, themeId: null, secondThemeId: null,
}));
const meshesOf = (mgr: any): any[] => { const a: any[] = []; mgr.group.traverse((o: any) => { if (o.isMesh) a.push(o); }); return a; };
const tris = (m: any) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

for (const touchSafe of [true, false]) {
  const lamps: any = new (StreetLampsManager as any)(touchSafe);
  lamps.sync(fakeCubes(36), [], 45, 45);
  ok(lamps.getLampCount() === 6, '6 lamps');
  const meshes = meshesOf(lamps);
  const halo = meshes.filter((m) => m.name === 'lamp-halo-instances');
  ok(halo.length === 1, `one halo InstancedMesh total, got ${halo.length}`);
  ok(halo[0]?.isInstancedMesh, 'halo instanced type');
  ok(halo[0]?.count === 6, 'halo instance count = N');
  ok(meshes.filter((m) => m.name === 'lamp-halo').length === 0, 'no per-lamp halo meshes');
  // 6 instanced total (plinth/pole/trim/glass/pool/halo), no per-lamp mesh
  ok(meshes.length === 6, `6 meshes total, got ${meshes.length}`);
  ok(meshes.every((m) => m.isInstancedMesh), 'every lamp mesh instanced');
  ok(halo[0].renderOrder === 3, 'halo renderOrder preserved');
  ok(halo[0].frustumCulled === false, 'halo never culled as one object');
  ok(!halo[0].castShadow && !halo[0].receiveShadow, 'halo shadow flags unchanged');
  ok(tris(halo[0]) === 168 && tris(halo[0]) * halo[0].count === 6 * 168, 'halo triangles unchanged');
  ok(halo[0].material.transparent && halo[0].material.depthWrite === false, 'halo material transparency preserved');
  ok(halo[0].material.blending === 2, 'halo additive blending preserved');
  if (touchSafe) ok(meshes.every((m) => m.material?.isMeshBasicMaterial), 'touch basic materials');
  const arr = halo[0].instanceMatrix.array;
  const pos = new Set<string>();
  for (let i = 0; i < 6; i++) pos.add(`${arr[i * 16 + 12].toFixed(2)},${arr[i * 16 + 13].toFixed(2)},${arr[i * 16 + 14].toFixed(2)}`);
  ok(pos.size === 6, `6 distinct halo positions, got ${pos.size}`);
  // Exact legacy placement: identity rotation, offset (+0.24, +2.38, 0)
  // from lamp base — pixel-identical to the per-lamp meshes.
  ok(arr[0] === 1 && arr[5] === 1 && arr[10] === 1 && arr[15] === 1, 'halo instance identity rotation/scale');
  const pool = meshes.filter((m) => m.name === 'lamp-pool-instances')[0];
  const parr = pool.instanceMatrix.array;
  ok(Math.abs((arr[12] - parr[12]) - 0.24) < 1e-6, 'halo x = lamp x + 0.24 exactly');
  ok(Math.abs(arr[14] - parr[14]) < 1e-6, 'halo z = lamp z exactly');
  lamps.updateGlow(1);
  ok(halo[0].visible && Math.abs(halo[0].material.opacity - 0.30) < 1e-9, 'halo visible at night opacity');
  lamps.updateGlow(0);
  ok(!halo[0].visible && halo[0].material.opacity === 0, 'halo hidden by day');
  lamps.updateGlow(1);
  let geoDisposed = 0; halo[0].geometry.addEventListener('dispose', () => { geoDisposed += 1; });
  let instDisposed = 0; halo[0].addEventListener('dispose', () => { instDisposed += 1; });
  lamps.sync(fakeCubes(12), [], 45, 45);
  ok(lamps.getLampCount() === 2, 'resync 2 lamps');
  ok(instDisposed === 1, 'old halo instance buffer disposed on resync');
  ok(geoDisposed === 0, 'shared halo geometry alive after resync');
  const halo2 = meshesOf(lamps).filter((m) => m.name === 'lamp-halo-instances');
  ok(halo2.length === 1 && halo2[0].count === 2 && halo2[0].visible, 'new halo count/visibility after resync at night');
  lamps.updateGlow(0);
  lamps.sync(fakeCubes(36), [], 45, 45);
  const halo3 = meshesOf(lamps).filter((m) => m.name === 'lamp-halo-instances');
  ok(halo3.length === 1 && halo3[0].count === 6 && !halo3[0].visible, 'day resync keeps halo hidden');
  lamps.dispose();
  ok(geoDisposed === 1, 'manager dispose disposes shared halo geometry once');
}
const empty: any = new (StreetLampsManager as any)(true);
empty.sync(fakeCubes(5), [], 0, 0);
ok(empty.getLampCount() === 0 && meshesOf(empty).length === 0, 'N=0 no meshes');
empty.dispose();
const one: any = new (StreetLampsManager as any)(true);
one.sync(fakeCubes(6), [], 0, 0);
ok(one.getLampCount() === 1, 'N=1 one lamp');
ok(meshesOf(one).filter((m) => m.name === 'lamp-halo-instances')[0]?.count === 1, 'N=1 halo count 1');
one.dispose();
const shrink: any = new (StreetLampsManager as any)(true);
shrink.sync(fakeCubes(36), [], 45, 45);
shrink.sync(fakeCubes(5), [], 0, 0);
ok(shrink.getLampCount() === 0 && meshesOf(shrink).length === 0, 'N->0 clears all lamp meshes');
shrink.dispose();
const src = readFileSync('src/world3d/streetLamps.ts', 'utf8');
ok(!/new THREE\.Mesh\(this\.haloGeo/.test(src), 'no per-lamp halo Mesh construction in source');
console.log(`v32717-lamp-halo-instancing ${checks}/${checks}`);
