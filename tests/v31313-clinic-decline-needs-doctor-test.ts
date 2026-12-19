// V3.1313 — a clinic with no doctor still halved daily population
// decline, and the satisfaction face promised that halving for a
// merely standing clinic. Same law as treatment: staffed or silent.
import { readFileSync } from 'node:fs';
import { createEmptyWarehouse } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { processDayRolloverPeople } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1313, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31313-clinic-decline-needs-doctor-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 120,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
};
// Complete citizen lists (20 = population): no phantom workers.
const children = Array.from({ length: 20 }, (_, i) => ({
  ...child, id: 5000 + i,
}));
const adults = Array.from({ length: 20 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length],
  id: 6000 + i, cvFiled: true,
  jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
}));
const clinicCube: any = {
  id: 902, owner: 'player', themeId: 'clinic', secondThemeId: null,
  degraded: false, builtAt: 0,
};
const rollover = (citizens: any[], cube: any) =>
  processDayRolloverPeople(
    [cube], createEmptyWarehouse(), 20, 50, 2, 0,
    citizens, fresh.totalMonths ?? 0);

const unstaffed = rollover(children, clinicCube);
ok('unstaffed clinic does not halve decline',
  unstaffed.population === 18,
  `pop=${unstaffed.population} sat=${unstaffed.satisfaction}`);

const staffed = rollover(adults, clinicCube);
ok('staffed clinic halves decline',
  staffed.population === 19,
  `pop=${staffed.population} sat=${staffed.satisfaction}`);

const degraded = rollover(
  adults, { ...clinicCube, degraded: true });
ok('degraded clinic does not halve decline',
  degraded.population === 18,
  `pop=${degraded.population} sat=${degraded.satisfaction}`);

// The face must promise only what the engine does.
const view = satisfactionMigrationView({
  ...fresh, cubes: [clinicCube], citizens: children, population: 20,
} as any);
ok('face: unstaffed clinic not sold as halving decline',
  view.clinicStanding === false &&
    !view.linesAr.join(' ').includes('عيادة قائمة'),
  JSON.stringify(view.linesAr));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31313 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
