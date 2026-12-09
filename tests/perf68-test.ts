// Noor Al-Shaab — perf68 probe (owner live defect 2026-12-07 21:37-21:42:
// Brave portrait, population 68, FPS 13-15 at LOWEST graphics, kingdom
// dull/heavy/inefficient).
// Run: bun tests/perf68-test.ts
//
// Deterministic mature-kingdom workload (motion2 layout extended to 68
// citizens): 36 visible town agents (MAX_VISIBLE_AGENTS) + camp + advisor,
// ~40 building visuals. DESKTOP numbers only (this machine, headless bun):
// they rank bottlenecks and guard budgets; they are NOT a phone FPS claim.
//
// Budgets (frame budget at 15fps = 66ms; a healthy phone frame is 33ms —
// draw calls are the phone killer, each costs driver+JS state work):
//  - visible draw objects (meshes+sprites, citizens+buildings) <= 700
//  - building draw objects <= 9 per building average
//  - citizen draw objects <= 8 per visible body average
//  - distinct materials (citizens+buildings) <= 60
//  - peopleAgents.update avg <= 2.5ms desktop, p95 <= 6ms
//  - peopleAgents.sync avg <= 4ms desktop (runs ~1/s in app)
//  - scene updateMatrixWorld avg <= 1.5ms desktop
//  - sim TICK avg <= 8ms desktop (1/s at 1x; hitch source, not per-frame)
//  - quality tiers: shadow 2048/512/0/0, manual low = tier2 (no shadow,
//    DPR 1), auto floor tier3 viewport 0.7 — lowest must keep citizens/
//    buildings visible (no tier hides bodies or buildings: source check)
//  - dull check: fog near must clear the camera distance (155) so the
//    kingdom centre is not pre-washed toward fog colour at any tier.

// --- canvas stub so procedural textures build headless ---
const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get: (_t, p) => {
    if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => grad;
    if (p === 'measureText') return () => ({ width: 10 });
    return () => {};
  },
  set: () => true,
});
(globalThis as any).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => ctxStub, style: {} }),
};

import * as THREE from 'three';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { createBuildingLibrary, createBuildingVisual } from '../src/world3d/buildings';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { mergeGroundDecals } from '../src/world3d/mergeStatic';
import {
  qualityTierSettings, pixelRatioForTier, tierForMode,
} from '../src/game/qualityGovernor';
import type { Citizen, Cube, ThemeId } from '../src/game/types';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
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

interface Census { draws: number; meshes: number; sprites: number; tris: number;
  materials: Set<unknown>; geometries: Set<unknown>; casters: number; objects: number }
function census(root: THREE.Object3D): Census {
  const c: Census = { draws: 0, meshes: 0, sprites: 0, tris: 0,
    materials: new Set(), geometries: new Set(), casters: 0, objects: 0 };
  const walk = (o: THREE.Object3D, vis: boolean) => {
    const v = vis && o.visible;
    c.objects++;
    if (v && (o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.Material;
      // invisible hit cylinders (opacity 0 / visible=false material) still
      // cost a draw call unless material.visible is false
      if (mat.visible) {
        c.draws++; c.meshes++;
        c.materials.add(mat); c.geometries.add(m.geometry);
        const g = m.geometry as THREE.BufferGeometry;
        const idx = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
        const inst = (m as THREE.InstancedMesh).isInstancedMesh
          ? (m as THREE.InstancedMesh).count : 1;
        c.tris += (idx / 3) * inst;
        if (m.castShadow) c.casters++;
      }
    }
    if (v && (o as THREE.Sprite).isSprite) { c.draws++; c.sprites++; }
    for (const ch of o.children) walk(ch, v);
  };
  walk(root, true);
  return c;
}
const pct = (a: number[], q: number) =>
  a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(q * a.length))] : 0;
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

const { s, cubes, citizens, camp } = buildKingdom68();
check('workload is 68 citizens', citizens.length === 68);

// ---- buildings census ----
const dummyTex = new THREE.CanvasTexture({ width: 4, height: 4 } as any);
const lib = createBuildingLibrary(dummyTex, dummyTex);
const buildingsGroup = new THREE.Group();
let buildingCount = 0;
for (const c of cubes) {
  if (c.owner !== 'player') continue;
  const themes: Array<[ThemeId | null, 0 | 1]> = [[c.themeId, 0], [c.secondThemeId, 1]];
  for (const [t, slot] of themes) {
    if (!t || t === 'sea') continue;
    const h = createBuildingVisual(lib, `${c.id}:${slot}`, c.id, slot, t, false);
    const p = cellToWorldCenter(c.row, c.col);
    h.root.position.set(p.x, 0, p.z);
    buildingsGroup.add(h.root);
    buildingCount++;
  }
}
// Engine path: cross-building ground decals merge on layout change.
const decalMerge = mergeGroundDecals(buildingsGroup);
console.log(`METRIC groundDecals ${decalMerge.drawsBefore} -> ${decalMerge.drawsAfter} draws`);
const bc = census(buildingsGroup);

