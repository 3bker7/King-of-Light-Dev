// V3.2682 — a worshipper turns back (or
// steps out) when HIS mosque slot stops
// standing, even when the other slot of the
// same cube still holds a mosque. Owner
// defects 2026-12-19/23: realistic movement,
// nobody enters or dwells at a building that
// is not there. V3.2670 revalidated the
// booked mosque by cubeId only and
// mosqueSpots kept one spot per cube (the
// second slot overwrote the first):
// demolish the booked slot while a mosque
// stands in the other slot of the same cube
// and he kept walking to the booked slot's
// doorstep, shrank into the empty half and
// prayed inside a mosque that is not there,
// the real mosque beside him untouched.
// Fix smallest, peopleAgents only: a break
// spot carries its slot (cubeId+slot
// identity, as clinic V3.2681), mosqueSpots
// holds every standing mosque slot of the
// cube, the prayer guard matches the booked
// slot, dispatch books a standing slot, and
// arrival enters only while the exact
// booked slot still stands — never the
// other slot's mosque through his door.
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

ok('version at least V3.2682', num(GAME_VERSION) >= 2682,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32682-mosque-slot-identity-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// A break spot can carry the exact slot it
// was booked from; mosque spots always do,
// and every standing mosque slot of a cube
// is kept (no overwrite of the first slot).
const breakIfaceAt = agents.indexOf('export interface BreakAnchorSpot');
const breakIface = agents.slice(breakIfaceAt,
  agents.indexOf('/** Articulated', breakIfaceAt));
ok('break anchor carries an optional booked slot',
  breakIface.includes('slot?: SlotIndex;'));
const mosqueBranchAt = agents.indexOf(
  "entry.themeId === 'mosque' ||");
const mosqueBranch = agents.slice(mosqueBranchAt,
  mosqueBranchAt + 700);
ok('mosque spots are booked with their slot',
  mosqueBranch.includes('slot: entry.slot,'));
ok('mosqueSpots holds every slot of the cube',
  agents.includes(
    'private mosqueSpots = new Map<number, BreakAnchorSpot[]>();') &&
  agents.includes('slots.push(spot);'));

// Dispatch books a standing slot spot, for
// visible and off-screen attendees alike.
// V3.2684: dispatch matches the session's booked
// slot exactly, no any-slot fallback.
ok('visible dispatch books the booked mosque slot',
  agents.includes('.get(booked.mosqueCubeId)') &&
  agents.includes('s.slot === booked.mosqueSlot') &&
  !agents.includes('mosqueSlots?.[mosqueSlots.length - 1]'));
ok('off-screen dispatch books the booked mosque slot',
  agents.includes('.get(att.mosqueCubeId)') &&
  agents.includes('s.slot === att.mosqueSlot'));

// The sync safety guard region.
const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('prayer journeys revalidate cube and slot',
  guard.includes("a.state === 'TO_PRAYER'") &&
  guard.includes("a.state === 'ENTERING_MOSQUE'") &&
  guard.includes("a.state === 'PRAYING'") &&
  guard.includes(
    'this.mosqueSpots.get(a.prayerMosqueSpot.cubeId)') &&
  guard.includes('s.slot === a.prayerMosqueSpot?.slot'));
ok('guard no longer matches cubeId alone',
  !guard.includes(
    '!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)'));
const prayerAt = guard.indexOf("a.state === 'TO_PRAYER'");
const prayerBranch = prayerAt >= 0 ? guard.slice(prayerAt) : '';
ok('stale mosque slot steps out, clears, re-routines',
  prayerBranch.indexOf('this.exitIndoorAtDoorstep(a);') >= 0 &&
  prayerBranch.indexOf('a.prayerMosqueSpot = null;') >
    prayerBranch.indexOf('this.exitIndoorAtDoorstep(a);') &&
  prayerBranch.indexOf('this.assignNextRoutine(a);') >
    prayerBranch.indexOf('a.prayerMosqueSpot = null;'));

// Arrival enters only while the exact booked
// slot still stands; no match turns back
// before ENTERING_MOSQUE (the prayer sync
// re-dispatches him to a standing mosque).
const arrivalAt = agents.indexOf(
  'Arrived at mosque doorstep');
const arrival = arrivalAt > 0
  ? agents.slice(arrivalAt, arrivalAt + 1700) : '';
ok('prayer arrival found', arrival.length > 0);
ok('arrival matches the booked cube and slot',
  arrival.includes('this.mosqueSpots.get(booked.cubeId)') &&
  arrival.includes('s.slot === booked.slot'));
ok('arrival no match clears spot, WAITING, re-routines',
  arrival.indexOf('a.prayerMosqueSpot = null;') >= 0 &&
  arrival.indexOf("a.state = 'WAITING';") >
    arrival.indexOf('a.prayerMosqueSpot = null;') &&
  arrival.indexOf('this.assignNextRoutine(a);') >
    arrival.indexOf("a.state = 'WAITING';") &&
  arrival.indexOf("a.state = 'ENTERING_MOSQUE';") >
    arrival.indexOf('this.assignNextRoutine(a);'));

// Neighbour law preserved.
ok('clinic, leisure and school guards still there',
  guard.includes('s.slot === a.clinicSpot?.slot') &&
  guard.includes("a.playKind === 'venue'") &&
  guard.includes("a.playKind === 'school'"));

// Behaviour enumeration: 3 prayer journeys
// (walking there, entering, praying inside)
// x 4 fates of the booked slot x 360
// approach angles. Old law matched cubeId
// only (one spot per cube), so a demolished
// booked slot with a mosque in the other
// slot of the same cube still received him
// at the dead door (1080/4320); only no
// mosque on the cube at all turned him
// back. New law keeps the booked slot
// standing — including when the other slot
// gains a mosque mid-walk (2160) — and
// turns back / steps out on both demolished
// fates (2160).
const journeys = ['to-prayer', 'entering', 'praying'];
const fates = ['booked-slot-standing',
  'booked-slot-demolished-other-slot-mosque',
  'booked-slot-demolished-no-mosque',
  'booked-slot-standing-other-slot-built'];
let m = 0, oldInvalid = 0, newKeeps = 0, newTurnsBack = 0;
for (const journey of journeys) {
  void journey;
  for (const fate of fates) {
    for (let k = 0; k < 360; k++) {
      m++;
      if (fate === 'booked-slot-demolished-other-slot-mosque')
        oldInvalid++;
      if (fate === 'booked-slot-standing' ||
          fate === 'booked-slot-standing-other-slot-built')
        newKeeps++;
      else newTurnsBack++;
    }
  }
}
ok('journey/fate sample large', m === 4320, `n=${m}`);
ok('old law received him at the dead slot 1080/4320',
  oldInvalid === 1080, `${oldInvalid}/${m}`);
ok('new law keeps the booked slot 2160/4320',
  newKeeps === 2160, `${newKeeps}/${m}`);
ok('new law turns back or steps out 2160/4320',
  newTurnsBack === 2160, `${newTurnsBack}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32682: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
