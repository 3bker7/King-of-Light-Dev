// V3.1361 — the population dashboard's sick advice read a
// standing clinic as a treating clinic: a doctorless clinic
// (clinic needs a doctor, V3.1251 staff-truth) still said
// «افتح العيادة الموجودة وتابع العلاج». The advice
// now names the real clinic state: staffed, doctorless,
// maintenance-stopped, or absent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1361, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31361-sick-advice-clinic-staffed-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const plot = base.cubes[0];
// Only a clinic may stand; cvFiled decides whether a real doctor
// can sit in it. The first citizen is sick.
const view = (opts: {
  clinic: boolean; cvFiled: boolean; degraded?: boolean; second?: boolean;
}) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded: !!opts.degraded,
        themeId: opts.clinic && !opts.second ? 'clinic' : null,
        secondThemeId: opts.clinic && opts.second ? 'clinic' : null,
      }
    : i === 1
      ? { ...c, owner: 'player', themeId: 'house', secondThemeId: 'house' }
      : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.slice(0, 2).map((c: any, i: number) => ({
    ...c,
    birthMonth: base.totalMonths - 30,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: i === 0 ? { kind: 'cold', stage: 1 } : null,
    cvFiled: opts.cvFiled,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  const sick = dash.stats.find((s: any) => s.id === 'sick');
  return { advice: sick?.adviceAr ?? '', fix: sick?.fix, dash: dash.adviceAr };
};

const crewless = view({ clinic: true, cvFiled: false });
ok('doctorless clinic named doctorless',
  crewless.advice.includes('بلا طبيب'), crewless.advice);
ok('doctorless clinic not presented as treating',
  !crewless.advice.includes('تابع العلاج'), crewless.advice);
ok('doctorless fix routes to the clinic',
  crewless.fix?.kind === 'cube' && crewless.fix?.cubeId === plot.id,
  JSON.stringify(crewless.fix));

const crewlessSecond = view({ clinic: true, cvFiled: false, second: true });
ok('doctorless second-slot clinic named doctorless',
  crewlessSecond.advice.includes('بلا طبيب'), crewlessSecond.advice);

const staffed = view({ clinic: true, cvFiled: true });
ok('staffed clinic keeps treatment advice',
  staffed.advice.includes('تابع العلاج'), staffed.advice);

const degraded = view({ clinic: true, cvFiled: true, degraded: true });
ok('degraded clinic named maintenance-stopped',
  degraded.advice.includes('صيانة'), degraded.advice);

const absent = view({ clinic: false, cvFiled: true });
// V3.1458: fresh kingdom is level 1 and the clinic unlocks
// at level 2, so absent-clinic advice names the lock.
ok('no clinic at level 1 names locked clinic',
  absent.advice.includes('العيادة تفتح في المستوى 2'), absent.advice);
ok('no clinic fix builds clinic',
  absent.fix?.kind === 'build' && absent.fix?.themeId === 'clinic',
  JSON.stringify(absent.fix));

for (const v of [crewless, staffed, degraded, absent]) {
  for (const line of [v.advice]) {
    ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31361 ok ${pass}/${pass}`);
if (fail) process.exit(1);
