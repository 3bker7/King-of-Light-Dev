// V3.1308 — smarter advisor: basics covered but no working
// mosque meant prayer had nowhere to go and the advisor stayed
// silent (goals). Name the mosque step; a stopped mosque is
// opened, not replaced. Locked at level 1: no nag.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1308, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31308-advisor-mosque-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// V3.1311: since V3.1309 the fresh shop is unstaffed and its
// step outranks the mosque; one CV elder staffs it.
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
const noMosque: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) => ({
    ...c,
    themeId: c.themeId === 'mosque' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
  })),
};
const step: any = deriveFirstStep(noMosque, 2);
ok('no mosque at level 2: mosque step, material source first (V3.2748)',
  step.id === 'mosque' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest', JSON.stringify(step));
ok('mosque lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));
ok('level 1 locked: no mosque nag',
  deriveFirstStep(noMosque, 1).id !== 'mosque');

const stopped: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.themeId === 'mosque' || c.secondThemeId === 'mosque'
      ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stopped, 2);
ok('stopped mosque opened, not replaced',
  stoppedStep.id === 'mosque' && stoppedStep.action.type === 'focus_cube',
  JSON.stringify(stoppedStep));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31308 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
