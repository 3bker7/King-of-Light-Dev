// V3.1319 — smarter advisor: basics covered, a child aged 6-13
// with no staffed school learns nothing (institutions.ts) and
// the advisor stayed silent (goals). Name the school step; a
// stopped or teacherless school is opened, not replaced.
// Locked at level 1: no nag.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorSchoolState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1319, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31319-advisor-school-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Fresh kingdom: a 7-year-old, mosque standing, no school.
// One CV elder staffs the fresh shop (its step outranks school).
const elder: any = {
  ...base.citizens[0], id: 900, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
};
const fresh: any = {
  ...base,
  citizens: [...base.citizens, elder],
  // V3.1327: stocked food shelf, or the advisor names it first.
  chains: { ...base.chains, stores: { ...base.chains.stores, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  population: base.population + 1,
};
const step: any = deriveFirstStep(fresh, 2);
ok('child without school at level 2: school step, source first (V3.2748)',
  step.id === 'school' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest', JSON.stringify(step));
ok('school lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));
ok('level 1 locked: no school nag',
  deriveFirstStep(fresh, 1).id !== 'school');

// A standing school with no teacher teaches nobody: opened and
// named honestly, not replaced and not called maintenance.
const teacherless: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' } : c),
};
// Staffing fills the school before the shop, so a teacherless
// school beside a staffed shop is proven at the state level.
const idleState = advisorSchoolState(
  teacherless.cubes, base.citizens, base.population);
ok('teacherless school is built, not working, opened not replaced',
  idleState.built && !idleState.working && !idleState.degraded &&
  idleState.idleCubeId === 118, JSON.stringify(idleState));

// A stopped school is opened as maintenance, same law.
const stopped: any = {
  ...teacherless,
  cubes: teacherless.cubes.map((c: any) =>
    c.id === 118 ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stopped, 2);
ok('stopped school opened as maintenance',
  stoppedStep.id === 'school' &&
  stoppedStep.action.type === 'focus_cube' &&
  /صيانة/.test(stoppedStep.reasonAr), JSON.stringify(stoppedStep));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31319 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
