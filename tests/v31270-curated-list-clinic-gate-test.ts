// V3.1270 — curated run-tests list on V3.1269 carried four phantom
// entries (v31251-night-gait-map-realism, v31255-return-pill-never-
// covers, v31248-action-animation, v31246-gait-turn-blend) that do
// not exist in the repo, so the curated suite crashed those slots
// with ERR_MODULE_NOT_FOUND while the real guards of those slices
// (v31247-no-status-jewels, v31251-no-clinic-no-healing,
// v31255-no-head-marks-human-body) were never listed. Pointing the
// list at the real v31251 guard exposed one true failure: the
// visual clinic gate from V3.1251 was lost — clinicSpots collected
// EVERY clinic, staffed or not, degraded or not, so a patient
// walked to the door of an unstaffed/degraded clinic while the
// health logic honestly healed nobody there (misleading face).
// Fix: phantom entries replaced by the real existing guards, and
// clinicSpots again requires a standing, staffed clinic slot.
// No health logic and no economy number changed.
import { existsSync, readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1270, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31270-curated-list-clinic-gate-test.ts'"));

const listed = [...runTests.matchAll(/'(tests\/[^']+)'/g)].map((m) => m[1]);
const missing = listed.filter((f) => !existsSync(f));
ok('every curated entry exists on disk', missing.length === 0,
  missing.join(','));
for (const phantom of [
  'v31251-night-gait-map-realism',
  'v31255-return-pill-never-covers',
  'v31248-action-animation',
  'v31246-gait-turn-blend',
]) {
  ok(`phantom entry gone: ${phantom}`, !runTests.includes(phantom));
}
for (const real of [
  'tests/v31247-no-status-jewels-test.ts',
  'tests/v31251-no-clinic-no-healing-test.ts',
  'tests/v31255-no-head-marks-human-body-test.ts',
]) {
  ok(`real guard listed: ${real}`, runTests.includes(`'${real}'`));
}

// Visual gate: patients only walk to a staffed, standing clinic.
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('visual clinic spots require staffed standing clinic',
  /entry\.themeId === 'clinic' && !c\.degraded && staffedSlots\.has/.test(people));
ok('no every-clinic collection comment remains',
  !people.includes('collected for EVERY clinic'));

// Health logic unchanged: unstaffed clinic heals nobody, staffed does.
const TM = 200;
const fresh: any = createFreshGameState(21);
const template = fresh.citizens[0];
const sick = (id: number) => ({
  ...template, id, spouseId: null, jobCubeId: null, jobThemeId: null,
  employerId: null, wealth: 50, memories: [],
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - 360,
  illness: {
    diseaseId: 'common_cold', contractedMonth: TM - 1, monthsSick: 1,
    stage: 2, treatedMonths: 0, origin: 'environment',
  },
});
const slice = (citizens: any[], cubes: any[]) => ({
  citizens, cubes, population: citizens.length, gold: 1000,
  citizenWealth: citizens.reduce((s, c) => s + c.wealth, 0),
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
  peoplesBank: fresh.peoplesBank,
  ledger: [], day: 1, health: createEmptyHealthState(),
});
const cube = {
  ...fresh.cubes[0], id: 0, owner: 'player', themeId: 'clinic',
  secondThemeId: null, degraded: false,
};
const zero = () => 0;
{
  const citizens = Array.from({ length: 10 }, (_, i) => sick(i + 1));
  const res = runHealthPass(slice(citizens, [cube]) as any, TM, new Set(), zero);
  ok('unstaffed clinic: recovered=0', res.stats.recovered === 0,
    String(res.stats.recovered));
}
{
  const citizens = Array.from({ length: 10 }, (_, i) => sick(i + 1));
  const res = runHealthPass(
    slice(citizens, [cube]) as any, TM, new Set(['0:0']), zero);
  ok('staffed clinic: healing happens', res.stats.recovered > 0,
    String(res.stats.recovered));
}

// 60-tick simulation from the fresh state: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31270 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
