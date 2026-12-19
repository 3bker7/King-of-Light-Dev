// V3.730: stale-lodging cleanup read raw homeCubeId — a hotel
// tenant lodged by V3.722 whose stale home id sits on a farm or a
// foreign house was evicted by the cleanup at the top of every
// housing-office pass, then re-lodged in the same pass, so the
// «أسرة سكنت الفندق مؤقتًا» note repeated every month for the
// same tenant (and his place could be taken in between). Cleanup
// must read standing shelter (V3.704 law): only a standing house
// (any slot, degraded keeps residents) ends hotel lodging.
import { createFreshGameState } from '../src/game/gameState';
import { runHousingOffice } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.730', Number(GAME_VERSION.split('.')[1]) >= 730, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = fresh.totalMonths;
const staleId = fresh.cubes[0].id;
const hotelId = fresh.cubes[1].id;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 401, birthMonth: TM - 30 * 12, householdId: 401,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, cvFiled: true,
  homeCubeId: null, hotelCubeId: hotelId, housingRequestMonth: TM - 3,
  inCamp: false,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const cubesWith = (a: Partial<Cube>, hotel: Partial<Cube> = {}): Cube[] =>
  fresh.cubes.map((c, i) => {
    if (i === 0) return { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a };
    if (i === 1) return { ...c, owner: 'player' as Cube['owner'], themeId: 'hotel' as Cube['themeId'], secondThemeId: null, degraded: false, ...hotel };
    return { ...c, themeId: null, secondThemeId: null, degraded: false };
  });
const crew = [402, 403, 404, 405, 406, 407, 408, 409].map((id) => mk({
  id, householdId: id, housingRequestMonth: null, hotelCubeId: null, cvFiled: true,
}));
const run = (cit: Citizen, cubes: Cube[]) => {
  const res = runHousingOffice([cit, ...crew], cubes, TM, [], []);
  const after = res.citizens.find((c) => c.id === 401)!;
  return { granted: res.hotelGranted, hotelCubeId: after.hotelCubeId ?? null };
};

// already-lodged tenant, stale home: stays, no repeat grant/note
for (const [name, a] of [
  ['stale farm home', { themeId: 'farm' }],
  ['foreign house', { themeId: 'house', owner: 'neighbor' as Cube['owner'] }],
  ['empty plot', {}],
] as Array<[string, Partial<Cube>]>) {
  const r = run(mk({ homeCubeId: staleId }), cubesWith(a));
  ok(`${name} tenant keeps lodging, no repeat grant`, r.granted === 0 && r.hotelCubeId === hotelId, JSON.stringify(r));
}
// no home at all: stays (control)
let r = run(mk({}), cubesWith({}));
ok('no-home tenant keeps lodging', r.granted === 0 && r.hotelCubeId === hotelId, JSON.stringify(r));

// standing house ends lodging (house wins, V3.723): link cleared
for (const [name, a] of [
  ['house', { themeId: 'house' }],
  ['second-slot house', { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', { themeId: 'house', degraded: true }],
] as Array<[string, Partial<Cube>]>) {
  r = run(mk({ homeCubeId: staleId, housingRequestMonth: null }), cubesWith(a));
  ok(`${name} clears hotel link`, r.hotelCubeId === null, JSON.stringify(r));
}
// hotel gone/degraded: link cleared (control)
r = run(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'farm' }, { degraded: true }));
ok('degraded hotel clears link', r.hotelCubeId === null, JSON.stringify(r));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3730 hotel lodging cleanup standing house OK');
