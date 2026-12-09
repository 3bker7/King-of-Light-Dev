// Triple-agreement evidence harness: SAME perf68 scene/conditions,
// CPU frame work per frame (desktop headless, no GPU): sim = people
// update (+sync 1/s), render = matrixWorld + visible draw traversal
// (submission proxy), unattributed = measured remainder. NOT a phone
// or presented-frame claim.
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get: (_t, p) => p === 'createLinearGradient' || p === 'createRadialGradient'
    ? () => grad : p === 'measureText' ? () => ({ width: 10 }) : () => {},
  set: () => true,
});
(globalThis as any).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => ctxStub, style: {} }),
};
import * as THREE from 'three';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { createBuildingLibrary, createBuildingVisual } from '../src/world3d/buildings';
import { mergeGroundDecals } from '../src/world3d/mergeStatic';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { FramePacingRecorder } from '../src/game/framePacing';
import type { Citizen, Cube, ThemeId } from '../src/game/types';
const idAt = (r: number, c: number) => r * 12 + c;

function buildKingdom68() {
  const s = createFreshGameState(99);
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  const put = (r: number, c: number, t: ThemeId, t2: ThemeId | null = null) =>
    place.set(idAt(r, c), [t, t2]);
  put(11, 5, 'sea'); put(11, 6, 'sea'); put(10, 5, 'sea'); put(11, 7, 'sea');
  put(10, 6, 'mosque'); put(10, 7, 'house', 'house');
  put(9, 6, 'house', 'house'); put(9, 7, 'house', 'house');
  put(8, 6, 'house', 'house'); put(8, 7, 'house', 'house');
  put(7, 6, 'house', 'house'); put(7, 7, 'house', 'house');
  put(6, 6, 'house', 'house'); put(6, 7, 'house', 'house');
  put(11, 8, 'house', 'house'); put(11, 9, 'well', 'house');
  put(10, 8, 'shop'); put(10, 9, 'wheat_farm'); put(10, 10, 'farm');
  put(9, 8, 'wheat_farm'); put(9, 9, 'farm'); put(9, 10, 'wheat_farm');
  put(8, 8, 'grand_market'); put(8, 9, 'garden'); put(8, 10, 'school');
  put(7, 8, 'bakery'); put(7, 9, 'restaurant'); put(7, 10, 'forest');
  put(6, 8, 'farm'); put(6, 9, 'wheat_farm'); put(6, 10, 'forest');
  put(11, 10, 'house', 'house'); put(11, 11, 'house', 'house');
  put(10, 11, 'house', 'house'); put(9, 11, 'house', 'house');
  put(5, 6, 'house', 'house'); put(5, 7, 'clinic'); put(5, 8, 'theater');
  put(5, 9, 'warehouse_bldg'); put(5, 10, 'pasture');
  const cubes: Cube[] = s.cubes.map((c) => {
    const owned = c.row >= 5 && c.col >= 5;
    const p = place.get(c.id);
    if (!p) return owned ? { ...c, owner: 'player' as const } : c;
    return { ...c, owner: 'player' as const, themeId: p[0], secondThemeId: p[1],
      builtAt: 1, secondBuiltAt: p[1] ? 1 : null };
  });
  const homeCubes = [idAt(10,7),idAt(9,6),idAt(9,7),idAt(8,6),idAt(8,7),idAt(7,6),
    idAt(7,7),idAt(6,6),idAt(6,7),idAt(11,8),idAt(11,9),idAt(11,10),idAt(11,11),
    idAt(10,11),idAt(9,11),idAt(5,6)];
  const jobs: Array<[number, ThemeId]> = [
    [idAt(10,10),'palace'],[idAt(10,10),'palace'],
    [idAt(10,9),'wheat_farm'],[idAt(10,9),'wheat_farm'],
    [idAt(10,10),'farm'],[idAt(10,10),'farm'],
    [idAt(9,8),'wheat_farm'],[idAt(9,8),'wheat_farm'],
    [idAt(9,9),'farm'],[idAt(9,9),'farm'],
    [idAt(9,10),'wheat_farm'],[idAt(6,8),'farm'],
    [idAt(6,9),'wheat_farm'],[idAt(11,7),'sea'],[idAt(11,7),'sea'],
    [idAt(8,8),'grand_market'],[idAt(8,8),'grand_market'],
    [idAt(10,8),'shop'],[idAt(10,8),'shop'],
    [idAt(7,8),'bakery'],[idAt(7,9),'restaurant'],
    [idAt(7,10),'forest'],[idAt(6,10),'forest'],
    [idAt(10,6),'mosque'],[idAt(8,10),'school'],
    [idAt(11,9),'well'],[idAt(5,7),'clinic'],[idAt(5,9),'warehouse_bldg'],
  ];
  const ages = [32,29,13,11,64,36,33,16,12,24,41,38,9,7,58,27,25,14,45,30,
    19,22,61,35,28,10,8,49,44,17,26,31,52,23,15,39,34,6,5,47,40,21,18,55,
    37,42,20,26,48,33,12,9,57,29,24,16,44,38,51,30,28,35,22,41,19,33,26,47];
  const citizens: Citizen[] = ages.map((age, i) => {
    const base = s.citizens[i % s.citizens.length];
    const job = i < jobs.length ? jobs[i] : null;
    return { ...base, id: i + 1, name: `مواطن ${i + 1}`,
      gender: i % 2 === 0 ? 'm' as const : 'f' as const,
      birthMonth: -age * 12, householdId: Math.floor(i / 4) + 1,
      homeCubeId: i >= 62 ? null : homeCubes[i % homeCubes.length],
      spouseId: null,
      parentIds: age < 14 ? [1, 2] as [number, number] : null,
      jobCubeId: job ? job[0] : null, jobThemeId: job ? job[1] : null };
  });
  const camp = { cubeId: idAt(8, 5), residentIds: [63, 64, 65, 66, 67, 68] };
  return { s, cubes, citizens, camp };
}

