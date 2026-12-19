// V3.1310 — a school with no teacher taught children anyway:
// institutions read only standing/non-degraded, ignoring the
// school's 1 worker. Same law as clinic/shop: staffed or silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { applyMonthlyInstitutions } from '../src/game/institutions';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1310, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31310-school-needs-teacher-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 10,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
  attrs: { ...fresh.citizens[0].attrs, intelligence: 50, professional: 50 },
};
const schoolCube: any = {
  id: 900, owner: 'player', themeId: 'school', secondThemeId: null,
  degraded: false, builtAt: 0,
};
// Child alone cannot staff the school (age 10): no teacher.
const untaught = applyMonthlyInstitutions(
  [child], [schoolCube], fresh.totalMonths ?? 0)[0];
ok('unstaffed school teaches nobody',
  untaught.attrs.intelligence === 50 && untaught.attrs.professional === 50,
  JSON.stringify(untaught.attrs));

// With working-age citizens staffing it, children learn.
const adults = fresh.citizens.map((c: any) => ({ ...c }));
const taught = applyMonthlyInstitutions(
  [child, ...adults], [schoolCube], fresh.totalMonths ?? 0)[0];
ok('staffed school teaches children',
  taught.attrs.intelligence > 50, JSON.stringify(taught.attrs));

// Degraded school teaches nobody even with adults around.
const degraded = applyMonthlyInstitutions(
  [child, ...adults], [{ ...schoolCube, degraded: true }],
  fresh.totalMonths ?? 0)[0];
ok('degraded school teaches nobody',
  degraded.attrs.intelligence === 50, JSON.stringify(degraded.attrs));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31310 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
