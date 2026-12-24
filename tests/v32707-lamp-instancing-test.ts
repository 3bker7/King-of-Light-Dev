// V3.2707: plinth+pole per lamp -> two InstancedMesh total.
// Saves (2N-2) main and shadow calls, triangles unchanged.
import assert from 'node:assert/strict';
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
  const plinth = meshes.filter((m) => m.name === 'lamp-plinth-instances');
  const pole = meshes.filter((m) => m.name === 'lamp-pole-instances');
  ok(plinth.length === 1 && pole.length === 1, `one instanced mesh each, got ${plinth.length}/${pole.length}`);
  ok(plinth[0]?.isInstancedMesh && pole[0]?.isInstancedMesh, 'instanced type');
  ok(plinth[0]?.count === 6 && pole[0]?.count === 6, 'instance counts = N');
  // V3.2712: 4 instanced + 6 pool + 6 halo
  ok(meshes.length === 16, `16 meshes total, got ${meshes.length}`);
  ok(plinth[0].castShadow && plinth[0].receiveShadow && pole[0].castShadow, 'shadow flags preserved');
  ok(plinth[0].frustumCulled === false && pole[0].frustumCulled === false, 'never culled');
  ok(tris(plinth[0]) * 6 + tris(pole[0]) * 6 === 6 * 56, 'shadow triangles 56/lamp unchanged');
  ok(meshes.filter((m) => m.name === 'lamp-trim-instances').length === 1, 'trim one InstancedMesh total');
  ok(meshes.filter((m) => m.name === 'lamp-glass-instances').length === 1, 'glass one InstancedMesh total');
  if (touchSafe) ok(meshes.every((m) => m.material?.isMeshBasicMaterial), 'touch basic materials');
  // instance matrices carry distinct lamp positions
  const pos = new Set<string>();
  const arr = plinth[0].instanceMatrix.array;
  for (let i = 0; i < 6; i++) pos.add(`${arr[i * 16 + 12].toFixed(2)},${arr[i * 16 + 14].toFixed(2)}`);
  ok(pos.size === 6, `6 distinct instance positions, got ${pos.size}`);
  // resync: instance buffers disposed, shared geometry alive
  let geoDisposed = 0; plinth[0].geometry.addEventListener('dispose', () => { geoDisposed += 1; });
  let instDisposed = 0; plinth[0].addEventListener('dispose', () => { instDisposed += 1; });
  lamps.sync(fakeCubes(12), [], 45, 45);
  ok(lamps.getLampCount() === 2, 'resync 2 lamps');
  ok(instDisposed === 1, 'old instance buffer disposed on resync');
  ok(geoDisposed === 0, 'shared plinth geometry alive after resync');
  const meshes2 = meshesOf(lamps);
  ok(meshes2.filter((m) => m.name === 'lamp-plinth-instances')[0]?.count === 2, 'new count 2');
  lamps.dispose();
  ok(geoDisposed === 1, 'manager dispose disposes shared geometry once');
}
// N=0 and N=1 edges
const empty: any = new (StreetLampsManager as any)(true);
empty.sync(fakeCubes(5), [], 0, 0);
ok(empty.getLampCount() === 0 && meshesOf(empty).length === 0, 'N=0 no meshes');
empty.dispose();
const one: any = new (StreetLampsManager as any)(true);
one.sync(fakeCubes(6), [], 0, 0);
ok(one.getLampCount() === 1, 'N=1 one lamp');
ok(meshesOf(one).filter((m) => m.name === 'lamp-plinth-instances')[0]?.count === 1, 'N=1 instance count 1');
one.dispose();
console.log(`v32707-lamp-instancing ${checks}/${checks}`);
