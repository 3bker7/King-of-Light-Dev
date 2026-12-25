// V3.2718: gold progress arcs merge into one preallocated mesh.
// 9 producers measured live (V3.2705 delta) each drew their own
// gold arc: N arcs -> 1 draw, expected -8 main, shadow untouched,
// triangles unchanged. Bucket changes rewrite the merged buffers
// in place (no per-bucket geometry alloc/dispose).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

let checks = 0;
const ok = (cond: boolean, msg: string) => {
  assert.ok(cond, msg);
  checks += 1;
};

const mergeStatic = await import('../src/world3d/mergeStatic');
ok(typeof (mergeStatic as any).mergeProgressArcs === 'function',
  'mergeProgressArcs exists');
const mergeProgressArcs = (mergeStatic as any).mergeProgressArcs;

const arcMat = new THREE.MeshBasicMaterial({
  transparent: true, opacity: 0.88, depthWrite: false,
  side: THREE.DoubleSide,
});

function arcGeo(bucket: number): THREE.RingGeometry {
  const theta = Math.max(0.02, (bucket / 36) * Math.PI * 2);
  const geo = new THREE.RingGeometry(
    4.55, 4.82, Math.max(4, bucket + 2), 1, Math.PI / 2, theta);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
function producer(x: number, bucket: number): THREE.Group {
  const root = new THREE.Group();
  root.position.x = x;
  const arc = new THREE.Mesh(arcGeo(bucket), arcMat);
  arc.name = 'groundProgressArc';
  arc.position.y = 0.1;
  root.add(arc);
  return root;
}
function triCount(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  const count = geo.drawRange.count === Infinity
    ? (geo.index ? geo.index.count : geo.attributes.position.count)
    : geo.drawRange.count;
  return count / 3;
}

const group = new THREE.Group();
const buckets = [0, 6, 12, 18, 24, 30, 36, 9, 27];
buckets.forEach((b, i) => group.add(producer(i * 10, b)));
const result = mergeProgressArcs(group);
const merged = group.children.filter(
  (c: THREE.Object3D) => c.name === 'mergedProgressArc') as THREE.Mesh[];
ok(merged.length === 1, `9 arcs -> 1 merged mesh, got ${merged.length}`);
ok(result.drawsBefore === 9 && result.drawsAfter === 1,
  `draws 9->1, got ${result.drawsBefore}->${result.drawsAfter}`);
const expectedTris = buckets.reduce(
  (s, b) => s + Math.max(4, b + 2) * 2, 0);
ok(triCount(merged[0]) === expectedTris,
  `triangles unchanged ${expectedTris}, got ${triCount(merged[0])}`);
ok(merged[0].renderOrder === 0, 'merged arc keeps arc renderOrder 0');
ok(merged[0].frustumCulled === false, 'merged arc never frustum-culled');
ok(merged[0].castShadow === false && merged[0].receiveShadow === false,
  'merged arc casts/receives no shadow');
ok(merged[0].material === arcMat, 'merged arc uses shared gold material');
let hidden = 0;
group.traverse((o: THREE.Object3D) => {
  if (o.name === 'groundProgressArc' && !o.visible) hidden += 1;
});
ok(hidden === 9, `all 9 original arcs hidden, got ${hidden}`);

// Bucket change rewrites in place: same mesh, same geometry object.
const geoBefore = merged[0].geometry;
const first = group.children[0].children[0] as THREE.Mesh;
first.geometry.dispose();
first.geometry = arcGeo(36);
mergeProgressArcs(group);
const merged2 = group.children.filter(
  (c: THREE.Object3D) => c.name === 'mergedProgressArc') as THREE.Mesh[];
ok(merged2.length === 1 && merged2[0] === merged[0],
  'bucket rewrite reuses the same merged mesh');
ok(merged2[0].geometry === geoBefore,
  'bucket rewrite reuses preallocated geometry (no alloc/dispose)');
const expectedTris2 = expectedTris - Math.max(4, 0 + 2) * 2 + 38 * 2;
ok(triCount(merged2[0]) === expectedTris2,
  `triangles follow bucket ${expectedTris2}, got ${triCount(merged2[0])}`);

// Demolish down to one producer: merged removed, original restored.
while (group.children.length > 2) {
  const child = group.children.find(
    (c: THREE.Object3D) => c.name !== 'mergedProgressArc')!;
  group.remove(child);
}
const single = mergeProgressArcs(group);
ok(group.children.filter(
  (c: THREE.Object3D) => c.name === 'mergedProgressArc').length === 0,
  'single producer: no merged mesh');
ok(single.drawsBefore === 1 && single.drawsAfter === 1,
  'single producer draws 1->1');
let visibleOriginal = 0;
group.traverse((o: THREE.Object3D) => {
  if (o.name === 'groundProgressArc' && o.visible) visibleOriginal += 1;
});
ok(visibleOriginal === 1, 'single original arc visible again');

// Zero producers: no merged mesh, no crash.
const empty = new THREE.Group();
const zero = mergeProgressArcs(empty);
ok(zero.drawsBefore === 0 && zero.drawsAfter === 0, 'zero producers 0->0');

// Source pins.
const buildingsSrc = readFileSync('src/world3d/buildings.ts', 'utf8');
const engineSrc = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(buildingsSrc.includes("progressArcMesh.name = 'groundProgressArc'"),
  'arc named for merge');
ok(engineSrc.includes('mergeProgressArcs(this.buildingsGroup)'),
  'engine merges arcs');
ok(engineSrc.includes('lastProgressBucket'),
  'arc signature includes bucket (no frozen arc)');
ok(engineSrc.includes("hitObject.name === 'mergedProgressArc'"),
  'merged arc excluded from building raycast');

console.log(`v32718 progress arc merge: ${checks}/${checks}`);
