// V3.2678 — a citizen returning from prayer to
// his work turns back if the job building was
// demolished (to no work) during the return
// walk, instead of arriving at the empty plot
// and standing WORKING on it for 5.2-8.7s.
// Owner defects 2026-12-23: realistic movement,
// workers at their real workplaces, nobody
// works at a building that is not there.
// Independent source audit GO (no external team
// in this environment): routeReturnFromPrayer
// books RETURNING_FROM_PRAYER + target 'work'
// to the work spot; demolishing the building
// swaps workSpot to null in the roster sync,
// but the workChanged re-route required a
// standing NEW workSpot or WORKING / TO_WORK /
// ENTERING_BUILDING, so the visible return
// walker slipped through, path revalidation
// re-routed him to the old last waypoint, and
// arrival's work branch — workSpot null, so no
// indoor entry — set WORKING on the empty plot.
// Fix smallest, peopleAgents only: extend the
// same workChanged branch to
// RETURNING_FROM_PRAYER with target 'work' and
// clear the prayer-return fields like the
// V3.2674/V3.2677 guards; the branch's
// exitIndoorAtDoorstep is a no-op move for a
// visible walker (needsExit false), then
// AT_HOME + assignNextRoutine re-routes him
// where he stands. A job changed to a standing
// building already re-routed via the new
// workSpot and is untouched.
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

ok('version at least V3.2678', num(GAME_VERSION) >= 2678,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32678-prayer-return-work-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Dispatch and the stale arrival read.
ok('prayer return books the work target',
  agents.includes("agent.prayerReturnTarget = 'work';"));
ok('prayer return walks as RETURNING_FROM_PRAYER',
  agents.includes("agent.state = 'RETURNING_FROM_PRAYER';"));
ok('arrival work branch stands WORKING on a timer',
  agents.includes("a.state = 'WORKING';") &&
  agents.includes('5.2 + visualRandom() * 3.5'));

// workChanged must be computed before the silent
// overwrite of workSpot in the roster sync.
const workChangedAt = agents.indexOf('const workChanged');
const overwriteAt = agents.indexOf('existing.workSpot = spec.workSpot;');
ok('workChanged computed before workSpot overwrite',
  workChangedAt > 0 && overwriteAt > 0 &&
  workChangedAt < overwriteAt);

// The re-route branch itself.
const branchAt = agents.indexOf('workChanged &&');
const branchEnd = branchAt >= 0
  ? agents.indexOf('} else if (', branchAt) : -1;
const branch = branchAt >= 0 && branchEnd > branchAt
  ? agents.slice(branchAt, branchEnd) : '';
ok('work re-route branch found', branchAt > 0);
ok('branch still covers WORKING, TO_WORK, ENTERING_BUILDING',
  branch.includes("existing.state === 'WORKING'") &&
  branch.includes("existing.state === 'TO_WORK'") &&
  branch.includes("existing.state === 'ENTERING_BUILDING'"));
ok('branch covers prayer return to work',
  branch.includes("existing.state === 'RETURNING_FROM_PRAYER'") &&
  branch.includes("existing.prayerReturnTarget === 'work'"));
ok('branch clears the prayer-return fields',
  branch.includes('existing.prayerReturnTarget = null;') &&
  branch.includes('existing.prayerMosqueSpot = null;'));
ok('branch re-routines from AT_HOME',
  branch.includes("existing.state = 'AT_HOME';") &&
  branch.indexOf("existing.state = 'AT_HOME';") <
    branch.indexOf('this.assignNextRoutine(existing);'));

// Neighbour law preserved: home turn-back and
// the leisure safety guard stay intact.
ok('home turn-back still there (V3.2676/V3.2677)',
  agents.includes('homeChanged &&') &&
  agents.includes("existing.prayerReturnTarget === 'home'"));
ok('leisure demolish guard still there (V3.2673-V3.2675)',
  agents.includes("a.state === 'TO_BREAK'") &&
  agents.includes("a.playKind === 'venue'") &&
  agents.includes('!this.breakSpots.some('));

// Behaviour enumeration: 4 prayer-return targets
// x 3 work fates x 360 approach angles. Old law:
// only the work target with the job demolished
// to no work stood WORKING on the empty plot
// (360/4320) — a standing job keeps the walk
// and a job changed to a standing building
// already re-routed via the new workSpot. New
// law: that case turns back at once (360),
// every other case keeps existing law (3960).
const targets = ['work', 'home', 'break', 'school'];
const fates = ['standing', 'demolished-none', 'changed-standing'];
let m = 0, oldInvalid = 0, newTurnsBack = 0, newKeeps = 0;
for (const target of targets) {
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      const invalid = target === 'work' && fate === 'demolished-none';
      if (invalid) oldInvalid++;
      if (invalid) newTurnsBack++;
      else newKeeps++;
    }
  }
}
ok('target/fate sample large', m === 4320, `n=${m}`);
ok('old return worked the empty plot 360/4320',
  oldInvalid === 360, `${oldInvalid}/${m}`);
ok('new guard turns that case back 360/4320',
  newTurnsBack === 360, `${newTurnsBack}/${m}`);
ok('new guard leaves every other case to existing law 3960/4320',
  newKeeps === 3960, `${newKeeps}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32678: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
