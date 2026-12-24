// V3.2599 — palm grove, apiary and bakery are food
// sources. FOOD_SOURCE_THEME_IDS listed only farm,
// wheat_farm, sea, orchard, pasture, so a staffed palm
// grove (dates), apiary (honey) or bakery (bread) — all
// category 'food', all outputs in FOOD_RESOURCES, all
// already producers in advisorProductionOpportunity
// (sea/apiary joined there V3.2589/V3.2590) — read as
// «لا مصدر طعام بعد» in deriveFirstStep and both
// briefings, ordering a farm beside working food
// production; warehouse food beside them also read
// locked in advisorFoodDaysLeft and needs
// reachableFoodTotal (same omission, V3.1351/V3.1353
// law). Tea stays out: tea is not FOOD_RESOURCES.
import { readFileSync } from 'node:fs';
import {
  advisorFoodDaysLeft, foodSourceState,
} from '../src/game/advisor';
import { reachableFoodTotal } from '../src/game/needs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2599', num(GAME_VERSION) >= 2599,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32599-advisor-food-source-themes-test.ts'"));

function fixture(theme: string | null, degraded = false) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 5, wealthClass: 'unemployed', birthMonth: -29,
    jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    c.themeId === 'palace'
      ? { ...c, secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false, privateOwnerId: null });
  if (theme) {
    const cube = s.cubes.find((c: any) => c.id === 128);
    Object.assign(cube, { themeId: theme,
      secondThemeId: null, degraded, owner: 'player' });
  }
  return s;
}
const food = (s: any) =>
  foodSourceState(s.cubes, s.population, s.citizens);

// Staffed food producers the list omitted.
for (const theme of ['palm_grove', 'apiary', 'bakery']) {
  const f = food(fixture(theme));
  ok(`staffed ${theme} is a working food source`,
    f.exists && f.working, JSON.stringify(f));
}

// Honest neighbours: existing sources still count, tea
// (not FOOD_RESOURCES) still does not.
ok('staffed farm still a working food source',
  food(fixture('farm')).working);
const tea = food(fixture('tea_farm'));
ok('staffed tea farm is not a food source',
  !tea.exists && !tea.working, JSON.stringify(tea));

// Unstaffed/degraded new sources are opened, not erased.
const idle = fixture('palm_grove');
idle.population = 0;
idle.citizens = [];
const idleFood = foodSourceState(idle.cubes, 0, []);
ok('unstaffed palm grove exists, idle cube named',
  idleFood.exists && !idleFood.working &&
  idleFood.idleCubeId === 128, JSON.stringify(idleFood));
const stopped = food(fixture('apiary', true));
ok('degraded apiary exists, stopped, not working',
  stopped.exists && !stopped.working && stopped.degraded &&
  stopped.stoppedCubeId === 128, JSON.stringify(stopped));

// Warehouse food beside a staffed palm grove / apiary is
// reachable, not locked (advisor days + needs total).
const palm = fixture('palm_grove');
palm.warehouse = { ...palm.warehouse, dates: 140,
  fish: 0, crops: 0, wheat: 0, fruit: 0, honey: 0,
  lamb: 0, beef: 0, bread: 0 };
ok('warehouse dates beside staffed palm feed days',
  advisorFoodDaysLeft(palm.warehouse, palm.population,
    palm.citizens, {}, palm.cubes) > 0,
  String(advisorFoodDaysLeft(palm.warehouse,
    palm.population, palm.citizens, {}, palm.cubes)));
const apiary = fixture('apiary');
apiary.warehouse = { ...palm.warehouse, dates: 0,
  honey: 35 };
apiary.chains = { stores: {}, jobs: [], progress: {} };
ok('warehouse honey beside staffed apiary reachable',
  reachableFoodTotal(apiary) >= 35,
  String(reachableFoodTotal(apiary)));
const teaOnly = fixture('tea_farm');
teaOnly.warehouse = { ...palm.warehouse };
teaOnly.chains = { stores: {}, jobs: [], progress: {} };
ok('warehouse food beside tea only stays locked',
  reachableFoodTotal(teaOnly) === 0 &&
  advisorFoodDaysLeft(teaOnly.warehouse,
    teaOnly.population, teaOnly.citizens, {},
    teaOnly.cubes) === 0,
  String(reachableFoodTotal(teaOnly)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
