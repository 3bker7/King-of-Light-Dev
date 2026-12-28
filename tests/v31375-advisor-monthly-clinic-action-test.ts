// V3.1375 — the monthly clinic lines named the cure but carried
// no action: «ابنِ عيادة» armed nothing and «العيادة بلا طبيب»
// focused nothing, while the degraded line already focused the
// clinic. Advice must take the player to the place (Ahmed's
// advisor order): no clinic arms its build, a doctorless clinic
// is focused, in either half.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1375, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31375-advisor-monthly-clinic-action-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const clinicCube = base.cubes[0];
type Clinic = 'none' | 'doctorless' | 'doctorless-second' | 'degraded';
const cubesFor = (clinic: Clinic) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: clinic === 'degraded',
        themeId: clinic === 'doctorless-second' || clinic === 'none' ? null : 'clinic',
        secondThemeId: clinic === 'doctorless-second' ? 'clinic' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
// Sick citizen, cvFiled false — a built clinic has no doctor
// (same fixture law as V3.1361).
const citizens = base.citizens.slice(0, 2).map((c: any, i: number) => ({
  ...c,
  birthMonth: base.totalMonths - 30,
  illness: i === 0 ? { kind: 'cold', stage: 1 } : null,
  cvFiled: false,
  jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
}));

const monthly = (clinic: Clinic) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(clinic), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
    // Clinic unlocks at level 2; below that the gate rightly
    // turns the build arm into the lock line.
    playerLevel: 2,
  } as never).lines;

const clinicLine = (lines: any[]) =>
  lines.find((l: any) => (l.textAr.includes('مريض') || l.textAr.includes('مرضى')) &&
    (l.textAr.includes('عيادة')));

const noneLine: any = clinicLine(monthly('none'));
ok('monthly no clinic names build', !!noneLine?.textAr.includes('ابنِ عيادة'),
  JSON.stringify(monthly('none').map((l: any) => l.textAr)));
ok('monthly no clinic arms clinic build',
  noneLine?.action?.type === 'arm_theme' && noneLine.action.themeId === 'clinic',
  JSON.stringify(noneLine?.action));

for (const name of ['doctorless', 'doctorless-second'] as const) {
  const lines = monthly(name);
  const line: any = clinicLine(lines);
  ok(`monthly ${name} names no doctor`,
    !!line?.textAr.includes('بلا طبيب'),
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`monthly ${name} focuses the clinic`,
    line?.action?.type === 'focus_cube' && line.action.cubeId === clinicCube.id,
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`monthly ${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

const degradedLine: any = clinicLine(monthly('degraded'));
ok('monthly degraded clinic still focuses',
  degradedLine?.action?.type === 'focus_cube' &&
    degradedLine.action.cubeId === clinicCube.id,
  JSON.stringify(degradedLine?.action));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31375 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
