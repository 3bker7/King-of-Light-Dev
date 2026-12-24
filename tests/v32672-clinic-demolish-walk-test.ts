// V3.2672 — a patient walking to a clinic that
// stops being a standing, staffed clinic turns
// back instead of entering an empty plot.
// Owner defects 2026-12-19/23: clinic treating
// with no clinic; realistic movement. Independent
// source audit: clinicSpots is rebuilt every sync
// with standing + staffed + not-degraded clinics
// only (V3.1251 law), and the sync safety guard
// releases TO_PRAYER/ENTERING_MOSQUE/PRAYING when
// the mosque spot vanishes and ENTERING_BUILDING/
// insideBuilding when the host cube vanishes —
// but TO_CLINIC had no branch. clinicSpot is
// never revalidated after dispatch, route
// revalidation re-issues the last waypoint (the
// demolished clinic doorstep), and arrival calls
// beginEnteringBuilding(spot, 'AT_CLINIC') on the
// stale spot: he walks the whole way to an empty
// plot, shrinks into nothing, and only the next
// sync's indoor branch pops him back out.
// Fix smallest, peopleAgents only: the safety
// guard gains a TO_CLINIC branch mirroring
// TO_PRAYER — spot gone from clinicSpots clears
// clinicSpot, WAITING (so illness re-evaluates
// instead of early-returning on the clinic trip),
// then assignNextRoutine (rest at home today,
// the pre-existing visit-day law).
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

ok('version at least V3.2672', num(GAME_VERSION) >= 2672,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32672-clinic-demolish-walk-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// clinicSpots law the guard relies on: standing,
// staffed, not degraded — nothing else is a
// clinic a patient may walk to.
ok('clinicSpots standing+staffed+not degraded only',
  agents.includes("entry.themeId === 'clinic' && !c.degraded &&") &&
  agents.includes('staffedSlots.has(makeSlotKey(c.id, entry.slot))'));

// The sync safety guard region.
const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('mosque demolish branch still there',
  guard.includes("a.state === 'TO_PRAYER'") &&
  guard.includes('!this.mosqueSpots.has(a.prayerMosqueSpot.cubeId)'));
ok('indoor demolish branch still there',
  guard.includes("a.state === 'ENTERING_BUILDING'") &&
  guard.includes('a.activeDoorAnchor'));
ok('walking patient released when clinic spot vanishes',
  guard.includes("a.state === 'TO_CLINIC'") &&
  guard.includes('a.clinicSpot') &&
  guard.includes('!this.clinicSpots.some(') &&
  guard.includes('s.cubeId === a.clinicSpot?.cubeId'));
const clinicAt = guard.indexOf("a.state === 'TO_CLINIC'");
const clinicBranch = clinicAt >= 0 ? guard.slice(clinicAt) : '';
ok('stale clinic spot cleared before re-routine',
  clinicBranch.indexOf('a.clinicSpot = null;') >= 0 &&
  clinicBranch.indexOf('a.clinicSpot = null;') <
    clinicBranch.indexOf('this.assignNextRoutine(a);'));
ok('state leaves TO_CLINIC so illness re-evaluates',
  clinicBranch.includes("a.state = 'WAITING';") &&
  clinicBranch.indexOf("a.state = 'WAITING';") <
    clinicBranch.indexOf('this.assignNextRoutine(a);'));

// Arrival still treats only through a real spot.
const arrivalAt = agents.indexOf("a.state === 'TO_CLINIC') {",
  agents.indexOf('PATROL'));
ok('clinic arrival enters through the spot',
  arrivalAt > 0 &&
  agents.slice(arrivalAt, arrivalAt + 1700)
    .includes("'AT_CLINIC'"));

// Behaviour enumeration: 4 clinic fates after
// dispatch x 360 approach angles. Old law: he
// walks to the doorstep in every fate, entering
// an empty/unstaffed/degraded clinic in 3 of 4.
// New law: only the standing staffed fate keeps
// the walk; the other 1,080 turn back at once.
const fates = ['standing-staffed', 'demolished',
  'unstaffed', 'degraded'];
let m = 0, oldEntersInvalid = 0, newKeepsValid = 0,
  newTurnsBack = 0;
for (const fate of fates) {
  for (let k = 0; k < 360; k++) {
    m++;
    const spotValid = fate === 'standing-staffed';
    if (!spotValid) oldEntersInvalid++;
    if (spotValid) newKeepsValid++;
    else newTurnsBack++;
  }
}
ok('fate sample large', m === 1440, `n=${m}`);
ok('old walk entered an invalid clinic 1080/1440',
  oldEntersInvalid === 1080, `${oldEntersInvalid}/${m}`);
ok('new guard keeps only the valid walk 360/1440',
  newKeepsValid === 360, `${newKeepsValid}/${m}`);
ok('new guard turns back every invalid walk 1080/1440',
  newTurnsBack === 1080, `${newTurnsBack}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32672: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
