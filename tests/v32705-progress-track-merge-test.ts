// V3.2705: static still owned 390/490 main-pass calls after the
// V3.2704 lamp trim merge (Instinct live). Every cycle producer
// carries a static ground progress TRACK ring (shared MeshBasic
// material, no shadow, never animated) beside its animated gold
// arc. Tracks must merge across building roots like the proven
// foundation/blob decals: N tracks -> 1 draw, triangles unchanged,
// shadow pass untouched, arc stays separate and live.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

let checks = 0;
const ok = (cond: boolean, msg: string) => {
  assert.ok(cond, msg);
  checks += 1;
};

const { mergeGroundDecals } = await import('../src/world3d/mergeStatic');

function ring(mat: THREE.Material, y: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(4.55, 4.82, 36);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  return mesh;
}
function triangles(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  return (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
}

const foundationMat = new THREE.MeshBasicMaterial({ transparent: true });
const blobMat = new THREE.MeshBasicMaterial({ transparent: true });
const trackMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
const arcMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });

function buildingRoot(x: number): THREE.Group {
  const root = new THREE.Group();
  root.position.x = x;
  const foundation = ring(foundationMat, 0.03);
  foundation.name = 'groundFoundation';
  foundation.renderOrder = 1;
  const blob = ring(blobMat, 0.09);
  blob.name = 'groundBlobShadow';
  blob.renderOrder = 4;
  const track = ring(trackMat, 0.08);
  track.name = 'groundProgressTrack';
  const arc = ring(arcMat, 0.1);
  root.add(foundation, blob, track, arc);
  return root;
}

const group = new THREE.Group();
group.add(buildingRoot(0), buildingRoot(10), buildingRoot(20));
const result = mergeGroundDecals(group);
const merged = group.children.filter(
  (c) => c.name === 'mergedGroundDecal') as THREE.Mesh[];
ok(merged.length === 3, `foundation+blob+track merge to 3 meshes, got ${merged.length}`);
ok(result.mergedMeshes === 3, 'result reports 3 merged meshes');
ok(result.drawsBefore === 9 && result.drawsAfter === 3,
  `9 decal draws -> 3, got ${result.drawsBefore}->${result.drawsAfter}`);

const mergedTrack = merged.find((m) => m.material === trackMat);
ok(!!mergedTrack, 'one merged progress-track mesh exists');
ok(triangles(mergedTrack!) === 216,
  `merged track keeps 3x72 triangles, got ${triangles(mergedTrack!)}`);
ok(mergedTrack!.castShadow === false && mergedTrack!.receiveShadow === false,
  'merged track casts/receives no shadow (shadow pass untouched)');
ok(mergedTrack!.frustumCulled === false,
  'merged track is never frustum-culled (no disappearance)');
ok(mergedTrack!.renderOrder === -1,
  'merged track draws under the gold arc, foundation, blob and roads');

let hiddenTracks = 0;
let visibleArcs = 0;
group.traverse((o) => {
  const mesh = o as THREE.Mesh;
  if (!mesh.isMesh) return;
  if (mesh.name === 'groundProgressTrack' && !mesh.visible) hiddenTracks += 1;
  if (mesh.material === arcMat && mesh.visible) visibleArcs += 1;
});
ok(hiddenTracks === 3, `original tracks hidden after merge, got ${hiddenTracks}`);
ok(visibleArcs === 3, `gold arcs stay separate and visible, got ${visibleArcs}`);

// Re-merge from truth: no duplicate merged meshes, same totals.
const again = mergeGroundDecals(group);
const mergedAgain = group.children.filter(
  (c) => c.name === 'mergedGroundDecal') as THREE.Mesh[];
ok(mergedAgain.length === 3, 're-merge keeps exactly 3 merged meshes');
ok(again.drawsBefore === 9 && again.drawsAfter === 3,
  're-merge totals unchanged');

// A single track never merges (no saving, original stays visible).
const single = new THREE.Group();
single.add(buildingRoot(0));
const singleResult = mergeGroundDecals(single);
ok(singleResult.mergedMeshes === 0, 'single building: nothing merges');
let singleTrackVisible = false;
single.traverse((o) => {
  if (o.name === 'groundProgressTrack' && o.visible) singleTrackVisible = true;
});
ok(singleTrackVisible, 'single track stays visible unmerged');

// Source pins: naming, raycast exclusion, building bodies untouched.
const buildingsSrc = readFileSync(
  new URL('../src/world3d/buildings.ts', import.meta.url), 'utf8');
const engineSrc = readFileSync(
  new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(buildingsSrc.includes("progressTrackMesh.name = 'groundProgressTrack'"),
  'buildings name the static track for the decal merge');
ok(engineSrc.includes("hitObject.name === 'groundProgressTrack'"),
  'building raycast excludes the merged track');
ok(engineSrc.includes("hitObject.name === 'mergedGroundDecal'"),
  'building raycast excludes merged decals explicitly');
ok(engineSrc.includes('mergeBodies: false'),
  'building body merge stays off (owner disappearance law)');

console.log(`v32705-progress-track-merge ${checks}/${checks}`);
