// V3.2636 — restaurant/cafe crew kneaded dough while
// carrying a serving tray. professionForTheme seats
// restaurant/cafe as 'baker' (citizenLook), and
// actionForRole had no restaurant/cafe theme branch, so
// the role fallback returned 'knead': the fallback body
// kneaded with a tray in the left hand (fallbackToolFor
// baker -> tray) and the GLB rig punched (knead is a
// strike action). Their own work lines say they prepare
// and SERVE meals/drinks (THEME_ARRIVED_TEXT[_2]:
// يقدّم الوجبات / يقدّم المشروبات) — same class as
// V3.2617/2618/2634 (action contradicts the real work,
// owner law 2026-12-23). Fix: restaurant/cafe theme ->
// 'serve', matching tray, serve overlay clip and the
// 0.45u doorstep station cap serve already carries.
// Bakery/mill keep kneading; nobody moves or earns
// differently.
import { readFileSync } from 'node:fs';
import { actionForRole, actionPose }
  from '../src/world3d/actionPose';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { professionForTheme } from '../src/game/citizenLook';
import {
  fallbackToolFor, millAnchorCap, millRadii,
  THEME_ARRIVED_TEXT, THEME_ARRIVED_TEXT_2,
} from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2636', num(GAME_VERSION) >= 2636,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32636-restaurant-cafe-serve-action-test.ts'"));

for (const themeId of ['restaurant', 'cafe'] as const) {
  const role = professionForTheme(themeId) ?? 'man';
  ok(`${themeId} seat profession is baker`, role === 'baker',
    role);
  ok(`${themeId} worker serves, never kneads`,
    actionForRole(role, themeId) === 'serve',
    actionForRole(role, themeId));
  ok(`${themeId} rig serve overlay, never punch`,
    clipForCitizen({ speed: 0, state: 'WORKING',
      role, themeId }) === 'serve',
    clipForCitizen({ speed: 0, state: 'WORKING',
      role, themeId }));
  ok(`${themeId} hand tool stays the serving tray`,
    fallbackToolFor(role, themeId) === 'tray',
    fallbackToolFor(role, themeId));
  ok(`${themeId} work line is serving`,
    THEME_ARRIVED_TEXT_2[themeId].includes('يقدّم'),
    THEME_ARRIVED_TEXT_2[themeId]);
  ok(`${themeId} first work line prepares food/drink`,
    /يجهّز الطعام|يعدّ المشروبات/
      .test(THEME_ARRIVED_TEXT[themeId]),
    THEME_ARRIVED_TEXT[themeId]);
}

// Honest neighbours keep their real actions.
ok('bakery still kneads',
  actionForRole('baker', 'bakery') === 'knead');
ok('bakery rig still knead-punches',
  clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'baker', themeId: 'bakery' }) === 'punch');
ok('mill still kneads',
  actionForRole('miller', 'mill') === 'knead');
ok('shop still serves',
  actionForRole('shopkeeper', 'shop') === 'serve');
ok('kiln still tends',
  actionForRole('miner', 'brick_kiln') === 'tend');
ok('oil well still tends',
  actionForRole('miner', 'oil_well') === 'tend');
ok('weaver still tends',
  actionForRole('shopkeeper', 'weaver') === 'tend');
ok('miner still digs',
  actionForRole('miner', 'iron_mine') === 'dig');
ok('theme-less baker still kneads (legacy role law)',
  actionForRole('baker') === 'knead');

// Serve is a doorstep station action: same 0.45u cap
// and radii knead carried, so nobody drifts farther.
ok('serve station cap 0.45u',
  millAnchorCap('WORKING', false, 'serve', 'restaurant')
    === 0.45);
ok('serve station radii match knead radii',
  JSON.stringify(millRadii('WORKING', false, 'serve'))
    === JSON.stringify(millRadii('WORKING', false, 'knead')));

// Serve pose really moves both arms and is not the
// knead waveform renamed.
let loR = Infinity, hiR = -Infinity;
let loL = Infinity, hiL = -Infinity;
let differs = false;
for (let i = 0; i <= 200; i++) {
  const p = (i / 200) * Math.PI * 2;
  const s = actionPose('serve', p);
  const k = actionPose('knead', p);
  loR = Math.min(loR, s.armR); hiR = Math.max(hiR, s.armR);
  loL = Math.min(loL, s.armL); hiL = Math.max(hiL, s.armL);
  if (Math.abs(s.armR - k.armR) > 0.05
      || Math.abs(s.bodyX - k.bodyX) > 0.05) differs = true;
}
ok('serve arms move through the cycle',
  hiR - loR > 0.3 && hiL - loL > 0.2,
  `${hiR - loR} ${hiL - loL}`);
ok('serve pose differs from knead pose', differs);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
