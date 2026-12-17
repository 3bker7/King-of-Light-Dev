// V3.675: the civil-registry row status and workers count read
// registered seats, so a citizen seated in a degraded stopped
// building read «يعمل» and was counted among «بيشتغلوا فعلًا»
// although he works nothing and is paid no wage — the working-seat
// law (V3.611, workingCitizenIds) already excludes him everywhere
// else. The registry names the stop like the People House (V3.637);
// standing first/second-slot and registered private workers still
// read «يعمل» and still count.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { citizenRegistryStatusAr, civilRegistryView, populationDashboard } from '../src/game/hudDetails';
import { computeEmploymentCounts, workingCitizenIds } from '../src/game/workerCounts';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.675', parseFloat(GAME_VERSION.slice(1)) >= 3.675, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubeTemplate = fresh.cubes[0];
const citizenTemplate = fresh.citizens[0];
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player',
  degraded: false, ...over,
});
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...citizenTemplate,
  birthMonth: fresh.totalMonths - 30,
  homeCubeId: null, hotelCubeId: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  spouseId: null, ...over,
});
const seated = (id: number, cubeId: number, slot: 0 | 1, extra: Partial<Citizen> = {}) =>
  mkCitizen({ id, jobCubeId: cubeId, jobSlot: slot, jobThemeId: 'farm', ...extra });
const status = (cubes: Cube[], citizens: Citizen[], id: number) => {
  const registered = computeEmploymentCounts(cubes, citizens, fresh.totalMonths).registeredIds;
  const working = workingCitizenIds(cubes, citizens, fresh.totalMonths);
  const citizen = citizens.find((c) => c.id === id)!;
  return citizenRegistryStatusAr(citizen, registered, fresh.totalMonths, working);
};
const workers = (cubes: Cube[], citizens: Citizen[]) =>
  civilRegistryView({ ...fresh, cubes, citizens }).workers;

// Degraded stopped workplace: registered seat, but nobody works.
ok('degraded first-slot row names the stop, not يعمل',
  status([mkCube({ id: 90, themeId: 'farm', degraded: true })],
    [seated(901, 90, 0)], 901) === 'شغله واقف صيانة');
ok('degraded second-slot row names the stop, not يعمل',
  status([mkCube({ id: 90, themeId: 'shop', secondThemeId: 'farm', degraded: true })],
    [seated(901, 90, 1)], 901) === 'شغله واقف صيانة');
ok('degraded private row names the stop, not يعمل',
  status([mkCube({ id: 90, themeId: 'farm', degraded: true, privateOwnerId: 950 })],
    [mkCitizen({ id: 950 }), seated(901, 90, 0, { employerId: 950 })], 901) === 'شغله واقف صيانة');
ok('degraded seat not counted among workers فعلًا',
  workers([mkCube({ id: 90, themeId: 'farm', degraded: true })],
    [seated(901, 90, 0)]) === 0);
ok('degraded seat not counted in dashboard العمال',
  populationDashboard({ ...fresh,
    cubes: [mkCube({ id: 90, themeId: 'farm', degraded: true })],
    citizens: [seated(901, 90, 0)],
  }).stats.find((s) => s.id === 'workers')?.value === 0);

// Controls: standing seats still read يعمل and still count.
ok('standing first-slot row still يعمل',
  status([mkCube({ id: 90, themeId: 'farm' })], [seated(901, 90, 0)], 901) === 'يعمل');
ok('standing second-slot row still يعمل',
  status([mkCube({ id: 90, themeId: 'shop', secondThemeId: 'farm' })],
    [seated(901, 90, 1)], 901) === 'يعمل');
ok('standing registered private row still يعمل',
  status([mkCube({ id: 90, themeId: 'farm', privateOwnerId: 950 })],
    [mkCitizen({ id: 950 }), seated(901, 90, 0, { employerId: 950 })], 901) === 'يعمل');
ok('standing seat still counted among workers',
  workers([mkCube({ id: 90, themeId: 'farm' })], [seated(901, 90, 0)]) === 1);

// The panel passes the working set, not registered alone.
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('panel passes working ids to registry status',
  panel.includes('citizenRegistryStatusAr(c, registeredIds, state.totalMonths, workingIds)'));

console.log(fails ? `${fails} FAIL` : 'v3675 ok');
process.exit(fails ? 1 : 0);
