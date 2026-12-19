// V3.1314 — a school with no teacher still sped reputation gain
// x1.5 (hasThemeBuilt reads standing only). Same law as teaching:
// staffed or silent.
import { readFileSync } from 'node:fs';
import { createEmptyWarehouse } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { processDayRolloverPeople } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1314, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31314-school-reputation-needs-teacher-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 120,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
};
const children = Array.from({ length: 20 }, (_, i) => ({
  ...child, id: 5000 + i, homeCubeId: 131, opinionOfKing: 0,
  householdId: 7000 + i, foodPantry: { bread: 20 },
}));
const adults = Array.from({ length: 20 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length],
  id: 6000 + i, cvFiled: true, homeCubeId: 131, opinionOfKing: 0,
}));
const schoolCube: any = {
  id: 903, owner: 'player', themeId: 'school', secondThemeId: null,
  degraded: false, builtAt: 0,
};
const rich = { ...createEmptyWarehouse(), crops: 500, water: 500 };
const rollover = (citizens: any[], cubes: any[]) =>
  processDayRolloverPeople(
    cubes, { ...rich }, 20, 0, 2, 0,
    citizens, fresh.totalMonths ?? 0);

const noSchool = rollover(children, fresh.cubes);
const unstaffed = rollover(children, [...fresh.cubes, schoolCube]);
ok('unstaffed school does not speed reputation',
  Math.abs(unstaffed.reputation - noSchool.reputation) < 1e-9,
  `unstaffed=${unstaffed.reputation} none=${noSchool.reputation}`);

const staffed = rollover(adults, [...fresh.cubes, schoolCube]);
const degraded = rollover(
  adults, [...fresh.cubes, { ...schoolCube, degraded: true }]);
ok('staffed school speeds reputation',
  staffed.reputation > degraded.reputation,
  `staffed=${staffed.reputation} degraded=${degraded.reputation}`);

// The card must not promise the bonus for a merely standing school.
const card = getBuildingInfo('school' as any);
const lines = (card?.kingdomEffects ?? []).join(' ');
ok('card: reputation bonus needs a working school',
  lines.includes('شغالة') && !lines.includes('ما دامت قائمة'), lines);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31314 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
