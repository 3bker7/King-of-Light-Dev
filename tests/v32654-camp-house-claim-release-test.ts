// V3.2654 — a camp resident granted a house releases his
// stroll claim when the house walk starts. Independent
// source audit, same ghost-claim family as V3.2652/2653,
// verified reachable: startCampStroll books claimPoint at
// his town dwell point (awayFromCamp=true); the camp sync
// explicitly handles a resident granted a house while
// strolling/dwelling away (wasAway) and switches him to
// WALKING_TO_HOUSE — but never cleared claimPoint. The
// ghost stayed honoured by campPersonalPoint and by
// dwellNearestOccupantDistance (claim checked before the
// STROLLING/WALKING_TO_HOUSE body skip) for the whole
// walk home and door entry, until the agent was deleted:
// ground nobody occupies blocked everybody else's
// personal/dwell points. Fix smallest: claimPoint=null
// at the house-walk transition; route, faceTarget, mode
// and entry law untouched. An unreachable house walk
// still removes the agent cleanly (claim dies with him).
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

ok('version at least V3.2654', num(GAME_VERSION) >= 2654,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32654-camp-house-claim-release-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const walkAt = agents.indexOf('const wasAway = agent.mode');
ok('house-walk transition found', walkAt > 0);
const transition = agents.slice(walkAt,
  agents.indexOf('continue;', walkAt));
ok('away resident house walk is the handled case (reachability)',
  transition.includes("agent.mode === 'STROLLING'") &&
  transition.includes('agent.awayFromCamp'));
ok('claim released at house-walk start',
  transition.includes('agent.claimPoint = null;') &&
  transition.indexOf('agent.claimPoint = null;') <
    transition.indexOf("agent.mode = 'WALKING_TO_HOUSE';"));
ok('route/face/mode law untouched',
  transition.includes("agent.mode = 'WALKING_TO_HOUSE';") &&
  transition.includes('agent.houseCubeId = exitCube.id;') &&
  transition.includes('agent.waypointIdx = 0;') &&
  transition.includes('agent.faceTarget = houseCenter;'));
ok('stroll still books the claim this releases (V3.2653)',
  agents.includes('c.claimPoint = { x: lastWp.x, z: lastWp.z };'));
ok('ghost claim honoured by camp personal points (the harm)',
  agents.includes('if (other.claimPoint) {'));
const dwellAt = agents.indexOf('for (const c of this.campAgents.values()) {\n      if (c.claimPoint)');
ok('ghost claim honoured before walking-body skip (the harm)',
  dwellAt > 0 &&
  agents.indexOf("if (c.mode === 'STROLLING' || c.mode === 'WALKING_TO_HOUSE') continue;", dwellAt) > dwellAt);
ok('agent deleted only after door entry (ghost lifetime)',
  agents.includes("c.mode = 'ENTERING_NEW_HOUSE';") &&
  agents.includes('finishedCampIds.push(citId);'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32654: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
