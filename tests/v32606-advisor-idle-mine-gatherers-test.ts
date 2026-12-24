// V3.2606 — advisorIdleProductionCube omitted every
// category-'mines' gatherer (forest, quarry, coal/iron/
// copper/gold/gem mines, oil well), although the list
// already carries the food/fiber/rubber gatherers. A
// stopped wood/stone/metal gatherer therefore read as
// "no standing production to open", so with sellable
// food the first step ordered a new shop before repairing
// it — against the owner's production-before-trade law
// (2026-12-23: gather -> manufacture -> trade).
import { readFileSync } from 'node:fs';
import { advisorIdleProductionCube, deriveFirstStep }
  from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2606', num(GAME_VERSION) >= 2606,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32606-advisor-idle-mine-gatherers-test.ts'"));

const cube = (id: number, themeId: string, extra: any = {}) => ({
  id, owner: 'player', themeId, secondThemeId: null,
  degraded: false, builtAt: id, ...extra });
const worker = (id: number, cubeId: number, themeId: string) => ({
  id, jobCubeId: cubeId, jobThemeId: themeId, jobSlot: 0,
  employerId: null, cvFiled: false, spouseId: null });
const mk = (cubes: any[], citizens: any[] = [],
  warehouse: any = {}) => {
  const st: any = createFreshGameState(1700000000000, 4242);
  st.cubes = cubes; st.citizens = citizens;
  st.population = citizens.length; st.warehouse = warehouse;
  st.arrears = 0;
  return st;
};

// Proven lies: every stopped mines-category gatherer is
// standing production, exactly like the rubber grove.
const MINES = ['forest', 'quarry', 'coal_mine', 'iron_mine',
  'copper_mine', 'gold_mine', 'gem_mine', 'oil_well'] as const;
MINES.forEach((theme, i) => {
  const idle = advisorIdleProductionCube(
    mk([cube(20 + i, theme, { degraded: true })]));
  ok(`degraded ${theme} is idle production target`,
    idle?.cubeId === 20 + i && idle?.themeId === theme,
    JSON.stringify(idle));
});
let idle = advisorIdleProductionCube(mk([cube(20, 'forest')]));
ok('unstaffed forest is idle production target',
  idle?.cubeId === 20 && idle?.themeId === 'forest',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([cube(21, 'quarry')],
  [worker(1, 21, 'quarry')]));
ok('partial-crew quarry is idle production target',
  idle?.cubeId === 21 && idle?.themeId === 'quarry',
  JSON.stringify(idle));

// Player-face consequence: beside a working food source
// sellable bread + stopped forest/quarry must open the
// stopped gatherer, not order a shop first.
const settled = (stopped: any) => mk([
  cube(1, 'house'), cube(2, 'well'), cube(3, 'farm'), stopped,
], [{ ...worker(1, 3, 'farm'), homeCubeId: 1 },
  { ...worker(2, 3, 'farm'), homeCubeId: 1 }],
{ bread: 50, water: 50 });
let step: any = deriveFirstStep(
  settled(cube(20, 'forest', { degraded: true })));
ok('first step opens stopped forest before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 20, JSON.stringify(step));
step = deriveFirstStep(
  settled(cube(21, 'quarry', { degraded: true })));
ok('first step opens stopped quarry before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 21, JSON.stringify(step));

// Honest neighbours: full crews are not idle; foreign and
// second-slot readings stay exact; wheat wanted priority
// still opens the mill first; cotton neighbour unchanged;
// service places never become idle production.
idle = advisorIdleProductionCube(mk([cube(20, 'forest')],
  [worker(1, 20, 'forest')]));
ok('full-crew forest not idle', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([cube(21, 'quarry')],
  [worker(1, 21, 'quarry'), worker(2, 21, 'quarry')]));
ok('full-crew quarry not idle', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(20, 'forest', { degraded: true, owner: 'foreign' })]));
ok('foreign forest never target', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(9, 'house', { secondThemeId: 'quarry', degraded: true })]));
ok('second-slot quarry found',
  idle?.cubeId === 9 && idle?.themeId === 'quarry',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(20, 'forest', { degraded: true }),
  cube(10, 'mill', { degraded: true })], [], { wheat: 9 }));
ok('wheat wanted priority keeps mill first',
  idle?.cubeId === 10 && idle?.themeId === 'mill',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(7, 'cotton_farm', { degraded: true })]));
ok('cotton neighbour still target',
  idle?.cubeId === 7 && idle?.themeId === 'cotton_farm',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(12, 'restaurant', { degraded: true })]));
ok('restaurant service not idle production', idle === null,
  JSON.stringify(idle));

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
