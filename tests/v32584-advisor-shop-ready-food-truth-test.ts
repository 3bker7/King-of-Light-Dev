// V3.2584 — advisor must not claim ready food / order a
// shop when only wheat stands and the staffed mill+bakery
// chain has not produced anything sellable yet (owner
// 2026-12-23: gather -> manufacture -> trade, «نتاجر بإيه
// واحنا معندناش موارد»). advisorProductionOpportunity
// returns null in that state (producer stands), and the
// shop branch then said «عندك أكل جاهز» — false.
import { readFileSync } from 'node:fs';
import {
  advisorProductionOpportunity, advisorProductionPending,
  computeAdvisorBriefing, deriveFirstStep,
} from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2584', num(GAME_VERSION) >= 2584,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32584-advisor-shop-ready-food-truth-test.ts'"));

const SELLABLE = ['fish', 'crops', 'fruit', 'dates', 'honey',
  'lamb', 'beef', 'bread'];
function state(warehouse: any, withShop = false) {
  const s: any = structuredClone(createFreshGameState(2584));
  const keep = ['mosque', 'farm', 'house', 'well',
    ...(withShop ? ['shop'] : [])];
  s.cubes = s.cubes.filter((c: any) =>
    c.owner !== 'player' || keep.includes(c.themeId));
  for (const c of s.cubes) {
    c.secondThemeId = null;
    if (c.themeId === 'mosque') c.degraded = true;
  }
  const by = (t: string) =>
    s.cubes.find((c: any) => c.themeId === t);
  const mill = structuredClone(by('farm'));
  mill.id = 987; mill.themeId = 'mill'; mill.secondThemeId = null;
  const bakery = structuredClone(by('farm'));
  bakery.id = 988; bakery.themeId = 'bakery';
  bakery.secondThemeId = null;
  s.cubes.push(mill, bakery);
  const jobs = [by('farm'), by('farm'), mill, bakery,
    ...(withShop ? [by('shop')] : [])];
  const tmpl = s.citizens[0];
  s.citizens = jobs.map((jc: any, i: number) => ({
    ...structuredClone(tmpl), id: 300 + i, illness: null,
    homeCubeId: by('house').id, hotelCubeId: null,
    inCamp: false, birthMonth: -360, spouseId: null,
    jobCubeId: jc.id, jobThemeId: jc.themeId, jobSlot: 0,
    employerId: null,
  }));
  s.population = s.citizens.length;
  s.warehouse = { ...s.warehouse, water: 500, wheat: 0,
    flour: 0, ...Object.fromEntries(
      SELLABLE.map((k) => [k, 0])), ...warehouse };
  s.chains = { ...(s.chains ?? {}), stores: {} };
  return s;
}

// Chain running, wheat only, nothing sellable yet.
ok('opp null while chain runs (producer stands)',
  advisorProductionOpportunity({ wheat: 500 },
    ['farm', 'mill', 'bakery']) === null);
let step = deriveFirstStep(state({ wheat: 500 }), 2);
ok('no shop order with wheat only',
  !(step.action.type === 'arm_theme' &&
    (step.action as any).themeId === 'shop'),
  JSON.stringify(step));
ok('no false ready-food claim',
  !step.reasonAr.includes('عندك أكل جاهز'),
  JSON.stringify(step));

// Staffed empty shop, chain running, nothing to fill it.
step = deriveFirstStep(state({ wheat: 500 }, true), 2);
ok('no fill-shop order with nothing sellable',
  !step.titleAr.includes('املأ المحل'),
  JSON.stringify(step));

// Real sellable food still orders the shop, honestly.
step = deriveFirstStep(state({ bread: 500 }), 2);
ok('sellable bread, materials missing: source first (V3.2748)',
  step.id === 'shop' && step.action.type === 'arm_theme' &&
  (step.action as any).themeId === 'forest' &&
  step.reasonAr.includes('ناقص خشب'),
  JSON.stringify(step));
step = deriveFirstStep(state({ bread: 500 }, true), 2);
ok('sellable bread still fills shop',
  step.titleAr.includes('املأ المحل'), JSON.stringify(step));

// Stuck wheat (no mill) still ranks manufacture first.
ok('stuck wheat still mill first',
  advisorProductionOpportunity({ wheat: 30 }, ['farm'])
    ?.themeId === 'mill');

// Pending predicate: running chain / flour+bakery /
// staffed producer empty shelves are pending; ready food
// and stuck wheat are not.
ok('pending wheat+mill+bakery',
  advisorProductionPending({ wheat: 30 },
    ['wheat_farm', 'mill', 'bakery']));
ok('pending flour+bakery',
  advisorProductionPending({ flour: 10 }, ['bakery']));
ok('pending staffed farm empty shelves',
  advisorProductionPending({}, ['farm']));
ok('not pending bread ready',
  !advisorProductionPending({ bread: 5 }, ['bakery']));
ok('not pending stuck wheat no mill',
  !advisorProductionPending({ wheat: 30 }, ['farm']));

// Briefing lines: unemployment + poverty must not arm a
// shop while production is pending (team audit GO).
function briefingLine(wealth: number) {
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
  const farm = s.cubes.find((c: any) => c.id === 128);
  Object.assign(farm, { themeId: 'farm',
    secondThemeId: null, degraded: false, owner: 'player' });
  const mill = s.cubes.find((c: any) => c.id === 129);
  Object.assign(mill, { themeId: 'mill',
    secondThemeId: null, degraded: false, owner: 'player' });
  const bakery = s.cubes.find((c: any) => c.id === 130);
  Object.assign(bakery, { themeId: 'bakery',
    secondThemeId: null, degraded: false, owner: 'player' });
  const assign = (i: number, cubeId: number, theme: string) => {
    s.citizens[i].jobCubeId = cubeId;
    s.citizens[i].jobThemeId = theme;
    s.citizens[i].jobSlot = 0;
  };
  assign(0, 128, 'farm'); assign(1, 128, 'farm');
  assign(2, 129, 'mill'); assign(3, 130, 'bakery');
  s.warehouse = { ...s.warehouse, wheat: 500, flour: 0,
    ...Object.fromEntries(SELLABLE.map((k) => [k, 0])) };
  const input: any = {
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: s.cubes, prices: {}, gold: s.gold,
    citizenWealth: wealth * 14, population: 14,
    satisfaction: s.satisfaction, warehouse: s.warehouse,
  };
  return computeAdvisorBriefing(input).lines;
}
const jobless = briefingLine(25).find((l) =>
  l.textAr.includes('بلا عمل'));
ok('briefing unemployment pending arms no shop',
  !!jobless && jobless.action.type === 'none' &&
  jobless.textAr.includes('الإنتاج شغال'),
  JSON.stringify(jobless));
const poverty = briefingLine(5).find((l) =>
  l.textAr.includes('متوسط ثروة') ||
  l.textAr.includes('جيوب المواطنين'));
ok('briefing poverty pending arms no shop',
  !!poverty && poverty.action.type === 'none' &&
  poverty.textAr.includes('الإنتاج شغال'),
  JSON.stringify(poverty));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
