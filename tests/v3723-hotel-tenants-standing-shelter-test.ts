// V3.723: hotel panel tenants read raw homeCubeId — since V3.722
// the housing office lodges a queue applicant whose stale home id
// sits on a farm/foreign plot, setting hotelCubeId while the stale
// homeCubeId stays. hotelTenantsView then excluded him
// (homeCubeId !== null), so the panel said zero tenants although
// he is lodged there. Tenancy must read standing shelter (V3.704
// law): a standing house (any slot, degraded keeps residents)
// wins over the hotel link; a stale home id does not hide a tenant.
import { createFreshGameState } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.723', parseFloat(GAME_VERSION.slice(1)) >= 3.723, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = fresh.totalMonths;
const staleId = fresh.cubes[0].id;
const hotelId = fresh.cubes[1].id;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 401, name: 'نزيل الفندق', birthMonth: TM - 30 * 12,
  householdId: 401, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: hotelId, housingRequestMonth: TM - 3,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const cubesWith = (a: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => {
    if (i === 0) return { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a };
    if (i === 1) return { ...c, owner: 'player' as Cube['owner'], themeId: 'hotel' as Cube['themeId'], secondThemeId: null, degraded: false };
    return { ...c, themeId: null, secondThemeId: null, degraded: false };
  });
// V3.1360: tenants list only under a staffed hotel — crew pool.
const crew = [402, 403, 404, 405, 406, 407].map((id) =>
  mk({ id, name: 'طاقم', hotelCubeId: null, cvFiled: true }));
const view = (cit: Citizen, cubes: Cube[]) =>
  hotelTenantsView({ citizens: [cit, ...crew], hotelGuests: [], cubes }, hotelId);

// stale home on farm: lodged tenant must show
let v = view(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'farm' }));
ok('stale farm home tenant shows', v.count === 1 && v.tenants[0]?.citizenId === 401, JSON.stringify(v));
// foreign house: tenant shows too
v = view(mk({ homeCubeId: staleId }), cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] }));
ok('foreign house tenant shows', v.count === 1, JSON.stringify(v));
// no home: tenant (control)
v = view(mk({}), cubesWith({}));
ok('no home tenant shows', v.count === 1, JSON.stringify(v));

// standing house wins over hotel link: not a tenant
for (const [name, a] of [
  ['house', { themeId: 'house' }],
  ['second-slot house', { themeId: 'farm', secondThemeId: 'house' }],
  ['degraded house', { themeId: 'house', degraded: true }],
] as Array<[string, Partial<Cube>]>) {
  v = view(mk({ homeCubeId: staleId }), cubesWith(a));
  ok(`${name} resident not tenant`, v.count === 0, JSON.stringify(v));
}
// no hotel link: not a tenant (control)
v = view(mk({ hotelCubeId: null, homeCubeId: staleId }), cubesWith({ themeId: 'farm' }));
ok('no hotel link not tenant', v.count === 0, JSON.stringify(v));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3723 hotel tenants standing shelter OK');
