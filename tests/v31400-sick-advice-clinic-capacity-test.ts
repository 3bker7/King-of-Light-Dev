// V3.1400 — the population dashboard's sick advice said
// «افتح العيادة الموجودة وتابع العلاج» whenever one clinic
// was treating, even with more sick than its monthly capacity
// (12 per staffed clinic, health.ts) and a maintenance-stopped
// or doctorless clinic beside it waiting untreated — the
// advisor reopens the stopped clinic first in exactly that
// case (V3.1307). The advice and summary now name the real
// overflow cure: pay the stopped clinic, staff the doctorless
// one, or build another. Within capacity the treating advice
// is unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1400, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31400-sick-advice-clinic-capacity-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Sick housed children: nobody homeless or unemployed, so the
// summary reaches the sick branch. Only the first citizen can
// sit as a doctor, so exactly one clinic is treating.
const view = (opts: {
  sick: number;
  extra?: 'degraded' | 'degraded-second' | 'doctorless' | null;
}) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', degraded: false, themeId: 'clinic', secondThemeId: null }
    : i === 1
      ? { ...c, owner: 'player', themeId: 'house', secondThemeId: 'house' }
      : i === 2 && opts.extra
        ? {
            ...c, owner: 'player',
            degraded: opts.extra !== 'doctorless',
            themeId: opts.extra === 'degraded-second' ? null : 'clinic',
            secondThemeId: opts.extra === 'degraded-second' ? 'clinic' : null,
          }
        : { ...c, themeId: null, secondThemeId: null });
  const citizens = Array.from({ length: opts.sick }, (_, i) => ({
    ...base.citizens[i % base.citizens.length],
    id: 1000 + i,
    birthMonth: base.totalMonths - 10,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: { kind: 'cold', stage: 1 },
    cvFiled: i === 0,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  const sick = dash.stats.find((s: any) => s.id === 'sick');
  return { advice: sick?.adviceAr ?? '', fix: sick?.fix, dash: dash.adviceAr };
};
const extraId = base.cubes[2].id;

// 13 sick, one treating clinic (capacity 12), stopped beside it.
const stopped = view({ sick: 13, extra: 'degraded' });
ok('overflow names stopped clinic', stopped.advice.includes('صيانة'), stopped.advice);
ok('overflow not presented as follow treatment',
  !stopped.advice.includes('تابع العلاج'), stopped.advice);
ok('overflow fix opens stopped clinic',
  stopped.fix?.kind === 'cube' && stopped.fix?.cubeId === extraId,
  JSON.stringify(stopped.fix));
ok('overflow summary names stopped clinic',
  stopped.dash.includes('صيانة') && !stopped.dash.includes('تابع العيادة'),
  stopped.dash);

const stoppedSecond = view({ sick: 13, extra: 'degraded-second' });
ok('overflow second-half stopped clinic named',
  stoppedSecond.advice.includes('صيانة'), stoppedSecond.advice);
ok('overflow second-half fix opens it',
  stoppedSecond.fix?.kind === 'cube' && stoppedSecond.fix?.cubeId === extraId,
  JSON.stringify(stoppedSecond.fix));

// 13 sick, treating + doctorless clinic: staff it, do not build.
const doctorless = view({ sick: 13, extra: 'doctorless' });
ok('overflow names doctorless clinic',
  doctorless.advice.includes('بلا طبيب'), doctorless.advice);
ok('overflow doctorless fix opens it',
  doctorless.fix?.kind === 'cube' && doctorless.fix?.cubeId === extraId,
  JSON.stringify(doctorless.fix));
ok('overflow doctorless summary named',
  doctorless.dash.includes('بلا طبيب'), doctorless.dash);

// 13 sick, treating clinic alone: another clinic is the cure.
const alone = view({ sick: 13, extra: null });
ok('overflow alone advises another clinic',
  alone.advice.includes('عيادة تانية'), alone.advice);
ok('overflow alone fix builds clinic',
  alone.fix?.kind === 'build' && alone.fix?.themeId === 'clinic',
  JSON.stringify(alone.fix));
ok('overflow alone summary advises another',
  alone.dash.includes('عيادة تانية'), alone.dash);

// Exactly at capacity the stopped twin is not the cure.
const within = view({ sick: 12, extra: 'degraded' });
ok('within capacity keeps treatment advice',
  within.advice.includes('تابع العلاج'), within.advice);
ok('within capacity summary keeps follow-the-clinic',
  within.dash.includes('تابع العيادة'), within.dash);

for (const v of [stopped, stoppedSecond, doctorless, alone, within]) {
  for (const line of [v.advice, v.dash]) {
    ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31400 ok ${pass}/${pass}`);
if (fail) process.exit(1);
