// V3.1312 — a clinic with no doctor still granted every citizen
// +1 health monthly: institutions read only standing/non-degraded,
// ignoring the clinic's 1 worker. Same law as treatment/school:
// staffed or silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { applyMonthlyInstitutions } from '../src/game/institutions';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1312, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31312-clinic-needs-doctor-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 120,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
  attrs: { ...fresh.citizens[0].attrs, health: 50 },
};
const clinicCube: any = {
  id: 901, owner: 'player', themeId: 'clinic', secondThemeId: null,
  degraded: false, builtAt: 0,
};
// Child alone cannot staff the clinic (age 10): no doctor.
const unhelped = applyMonthlyInstitutions(
  [child], [clinicCube], fresh.totalMonths ?? 0)[0];
ok('unstaffed clinic grants no health',
  unhelped.attrs.health === 50, JSON.stringify(unhelped.attrs));

// With working-age citizens staffing it, health rises.
const adults = fresh.citizens.map((c: any) => ({ ...c }));
const helped = applyMonthlyInstitutions(
  [child, ...adults], [clinicCube], fresh.totalMonths ?? 0)[0];
ok('staffed clinic grants health',
  helped.attrs.health === 51, JSON.stringify(helped.attrs));

// A staffed clinic in the second slot also works.
const secondSlot = applyMonthlyInstitutions(
  [child, ...adults],
  [{ ...clinicCube, themeId: 'house', secondThemeId: 'clinic' }],
  fresh.totalMonths ?? 0)[0];
ok('staffed second-slot clinic grants health',
  secondSlot.attrs.health === 51, JSON.stringify(secondSlot.attrs));

// Degraded clinic grants nothing even with adults around.
const degraded = applyMonthlyInstitutions(
  [child, ...adults], [{ ...clinicCube, degraded: true }],
  fresh.totalMonths ?? 0)[0];
ok('degraded clinic grants no health',
  degraded.attrs.health === 50, JSON.stringify(degraded.attrs));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31312 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
