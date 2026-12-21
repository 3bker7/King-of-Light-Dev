// V3.1377 — monthly health lines named the remedy but carried
// no action: disease deaths hid the clinic step behind a
// buttonless line, and an empty medicine shelf named treasury
// gold without opening the bank. Advice must take the player
// to the place, same law as the advisor first step.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1377, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31377-advisor-monthly-health-action-test.ts'"));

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

// Three sick citizens plus one healthy adult who staffs the
// clinic in the working case (cvFiled, assigned to its slot).
const citizensFor = (clinic: Clinic) =>
  base.citizens.slice(0, 4).map((c: any, i: number) => ({
    ...c,
    birthMonth: base.totalMonths - 30 * 12,
    illness: i < 3 ? { kind: 'flu', stage: 1 } : null,
    cvFiled: clinic === 'working' && i === 3,
    jobCubeId: clinic === 'working' && i === 3 ? clinicCube.id : null,
    jobThemeId: clinic === 'working' && i === 3 ? 'clinic' : null,
    jobSlot: clinic === 'working' && i === 3 ? 0 : null,
    employerId: null,
  }));

const monthly = (clinic: Clinic, stats: any, clinicStock: any = {}) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0, ...stats } as never,
    citizens: citizensFor(clinic), totalMonths: base.totalMonths,
    peoplesBank: base.peoplesBank,
    cubes: cubesFor(clinic), prices: createInitialPrices(), gold: 1,
    citizenWealth: 0, population: 4, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
    clinicStock, playerLevel: 2,
  } as never).lines;

const healthLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('مات بالمرض') ||
    l.textAr.includes('دواء العيادات نفد'));

const workingState: any = advisorClinicState(
  cubesFor('working'), citizensFor('working'), 4);
ok('working fixture clinic staffed', workingState.working === true,
  JSON.stringify(workingState));

// Disease deaths with no clinic: arm the clinic build instead
// of a buttonless warning that hides the sick line.
const noneLine: any = healthLine(monthly('none', { diseaseDeaths: 2 }));
ok('deaths no clinic names deaths', !!noneLine?.textAr.includes('مات بالمرض'),
  JSON.stringify(monthly('none', { diseaseDeaths: 2 }).map((l: any) => l.textAr)));
ok('deaths no clinic arms clinic build',
  noneLine?.action?.type === 'arm_theme' && noneLine.action.themeId === 'clinic',
  JSON.stringify(noneLine?.action));

// Disease deaths beside a doctorless clinic (either half):
// focus that clinic.
const doctorlessLine: any = healthLine(
  monthly('doctorless-second', { diseaseDeaths: 2 }));
ok('deaths doctorless focuses clinic',
  doctorlessLine?.action?.type === 'focus_cube' &&
    doctorlessLine.action.cubeId === clinicCube.id,
  JSON.stringify(doctorlessLine?.action));

// Disease deaths beside a maintenance-stopped clinic: focus it.
const degradedLine: any = healthLine(monthly('degraded', { diseaseDeaths: 2 }));
ok('deaths degraded focuses clinic',
  degradedLine?.action?.type === 'focus_cube' &&
    degradedLine.action.cubeId === clinicCube.id,
  JSON.stringify(degradedLine?.action));

// Staffed clinic, empty medicine shelf: the line names
// treasury gold, so it opens the bank (first-step law).
const medicineLine: any = healthLine(monthly('working', {}));
ok('empty medicine names treasury', !!medicineLine?.textAr.includes('دواء العيادات نفد'),
  JSON.stringify(monthly('working', {}).map((l: any) => l.textAr)));
ok('empty medicine opens bank',
  medicineLine?.action?.type === 'open_bank',
  JSON.stringify(medicineLine?.action));

// Disease deaths at a staffed clinic with an empty shelf:
// same bank remedy, not a buttonless line.
const deathsMedicineLine: any = healthLine(
  monthly('working', { diseaseDeaths: 2 }));
ok('deaths empty medicine opens bank',
  deathsMedicineLine?.action?.type === 'open_bank',
  JSON.stringify(deathsMedicineLine?.action));

// Staffed and stocked: no medicine nag.
const stockedLines = monthly('working', {}, { [`${clinicCube.id}:0`]: 5 });
ok('stocked medicine stays quiet',
  !stockedLines.some((l: any) => l.textAr.includes('دواء العيادات نفد')),
  JSON.stringify(stockedLines.map((l: any) => l.textAr)));

for (const line of [noneLine, doctorlessLine, degradedLine, medicineLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('health line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31377 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
