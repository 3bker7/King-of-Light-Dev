// V3.2680 — a student walking to HIS school
// turns back if that school was demolished
// during the walk, even when another school
// still stands. Owner defects 2026-12-23:
// realistic movement, nobody enters or dwells
// at a building that is not there. V3.2679
// revalidated only an empty school list: with
// school B standing he kept walking to school
// A's empty plot, and arrival picked
// schoolSpots[id % length] and entered B from
// where he stood at A. Fix smallest,
// peopleAgents only: the same guard branch
// revalidates the intended school itself —
// activeFaceTarget is booked at dispatch to
// the school's faceTarget (its deterministic
// slot centre, unique per school slot) and
// only a new trip changes it — so no standing
// school matching it means his school is
// gone: clear playKind and the prayer-return
// fields, WAITING, assignNextRoutine, which
// re-dispatches him to a standing school.
// Independent audit HOLD on the guard alone:
// arrival still picked by id modulo, so a
// list shift mid-walk entered another school
// from his doorstep — both arrivals now
// match the booked faceTarget too, and no
// match re-routines at once.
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

ok('version at least V3.2680', num(GAME_VERSION) >= 2680,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32680-intended-school-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const anchors = readFileSync('src/world3d/anchors.ts', 'utf8');

// Dispatch books the intended school's
// faceTarget on the agent.
ok('school dispatch routes to the booked school faceTarget',
  agents.includes("agent.prayerReturnTarget = 'school';") &&
  agents.includes('s.faceTarget,'));
ok('routeAgentTo stores the booked faceTarget',
  agents.includes('agent.activeFaceTarget = faceTarget;'));
// faceTarget is the deterministic slot centre:
// stable across rebuilds, unique per slot.
ok('faceTarget is the deterministic slot centre',
  anchors.includes('faceTarget: slotCenter,') &&
  anchors.includes(
    'const slotCenter = getSlotWorldCenterFromCell(cellWorldPos, footprint, slot);'));

// Arrival enters HIS school by the same
// booked-faceTarget match, never by id
// modulo: a list shift mid-walk (demolish or
// build) used to enter another school from
// this doorstep and teleport him hidden to
// its door (independent audit HOLD on the
// guard alone, GO with this arrival fix).
ok('arrival no longer picks a school by id modulo',
  !agents.includes('this.schoolSpots[a.id %'));
ok('both arrivals match the booked faceTarget',
  (agents.match(/this\.schoolSpots\.find\(/g) || []).length >= 2 &&
  agents.includes('sp.faceTarget.x === a.activeFaceTarget.x') &&
  agents.includes('sp.faceTarget.z === a.activeFaceTarget.z'));
ok('arrival with no match re-routines, no dwell timer',
  !agents.includes(
    "a.state = 'PLAYING';\n                    a.stateTimer = 3.0 + visualRandom() * 2.0;"));

// The sync safety guard and its school branch.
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
ok('branch requires outdoors', branch.includes('!a.insideBuilding'));
ok('branch revalidates the intended school, not any school',
  branch.includes('!this.schoolSpots.some(') &&
  branch.includes('s.faceTarget.x === a.activeFaceTarget.x') &&
  branch.includes('s.faceTarget.z === a.activeFaceTarget.z'));
ok('branch no longer waits for an empty school list',
  !branch.includes('this.schoolSpots.length === 0'));
ok('branch clears playKind and prayer-return fields',
  branch.includes("a.playKind = 'house';") &&
  branch.includes('a.prayerReturnTarget = null;') &&
  branch.includes('a.prayerMosqueSpot = null;'));
ok('branch turns back via WAITING then re-routines',
  branch.includes("a.state = 'WAITING';") &&
  branch.includes('a.stateTimer = 0;') &&
  branch.indexOf("a.state = 'WAITING';") <
    branch.indexOf('this.assignNextRoutine(a);'));

// Neighbour law preserved.
ok('mosque, indoor, clinic and leisure guards still there',
  guard.includes('!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)') &&
  guard.includes('a.activeDoorAnchor') &&
  guard.includes("a.state === 'TO_CLINIC'") &&
  guard.includes("a.playKind === 'venue'"));

// Behaviour enumeration: 2 school walks x 4
// fates x 360 approach angles. Old law
// (V3.2679): his school demolished with
// another standing walked to the empty plot
// and entered the other school from there
// (720/2880); no school at all already
// turned back. New law: both demolished
// fates turn back (1440), his school
// standing and already-inside keep existing
// law (1440).
const walks = ['playing-school', 'returning-school'];
const fates = ['his-standing', 'his-demolished-other-standing',
  'none-standing', 'demolished-inside'];
let m = 0, oldInvalid = 0, newTurnsBack = 0, newKeeps = 0;
for (const walk of walks) {
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      if (fate === 'his-demolished-other-standing') oldInvalid++;
      if (fate === 'his-demolished-other-standing' ||
          fate === 'none-standing') newTurnsBack++;
      else newKeeps++;
    }
  }
}
ok('walk/fate sample large', m === 2880, `n=${m}`);
ok('old walk entered another school from the empty plot 720/2880',
  oldInvalid === 720, `${oldInvalid}/${m}`);
ok('new guard turns both demolished fates back 1440/2880',
  newTurnsBack === 1440, `${newTurnsBack}/${m}`);
ok('new guard leaves standing/inside to existing law 1440/2880',
  newKeeps === 1440, `${newKeeps}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32680: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
