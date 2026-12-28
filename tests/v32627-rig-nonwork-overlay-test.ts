// V3.2627 — rigged non-work animation (owner law
// 2026-12-23: movement/animation/characters realistic,
// every action its real animation). Independent source
// audit: the procedural fallback animates shopping
// (buy at shop/grand_market), playing, resting and
// talking, but clipForCitizen returned 'idle' for every
// non-WORKING state, so once the Quaternius GLB rig
// loads (the normal body) those citizens stood with
// idle arms while the fallback law said they act —
// the same class V3.2544/V3.2546 fixed for fish/serve/
// tend at work. Fix: buy/play/rest/talk join the rig
// overlay clips (idle base + actionPose arms, cadence
// matching the procedural branch), updateModelRigs
// passes the real break venue + conversation partner.
// Indoor venues (restaurant/cafe/theater/mosque) stay
// out: their dwellers are insideBuilding-hidden, so no
// visible rig pose is owed there. Also the buy pose
// itself snapped ~0.076rad at the inspect join and
// ~0.05rad at the cycle wrap (measured); its inspect
// wiggle now opens/closes at zero and the lower ends
// where the reach starts, like dig/fish continuity.
import { readFileSync } from 'node:fs';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2627', num(GAME_VERSION) >= 2627,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32627-rig-nonwork-overlay-test.ts'"));

const clip = (input: any) => clipForCitizen(input) as string;
// Shopping at an outdoor venue is the buy action.
ok('shop customer buys on rig',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'shop' }) === 'buy');
ok('grand market customer buys on rig',
  clip({ speed: 0, state: 'ON_BREAK', role: 'woman',
    breakThemeId: 'grand_market' }) === 'buy');
// Playing child, resting dweller, talking partner.
ok('playing child plays on rig',
  clip({ speed: 0, state: 'PLAYING', role: 'child' }) === 'play');
ok('garden rest rests on rig',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'garden' }) === 'rest');
ok('palace rest rests on rig',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'palace' }) === 'rest');
ok('waiting rests on rig',
  clip({ speed: 0, state: 'WAITING', role: 'man' }) === 'rest');
ok('talking partner talks on rig',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'garden', talking: true }) === 'talk');
// Walk still wins while actually moving.
ok('moving shopper walks',
  clip({ speed: 1, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'shop' }) === 'walk');
ok('moving talker walks',
  clip({ speed: 1, state: 'WAITING', role: 'man',
    talking: true }) === 'walk');
// V3.2632: no venue named = street-stroll dwell, rests.
ok('break without venue rests (street stroll)',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man' }) === 'rest');
ok('indoor venue dwell idles (hidden inside)',
  clip({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'restaurant' }) === 'idle');
// Work law unchanged.
ok('working fisher still fishes',
  clip({ speed: 0, state: 'WORKING', role: 'fisher',
    themeId: 'sea' }) === 'fish');
ok('working shopkeeper still serves',
  clip({ speed: 0, state: 'WORKING', role: 'shopkeeper',
    themeId: 'shop' }) === 'serve');
ok('working miner still punches',
  clip({ speed: 0, state: 'WORKING', role: 'miner',
    themeId: 'iron_mine' }) === 'punch');
// Caller wiring: real break venue + partner reach the rig.
const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('rig update passes break venue',
  agents.includes('a.activeBreakSpot?.themeId,\n        a.conversationPartnerId !== null, atWorkplace);'));
ok('rig update passes talking',
  agents.includes('breakThemeId, talking'));
// Overlay cadence matches the procedural branches.
const model = readFileSync('src/world3d/citizenModel.ts', 'utf8');
ok('overlay cadence per action',
  model.includes('OVERLAY_CADENCE') &&
  model.includes('buy: 3.2') && model.includes('play: 4.4') &&
  model.includes('rest: 1.6') && model.includes('talk: 3.6'));
// Buy pose continuity: no snap at joins or wrap, and
// the reach/inspect/lower beats still happen.
{
  let maxStep = 0;
  for (let p = 0; p < Math.PI * 4; p += 0.001) {
    const x = actionPose('buy', p);
    const y = actionPose('buy', p + 0.001);
    maxStep = Math.max(maxStep,
      Math.abs(x.armR - y.armR), Math.abs(x.armL - y.armL),
      Math.abs(x.bodyX - y.bodyX), Math.abs(x.bodyZ - y.bodyZ));
  }
  ok('buy pose continuous (max step < 0.01)',
    maxStep < 0.01, `maxStep=${maxStep.toFixed(4)}`);
  let minArmR = Infinity, maxArmR = -Infinity;
  for (let p = 0; p < Math.PI * 2; p += 0.01) {
    const r = actionPose('buy', p).armR;
    minArmR = Math.min(minArmR, r);
    maxArmR = Math.max(maxArmR, r);
  }
  ok('buy still reaches and lowers',
    minArmR < -1.0 && maxArmR > -0.3,
    `min=${minArmR.toFixed(3)} max=${maxArmR.toFixed(3)}`);
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
