// V3.2700 — smoothness diagnostic only: attribute every
// actual draw in the main presented frame to one scene
// group (terrain/horizon/water, buildings/roads/static,
// population/moving, effects, unclassified), separately
// for shadow and non-shadow frames. Instinct proved the
// remaining culprit is base GPU (~100ms nonShadow) while
// sim ~1ms and render CPU ~5ms; drawCalls alone cannot
// name which scene group owns the work. This slice adds
// measurement only: no visual, quality, DPR, shadow,
// simulation, economy, save, or player-text change, and
// no GPU fix is stacked before the V3.2699 revert A/B.
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { FramePacingRecorder } from '../src/game/framePacing';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2700', num(GAME_VERSION) >= 2700,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32700-scene-draw-attribution-test.ts'"));

const modulePath = 'src/world3d/sceneDrawAttribution.ts';
ok('attribution module exists', existsSync(modulePath));
const mod: any = existsSync(modulePath)
  ? await import('../src/world3d/sceneDrawAttribution')
  : {};
ok('attribution API exported',
  typeof mod.tagSceneDrawGroup === 'function' &&
  typeof mod.sceneDrawGroupOf === 'function' &&
  typeof mod.SceneDrawAttribution === 'function' &&
  typeof mod.actualDrawTriangles === 'function');

