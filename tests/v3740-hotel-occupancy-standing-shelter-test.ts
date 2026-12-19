// V3.740: hotel occupancy counted raw hotelCubeId — citizens
// housed in a standing house who kept a stale hotel link filled
// the hotel on paper, so the housing office never lodged a
// marrying tenant's party lost its room, although the hotel
// stood empty (housing office already cleans stale links). Occupancy must read
// standing shelter (V3.704 law): a standing house beats the
// hotel link; only real tenants occupy.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { runHousingOffice } from '../src/game/housingOffice';
import { marryCitizens } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.740', Number(GAME_VERSION.split('.')[1]) >= 740, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = fresh.totalMonths;
const houseId = fresh.cubes[0].id;
const hotelId = fresh.cubes[1].id;
// plot0 = standing house, plot1 = standing hotel, rest empty.
const cubes: Cube[] = fresh.cubes.map((c, i) => ({
  ...c, owner: 'player' as Cube['owner'], degraded: false,
  themeId: (i === 0 ? 'house' : i === 1 ? 'hotel' : null) as Cube['themeId'],
  secondThemeId: null,
}));
const person = (id: number, over: Partial<Citizen> = {}): Citizen => ({
  ...template, id, birthMonth: TM - 360, householdId: id,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, cvFiled: true,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: null,
  inCamp: false, attrs: { ...template.attrs, health: 90 }, ...over,
});

// Housing office: 5 housed citizens with stale hotel links do
// not fill the hotel; the roofless applicant is lodged.
{
  const housedStale = [10, 11, 12, 13, 14].map((id) =>
    person(id, { homeCubeId: houseId, hotelCubeId: hotelId }));
  const applicant = person(401, { housingRequestMonth: TM - 3, inCamp: true });
  const res = runHousingOffice([applicant, ...housedStale], cubes, TM, [], []);
  const after = res.citizens.find((c) => c.id === 401)!;
  ok('housing: stale links do not fill hotel',
    res.hotelGranted === 1 && after.hotelCubeId === hotelId && after.inCamp === false,
    JSON.stringify({ g: res.hotelGranted, h: after.hotelCubeId }));
}
// Control: 5 real tenants fill the hotel; nobody new lodged.
{
  const tenants = [10, 11, 12, 13, 14].map((id) =>
    person(id, { hotelCubeId: hotelId }));
  const applicant = person(401, { housingRequestMonth: TM - 3, inCamp: true });
  const res = runHousingOffice([applicant, ...tenants], cubes, TM, [], []);
  const after = res.citizens.find((c) => c.id === 401)!;
  ok('housing: real tenants fill hotel',
    res.hotelGranted === 0 && (after.hotelCubeId ?? null) === null,
    JSON.stringify({ g: res.hotelGranted, h: after.hotelCubeId }));
}
// Marriage: tenant + roofless partner, 4 housed stale links —
// party shares the room (real occupancy 1 + party 2 <= 5).
{
  const housedStale = [10, 11, 12, 13].map((id) =>
    person(id, { homeCubeId: houseId, hotelCubeId: hotelId, spouseId: 90 }));
  const r = marryCitizens([
    person(1, { gender: 'm', hotelCubeId: hotelId }),
    person(2, { gender: 'f' }),
    ...housedStale,
  ], 1, 2, TM, [], cubes);
  ok('marriage ok', r.ok, r.reason);
  const byId = new Map(r.citizens.map((c) => [c.id, c]));
  ok('marriage: stale links do not fill hotel',
    byId.get(1)?.hotelCubeId === hotelId && byId.get(2)?.hotelCubeId === hotelId,
    `${byId.get(1)?.hotelCubeId}/${byId.get(2)?.hotelCubeId}`);
}
// Control: 4 real tenants + party of 2 overflows; no split.
{
  const tenants = [10, 11, 12, 13].map((id) =>
    person(id, { hotelCubeId: hotelId, spouseId: 90 }));
  const r = marryCitizens([
    person(1, { gender: 'm', hotelCubeId: hotelId }),
    person(2, { gender: 'f' }),
    ...tenants,
  ], 1, 2, TM, [], cubes);
  const byId = new Map(r.citizens.map((c) => [c.id, c]));
  ok('marriage: real tenants fill hotel',
    byId.get(1)?.hotelCubeId === null && byId.get(2)?.hotelCubeId === null,
    `${byId.get(1)?.hotelCubeId}/${byId.get(2)?.hotelCubeId}`);
}
// Source scan: no raw occupancy count remains in either office.
for (const f of ['marriageOffice.ts']) {
  const src = readFileSync(new URL(`../src/game/${f}`, import.meta.url), 'utf8');
  ok(`${f} occupancy reads standing shelter`,
    src.includes('isStandingHotelTenant') &&
    !/filter\(\(c\) => c\.hotelCubeId === cubeId\)/.test(src));
}

console.log(fails === 0 ? 'v3740 PASS' : `v3740 FAIL ${fails}`);
process.exit(fails === 0 ? 0 : 1);
