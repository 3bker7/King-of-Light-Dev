// V3.1328 — advisor names the medicine-blocked clinic: a staffed
// clinic with zero medicine treats nobody needing medicine
// (health.ts assignment requires stock), and restock imports
// floor(gold / 2) units monthly — with 1 gold that is zero
// forever. The advisor skipped the sick patient for clothing.
// Name the exact shortfall and open the bank; stocked medicine,
// an affordable restock, or a cold needing no medicine stays
// silent, same honesty law as the empty-shop steps.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClinicState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1328, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31328-advisor-medicine-treasury-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
const ill = (diseaseId: string) => ({
  diseaseId, contractedMonth: 0, monthsSick: 1, stage: 1,
  treatedMonths: 0, origin: 'environment',
});
const citizens = [
  ...base.citizens.map((c: any) =>
    c.id === 5 ? { ...c, jobCubeId: 143, jobSlot: 0, jobThemeId: 'clinic' }
    : c.id === 1 ? { ...c, illness: ill('flu') } : c),
  ...elders,
];
// Basics covered, clinic staffed, shelf stocked — but no
// medicine and only 1 gold, so restock can never buy a unit.
const fresh: any = {
  ...base,
  gold: 1,
  citizens,
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clinic' } : c),
  chains: {
    ...base.chains,
    stores: { '119:1': { crops: 10 }, '129:0': { crops: 10 } },
  },
  health: { clinicStock: {}, clinicLastMonth: {} },
};
const clinic: any = advisorClinicState(
  fresh.cubes, fresh.citizens, fresh.population);
ok('clinic staffed and working', clinic.working && clinic.workingSlots === 1,
  JSON.stringify(clinic));

const step: any = deriveFirstStep(fresh, 2);
ok('medicine blocked: advisor names it and opens the bank',
  step.id === 'medicine' && step.action.type === 'open_bank' &&
  /دواء/.test(step.reasonAr) && /2/.test(step.reasonAr),
  JSON.stringify(step));
ok('medicine lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Medicine in stock: treatment can proceed, no medicine nag.
const stocked: any = {
  ...fresh,
  health: { clinicStock: { '143:0': 5 }, clinicLastMonth: {} },
};
ok('stocked medicine: advisor moves on',
  deriveFirstStep(stocked, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(stocked, 2)));

// Treasury can afford the monthly restock: no permanent block.
const rich: any = { ...fresh, gold: 100 };
ok('affordable restock: advisor moves on',
  deriveFirstStep(rich, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(rich, 2)));

// A cold needs no medicine units: no medicine nag.
const cold: any = {
  ...fresh,
  citizens: fresh.citizens.map((c: any) =>
    c.id === 1 ? { ...c, illness: ill('common_cold') } : c),
};
ok('cold needs no medicine: advisor moves on',
  deriveFirstStep(cold, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(cold, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31328 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
