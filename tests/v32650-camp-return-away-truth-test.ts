// V3.2650 — an unreachable camp return keeps the resident
// truthfully away, facing the (new) fire, retrying home.
// Recorded gaps from the V3.2649 audit, both proven in
// startCampReturn: (1) the street A* result's `reachable`
// flag was discarded — a partial route to the nearest
// reachable cell (or an empty one) settled the resident
// far from camp with awayFromCamp=false, so dwell expiry
// chose a town stroll (~45%) or a spot-shift (~55%)
// instead of retrying the walk home; he could cycle
// town life indefinitely beside an unreachable camp and
// only came home by lottery after a route opened.
// (2) the empty/no-target settle never refreshed
// faceTarget, so CAMPING turnToward faced the stale
// town destination or the OLD camp fire.
// Fix: awayFromCamp = not inside the camp cube on a
// settle, = !path.reachable on a walked route (reachable
// homecoming still arrives not-away); faceTarget is
// refreshed to the current fire on every settle.
import { readFileSync } from 'node:fs';
import { cellToWorldCenter, worldToCell, CELL_SIZE }
  from '../src/world3d/worldMath';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2650', num(GAME_VERSION) >= 2650,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32650-camp-return-away-truth-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const retAt = agents.indexOf('private startCampReturn');
const ret = agents.slice(retAt, retAt + 2600);
ok('camp return found', retAt > 0);
ok('return reads the A* reachable flag, not just waypoints',
  ret.includes('const path = this.streetGrid') &&
  ret.includes('const wps = path ? path.waypoints : [target];'));
ok('walked route away truth = unreachable partial route',
  ret.includes('c.awayFromCamp = path ? !path.reachable : false;'));
ok('no unconditional not-away settle remains in return',
  !ret.includes('c.awayFromCamp = false;'));
ok('settle away truth = standing outside the camp cube',
  ret.includes(
    'const here = worldToCell(c.x, c.z);\n' +
    '    const insideCamp = here !== null && here.id === c.campCubeId;') &&
  (ret.match(/c\.awayFromCamp = !insideCamp;/g) ?? []).length === 2);
ok('empty settle refreshes facing to the current fire',
  ret.includes(
    'c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;\n' +
    '      c.dwellTimer = 8 + visualRandom() * 10;'));
ok('no-target settle refreshes facing when a fire exists',
  ret.includes(
    'const fire = this.campFireTarget(c.campCubeId);\n' +
    '      if (fire) c.faceTarget = fire;'));
ok('dwell expiry still retries return first when away',
  agents.includes(
    'if (c.awayFromCamp) {\n            this.startCampReturn(c);'));
ok('spot-shift lawful route law preserved (V3.2649)',
  agents.includes('path.reachable && path.waypoints.length > 0'));
ok('camp-moved re-route law preserved (V3.2648)',
  agents.includes('if (campMoved && !existing.awayFromCamp &&'));

// Geometry: the far settle is genuinely outside the camp
// cube, so !insideCamp is the truthful flag there, while a
// resident at his own spot is inside and stays not-away.
const far = cellToWorldCenter(0, 0);
const camp = cellToWorldCenter(0, 11);
const farCell = worldToCell(far.x, far.z);
const campCell = worldToCell(camp.x - 1.55, camp.z + 0.55);
ok('far settle cell is not the camp cell',
  farCell !== null && campCell !== null &&
  farCell.id !== campCell.id &&
  Math.abs(Math.hypot(camp.x - far.x, camp.z - far.z) - 11 * CELL_SIZE) < 1e-9,
  `far=${farCell?.id} camp=${campCell?.id}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32650: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
