// V3.2588 — a full crew is not production. A staffed
// bakery with no flour/water (or farm with no water)
// made the briefing claim «الإنتاج شغال، الأكل بيجهز»
// while its cycle could not run (owner advisor truth
// 2026-12-23: gather -> manufacture -> trade, every
// shown word backed by real logic).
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
ok('version at least V3.2588', num(GAME_VERSION) >= 2588,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32588-advisor-production-running-truth-test.ts'"));

const SELLABLE = ['fish', 'crops', 'fruit', 'dates', 'honey',
  'lamb', 'beef', 'bread'];
const productionState = (advisor as any)
  .advisorFoodProductionState;

function fixture(themes: string[], warehouse: any = {},
  stores: any = {}, wealth = 5) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth, wealthClass: 'unemployed', birthMonth: -29,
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
  themes.forEach((theme, i) => {
    const cube = s.cubes.find((c: any) => c.id === 128 + i);
    Object.assign(cube, { themeId: theme,
      secondThemeId: null, degraded: false, owner: 'player' });
    Object.assign(s.citizens[i], { jobCubeId: cube.id,
      jobThemeId: theme, jobSlot: 0 });
  });
  s.warehouse = { ...s.warehouse, water: 500, wheat: 0,
    flour: 0, ...Object.fromEntries(
      SELLABLE.map((k) => [k, 0])), ...warehouse };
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

// Starved bakery: pending (no shop), but NOT running.
let s = fixture(['bakery']);
let st = stateOf(s);
ok('starved bakery pending not running',
  !!st && st.pending && !st.running &&
  st.blockedThemeId === 'bakery', JSON.stringify(st));
let lines = briefing(s);
let poverty = lines.find((l: any) =>
  l.textAr.includes('متوسط ثروة') ||
  l.textAr.includes('جيوب المواطنين'));
ok('poverty line no false running claim',
  !!poverty && !poverty.textAr.includes('الإنتاج شغال') &&
  poverty.textAr.includes('الإنتاج واقف') &&
  poverty.action.type === 'focus_cube' &&
  poverty.action.cubeId === 128, JSON.stringify(poverty));
let jobs = lines.find((l: any) => l.textAr.includes('بلا عمل'));
ok('jobs line no false running claim or shop',
  !!jobs && !jobs.textAr.includes('الإنتاج شغال') &&
  jobs.textAr.includes('الإنتاج واقف') &&
  jobs.action.type === 'focus_cube' &&
  jobs.action.cubeId === 128, JSON.stringify(jobs));

// Bakery with flour in its own store + warehouse water runs.
s = fixture(['bakery'], {}, { '128:0': { flour: 1 } });
st = stateOf(s);
ok('fed bakery running', !!st && st.pending && st.running,
  JSON.stringify(st));
poverty = briefing(s).find((l: any) =>
  l.textAr.includes('متوسط ثروة') ||
  l.textAr.includes('جيوب المواطنين'));
ok('running claim kept when cycle can run',
  !!poverty && poverty.textAr.includes('الإنتاج شغال') &&
  poverty.action.type === 'none', JSON.stringify(poverty));

// Mill working toward a waiting bakery is a running chain.
s = fixture(['mill', 'bakery'], {},
  { '128:0': { wheat: 2 } });
st = stateOf(s);
ok('mill feeding bakery running',
  !!st && st.pending && st.running, JSON.stringify(st));

// Farm without water cannot run; with water it can.
s = fixture(['farm'], { water: 0 });
st = stateOf(s);
ok('dry farm pending not running',
  !!st && st.pending && !st.running &&
  st.blockedThemeId === 'farm', JSON.stringify(st));
s = fixture(['farm'], { water: 500 });
st = stateOf(s);
ok('watered farm running', !!st && st.pending && st.running,
  JSON.stringify(st));

// Private loss-making cycle is paused by the engine too.
s = fixture(['bakery'], {}, { '128:0': { flour: 1 } });
s.cubes.find((c: any) => c.id === 128).privateOwnerId = 14;
s.citizens[0].employerId = 14;
st = productionState?.({ cubes: s.cubes, citizens: s.citizens,
  population: s.population, warehouse: s.warehouse,
  chains: s.chains, stores: s.chains.stores,
  prices: { flour: 100, bread: 1 } });
ok('private loss-making bakery not running',
  !!st && st.pending && !st.running, JSON.stringify(st));

// Tea/sheep produce no sellable food: gather food first,
// never pending behind a shop order.
ok('tea alone still needs food gathering',
  advisor.advisorProductionOpportunity({}, ['tea_farm'])
    ?.themeId === 'wheat_farm');
ok('sheep alone still needs food gathering',
  advisor.advisorProductionOpportunity({}, ['sheep_pasture'])
    ?.themeId === 'wheat_farm');

// First step wiring reads the same production state.
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('first step and briefing share production state',
  (src.match(/advisorFoodProductionState\(/g) ?? []).length >= 3);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
