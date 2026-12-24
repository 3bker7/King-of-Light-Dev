// V3.2605 — advisorIdleProductionCube omitted cotton_farm,
// flax_farm and rubber_grove from its standing-production
// list, although the list already carries the other
// non-sellable gatherers (tea_farm, sheep_pasture) and
// cotton/flax are clothing gatherers beside sheep
// (advisorClothingOpportunity gatherThemes). A stopped
// cotton/flax/rubber place therefore read as "no standing
// production to open", so with sellable food the first
// step ordered a new shop before repairing it — against
// the owner's production-before-trade law (2026-12-23).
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
ok('version at least V3.2605', num(GAME_VERSION) >= 2605,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32605-advisor-idle-fiber-rubber-test.ts'"));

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

// Proven lies: stopped fiber/rubber gatherers are standing
// production, exactly like the sheep pasture already listed.
for (const [id, theme] of [[7, 'cotton_farm'],
  [8, 'flax_farm'], [9, 'rubber_grove']] as const) {
  const idle = advisorIdleProductionCube(
    mk([cube(id, theme, { degraded: true })]));
  ok(`degraded ${theme} is idle production target`,
    idle?.cubeId === id && idle?.themeId === theme,
    JSON.stringify(idle));
}
let idle = advisorIdleProductionCube(mk([cube(7, 'cotton_farm')]));
ok('unstaffed cotton farm is idle production target',
  idle?.cubeId === 7 && idle?.themeId === 'cotton_farm',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([cube(8, 'flax_farm')],
  [worker(1, 8, 'flax_farm')]));
ok('partial-crew flax farm is idle production target',
  idle?.cubeId === 8 && idle?.themeId === 'flax_farm',
  JSON.stringify(idle));

// Player-face consequence: beside a working food source
// sellable bread + stopped cotton/rubber must open the
// stopped producer, not order a shop first.
const settled = (stopped: any) => mk([
  cube(1, 'house'), cube(2, 'well'), cube(3, 'farm'), stopped,
], [{ ...worker(1, 3, 'farm'), homeCubeId: 1 },
  { ...worker(2, 3, 'farm'), homeCubeId: 1 }],
{ bread: 50, water: 50 });
let step: any = deriveFirstStep(
  settled(cube(7, 'cotton_farm', { degraded: true })));
ok('first step opens stopped cotton before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 7, JSON.stringify(step));
step = deriveFirstStep(
  settled(cube(9, 'rubber_grove', { degraded: true })));
ok('first step opens stopped rubber before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 9, JSON.stringify(step));

// Honest neighbours: full crews are not idle; foreign and
// second-slot readings stay exact; wheat wanted priority
// still opens the mill first; sheep neighbour unchanged;
// service places never become idle production.
idle = advisorIdleProductionCube(mk([cube(7, 'cotton_farm')],
  [worker(1, 7, 'cotton_farm'), worker(2, 7, 'cotton_farm')]));
ok('full-crew cotton not idle', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(7, 'cotton_farm', { degraded: true, owner: 'foreign' })]));
ok('foreign cotton never target', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(9, 'house', { secondThemeId: 'flax_farm', degraded: true })]));
ok('second-slot flax found',
  idle?.cubeId === 9 && idle?.themeId === 'flax_farm',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(7, 'cotton_farm', { degraded: true }),
  cube(10, 'mill', { degraded: true })], [], { wheat: 9 }));
ok('wheat wanted priority keeps mill first',
  idle?.cubeId === 10 && idle?.themeId === 'mill',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(11, 'sheep_pasture', { degraded: true })]));
ok('sheep neighbour still target',
  idle?.cubeId === 11 && idle?.themeId === 'sheep_pasture',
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
