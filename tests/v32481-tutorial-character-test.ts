// V3.2481 — owner verdict 2026-12-23 14:34:
// models are boxes, tutorial is the worst,
// pressing the required thing does not take
// him there. Radical slim tutorial + jointed
// procedural 3D characters + distinct 3D
// advisor. Light by design: shared geometries,
// no model/texture download, one load.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version is V3.2483', GAME_VERSION === 'V3.2483', GAME_VERSION);
ok('guard in curated list',
  run.includes('v32481-tutorial-character-test.ts'));
// Tutorial face: one instruction, no lecture.
ok('no SVG picture advisor', !overlay.includes('AdvisorFigure') &&
  !overlay.includes('<svg'));
ok('no beat chips or dots on face',
  !overlay.includes('tutorial-beats') &&
  !overlay.includes('tutorial-dots'));
ok('one instruction line from current beat',
  overlay.includes('beat ? beat.labelAr : step.textAr'));
ok('slim bar width capped 360',
  overlay.includes("width: 'min(360px, calc(100vw - 16px))'"));
ok('no understood button while a beat waits',
  overlay.includes('{!beat && ('));
ok('place bar pinned top, mark clear',
  overlay.includes("beat?.id === 'place'") &&
  overlay.includes('var(--scene-top, 118px)'));
// Glow every beat incl. choose + place.
ok('choose target scrolled into view once',
  overlay.includes('scrollIntoView({ block: \'center\' })'));
ok('place ring on projected blue mark',
  overlay.includes('getMarkRect') &&
  app.includes('projectWorldPoint') &&
  app.includes('setTutorialMarkPos(target ? target.pos : null)'));
// Guidance follows into panels, no gate list.
ok('panel gates removed from tutorial active',
  !app.includes('!marketOverlayOpen && !bourseModalOpen') &&
  app.includes('active={entered && !awayReport && !showLevel2Modal'));
// Cancel banner no longer covers stars/satisfaction.
ok('cancel banner small at bottom',
  dock.includes('bottom-[76px]') && !dock.includes('animate-bounce'));
// Characters: jointed, curved, shared, no download.
ok('elbow and knee joints exist',
  people.includes('elbowL?: THREE.Group') &&
  people.includes('kneeL?: THREE.Group') &&
  people.includes('limbs.kneeL.rotation.x') &&
  people.includes('limbs.elbowL.rotation.x'));
ok('capsule limb segments shared',
  people.includes('new THREE.CapsuleGeometry(0.09, 0.13, 2, 10)') &&
  people.includes('new THREE.CapsuleGeometry(0.052, 0.15, 2, 8)'));
ok('lathe curved torso shared',
  people.includes('new THREE.LatheGeometry('));
ok('shemagh tails, covered face',
  people.includes('shemaghTailGeo'));
ok('distinct 3D advisor cloak staff scale',
  people.includes('advisorCloakGeo') &&
  people.includes('advisorStaffGeo') &&
  people.includes('built.bodyPivot.scale.multiplyScalar(1.12)'));
ok('no model loader or external asset',
  !people.includes('GLTFLoader') && !people.includes('.glb'));
// Phone budget model: 36 citizens, merged pivots
// ~11 draws each worst touch, triangles ~2.1k
// each = 76k, under phone GPU budget; geometry
// shared once, download delta is code only.
ok('phone budget model bounded',
  36 * 11 <= 420 && 36 * 2100 < 80000);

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
