// V3.1390 — the daily advisor summary's food-need line
// («الغذاء لا يكفي الشعب حالياً») always armed a NEW farm when a
// working food source stood and the food score was low, even
// beside a maintenance-stopped food source ready to feed people
// again once its upkeep is paid — against the stopped-source
// law the first step and the low-food-days line follow
// (V3.1305/V3.1389). The line now names and opens the stopped
// source (either half); with no stopped source it arms the
// farm as before, and with enough food it stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1390, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31390-advisor-daily-food-need-stopped-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const emptyWarehouse = { ...s.warehouse };
for (const k of foodKeys) emptyWarehouse[k] = 0;
const citizens = s.citizens.map((c: any) => ({ ...c, foodPantry: {} }));

const daily = (over: any = {}) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: emptyCubes, citizens,
    warehouse: emptyWarehouse, prices: s.prices, gold: 1000,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 24, chains: { ...s.chains, stores: {} },
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0,
    lastMonthStats: s.lastMonthStats, playerLevel: 2,
    ...over,
  } as never).missing;

const needLine = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('الغذاء لا يكفي') || l.textAr.includes('الغذاء قليل'));

// Working farm only, no food stored: arm a new farm, as before.
const workingOnly = emptyCubes.map((c: any, i: number) => i === 3
  ? { ...c, owner: 'player', themeId: 'farm' } : c);
const workingLine: any = needLine(daily({ cubes: workingOnly }));
ok('food need named', !!workingLine,
  JSON.stringify(daily({ cubes: workingOnly }).map((l: any) => l.textAr)));
ok('working only arms farm',
  workingLine?.action?.type === 'arm_theme' &&
    workingLine.action.themeId === 'farm',
  JSON.stringify(workingLine?.action));

// Stopped farm (second half) beside the working one: named and
// opened, never replaced by a new farm beside it.
const stoppedBeside = workingOnly.map((c: any, i: number) => i === 5
  ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true } : c);
const stoppedLine: any = needLine(daily({ cubes: stoppedBeside }));
ok('stopped source beside working named',
  !!stoppedLine?.textAr.includes('واقف صيانة'), stoppedLine?.textAr);
ok('stopped source beside working focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stoppedBeside[5].id,
  JSON.stringify(stoppedLine?.action));

// Stopped farm in the first half beside the working one: same.
const stoppedFirst = workingOnly.map((c: any, i: number) => i === 6
  ? { ...c, owner: 'player', themeId: 'farm', degraded: true } : c);
const stoppedFirstLine: any = needLine(daily({ cubes: stoppedFirst }));
ok('stopped first half named',
  !!stoppedFirstLine?.textAr.includes('واقف صيانة'),
  stoppedFirstLine?.textAr);
ok('stopped first half focused',
  stoppedFirstLine?.action?.type === 'focus_cube' &&
    stoppedFirstLine.action.cubeId === stoppedFirst[6].id,
  JSON.stringify(stoppedFirstLine?.action));

// Plenty of food at home: silent as before, stopped source
// or not (the food score reads household access, not a locked
// storehouse).
const fedCitizens = citizens.map((c: any) => ({
  ...c,
  foodPantry: { crops: 50, fish: 50, fruit: 50, bread: 50 },
}));
ok('plenty of food silent',
  !needLine(daily({ cubes: stoppedBeside, citizens: fedCitizens })));

for (const line of [workingLine, stoppedLine, stoppedFirstLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('food line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31390 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