// ---- citizens: sync + update profile at owner frame rate ----
const seaCoords = cubes.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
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

const updMs: number[] = [], syncMs: number[] = [], matMs: number[] = [];
const FRAMES = 900; // 60s at owner 15fps
for (let f = 0; f < FRAMES; f++) {
  const dt = 1 / 15;
  clock += dt * 24;
  if (f % 15 === 14) { const t = performance.now(); syncNow(); syncMs.push(performance.now() - t); }
  mgr.setClockSeconds(clock);
  let t = performance.now(); mgr.update(dt); updMs.push(performance.now() - t);
  t = performance.now(); scene.updateMatrixWorld(true); matMs.push(performance.now() - t);
}
const cc = census(mgr.group);
const bodies = mgr.getRenderedPositions().length;
const visibleRoots = mgr.group.children.filter((c) => c.visible).length;
const allMats = new Set([...bc.materials, ...cc.materials]);

console.log(`METRIC buildings=${buildingCount} buildingDraws=${bc.draws} ` +
  `perBuilding=${(bc.draws / buildingCount).toFixed(1)} buildingTris=${Math.round(bc.tris)} ` +
  `buildingMats=${bc.materials.size} buildingGeos=${bc.geometries.size} casters=${bc.casters}`);
console.log(`METRIC bodies=${bodies} citizenDraws=${cc.draws} ` +
  `perBody=${(cc.draws / Math.max(1, visibleRoots)).toFixed(1)} roots=${visibleRoots} citizenTris=${Math.round(cc.tris)} ` +
  `citizenMats=${cc.materials.size} citizenGeos=${cc.geometries.size} casters=${cc.casters}`);
console.log(`METRIC totalDraws=${bc.draws + cc.draws} totalTris=${Math.round(bc.tris + cc.tris)} ` +
  `materials=${allMats.size} objects=${bc.objects + cc.objects}`);
console.log(`METRIC update avg=${avg(updMs).toFixed(3)}ms p95=${pct(updMs, .95).toFixed(3)}ms max=${Math.max(...updMs).toFixed(2)}ms (desktop)`);
console.log(`METRIC sync avg=${avg(syncMs).toFixed(3)}ms p95=${pct(syncMs, .95).toFixed(3)}ms (desktop, ~1/s)`);
console.log(`METRIC matrixWorld avg=${avg(matMs).toFixed(3)}ms p95=${pct(matMs, .95).toFixed(3)}ms (desktop)`);

// ---- sim tick ----
let st: any = { ...s, cubes, citizens, population: 68 };
const tickMs: number[] = [];
for (let i = 0; i < 30; i++) {
  const t = performance.now();
  st = gameReducer(st, { type: 'TICK' } as any);
  tickMs.push(performance.now() - t);
}
console.log(`METRIC simTICK avg=${avg(tickMs).toFixed(3)}ms p95=${pct(tickMs, .95).toFixed(3)}ms (desktop, 1/s at 1x)`);

// ---- budgets ----
check('total visible draw objects <= 580 (ground-decal merge)', bc.draws + cc.draws <= 580, `got ${bc.draws + cc.draws}`);
check('building draws/building <= 9', bc.draws / buildingCount <= 9,
  `got ${(bc.draws / buildingCount).toFixed(1)}`);
check('citizen draws/body <= 8', cc.draws / Math.max(1, visibleRoots) <= 8,
  `got ${(cc.draws / Math.max(1, visibleRoots)).toFixed(1)} roots=${visibleRoots}`);
check('bodies visible (no hiding citizens)', bodies >= 25, `got ${bodies}`);
check('distinct materials <= 60', allMats.size <= 60, `got ${allMats.size}`);
check('update avg <= 2.5ms desktop', avg(updMs) <= 2.5, `got ${avg(updMs).toFixed(3)}`);
check('update p95 <= 6ms desktop', pct(updMs, .95) <= 6, `got ${pct(updMs, .95).toFixed(3)}`);
check('sync avg <= 4ms desktop', avg(syncMs) <= 4, `got ${avg(syncMs).toFixed(3)}`);
check('matrixWorld avg <= 1.5ms desktop', avg(matMs) <= 1.5, `got ${avg(matMs).toFixed(3)}`);
check('sim TICK avg <= 8ms desktop', avg(tickMs) <= 8, `got ${avg(tickMs).toFixed(3)}`);

