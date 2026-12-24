// V3.2613 — a free centre work spot rejected by proximity.
// Three-crew mines/workshop/grand_market now have flank,
// centre, flank spots (V3.2611/V3.2612). When the flank
// workers claim first, each body can stand 1.0u inward
// from its flank (0.55 personal offset + 0.45 station
// mill), only 0.6u from the unclaimed centre. The old
// chooseWorkSpotIdx treated that transient proximity as
// a claim, rejected every spot, and fell back to the
// agent's start index — sharing a coworker's spot all
// shift. A durable claim must outrank transient nearness:
// prefer an unclaimed spot nobody stands on, then any
// unclaimed spot, and only then the shared fallback.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import { getBuildingAnchors } from '../src/world3d/anchors';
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
ok('version at least V3.2613', num(GAME_VERSION) >= 2613,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32613-work-spot-claim-priority-test.ts'"));

const inward = (from: any, to: any, dist: number) => {
  const len = Math.hypot(to.x - from.x, to.z - from.z);
  return {
    x: from.x + ((to.x - from.x) / len) * dist,
    z: from.z + ((to.z - from.z) / len) * dist,
  };
};

for (const theme of ['coal_mine', 'workshop',
  'grand_market'] as const) {
  const def = (THEMES as any)[theme];
  const spots = getBuildingAnchors(
    theme, def.footprint, 0, { x: 0, z: 0 }).workSpots;
  // Flank bodies at their lawful inward extreme:
  // 0.55 personal offset + 0.45 station mill = 1.0u.
  const coworkers = [
    { workSpotIdx: 0, visible: true,
      ...inward(spots[0], spots[1], 1.0) },
    { workSpotIdx: 2, visible: true,
      ...inward(spots[2], spots[1], 1.0) },
  ];
  ok(`${theme} flank bodies crowd the centre`,
    spots.length === 3 && coworkers.every((c) =>
      Math.hypot(c.x - spots[1].x, c.z - spots[1].z) < 1.0),
    JSON.stringify({ spots, coworkers }));
  for (const id of [3, 4, 5]) {
    const idx = chooseWorkSpotIndex(id, spots, coworkers);
    ok(`${theme} late third worker id${id} claims centre`,
      idx === 1, `idx=${idx}`);
  }
}

// Preference order stays honest: a clear unclaimed spot
// beats an unclaimed spot somebody stands on.
const four = [0, 2, 4, 6].map((x) => ({ x, z: 0 }));
ok('clear unclaimed spot preferred over stood-on',
  chooseWorkSpotIndex(1, four, [
    { workSpotIdx: 0, x: 2, z: 0, visible: true },
  ]) === 2);
// But a stood-on unclaimed spot still beats sharing.
ok('stood-on unclaimed spot beats shared claim',
  chooseWorkSpotIndex(0, four.slice(0, 2), [
    { workSpotIdx: 0, x: 2, z: 0, visible: true },
  ]) === 1);
// Every spot claimed: the old start-index fallback stands.
ok('all claimed keeps start fallback',
  chooseWorkSpotIndex(4, four.slice(0, 3), [
    { workSpotIdx: 0, x: 0, z: 9, visible: true },
    { workSpotIdx: 1, x: 2, z: 9, visible: true },
    { workSpotIdx: 2, x: 4, z: 9, visible: true },
  ]) === 1);
// Invisible nearness never blocked; invisible claims do.
ok('invisible body near spot does not block',
  chooseWorkSpotIndex(0, four.slice(0, 2), [
    { workSpotIdx: 0, x: 2, z: 0, visible: false },
  ]) === 1);
ok('invisible claim still blocks its spot',
  chooseWorkSpotIndex(1, four.slice(0, 2), [
    { workSpotIdx: 1, x: 2, z: 9, visible: false },
  ]) === 0);
ok('no spots returns zero',
  chooseWorkSpotIndex(7, [], []) === 0);
ok('single claimed spot returns zero',
  chooseWorkSpotIndex(7, four.slice(0, 1), [
    { workSpotIdx: 0, x: 0, z: 0, visible: true },
  ]) === 0);

// Wiring: the manager delegates with same-workplace
// coworkers only, visibility from the rendered group.
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const chooseStart = people.indexOf('private chooseWorkSpotIdx');
const chooseBlock = people.slice(
  chooseStart,
  people.indexOf('private workSpotPoint', chooseStart));
ok('manager delegates to claim-priority helper',
  chooseBlock.includes(
    'chooseWorkSpotIndex(agent.id, spots, coworkers)'));
ok('coworkers filtered to same cube and theme',
  chooseBlock.includes('other.workSpot.cubeId') &&
  chooseBlock.includes('other.workSpot.themeId'));
ok('visibility read from rendered group',
  chooseBlock.includes('visible: other.group.visible'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
