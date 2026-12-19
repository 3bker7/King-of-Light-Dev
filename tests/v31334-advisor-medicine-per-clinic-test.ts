// V3.1334 — advisor medicine truth is per clinic, not summed:
// treatment assignment (health.ts) needs ONE clinic holding at
// least the case's medicineUnits, so two staffed clinics with
// 1 unit each cannot treat pneumonia (2 units) even though the
// summed stock equals the need. The advisor summed stock across
// clinics and stayed silent (fell to treasury) at zero gold.
// Now it mirrors the per-clinic assignment plus the sequential
// monthly import, and names the exact gold that would let one
// clinic hold enough; concentrated stock, affordable import, or
// single-unit cases split across clinics stay silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClinicState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1334, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31334-advisor-medicine-per-clinic-test.ts'"));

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
    : c.id === 1 ? { ...c, illness: ill('pneumonia') } : c),
  ...elders.map((c: any) =>
    c.id === 900
      ? { ...c, jobCubeId: 143, jobSlot: 1, jobThemeId: 'clinic' }
      : c),
];
// Basics covered, two staffed clinics on one cube, 1 unit each,
// no gold: summed stock (2) equals the pneumonia need (2), yet
// no single clinic can treat the case.
const fresh: any = {
  ...base,
  gold: 0,
  citizens,
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clinic', secondThemeId: 'clinic' }
    : c),
  chains: {
    ...base.chains,
    stores: { '119:1': { crops: 10 }, '129:0': { crops: 10 } },
  },
  health: { clinicStock: { '143:0': 1, '143:1': 1 }, clinicLastMonth: {} },
};
const clinic: any = advisorClinicState(
  fresh.cubes, fresh.citizens, fresh.population);
ok('two clinics staffed and working',
  clinic.working && clinic.workingSlots === 2, JSON.stringify(clinic));

const step: any = deriveFirstStep(fresh, 2);
ok('split stock: advisor names missing gold, opens bank',
  step.id === 'medicine' && step.action.type === 'open_bank' &&
  /دواء/.test(step.reasonAr) && /2/.test(step.reasonAr),
  JSON.stringify(step));
ok('medicine lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Same total concentrated in one clinic: case is treatable.
const concentrated: any = {
  ...fresh,
  health: { clinicStock: { '143:0': 2, '143:1': 0 }, clinicLastMonth: {} },
};
ok('concentrated stock: advisor moves on',
  deriveFirstStep(concentrated, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(concentrated, 2)));

// Gold for one imported unit tops the first clinic up to 2.
const rich: any = { ...fresh, gold: 2 };
ok('affordable import unit: advisor moves on',
  deriveFirstStep(rich, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(rich, 2)));

// Single-unit cases split across clinics are treatable as-is.
const flu: any = {
  ...fresh,
  citizens: fresh.citizens.map((c: any) =>
    c.id === 1 ? { ...c, illness: ill('flu') }
    : c.id === 2 ? { ...c, illness: ill('flu') } : c),
};
ok('split single-unit cases: advisor moves on',
  deriveFirstStep(flu, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(flu, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31334 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
