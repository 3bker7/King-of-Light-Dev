// V3.897 — camp-exit walk to a second-slot hotel calculated the
// entrance from the first building on the plot (computeCampToHouseWalk
// searched only for 'house'), so the resident walked to the wrong
// door. The shelter kind (house/hotel) must drive slot + anchor.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeCampToHouseWalk } from '../src/game/arrivalCamp';
import { getBuildingAnchors } from '../src/world3d/anchors';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);

type Shelter = 'house' | 'hotel';
const walkTo = (
  themeId: ThemeId | null,
  secondThemeId: ThemeId | null,
  shelter: Shelter,
) => {
  const cubes = fresh.cubes.map((c) => ({ ...c }));
  const camp = cubes.find((c) => c.row === 11 && c.col === 11) as Cube;
  const dest = cubes.find((c) => c.row === 11 && c.col === 9) as Cube;
  dest.owner = 'player';
  dest.themeId = themeId;
  dest.secondThemeId = secondThemeId;
  dest.degraded = false;
  const walk = (computeCampToHouseWalk as (...a: unknown[]) => ReturnType<typeof computeCampToHouseWalk>)(
    cubes, [], camp.id, dest.id, [], shelter,
  );
  const slot = dest.themeId === shelter ? 0 : 1;
  const anchor = getBuildingAnchors(
    shelter, THEMES[shelter].footprint, slot as 0 | 1,
    cellToWorldCenter(dest.row, dest.col),
    { cubes, seaCoords: [], row: dest.row, col: dest.col },
  ).doorstep;
  const end = walk.waypoints[walk.waypoints.length - 1];
  return { walk, anchor, end };
};
const near = (a?: { x: number; z: number }, b?: { x: number; z: number }) =>
  !!a && !!b && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.z - b.z) < 0.01;

for (const [name, t1, t2, shelter] of [
  ['second-slot hotel beside shop', 'shop', 'hotel', 'hotel'],
  ['second-slot hotel beside workshop', 'workshop', 'hotel', 'hotel'],
  ['hotel slot beside house (hotel tenant)', 'house', 'hotel', 'hotel'],
  ['first-slot hotel (control)', 'hotel', null, 'hotel'],
  ['second-slot house (control)', 'farm', 'house', 'house'],
  ['first-slot house (control)', 'house', null, 'house'],
  ['house slot beside hotel (home owner)', 'hotel', 'house', 'house'],
] as const) {
  const { walk, anchor, end } = walkTo(t1, t2, shelter);
  check(walk.reachable && walk.waypoints.length > 0,
    `${name}: walk reachable`, JSON.stringify(walk.cellPath));
  check(near(end, anchor),
    `${name}: walk ends at ${shelter} doorstep`,
    `end=${JSON.stringify(end)} anchor=${JSON.stringify(anchor)}`);
}

const agents = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
check(agents.includes('campExitShelterTarget(cubes, cit)'),
  'camp exit resolves shelter target with kind');
check(/computeCampToHouseWalk\([\s\S]{0,300}target\.themeId/.test(agents),
  'camp walk receives shelter kind');

check(GAME_VERSION === 'V3.897', 'version is V3.897', GAME_VERSION);
console.log(`\n==== V3.897 CAMP EXIT HOTEL SLOT: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
