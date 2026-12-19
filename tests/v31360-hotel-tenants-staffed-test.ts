// V3.1360 — the hotel panel listed tenants by standing building
// only: a crewless hotel (3 workers in its definition) still
// showed «المستأجرون هنا» by name although the housing office
// lodges nobody there and counts zero hotel residents (V3.1318
// staff-truth). Tenants are listed only under a staffed hotel
// unit, same law as the degraded hotel (V3.703).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1360, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31360-hotel-tenants-staffed-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const plot = base.cubes[0];
// Only the hotel stands; cvFiled decides whether a real crew of
// three can stand in it. The first citizen is the recorded tenant.
const view = (cvFiled: boolean, second = false, degraded = false) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded,
        themeId: second ? null : 'hotel',
        secondThemeId: second ? 'hotel' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.map((c: any, i: number) => ({
    ...c,
    birthMonth: base.totalMonths - 30 * 12,
    homeCubeId: null,
    hotelCubeId: i === 0 ? plot.id : null,
    spouseId: null,
    cvFiled,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  return hotelTenantsView(
    { ...base, cubes, citizens, hotelGuests: [] }, plot.id).count;
};

ok('crewless hotel lists no tenants', view(false) === 0, String(view(false)));
ok('crewless second-slot hotel lists no tenants',
  view(false, true) === 0, String(view(false, true)));
ok('staffed hotel lists tenant', view(true) === 1, String(view(true)));
ok('staffed second-slot hotel lists tenant',
  view(true, true) === 1, String(view(true, true)));
ok('degraded hotel lists no tenants',
  view(true, false, true) === 0, String(view(true, false, true)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31360 ok ${pass}/${pass}`);
if (fail) process.exit(1);
