// V3.2653 — a partial camp stroll claims where he actually
// dwells, not the unreachable personal point. Recorded
// candidate from the V3.2652 audit (claim=last waypoint;
// movement/dwell/away unchanged), verified in source:
// startCampStroll booked c.claimPoint = dest before
// computeStreetPath and ignored path.reachable, while
// streetPathing Element 2.5 returns reachable=false with
// waypoints ending at the nearest reachable free cell
// centre (and the final-approach law may likewise omit the
// exact point, resolving at the last lawful waypoint).
// stepCampWalk arrival dwells at that last waypoint, so
// the claim sat on ground nobody occupies — a ghost that
// campPersonalPoint and dwellNearestOccupantDistance
// honour — while his real dwell point went unclaimed.
// Fix smallest: once a non-empty route exists, re-book
// the claim to its last waypoint (a copy); the zero-route
// null (V3.2652), destination choice, path, faceTarget,
// awayFromCamp, mode and dwell law are untouched. No
// partial rejection: frequency stays a live-measure HOLD.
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

ok('version at least V3.2653', num(GAME_VERSION) >= 2653,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32653-camp-stroll-partial-claim-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const strollAt = agents.indexOf('private startCampStroll');
const stroll = agents.slice(strollAt,
  agents.indexOf('private startCampReturn', strollAt));
ok('camp stroll found', strollAt > 0);
const zeroBranch = stroll.slice(
  stroll.indexOf('if (wps.length === 0) {'),
  stroll.indexOf('c.waypoints = wps;'));
ok('zero-route stroll still releases claim (V3.2652)',
  zeroBranch.includes('c.claimPoint = null;') &&
  zeroBranch.includes('return;'));
ok('claim re-booked to last actual waypoint',
  stroll.includes('const lastWp = wps[wps.length - 1];') &&
  stroll.includes(
    'c.claimPoint = { x: lastWp.x, z: lastWp.z };') &&
  stroll.indexOf('c.claimPoint = { x: lastWp.x') >
    stroll.indexOf('if (wps.length === 0) {') &&
  stroll.indexOf('c.claimPoint = { x: lastWp.x') <
    stroll.indexOf('c.waypoints = wps;'));
ok('movement/dwell/away law untouched',
  stroll.includes('c.waypoints = wps;') &&
  stroll.includes('c.waypointIdx = 0;') &&
  stroll.includes('c.faceTarget = face ?? dest;') &&
  stroll.includes('c.awayFromCamp = true;') &&
  stroll.includes("c.mode = 'STROLLING';"));
ok('personal-point crowding law preserved',
  stroll.includes('if (personal.clearance < 0.7) {'));
const pathing = readFileSync('src/world3d/streetPathing.ts', 'utf8');
ok('partial route ends at nearest reachable cell (harm source)',
  pathing.includes(
    'Unreachable destination -> walk to nearest reachable') &&
  pathing.includes('reachable: false,'));
ok('ghost claim honoured by camp personal points (the harm)',
  agents.includes('if (other.claimPoint) {'));
ok('ghost claim honoured by town dwell points (the harm)',
  agents.includes('if (c.claimPoint) {'));
ok('arrival dwells at last waypoint (actual dwell point)',
  agents.includes("c.mode = 'CAMPING';\n          c.dwellTimer = 7"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32653: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
