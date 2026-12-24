// V3.2649 — a camp spot-shift from far away walks streets,
// never a direct leg across the map.
// Recorded candidate from the V3.2648 audit: when the camp
// return is unreachable (computeStreetPath reachable=false,
// waypoints only to the nearest reachable cell — or none),
// startCampReturn settles the resident where he stands with
// awayFromCamp=false, possibly a whole map from the (moved)
// camp. On dwell expiry the routine then picks startCampSpotShift
// ~55% of the time, and that shift unconditionally set
// waypoints=[target]: one direct leg from wherever he settled
// to his camp spot — through buildings and fields (stepCampWalk
// only steers around footprints when a lawful bend exists) and
// into a permanent water-edge stall when the leg crosses sea
// (the water step law returns false forever in STROLLING).
// Fix: the direct leg stays only inside the camp cube itself
// (one open king-owned land cube, lawful by construction);
// from outside, the shift routes through the same street A*
// as the camp return, and when even that is unreachable he
// stays dwelling where he stands and retries on the next
// expiry instead of crossing the map or stalling at water.
// The spot claim is taken only once a lawful route exists.
import { readFileSync } from 'node:fs';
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
ok('version at least V3.2649', num(GAME_VERSION) >= 2649,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32649-camp-spot-shift-route-test.ts'"));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const shiftAt = agents.indexOf('private startCampSpotShift');
const shift = agents.slice(shiftAt, shiftAt + 3200);
ok('spot shift found', shiftAt > 0);
ok('direct leg only inside the camp cube',
  shift.includes(
    'const here = worldToCell(c.x, c.z);\n' +
    '    const insideCamp = here !== null && here.id === c.campCubeId;') &&
  shift.includes('if (insideCamp) {\n      route = [target];'));
ok('outside the camp the shift routes street A*',
  shift.includes(
    'const path = computeStreetPath(this.streetGrid, c.x, c.z, target, {') &&
  shift.includes('respectCorridors: true,') &&
  shift.includes('respectFields: true,'));
ok('unreachable shift stays dwelling and retries, no direct leg',
  shift.includes(
    'if (!route) {\n' +
    '      c.dwellTimer = 6 + visualRandom() * 8;\n' +
    '      return;\n' +
    '    }') &&
  shift.includes('path.reachable && path.waypoints.length > 0'));
ok('spot claimed only after a lawful route exists',
  shift.indexOf('if (!route)') >= 0 &&
  shift.indexOf('if (!route)') < shift.indexOf('c.campSpotIdx = nextIdx;') &&
  shift.includes('c.waypoints = route;'));
ok('no unconditional direct spot-shift leg remains',
  !shift.includes('c.waypoints = [target];'));
ok('unreachable return settle chain preserved (the far dwell)',
  agents.includes(
    "      c.mode = 'CAMPING';\n" +
    '      c.awayFromCamp = !insideCamp;\n' +
    '      c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;\n' +
    '      c.dwellTimer = 8 + visualRandom() * 10;'));
ok('camp walk water step law preserved',
  agents.includes(
    'if (this.overWater(c.x + moveX * step, c.z + moveZ * step)'));
ok('spot shift still faces the fire and strolls',
  shift.includes(
    'c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;') &&
  shift.includes("c.mode = 'STROLLING';"));

// Geometry: the far settle the old leg crossed, vs the lawful
// inside-cube shift it was designed for.
const farCenter = cellToWorldCenter(0, 0);
const campCenter = cellToWorldCenter(0, 11);
const directLeg = Math.hypot(
  campCenter.x - farCenter.x, campCenter.z - farCenter.z);
ok('old direct leg could cross 110 units of map',
  CELL_SIZE === 10 && Math.abs(directLeg - 110) < 1e-9,
  `leg=${directLeg}`);
const offsets = [
  [-1.55, 0.55], [1.55, 0.65], [-1.2, 2.45],
  [1.25, 2.45], [-2.75, -0.35], [2.75, -0.25],
];
let maxInside = 0;
for (const a of offsets) for (const b of offsets)
  maxInside = Math.max(maxInside,
    Math.hypot(a[0] - b[0], a[1] - b[1]));
ok('inside-cube shift stays a short lawful hop',
  maxInside > 5 && maxInside < CELL_SIZE,
  `maxInside=${maxInside}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32649: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
