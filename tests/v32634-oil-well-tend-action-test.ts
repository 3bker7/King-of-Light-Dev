// V3.2634 — the oil-well hand dug with a pickaxe at
// the pump station. oil_well wears the 'miner'
// profession (uniform and seat, citizenLook), and
// actionForRole fell through to the miner branch:
// 'dig' — both arms chopping at the frontage station,
// punch clip on the rig, pickaxe in the fallback
// hand — while his own work lines say he watches the
// pumping and inspects the pumps (peopleAgents
// THEME_ARRIVED_TEXT / work text). Owner law
// 2026-12-23: real animation for the real action,
// nobody digs where there is no mine face (same root
// V3.2617 fixed for kiln/furnace crews, V3.2618 for
// craft/pasture/orchard). Fix: oil_well tends the
// pumps. True mines/quarry keep dig and pickaxe;
// station mill cap is 0.45u for tend and dig alike,
// and the two flank work spots are untouched, so
// nobody moves.
import { readFileSync } from 'node:fs';
import { actionForRole, actionPose }
  from '../src/world3d/actionPose';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { professionForTheme } from '../src/game/citizenLook';
import { millAnchorCap, millRadii, fallbackToolFor }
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
ok('version at least V3.2634', num(GAME_VERSION) >= 2634,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32634-oil-well-tend-action-test.ts'"));

const role = professionForTheme('oil_well');
ok('oil_well keeps miner seat/uniform', role === 'miner',
  String(role));
const action = actionForRole(role ?? '', 'oil_well');
ok('oil_well tends the pumps, never digs',
  action === 'tend', action);
ok('oil_well rig plays tend overlay, not punch',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: role ?? '', themeId: 'oil_well' }) === 'tend');
ok('oil_well fallback hands empty, no pickaxe',
  fallbackToolFor(role ?? '', 'oil_well') === 'none',
  fallbackToolFor(role ?? '', 'oil_well'));
ok('oil_well station mill unchanged 0.45u',
  millAnchorCap('WORKING', false, action, 'oil_well') === 0.45 &&
  millRadii('WORKING', false, action, 'oil_well')
    .join(',') === '0.2,0.35,0.45');
ok('oil_well walking still walks',
  clipForCitizen({ speed: 1.2, state: 'WORKING',
    role: role ?? '', themeId: 'oil_well' }) === 'walk');

// Tend pose is alive work, not a statue: arms and torso
// move across the cycle.
const poses = [0, 1.1, 2.2, 3.3].map((p) =>
  actionPose('tend', p));
ok('tend pose moves arms and torso',
  new Set(poses.map((p) => p.armR.toFixed(3))).size > 2 &&
  new Set(poses.map((p) => p.bodyX.toFixed(3))).size > 2);

// Neighbours: real diggers keep digging with pickaxe,
// kiln/craft tend neighbours unchanged.
// V3.2638: gem_mine left this list — its hand tends
// sorting/polishing at the entrance (v32638).
for (const theme of ['coal_mine', 'iron_mine',
  'copper_mine', 'gold_mine', 'quarry'] as const) {
  const r = professionForTheme(theme) ?? '';
  ok(`${theme} still digs with pickaxe`,
    actionForRole(r, theme) === 'dig' &&
    fallbackToolFor(r, theme) === 'pickaxe' &&
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: r, themeId: theme }) === 'punch');
}
ok('brick_kiln still tends',
  actionForRole(professionForTheme('brick_kiln') ?? '',
    'brick_kiln') === 'tend');
ok('weaver still tends',
  actionForRole(professionForTheme('weaver') ?? '',
    'weaver') === 'tend');
ok('unknown-theme miner keeps legacy dig/pickaxe',
  actionForRole('miner') === 'dig' &&
  fallbackToolFor('miner') === 'pickaxe');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
