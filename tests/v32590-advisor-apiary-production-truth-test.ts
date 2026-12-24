// V3.2590 — the apiary was absent from the advisor's
// food-producer lists (same class as the sea, V3.2589):
// a staffed apiary with fruit in its own store and no
// honey landed yet read as «no resources, grow wheat»
// while the beekeeper already produced sellable honey.
import { readFileSync } from 'node:fs';
import * as advisor from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2590', num(GAME_VERSION) >= 2590,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32590-advisor-apiary-production-truth-test.ts'"));

const SELLABLE = ['fish', 'crops', 'fruit', 'dates', 'honey',
  'lamb', 'beef', 'bread'];
const productionState = (advisor as any)
  .advisorFoodProductionState;

function fixture(stores: any = {}, degraded = false) {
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
    ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
      ? { ...c, secondThemeId: c.themeId === 'house'
          ? c.secondThemeId : null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false });
  const cube = s.cubes.find((c: any) => c.id === 128);
  Object.assign(cube, { themeId: 'apiary',
    secondThemeId: null, degraded, owner: 'player' });
  Object.assign(s.citizens[0], { jobCubeId: 128,
    jobThemeId: 'apiary', jobSlot: 0 });
  s.warehouse = { ...s.warehouse, water: 500, wheat: 0,
    flour: 0, ...Object.fromEntries(
      SELLABLE.map((k) => [k, 0])) };
  s.chains = { ...(s.chains ?? {}), stores, jobs: [],
    progress: {} };
  return s;
}
function briefing(s: any) {
  return advisor.computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: s.cubes, prices: {}, gold: s.gold,
    citizenWealth: s.citizens.reduce(
      (a: number, c: any) => a + c.wealth, 0),
    population: 14, satisfaction: s.satisfaction,
    warehouse: s.warehouse, stores: s.chains.stores,
    chains: s.chains,
  } as any).lines;
}
const stateOf = (s: any) => productionState?.({
  cubes: s.cubes, citizens: s.citizens,
  population: s.population, warehouse: s.warehouse,
  chains: s.chains, stores: s.chains.stores,
});
const povertyOf = (lines: any[]) => lines.find((l: any) =>
  l.textAr.includes('متوسط ثروة') ||
  l.textAr.includes('جيوب المواطنين'));
const jobsOf = (lines: any[]) => lines.find((l: any) =>
  l.textAr.includes('بلا عمل'));

// Staffed apiary is a food producer: no wheat order.
ok('apiary producer: no wheat order',
  advisor.advisorProductionOpportunity({}, ['apiary']) === null,
  JSON.stringify(
    advisor.advisorProductionOpportunity({}, ['apiary'])));
ok('apiary pending before honey lands',
  advisor.advisorProductionPending({}, ['apiary']) === true);

// Fruit in the apiary store: cycle can run.
let s = fixture({ '128:0': { fruit: 1 } });
let st = stateOf(s);
ok('fed apiary pending and running',
  !!st && st.pending && st.running &&
  st.blockedThemeId === null, JSON.stringify(st));
let lines = briefing(s);
let poverty = povertyOf(lines);
ok('poverty line keeps running claim, no wheat',
  !!poverty && poverty.textAr.includes('الإنتاج شغال') &&
  poverty.action.type === 'none', JSON.stringify(poverty));
let jobs = jobsOf(lines);
ok('jobs line keeps running claim, no wheat',
  !!jobs && jobs.textAr.includes('الإنتاج شغال') &&
  jobs.action.type === 'none', JSON.stringify(jobs));

// No fruit anywhere: pending, stopped, opens the apiary.
s = fixture();
st = stateOf(s);
ok('starved apiary pending not running',
  !!st && st.pending && !st.running &&
  st.blockedThemeId === 'apiary' &&
  st.blockedCubeId === 128, JSON.stringify(st));
lines = briefing(s);
poverty = povertyOf(lines);
ok('poverty line names stop and opens apiary',
  !!poverty && !poverty.textAr.includes('الإنتاج شغال') &&
  poverty.textAr.includes('الإنتاج واقف') &&
  poverty.action.type === 'focus_cube' &&
  poverty.action.cubeId === 128, JSON.stringify(poverty));
jobs = jobsOf(lines);
ok('jobs line names stop and opens apiary',
  !!jobs && !jobs.textAr.includes('الإنتاج شغال') &&
  jobs.textAr.includes('الإنتاج واقف') &&
  jobs.action.type === 'focus_cube' &&
  jobs.action.cubeId === 128, JSON.stringify(jobs));

// Ready honey ends pending honestly (sellable food).
ok('ready honey not pending',
  advisor.advisorProductionPending({ honey: 2 }, ['apiary'])
    === false);

// Degraded apiary is no producer: gather order is honest.
s = fixture({ '128:0': { fruit: 1 } }, true);
st = stateOf(s);
ok('degraded apiary not pending',
  !!st && !st.pending && !st.running, JSON.stringify(st));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
