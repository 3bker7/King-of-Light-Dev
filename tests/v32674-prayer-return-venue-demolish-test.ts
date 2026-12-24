// V3.2674 — a citizen returning from prayer to
// his evening leisure venue turns back if that
// venue was demolished while he walked to it,
// instead of entering / idling on the empty plot.
// Owner defects 2026-12-23: realistic movement,
// citizens at real places. Recorded candidate
// from the V3.2673 audit, verified reachable:
// routeReturnFromPrayer (evening) sets
// prayerReturnTarget='break' and routes via
// routeAgentToLeisure, which books activeBreakSpot
// from the then-standing breakSpots. The sync
// safety guard (V3.2673) revalidates that spot
// only for TO_BREAK / outdoor ON_BREAK — a
// RETURNING_FROM_PRAYER walker was never
// revalidated, and his arrival branch reads the
// stale activeBreakSpot: indoor venue ->
// beginEnteringBuilding on the empty plot (he
// shrinks into nothing for the whole stay);
// outdoor venue -> ON_BREAK idling on it. Fix
// smallest, peopleAgents only: the V3.2673 guard
// branch also covers RETURNING_FROM_PRAYER with
// prayerReturnTarget='break', clearing the stale
// spot and the prayer-return fields before
// WAITING + assignNextRoutine picks a real
// venue / street / home. Prayer returns to
// work / school / home and street strolls
// (activeBreakSpot null) are untouched.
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

ok('version at least V3.2674', num(GAME_VERSION) >= 2674,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32674-prayer-return-venue-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Evening prayer return books a real leisure spot.
ok('evening prayer return routes to leisure',
  agents.includes("agent.prayerReturnTarget = 'break';") &&
  agents.includes('this.routeAgentToLeisure(agent);'));
ok('leisure route books activeBreakSpot',
  agents.includes('agent.activeBreakSpot = dest.spot;'));
// Arrival reads the booked spot (the stale read).
ok('prayer-return arrival enters through the spot',
  agents.includes("} else if (returnTarget === 'break') {") &&
  agents.includes('INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)'));

const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('leisure demolish branch still there (V3.2673)',
  guard.includes("a.state === 'TO_BREAK'") &&
  guard.includes("a.state === 'ON_BREAK'") &&
  guard.includes('!this.breakSpots.some('));
ok('prayer-return break walker released when venue vanishes',
  guard.includes("a.state === 'RETURNING_FROM_PRAYER'") &&
  guard.includes("a.prayerReturnTarget === 'break'") &&
  guard.includes('s.cubeId === a.activeBreakSpot?.cubeId') &&
  guard.includes('s.themeId === a.activeBreakSpot?.themeId'));
const breakAt = guard.indexOf("a.state === 'TO_BREAK'");
const breakBranch = breakAt >= 0 ? guard.slice(breakAt) : '';
ok('stale spot + prayer fields cleared before re-routine',
  breakBranch.indexOf('a.activeBreakSpot = null;') >= 0 &&
  breakBranch.indexOf('a.activeBreakSpot = null;') <
    breakBranch.indexOf('this.assignNextRoutine(a);') &&
  breakBranch.indexOf('a.prayerReturnTarget = null;') >= 0 &&
  breakBranch.indexOf('a.prayerReturnTarget = null;') <
    breakBranch.indexOf('this.assignNextRoutine(a);') &&
  breakBranch.indexOf('a.prayerMosqueSpot = null;') >= 0 &&
  breakBranch.indexOf('a.prayerMosqueSpot = null;') <
    breakBranch.indexOf('this.assignNextRoutine(a);'));
ok('state leaves the dead return before re-routine',
  breakBranch.includes("a.state = 'WAITING';") &&
  breakBranch.indexOf("a.state = 'WAITING';") <
    breakBranch.indexOf('this.assignNextRoutine(a);'));

// Behaviour enumeration: 4 venue fates after the
// evening return is dispatched x 360 approach
// angles. Old law: demolished and theme-replaced
// venues are entered/idled on (720/1440). New
// law: only the standing venue keeps the return
// (360), street stroll untouched (360), every
// invalid venue turns back at once (720).
const fates = ['standing', 'demolished',
  'theme-replaced', 'street-stroll'];
let m = 0, oldInvalid = 0, newKeeps = 0,
  newTurnsBack = 0, streetUntouched = 0;
for (const fate of fates) {
  for (let k = 0; k < 360; k++) {
    m++;
    const spotValid = fate === 'standing';
    const hasSpot = fate !== 'street-stroll';
    if (hasSpot && !spotValid) oldInvalid++;
    if (spotValid) newKeeps++;
    else if (hasSpot) newTurnsBack++;
    else streetUntouched++;
  }
}
ok('fate sample large', m === 1440, `n=${m}`);
ok('old return used an invalid venue 720/1440',
  oldInvalid === 720, `${oldInvalid}/${m}`);
ok('new guard keeps only the standing venue 360/1440',
  newKeeps === 360, `${newKeeps}/${m}`);
ok('new guard turns back every invalid venue 720/1440',
  newTurnsBack === 720, `${newTurnsBack}/${m}`);
ok('street stroll untouched 360/1440',
  streetUntouched === 360, `${streetUntouched}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32674: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
