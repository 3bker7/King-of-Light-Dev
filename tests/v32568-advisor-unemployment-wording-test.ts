// V3.2568 — advisor unemployment fallback wording.
// Owner defect 2026-12-23: advisor ordered a shop while
// «معندناش موارد اصلا». First step and poverty line rank
// production before trade; unemployment line still armed
// shop at >=34% with stuck wheat/flour or no resources.
import { readFileSync } from 'node:fs';
import { advisorProductionOpportunity, computeAdvisorBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2568', num(GAME_VERSION) >= 2568, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32568-advisor-unemployment-wording-test.ts'"));

const unemploymentLine = (mutate: (s: any, input: any) => void) => {
  const s: any = createFreshGameState(Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 25, wealthClass: 'unemployed',
    birthMonth: -360, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
      ? { ...c, secondThemeId: c.themeId === 'house'
          ? c.secondThemeId : null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false });
  s.warehouse = { ...s.warehouse, wheat: 0, flour: 0,
    crops: 0, bread: 0, fish: 0, fruit: 0, dates: 0,
    honey: 0, lamb: 0, beef: 0 };
  const input: any = {
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: {}, gold: s.gold, citizenWealth: 350,
    population: 14, satisfaction: s.satisfaction,
    warehouse: s.warehouse,
  };
  mutate(s, input);
  return computeAdvisorBriefing(input).lines.find((l) =>
    l.textAr.includes('بلا عمل') || l.textAr.includes('البطالة'));
};
const act = (l: any) => JSON.stringify(l?.action);
const wordsOk = (l: any) => !!l && l.textAr.split('\n')
  .every((x: string) => x.trim().split(/\s+/).length < 12);


const sellable = unemploymentLine((_s, i) => { i.warehouse.bread = 10; });
ok('fallback explains shop opens work',
  !!sellable?.textAr.includes('محل جديد يفتح مكان عمل.'),
  sellable?.textAr);
ok('fallback no generic projects phrase',
  !!sellable && !sellable.textAr.includes('ابنِ مشاريع') &&
  !sellable.textAr.includes('البطالة تضرب'), sellable?.textAr);
ok('fallback still arms shop',
  act(sellable) === '{"type":"arm_theme","themeId":"shop"}');
const bandSellable = unemploymentLine((_s, i) => {
  i.citizens = i.citizens.map((c: any, n: number) =>
    n < 6 ? c : { ...c, wealth: 500, wealthClass: 'rich' });
  i.warehouse.bread = 10;
});
ok('band fallback same explained shape',
  bandSellable?.textAr === sellable?.textAr.replace(
    sellable.textAr.split('\n')[0], bandSellable.textAr.split('\n')[0]) &&
  !!bandSellable?.textAr.includes('محل جديد يفتح مكان عمل.'),
  bandSellable?.textAr);
ok('wheat reason names bakery',
  advisorProductionOpportunity({ wheat: 5 }, ['mill'])?.reasonAr ===
    'القمح يتصنع خبزًا في المخبز قبل التجارة.');
ok('no-resources reason names wheat planting',
  advisorProductionOpportunity({}, [])?.reasonAr ===
    'مفيش موارد للتجارة، نزرع قمحًا الأول.');
ok('fallback lines under 12 words', wordsOk(sellable),
  sellable?.textAr);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
