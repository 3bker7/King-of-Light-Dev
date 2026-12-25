// V3.2716: lamp ground pools per lamp -> one InstancedMesh total.
// Saves (Pv-1) main calls while glowing; shadow/day unchanged.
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
  const pool = meshes.filter((m) => m.name === 'lamp-pool-instances');
  ok(pool.length === 1, `one pool InstancedMesh total, got ${pool.length}`);
  ok(pool[0]?.isInstancedMesh, 'pool instanced type');
  ok(pool[0]?.count === 6, 'pool instance count = N');
  ok(meshes.filter((m) => m.name === 'lamp-pool').length === 0, 'no per-lamp pool meshes');
  // V3.2717: 6 instanced (plinth/pole/trim/glass/pool/halo)
  ok(meshes.length === 6, `6 meshes total, got ${meshes.length}`);
  ok(pool[0].renderOrder === 2, 'pool renderOrder preserved');
  ok(pool[0].frustumCulled === false, 'pool never culled');
  ok(!pool[0].castShadow && !pool[0].receiveShadow, 'pool shadow flags unchanged');
  ok(tris(pool[0]) === 28 && tris(pool[0]) * pool[0].count === 6 * 28, 'pool triangles unchanged');
  ok(pool[0].material.transparent && pool[0].material.depthWrite === false, 'pool material transparency preserved');
  ok(pool[0].material.blending === 2, 'pool additive blending preserved');
  ok(meshes.filter((m) => m.name === 'lamp-halo-instances').length === 1, 'halo one InstancedMesh total');
  if (touchSafe) ok(meshes.every((m) => m.material?.isMeshBasicMaterial), 'touch basic materials');
  const arr = pool[0].instanceMatrix.array;
  const pos = new Set<string>();
  for (let i = 0; i < 6; i++) pos.add(`${arr[i * 16 + 12].toFixed(2)},${arr[i * 16 + 13].toFixed(2)},${arr[i * 16 + 14].toFixed(2)}`);
  ok(pos.size === 6, `6 distinct pool positions, got ${pos.size}`);
  ok(Math.abs(arr[5]) < 1e-6 && Math.abs(arr[6] + 1) < 1e-6 && Math.abs(arr[9] - 1) < 1e-6,
    'pool instance rotation is exact ground-plane -PI/2');
  lamps.updateGlow(1);
  ok(pool[0].visible && Math.abs(pool[0].material.opacity - 0.42) < 1e-9, 'pool visible at night opacity');
  lamps.updateGlow(0);
  ok(!pool[0].visible && pool[0].material.opacity === 0, 'pool hidden by day');
  lamps.updateGlow(1);
  let geoDisposed = 0; pool[0].geometry.addEventListener('dispose', () => { geoDisposed += 1; });
  let instDisposed = 0; pool[0].addEventListener('dispose', () => { instDisposed += 1; });
  lamps.sync(fakeCubes(12), [], 45, 45);
  ok(lamps.getLampCount() === 2, 'resync 2 lamps');
  ok(instDisposed === 1, 'old pool instance buffer disposed on resync');
  ok(geoDisposed === 0, 'shared pool geometry alive after resync');
  const pool2 = meshesOf(lamps).filter((m) => m.name === 'lamp-pool-instances');
  ok(pool2.length === 1 && pool2[0].count === 2 && pool2[0].visible, 'new pool count/visibility after resync');
  lamps.dispose();
  ok(geoDisposed === 1, 'manager dispose disposes shared pool geometry once');
}
const empty: any = new (StreetLampsManager as any)(true);
empty.sync(fakeCubes(5), [], 0, 0);
ok(empty.getLampCount() === 0 && meshesOf(empty).length === 0, 'N=0 no meshes');
empty.dispose();
const one: any = new (StreetLampsManager as any)(true);
one.sync(fakeCubes(6), [], 0, 0);
ok(one.getLampCount() === 1, 'N=1 one lamp');
ok(meshesOf(one).filter((m) => m.name === 'lamp-pool-instances')[0]?.count === 1, 'N=1 pool count 1');
one.dispose();
const shrink: any = new (StreetLampsManager as any)(true);
shrink.sync(fakeCubes(36), [], 45, 45);
shrink.sync(fakeCubes(5), [], 0, 0);
ok(shrink.getLampCount() === 0 && meshesOf(shrink).length === 0, 'N->0 clears all lamp meshes');
shrink.dispose();
const src = readFileSync('src/world3d/streetLamps.ts', 'utf8');
ok(!/new THREE\.Mesh\(this\.poolGeo/.test(src), 'no per-lamp pool Mesh construction in source');
console.log(`v32716-lamp-pool-instancing ${checks}/${checks}`);
