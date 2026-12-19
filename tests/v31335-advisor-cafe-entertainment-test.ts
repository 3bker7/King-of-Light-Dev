// V3.1335 — a staffed cafe alone is not enough entertainment:
// mosque +30 and shop +15 and cafe +10 = 55, under the 60 the
// advisor itself treats as enough, yet the step required NO
// theater AND NO cafe AND NO restaurant, so a cafe-only kingdom
// fell silent to goals and never heard of the theater (+30).
// A crewless/stopped theater beside the staffed cafe must be
// opened, not replaced; a staffed theater stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { getEntertainmentBreakdown } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1335, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31335-advisor-cafe-entertainment-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered (as V3.1323) plus a staffed cafe, no theater.
const fresh: any = {
  ...base,
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' }
    : c.id === 130 ? { ...c, secondThemeId: 'cafe' } : c),
};
const breakdown = getEntertainmentBreakdown(
  fresh.cubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok('cafe staffed, score 55 under 60, no theater',
  breakdown.cafe && !breakdown.theater && breakdown.score === 55,
  JSON.stringify(breakdown));
const step: any = deriveFirstStep(fresh, 2);
ok('cafe only: advisor names the theater',
  step.id === 'entertainment' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'theater', JSON.stringify(step));
ok('entertainment lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Crewless theater beside the staffed cafe: opened, not replaced.
const crewless: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 131 ? { ...c, secondThemeId: 'theater' } : c),
};
const crewlessStep: any = deriveFirstStep(crewless, 2);
ok('crewless theater beside cafe opened, named crewless',
  crewlessStep.id === 'entertainment' &&
  crewlessStep.action.type === 'focus_cube' &&
  crewlessStep.action.cubeId === 131 &&
  /بلا طاقم/.test(crewlessStep.reasonAr),
  JSON.stringify(crewlessStep));

// Stopped theater beside the staffed cafe: maintenance, honestly.
const stopped: any = {
  ...crewless,
  cubes: crewless.cubes.map((c: any) =>
    c.id === 131 ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stopped, 2);
ok('stopped theater beside cafe opened as maintenance',
  stoppedStep.id === 'entertainment' &&
  stoppedStep.action.type === 'focus_cube' &&
  /صيانة/.test(stoppedStep.reasonAr), JSON.stringify(stoppedStep));

// Staffed theater: entertainment enough, advisor moves on.
const served: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 130 ? { ...c, secondThemeId: 'theater' } : c),
};
ok('staffed theater: advisor moves on',
  deriveFirstStep(served, 2).id !== 'entertainment',
  JSON.stringify(deriveFirstStep(served, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31335 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
