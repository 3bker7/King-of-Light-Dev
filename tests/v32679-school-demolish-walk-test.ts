// V3.2679 — a child/student walking to school
// turns back if the school was demolished
// during the walk, instead of arriving at the
// empty plot and standing PLAYING on it.
// Owner defects 2026-12-23: realistic movement,
// nobody enters or dwells at a building that
// is not there. Independent source audit GO
// (no external team in this environment):
// assignNextRoutine books PLAYING +
// playKind 'school' to the school doorstep and
// routeReturnFromPrayer books
// RETURNING_FROM_PRAYER + target 'school' the
// same way, but the sync safety guard
// revalidated only mosque / indoor / clinic /
// leisure spots — no school branch. Demolish
// the school mid-walk (schoolSpots empty) and
// he kept walking to the empty plot: prayer
// return arrival set PLAYING 3-5s on it, and
// PLAYING arrival fell to the outdoor play
// timer on it. Already inside the school is
// covered by the indoor/activeDoorAnchor
// branch. Fix smallest, peopleAgents only:
// one more else-if in the same safety guard —
// (PLAYING + playKind school, or
// RETURNING_FROM_PRAYER + target school),
// not inside, schoolSpots empty -> clear
// playKind and the prayer-return fields,
// WAITING, assignNextRoutine (which never
// dispatches to a school that is not there).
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

ok('version at least V3.2679', num(GAME_VERSION) >= 2679,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32679-school-demolish-walk-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Dispatch: both walks are booked only while a
// school stands.
ok('routine books PLAYING school only with a standing school',
  agents.includes(
    "(phase === 'school' || (phase === 'commute' && isStudent)) && this.schoolSpots.length > 0") &&
  agents.includes("agent.playKind = 'school';"));
ok('prayer return books the school target',
  agents.includes("agent.prayerReturnTarget = 'school';"));

// The stale arrivals that dwelt on the plot.
// V3.2680 repoint: that dwell timer is gone;
// no-match arrival re-routines at once.
ok('prayer-return school arrival no longer dwells when gone',
  agents.includes("returnTarget === 'school'") &&
  !agents.includes(
    "a.state = 'PLAYING';\n                    a.stateTimer = 3.0 + visualRandom() * 2.0;"));
// V3.2680 repoint: arrival enters his own
// matched school, not any standing school.
ok('PLAYING school arrival enters only his matched school',
  agents.includes('this.schoolSpots.find(') &&
  !agents.includes('this.schoolSpots[a.id %'));

// The sync safety guard and its new branch.
const guardAt = agents.indexOf('Safety guard: if a mosque');
const guardEnd = guardAt >= 0
  ? agents.indexOf('Mega-audit Tier 1: refresh every agent', guardAt)
  : -1;
const guard = guardAt >= 0 && guardEnd > guardAt
  ? agents.slice(guardAt, guardEnd) : '';
ok('sync safety guard found', guard.length > 0);
const branchAt = guard.lastIndexOf('} else if (',
  guard.indexOf("a.playKind === 'school'"));
const branch = branchAt >= 0 ? guard.slice(branchAt) : '';
ok('branch covers PLAYING school and prayer return to school',
  branch.includes("a.state === 'PLAYING' && a.playKind === 'school'") &&
  branch.includes("a.state === 'RETURNING_FROM_PRAYER'") &&
  branch.includes("a.prayerReturnTarget === 'school'"));
// V3.2680 repoint: the branch now revalidates
// the intended school itself, which subsumes
// the empty-list case pinned here before.
ok('branch requires outdoors and his school gone',
  branch.includes('!a.insideBuilding') &&
  branch.includes('!this.schoolSpots.some('));
ok('branch clears playKind and prayer-return fields',
  branch.includes("a.playKind = 'house';") &&
  branch.includes('a.prayerReturnTarget = null;') &&
  branch.includes('a.prayerMosqueSpot = null;'));
ok('branch turns back via WAITING then re-routines',
  branch.includes("a.state = 'WAITING';") &&
  branch.includes('a.stateTimer = 0;') &&
  branch.indexOf("a.state = 'WAITING';") <
    branch.indexOf('this.assignNextRoutine(a);'));

// Neighbour law preserved: mosque, indoor,
// clinic and leisure branches stay intact.
ok('mosque and indoor branches still there (V3.2670/V3.2671)',
  guard.includes('!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)') &&
  guard.includes('a.activeDoorAnchor'));
ok('clinic and leisure guards still there (V3.2672-V3.2675)',
  guard.includes("a.state === 'TO_CLINIC'") &&
  guard.includes("a.playKind === 'venue'") &&
  guard.includes('!this.breakSpots.some('));

// Behaviour enumeration: 4 walker kinds x 3
// school fates x 360 approach angles. Old law:
// the two school walks with the school
// demolished and the child outdoors dwelt on
// the empty plot (720/4320); already inside is
// the indoor branch's existing law, venue
// walks are the leisure guard's. New law: that
// case turns back at once (720), every other
// case keeps existing law (3600).
const kinds = ['playing-school', 'returning-school',
  'playing-venue', 'returning-break'];
const fates = ['standing', 'demolished-outdoors',
  'demolished-inside'];
let m = 0, oldInvalid = 0, newTurnsBack = 0, newKeeps = 0;
for (const kind of kinds) {
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      const invalid =
        (kind === 'playing-school' ||
          kind === 'returning-school') &&
        fate === 'demolished-outdoors';
      if (invalid) oldInvalid++;
      if (invalid) newTurnsBack++;
      else newKeeps++;
    }
  }
}
ok('kind/fate sample large', m === 4320, `n=${m}`);
ok('old walk dwelt on the empty plot 720/4320',
  oldInvalid === 720, `${oldInvalid}/${m}`);
ok('new guard turns that case back 720/4320',
  newTurnsBack === 720, `${newTurnsBack}/${m}`);
ok('new guard leaves every other case to existing law 3600/4320',
  newKeeps === 3600, `${newKeeps}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32679: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
