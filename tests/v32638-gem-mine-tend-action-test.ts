// V3.2638 — the gem-mine hand dug with a pickaxe at
// the sorting entrance. gem_mine wears the 'miner'
// profession (uniform and seat, citizenLook), and
// actionForRole fell through to the miner branch:
// 'dig' — pickaxe chopping on the fallback body and
// punch clip on the rig — while his own work lines
// say he sorts and polishes gems at the entrance
// (peopleAgents arrived/work text). Owner law
// 2026-12-23:
// real animation for the real action (same root
// V3.2617 kilns, V3.2634 oil well, V3.2636 cafe).
// Fix: gem_mine tends the sorting/polishing work.
// True mines/quarry keep dig and pickaxe; station
// mill cap is 0.45u for tend and dig alike, and the
// three flank work spots are untouched, so nobody
// moves.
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
ok('version at least V3.2638', num(GAME_VERSION) >= 2638,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32638-gem-mine-tend-action-test.ts'"));

const agentsSrc = readFileSync(
  'src/world3d/peopleAgents.ts', 'utf8');
ok('work lines still say sort/polish at entrance',
  agentsSrc.includes('يفرز الجواهر عند مدخل') &&
  agentsSrc.includes('يصقل الجواهر عند مدخل'));
const role = professionForTheme('gem_mine');
ok('gem_mine keeps miner seat/uniform', role === 'miner',
  String(role));
const action = actionForRole(role ?? '', 'gem_mine');
ok('gem_mine tends sorting/polishing, never digs',
  action === 'tend', action);
ok('gem_mine rig plays tend overlay, not punch',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: role ?? '', themeId: 'gem_mine' }) === 'tend');
ok('gem_mine fallback hands empty, no pickaxe',
  fallbackToolFor(role ?? '', 'gem_mine') === 'none',
  fallbackToolFor(role ?? '', 'gem_mine'));
ok('gem_mine station mill unchanged 0.45u',
  millAnchorCap('WORKING', false, action, 'gem_mine') === 0.45 &&
  millRadii('WORKING', false, action, 'gem_mine')
    .join(',') === '0.2,0.35,0.45');
ok('gem_mine walking still walks',
  clipForCitizen({ speed: 1.2, state: 'WORKING',
    role: role ?? '', themeId: 'gem_mine' }) === 'walk');

const poses = [0, 1.1, 2.2, 3.3].map((p) =>
  actionPose('tend', p));
ok('tend pose moves arms and torso',
  new Set(poses.map((p) => p.armR.toFixed(3))).size > 2 &&
  new Set(poses.map((p) => p.bodyX.toFixed(3))).size > 2);

for (const theme of ['coal_mine', 'iron_mine',
  'copper_mine', 'gold_mine', 'quarry'] as const) {
  const r = professionForTheme(theme) ?? '';
  ok(`${theme} still digs with pickaxe`,
    actionForRole(r, theme) === 'dig' &&
    fallbackToolFor(r, theme) === 'pickaxe' &&
    clipForCitizen({ speed: 0, state: 'WORKING',
      role: r, themeId: theme }) === 'punch');
}
ok('oil_well still tends',
  actionForRole(professionForTheme('oil_well') ?? '',
    'oil_well') === 'tend');
ok('brick_kiln still tends',
  actionForRole(professionForTheme('brick_kiln') ?? '',
    'brick_kiln') === 'tend');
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
