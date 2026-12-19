// V3.1272 — v386 bridge journey failed 7/23: the third farmer
// never crossed. Root: stale test fixture, not a player defect.
// The fixture overrode jobCubeId/jobThemeId but left fresh citizen
// 3 with jobSlot null; the strict employment source (V3.258,
// jobCubeId + jobSlot + jobThemeId triple) rightly treats that as
// a stale record, so he spawned as a non-worker ('man', TO_BREAK)
// and stayed home. Real assignment always writes the triple
// (laborOffice). Fix: fixture seats all three farmers fully.
// No game code, face text, or economy number changed, and the
// strict source is pinned below so it cannot be loosened instead.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { workingCitizenIds } from '../src/game/workerCounts';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1272, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31272-bridge-farmers-seated-triple-test.ts'"));

const v386 = readFileSync('tests/v386-bridge-journey-simulation-test.ts', 'utf8');
ok('v386 fixture seats the full triple (jobSlot + employerId)',
  v386.includes('jobSlot: 0 as const, employerId: null,'));

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const cubes = fresh.cubes.map((c) => {
  let themeId: string | null = null;
  if (c.col === 6) themeId = 'sea';
  else if (c.col === 3 && [4, 5, 6].includes(c.row)) themeId = 'house';
  else if (c.col === 9 && [4, 5, 6].includes(c.row)) themeId = 'wheat_farm';
  else if (c.row === 5 && (c.col === 2 || c.col === 10)) themeId = 'shop';
  return {
    ...c, owner: 'player' as const, themeId, secondThemeId: null,
    naturalFeature: c.col === 6 ? 'sea' as const : null,
  };
});
const seated = fresh.citizens.slice(0, 3).map((c, i) => ({
  ...c, gender: 'm' as const, birthMonth: -30,
  homeCubeId: idAt(5, 3), jobCubeId: idAt(4 + i, 9),
  jobSlot: 0 as const, employerId: null,
  jobThemeId: 'wheat_farm' as const, illness: null,
}));
ok('all 3 seated farmers are working citizens',
  workingCitizenIds(cubes as never, seated as never, 0).size === 3);

// The strict source still rejects the old bare record: loosening
// employment instead of fixing the fixture would fail here.
const bare = seated.map((c, i) => i === 2 ? { ...c, jobSlot: null } : c);
ok('bare record without jobSlot is still not working (no loosening)',
  workingCitizenIds(cubes as never, bare as never, 0).size === 2);

const seaCoords = cubes.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const wooden = [{ id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' }];
const staffed = new Set([4, 5, 6].map((r) => `${idAt(r, 9)}:0`));
const mgr = new PeopleAgentsManager(null);
(mgr as any).sync(cubes, 3, 60, staffed, seaCoords, undefined,
  seated, 8 * 3600, 0, null, 1, undefined, wooden);
const agents = (mgr as any).agents;
ok('3 farmer agents bound to work east',
  agents.length === 3 && agents.every((a: any) => a.role === 'farmer'));

// 60 manager ticks: everyone moves east, no teleport step.
const startX = agents.map((a: any) => a.x);
let prev = agents.map((a: any) => [a.x, a.z]);
let maxStep = 0;
for (let t = 0; t < 60; t++) {
  mgr.update(0.1);
  agents.forEach((a: any, i: number) => {
    maxStep = Math.max(maxStep, Math.hypot(a.x - prev[i][0], a.z - prev[i][1]));
    prev[i] = [a.x, a.z];
  });
}
ok('60 ticks: all farmers advanced east, no teleport step',
  agents.every((a: any, i: number) => a.x > startX[i]) && maxStep < 0.6,
  `maxStep=${maxStep.toFixed(3)}`);

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31272 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
