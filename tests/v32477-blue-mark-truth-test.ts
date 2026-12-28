// V3.2477 — owner defect 2026-12-23 + ChatGPT
// HOLD on V3.2475 + Instinct live 13:46 on
// V3.2474: blue mark invisible after choosing a
// well (fly chose nearest-to-palace, camera
// centred the cell while the half-footprint mark
// sits 3.45u away at its slot), place beat ✓
// before any placement (any standing building
// counted as placed), glow stayed on the finished
// food door, hover decal could reappear mid-drag
// via sync(). Fix: nearest-to-camera plot, camera
// target = the mark's own slot position, place
// done only on real build-placed, decal hidden
// while drag-panning.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  TUTORIAL_MAIN_STEPS, tutorialBeats, practiceDone,
} from '../src/game/tutorial';
import { cellSlotToWorld, cellToWorldCenter } from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2477', Number(GAME_VERSION.replace('V3.', '')) >= 2477, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32477-blue-mark-truth-test.ts'));

// Place beat truth: standing buildings alone never
// mark placement done; real placement does.
const step = TUTORIAL_MAIN_STEPS[1];
ok('standing buildings do not finish place',
  practiceDone(step, ['well', 'house'], []) === false);
ok('real placement finishes place',
  practiceDone(step, ['well'], ['build-placed']) === true);
const beats = tutorialBeats(step, ['well', 'house'],
  ['build-opened:food', 'theme-chosen:well'], 2);
ok('place beat open until placed',
  beats[2].done === false && beats[2].targetAr === '',
  JSON.stringify(beats));

// Slot geometry: half mark sits 3.45u from cell
// centre, so centring the cell misses the mark.
const centre = cellToWorldCenter(6, 6);
const slot = cellSlotToWorld(6, 6, 'half', 0);
const off = Math.hypot(slot.x - centre.x, slot.z - centre.z);
ok('half slot offset is real', off > 3.4 && off < 3.5, String(off));
// 390x844 model: ~13.9px/u default frame -> ~48px
// off-centre; 844x390: ~9.3px/u -> ~32px. Slot
// targeting puts the mark at 0px both sizes.
ok('portrait off-centre was visible', off * 13.9 > 40);
ok('landscape off-centre was visible', off * 9.3 > 28);

// Fly: nearest to camera, target = slot position.
const select = app.slice(app.indexOf('const handleSelectBuildTheme'),
  app.indexOf('const handleToggleCategory'));
ok('fly keeps targetSlot', select.includes('targetSlot'));
ok('fly measures from camera',
  select.includes('cameraTargetWorld'));
ok('fly targets slot position',
  select.includes('cellSlotToWorld') &&
  select.includes('focusOnWorldPoint'));
ok('fly no longer nearest-to-palace for blue',
  !select.includes('blue.includes'));
ok('engine exposes camera target',
  engine.includes('public cameraTargetWorld'));
ok('engine focuses world point',
  engine.includes('public focusOnWorldPoint'));

// Hover decal never reappears mid drag-pan.
const decal = engine.slice(engine.indexOf('private updateHoverDecal'),
  engine.indexOf('private updateHoverDecal') + 600);
ok('decal hidden while drag-panning',
  decal.includes('this.dragMoved'));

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
