// V3.2960 — Instinct live defect: workers whose workplace cube is
// hemmed in by full-footprint buildings got pathReachable=false and
// stood at map centre, because the destination-cell lookup only
// tried the containing cell, the approach offset, and orthogonal
// neighbours. The lookup now widens in rings for destinations.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { buildStreetGrid, computeStreetPath } from '../src/world3d/streetPathing';
import { cellToWorldCenter } from '../src/world3d/worldMath';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2960',
  Number(GAME_VERSION.replace('V3.', '')) >= 2960, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32960-dense-workplace-route-test.ts'"));
const s: any = createFreshGameState(99);
const cubes = s.cubes.map((c: any) => ({
  ...c, owner: 'player', themeId: null, secondThemeId: null,
}));
for (let r = 4; r <= 7; r++)
  for (let c = 4; c <= 7; c++) cubes[r * 12 + c].themeId = 'palace';
const grid = buildStreetGrid(cubes, []);
const dest = cellToWorldCenter(5, 5);
const from = cellToWorldCenter(5, 2);
const res = computeStreetPath(grid, from.x, from.z, dest, {
  destCubeId: cubes[5 * 12 + 5].id,
  destThemeId: 'palace' as never,
  destApproachOffset: { dRow: 1, dCol: 0 },
  respectCorridors: true,
  respectFields: true,
});
ok('dense workplace destination reachable', res.reachable,
  `waypoints=${res.waypoints.length}`);
const last = res.waypoints[res.waypoints.length - 1];
ok('route ends beside the dense block, not map centre',
  !!last && Math.hypot(last.x - dest.x, last.z - dest.z) <= 22,
  JSON.stringify(last));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
