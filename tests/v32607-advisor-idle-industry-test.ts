// V3.2607 — advisorIdleProductionCube omitted every
// industry producer (weaver, clothing factory, tannery,
// shoe workshop, blacksmith, carpenter, brick kiln, glass
// furnace, steel furnace, gear workshop, workshop,
// jeweler), although the list already carries the food/
// fiber/rubber/mine gatherers. A stopped manufacture link
// therefore read as "no standing production to open", so
// with sellable food the first step ordered a new shop
// before repairing it — against the owner's production-
// before-trade law (2026-12-23: gather -> manufacture ->
// trade). Restaurant/cafe are service and stay out.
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
ok('version at least V3.2607', num(GAME_VERSION) >= 2607,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32607-advisor-idle-industry-test.ts'"));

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

// Proven lies: every stopped industry producer is
// standing production, exactly like the mine gatherers.
const INDUSTRY = ['weaver', 'clothing_factory', 'tannery',
  'shoe_workshop', 'blacksmith', 'carpenter', 'brick_kiln',
  'glass_furnace', 'steel_furnace', 'gear_workshop',
  'workshop', 'jeweler'] as const;
INDUSTRY.forEach((theme, i) => {
  const idle = advisorIdleProductionCube(
    mk([cube(30 + i, theme, { degraded: true })]));
  ok(`degraded ${theme} is idle production target`,
    idle?.cubeId === 30 + i && idle?.themeId === theme,
    JSON.stringify(idle));
});
let idle = advisorIdleProductionCube(mk([cube(30, 'weaver')]));
ok('unstaffed weaver is idle production target',
  idle?.cubeId === 30 && idle?.themeId === 'weaver',
  JSON.stringify(idle));

// Player-face consequence: beside a working food source
// sellable bread + stopped weaver/factory must open the
// stopped manufacture link, not order a shop first.
const settled = (stopped: any) => mk([
  cube(1, 'house'), cube(2, 'well'), cube(3, 'farm'), stopped,
], [{ ...worker(1, 3, 'farm'), homeCubeId: 1 },
  { ...worker(2, 3, 'farm'), homeCubeId: 1 }],
{ bread: 50, water: 50 });
let step: any = deriveFirstStep(
  settled(cube(30, 'weaver', { degraded: true })));
ok('first step opens stopped weaver before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 30, JSON.stringify(step));
step = deriveFirstStep(
  settled(cube(31, 'clothing_factory', { degraded: true })));
ok('first step opens stopped clothing factory before shop',
  step?.action?.type === 'focus_cube' &&
    step?.action?.cubeId === 31, JSON.stringify(step));

// Honest neighbours: full crew is not idle; foreign and
// second-slot readings stay exact; wheat wanted priority
// still opens the mill first; forest neighbour unchanged;
// service places never become idle production.
idle = advisorIdleProductionCube(mk([cube(30, 'weaver')],
  [worker(1, 30, 'weaver')]));
ok('full-crew weaver not idle', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(30, 'weaver', { degraded: true, owner: 'foreign' })]));
ok('foreign weaver never target', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(9, 'house',
    { secondThemeId: 'clothing_factory', degraded: true })]));
ok('second-slot clothing factory found',
  idle?.cubeId === 9 && idle?.themeId === 'clothing_factory',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(mk([
  cube(30, 'weaver', { degraded: true }),
  cube(10, 'mill', { degraded: true })], [], { wheat: 9 }));
ok('wheat wanted priority keeps mill first',
  idle?.cubeId === 10 && idle?.themeId === 'mill',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(20, 'forest', { degraded: true })]));
ok('forest neighbour still target',
  idle?.cubeId === 20 && idle?.themeId === 'forest',
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(12, 'cafe', { degraded: true })]));
ok('cafe service not idle production', idle === null,
  JSON.stringify(idle));
idle = advisorIdleProductionCube(
  mk([cube(13, 'restaurant', { degraded: true })]));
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