if (mod.SceneDrawAttribution) {
  const terrainRoot = new THREE.Group();
  mod.tagSceneDrawGroup(terrainRoot, 'terrain');
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2, 1, 1),
    [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()]);
  terrain.geometry.clearGroups();
  terrain.geometry.addGroup(0, 3, 0);
  terrain.geometry.addGroup(3, 3, 1);
  terrainRoot.add(terrain);

  const staticRoot = new THREE.Group();
  mod.tagSceneDrawGroup(staticRoot, 'static');
  const instanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(), 4);
  staticRoot.add(instanced);

  const populationRoot = new THREE.Group();
  mod.tagSceneDrawGroup(populationRoot, 'population');
  const person = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial());
  const nestedStatic = new THREE.Group();
  mod.tagSceneDrawGroup(nestedStatic, 'static');
  const carriedStatic = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial());
  nestedStatic.add(carriedStatic);
  populationRoot.add(person, nestedStatic);

  const effectsRoot = new THREE.Group();
  mod.tagSceneDrawGroup(effectsRoot, 'effects');
  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute('position',
    new THREE.BufferAttribute(new Float32Array(9), 3));
  const points = new THREE.Points(pointsGeo,
    new THREE.PointsMaterial());
  effectsRoot.add(points);

  const unknown = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial());

  ok('nearest explicit tag wins',
    mod.sceneDrawGroupOf(terrain) === 'terrain' &&
    mod.sceneDrawGroupOf(carriedStatic) === 'static' &&
    mod.sceneDrawGroupOf(person) === 'population');
  ok('untagged object is unclassified, never guessed',
    mod.sceneDrawGroupOf(unknown) === 'unclassified');

  const acc = new mod.SceneDrawAttribution();
  acc.beginFrame();
  // Terrain material groups are two actual draws, one object.
  acc.recordDraw(terrain, terrain.geometry,
    terrain.material[0], terrain.geometry.groups[0]);
  acc.recordDraw(terrain, terrain.geometry,
    terrain.material[1], terrain.geometry.groups[1]);
  acc.recordDraw(instanced, instanced.geometry,
    instanced.material, null);
  acc.recordDraw(person, person.geometry, person.material, null);
  acc.recordDraw(carriedStatic, carriedStatic.geometry,
    carriedStatic.material, null);
  acc.recordDraw(points, points.geometry, points.material, null);
  acc.recordDraw(unknown, unknown.geometry, unknown.material, null);
  const snap = acc.finishFrame(7, 2 + 48 + 12 + 12 + 2);
  ok('group calls sum to renderer total',
    snap.valid && snap.totalCalls === 7 &&
    snap.groups.terrain.calls === 2 &&
    snap.groups.static.calls === 2 &&
    snap.groups.population.calls === 1 &&
    snap.groups.effects.calls === 1 &&
    snap.groups.unclassified.calls === 1,
    JSON.stringify(snap));
  ok('group triangles sum to renderer total',
    snap.totalTriangles === 76 &&
    snap.groups.terrain.triangles === 2 &&
    snap.groups.static.triangles === 60 &&
    snap.groups.population.triangles === 12 &&
    snap.groups.effects.triangles === 0 &&
    snap.groups.unclassified.triangles === 2,
    JSON.stringify(snap));
  ok('participating objects are distinct per group',
    snap.groups.terrain.objects === 1 &&
    snap.groups.static.objects === 2 &&
    snap.groups.population.objects === 1 &&
    snap.groups.effects.objects === 1 &&
    snap.groups.unclassified.objects === 1);

  const mismatch = acc.finishFrame(8, 76);
  ok('mismatched frame is rejected, not published as truth',
    mismatch.valid === false &&
    mismatch.mismatchCalls === -1 &&
    mismatch.mismatchTriangles === 0);

  const zeroInstanced = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(), 0);
  ok('zero-instance draw is no actual call',
    mod.actualDrawTriangles(zeroInstanced,
      zeroInstanced.geometry, zeroInstanced.material, null) === null);
  const ranged = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2, 2, 2),
    new THREE.MeshBasicMaterial());
  ranged.geometry.setDrawRange(3, 6);
  ok('default Infinity group count clamps to geometry',
    mod.actualDrawTriangles(ranged, ranged.geometry, ranged.material,
      { start: 3, count: Infinity }) === 2);
  ok('drawRange is honoured exactly',
    mod.actualDrawTriangles(ranged, ranged.geometry,
      ranged.material, null) === 2);

  const recorder = new FramePacingRecorder();
  ok('recorder accepts exact shadow snapshot',
    recorder.recordSceneDrawGroups(snap, true));
  ok('recorder rejects mismatched snapshot',
    !recorder.recordSceneDrawGroups(mismatch, false));
  const stats: any = recorder.stats(1000);
  ok('stats publish shadow split and rejection count',
    stats.sceneDrawGroups?.shadow?.groups?.terrain?.calls === 2 &&
    stats.sceneDrawGroups?.nonShadow === null &&
    stats.sceneDrawGroups?.rejected === 1,
    JSON.stringify(stats.sceneDrawGroups));
  recorder.reset(2000);
  const cleared: any = recorder.stats(2000);
  ok('reset clears group evidence generations',
    cleared.sceneDrawGroups?.shadow === null &&
    cleared.sceneDrawGroups?.nonShadow === null &&
    cleared.sceneDrawGroups?.rejected === 0);
}

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('central actual-draw hook installed once',
  engine.includes('installSceneDrawAttribution()') &&
  engine.includes('this.renderer.renderBufferDirect ='));
ok('attribution armed only around main presented render',
  engine.includes('this.sceneDrawAttribution.beginFrame()') &&
  engine.includes('this.sceneDrawAttributionArmed = true') &&
  engine.includes('this.sceneDrawAttributionArmed = false') &&
  engine.includes('recordSceneDrawGroups('));
ok('water and neighbour roots explicitly classified',
  engine.includes("tagSceneDrawGroup(this.waterGroup, 'terrain')") &&
  engine.includes("tagSceneDrawGroup(terrain, 'terrain')") &&
  engine.includes("tagSceneDrawGroup(waterMesh, 'terrain')") &&
  engine.includes("tagSceneDrawGroup(handle.root, 'static')") &&
  engine.includes("tagSceneDrawGroup(person.root, 'population')"));
ok('no per-frame scene traverse for attribution',
  !engine.includes('sceneDrawAttribution.traverse') &&
  !engine.includes('this.scene.traverse((o) => {\n      this.sceneDrawAttribution'));
const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok('developer perf line publishes group split',
  perf.includes('sceneDrawGroups') &&
  perf.includes('terrain') && perf.includes('population'));

// 60-tick simulation: diagnostic must not touch the game.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60-tick simulation runs', sim && typeof sim.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
