// V3.1389 — the daily advisor summary's low-food-days line
// («الطعام يكفي N أيام») always armed a NEW farm when a working
// food source stood, even beside a maintenance-stopped food
// source ready to feed people again once its upkeep is paid —
// against the stopped-source law the first step follows
// (V3.1305: low food reopens the stopped source first). The
// line now names and opens the stopped source (either half);
// with no stopped source it arms the farm as before, and with
// plenty of food it stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1389, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31389-advisor-daily-food-days-stopped-test.ts'"));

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

const foodLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('الطعام يكفي'));

// Working farm only, no food stored: arm a new farm, as before.
const workingOnly = emptyCubes.map((c: any, i: number) => i === 3
  ? { ...c, owner: 'player', themeId: 'farm' } : c);
const workingLine: any = foodLine(daily({ cubes: workingOnly }));
ok('low food days named', !!workingLine,
  JSON.stringify(daily({ cubes: workingOnly }).map((l: any) => l.textAr)));
ok('working only arms farm',
  workingLine?.action?.type === 'arm_theme' &&
    workingLine.action.themeId === 'farm',
  JSON.stringify(workingLine?.action));

// Stopped farm (second half) beside the working one: named and
// opened, never replaced by a new farm beside it.
const stoppedBeside = workingOnly.map((c: any, i: number) => i === 5
  ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true } : c);
const stoppedLine: any = foodLine(daily({ cubes: stoppedBeside }));
ok('stopped source beside working named',
  !!stoppedLine?.textAr.includes('واقف صيانة'), stoppedLine?.textAr);
ok('stopped source beside working focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stoppedBeside[5].id,
  JSON.stringify(stoppedLine?.action));

// Stopped farm in the first half beside the working one: same.
const stoppedFirst = workingOnly.map((c: any, i: number) => i === 6
  ? { ...c, owner: 'player', themeId: 'farm', degraded: true } : c);
const stoppedFirstLine: any = foodLine(daily({ cubes: stoppedFirst }));
ok('stopped first half named',
  !!stoppedFirstLine?.textAr.includes('واقف صيانة'),
  stoppedFirstLine?.textAr);
ok('stopped first half focused',
  stoppedFirstLine?.action?.type === 'focus_cube' &&
    stoppedFirstLine.action.cubeId === stoppedFirst[6].id,
  JSON.stringify(stoppedFirstLine?.action));

// Plenty of food: silent as before, stopped source or not.
const fullWarehouse = { ...emptyWarehouse, crops: 100000 };
ok('plenty of food silent',
  !foodLine(daily({ cubes: stoppedBeside, warehouse: fullWarehouse })));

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

console.log(`\n==== V31389 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
