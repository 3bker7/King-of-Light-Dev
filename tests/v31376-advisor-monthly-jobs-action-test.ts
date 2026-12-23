// V3.1376 — the monthly unemployment line said «ابنِ مشاريع»
// but carried no action, while the advisor first step arms a new
// shop for jobs (V3.1303). Advice must take the player to the
// place: with no maintenance-stopped workplace to reopen, the
// monthly line arms the shop build; a stopped workplace still
// focuses itself.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1376, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31376-advisor-monthly-jobs-action-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const workCube = base.cubes[0];
type Work = 'none' | 'standing' | 'standing-second' | 'degraded';
const cubesFor = (work: Work) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: work === 'degraded',
        themeId: work === 'standing-second' || work === 'none' ? null : 'shop',
        secondThemeId: work === 'standing-second' ? 'shop' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
// Six working-age citizens with no job and no wealth: all unemployed.
const citizens = base.citizens.slice(0, 6).map((c: any) => ({
  ...c,
  birthMonth: base.totalMonths - 30 * 12,
  illness: null, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null, wealth: 0, silver: 0,
}));

const monthly = (work: Work) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(work), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;

const jobsLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('بلا عمل') ||
    l.textAr.includes('البطالة'));

for (const name of ['none', 'standing', 'standing-second'] as const) {
  const lines = monthly(name);
  const line: any = jobsLine(lines);
  ok(`${name} names build projects`,
    !!line?.textAr.includes('محل جديد يفتح مكان عمل'),
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`${name} arms shop build`,
    line?.action?.type === 'arm_theme' && line.action.themeId === 'shop',
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

const degradedLine: any = jobsLine(monthly('degraded'));
ok('degraded still names stopped workplace',
  !!degradedLine?.textAr.includes('مكان عمل واقف صيانة'),
  degradedLine?.textAr);
ok('degraded still focuses workplace',
  degradedLine?.action?.type === 'focus_cube' &&
    degradedLine.action.cubeId === workCube.id,
  JSON.stringify(degradedLine?.action));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31376 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
