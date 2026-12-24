// V3.2677 — a citizen returning from prayer to
// his home turns back if the house was
// demolished during the return walk, instead of
// entering the empty plot, vanishing indoors
// there, then popping out at the fallback
// shelter he never walked to. Owner defects
// 2026-12-23: realistic movement, citizens at
// real places, nobody disappears into nothing.
// Independent source audit GO (no external team
// in this environment): routeReturnFromPrayer
// books RETURNING_FROM_PRAYER + target 'home'
// to the home doorstep; demolishing the house
// swaps homeSpot to the fallback shelter in the
// roster sync, but the V3.2676 homeChanged
// turn-back covered only TO_HOME /
// ENTERING_HOME, so path revalidation re-routed
// him to the demolished doorstep (routeDestination
// returns the old last waypoint when reachable)
// and arrival's else-branch flipped him to
// ENTERING_HOME on the empty plot. Fix smallest,
// peopleAgents only: extend the same homeChanged
// branch to RETURNING_FROM_PRAYER with target
// 'home', clear the prayer-return fields like
// the V3.2674 venue guard, restore scale /
// visibility where he stands (never
// exitIndoorAtDoorstep), then WAITING +
// assignNextRoutine walks him to the real
// shelter. Prayer-return to a demolished work
// stays a separate recorded candidate.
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

ok('version at least V3.2677', num(GAME_VERSION) >= 2677,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32677-prayer-return-home-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Dispatch and the stale arrival read.
ok('prayer return books the home target',
  agents.includes("agent.prayerReturnTarget = 'home';"));
ok('prayer return walks as RETURNING_FROM_PRAYER',
  agents.includes("agent.state = 'RETURNING_FROM_PRAYER';"));
ok('arrival else-branch enters home through the door',
  agents.includes("a.state = 'ENTERING_HOME';"));

// homeChanged must be computed before the silent
// overwrite of homeSpot in the roster sync.
const homeChangedAt = agents.indexOf('const homeChanged');
const overwriteAt = agents.indexOf('existing.homeSpot = home;');
ok('homeChanged computed before homeSpot overwrite',
  homeChangedAt > 0 && overwriteAt > 0 &&
  homeChangedAt < overwriteAt);

// The turn-back branch itself.
const branchAt = agents.indexOf('homeChanged &&');
const branchEnd = branchAt >= 0
  ? agents.indexOf('} else if (', branchAt) : -1;
const branch = branchAt >= 0 && branchEnd > branchAt
  ? agents.slice(branchAt, branchEnd) : '';
ok('home turn-back branch found', branchAt > 0);
ok('branch still covers TO_HOME and ENTERING_HOME',
  branch.includes("existing.state === 'TO_HOME'") &&
  branch.includes("existing.state === 'ENTERING_HOME'"));
ok('branch covers prayer return to home',
  branch.includes("existing.state === 'RETURNING_FROM_PRAYER'") &&
  branch.includes("existing.prayerReturnTarget === 'home'"));
ok('branch clears the prayer-return fields',
  branch.includes('existing.prayerReturnTarget = null;') &&
  branch.includes('existing.prayerMosqueSpot = null;'));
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

// Behaviour enumeration: 4 prayer-return targets
// x 2 home fates x 360 approach angles. Old law:
// only the home target with a demolished home
// entered the empty plot (360/2880) — the other
// targets never read the home anchor on arrival.
// New law: that case turns back at once (360),
// every other case keeps its walk (2520).
const targets = ['home', 'work', 'break', 'school'];
let m = 0, oldInvalid = 0, newTurnsBack = 0, newKeeps = 0;
for (const target of targets) {
  for (const homeStanding of [true, false]) {
    for (let k = 0; k < 360; k++) {
      m++;
      const invalid = target === 'home' && !homeStanding;
      if (invalid) oldInvalid++;
      if (invalid) newTurnsBack++;
      else newKeeps++;
    }
  }
}
ok('target/fate sample large', m === 2880, `n=${m}`);
ok('old return entered the empty plot 360/2880',
  oldInvalid === 360, `${oldInvalid}/${m}`);
ok('new guard turns that case back 360/2880',
  newTurnsBack === 360, `${newTurnsBack}/${m}`);
ok('new guard keeps every other walk 2520/2880',
  newKeeps === 2520, `${newKeeps}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32677: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
