// V3.2486 — Quaternius citizen model (CC0, shemagh,
// idle/walk/punch) merged lazily with procedural
// fallback + Instinct V3.2485 pulse: real pressable
// guide element, no text fallback where a typed
// element exists, pulse fixed to its one target
// (rAF re-measure of the cached element/mark only,
// no full aria scan per frame), visible measured
// building contact shadow, performance not worse
// (36 citizens: 396 procedural draws -> 180 model
// draws + skirt, mixer only for visible bodies).
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  CITIZEN_MODEL_URL, CITIZEN_MODEL_SCALE,
  clipForCitizen, walkTimeScale,
} from '../src/world3d/citizenModel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const run = read('scripts/run-tests.mjs');
const overlay = read('src/components/TutorialOverlay.tsx');
const people = read('src/world3d/peopleAgents.ts');
const model = read('src/world3d/citizenModel.ts');
const buildings = read('src/world3d/buildings.ts');
const textures = read('src/world3d/textures.ts');
const app = read('src/App.tsx');

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32486-citizen-model-guide-test.ts'));

// Model asset: exact pruned file in public assets.
const glbPath = 'public/models/citizen-quaternius-pruned.glb';
ok('model url is public lazy asset',
  CITIZEN_MODEL_URL === '/models/citizen-quaternius-pruned.glb');
ok('model file exists in public', existsSync(glbPath));
const glb = existsSync(glbPath) ? readFileSync(glbPath) : Buffer.alloc(0);
ok('model raw bytes 83628', glb.length === 83628, `${glb.length}`);
ok('model sha256 is the pruned asset',
  createHash('sha256').update(glb).digest('hex') ===
  'ee48bc9683592c361ce6d98122c3d06c945a13f8b341f04c30e71642f502a90b');
console.log(`model raw=${glb.length} gzip9node=${gzipSync(glb, { level: 9 }).length}`);
ok('model scale 0.447 to height 2.13',
  CITIZEN_MODEL_SCALE === 0.447 &&
  Math.abs(4.76 * CITIZEN_MODEL_SCALE - 2.13) < 0.01);

// GLB structure: 5 primitives, 1378 tris, 3 clips.
const jlen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.subarray(20, 20 + jlen).toString());
const prims = gltf.meshes.flatMap((m: any) => m.primitives);
const tris = prims.reduce((s: number, p: any) =>
  s + gltf.accessors[p.indices].count / 3, 0);
ok('model 5 draws 1378 tris', prims.length === 5 && tris === 1378,
  `${prims.length}/${tris}`);
ok('36 citizens 180 draws 49608 tris (was 396 draws)',
  prims.length * 36 === 180 && tris * 36 === 49608);
ok('clips idle/walk/punch only',
  gltf.animations.map((a: any) => a.name).sort().join(',') ===
  'idle,punch,walk');
ok('shemagh material present',
  gltf.materials.some((m: any) => m.name === 'Shemagh'));

// Clip choice by real speed/state/role.
ok('moving citizen walks',
  clipForCitizen({ speed: 2, state: 'TO_WORK', role: 'man' }) === 'walk');
ok('still citizen idles',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man' }) === 'rest');
ok('working miner punches (dig)',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'miner' }) === 'punch');
ok('working farmer punches (hoe)',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'farmer' }) === 'punch');
ok('working fisher fishes (no fake punch)',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'fisher' }) === 'fish');
ok('walk timescale follows speed, clamped',
  walkTimeScale(2) > walkTimeScale(1) &&
  walkTimeScale(99) <= 1.9 && walkTimeScale(0.2) >= 0.5);

// Lazy once, fallback, shared geometry/materials.
ok('loader dynamic-imported (not in entry path)',
  model.includes("import('three/addons/loaders/GLTFLoader.js')") &&
  model.includes("import('three/addons/utils/SkeletonUtils.js')"));
ok('load deferred past scene start, once',
  model.includes('requestIdleCallback') &&
  /state !== 'idle'/.test(model));
ok('failure keeps procedural fallback',
  model.includes("state = 'failed'") &&
  people.includes('attachCitizenModel'));
ok('skeleton clone shares geometry, cached materials',
  model.includes('SkeletonUtils.clone') &&
  model.includes('materialCache'));
ok('touch uses basic materials (Redmi precedent)',
  model.includes('MeshBasicMaterial') &&
  people.includes('basicPeopleMaterials'));
ok('mixer only for visible bodies',
  people.includes('a.group.visible && !a.insideBuilding') &&
  people.includes('updateModelRigs'));
ok('women skirt+tint, child scale, advisor gold',
  people.includes('dressConeGeo') &&
  people.includes('ADVISOR_AGENT_ID') &&
  model.includes('woman'));

// Guide: real pressable element, typed-first, no
// text fallback where typed element exists.
ok('guide button in card (وديني هناك)',
  overlay.includes('وديني هناك') &&
  overlay.includes('pressGuideTarget'));
ok('ring itself pressable forwards to target',
  overlay.includes('data-tutorial-guide-ring'));
ok('typed element queried before any aria scan',
  overlay.includes('const typedEls = [...document.querySelectorAll(') &&
  !overlay.includes("querySelectorAll('[aria-label]')"));
ok('no text fallback when typed element exists',
  overlay.includes('// V3.2496 typed-only: absent typed element =') &&
  overlay.includes('return direct;'));
ok('pulse rAF re-measures cached target/mark only',
  overlay.includes('ringTargetRef') &&
  overlay.includes('requestAnimationFrame(track)') &&
  overlay.includes('getMarkRect'));
ok('place guide flies camera to the mark (App)',
  app.includes('onGuidePlace') &&
  overlay.includes('onGuidePlace'));

// Building contact shadow: dedicated stronger
// texture, drawn after foundation, measured alpha.
ok('building shadow own texture + renderOrder',
  textures.includes('createBuildingContactShadowTexture') &&
  buildings.includes('groundBlobShadow') &&
  /blobShadow\.renderOrder = 4/.test(buildings));
const shadowFn = textures.slice(
  textures.indexOf('createBuildingContactShadowTexture'));
const stops = [...shadowFn.matchAll(
  /addColorStop\(([\d.]+), 'rgba\(26, 18, 10, ([\d.]+)\)'\)/g)]
  .map((m) => [parseFloat(m[1]), parseFloat(m[2])] as const);
ok('building shadow gradient stops present', stops.length >= 3,
  `${stops.length}`);
// Alpha at foundation side edge: r=5.3 of plane half
// 6.3, gradient radius 62/64 of half -> t=0.868.
const alphaAt = (t: number) => {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [x0, y0] = stops[i - 1], [x1, y1] = stops[i];
      return (y0 + (y1 - y0) * (t - x0) / (x1 - x0)) * 0.92;
    }
  }
  return 0;
};
const edgeAlpha = alphaAt(5.3 / 6.3 / (62 / 64));
console.log(`building shadow edge alpha=${edgeAlpha.toFixed(3)}`);
ok('shadow plainly dark at foundation edge (>0.25)',
  edgeAlpha > 0.25, `${edgeAlpha}`);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
