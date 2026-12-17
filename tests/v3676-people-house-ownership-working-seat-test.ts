// V3.676: People House ownership line read registered seats, so a
// private employee seated in a degraded stopped workplace read
// «يعمل عند مالك خاص» although his status line already named the
// stop and no wage reaches him. Working private seat still reads
// يعمل; degraded registered private seat names the stop.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { peopleHouseView } from '../src/game/houses';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.676', parseFloat(GAME_VERSION.slice(1)) >= 3.676, GAME_VERSION);

const fresh = createFreshGameState(21);
const mkCube = (over: Partial<Cube>): Cube => ({
  ...fresh.cubes[0], themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player',
  degraded: false, ...over,
});
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...fresh.citizens[0], birthMonth: fresh.totalMonths - 30,
  homeCubeId: null, hotelCubeId: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  spouseId: null, ...over,
});
const row = (cubes: Cube[], citizens: Citizen[], id: number) =>
  peopleHouseView(citizens, cubes, {
    query: '', filter: 'all', page: 0, pageSize: 50,
    totalMonths: fresh.totalMonths,
  }).rows.find((r) => r.citizen.id === id)!;
const employee = (extra: Partial<Citizen> = {}) => mkCitizen({
  id: 901, jobCubeId: 90, jobSlot: 0, jobThemeId: 'farm', employerId: 950, ...extra,
});

const degraded = row(
  [mkCube({ id: 90, themeId: 'farm', degraded: true, privateOwnerId: 950 })],
  [mkCitizen({ id: 950 }), employee()], 901);
ok('degraded private status names stop', degraded.statusAr === 'شغله واقف صيانة', degraded.statusAr);
ok('degraded private ownership does not claim يعمل',
  degraded.ownershipAr === 'لا يملك مشروعًا — شغله واقف عند مالك خاص', degraded.ownershipAr);

const standing = row(
  [mkCube({ id: 90, themeId: 'farm', privateOwnerId: 950 })],
  [mkCitizen({ id: 950 }), employee()], 901);
ok('standing private ownership still يعمل عند مالك خاص',
  standing.ownershipAr === 'لا يملك مشروعًا — يعمل عند مالك خاص', standing.ownershipAr);

const fake = row(
  [mkCube({ id: 90, themeId: 'farm', degraded: true, privateOwnerId: 950 })],
  [employee()], 901);
ok('dead-employer record claims no private work',
  fake.ownershipAr === 'لا يملك مشروعًا خاصًا', fake.ownershipAr);

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3676 people-house ownership working seat: all ok');
