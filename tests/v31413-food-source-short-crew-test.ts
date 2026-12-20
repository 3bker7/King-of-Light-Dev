// V3.1413 — a food source with a partial crew seated (farm
// 1 of 2, paid per V3.422) was called «بلا عمال» by the
// advisor first step, the monthly summary, the daily founding
// line and the daily hunger line. The short crew is now
// counted truthfully on every one of those faces; a truly
// workerless source keeps its old line, a full crew stays
// silent, and maintenance wording still wins.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  advisorBriefing, computeDailyBriefing, deriveFirstStep,
  foodSourceState,
} from '../src/game/advisor';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1413, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31413-food-source-short-crew-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
  privateOwnerId: null, degraded: false,
}));
const playerIdx = emptyCubes
  .map((c: any, i: number) => c.owner === 'player' ? i : -1)
  .filter((i: number) => i >= 0);
const [houseIdx, wellIdx, farmIdx] = playerIdx;

const citizens = (count: number, eligible = true) =>
  s.citizens.slice(0, count).map((c: any) => ({
    ...c, cvFiled: eligible, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null,
    homeCubeId: emptyCubes[houseIdx].id,
  }));

const cubesFor = (second: boolean, degraded = false) =>
  emptyCubes.map((c: any, i: number) => {
    if (i === houseIdx) return { ...c, themeId: 'house' };
    if (i === wellIdx) return { ...c, themeId: 'well' };
    if (i === farmIdx) return {
      ...c,
      themeId: second ? null : 'farm',
      secondThemeId: second ? 'farm' : null,
      degraded,
    };
    return c;
  });

const stateFor = (cubes: any[], people: any[]) => ({
  ...s, cubes, citizens: people, population: people.length,
  warehouse: { ...s.warehouse, water: 100000, crops: 0, bread: 0 },
  chains: { ...s.chains, stores: {} },
});

const daily = (cubes: any[], people: any[], hungerFlag = true) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes, citizens: people,
    warehouse: { ...s.warehouse, water: 100000, crops: 0, bread: 0 },
    prices: s.prices, gold: 1000,
    population: people.length, satisfaction: s.satisfaction,
    hungerFlag, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: { ...s.chains, stores: {} },
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0, lastMonthStats: s.lastMonthStats,
    playerLevel: 2,
  } as never).missing;

const foodLine = (lines: any[]) => lines.find((l: any) =>
  l.textAr.includes('مصدر طعام') && l.textAr.includes('المخزون'));
const hungerLine = (lines: any[]) => lines.find((l: any) =>
  l.textAr.includes('الشعب جائع اليوم'));

