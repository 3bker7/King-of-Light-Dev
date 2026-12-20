// V3.1362 — the population dashboard's summary line said
// «فيه N مريض — تابع العيادة» whenever anyone was sick,
// even with no clinic at all, a doctorless clinic, or a
// maintenance-stopped one (V3.1361 fixed the sick stat's own
// advice but not this summary). The summary now names the
// real clinic state, same law as the stat advice.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1362, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31362-sick-summary-clinic-truth-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Sick child + pensioner: nobody homeless or unemployed, so the
// summary line reaches the sick branch. cvFiled decides whether
// a real doctor can sit in the clinic.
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
    birthMonth: base.totalMonths - (i === 0 ? 10 : 70),
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: i === 0 ? { kind: 'cold', stage: 1 } : null,
    cvFiled: opts.cvFiled,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  return dash.adviceAr;
};

const absent = view({ clinic: false, cvFiled: true });
// V3.1458: level-1 summary names the locked clinic.
ok('no clinic summary names locked clinic',
  absent.includes('العيادة تفتح في المستوى 2'), absent);
ok('no clinic summary does not say follow the clinic',
  !absent.includes('تابع العيادة'), absent);

const crewless = view({ clinic: true, cvFiled: false });
ok('doctorless clinic summary named doctorless',
  crewless.includes('بلا طبيب'), crewless);
ok('doctorless summary does not say follow the clinic',
  !crewless.includes('تابع العيادة'), crewless);

const crewlessSecond = view({ clinic: true, cvFiled: false, second: true });
ok('doctorless second-slot summary named doctorless',
  crewlessSecond.includes('بلا طبيب'), crewlessSecond);

const degraded = view({ clinic: true, cvFiled: true, degraded: true });
ok('degraded clinic summary named maintenance-stopped',
  degraded.includes('صيانة'), degraded);
ok('degraded summary does not say follow the clinic',
  !degraded.includes('تابع العيادة'), degraded);

const staffed = view({ clinic: true, cvFiled: true });
ok('staffed clinic summary keeps follow-the-clinic',
  staffed.includes('تابع العيادة'), staffed);

for (const line of [absent, crewless, crewlessSecond, degraded, staffed]) {
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31362 ok ${pass}/${pass}`);
if (fail) process.exit(1);
