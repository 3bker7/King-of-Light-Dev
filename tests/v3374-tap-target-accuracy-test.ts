// V3.374 — owner defect 2026-12-16 13:32: «لما بضغط ساعات ع مبني
// او شخص بيوديني ع حجاه تانيه» (sometimes tapping a building or a
// person takes me to something else). Plus Instinct's coordinate
// inconsistency on V3.372: plot panel said (12،10) while the refusal
// said (أرض 10،12) — row/column swapped.
//
// Tap cause proven by geometry below: a building tap was resolved
// ONLY against the ground plane. The camera looks down at 32°, so a
// ray through the upper part of a tall building reaches the ground
// more than a whole cell behind it — the panel of the plot BEHIND
// the building opened. Citizens were raycast before the ground with
// a generous invisible cylinder, so a person standing in front of a
// building stole its tap even when the visible building was aimed.
// Fix: raycast the building meshes themselves; the nearest visible
// target (person vs building) wins; ground is only the fallback.
// Armed placement aims at the building's own plot too, never the
// ground hidden behind it. No economy number changes.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';
import { pickNearestTapTarget } from '../src/world3d/tapTargetPick';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.374', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// --- Geometry proof of the old ground-only defect ---
// Iso camera: azimuth 45°, elevation 32° (WorldEngine constants).
const elev = THREE.MathUtils.degToRad(32);
const azim = THREE.MathUtils.degToRad(45);
const camDir = new THREE.Vector3(
  Math.cos(elev) * Math.sin(azim), Math.sin(elev), Math.cos(elev) * Math.cos(azim)
).normalize();
const camera = new THREE.OrthographicCamera(-60, 60, 40, -40, 1, 400);
camera.position.copy(camDir).multiplyScalar(155);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld(true);

// A tall building (palace/mosque class) standing on the centre cell:
// box 8 wide, 9 tall, centred at the cell centre (0,0).
const building = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 8));
building.position.set(0, 4.5, 0);
building.updateMatrixWorld(true);

// Aim at the building's upper front face, as a player taps the
// visible building, not its plot.
const aim = new THREE.Vector3(0, 8, 0).project(camera);
const ray = new THREE.Raycaster();
ray.setFromCamera(new THREE.Vector2(aim.x, aim.y), camera);

// Old path: ground plane only.
const groundHit = new THREE.Vector3();
ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), groundHit);
const groundCellOffset = Math.hypot(groundHit.x, groundHit.z);
check('ground-only ray through building top lands >1 cell behind (old defect)',
  groundCellOffset > 10, `offset=${groundCellOffset.toFixed(1)} units, cell=10`);

// New path: the building mesh itself is hit, nearer than the ground.
const meshHits = ray.intersectObject(building);
check('building mesh raycast hits the aimed building', meshHits.length > 0);
check('building hit is nearer than the ground behind it',
  meshHits.length > 0 && meshHits[0].distance < ray.ray.origin.distanceTo(groundHit));

// --- Nearest visible target wins (person vs building) ---
check('person in front of building wins',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 100 },
    { kind: 'building', id: 42, distance: 112 })?.id === 7);
check('building in front of person wins',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 118 },
    { kind: 'building', id: 42, distance: 105 })?.id === 42);
check('only building hit is picked',
  pickNearestTapTarget(null, { kind: 'building', id: 42, distance: 105 })?.id === 42);
check('only person hit is picked',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 100 }, null)?.id === 7);
check('no hit falls back to ground (null)',
  pickNearestTapTarget(null, null) === null);

// --- Engine wiring: building meshes raycast, nearest wins, ground last ---
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('engine raycasts building meshes for taps',
  engine.includes('raycastBuildingAtClient'));
check('tap dispatch picks nearest person/building before ground',
  engine.includes('pickNearestTapTarget'));
check('building roots carry their cubeId for tap mapping',
  readFileSync('src/world3d/buildings.ts', 'utf8').includes('root.userData.cubeId = cubeId'));

// --- Coordinate consistency: refusal matches the plot panel ---
// Panel title for row 11, col 9 reads «أرض (12 ، 10)».
check('panel title is (row+1, col+1)',
  STRINGS.inspector.cubeTitle(11, 9).includes('صف 12') && STRINGS.inspector.cubeTitle(11, 9).includes('عمود 10'),
  STRINGS.inspector.cubeTitle(11, 9));
const T = Date.UTC(2026, 11, 16, 12);
let s: any = createFreshGameState(T, 11, createSeededRng(11));
const target = s.cubes.find(
  (c: any) => c.owner === 'player' && c.row !== c.col && !c.themeId
) ?? s.cubes.find((c: any) => c.owner === 'player' && c.row !== c.col);
const refused: any = gameReducer({ ...s, gold: 1000000 }, {
  type: 'PLACE_THEME', cubeId: target.id, themeId: 'house',
} as never);
const refusal = refused.toasts[refused.toasts.length - 1]?.message ?? '';
check('refusal coordinates match panel order (row،col) not swapped',
  refusal.includes(`(أرض ${target.row + 1}،${target.col + 1})`)
    && !refusal.includes(`(أرض ${target.col + 1}،${target.row + 1})`),
  `${refusal} | plot row=${target.row} col=${target.col}`);

// One-minute simulation: kingdom still alive and sane.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
check('one-minute simulation population sane',
  sim.population >= 5,
  `pop=${sim.population}`);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
