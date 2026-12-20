// V3.1612 — advisor medicine step names the treasury silver
// purse: with 1 gold + 99.5 silver and an empty clinic it said
// «وخزينتك 1» (hiding 99.5 silver, 0.5 silver short of a unit),
// and with 4 gold + 99.5 silver, 1 unit stocked and 4 flu cases
// it said «ناقص 2 ذهب» though the exact shortfall to import the
// 3 missing units (6 gold) is 1 gold + 0.5 silver. Display only:
// the whole-gold import gate in health.ts is untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1612, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31612-advisor-medicine-silver-test.ts'"));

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
const fresh: any = {
  ...base,
  gold: 4,
  treasurySilver: 99.5,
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

const step: any = deriveFirstStep(fresh, 2);
ok('partial: exact shortfall 1 gold + 0.5 silver',
  step.id === 'medicine' && step.reasonAr.includes('ناقص 1 ذهب و0.5 فضة'),
  JSON.stringify(step));
ok('partial: no whole-gold 2 claim',
  !step.reasonAr.includes('ناقص 2 ذهب'), step.reasonAr);

const empty: any = {
  ...fresh, gold: 1,
  health: { clinicStock: { '143:0': 0 }, clinicLastMonth: {} },
};
const emptyStep: any = deriveFirstStep(empty, 2);
ok('empty clinic: treasury names gold and silver',
  emptyStep.id === 'medicine' &&
  emptyStep.reasonAr.includes('وخزينتك 1 ذهب و99.5 فضة'),
  JSON.stringify(emptyStep));

const near: any = { ...fresh, gold: 5 };
const nearStep: any = deriveFirstStep(near, 2);
ok('near: shortfall is half a silver only',
  nearStep.id === 'medicine' && nearStep.reasonAr.includes('ناقص 0.5 فضة'),
  JSON.stringify(nearStep));

const forged: any = { ...fresh, treasurySilver: 500 };
ok('forged silver clamped at 99.5',
  deriveFirstStep(forged, 2).reasonAr.includes('ناقص 1 ذهب و0.5 فضة'),
  deriveFirstStep(forged, 2).reasonAr);
const nanSilver: any = { ...fresh, treasurySilver: NaN };
ok('NaN silver counts as zero',
  deriveFirstStep(nanSilver, 2).reasonAr.includes('ناقص 2 ذهب'),
  deriveFirstStep(nanSilver, 2).reasonAr);
const noSilver: any = { ...fresh, treasurySilver: 0 };
ok('no silver: whole-gold shortfall unchanged',
  deriveFirstStep(noSilver, 2).reasonAr.includes('ناقص 2 ذهب'),
  deriveFirstStep(noSilver, 2).reasonAr);

const rich: any = { ...fresh, gold: 6 };
ok('affordable missing units: advisor moves on',
  deriveFirstStep(rich, 2).id !== 'medicine',
  JSON.stringify(deriveFirstStep(rich, 2)));

ok('medicine lines under 12 words',
  [step, emptyStep, nearStep].every((s: any) =>
    [s.titleAr, s.reasonAr, s.buttonAr]
      .every((t: string) => t.split(/\s+/).length < 12)),
  JSON.stringify([step.reasonAr, emptyStep.reasonAr, nearStep.reasonAr]));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31612 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
