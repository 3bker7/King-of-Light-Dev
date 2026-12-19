// V3.1318 — hotel lodging read a merely standing building: an
// unstaffed hotel (3 workers in its definition) lodged families and
// emptied the camp although nobody serves in it. Staffed or silent,
// same law as clinic (V3.1312), school (V3.1310) and shop (V3.1309).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runHousingOffice } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1318, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31318-hotel-needs-staff-test.ts'"));

const base = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes.map((c, i) => i === 0
  ? { ...c, owner: 'player' as const, themeId: 'hotel' as never, secondThemeId: undefined, degraded: false }
  : { ...c, themeId: undefined, secondThemeId: undefined });
// Adults, unhoused, queued; no houses anywhere. cvFiled decides
// whether a real crew can stand in the hotel.
const citizens = (cvFiled: boolean) => base.citizens.map((c) => ({
  ...c,
  birthMonth: base.totalMonths - 30 * 12,
  homeCubeId: null,
  hotelCubeId: null,
  housingRequestMonth: base.totalMonths - 3,
  spouseId: null,
  cvFiled,
  jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
}));

const unstaffed = runHousingOffice(
  citizens(false) as never, cubes as never, base.totalMonths, [], []);
ok('unstaffed hotel grants no lodging', unstaffed.hotelGranted === 0,
  String(unstaffed.hotelGranted));
ok('nobody recorded in unstaffed hotel',
  unstaffed.citizens.every((c) => c.hotelCubeId == null));

const staffed = runHousingOffice(
  citizens(true) as never, cubes as never, base.totalMonths, [], []);
ok('staffed hotel still lodges', staffed.hotelGranted > 0,
  String(staffed.hotelGranted));

const info = readFileSync('src/game/buildingInfo.ts', 'utf8');
ok('hotel face names its crew',
  /الفندق يؤوي[^`]*بطاقمه/.test(info));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31318 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