const { s, cubes, citizens, camp } = buildKingdom68();
const dummyTex = new THREE.CanvasTexture({ width: 4, height: 4 } as any);
const lib = createBuildingLibrary(dummyTex, dummyTex);
const buildingsGroup = new THREE.Group();
let buildingCount = 0;
for (const c of cubes) {
  if (c.owner !== 'player') continue;
  for (const [t, slot] of [[c.themeId, 0], [c.secondThemeId, 1]] as Array<[ThemeId | null, 0 | 1]>) {
    if (!t || t === 'sea') continue;
    const h = createBuildingVisual(lib, `${c.id}:${slot}`, c.id, slot, t, false);
    const p = cellToWorldCenter(c.row, c.col);
    h.root.position.set(p.x, 0, p.z);
    buildingsGroup.add(h.root);
    buildingCount++;
  }
}
const decalMerge = mergeGroundDecals(buildingsGroup);
const seaCoords = cubes.filter((c) => c.themeId === 'sea').map((c) => cellToWorldCenter(c.row, c.col));
const mgr = new PeopleAgentsManager(null);
let clock = 7.2 * 3600;
const syncNow = () => mgr.sync(cubes, citizens.length, 91,
  computeStaffing(cubes, citizens.length, citizens).staffedSlots,
  seaCoords, camp, citizens, clock, 0, null, 1);
syncNow();
mgr.setDriveStateView({ citizens, cubes, warehouse: s.warehouse,
  population: citizens.length, totalMonths: 0, eternalRecord: s.eternalRecord });
const scene = new THREE.Group();
scene.add(buildingsGroup); scene.add(mgr.group);
function countDraws(root: THREE.Object3D): number {
  let n = 0;
  const walk = (o: THREE.Object3D, vis: boolean) => {
    const v = vis && o.visible;
    if (v && (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).visible) n++;
    if (v && (o as THREE.Sprite).isSprite) n++;
    for (const ch of o.children) walk(ch, v);
  };
  walk(root, true);
  return n;
}
let draws = 0;
const rec = new FramePacingRecorder();
const FRAMES = 900;
for (let f = 0; f < FRAMES; f++) {
  const dt = 1 / 15;
  clock += dt * 24;
  const t0 = performance.now();
  if (f % 15 === 14) syncNow();
  mgr.setClockSeconds(clock);
  mgr.update(dt);
  const t1 = performance.now();
  scene.updateMatrixWorld(true);
  draws = countDraws(scene);
  const t2 = performance.now();
  const frame = t2 - t0;
  if (frame > 50) rec.recordLongTask(frame);
  rec.record(frame, t1 - t0, t2 - t1, draws);
}
const st: any = rec.stats();
console.log(JSON.stringify({
  buildings: buildingCount, draws,
  decalDrawsBefore: decalMerge.drawsBefore, decalDrawsAfter: decalMerge.drawsAfter,
  frames: st.frames, avgMs: st.avgMs, p50Ms: st.p50Ms, p95Ms: st.p95Ms,
  p99Ms: st.p99Ms, worstMs: st.worstMs, onePercentLowFps: st.onePercentLowFps,
  over167: st.over167, over333: st.over333, over50: st.over50,
  simAvgMs: st.simAvgMs, simP95Ms: st.simP95Ms,
  renderAvgMs: st.renderAvgMs, renderP95Ms: st.renderP95Ms,
  unattributedAvgMs: st.unattributedAvgMs ?? st.restAvgMs,
  longTaskCount: st.longTaskCount, longTaskWorstMs: st.longTaskWorstMs,
}));

// Preventive gate (triple-agreement lag evidence): draw budget and
// honest measurement naming must not regress.
import { readFileSync } from 'node:fs';
let fail = 0;
const gate = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) fail++;
};
gate('draws <= 560 in perf68 scene (was 656)', draws <= 560);
gate('ground decals merged 104 -> 2', decalMerge.drawsBefore === 104 && decalMerge.drawsAfter === 2);
gate('unattributed remainder named, not wait', 'unattributedAvgMs' in st && !('restAvgMs' in st));
const engineSrc = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
gate('frame time from rAF timestamp of rendered frames',
  engineSrc.includes('rafTimestampMs') && engineSrc.includes('lastFrameStampMs'));
gate('engine merges ground decals on layout signature',
  engineSrc.includes('mergeGroundDecals(this.buildingsGroup)'));
const perfSrc = readFileSync('src/components/perf.tsx', 'utf8');
gate('display labels remainder unattributed', perfSrc.includes('unattributed ${pacing.unattributedAvgMs}'));
console.log(fail ? `${fail} FAILURES` : 'EVIDENCE ALL PASS');
if (fail) process.exit(1);
