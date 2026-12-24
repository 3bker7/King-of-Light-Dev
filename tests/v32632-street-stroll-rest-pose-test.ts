// V3.2632 — street-stroll rest pose, both bodies
// (owner law 2026-12-23: realistic movement/animation,
// never a statue). A leisure outing to the open road
// sets activeBreakSpot=null; that ON_BREAK dwell fell
// through every pose branch to a 0.02rad torso sway
// with limbs settling to rest on the procedural body,
// and clipForCitizen returned 'idle' for the GLB rig —
// while garden/palace dwellers rest in both layers.
// Between mill walks the street stroller stood frozen.
// He now takes the same outdoor rest pose (breathing
// arms, weight-shifting legs, torso, bob, cadence 1.6)
// procedurally and as the rig overlay. Conversation
// still pre-empts, milling still walks, indoor venues
// stay hidden/idle on the rig.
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

ok('version at least V3.2632', num(GAME_VERSION) >= 2632,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32632-street-stroll-rest-pose-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
// Provenance: the road outing really has no break spot.
ok('street outing clears break spot',
  agents.includes("dest.kind === 'street'") &&
  agents.includes('agent.activeBreakSpot = null;'));
// Procedural: street dwell joins the rest branch and is
// exempt from the settle-limbs overwrite after it.
ok('procedural street dwell rests',
  agents.includes("(!a.activeBreakSpot ||\n" +
    "                  a.activeBreakSpot.themeId === 'garden' ||"));
ok('rest pose not overwritten by settle',
  agents.includes("(!a.activeBreakSpot ||\n" +
    "                a.activeBreakSpot.themeId === 'shop' ||"));
ok('rest branch stays visible-outdoors only',
  agents.includes('a.group.visible && !a.insideBuilding &&\n' +
    "            (a.state === 'WAITING'"));
// Conversation and milling still pre-empt the dwell pose.
ok('conversation pre-empts dwell pose',
  agents.indexOf('this.stepConversation(a, dt)') >= 0 &&
  agents.indexOf('this.stepConversation(a, dt)') <
    agents.indexOf("const restPose = actionPose('rest',"));
ok('milling pre-empts dwell pose',
  agents.indexOf('this.stepMill(a, dt)') >= 0 &&
  agents.indexOf('this.stepMill(a, dt)') <
    agents.indexOf("const restPose = actionPose('rest',"));

// Rig: street ON_BREAK rests like garden/palace.
ok('rig street break rests',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man' })
    === 'rest');
ok('rig garden break still rests',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'garden' }) === 'rest');
ok('rig palace break still rests',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'palace' }) === 'rest');
// Neighbours unchanged.
ok('rig shop break still buys',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'shop' }) === 'buy');
ok('rig indoor break still idle (hidden inside)',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'mosque' }) === 'idle' &&
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    breakThemeId: 'restaurant' }) === 'idle');
ok('rig talking still talks over street rest',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'man',
    talking: true }) === 'talk');
ok('rig milling street walker still walks',
  clipForCitizen({ speed: 1, state: 'ON_BREAK', role: 'man' })
    === 'walk');
ok('rig waiting still rests',
  clipForCitizen({ speed: 0, state: 'WAITING', role: 'man' })
    === 'rest');

// Rest pose is plainly alive: arms breathe, weight shifts.
{
  let minArm = Infinity, maxArm = -Infinity;
  let minLeg = Infinity, maxLeg = -Infinity;
  for (let p = 0; p < Math.PI * 4; p += 0.01) {
    const pose = actionPose('rest', p);
    minArm = Math.min(minArm, pose.armR);
    maxArm = Math.max(maxArm, pose.armR);
    minLeg = Math.min(minLeg, pose.legL);
    maxLeg = Math.max(maxLeg, pose.legL);
  }
  ok('rest pose arms breathe and legs shift',
    maxArm - minArm > 0.3 && maxLeg - minLeg > 0.1,
    `arm=${(maxArm - minArm).toFixed(3)} ` +
    `leg=${(maxLeg - minLeg).toFixed(3)}`);
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
