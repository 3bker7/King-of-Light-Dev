// V3.2648 — a moved camp is walked to, never teleported to.
// pickCampCubeId keeps the camp cube while it stays valid, but
// building on / selling / losing it (or it turning private,
// rocky, collateral, embassy) re-picks the border-closest free
// cube — up to 11 cells = 110 world units away on the 12x12,
// CELL_SIZE=10 grid. syncCampAgents then re-pinned every
// CAMPING resident not away: existing.x/z, group.position and
// rotation.y = atan2(fire - spot) all snapped in one sync, so
// up to six bodies vanished from the old ground and appeared
// at the new fire facing it instantly — the exact teleport
// the genesis-camp law forbids for the routine itself.
// A homeward STROLLING resident was also left walking to the
// old camp spot/fire. Fix: on campMoved, residents who are
// CAMPING or homeward STROLLING (not away) re-route through
// the existing startCampReturn street-A* walk to their spot
// at the new camp; position and heading stay continuous
// (stepCampWalk + turnToward). Away dwellers/strollers keep
// their town destination and return to the new cube later;
// spawn placement and house-walk/door entry are untouched.
import { readFileSync } from 'node:fs';
import { angleDelta, turnToward }
  from '../src/world3d/gaitMotion';
import { cellToWorldCenter, CELL_SIZE }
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
ok('version at least V3.2648', num(GAME_VERSION) >= 2648,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32648-camp-moved-walk-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('no camp-moved position teleport remains',
  !agents.includes('existing.x = wx;') &&
  !agents.includes('existing.z = wz;') &&
  !agents.includes('existing.group.position.set(wx, wy, wz);'));
ok('no camp-moved heading snap remains',
  !agents.includes('existing.group.rotation.y = Math.atan2('));
ok('camp-moved residents re-route via camp return walk',
  agents.includes(
    'if (campMoved && !existing.awayFromCamp &&\n' +
    "              (existing.mode === 'CAMPING' ||\n" +
    "                existing.mode === 'STROLLING')) {\n" +
    '              this.startCampReturn(existing);'));
ok('away residents keep town destination on camp move',
  agents.includes('!existing.awayFromCamp'));
ok('unreachable return clears stale old-camp waypoints',
  agents.includes(
    '      c.waypoints = [];\n' +
    '      c.waypointIdx = 0;\n' +
    "      c.mode = 'CAMPING';\n" +
    '      c.awayFromCamp = !insideCamp;\n' +
    '      c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;\n' +
    '      c.dwellTimer = 8 + visualRandom() * 10;'));
ok('return walk keeps street A* and fire facing',
  agents.includes('private startCampReturn(c: CampAgent): void {') &&
  agents.includes('computeStreetPath(this.streetGrid, c.x, c.z, target, {') &&
  agents.includes(
    'c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;'));
ok('spawn placement at camp spot preserved',
  agents.includes('built.root.position.set(wx, wy, wz);') &&
  agents.includes(
    'built.root.rotation.y = Math.atan2(firePos.x - wx, firePos.z - wz);'));
ok('camp walk heading still bounded turnToward',
  agents.includes(
    'c.group.rotation.y = turnToward(c.group.rotation.y, Math.atan2(moveX, moveZ), dt);'));

// Geometry of the old defect: border camp re-picked across
// the map, same claimed spot offset both sides.
const oldCenter = cellToWorldCenter(0, 0);
const newCenter = cellToWorldCenter(0, 11);
const teleport = Math.hypot(
  newCenter.x - oldCenter.x, newCenter.z - oldCenter.z);
ok('old re-pin could teleport 110 units in one sync',
  CELL_SIZE === 10 && Math.abs(teleport - 110) < 1e-9,
  `teleport=${teleport}`);
// Heading: a resident still settling from his arrival walk
// (facing away from the fire) snapped straight to fire-facing.
const fireFacing = Math.atan2(1.55, 0.6);
const arrivalFacing = fireFacing + Math.PI;
ok('old re-pin could snap heading ~180deg in one sync',
  Math.abs(angleDelta(arrivalFacing, fireFacing)) > 3.1);
// The walk that replaces it: camp speed 2.25 u/s, bounded
// per-frame step and bounded turn, arriving in finite time.
const speed = 2.25;
const dt = 1 / 60;
let walked = 0;
let frames = 0;
let heading = arrivalFacing;
let maxStep = 0;
let maxTurn = 0;
while (walked < teleport && frames < 60 * 120) {
  const step = Math.min(teleport - walked, speed * dt);
  maxStep = Math.max(maxStep, step);
  walked += step;
  const next = turnToward(heading, fireFacing, dt);
  maxTurn = Math.max(maxTurn, Math.abs(angleDelta(heading, next)));
  heading = next;
  frames++;
}
ok('replacement walk is continuous and arrives',
  Math.abs(walked - teleport) < 1e-9 &&
  maxStep <= speed * dt + 1e-12 &&
  frames > 60 * 40 && frames < 60 * 60,
  `frames=${frames} maxStep=${maxStep}`);
ok('replacement walk turn stays bounded per frame',
  maxTurn <= 4.4 * dt + 1e-12 &&
  Math.abs(angleDelta(heading, fireFacing)) < 0.01,
  `maxTurn=${maxTurn}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32648: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
