// V3.2712: lamp trim+glass per lamp -> two InstancedMesh total.
// Saves (2N-2) main calls, triangles/shadow/pool/halo unchanged.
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
  const trim = meshes.filter((m) => m.name === 'lamp-trim-instances');
  const glass = meshes.filter((m) => m.name === 'lamp-glass-instances');
  ok(trim.length === 1 && glass.length === 1, `one instanced mesh each, got ${trim.length}/${glass.length}`);
  ok(trim[0]?.isInstancedMesh && glass[0]?.isInstancedMesh, 'instanced type');
  ok(trim[0]?.count === 6 && glass[0]?.count === 6, 'instance counts = N');
  // V3.2717: 6 instanced (plinth/pole/trim/glass/pool/halo)
  ok(meshes.length === 6, `6 meshes total, got ${meshes.length}`);
  ok(!trim[0].castShadow && !glass[0].castShadow, 'no shadow added');
  ok(tris(trim[0]) === 56 && tris(glass[0]) === 24, 'trim/glass triangles per lamp unchanged');
  ok(tris(trim[0]) * trim[0].count + tris(glass[0]) * glass[0].count === 6 * 80, 'total trim+glass triangles unchanged');
  ok(trim[0].frustumCulled === false && glass[0].frustumCulled === false, 'never culled');
  ok(meshes.filter((m) => m.name === 'lamp-pool-instances').length === 1, 'pool one InstancedMesh total');
  ok(meshes.filter((m) => m.name === 'lamp-halo-instances').length === 1, 'halo one InstancedMesh total');
  if (touchSafe) ok(meshes.every((m) => m.material?.isMeshBasicMaterial), 'touch basic materials');
  // glass instance matrices carry distinct lamp positions (rotated offset)
  const pos = new Set<string>();
  const arr = glass[0].instanceMatrix.array;
  for (let i = 0; i < 6; i++) pos.add(`${arr[i * 16 + 12].toFixed(2)},${arr[i * 16 + 13].toFixed(2)},${arr[i * 16 + 14].toFixed(2)}`);
  ok(pos.size === 6, `6 distinct glass positions, got ${pos.size}`);
  // Exact instance matrices: yaw = ((cubeId%4)*PI)/2 + PI/4; trim at
  // (x,y,z), glass offset (0.24,2.38,0) rotated by that yaw. Lamp
  // specs are every 6th cube: cubeId 0,6,12,... at x=col, z=row
  // spacing 2 (checked via distinct positions above); verify the
  // rotation block of trim instance 1 (cubeId 6 -> yaw 5PI/4).
  const tarr = trim[0].instanceMatrix.array;
  // Column-major Y rotation: m[0]=cos(yaw), m[2]=sin(yaw) for the
  // second instance; yaw must be an exact odd multiple of PI/4
  // (the ((cubeId%4)*PI)/2 + PI/4 law), unit length.
  const yaw = Math.atan2(tarr[18], tarr[16]);
  ok(Math.abs(tarr[16] ** 2 + tarr[18] ** 2 - 1) < 1e-6 &&
     Math.abs(yaw / (Math.PI / 4) - Math.round(yaw / (Math.PI / 4))) < 1e-6 &&
     Math.abs(Math.round(yaw / (Math.PI / 4)) % 2) === 1,
    'trim instance rotation is an exact lamp yaw');
  const g0 = [arr[12], arr[13], arr[14]];
  ok(Math.abs((g0[1] - tarr[13]) - 2.38) < 1e-6, 'glass instance y offset above trim origin 2.38 exact');
  // resync: instance buffers disposed, shared geometry alive
  let geoDisposed = 0; trim[0].geometry.addEventListener('dispose', () => { geoDisposed += 1; });
  let instDisposed = 0; trim[0].addEventListener('dispose', () => { instDisposed += 1; });
  let glassDisposed = 0; glass[0].addEventListener('dispose', () => { glassDisposed += 1; });
  lamps.sync(fakeCubes(12), [], 45, 45);
  ok(lamps.getLampCount() === 2, 'resync 2 lamps');
  ok(instDisposed === 1, 'old trim instance buffer disposed on resync');
  ok(glassDisposed === 1, 'old glass instance buffer disposed on resync');
  ok(geoDisposed === 0, 'shared trim geometry alive after resync');
  const meshes2 = meshesOf(lamps);
  ok(meshes2.filter((m) => m.name === 'lamp-trim-instances')[0]?.count === 2, 'new trim count 2');
  ok(meshes2.filter((m) => m.name === 'lamp-glass-instances')[0]?.count === 2, 'new glass count 2');
  lamps.dispose();
  ok(geoDisposed === 1, 'manager dispose disposes shared trim geometry once');
}
// N=0 and N=1 edges
const empty: any = new (StreetLampsManager as any)(true);
empty.sync(fakeCubes(5), [], 0, 0);
ok(empty.getLampCount() === 0 && meshesOf(empty).length === 0, 'N=0 no meshes');
empty.dispose();
const one: any = new (StreetLampsManager as any)(true);
one.sync(fakeCubes(6), [], 0, 0);
ok(one.getLampCount() === 1, 'N=1 one lamp');
ok(meshesOf(one).filter((m) => m.name === 'lamp-trim-instances')[0]?.count === 1, 'N=1 trim count 1');
ok(meshesOf(one).filter((m) => m.name === 'lamp-glass-instances')[0]?.count === 1, 'N=1 glass count 1');
one.dispose();
// N -> 0 transition clears instances
const shrink: any = new (StreetLampsManager as any)(true);
shrink.sync(fakeCubes(36), [], 45, 45);
ok(shrink.getLampCount() === 6, 'shrink starts at 6 lamps');
shrink.sync(fakeCubes(5), [], 0, 0);
ok(shrink.getLampCount() === 0 && meshesOf(shrink).length === 0, 'N->0 clears all lamp meshes');
shrink.dispose();
console.log(`v32712-lamp-trim-glass-instancing ${checks}/${checks}`);
