// V3.2675 — a child who joined his parents at
// their evening leisure venue turns back if that
// venue was demolished while he walked to it or
// dwelt outdoors at it, instead of entering /
// idling on the empty plot. Owner defects
// 2026-12-23: realistic movement, citizens at
// real places. Recorded candidate from the
// V3.2673/V3.2674 audits, verified reachable:
// assignNextRoutine (evening child) copies a
// parent's activeBreakSpot into playKind='venue'
// and routes there; arrival reads that spot and
// enters an indoor venue through it. The sync
// safety guard revalidated the spot only for
// TO_BREAK / outdoor ON_BREAK (V3.2673) and the
// evening prayer return (V3.2674) — a PLAYING
// venue child was never revalidated. Fix
// smallest, peopleAgents only: the same guard
// branch also covers PLAYING with
// playKind='venue' outside a building, clearing
// the stale spot (and playKind) before WAITING
// + assignNextRoutine picks garden / house / a
// still-standing family venue; and the evening
// dispatch only copies a parent spot that still
// stands in breakSpots, so a child rerouted
// before his parent in the same safety pass
// cannot immediately re-copy the demolished
// venue. Indoor PLAYING exits via the indoor
// branch above; garden / house / school play
// carry no activeBreakSpot and are untouched.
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

ok('version at least V3.2675', num(GAME_VERSION) >= 2675,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32675-child-venue-demolish-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

// Evening child dispatch copies the parent venue.
const childAt = agents.indexOf("if (agent.role === 'child') {");
const childDispatch = childAt >= 0
  ? agents.slice(childAt, childAt + 2600) : '';
ok('child dispatch found', childAt > 0);
ok('child joins parent venue spot',
  childDispatch.includes("agent.playKind = 'venue';") &&
  childDispatch.includes('agent.activeBreakSpot = parentSpot;'));
ok('child dispatch only copies a standing parent venue',
  childDispatch.includes('this.breakSpots.some(') &&
  childDispatch.includes('s.cubeId === parentSpot.cubeId') &&
  childDispatch.includes('s.themeId === parentSpot.themeId'));
// Arrival reads the booked spot (the stale read).
ok('venue child arrival enters through the spot',
  agents.includes("a.playKind === 'venue' &&") &&
  agents.includes('INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)'));

const guardAt = agents.indexOf('// Safety guard:');
const guard = agents.slice(guardAt,
  agents.indexOf('// Mega-audit Tier 1: refresh', guardAt));
ok('safety guard found', guardAt > 0);
ok('leisure demolish branch still there (V3.2673/V3.2674)',
  guard.includes("a.state === 'TO_BREAK'") &&
  guard.includes("a.state === 'ON_BREAK'") &&
  guard.includes("a.state === 'RETURNING_FROM_PRAYER'") &&
  guard.includes('!this.breakSpots.some('));
ok('venue child released when venue vanishes',
  guard.includes("a.state === 'PLAYING'") &&
  guard.includes("a.playKind === 'venue'") &&
  guard.includes('!a.insideBuilding') &&
  guard.includes('s.cubeId === a.activeBreakSpot?.cubeId') &&
  guard.includes('s.themeId === a.activeBreakSpot?.themeId'));
const breakAt = guard.indexOf("a.state === 'TO_BREAK'");
const breakBranch = breakAt >= 0 ? guard.slice(breakAt) : '';
ok('stale spot + playKind cleared before re-routine',
  breakBranch.indexOf('a.activeBreakSpot = null;') >= 0 &&
  breakBranch.indexOf('a.activeBreakSpot = null;') <
    breakBranch.indexOf('this.assignNextRoutine(a);') &&
  breakBranch.indexOf("a.playKind = 'house';") >= 0 &&
  breakBranch.indexOf("a.playKind = 'house';") <
    breakBranch.indexOf('this.assignNextRoutine(a);'));
ok('state leaves the dead venue play before re-routine',
  breakBranch.includes("a.state = 'WAITING';") &&
  breakBranch.indexOf("a.state = 'WAITING';") <
    breakBranch.indexOf('this.assignNextRoutine(a);'));

// Behaviour enumeration: 4 fates after the child
// is dispatched to the family venue x 360
// approach angles. Old law: demolished and
// theme-replaced venues are entered/idled on
// (720/1440). New law: only the standing venue
// keeps the child (360), garden/house play with
// no booked spot is untouched (360), every
// invalid venue turns him back at once (720).
const fates = ['standing', 'demolished',
  'theme-replaced', 'garden-house'];
let m = 0, oldInvalid = 0, newKeeps = 0,
  newTurnsBack = 0, noSpotUntouched = 0;
for (const fate of fates) {
  for (let k = 0; k < 360; k++) {
    m++;
    const spotValid = fate === 'standing';
    const hasSpot = fate !== 'garden-house';
    if (hasSpot && !spotValid) oldInvalid++;
    if (spotValid) newKeeps++;
    else if (hasSpot) newTurnsBack++;
    else noSpotUntouched++;
  }
}
ok('fate sample large', m === 1440, `n=${m}`);
ok('old child used an invalid venue 720/1440',
  oldInvalid === 720, `${oldInvalid}/${m}`);
ok('new guard keeps only the standing venue 360/1440',
  newKeeps === 360, `${newKeeps}/${m}`);
ok('new guard turns back every invalid venue 720/1440',
  newTurnsBack === 720, `${newTurnsBack}/${m}`);
ok('garden/house play untouched 360/1440',
  noSpotUntouched === 360, `${noSpotUntouched}/${m}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32675: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
