// V3.1370 — the advisor summaries learned locked water in
// V3.1352, but when the only well stood maintenance-stopped they
// still said «مفيش بئر» with plenty stored and «ابنِ بئرًا» when
// dry, arming a new build instead of opening the stopped well
// (advisor law V3.1298/V3.1304: a stopped well is reopened, not
// replaced). Both summaries now name it and focus it; no well and
// working-well cases keep their old lines.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1370, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31370-advisor-summaries-stopped-well-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const wellCube = s.cubes.find((c: any) =>
  c.themeId === 'well' || c.secondThemeId === 'well');
const cubesFor = (well: 'none' | 'degraded' | 'working' | 'degraded-slot1') =>
  s.cubes.map((c: any) => {
    if (well === 'degraded-slot1') {
      if (c.id === wellCube.id) {
        return { ...c, themeId: c.themeId === 'well' ? null : c.themeId,
          secondThemeId: 'well', degraded: true };
      }
      return c.themeId === 'well' || c.secondThemeId === 'well'
        ? { ...c, themeId: c.themeId === 'well' ? null : c.themeId,
            secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId }
        : c;
    }
    return c.themeId === 'well' || c.secondThemeId === 'well'
      ? well === 'none'
        ? { ...c, themeId: c.themeId === 'well' ? null : c.themeId,
            secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId }
        : { ...c, degraded: well === 'degraded' }
      : c;
  });

const monthly = (well: 'none' | 'degraded' | 'working' | 'degraded-slot1', water = 5000) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens: s.citizens, totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: cubesFor(well), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: { ...s.warehouse, water },
  } as never).lines;
const daily = (well: 'none' | 'degraded' | 'working' | 'degraded-slot1', water = 5000) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: cubesFor(well), citizens: s.citizens,
    warehouse: { ...s.warehouse, water }, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
  } as never).missing;

const stopped = 'البئر واقف صيانة';
const waterLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes(stopped) ||
    l.textAr.includes('الماء المخزن') || l.textAr.includes('الماء أقل من يوم') ||
    l.textAr.includes('الماء يكفي'));

for (const [name, lines] of [
  ['monthly plenty', monthly('degraded')],
  ['daily plenty', daily('degraded')],
  ['monthly dry', monthly('degraded', 0)],
  ['daily dry', daily('degraded', 0)],
  ['monthly slot1 plenty', monthly('degraded-slot1')],
  ['daily slot1 plenty', daily('degraded-slot1')],
] as const) {
  const line: any = waterLine(lines as any[]);
  ok(`${name} names stopped well`, !!line?.textAr.includes(stopped),
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`${name} not build advice`,
    !!line && !line.textAr.includes('ابنِ بئر') && !line.textAr.includes('مفيش بئر'),
    line?.textAr);
  ok(`${name} focuses stopped well`,
    line?.action?.type === 'focus_cube' && line.action.cubeId === wellCube.id,
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

// No well at all keeps the locked/build advice and build action.
for (const [name, lines] of [
  ['monthly no well plenty', monthly('none')],
  ['daily no well plenty', daily('none')],
  ['monthly no well dry', monthly('none', 0)],
  ['daily no well dry', daily('none', 0)],
] as const) {
  const line: any = waterLine(lines as any[]);
  ok(`${name} keeps build advice`, !!line?.textAr.includes('ابنِ بئر'),
    line?.textAr);
  ok(`${name} arms well build`,
    line?.action?.type === 'arm_theme' && line.action.themeId === 'well',
    JSON.stringify(line?.action));
}

// Working well with plenty stored: no stopped/locked line.
for (const [name, lines] of [
  ['monthly working plenty', monthly('working')],
  ['daily working plenty', daily('working')],
] as const) {
  ok(`${name} quiet`,
    !(lines as any[]).some((l: any) =>
      l.textAr.includes(stopped) || l.textAr.includes('الماء المخزن')));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31370 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
