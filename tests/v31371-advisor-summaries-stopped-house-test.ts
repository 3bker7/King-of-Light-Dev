// V3.1371 — the advisor first step (V3.1301), population panel
// (V3.1363) and satisfaction reason (V3.1365) open a
// maintenance-stopped house first, but the daily housing-queue
// line and both summaries' waiting-arrivals lines still said
// «ابنِ بيوتًا» / armed a new house beside one. They now name
// the stopped house and focus it; no house keeps build advice.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing, computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1371, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31371-advisor-summaries-stopped-house-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const houseCube = base.cubes[0];
const cubesFor = (house: 'none' | 'degraded' | 'degraded-second' | 'working') =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: house === 'degraded' || house === 'degraded-second',
        themeId: house === 'degraded-second' || house === 'none' ? null : 'house',
        secondThemeId: house === 'degraded-second' ? 'house' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
// One homeless pensioner: the housing queue holds one family.
const citizens = base.citizens.slice(0, 1).map((c: any) => ({
  ...c,
  birthMonth: base.totalMonths - 70 * 12,
  homeCubeId: null, hotelCubeId: null, spouseId: null,
  illness: null, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null,
  housingRequestMonth: base.totalMonths,
}));

const daily = (house: 'none' | 'degraded' | 'degraded-second' | 'working',
  pendingArrivals = 0) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: cubesFor(house), citizens,
    warehouse: base.warehouse, prices: base.prices, gold: base.gold,
    population: citizens.length, satisfaction: base.satisfaction,
    hungerFlag: false, taxPolicy: base.taxPolicy,
    citizenWealth: base.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals,
    totalMonths: base.totalMonths, chains: base.chains,
    peoplesBank: base.peoplesBank, palaceGold: base.palaceOfPeople.gold,
    lastMonthStats: base.lastMonthStats,
  } as never).missing;
const monthly = (house: 'none' | 'degraded' | 'degraded-second' | 'working') =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(house), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 3,
  } as never).lines;

const stopped = 'بيت واقف صيانة';
const housingLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes(stopped) ||
    l.textAr.includes('طابور إسكان') || l.textAr.includes('إسكان:') ||
    l.textAr.includes('ينتظرون بيوتًا') || l.textAr.includes('مخيم الوصول'));

for (const [name, lines] of [
  ['daily queue degraded', daily('degraded')],
  ['daily queue degraded-second', daily('degraded-second')],
  ['daily arrivals degraded', daily('working', 0).length >= 0
    ? daily('degraded', 3).filter((l: any) =>
        l.textAr.includes('ينتظرون') || l.textAr.includes(stopped))
    : []],
  ['monthly arrivals degraded', monthly('degraded')],
  ['monthly arrivals degraded-second', monthly('degraded-second')],
] as const) {
  const line: any = housingLine(lines as any[]);
  ok(`${name} names stopped house`, !!line?.textAr.includes(stopped),
    JSON.stringify((lines as any[]).map((l: any) => l.textAr)));
  ok(`${name} not build advice`,
    !!line && !line.textAr.includes('ابنِ بيوت'), line?.textAr);
  ok(`${name} focuses stopped house`,
    line?.action?.type === 'focus_cube' && line.action.cubeId === houseCube.id,
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

// No house at all keeps the build advice and build action.
for (const [name, lines] of [
  ['daily queue no house', daily('none')],
  ['monthly arrivals no house', monthly('none')],
] as const) {
  const line: any = housingLine(lines as any[]);
  ok(`${name} keeps housing line`, !!line,
    JSON.stringify((lines as any[]).map((l: any) => l.textAr)));
  ok(`${name} arms house build`,
    line?.action?.type === 'arm_theme' && line.action.themeId === 'house',
    JSON.stringify(line?.action));
}

// Standing house: no stopped-house line.
ok('daily working quiet',
  !daily('working').some((l: any) => l.textAr.includes(stopped)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31371 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
