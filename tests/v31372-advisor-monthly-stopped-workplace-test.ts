// V3.1372 — the advisor first step (V3.1303), population panel
// (V3.1364) and satisfaction reason (V3.1366) open a
// maintenance-stopped workplace first, but the monthly summary's
// unemployment line still said «ابنِ مشاريع» / «ولا مشروع» with
// no action beside one. It now names the stopped workplace and
// focuses it; no workplace keeps the build-projects line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1372, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31372-advisor-monthly-stopped-workplace-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const workCube = base.cubes[0];
const cubesFor = (work: 'none' | 'degraded' | 'degraded-second' | 'working') =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: work === 'degraded' || work === 'degraded-second',
        themeId: work === 'degraded-second' || work === 'none' ? null : 'shop',
        secondThemeId: work === 'degraded-second' ? 'shop' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
// Six working-age citizens with no job and no wealth: all unemployed.
const citizens = base.citizens.slice(0, 6).map((c: any) => ({
  ...c,
  birthMonth: base.totalMonths - 30 * 12,
  illness: null, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null, wealth: 0, silver: 0,
}));

const monthly = (work: 'none' | 'degraded' | 'degraded-second' | 'working') =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(work), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;

const stopped = 'مكان عمل واقف صيانة';
const jobsLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes(stopped) ||
    l.textAr.includes('بلا عمل') || l.textAr.includes('البطالة'));

for (const name of ['degraded', 'degraded-second'] as const) {
  const lines = monthly(name);
  const line: any = jobsLine(lines);
  ok(`${name} names stopped workplace`, !!line?.textAr.includes(stopped),
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`${name} not build-projects advice`,
    !!line && !line.textAr.includes('ابنِ مشاريع') &&
    !line.textAr.includes('ولا مشروع'), line?.textAr);
  ok(`${name} focuses stopped workplace`,
    line?.action?.type === 'focus_cube' && line.action.cubeId === workCube.id,
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

// No workplace at all keeps the build-projects line.
{
  const lines = monthly('none');
  const line: any = jobsLine(lines);
  ok('no workplace keeps unemployment line', !!line,
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok('no workplace keeps build advice',
    !!line && (line.textAr.includes('ابنِ مشاريع') ||
      line.textAr.includes('ولا مشروع')), line?.textAr);
}

// Standing workplace: no stopped-workplace line.
ok('working quiet',
  !monthly('working').some((l: any) => l.textAr.includes(stopped)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31372 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
