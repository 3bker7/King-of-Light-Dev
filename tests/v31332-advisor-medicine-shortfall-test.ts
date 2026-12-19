// V3.1332 — advisor names a partial medicine shortfall: a
// staffed clinic with some medicine (or gold for a partial
// restock) still leaves patients untreated when stock plus the
// affordable monthly import is below the units their illnesses
// need (health.ts assignment consumes medicineUnits per case).
// The advisor only spoke at zero stock with under one unit's
// price in gold, so 4 flu cases (4 units), 1 in stock and
// 4 gold (2 importable) passed in silence. Name the exact gold
// shortfall and open the bank; enough stock, enough gold for
// the missing units, or a cold needing no medicine stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClinicState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1332, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31332-advisor-medicine-shortfall-test.ts'"));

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
    : [1, 2, 3, 4].includes(c.id) ? { ...c, illness: ill('flu') } : c),
  ...elders,
];
// Basics covered, clinic staffed, shelf stocked — 4 flu cases
// need 4 units, stock holds 1 and 4 gold imports 2 more.
const fresh: any = {
  ...base,
  gold: 4,
  citizens,
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clinic' } : c),
  chains: {
    ...base.chains,
    stores: { '119:1': { crops: 10 }, '129:0': { crops: 10 } },
  },
  health: { clinicStock: { '143:0': 1 }, clinicLastMonth: {} },
};
const clinic: any = advisorClinicState(
  fresh.cubes, fresh.citizens, fresh.population);
ok('clinic staffed and working', clinic.working && clinic.workingSlots === 1,
  JSON.stringify(clinic));

const step: any = deriveFirstStep(fresh, 2);
ok('partial shortfall: advisor names missing gold, opens bank',
  step.id === 'medicine' && step.action.type === 'open_bank' &&
  /دواء/.test(step.reasonAr) && /2/.test(step.reasonAr),
  JSON.stringify(step));
ok('medicine lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Stock covers every case: no medicine nag.
const stocked: any = {
  ...fresh,
  health: { clinicStock: { '143:0': 4 }, clinicLastMonth: {} },
};
ok('enough stock: advisor moves on',
  deriveFirstStep(stocked, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(stocked, 2)));

// Treasury can import the 3 missing units: no medicine nag.
const rich: any = { ...fresh, gold: 6 };
ok('affordable missing units: advisor moves on',
  deriveFirstStep(rich, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(rich, 2)));

// Colds need no medicine units: no medicine nag.
const cold: any = {
  ...fresh,
  citizens: fresh.citizens.map((c: any) =>
    [1, 2, 3, 4].includes(c.id) ? { ...c, illness: ill('common_cold') } : c),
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

console.log(`\n==== V31332 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
