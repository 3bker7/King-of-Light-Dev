// V3.1373 — the advisor first step opens a maintenance-stopped
// cemetery first (V3.1300), but both summaries' unburied lines
// still said «ابنِ مقبرة» and armed a new cemetery beside one.
// They now name the stopped cemetery and focus it; no cemetery
// keeps the build line, a standing one with space stays quiet.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1373, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31373-advisor-summaries-stopped-cemetery-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cemCube = base.cubes[0];
type Cem = 'none' | 'degraded' | 'degraded-second' | 'working';
const cubesFor = (cem: Cem) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: cem === 'degraded' || cem === 'degraded-second',
        themeId: cem === 'degraded-second' || cem === 'none' ? null : 'cemetery',
        secondThemeId: cem === 'degraded-second' ? 'cemetery' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
const citizens = base.citizens.slice(0, 6);
const graves = Array.from({ length: 15 }, () => ({ cubeId: null }));

const monthly = (cem: Cem) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(cem), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0, graves,
  } as never).lines;

const daily = (cem: Cem) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: cubesFor(cem), citizens,
    warehouse: base.warehouse, prices: base.prices, gold: base.gold,
    population: citizens.length, satisfaction: base.satisfaction,
    hungerFlag: false, taxPolicy: base.taxPolicy,
    citizenWealth: base.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: base.totalMonths, chains: base.chains,
    peoplesBank: base.peoplesBank, palaceGold: base.palaceOfPeople.gold,
    lastMonthStats: base.lastMonthStats, graves,
  } as never).missing;

const stopped = 'المقبرة واقفة صيانة';
const graveLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes(stopped) ||
    l.textAr.includes('بلا دفن'));

for (const [label, fn] of [['monthly', monthly], ['daily', daily]] as const) {
  for (const name of ['degraded', 'degraded-second'] as const) {
    const lines = fn(name);
    const line: any = graveLine(lines);
    ok(`${label} ${name} names stopped cemetery`,
      !!line?.textAr.includes(stopped),
      JSON.stringify(lines.map((l: any) => l.textAr)));
    ok(`${label} ${name} not build advice`,
      !!line && !line.textAr.includes('ابنِ مقبرة'), line?.textAr);
    ok(`${label} ${name} focuses stopped cemetery`,
      line?.action?.type === 'focus_cube' && line.action.cubeId === cemCube.id,
      JSON.stringify(line?.action));
    if (line) {
      for (const part of line.textAr.split('\n')) {
        ok(`${label} ${name} line under 12 words`,
          part.split(/\s+/).filter(Boolean).length < 12, part);
      }
    }
  }
  const noneLine: any = graveLine(fn('none'));
  ok(`${label} no cemetery keeps build advice`,
    !!noneLine?.textAr.includes('ابنِ مقبرة') &&
    noneLine?.action?.type === 'arm_theme', noneLine?.textAr);
  ok(`${label} working quiet`,
    !fn('working').some((l: any) => l.textAr.includes(stopped)));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31373 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
