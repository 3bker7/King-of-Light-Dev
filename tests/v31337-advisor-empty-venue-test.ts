// V3.1337 — a staffed cafe/restaurant with an empty kitchen
// cannot serve anyone (spending.ts venueStock filter: a paid
// visit consumes one real drink/meal), yet its entertainment
// bonus can lift the score to "enough" and the advisor fell
// silent to goals. Mosque +30, shop +15 and an empty restaurant
// +15 read exactly 60 while nobody can eat there. The advisor
// must name filling the venue and open it; a stocked venue
// stays silent, and the theater step (score under 60, no
// theater) keeps its priority.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1337, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31337-advisor-empty-venue-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered (as V3.1335) plus a staffed restaurant whose
// kitchen store is empty: no meal stock at 130:1.
const fresh: any = {
  ...base,
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' }
    : c.id === 130 ? { ...c, secondThemeId: 'restaurant' } : c),
};
const breakdown = getEntertainmentBreakdown(
  fresh.cubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok('empty restaurant staffed, score reads 60 enough',
  breakdown.restaurant && breakdown.score === 60,
  JSON.stringify(breakdown));
const step: any = deriveFirstStep(fresh, 2);
ok('empty restaurant: advisor names filling it',
  step.id === 'entertainment' && step.action.type === 'focus_cube' &&
  step.action.cubeId === 130 && /المطعم فاضي/.test(step.reasonAr),
  JSON.stringify(step));
ok('entertainment lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Stocked kitchen: the venue serves, advisor moves on.
const stocked: any = {
  ...fresh,
  chains: { ...fresh.chains, stores: { ...fresh.chains.stores, '130:1': { meal: 3 } } },
};
ok('stocked restaurant: advisor moves on',
  deriveFirstStep(stocked, 2).id !== 'entertainment',
  JSON.stringify(deriveFirstStep(stocked, 2)));

// Empty cafe beside a staffed theater: score is enough, but the
// cafe still serves nobody a drink — named and opened.
const cafeEmpty: any = {
  ...fresh,
  citizens: [...fresh.citizens, ...[906, 907, 908].map((id) => ({
    ...base.citizens[0], id, spouseId: null, birthMonth: -65,
    jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
  }))],
  population: fresh.population + 3,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 130 ? { ...c, secondThemeId: 'cafe' }
    : c.id === 131 ? { ...c, secondThemeId: 'theater' } : c),
};
const cafeStep: any = deriveFirstStep(cafeEmpty, 2);
ok('empty cafe beside theater named and opened',
  cafeStep.id === 'entertainment' &&
  cafeStep.action.type === 'focus_cube' &&
  cafeStep.action.cubeId === 130 && /المقهى فاضي/.test(cafeStep.reasonAr),
  JSON.stringify(cafeStep));

// Stocked cafe beside the theater: silent.
const cafeStocked: any = {
  ...cafeEmpty,
  chains: { ...cafeEmpty.chains, stores: { ...cafeEmpty.chains.stores, '130:1': { drink: 2 } } },
};
ok('stocked cafe: advisor moves on',
  deriveFirstStep(cafeStocked, 2).id !== 'entertainment',
  JSON.stringify(deriveFirstStep(cafeStocked, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31337 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
