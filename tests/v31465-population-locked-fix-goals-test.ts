// V3.1465 — population sick/children advice names the locked
// clinic/school and says «كمّل أهدافك» at level 1 (V3.1458),
// but the fix button still prepared building the locked
// clinic/school — message and destination disagreed. Locked
// advice must route to goals, the way up; level 2 build
// routing returns unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1465, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31465-population-locked-fix-goals-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App routes goals fix to objectives',
  /target\.kind === 'goals'[\s\S]{0,80}setObjectivesOpen\(true\)/.test(app));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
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
    sick: dash.stats.find((s: any) => s.id === 'sick'),
    kids: dash.stats.find((s: any) => s.id === 'children'),
  };
};

const locked = view(1);
ok('level 1 sick advice says complete goals',
  (locked.sick?.adviceAr ?? '').includes('كمّل أهدافك'), locked.sick?.adviceAr);
ok('level 1 sick fix routes to goals, not locked clinic build',
  locked.sick?.fix?.kind === 'goals', JSON.stringify(locked.sick?.fix));
ok('level 1 children advice says complete goals',
  (locked.kids?.adviceAr ?? '').includes('كمّل أهدافك'), locked.kids?.adviceAr);
ok('level 1 children fix routes to goals, not locked school build',
  locked.kids?.fix?.kind === 'goals', JSON.stringify(locked.kids?.fix));

const unlocked = view(2);
ok('level 2 sick fix builds clinic again',
  unlocked.sick?.fix?.kind === 'build' && unlocked.sick?.fix?.themeId === 'clinic',
  JSON.stringify(unlocked.sick?.fix));
ok('level 2 children fix builds school again',
  unlocked.kids?.fix?.kind === 'build' && unlocked.kids?.fix?.themeId === 'school',
  JSON.stringify(unlocked.kids?.fix));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31465 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
