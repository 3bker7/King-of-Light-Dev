// V3.1391 — the daily advisor summary's water-scarcity line
// («الماء شحيح حالياً») always armed a NEW well when a working
// well stood and the water score was low, even beside a
// maintenance-stopped well ready to draw again once its upkeep
// is paid — against the stopped-well law the first step and
// the water summary line follow (V3.1298/V3.1304/V3.1370).
// The line now names and opens the stopped well (either
// half); with no stopped well it arms the well as before,
// and with plenty of water it stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1391, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31391-advisor-daily-water-need-stopped-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));
const dryWarehouse = { ...s.warehouse, water: 0 };

const daily = (over: any = {}) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: emptyCubes, citizens: s.citizens,
    warehouse: dryWarehouse, prices: s.prices, gold: 1000,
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

const waterLine = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('الماء شحيح') || l.textAr.includes('الماء قليل'));

// Working well only, no water stored: arm a new well, as before.
const workingOnly = emptyCubes.map((c: any, i: number) => i === 3
  ? { ...c, owner: 'player', themeId: 'well' } : c);
const workingLine: any = waterLine(daily({ cubes: workingOnly }));
ok('water scarcity named', !!workingLine,
  JSON.stringify(daily({ cubes: workingOnly }).map((l: any) => l.textAr)));
ok('working only arms well',
  workingLine?.action?.type === 'arm_theme' &&
    workingLine.action.themeId === 'well',
  JSON.stringify(workingLine?.action));

// Stopped well (second half) beside the working one: named and
// opened, never replaced by a new well beside it.
const stoppedBeside = workingOnly.map((c: any, i: number) => i === 5
  ? { ...c, owner: 'player', secondThemeId: 'well', degraded: true } : c);
const stoppedLine: any = waterLine(daily({ cubes: stoppedBeside }));
ok('stopped well beside working named',
  !!stoppedLine?.textAr.includes('واقف صيانة'), stoppedLine?.textAr);
ok('stopped well beside working focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stoppedBeside[5].id,
  JSON.stringify(stoppedLine?.action));

// Stopped well in the first half beside the working one: same.
const stoppedFirst = workingOnly.map((c: any, i: number) => i === 6
  ? { ...c, owner: 'player', themeId: 'well', degraded: true } : c);
const stoppedFirstLine: any = waterLine(daily({ cubes: stoppedFirst }));
ok('stopped first half named',
  !!stoppedFirstLine?.textAr.includes('واقف صيانة'),
  stoppedFirstLine?.textAr);
ok('stopped first half focused',
  stoppedFirstLine?.action?.type === 'focus_cube' &&
    stoppedFirstLine.action.cubeId === stoppedFirst[6].id,
  JSON.stringify(stoppedFirstLine?.action));

// Plenty of water stored: silent as before, stopped well or not.
ok('plenty of water silent',
  !waterLine(daily({
    cubes: stoppedBeside,
    warehouse: { ...dryWarehouse, water: 100000 },
  })));

for (const line of [workingLine, stoppedLine, stoppedFirstLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('water line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31391 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
