// V3.1323 — advisor names entertainment: basics, school and
// clothing covered, but no staffed theater/cafe/restaurant, so
// entertainment caps satisfaction (people.ts breakdown) while
// the advisor stayed silent (goals). Name the theater step; a
// stopped or crewless venue is opened, not replaced.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorEntertainmentState, deriveFirstStep } from '../src/game/advisor';
import { getEntertainmentBreakdown } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1323, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31323-advisor-entertainment-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered: staffed shop + school + clothing shop + mosque.
// No theater, cafe or restaurant stands anywhere.
const fresh: any = {
  ...base,
  // V3.1325: the clothing shop must hold real stock, or the
  // advisor rightly names its empty shelves before entertainment.
  // V3.1333: stock must cover everyone needing an outfit.
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' } : c),
};
const breakdown = getEntertainmentBreakdown(
  fresh.cubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok('no venue: entertainment score under 60, no theater/cafe/restaurant',
  breakdown.score < 60 && !breakdown.theater && !breakdown.cafe &&
  !breakdown.restaurant, JSON.stringify(breakdown));
const step: any = deriveFirstStep(fresh, 2);
ok('no venue at level 2: entertainment step arms theater',
  step.id === 'entertainment' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'theater', JSON.stringify(step));
ok('entertainment lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));
ok('level 1 locked: no entertainment nag',
  deriveFirstStep(fresh, 1).id !== 'entertainment');

// A theater with no crew serves nobody: opened and named
// honestly, not replaced and not called maintenance.
const crewless: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 130 ? { ...c, secondThemeId: 'theater' } : c),
};
const idleState = advisorEntertainmentState(
  crewless.cubes, base.citizens, base.population);
ok('crewless theater is built, not working, opened',
  idleState.built && !idleState.working && !idleState.degraded &&
  idleState.idleCubeId === 130, JSON.stringify(idleState));

// A stopped theater is opened as maintenance, same law.
const stopped: any = {
  ...crewless,
  cubes: crewless.cubes.map((c: any) =>
    c.id === 130 ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stopped, 2);
ok('stopped theater opened as maintenance',
  stoppedStep.id === 'entertainment' &&
  stoppedStep.action.type === 'focus_cube' &&
  /صيانة/.test(stoppedStep.reasonAr), JSON.stringify(stoppedStep));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31323 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
