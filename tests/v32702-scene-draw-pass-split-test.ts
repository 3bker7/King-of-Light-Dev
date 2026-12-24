// V3.2702 — diagnostic only: split scene-draw
// attribution into shadowPass vs mainPass.
// Instinct V3.2700 (exact, rejected=0,
// unclassified=0): nonShadow 489 calls/136,975 tri
// (static 390/72,359 = 79.8% calls, 52.8% tri),
// shadow frame 903/183,113 (static 731/99,683).
// ChatGPT HOLD on reading that as pass evidence: one
// renderer.render() runs the shadow-map pass AND the
// main pass, so the shadow-frame snapshot mixes both.
// Smallest proven step: classify each hooked draw by
// pass — three 0.187 WebGLShadowMap calls
// renderBufferDirect(shadowCamera, null, ...) while
// the main pass passes the scene — and require
// shadowPass + mainPass group sums to equal the
// combined groups and renderer.info for the same
// frame. No visual/quality/DPR/shadow-cadence/
// simulation/economy/save/player-text change, and no
// static fix is stacked before this pass evidence.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  SceneDrawAttribution,
  copySceneDrawSnapshot,
  sceneDrawSnapshotIsExact,
  tagSceneDrawGroup,
} from '../src/world3d/sceneDrawAttribution';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2702', num(GAME_VERSION) >= 2702,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32702-scene-draw-pass-split-test.ts'"));

function mesh(group: any, tris: number) {
  const root: any = { userData: {}, parent: null };
  if (group) tagSceneDrawGroup(root, group);
  const object: any = {
    isMesh: true, userData: {}, parent: root,
  };
  const geometry: any = {
    index: { count: tris * 3 },
    drawRange: { start: 0, count: Infinity },
    attributes: { position: { count: tris * 3 } },
  };
  return { object, geometry, material: {} };
}

const attr: any = new SceneDrawAttribution();
attr.beginFrame();
const house = mesh('static', 100);
const citizen = mesh('population', 40);
const terrain = mesh('terrain', 1000);
// Shadow pass: casters only. Main pass: everything.
attr.recordDraw(house.object, house.geometry, house.material, null, 'shadowPass');
attr.recordDraw(citizen.object, citizen.geometry, citizen.material, null, 'shadowPass');
attr.recordDraw(terrain.object, terrain.geometry, terrain.material, null, 'mainPass');
attr.recordDraw(house.object, house.geometry, house.material, null, 'mainPass');
attr.recordDraw(citizen.object, citizen.geometry, citizen.material, null, 'mainPass');
const snap = attr.finishFrame(5, 1280);
ok('combined snapshot exact vs renderer.info',
  snap.valid === true && snap.totalCalls === 5
  && snap.totalTriangles === 1280, JSON.stringify(snap));
ok('shadowPass totals and groups split out',
  snap.passes?.shadowPass.totalCalls === 2
  && snap.passes?.shadowPass.totalTriangles === 140
  && snap.passes?.shadowPass.groups.static.calls === 1
  && snap.passes?.shadowPass.groups.static.triangles === 100
  && snap.passes?.shadowPass.groups.static.objects === 1
  && snap.passes?.shadowPass.groups.terrain.calls === 0,
  JSON.stringify(snap.passes));
ok('mainPass totals and groups split out',
  snap.passes?.mainPass.totalCalls === 3
  && snap.passes?.mainPass.totalTriangles === 1140
  && snap.passes?.mainPass.groups.terrain.triangles === 1000
  && snap.passes?.mainPass.groups.population.objects === 1,
  JSON.stringify(snap.passes));
ok('pass sums equal combined per group',
  ['terrain', 'static', 'population', 'effects', 'unclassified']
    .every((g) =>
      snap.passes?.shadowPass.groups[g].calls
        + snap.passes?.mainPass.groups[g].calls
        === snap.groups[g].calls
      && snap.passes?.shadowPass.groups[g].triangles
        + snap.passes?.mainPass.groups[g].triangles
        === snap.groups[g].triangles));
ok('exact check accepts pass-split snapshot',
  sceneDrawSnapshotIsExact(snap) === true);
const copy: any = copySceneDrawSnapshot(snap);
if (copy.passes) copy.passes.shadowPass.groups.static.calls = 99;
ok('copy is independent per pass',
  snap.passes?.shadowPass.groups.static.calls === 1
  && sceneDrawSnapshotIsExact(copy) === false);

// Non-shadow frame: shadowPass honestly zero.
attr.beginFrame();
attr.recordDraw(house.object, house.geometry, house.material, null, 'mainPass');
const snapB = attr.finishFrame(1, 100);
ok('non-shadow frame shadowPass zero, mainPass whole',
  snapB.valid === true
  && snapB.passes?.shadowPass.totalCalls === 0
  && snapB.passes?.mainPass.totalCalls === 1);

// Mismatch against renderer.info still rejects.
attr.beginFrame();
attr.recordDraw(house.object, house.geometry, house.material, null, 'shadowPass');
ok('info mismatch still rejected',
  attr.finishFrame(2, 100).valid === false);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('hook classifies pass by null scene (shadow map)',
  engine.includes("scene === null ? 'shadowPass' : 'mainPass'"));
const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok('developer perf line publishes per-pass groups',
  perf.includes('passS') && perf.includes('passM')
  && perf.includes('passes.shadowPass')
  && perf.includes('passes.mainPass'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60-tick simulation runs', sim && typeof sim.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
