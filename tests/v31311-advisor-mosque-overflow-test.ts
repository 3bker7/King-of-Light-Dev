// V3.1311 — smarter advisor: worshippers beyond one mosque's
// capacity (24, prayer.ts) got no step at all — the advisor said
// basics covered while people had no place to pray. A stopped
// mosque beside the working one is opened first; otherwise a
// second mosque is named. Integration: deriveFirstStep itself
// on composite states, not helper-only checks.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1311, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31311-advisor-mosque-overflow-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
// 25 extra worshippers aged 65 with CVs filed (prayer.ts
// eligible, past working age so no jobs step masks the mosque,
// and their CVs staff the shop V3.1309 now checks): 6 + 25 = 31
// eligible for one mosque's 24 places.
const adult = fresh.citizens[0];
const extra = Array.from({ length: 25 }, (_, i) => ({
  ...adult, id: 100 + i, name: 'مصلٍّ ' + i, spouseId: null,
  birthMonth: -65, jobCubeId: null, jobSlot: null,
  jobThemeId: null, cvFiled: true, inCamp: false,
}));
const overflow: any = {
  ...fresh,
  // V3.1327: stocked food shelf, or the advisor names it first.
  chains: { ...fresh.chains, stores: { ...fresh.chains.stores, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...fresh.citizens, ...extra],
  population: fresh.population + extra.length,
};
const step: any = deriveFirstStep(overflow, 2);
ok('overflow, no stopped mosque: mosque step, source first (V3.2748)',
  step.id === 'mosque' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest', JSON.stringify(step));
ok('overflow lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12),
  JSON.stringify(step));

// Stopped mosque beside the working one: reopen it first.
const withStopped: any = {
  ...overflow,
  cubes: overflow.cubes.map((c: any) =>
    c.id === 143
      ? { ...c, themeId: 'mosque', degraded: true }
      : c),
};
const stoppedStep: any = deriveFirstStep(withStopped, 2);
ok('overflow with stopped mosque: stopped one opened',
  stoppedStep.id === 'mosque' &&
  stoppedStep.action.type === 'focus_cube' &&
  stoppedStep.action.cubeId === 143, JSON.stringify(stoppedStep));
ok('stopped-overflow lines under 12 words',
  [stoppedStep.titleAr, stoppedStep.reasonAr, stoppedStep.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12),
  JSON.stringify(stoppedStep));

// Within capacity (shop staffed by one CV elder, 7 worshippers
// for 24 places): no mosque nag.
const within: any = {
  ...fresh,
  citizens: [...fresh.citizens, extra[0]],
  population: fresh.population + 1,
};
ok('within capacity: no mosque nag (school step since V3.1319)',
  deriveFirstStep(within, 2).id !== 'mosque',
  JSON.stringify(deriveFirstStep(within, 2)));
// Locked at level 1: no mosque nag even on overflow.
ok('level 1 locked: no mosque nag on overflow',
  deriveFirstStep(overflow, 1).id !== 'mosque');

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31311 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
