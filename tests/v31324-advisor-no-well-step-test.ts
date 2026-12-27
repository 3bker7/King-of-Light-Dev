// V3.1324 — advisor names the missing well: stored water nobody
// can draw satisfies no one (people.ts waterScore = 0 without a
// standing well, satisfaction capped at 0), yet with a full
// warehouse the days-of-supply figure stayed high and the
// advisor skipped water for the shop. No standing well is a
// water step whatever the stored amount; a stopped well is
// opened, not replaced; a working well beside a stopped one
// with plenty stored stays silent (V3.1304 low-water law kept).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import {
  computeNeedsAndSatisfaction, computeWaterDaysOfSupply,
  hasRealWaterSource,
} from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1324, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31324-advisor-no-well-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const wellCube = base.cubes.find(
  (c: any) => c.owner === 'player' &&
    (c.themeId === 'well' || c.secondThemeId === 'well'));

// No well at all, warehouse full of water nobody can draw.
const noWell: any = {
  ...base,
  warehouse: { ...base.warehouse, water: 5000 },
  cubes: base.cubes.map((c: any) => ({
    ...c,
    themeId: c.themeId === 'well' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId,
  })),
};
const days = computeWaterDaysOfSupply(
  noWell.warehouse, noWell.cubes, noWell.population);
const needs = computeNeedsAndSatisfaction(
  noWell.cubes, noWell.warehouse, noWell.population, false, 0,
  noWell.citizens, noWell.totalMonths);
ok('stored water lasts, yet water score and satisfaction are 0',
  days >= 3 && !hasRealWaterSource(noWell.cubes) &&
  needs.needs.water === 0 && needs.satisfaction === 0,
  JSON.stringify({ days, needs }));
const step: any = deriveFirstStep(noWell, 2);
ok('no well: water step, stone source chain first (V3.2748)',
  step.id === 'water' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest', JSON.stringify(step));
ok('no-well lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// A stopped well with a full warehouse is opened, not replaced.
const stoppedWell: any = {
  ...base,
  warehouse: { ...base.warehouse, water: 5000 },
  cubes: base.cubes.map((c: any) =>
    c.id === wellCube.id ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stoppedWell, 2);
ok('stopped well opened as maintenance despite full warehouse',
  stoppedStep.id === 'water' &&
  stoppedStep.action.type === 'focus_cube' &&
  stoppedStep.action.cubeId === wellCube.id &&
  /صيانة/.test(stoppedStep.reasonAr), JSON.stringify(stoppedStep));

// A working well beside a stopped one, plenty stored: no nag.
const spareStopped: any = {
  ...base,
  warehouse: { ...base.warehouse, water: 5000 },
  cubes: base.cubes.map((c: any) =>
    c.id === 130 ? { ...c, secondThemeId: 'well', degraded: true } : c),
};
ok('working well plus stopped spare, plenty stored: no water nag',
  deriveFirstStep(spareStopped, 2).id !== 'water',
  JSON.stringify(deriveFirstStep(spareStopped, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31324 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