// ---- pharaonic palette toggle on EXISTING bodies (senior review B1) ----
// Citizen colours are baked vertex-colours at build time, so recolouring
// shared materials cannot move an existing body: toggling the palette must
// rebuild town + camp + advisor bodies (incl. anonymous town bodies and
// the pharaonic collar), both ways. Bodies below already exist before the
// toggle; one sync after each toggle must show the new palette.
{
  // The perf layout has no palace cube, hence no advisor figure yet.
  // Metrics above are already recorded; raise a palace now so the
  // advisor body exists for the toggle checks.
  cubes[idAt(5, 10)].themeId = 'palace';
  syncNow();
  const internals = mgr as any;
  const townFarmer = internals.agents.find((a: any) => a.role === 'farmer');
  const campBody = [...internals.campAgents.values()][0];
  const advisor = internals.advisorAgent;
  check('palette: existing town+camp+advisor bodies present',
    !!townFarmer && !!campBody && !!advisor,
    `town=${!!townFarmer} camp=${!!campBody} advisor=${!!advisor}`);

  const bakedColors = (root: THREE.Object3D): Array<[number, number, number]> => {
    const out: Array<[number, number, number]> = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const attr = (mesh.geometry as THREE.BufferGeometry).attributes.color;
      if (!attr) return;
      for (let i = 0; i < attr.count; i++) out.push([attr.getX(i), attr.getY(i), attr.getZ(i)]);
    });
    return out;
  };
  const hasBaked = (root: THREE.Object3D, hex: number) => {
    const c = new THREE.Color(hex);
    return bakedColors(root).some(([r, g, b]) =>
      Math.abs(r - c.r) < 0.01 && Math.abs(g - c.g) < 0.01 && Math.abs(b - c.b) < 0.01);
  };
  const bakedSet = (root: THREE.Object3D) =>
    new Set(bakedColors(root).map(([r, g, b]) =>
      `${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)}`));
  const sameSet = (a: Set<string>, b: Set<string>) =>
    a.size === b.size && [...a].every((v) => b.has(v));
  const collarVisible = (root: THREE.Object3D) =>
    root.getObjectByName('pharaonicCollar')?.visible === true;
  // Camp garment linen by role+variant, mirroring setPharaonicOutfits.
  const campLinen = campBody.role === 'woman'
    ? [0xf5eedd, 0x2c56a8, 0xe8d9b8, 0xf0e2c4][campBody.citizenId % 4]
    : [0xf2e8d5, 0xe9dcc0, 0xdfcfa8][campBody.citizenId % 3];

  const townBefore = bakedSet(townFarmer.group);
  const campBefore = bakedSet(campBody.group);
  const advisorBefore = bakedSet(advisor.group);
  const groupsBefore = [townFarmer.group, campBody.group, advisor.group];

  mgr.setPharaonicOutfits(true);
  syncNow();
  check('palette ON: existing town farmer wears linen + collar',
    hasBaked(townFarmer.group, 0xe6d7b4) && collarVisible(townFarmer.group));
  check('palette ON: existing camp body wears linen + collar',
    hasBaked(campBody.group, campLinen) && collarVisible(campBody.group),
    `role=${campBody.role} linen=${campLinen.toString(16)}`);
  check('palette ON: existing advisor wears linen, teal suppressed',
    hasBaked(advisor.group, 0xf2e6c8) && !hasBaked(advisor.group, 0x14524a));
  check('palette ON: existing bodies rebuilt (no stale baked groups)',
    townFarmer.group !== groupsBefore[0] &&
    campBody.group !== groupsBefore[1] &&
    advisor.group !== groupsBefore[2]);

  mgr.setPharaonicOutfits(false);
  syncNow();
  check('palette OFF: town+camp colours restored exactly, collars hidden',
    sameSet(bakedSet(townFarmer.group), townBefore) &&
    sameSet(bakedSet(campBody.group), campBefore) &&
    !collarVisible(townFarmer.group) && !collarVisible(campBody.group));
  check('palette OFF: advisor colours restored exactly (teal back)',
    sameSet(bakedSet(advisor.group), advisorBefore) &&
    hasBaked(advisor.group, 0x14524a));
}

// ---- quality tiers / dull ----
check('shadow sizes 2048/1024/512 (shadows at every tier)',
  [0,1,2].map((t) => qualityTierSettings(t as any).shadowMapSize).join('/') === '2048/1024/512');
check('manual low = tier2, DPR 1.35 on phone (90% of 1.5 baseline)',
  tierForMode('low') === 2 && Math.abs(pixelRatioForTier(2, 2.75, true) - 1.35) < 1e-9);
check('low tier viewport never shrinks', qualityTierSettings(2).viewportScale === 1);
const engineSrc = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const fogM = engineSrc.match(/new THREE\.Fog\(HORIZON_COLOR,\s*(\d+),\s*(\d+)\)/);
const camM = engineSrc.match(/CAM_DISTANCE = (\d+)/);
console.log(`METRIC fog near=${fogM?.[1]} far=${fogM?.[2]} camDistance=${camM?.[1]}`);
check('fog near clears camera distance (centre not pre-washed dull)',
  !!fogM && !!camM && Number(fogM[1]) > Number(camM[1]),
  `fogNear=${fogM?.[1]} cam=${camM?.[1]}`);
check('no tier hides people/buildings (applyQualityTier has no group.visible=false on them)',
  !/peopleAgents\.group\.visible\s*=\s*false|buildingsGroup\.visible\s*=\s*false/.test(engineSrc));

console.log(`\nperf68: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
