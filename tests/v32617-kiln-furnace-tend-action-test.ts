// V3.2617 — kiln/furnace crews dug with a pickaxe at
// the furnace mouth. brick_kiln, glass_furnace and
// steel_furnace share the 'miner' profession (uniform
// and seat), and actionForRole fell through to the
// miner branch: 'dig' — both arms chopping at the
// frontage station, punch clip on the rig, while the
// speech line says he shapes and fires brick in the
// kiln. Owner law 2026-12-23: real animation for the
// real action, nobody digs where there is no mine
// face (same root V3.2571 fixed for grove/apiary
// hoeing). Fix: the three fire-industry themes tend
// the kiln/furnace, like grove hands tend palms.
// True mines/quarry keep dig; gear workshop keeps
// hammer; station mill cap is 0.45u for tend and dig
// alike, so nobody moves.
import { readFileSync } from 'node:fs';
import { actionForRole, actionPose }
  from '../src/world3d/actionPose';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { professionForTheme } from '../src/game/citizenLook';
import { millAnchorCap, millRadii }
  from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2617', num(GAME_VERSION) >= 2617,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32617-kiln-furnace-tend-action-test.ts'"));

for (const theme of ['brick_kiln', 'glass_furnace',
  'steel_furnace'] as const) {
  const role = professionForTheme(theme);
  ok(`${theme} keeps miner seat/uniform`, role === 'miner',
    String(role));
  const action = actionForRole(role ?? '', theme);
  ok(`${theme} tends the fire, never digs`,
    action === 'tend', action);
  ok(`${theme} rig plays tend overlay, not punch`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: role ?? '', themeId: theme }) === 'tend');
  ok(`${theme} station mill unchanged 0.45u`,
    millAnchorCap('WORKING', false, action, theme) === 0.45 &&
    millRadii('WORKING', false, action, theme)
      .join(',') === '0.2,0.35,0.45');
}

// Tend pose is alive work, not a statue: arms and torso
// move across the cycle.
const poses = [0, 1.1, 2.2, 3.3].map((p) =>
  actionPose('tend', p));
ok('tend pose moves arms and torso',
  new Set(poses.map((p) => p.armR.toFixed(3))).size > 2 &&
  new Set(poses.map((p) => p.bodyX.toFixed(3))).size > 2);

// Neighbours: real diggers keep digging, other station
// actions unchanged.
// V3.2634: oil_well left this list — its hand tends
// the pumps (v32634), he never digs at the well.
// V3.2638: gem_mine left this list — its hand tends
// sorting/polishing at the entrance (v32638).
for (const theme of ['coal_mine', 'iron_mine',
  'copper_mine', 'gold_mine', 'quarry'] as const) {
  ok(`${theme} still digs`,
    actionForRole(professionForTheme(theme) ?? '', theme)
      === 'dig');
}
ok('gear_workshop still hammers',
  actionForRole(professionForTheme('gear_workshop') ?? '',
    'gear_workshop') === 'hammer');
ok('blacksmith still hammers',
  actionForRole(professionForTheme('blacksmith') ?? '',
    'blacksmith') === 'hammer');
ok('rubber_grove still tends',
  actionForRole(professionForTheme('rubber_grove') ?? '',
    'rubber_grove') === 'tend');
ok('farm still hoes',
  actionForRole(professionForTheme('farm') ?? '', 'farm')
    === 'hoe');
ok('sea still fishes',
  actionForRole(professionForTheme('sea') ?? '', 'sea')
    === 'fish');
ok('shop still serves',
  actionForRole(professionForTheme('shop') ?? '', 'shop')
    === 'serve');
ok('forest still saws',
  actionForRole(professionForTheme('forest') ?? '', 'forest')
    === 'saw');
ok('bakery still kneads',
  actionForRole(professionForTheme('bakery') ?? '', 'bakery')
    === 'knead');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
