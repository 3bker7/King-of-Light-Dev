// V3.2526 — craftsman work clip. Workshop/blacksmith/
// shoe-workshop staff carry role 'shopkeeper'
// (professionForTheme) while their procedural pose is
// hammer (actionForRole theme law), but clipForCitizen
// saw role only, so the rigged body idled at the bench
// — owner animation defect. Clip law now reads the
// same theme: hammer themes punch, serve themes idle.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionForRole } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2526',
  Number(GAME_VERSION.replace('V3.', '')) >= 2526, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32526-craftsman-work-clip-test.ts'"));

// The proven chain: pose law says hammer for these
// themes, role law says shopkeeper for their staff.
for (const themeId of ['workshop', 'blacksmith', 'shoe_workshop']) {
  ok(`${themeId} pose is hammer`,
    actionForRole('shopkeeper', themeId) === 'hammer');
  ok(`${themeId} rig punches at work`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: 'shopkeeper', themeId }) === 'punch');
}
// Serve themes keep honest serve clip — no fake punch.
for (const themeId of ['shop', 'grand_market', 'clothing_shop']) {
  ok(`${themeId} rig serves (serve)`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: 'shopkeeper', themeId }) === 'serve');
}
// Role law unchanged without a theme.
ok('miner still punches',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'miner' }) === 'punch');
ok('fisher fishes',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'fisher',
    themeId: 'sea' }) === 'fish');
ok('moving craftsman walks',
  clipForCitizen({ speed: 2, state: 'TO_WORK', role: 'shopkeeper',
    themeId: 'workshop' }) === 'walk');
ok('craftsman on break rests',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'shopkeeper',
    themeId: 'workshop' }) === 'rest');
// Wiring: rig update passes the agent's real work theme.
const pa = read('src/world3d/peopleAgents.ts');
ok('rig update passes work theme',
  /clipForCitizen\(\{[^}]*themeId/.test(pa));
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
