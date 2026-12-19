// V3.1357 — the personal welfare goal («ابنِ N مبنى خدمة»,
// «الخدمات ترفع الصحة والرضا») counted every standing clinic,
// school and theater, crew or no crew: a doctorless clinic, a
// teacherless school and an empty theater advanced the goal while
// serving nobody — the same serves-nobody law that already
// excluded degraded buildings (V3.570) and that staff-truth slices
// proved for treatment, education and entertainment
// (V3.1310–V3.1316). The metric now counts a welfare building only
// when it actually works: crewless-by-design themes (mosque,
// garden, cemetery) as before, staffed themes only with their
// crew seated.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { personalGoalMetric } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1357, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31357-personal-welfare-goal-staffed-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const metric = (s: GameState) => personalGoalMetric(s, 'welfare');
const ownedIds = fresh.cubes.filter((c) => c.owner === 'player')
  .map((c) => c.id);

// Four welfare buildings on owned land, nobody in the kingdom to
// crew them: clinic + school + theater serve nobody, the mosque
// needs no crew by design.
const themes = ['clinic', 'school', 'theater', 'mosque'];
const crewless: GameState = {
  ...fresh,
  population: 0,
  citizens: [],
  cubes: fresh.cubes.map((c) => {
    const i = ownedIds.indexOf(c.id);
    return i >= 0 && i < themes.length
      ? { ...c, themeId: themes[i] as never, secondThemeId: null, degraded: false }
      : { ...c, themeId: null, secondThemeId: null };
  }),
};
ok('crewless clinic/school/theater count nothing, mosque counts',
  metric(crewless) === 1, String(metric(crewless)));

// Same buildings, real crew seated: doctor, teacher, two theater
// hands — every service actually works.
const crew = fresh.citizens.slice(0, 4).map((c, i) => ({
  ...c,
  jobCubeId: ownedIds[i < 2 ? i : 2],
  jobSlot: 0 as const,
  jobThemeId: themes[i < 2 ? i : 2] as never,
  cvFiled: false,
}));
const staffed: GameState = {
  ...crewless,
  population: crew.length,
  citizens: crew,
};
ok('staffed services count', metric(staffed) === 4,
  String(metric(staffed)));

// A degraded (maintenance-stopped) mosque still counts nothing.
const degraded: GameState = {
  ...staffed,
  cubes: staffed.cubes.map((c) =>
    c.id === ownedIds[3] ? { ...c, degraded: true } : c),
};
ok('degraded service counts nothing', metric(degraded) === 3,
  String(metric(degraded)));

// One-minute simulation: 60 ticks stay sound.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim.population >= 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
