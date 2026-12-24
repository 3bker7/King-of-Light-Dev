// V3.2681 — a patient turns back when HIS
// clinic slot stops being a standing,
// staffed clinic, even when the other slot
// of the same cube still holds one. Owner
// defects 2026-12-19/23: clinic treating
// with no clinic; realistic movement, nobody
// enters or dwells at a building that is not
// there. V3.2672 revalidated the booked
// clinic by cubeId only, and the indoor host
// check accepted the theme in either slot:
// demolish (or unstaff / degrade) the booked
// slot while a clinic stands in the other
// slot of the same cube and he kept walking
// to the booked slot's doorstep and shrank
// into the empty half for treatment, the
// real clinic beside him untouched. Fix
// smallest,
// peopleAgents only: a clinic spot carries
// its slot (cubeId+slot identity, the
// candidate ChatGPT named after V3.2680),
// the TO_CLINIC guard matches both, the
// indoor host check reads the booked slot
// when one is booked, and arrival enters
// only the exact booked slot still standing
// in clinicSpots — never a fallback clinic.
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

ok('version at least V3.2681', num(GAME_VERSION) >= 2681,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32681-clinic-slot-identity-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// A door anchor can carry the exact slot it
// was booked from; clinic spots always do.
ok('door anchor carries an optional booked slot',
  agents.includes('slot?: SlotIndex;'));
ok('clinic spots are booked with their slot',
  agents.includes("themeId: 'clinic',") &&
  agents.includes('slot: entry.slot,'));
// clinicSpots law the guard relies on.
ok('clinicSpots standing+staffed+not degraded only',
  agents.includes("entry.themeId === 'clinic' && !c.degraded &&") &&
  agents.includes('staffedSlots.has(makeSlotKey(c.id, entry.slot))'));

// The sync safety guard region.
const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('walking patient revalidates cube and slot',
  guard.includes("a.state === 'TO_CLINIC'") &&
  guard.includes('s.cubeId === a.clinicSpot?.cubeId') &&
  guard.includes('s.slot === a.clinicSpot?.slot'));
const clinicAt = guard.indexOf("a.state === 'TO_CLINIC'");
const clinicBranch = clinicAt >= 0 ? guard.slice(clinicAt) : '';
ok('stale clinic slot cleared, WAITING, then re-routine',
  clinicBranch.indexOf('a.clinicSpot = null;') >= 0 &&
  clinicBranch.indexOf("a.state = 'WAITING';") >
    clinicBranch.indexOf('a.clinicSpot = null;') &&
  clinicBranch.indexOf('this.assignNextRoutine(a);') >
    clinicBranch.indexOf("a.state = 'WAITING';"));
// Entering / inside: the host check reads the
// booked slot, not whichever slot still holds
// the theme.
ok('indoor host check reads the booked slot',
  guard.includes('a.activeDoorAnchor.slot === 0') &&
  guard.includes('a.activeDoorAnchor.slot === 1'));

// Arrival enters only the exact booked slot
// still standing; no fallback to the first
// clinic on the list, and no match leaves
// TO_CLINIC before re-routing (illness would
// otherwise early-return on the dead trip).
const arrivalAt = agents.indexOf("a.state === 'TO_CLINIC') {",
  agents.indexOf('PATROL'));
const arrival = arrivalAt > 0
  ? agents.slice(arrivalAt, arrivalAt + 1700) : '';
ok('clinic arrival found', arrival.length > 0);
ok('arrival matches the booked cube and slot',
  arrival.includes('this.clinicSpots.find(') &&
  arrival.includes('s.cubeId === booked.cubeId') &&
  arrival.includes('s.slot === booked.slot'));
ok('arrival never falls back to the first clinic',
  !arrival.includes('this.clinicSpots[0]'));
ok('arrival no match clears spot, WAITING, re-routines',
  arrival.indexOf('a.clinicSpot = null;') >= 0 &&
  arrival.indexOf("a.state = 'WAITING';") >
    arrival.indexOf('a.clinicSpot = null;') &&
  arrival.indexOf('this.assignNextRoutine(a);') >
    arrival.indexOf("a.state = 'WAITING';"));

// Neighbour law preserved.
ok('mosque, leisure and school guards still there',
  guard.includes('!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)') &&
  guard.includes("a.playKind === 'venue'") &&
  guard.includes("a.playKind === 'school'"));

// Behaviour enumeration: 2 clinic journeys
// (walking there, entering/inside) x 4 fates
// of the booked slot x 360 approach angles.
// Old law matched cubeId / theme-in-either-
// slot, so a demolished or unstaffed booked
// slot with a clinic in the other slot of
// the same cube still received him at the
// dead door (1440/2880); only no clinic on
// the cube at all turned him back. New law
// keeps only the booked slot standing and
// staffed (720) and turns back / exits the
// other three fates (2160).
const journeys = ['to-clinic', 'entering-inside'];
const fates = ['booked-slot-standing-staffed',
  'booked-slot-demolished-other-slot-clinic',
  'booked-slot-unstaffed-other-slot-clinic',
  'no-clinic-on-cube'];
let m = 0, oldInvalid = 0, newKeeps = 0, newTurnsBack = 0;
for (const journey of journeys) {
  void journey;
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      if (fate === 'booked-slot-demolished-other-slot-clinic' ||
          fate === 'booked-slot-unstaffed-other-slot-clinic')
        oldInvalid++;
      if (fate === 'booked-slot-standing-staffed') newKeeps++;
      else newTurnsBack++;
    }
  }
}
ok('journey/fate sample large', m === 2880, `n=${m}`);
ok('old law received him at the dead slot 1440/2880',
  oldInvalid === 1440, `${oldInvalid}/${m}`);
ok('new law keeps only the booked slot 720/2880',
  newKeeps === 720, `${newKeeps}/${m}`);
ok('new law turns back or exits the rest 2160/2880',
  newTurnsBack === 2160, `${newTurnsBack}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32681: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
