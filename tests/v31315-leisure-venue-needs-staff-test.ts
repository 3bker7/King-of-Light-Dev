// V3.1315 — leisure spending serves only staffed venues, but the
// citizen drive (+25), conversation need and card preferred venue
// read a merely standing unstaffed theater as his real place.
// Same law as clinic/school/shop: staffed or silent.
import { readFileSync } from 'node:fs';
import { explainCitizenDrive } from '../src/game/decisions';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1315, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31315-leisure-venue-needs-staff-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const theaterCube: any = {
  id: 905, owner: 'player', themeId: 'theater', secondThemeId: null,
  degraded: false, builtAt: 0,
};
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 120,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
};
const children = Array.from({ length: 20 }, (_, i) => ({
  ...child, id: 5000 + i, homeCubeId: 131,
  householdId: 7000 + i, foodPantry: { bread: 20 },
}));
const adults = Array.from({ length: 20 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length],
  id: 6000 + i, cvFiled: true, homeCubeId: 131,
}));
const fan: any = { ...adults[0], id: 6100, preferredVenueCubeId: 905 };
const baseCubes = fresh.cubes.filter((c: any) =>
  !['restaurant', 'cafe', 'theater', 'hotel'].includes(c.themeId) &&
  !['restaurant', 'cafe', 'theater', 'hotel'].includes(c.secondThemeId));
const drive = (citizens: any[], cubes: any[]) =>
  explainCitizenDrive(fan, {
    citizens, cubes, warehouse: fresh.warehouse,
    population: citizens.length, totalMonths: fresh.totalMonths ?? 0,
    eternalRecord: fresh.eternalRecord ?? [],
  } as any);

const noVenue = drive(children, baseCubes);
const unstaffed = drive(children, [...baseCubes, theaterCube]);
ok('unstaffed venue adds no leisure drive',
  unstaffed.weights.leisure === noVenue.weights.leisure,
  `unstaffed=${unstaffed.weights.leisure} none=${noVenue.weights.leisure}`);

const staffed = drive(adults, [...baseCubes, theaterCube]);
const degraded = drive(adults, [...baseCubes, { ...theaterCube, degraded: true }]);
ok('staffed venue adds leisure drive',
  staffed.weights.leisure > degraded.weights.leisure,
  `staffed=${staffed.weights.leisure} degraded=${degraded.weights.leisure}`);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31315 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
