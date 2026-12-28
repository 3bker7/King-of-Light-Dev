// V3.731: housing capacity view classified by raw homeCubeId — a
// hotel tenant lodged by V3.722 whose stale home id sits on a farm
// or a foreign house was counted neither homeless nor a hotel
// resident, so «بلا بيت دائم X، منهم Y في فندق» undercounted the
// very tenant the panel elsewhere calls «نازل بالفندق» (V3.704
// law). A stale-home roofless citizen likewise vanished from the
// homeless/roofless counts. Classification must read standing
// shelter: standing house (any slot, degraded keeps residents) =
// housed; otherwise homeless, and a standing hotel = resident.
// The stale record itself is still declared.
import { createFreshGameState } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.731', Number(GAME_VERSION.replace('V3.', '')) >= 731, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = fresh.totalMonths;
const staleId = fresh.cubes[0].id;
const hotelId = fresh.cubes[1].id;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 401, birthMonth: TM - 30 * 12, householdId: 401,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: TM - 3,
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
const view = (cit: Citizen, cubes: Cube[]) => housingCapacityView([cit], cubes, TM);

// stale-home hotel tenant: homeless + hotel resident, stale declared
for (const [name, a] of [
  ['stale farm home', { themeId: 'farm' }],
  ['foreign house', { themeId: 'house', owner: 'neighbor' as Cube['owner'] }],
  ['empty plot', {}],
] as Array<[string, Partial<Cube>]>) {
  const v = view(mk({ homeCubeId: staleId, hotelCubeId: hotelId }), cubesWith(a));
  ok(`${name} tenant counted homeless+hotel`,
    v.housed === 0 && v.homeless === 1 && v.hotelResidents === 1 &&
    v.withoutAnyRoof === 0 && v.staleHomeRecords === 1, JSON.stringify(v));
}
// stale-home roofless: homeless + roofless, stale declared
let v = view(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'farm' }));
ok('stale farm roofless counted', v.homeless === 1 && v.hotelResidents === 0 &&
  v.withoutAnyRoof === 1 && v.staleHomeRecords === 1, JSON.stringify(v));

// controls: no home tenant / roofless
v = view(mk({ hotelCubeId: hotelId }), cubesWith({}));
ok('no-home tenant counted', v.homeless === 1 && v.hotelResidents === 1 &&
  v.staleHomeRecords === 0, JSON.stringify(v));
v = view(mk({}), cubesWith({}));
ok('no-home roofless counted', v.homeless === 1 && v.withoutAnyRoof === 1,
  JSON.stringify(v));

// standing house wins over hotel link: housed, not homeless
for (const [name, a] of [
  ['house', { themeId: 'house' }],
  ['second-slot house', { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', { themeId: 'house', degraded: true }],
] as Array<[string, Partial<Cube>]>) {
  v = view(mk({ homeCubeId: staleId, hotelCubeId: hotelId, housingRequestMonth: null }), cubesWith(a));
  ok(`${name} housed, house wins`, v.housed === 1 && v.homeless === 0 &&
    v.hotelResidents === 0 && v.staleHomeRecords === 0, JSON.stringify(v));
}
// degraded hotel: tenant roofless, not a resident
v = view(mk({ homeCubeId: staleId, hotelCubeId: hotelId }),
  cubesWith({ themeId: 'farm' }, { degraded: true }));
ok('degraded hotel tenant roofless', v.homeless === 1 && v.hotelResidents === 0 &&
  v.withoutAnyRoof === 1, JSON.stringify(v));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3731 housing capacity standing shelter OK');
