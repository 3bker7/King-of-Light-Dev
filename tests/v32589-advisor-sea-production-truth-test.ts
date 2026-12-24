// V3.2589 — the sea was absent from the advisor's
// food-producer lists: a staffed fishing sea with no
// fish landed yet made opportunity order a wheat farm
// («مفيش موارد للتجارة») and pending read false, while
// fishermen were already producing sellable fish.
// Same signature also carried a duplicated `chains`
// field (V3.2588). Sea joins producer/pending/running
// truth; a blocked sea opens instead of a false claim.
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
ok('version at least V3.2589', num(GAME_VERSION) >= 2589,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32589-advisor-sea-production-truth-test.ts'"));
const src = readFileSync('src/game/advisor.ts', 'utf8');
const sig = src.slice(src.indexOf(
  'export function advisorFoodProductionState'),
  src.indexOf('}): AdvisorFoodProductionState'));
ok('no duplicated chains field in signature',
  (sig.match(/chains\?: ChainState/g) ?? []).length === 1,
  sig);

// Unit truth: staffed sea alone is production pending,
// never a wheat-farm order.
ok('sea alone: no wheat order',
  advisor.advisorProductionOpportunity({}, ['sea']) === null,
  JSON.stringify(
    advisor.advisorProductionOpportunity({}, ['sea'])));
ok('sea alone: pending true',
  advisor.advisorProductionPending({}, ['sea']) === true);
ok('no producer still gathers wheat first',
  advisor.advisorProductionOpportunity({}, [])
    ?.themeId === 'wheat_farm');
ok('ready fish still sellable (no pending)',
  advisor.advisorProductionPending({ fish: 3 }, ['sea'])
    === false);

const SELLABLE = ['fish', 'crops', 'fruit', 'dates', 'honey',
  'lamb', 'beef', 'bread'];
function fixture(warehouse: any = {}) {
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
  Object.assign(cube, { themeId: 'sea',
    secondThemeId: null, degraded: false, owner: 'player' });
  // Sea crew is 2 (constants.ts): seat both fishermen.
  for (const i of [0, 1])
    Object.assign(s.citizens[i], { jobCubeId: 128,
      jobThemeId: 'sea', jobSlot: 0 });
  s.warehouse = { ...s.warehouse, water: 500, wheat: 0,
    flour: 0, ...Object.fromEntries(
      SELLABLE.map((k) => [k, 0])), ...warehouse };
  s.chains = { ...(s.chains ?? {}), stores: {}, jobs: [],
    progress: {} };
  return s;
}
const stateOf = (s: any) =>
  (advisor as any).advisorFoodProductionState?.({
    cubes: s.cubes, citizens: s.citizens,
    population: s.population, warehouse: s.warehouse,
    chains: s.chains, stores: s.chains.stores });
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

// Staffed sea, no fish yet: pending and running.
let s = fixture();
let st = stateOf(s);
ok('staffed sea pending running',
  !!st && st.pending && st.running, JSON.stringify(st));
let poverty = briefing(s).find((l: any) =>
  l.textAr.includes('متوسط ثروة') ||
  l.textAr.includes('جيوب المواطنين'));
ok('poverty line: running claim, no wheat order',
  !!poverty && poverty.textAr.includes('الإنتاج شغال') &&
  poverty.action.type === 'none', JSON.stringify(poverty));
let jobs = briefing(s).find((l: any) =>
  l.textAr.includes('بلا عمل'));
ok('jobs line: running claim, no wheat order',
  !!jobs && jobs.textAr.includes('الإنتاج شغال') &&
  jobs.action.type === 'none', JSON.stringify(jobs));

// Degraded sea produces nothing: not pending, and the
// gather-first order stays honest.
s = fixture();
s.cubes.find((c: any) => c.id === 128).degraded = true;
st = stateOf(s);
ok('degraded sea not pending',
  !!st && !st.pending, JSON.stringify(st));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