for (const second of [false, true]) {
  const half = second ? 'second' : 'first';
  const cubes = cubesFor(second);
  const people = citizens(1);
  const staffing = computeStaffing(cubes, people.length, people);
  ok(`farm partial crew seated (${half} half)`,
    staffing.partialSlots?.get(
      makeSlotKey(cubes[farmIdx].id, second ? 1 : 0)) === 1);
  const food: any = foodSourceState(cubes, people.length, people);
  ok(`food state counts short crew (${half} half)`,
    food.partialCrew === 1 && food.neededCrew === 2,
    JSON.stringify(food));

  const step: any = deriveFirstStep(stateFor(cubes, people), 2);
  ok(`first step is food (${half} half)`, step.id === 'food_source',
    JSON.stringify(step));
  ok(`first step counts short crew (${half} half)`,
    step.reasonAr.includes('طاقمه ناقص: 1 عاملًا من 2 عاملًا'), step.reasonAr);
  ok(`first step never workerless (${half} half)`,
    !step.reasonAr.includes('بلا عمال'), step.reasonAr);
  ok(`first step opens farm (${half} half)`,
    step.action?.type === 'focus_cube' &&
      step.action.cubeId === cubes[farmIdx].id,
    JSON.stringify(step.action));

  const monthly: any = foodLine(advisorBriefing(stateFor(cubes, people)).lines);
  ok(`monthly counts short crew (${half} half)`,
    !!monthly?.textAr.includes('طاقمه ناقص: 1 عاملًا من 2 عاملًا'), monthly?.textAr);
  ok(`monthly never workerless (${half} half)`,
    !!monthly && !monthly.textAr.includes('بلا عمال'), monthly?.textAr);
  ok(`monthly opens labor (${half} half)`,
    monthly?.action?.type === 'open_office' &&
      monthly.action.tab === 'labor',
    JSON.stringify(monthly?.action));

  const dailyLines = daily(cubes, people);
  const founding: any = foodLine(dailyLines);
  ok(`daily counts short crew (${half} half)`,
    !!founding?.textAr.includes('طاقمه ناقص: 1 عاملًا من 2 عاملًا'), founding?.textAr);
  ok(`daily never workerless (${half} half)`,
    !!founding && !founding.textAr.includes('بلا عمال'), founding?.textAr);
  const hunger: any = hungerLine(dailyLines);
  ok(`hunger counts short crew (${half} half)`,
    !!hunger?.textAr.includes('طاقمه ناقص:\n1 عاملًا من 2 عاملًا'), hunger?.textAr);
  ok(`hunger never workerless (${half} half)`,
    !!hunger && !hunger.textAr.includes('بلا عمال'), hunger?.textAr);
  ok(`hunger opens labor (${half} half)`,
    hunger?.action?.type === 'open_office' &&
      hunger.action.tab === 'labor',
    JSON.stringify(hunger?.action));

  for (const text of [step.reasonAr, monthly?.textAr,
    founding?.textAr, hunger?.textAr]) {
    if (!text) continue;
    for (const part of text.split('\n')) {
      ok(`line under 12 words (${half} half)`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
    ok(`no English on face (${half} half)`, !/[A-Za-z]/.test(text), text);
  }
}

// Nobody eligible: the old workerless wording stays everywhere.
{
  const cubes = cubesFor(false);
  const people = citizens(1, false);
  const step: any = deriveFirstStep(stateFor(cubes, people), 2);
  ok('nobody seated keeps workerless step',
    step.reasonAr.includes('بلا عمال'), step.reasonAr);
  const monthly: any = foodLine(advisorBriefing(stateFor(cubes, people)).lines);
  ok('nobody seated keeps workerless monthly',
    !!monthly?.textAr.includes('بلا عمال'), monthly?.textAr);
  const hunger: any = hungerLine(daily(cubes, people));
  ok('nobody seated keeps workerless hunger',
    !!hunger?.textAr.includes('بلا عمال'), hunger?.textAr);
}

// Full crew: food source works, no short-crew line anywhere.
{
  const cubes = cubesFor(false);
  const people = citizens(2);
  const food: any = foodSourceState(cubes, people.length, people);
  ok('full crew working', food.working === true, JSON.stringify(food));
  const monthly: any = foodLine(advisorBriefing(stateFor(cubes, people)).lines);
  ok('full crew monthly silent', !monthly, monthly?.textAr);
  const hunger: any = hungerLine(daily(cubes, people));
  ok('full crew hunger never short crew',
    !!hunger && !hunger.textAr.includes('طاقمه ناقص') &&
      !hunger.textAr.includes('بلا عمال'), hunger?.textAr);
}

// Maintenance-stopped farm: maintenance wording still wins.
{
  const cubes = cubesFor(true, true);
  const people = citizens(1);
  const step: any = deriveFirstStep(stateFor(cubes, people), 2);
  ok('stopped farm named maintenance',
    step.reasonAr.includes('صيانة') &&
      !step.reasonAr.includes('طاقمه ناقص'), step.reasonAr);
  const hunger: any = hungerLine(daily(cubes, people));
  ok('stopped farm hunger maintenance',
    !!hunger?.textAr.includes('واقف صيانة') &&
      !hunger.textAr.includes('طاقمه ناقص'), hunger?.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31413 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
