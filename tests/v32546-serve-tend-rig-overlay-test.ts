// V3.2550 — serve/tend rig overlay (owner defect:
// movement/animation unrealistic). Team audit proved the
// GLB shopkeeper/manager/police stood idle while WORKING:
// clip law returned idle for serve/tend and their pose was
// written to procedural limbs hidden under the model.
// Serve/tend are now overlay clip paths like fish V3.2544:
// idle mixer base + actionPose arm overlay after mixer,
// walk still wins moving, punch never renamed serving.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionPose } from '../src/world3d/actionPose';
import { THEMES } from '../src/game/constants';
import { professionForTheme } from '../src/game/citizenLook';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550', Number(GAME_VERSION.replace('V3.','')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32546-serve-tend-rig-overlay-test.ts'"));

ok('working shopkeeper serves, not idle/punch',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'shopkeeper', themeId: 'shop' }) === 'serve');
ok('working market staff serves by theme',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'woman', themeId: 'grand_market' }) === 'serve');
ok('working manager tends, not idle/punch',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'manager', themeId: 'bank' }) === 'tend');
ok('working police tends, not idle/punch',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'police', themeId: 'police_station' }) === 'tend');
ok('moving shopkeeper walks',
  clipForCitizen({ speed: 1, state: 'WORKING',
    role: 'shopkeeper', themeId: 'shop' }) === 'walk');
ok('resting manager idles',
  clipForCitizen({ speed: 0, state: 'ON_BREAK',
    role: 'manager', themeId: 'bank' }) === 'idle');
ok('fisher still fishes',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'fisher',
    themeId: 'sea' }) === 'fish');
ok('miner still punches',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'miner' })
    === 'punch');
ok('workshop shopkeeper still hammer-punches',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'shopkeeper', themeId: 'workshop' }) === 'punch');
for (const themeId of ['blacksmith', 'shoe_workshop', 'carpenter'])
  ok(`${themeId} staff still punches`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: professionForTheme(themeId as never) ?? 'man',
      themeId }) === 'punch');
// V3.2636: restaurant/cafe serve (tray + serving work
// lines); the knead-punch pin was the defect itself.
ok('restaurant baker serves, never knead-punches',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'baker', themeId: 'restaurant' }) === 'serve');
for (const themeId of ['shop', 'grand_market', 'clothing_shop',
  'jeweler', 'weaver', 'clothing_factory', 'tannery'])
  ok(`${themeId} staff serves`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: professionForTheme(themeId as never) ?? 'man',
      themeId }) === 'serve');
for (const themeId of ['warehouse_bldg', 'apiary',
  'palm_grove', 'rubber_grove'])
  ok(`${themeId} staff tends`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: professionForTheme(themeId as never) ?? 'man',
      themeId }) === 'tend');
// Comprehensive: no staffed theme may idle while WORKING.
const idleThemes = Object.entries(THEMES)
  .filter(([, def]) => (def as any).workers > 0)
  .filter(([themeId]) => clipForCitizen({ speed: 0,
    state: 'WORKING',
    role: professionForTheme(themeId as never) ?? 'man',
    themeId }) === 'idle')
  .map(([themeId]) => themeId);
ok('no staffed theme idles while WORKING',
  idleThemes.length === 0, idleThemes.join(','));

for (const action of ['serve', 'tend'] as const) {
  let loR = Infinity, hiR = -Infinity;
  let loL = Infinity, hiL = -Infinity;
  for (let i = 0; i <= 200; i++) {
    const p = actionPose(action, (i / 200) * Math.PI * 2);
    loR = Math.min(loR, p.armR); hiR = Math.max(hiR, p.armR);
    loL = Math.min(loL, p.armL); hiL = Math.max(hiL, p.armL);
  }
  ok(`${action} both arms really move, bounded`,
    hiR - loR > 0.45 && hiL - loL > 0.25 &&
    Math.max(Math.abs(loR), Math.abs(hiR),
      Math.abs(loL), Math.abs(hiL)) <= 0.75,
    `R ${loR}..${hiR} L ${loL}..${hiL}`);
}

const model = read('src/world3d/citizenModel.ts');
ok('overlay clips share idle mixer base',
  model.includes("type OverlayClip = 'fish' | 'serve' | 'tend'") &&
  model.includes("isOverlayClip(clip) ? 'idle' : clip"));
ok('serve/tend overlay drives arm bones after mixer',
  model.includes('actionPose(overlayAction,') &&
  model.includes("'UpperArm.R'") &&
  model.indexOf('mixer.update(dt)') <
    model.indexOf('actionPose(overlayAction,'));
ok('overlay cadence matches fallback, no per-frame clone',
  model.includes('overlayPhase += dt * 5.0') &&
  !model.includes('parentInv.clone()'));
ok('no new model asset', !model.includes('serve.glb') &&
  !model.includes('tend.glb') &&
  model.includes("CITIZEN_MODEL_URL =\n  '/models/citizen-quaternius-pruned.glb'"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
