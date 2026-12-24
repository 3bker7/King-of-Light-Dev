// V3.2615 — palace courtyard work spots never rotated
// with the door. The candidates were hardcoded on the
// south line ({centre±1.8, doorstep.z}); when the south
// neighbour is a full building/sea the door law picks
// east/west/north, both flank candidates then fell
// INSIDE the palace footprint and were filtered out,
// leaving ONE surviving candidate for the two palace
// workers — both claimed idx 0 all shift on a shared
// point (owner law 2026-12-23: workers inside/right
// beside their workplace, no shared empty point).
// Mines (V3.2612) and workshop/blacksmith/grand_market
// (V3.2611) already rotate their flanks with
// approachOffset; the palace was the sole hardcoded
// frontage left. Fix: palace flanks rotate the same
// way; south layout byte-identical.
import { readFileSync } from 'node:fs';
import { GRID_SIZE, THEMES } from '../src/game/constants';
import { getBuildingAnchors } from '../src/world3d/anchors';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { chooseWorkSpotIndex }
  from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2615', num(GAME_VERSION) >= 2615,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32615-palace-courtyard-door-rotation-test.ts'"));
ok('palace staffs two workers',
  (THEMES as any).palace.workers === 2);

// Palace at (5,5); full-building neighbours block the
// preferred door sides in order south -> east -> west.
const PR = 5, PC = 5;
const centre = cellToWorldCenter(PR, PC);
const cubesWith = (blocked: Array<[number, number]>) => {
  const cubes: any[] = [];
  for (let r = 0; r < GRID_SIZE; r++)
    for (let c = 0; c < GRID_SIZE; c++)
      cubes.push({
        id: r * GRID_SIZE + c, row: r, col: c,
        owner: 'player',
        themeId: r === PR && c === PC ? 'palace' : null,
        secondThemeId: null,
      });
  for (const [r, c] of blocked)
    cubes[r * GRID_SIZE + c].themeId = 'farm';
  return cubes;
};
const anchorsFor = (blocked: Array<[number, number]>) =>
  getBuildingAnchors('palace', 'full', 0, centre, {
    cubes: cubesWith(blocked), seaCoords: [],
    row: PR, col: PC,
  });

const CASES = [
  { name: 'south', blocked: [] as Array<[number, number]>,
    off: { dRow: 1, dCol: 0 } },
  { name: 'east', blocked: [[6, 5]] as Array<[number, number]>,
    off: { dRow: 0, dCol: 1 } },
  { name: 'west',
    blocked: [[6, 5], [5, 6]] as Array<[number, number]>,
    off: { dRow: 0, dCol: -1 } },
  { name: 'north',
    blocked: [[6, 5], [5, 6], [5, 4]] as Array<[number, number]>,
    off: { dRow: -1, dCol: 0 } },
];
for (const kase of CASES) {
  const a = anchorsFor(kase.blocked);
  ok(`${kase.name} door chosen`,
    a.approachOffset.dRow === kase.off.dRow &&
    a.approachOffset.dCol === kase.off.dCol,
    JSON.stringify(a.approachOffset));
  // Two workers need at least two surviving candidates.
  ok(`${kase.name} at least two work spots survive`,
    a.workSpots.length >= 2,
    JSON.stringify(a.workSpots));
  const distinct = new Set(
    a.workSpots.map((s) => `${s.x.toFixed(2)},${s.z.toFixed(2)}`));
  ok(`${kase.name} spots distinct`,
    distinct.size === a.workSpots.length);
  ok(`${kase.name} spots outside footprint`,
    a.workSpots.every((s) =>
      s.x < a.footprintRect.minX || s.x > a.footprintRect.maxX ||
      s.z < a.footprintRect.minZ || s.z > a.footprintRect.maxZ),
    JSON.stringify(a.workSpots));
  // Every spot stands on the chosen door line, beside
  // the palace (0.9u clear of the footprint edge), not
  // on some other side.
  const onDoorLine = a.workSpots.every((s) =>
    kase.off.dRow !== 0
      ? Math.abs(s.z - a.doorstep.z) < 1e-9
      : Math.abs(s.x - a.doorstep.x) < 1e-9);
  ok(`${kase.name} spots on door line`, onDoorLine,
    JSON.stringify(a.workSpots));
  // The two guards claim different spots.
  const first = chooseWorkSpotIndex(0, a.workSpots, []);
  const second = chooseWorkSpotIndex(1, a.workSpots, [{
    workSpotIdx: first,
    x: a.workSpots[first].x, z: a.workSpots[first].z,
    visible: true,
  }]);
  ok(`${kase.name} guards claim distinct spots`,
    first !== second, `${first} vs ${second}`);
}

// South layout unchanged: centre + flanks at ±1.8.
const south = anchorsFor([]);
const rounded = (pts: Array<{ x: number; z: number }>) =>
  pts.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(' ');
ok('south layout unchanged',
  rounded(south.workSpots) === rounded([
    { x: centre.x, z: centre.z + 4.5 },
    { x: centre.x - 1.8, z: centre.z + 4.5 },
    { x: centre.x + 1.8, z: centre.z + 4.5 },
  ]), JSON.stringify(south.workSpots));

// Neighbours: rotating frontage crews keep their spots
// on an east door too (mines/workshop already rotated).
for (const theme of ['iron_mine', 'workshop'] as const) {
  const def = (THEMES as any)[theme];
  const cubes = cubesWith([[6, 5]]);
  cubes[PR * GRID_SIZE + PC].themeId = theme;
  const a = getBuildingAnchors(theme, def.footprint, 0,
    centre, { cubes, seaCoords: [], row: PR, col: PC });
  ok(`${theme} east-door neighbour spots survive`,
    a.approachOffset.dCol === 1 &&
    a.workSpots.length >= def.workers,
    JSON.stringify(a.workSpots));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
