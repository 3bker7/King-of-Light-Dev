// V3.1378 — the monthly outbreak line said «راقب العيادات»
// but carried no action: with no clinic at all it told the
// player to watch clinics that do not exist, and beside an
// idle or working clinic it never took him there. Advice
// must take the player to the place, same law as the advisor
// first step and the other monthly health lines.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { advisorClinicState, computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1378, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31378-advisor-outbreak-action-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const clinicCube = base.cubes[0];
type Clinic = 'none' | 'doctorless-second' | 'degraded' | 'working';
const cubesFor = (clinic: Clinic) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: clinic === 'degraded',
        themeId: clinic === 'doctorless-second' || clinic === 'none' ? null : 'clinic',
        secondThemeId: clinic === 'doctorless-second' ? 'clinic' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });

// Nobody sick today (the outbreak is last month's record);
// one healthy adult staffs the clinic in the working case.
const citizensFor = (clinic: Clinic) =>
  base.citizens.slice(0, 4).map((c: any, i: number) => ({
    ...c,
    birthMonth: base.totalMonths - 30 * 12,
    illness: null,
    cvFiled: clinic === 'working' && i === 3,
    jobCubeId: clinic === 'working' && i === 3 ? clinicCube.id : null,
    jobThemeId: clinic === 'working' && i === 3 ? 'clinic' : null,
    jobSlot: clinic === 'working' && i === 3 ? 0 : null,
    employerId: null,
  }));

const monthly = (clinic: Clinic) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0, newIllnessCases: 6 } as never,
    citizens: citizensFor(clinic), totalMonths: base.totalMonths,
    peoplesBank: base.peoplesBank,
    cubes: cubesFor(clinic), prices: createInitialPrices(), gold: 1,
    citizenWealth: 0, population: 4, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
    clinicStock: {}, playerLevel: 2,
  } as never).lines;

const outbreakLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('انتشار مرضي'));

const workingState: any = advisorClinicState(
  cubesFor('working'), citizensFor('working'), 4);
ok('working fixture clinic staffed', workingState.working === true,
  JSON.stringify(workingState));

// Outbreak with no clinic: arm the clinic build instead of
// telling the player to watch clinics that do not exist.
const noneLine: any = outbreakLine(monthly('none'));
ok('outbreak no clinic names outbreak', !!noneLine,
  JSON.stringify(monthly('none').map((l: any) => l.textAr)));
ok('outbreak no clinic arms clinic build',
  noneLine?.action?.type === 'arm_theme' && noneLine.action.themeId === 'clinic',
  JSON.stringify(noneLine?.action));

// Outbreak beside a doctorless clinic (either half): focus it.
const doctorlessLine: any = outbreakLine(monthly('doctorless-second'));
ok('outbreak doctorless focuses clinic',
  doctorlessLine?.action?.type === 'focus_cube' &&
    doctorlessLine.action.cubeId === clinicCube.id,
  JSON.stringify(doctorlessLine?.action));

// Outbreak beside a maintenance-stopped clinic: focus it.
const degradedLine: any = outbreakLine(monthly('degraded'));
ok('outbreak degraded focuses clinic',
  degradedLine?.action?.type === 'focus_cube' &&
    degradedLine.action.cubeId === clinicCube.id,
  JSON.stringify(degradedLine?.action));

// Outbreak beside a working clinic: «راقب العيادات» takes
// the player to that clinic.
const workingLine: any = outbreakLine(monthly('working'));
ok('outbreak working focuses clinic',
  workingLine?.action?.type === 'focus_cube' &&
    workingLine.action.cubeId === clinicCube.id,
  JSON.stringify(workingLine?.action));

// Below the outbreak threshold the line stays quiet.
const quiet = computeAdvisorBriefing({
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0, newIllnessCases: 4 } as never,
  citizens: citizensFor('none'), totalMonths: base.totalMonths,
  peoplesBank: base.peoplesBank,
  cubes: cubesFor('none'), prices: createInitialPrices(), gold: 1,
  citizenWealth: 0, population: 4, satisfaction: 85,
  warehouse: base.warehouse, pendingArrivals: 0,
  clinicStock: {}, playerLevel: 2,
} as never).lines;
ok('small cases stay quiet', !outbreakLine(quiet),
  JSON.stringify(quiet.map((l: any) => l.textAr)));

for (const line of [noneLine, doctorlessLine, degradedLine, workingLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('outbreak line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31378 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
