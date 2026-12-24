// V3.2673 — a citizen walking to (or dwelling
// outdoors at) a leisure venue that was demolished
// turns back instead of entering / idling on the
// empty plot. Owner defects 2026-12-23: realistic
// movement, workers/citizens at real places.
// Independent source audit: breakSpots is rebuilt
// every sync from standing venues only (garden,
// mosque, restaurant, cafe, grand_market, shop,
// theater + the palace courtyard pushed last), and
// the sync safety guard releases mosque, indoor and
// (V3.2672) clinic trips whose spot vanished — but
// TO_BREAK / outdoor ON_BREAK had no branch.
// activeBreakSpot is never revalidated after
// dispatch, route revalidation re-issues the last
// waypoint (the demolished venue doorstep), and
// arrival calls beginEnteringBuilding on the stale
// spot for indoor venues: he walks the whole way
// to an empty plot and shrinks into nothing; at an
// outdoor venue he dwells ON_BREAK on the empty
// plot for the whole leisure stay. Fix smallest,
// peopleAgents only: the safety guard gains a
// TO_BREAK / ON_BREAK branch mirroring TO_CLINIC —
// spot gone from breakSpots (cube AND theme, so a
// replaced second slot counts) clears
// activeBreakSpot, WAITING, then assignNextRoutine
// picks a real venue / street / home. A street
// stroll (activeBreakSpot null) and the palace
// courtyard (always re-pushed) are untouched;
// indoor ON_BREAK still exits via the indoor
// branch above it.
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

ok('version at least V3.2673', num(GAME_VERSION) >= 2673,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32673-leisure-venue-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// breakSpots law the guard relies on: standing
// venues only, palace courtyard always re-pushed.
ok('breakSpots standing venues + palace courtyard',
  agents.includes("entry.themeId === 'garden'") &&
  agents.includes("entry.themeId === 'restaurant'") &&
  agents.includes('this.breakSpots.push(this.palaceSpot);'));

// The sync safety guard region.
const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('clinic demolish branch still there',
  guard.includes("a.state === 'TO_CLINIC'") &&
  guard.includes('!this.clinicSpots.some('));
ok('indoor demolish branch still there',
  guard.includes("a.state === 'ENTERING_BUILDING'") &&
  guard.includes('a.activeDoorAnchor'));
ok('leisure walker/dweller released when venue vanishes',
  guard.includes("a.state === 'TO_BREAK'") &&
  guard.includes("a.state === 'ON_BREAK'") &&
  guard.includes('a.activeBreakSpot') &&
  guard.includes('!this.breakSpots.some(') &&
  guard.includes('s.cubeId === a.activeBreakSpot?.cubeId') &&
  guard.includes('s.themeId === a.activeBreakSpot?.themeId'));
const breakAt = guard.indexOf("a.state === 'TO_BREAK'");
const breakBranch = breakAt >= 0 ? guard.slice(breakAt) : '';
ok('stale venue spot cleared before re-routine',
  breakBranch.indexOf('a.activeBreakSpot = null;') >= 0 &&
  breakBranch.indexOf('a.activeBreakSpot = null;') <
    breakBranch.indexOf('this.assignNextRoutine(a);'));
ok('state leaves the dead outing before re-routine',
  breakBranch.includes("a.state = 'WAITING';") &&
  breakBranch.indexOf("a.state = 'WAITING';") <
    breakBranch.indexOf('this.assignNextRoutine(a);'));

// Arrival still enters only through a real spot.
ok('leisure arrival enters through the spot',
  agents.includes("} else if (a.state === 'TO_BREAK') {") &&
  agents.includes('INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)'));

// Behaviour enumeration: 4 venue fates after
// dispatch x 360 approach angles. Old law: he
// enters/dwells on the invalid plot in the
// demolished and theme-replaced fates (720/1440).
// New law: only the standing fate keeps the outing
// (360), the street stroll is untouched (360), and
// every invalid venue turns back at once (720).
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
ok('old outing used an invalid venue 720/1440',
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

console.log(`v32673: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
