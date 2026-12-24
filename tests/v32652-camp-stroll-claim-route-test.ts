// V3.2652 — a failed camp stroll releases its personal
// point claim. Recorded candidate from the V3.2651 audit;
// ChatGPT team audit first held for live measurement, then
// revised to GO for this limited fix after tracing the
// claim's consumers: startCampStroll booked
// c.claimPoint = dest before computeStreetPath, and the
// zero-waypoints return dwelled at the fire with the claim
// still booked at the town destination — a ghost that
// campPersonalPoint and dwellNearestOccupantDistance
// honour, keeping camp-mates and town dwellers off ground
// nobody occupies, retry after retry. Fix smallest, in
// the zero-waypoints branch only: c.claimPoint = null
// before the dwell return. Destination choice, path
// computation, dwell timer, awayFromCamp, mode and
// waypoints on failure, and the successful stroll's claim
// are all untouched. Partial routes (reachable=false)
// remain a recorded candidate, not this slice.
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

ok('version at least V3.2652', num(GAME_VERSION) >= 2652,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32652-camp-stroll-claim-route-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const strollAt = agents.indexOf('private startCampStroll');
const stroll = agents.slice(strollAt,
  agents.indexOf('private startCampReturn', strollAt));
ok('camp stroll found', strollAt > 0);
const failBranch = stroll.slice(
  stroll.indexOf('if (wps.length === 0) {'),
  stroll.indexOf('c.waypoints = wps;'));
ok('failed stroll releases the claim before dwelling',
  failBranch.includes('c.claimPoint = null;') &&
  failBranch.indexOf('c.claimPoint = null;') <
    failBranch.indexOf('c.dwellTimer = 10;') &&
  failBranch.includes('return;'));
ok('successful stroll still books his personal point',
  stroll.includes('c.claimPoint = dest;') &&
  stroll.includes('c.awayFromCamp = true;') &&
  stroll.includes("c.mode = 'STROLLING';"));
ok('personal-point crowding law preserved',
  stroll.includes('if (personal.clearance < 0.7) {'));
ok('ghost claim honoured by camp personal points (the harm)',
  agents.includes('if (other.claimPoint) {'));
ok('ghost claim honoured by town dwell points (the harm)',
  agents.includes('if (c.claimPoint) {'));
ok('return and spot-shift claim clearing preserved',
  agents.includes(
    'private startCampReturn(c: CampAgent): void {\n' +
    '    c.claimPoint = null;') &&
  agents.includes(
    'private startCampSpotShift(c: CampAgent): void {\n' +
    '    c.claimPoint = null;'));
ok('partial return law preserved (V3.2650)',
  agents.includes('c.awayFromCamp = path ? !path.reachable : false;'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32652: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
