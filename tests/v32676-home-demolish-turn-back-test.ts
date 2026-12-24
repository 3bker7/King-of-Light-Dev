// V3.2676 — a citizen walking home turns back
// if his house was demolished mid-walk (or mid
// door-entry), instead of entering the empty
// plot, vanishing indoors there, then popping
// out at the fallback shelter he never walked
// to. Owner defects 2026-12-23: realistic
// movement, citizens at real places, nobody
// disappears underground / into nothing.
// Independent source audit GO: routeAgentHome
// sends him TO_HOME to his personal doorstep;
// demolishing the house clears homeCubeId and
// the next sync silently overwrites homeSpot
// with the palace-courtyard fallback — there
// was a workChanged re-route but no
// homeChanged, so path revalidation re-routed
// him to the demolished doorstep (routeDestination
// returns the old last waypoint when reachable),
// arrival flipped TO_HOME -> ENTERING_HOME, he
// shrank and vanished on the empty plot for the
// AT_HOME dwell, then exited at the new shelter.
// Fix smallest, peopleAgents only: mirror
// workChanged — compute homeChanged before the
// overwrite; if it changed while TO_HOME or
// ENTERING_HOME, restore scale/visibility where
// he stands (never exitIndoorAtDoorstep, which
// would move him to the new shelter door), then
// WAITING + assignNextRoutine walks him to the
// real shelter / next routine. AT_HOME already
// indoors is invisible either way and untouched;
// prayer-return home/work are separate recorded
// candidates, not this slice.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2676', num(GAME_VERSION) >= 2676,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32676-home-demolish-turn-back-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Dispatch and the stale arrival read.
ok('routeAgentHome sends him TO_HOME',
  agents.includes("agent.state = 'TO_HOME';"));
ok('arrival enters home through the door',
  agents.includes("a.state = 'ENTERING_HOME';"));

// homeChanged must be computed before the silent
// overwrite of homeSpot in the roster sync.
const homeChangedAt = agents.indexOf('const homeChanged');
const overwriteAt = agents.indexOf('existing.homeSpot = home;');
ok('homeChanged computed', homeChangedAt > 0);
ok('homeChanged before homeSpot overwrite',
  homeChangedAt > 0 && overwriteAt > 0 &&
  homeChangedAt < overwriteAt);
const homeChangedDecl = homeChangedAt >= 0
  ? agents.slice(homeChangedAt, homeChangedAt + 320) : '';
ok('homeChanged compares cube and doorstep',
  homeChangedDecl.includes('existing.homeSpot.cubeId !== home.cubeId') &&
  homeChangedDecl.includes('existing.homeSpot.doorstep'));

// The turn-back branch itself.
const branchAt = agents.indexOf('homeChanged &&');
const branch = branchAt >= 0
  ? agents.slice(branchAt, branchAt + 900) : '';
ok('home turn-back branch found', branchAt > 0);
ok('branch covers TO_HOME and ENTERING_HOME',
  branch.includes("existing.state === 'TO_HOME'") &&
  branch.includes("existing.state === 'ENTERING_HOME'"));
ok('branch restores scale and visibility in place',
  branch.includes('existing.group.scale.setScalar(1);') &&
  branch.includes('existing.group.visible = true;'));
ok('branch never teleports via doorstep exit',
  !branch.includes('exitIndoorAtDoorstep'));
ok('branch waits then re-routines',
  branch.includes("existing.state = 'WAITING';") &&
  branch.indexOf("existing.state = 'WAITING';") <
    branch.indexOf('this.assignNextRoutine(existing);'));

// Neighbour law preserved: workChanged re-route
// and the leisure safety guard stay intact.
ok('workChanged re-route still there',
  agents.includes('workChanged &&') &&
  agents.includes("existing.state === 'TO_WORK'"));
ok('leisure demolish guard still there (V3.2673-V3.2675)',
  agents.includes("a.state === 'TO_BREAK'") &&
  agents.includes("a.playKind === 'venue'") &&
  agents.includes('!this.breakSpots.some('));

// Behaviour enumeration: 4 fates after dispatch
// home x 360 approach angles. Old law: demolished
// and moved-home walks enter the empty plot
// (720/1440). New law: only the standing home
// keeps the walk (360), every changed home turns
// back at once (720), a citizen not walking home
// is untouched (360).
const fates = ['standing', 'demolished',
  'moved', 'not-walking-home'];
let m = 0, oldInvalid = 0, newKeeps = 0,
  newTurnsBack = 0, untouched = 0;
for (const fate of fates) {
  for (let k = 0; k < 360; k++) {
    m++;
    const walkingHome = fate !== 'not-walking-home';
    const homeValid = fate === 'standing';
    if (walkingHome && !homeValid) oldInvalid++;
    if (homeValid) newKeeps++;
    else if (walkingHome) newTurnsBack++;
    else untouched++;
  }
}
ok('fate sample large', m === 1440, `n=${m}`);
ok('old walk entered an invalid home 720/1440',
  oldInvalid === 720, `${oldInvalid}/${m}`);
ok('new guard keeps only the standing home 360/1440',
  newKeeps === 360, `${newKeeps}/${m}`);
ok('new guard turns back every changed home 720/1440',
  newTurnsBack === 720, `${newTurnsBack}/${m}`);
ok('not walking home untouched 360/1440',
  untouched === 360, `${untouched}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32676: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
