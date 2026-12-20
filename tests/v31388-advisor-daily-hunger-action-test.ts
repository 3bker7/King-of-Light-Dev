// V3.1388 — the daily advisor summary's hunger line is critical
// («الشعب جائع اليوم») but always armed a NEW farm, even beside a
// maintenance-stopped or workerless food source ready to feed
// people again — against the stopped-source law the founding
// line above it already follows. The hunger line now names and
// opens the stopped source, sends workerless source to labor,
// and only arms a farm when no food source stands.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1388, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31388-advisor-daily-hunger-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

const daily = (over: any = {}) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: emptyCubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: 1000,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: true, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 24, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0,
    lastMonthStats: s.lastMonthStats, playerLevel: 2,
    ...over,
  } as never).missing;

const hungerLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('الشعب جائع اليوم'));

// No food source at all: arm the farm, as before.
const none: any = hungerLine(daily());
ok('hunger named', !!none, JSON.stringify(daily().map((l: any) => l.textAr)));
ok('hunger critical', none?.severity === 'critical', none?.severity);
ok('no source arms farm',
  none?.action?.type === 'arm_theme' && none.action.themeId === 'farm',
  JSON.stringify(none?.action));

// Maintenance-stopped farm (second half): named and opened,
// never replaced by a new farm beside it.
const stopped = emptyCubes.map((c: any, i: number) => i === 5
  ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true } : c);
const stoppedLine: any = hungerLine(daily({ cubes: stopped }));
ok('stopped source named', !!stoppedLine?.textAr.includes('واقف صيانة'),
  stoppedLine?.textAr);
ok('stopped source focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stopped[5].id,
  JSON.stringify(stoppedLine?.action));

// Workerless farm (no citizens to staff it): labor office,
// never a second farm beside an unstaffed one.
const workerless = emptyCubes.map((c: any, i: number) => i === 7
  ? { ...c, owner: 'player', themeId: 'farm' } : c);
const workerlessLine: any = hungerLine(daily({
  cubes: workerless, citizens: [], population: 0,
}));
ok('workerless source named', !!workerlessLine?.textAr.includes('بلا عمال'),
  workerlessLine?.textAr);
ok('workerless source opens labor',
  workerlessLine?.action?.type === 'open_office' &&
    workerlessLine.action.tab === 'labor',
  JSON.stringify(workerlessLine?.action));

// No hunger: silent as before.
ok('no hunger silent', !hungerLine(daily({ hungerFlag: false })));

for (const line of [none, stoppedLine, workerlessLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('hunger line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31388 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
