// V3.1458 — population dashboard advice promised building a
// clinic/school at level 1, but both unlock at level 2
// (constants THEMES) and the advisor now names the locked
// clinic instead (V3.1457, AUD-11). The sick/children stats
// and the summary must name the opening level too; at level 2
// the build advice returns unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1458, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31458-population-locked-clinic-school-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One sick adult + one school-age child, housed, no clinic,
// no school standing.
const view = (level: number) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 1
    ? { ...c, owner: 'player', degraded: false, themeId: 'house', secondThemeId: 'house' }
    : i === 2
      ? { ...c, owner: 'player', degraded: false, themeId: 'shop', secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null });
  const sick = {
    ...base.citizens[0], id: 1000, birthMonth: base.totalMonths - 30,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: { diseaseId: 'common_cold', stage: 1, monthsSick: 0 },
    inCamp: false, cvFiled: true,
    jobCubeId: base.cubes[2].id, jobThemeId: 'shop', jobSlot: 0,
    employerId: null,
  };
  const child = {
    ...base.citizens[1], id: 1001, birthMonth: base.totalMonths - 7,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: null, inCamp: false, cvFiled: false,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  };
  const citizens = [sick, child];
  const dash = populationDashboard({
    ...base, cubes, citizens, population: citizens.length,
    level, personalGoal: { ...(base.personalGoal ?? {}), level: 1 },
  });
  return {
    sickAdvice: dash.stats.find((s: any) => s.id === 'sick')?.adviceAr ?? '',
    kidsAdvice: dash.stats.find((s: any) => s.id === 'children')?.adviceAr ?? '',
    summary: dash.adviceAr,
  };
};

const locked = view(1);
ok('level 1 sick advice names locked clinic level, not build now',
  locked.sickAdvice.includes('العيادة تفتح في المستوى 2') &&
  !locked.sickAdvice.includes('ابنِ عيادة'), locked.sickAdvice);
ok('level 1 children advice names locked school level, not build now',
  locked.kidsAdvice.includes('المدرسة تفتح في المستوى 2') &&
  !locked.kidsAdvice.includes('ابنِ مدرسة'), locked.kidsAdvice);
ok('level 1 summary names the locked clinic',
  locked.summary.includes('العيادة تفتح في المستوى 2'), locked.summary);
ok('locked lines under 12 words',
  [locked.sickAdvice, locked.kidsAdvice, locked.summary]
    .every((s) => s.split(/\s+/).length < 12),
  JSON.stringify(locked));

const unlocked = view(2);
ok('level 2 sick advice builds clinic again',
  unlocked.sickAdvice.includes('ابنِ عيادة'), unlocked.sickAdvice);
ok('level 2 children advice builds school again',
  unlocked.kidsAdvice.includes('ابنِ مدرسة'), unlocked.kidsAdvice);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31458 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
