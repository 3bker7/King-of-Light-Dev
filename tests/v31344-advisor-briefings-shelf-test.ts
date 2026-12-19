// V3.1344 — V3.1343 taught deriveFirstStep that shelf food is
// real food, but the monthly briefing and the daily secretary
// still counted warehouse + pantry only. A full staffed shelf
// beside an empty warehouse read «المخزون 0 أيام» / «الطعام
// يكفي 0 أيام» in both briefings while a month of food stood
// for sale. Both briefings count the staffed shelf now; an
// unstaffed shelf still sells nobody and is not counted.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorBriefing, computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1344, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31344-advisor-briefings-shelf-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
const citizens = base.citizens.map((c: any) => ({ ...c, foodPantry: {} }));

// 142:1 is the founding bakery, staffed at genesis (V3.1343);
// the founding shops (119:1, 129:0) hold no worker yet.
const shelfFull: any = {
  ...base, warehouse, citizens,
  chains: { ...base.chains, stores: { '142:1': { bread: 3000 } } },
};
const shelfEmpty: any = {
  ...base, warehouse, citizens,
  chains: { ...base.chains, stores: {} },
};
const shelfUnstaffed: any = {
  ...base, warehouse, citizens,
  chains: { ...base.chains, stores: { '129:0': { crops: 3000 } } },
};

const dailyInput = (s: any): any => ({
  day: 1, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: s.gold,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
  palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
  salaryMode: s.salarySystem?.mode, minimumWageGold: s.minimumWageGold,
});
const dailyTexts = (s: any): string[] =>
  computeDailyBriefing(dailyInput(s)).missing.map((l: any) => l.textAr);
const lowFood = (texts: string[]) =>
  texts.filter((t) => /الطعام يكفي|المخزون \d+ أيام/.test(t));

ok('daily: full staffed shelf, no false low-food line',
  lowFood(dailyTexts(shelfFull)).length === 0,
  JSON.stringify(lowFood(dailyTexts(shelfFull))));
ok('daily: empty shelf, honest low-food line stands',
  lowFood(dailyTexts(shelfEmpty)).length > 0,
  JSON.stringify(dailyTexts(shelfEmpty)));
ok('daily: unstaffed shelf does not count',
  lowFood(dailyTexts(shelfUnstaffed)).length > 0,
  JSON.stringify(dailyTexts(shelfUnstaffed)));

// Monthly briefing speaks the food lesson only with no working
// food source — degrade every food-source cube to reach it.
const FOOD_THEMES = ['farm', 'wheat_farm', 'sea', 'orchard', 'pasture'];
const noSource = (s: any): any => ({
  ...s,
  cubes: s.cubes.map((c: any) =>
    FOOD_THEMES.includes(c.themeId) || FOOD_THEMES.includes(c.secondThemeId)
      ? { ...c, degraded: true } : c),
});
const monthlyTexts = (s: any): string[] =>
  advisorBriefing(s).lines.map((l: any) => l.textAr);
const zeroDays = (texts: string[]) =>
  texts.filter((t) => /المخزون 0 أيام/.test(t));

ok('monthly: full staffed shelf, no false zero-days line',
  zeroDays(monthlyTexts(noSource(shelfFull))).length === 0,
  JSON.stringify(zeroDays(monthlyTexts(noSource(shelfFull)))));
ok('monthly: empty shelf, honest zero-days line stands',
  zeroDays(monthlyTexts(noSource(shelfEmpty))).length > 0,
  JSON.stringify(monthlyTexts(noSource(shelfEmpty))));
// Degrading the food sources frees workers who staff the shop,
// so stop the shop itself too — a stopped shelf sells nobody.
const shelfStopped: any = {
  ...shelfUnstaffed,
  cubes: shelfUnstaffed.cubes.map((c: any) =>
    c.id === 129 ? { ...c, degraded: true } : c),
};
ok('monthly: stopped shelf does not count',
  zeroDays(monthlyTexts(noSource(shelfStopped))).length > 0,
  JSON.stringify(monthlyTexts(noSource(shelfStopped))));

ok('food lines under 12 words',
  [...lowFood(dailyTexts(shelfEmpty)),
   ...zeroDays(monthlyTexts(noSource(shelfEmpty)))]
    .every((t) => t.split('\n')
      .every((line) => line.split(/\s+/).length < 12)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31344 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
