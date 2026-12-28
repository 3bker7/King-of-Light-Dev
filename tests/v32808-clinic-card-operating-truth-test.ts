// V3.2808 — light-illness card said clinic+rest relieve
// whenever a clinic building stood, even unstaffed, while
// recovery law needs an operating (staffed) clinic.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { DISEASES, formatCitizenCardHealth } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2808',
  Number(GAME_VERSION.replace('V3.', '')) >= 2808, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32808-clinic-card-operating-truth-test.ts'"));
const fresh: any = createFreshGameState(Date.UTC(2026, 11, 28, 12));
const light = DISEASES.find((d: any) => d.medicineUnits === 0)!;
const sick: any = { ...fresh.citizens[0], illness: {
  diseaseId: light.id, contractedMonth: 21, monthsSick: 3,
  stage: 1, treatedMonths: 0, origin: 'environment' } };
const clinicCube: any = { ...fresh.cubes[0], owner: 'player',
  themeId: 'clinic', secondThemeId: null, degraded: false };
const noClinic = formatCitizenCardHealth(sick, 24, undefined, [], []);
ok('no clinic named', (noClinic.treatmentLineAr ?? '').includes('مفيش عيادة'),
  noClinic.treatmentLineAr ?? '');
const unstaffed = formatCitizenCardHealth(sick, 24, undefined,
  [clinicCube], fresh.citizens);
ok('unstaffed clinic not promised relief',
  !(unstaffed.treatmentLineAr ?? '').includes('العيادة والراحة تخففه') &&
  (unstaffed.treatmentLineAr ?? '').includes('مفيش طبيب'),
  unstaffed.treatmentLineAr ?? '');
const doctor: any = { ...fresh.citizens[1], jobCubeId: clinicCube.id,
  jobSlot: 0, jobThemeId: 'clinic' };
const staffed = formatCitizenCardHealth(sick, 24, undefined,
  [clinicCube], [sick, doctor]);
ok('staffed clinic relief line', (staffed.treatmentLineAr ?? '')
  .includes('العيادة والراحة تخففه'), staffed.treatmentLineAr ?? '');
ok('card passes citizens', readFileSync('src/components/CitizenCard.tsx', 'utf8')
  .includes('state.cubes, state.citizens'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
