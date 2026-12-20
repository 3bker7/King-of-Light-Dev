// V3.1401 — the population dashboard's children stat carried
// no advice at all: a school-age child (6-13) with no staffed
// school learns nothing (institutions.ts) and the summary
// still said «الناس ساكنة وبتشتغل», though the advisor names
// the school step itself (V3.1319: stopped/teacherless opened,
// not replaced). The children stat and summary now name the
// real cure and route to it; a staffed school stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1401, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31401-children-school-advice-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One housed 7-year-old; cube 0 carries the school variant,
// cube 1 the house. The adult (working case only) files a CV
// so staffing seats him as the teacher.
const view = (opts: {
  school?: 'working' | 'teacherless' | 'stopped' | 'stopped-second' | null;
  childAge?: number;
}) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0 && opts.school
    ? {
        ...c, owner: 'player',
        degraded: opts.school === 'stopped' || opts.school === 'stopped-second',
        themeId: opts.school === 'stopped-second' ? null : 'school',
        secondThemeId: opts.school === 'stopped-second' ? 'school' : null,
      }
    : i === 1
      ? { ...c, owner: 'player', degraded: false, themeId: 'house', secondThemeId: 'house' }
      : { ...c, themeId: null, secondThemeId: null });
  const child = {
    ...base.citizens[0], id: 1000,
    birthMonth: base.totalMonths - (opts.childAge ?? 7),
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: null, inCamp: false, cvFiled: false,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  };
  const teacher = {
    ...base.citizens[1], id: 1001,
    birthMonth: base.totalMonths - 30,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: null, inCamp: false, cvFiled: true,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  };
  const citizens = opts.school === 'working' ? [child, teacher] : [child];
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  const kids = dash.stats.find((s: any) => s.id === 'children');
  return { advice: kids?.adviceAr ?? '', fix: kids?.fix, dash: dash.adviceAr };
};
const schoolId = base.cubes[0].id;

// No school at all: build advice, routed to building a school.
const absent = view({ school: null });
ok('absent school advice names building one',
  absent.advice.includes('مدرسة'), absent.advice);
ok('absent school fix builds school',
  absent.fix?.kind === 'build' && absent.fix?.themeId === 'school',
  JSON.stringify(absent.fix));
ok('absent school summary names it',
  absent.dash.includes('مدرسة'), absent.dash);

// Teacherless school: opened and named, not replaced.
const teacherless = view({ school: 'teacherless' });
ok('teacherless advice names no teacher',
  teacherless.advice.includes('بلا معلم'), teacherless.advice);
ok('teacherless fix opens the school',
  teacherless.fix?.kind === 'cube' && teacherless.fix?.cubeId === schoolId,
  JSON.stringify(teacherless.fix));
ok('teacherless summary names it',
  teacherless.dash.includes('بلا معلم'), teacherless.dash);

// Stopped school (either half): pay maintenance, opened itself.
for (const kind of ['stopped', 'stopped-second'] as const) {
  const stopped = view({ school: kind });
  ok(`${kind} advice names maintenance`,
    stopped.advice.includes('صيانة'), stopped.advice);
  ok(`${kind} fix opens the school`,
    stopped.fix?.kind === 'cube' && stopped.fix?.cubeId === schoolId,
    JSON.stringify(stopped.fix));
  ok(`${kind} summary names it`,
    stopped.dash.includes('صيانة'), stopped.dash);
}

// Staffed school: silent, summary keeps the calm line.
const working = view({ school: 'working' });
ok('working school advice silent', working.advice === '', working.advice);
ok('working school summary calm',
  !working.dash.includes('مدرسة'), working.dash);

// A 3-year-old is not school-age: no nag without a school.
const toddler = view({ school: null, childAge: 3 });
ok('toddler advice silent', toddler.advice === '', toddler.advice);
ok('toddler summary calm', !toddler.dash.includes('مدرسة'), toddler.dash);

for (const v of [absent, teacherless, working, toddler]) {
  for (const line of [v.advice, v.dash]) {
    if (!line) continue;
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31401 ok ${pass}/${pass}`);
if (fail) process.exit(1);
