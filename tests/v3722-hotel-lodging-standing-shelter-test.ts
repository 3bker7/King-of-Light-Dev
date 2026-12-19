// V3.722: hotel lodging eligibility read raw homeCubeId — a
// housing-queue applicant whose stale home id sits on a farm or a
// foreign house was excluded from temporary hotel lodging although
// every system since V3.704 calls him roofless, so the hotel never
// emptied his tent. Eligibility must read standing shelter
// (V3.704 law): standing house any slot (degraded keeps
// residents) or standing hotel.
import { createFreshGameState } from '../src/game/gameState';
import { runHousingOffice } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.722', Number(GAME_VERSION.split('.')[1]) >= 722, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = fresh.totalMonths;
const staleId = fresh.cubes[0].id;
const hotelId = fresh.cubes[1].id;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 401, birthMonth: TM - 30 * 12, householdId: 401,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, cvFiled: true,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: TM - 3,
  inCamp: true,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
// plot0 = the stale-home plot under test, plot1 = standing hotel,
// every other plot empty so no house grant can pre-empt lodging.
const cubesWith = (a: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => {
    if (i === 0) return { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a };
    if (i === 1) return { ...c, owner: 'player' as Cube['owner'], themeId: 'hotel' as Cube['themeId'], secondThemeId: null, degraded: false };
    return { ...c, themeId: null, secondThemeId: null, degraded: false };
  });
const crew = [402, 403, 404, 405, 406, 407, 408, 409].map((id) => mk({
  id, householdId: id, housingRequestMonth: null, inCamp: false, cvFiled: true,
}));
const lodged = (cit: Citizen, cubes: Cube[]) => {
  const res = runHousingOffice([cit, ...crew], cubes, TM, [], []);
  const after = res.citizens.find((c) => c.id === 401)!;
  return { granted: res.hotelGranted, hotelCubeId: after.hotelCubeId ?? null, inCamp: after.inCamp };
};

// stale home on farm: roofless, hotel must lodge him
let r = lodged(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'farm' }));
ok('stale farm home lodged in hotel', r.granted === 1 && r.hotelCubeId === hotelId && r.inCamp === false, JSON.stringify(r));
// foreign house: roofless too
r = lodged(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] }));
ok('foreign house lodged in hotel', r.granted === 1 && r.hotelCubeId === hotelId, JSON.stringify(r));
// no home at all: lodged (control)
r = lodged(mk({}), cubesWith({}));
ok('no home lodged in hotel', r.granted === 1 && r.hotelCubeId === hotelId, JSON.stringify(r));

// standing shelter controls: not lodged again. A standing house
// on plot0 may grant the house itself; either way no hotel grant.
for (const [name, cit, a] of [
  ['house', mk({ homeCubeId: staleId }), { themeId: 'house' }],
  ['second-slot house', mk({ homeCubeId: staleId }), { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', mk({ homeCubeId: staleId }), { themeId: 'house', degraded: true }],
  ['hotel', mk({ hotelCubeId: hotelId }), {}],
] as Array<[string, Citizen, Partial<Cube>]>) {
  r = lodged(cit, cubesWith(a));
  ok(`${name} not hotel-lodged`, r.granted === 0, JSON.stringify(r));
}

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3722 hotel lodging standing shelter OK');
