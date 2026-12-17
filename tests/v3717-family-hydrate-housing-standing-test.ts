// V3.717: hydrate family repair read raw homeCubeId — a minor
// apart from a standing-hotel parent (lodged since V3.702) was
// not re-homed, a stale home id on a plot with no house counted
// as resident and the child was moved onto it, and orphan
// sibling-guardian ranking/inheritance had the same raw read.
import { createFreshGameState } from '../src/game/gameState';
import { repairHouseholdLinksOnHydrate } from '../src/game/family';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.717', parseFloat(GAME_VERSION.slice(1)) >= 3.717, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, wealth: 50,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const plotId = fresh.cubes[0].id;
const plot2Id = fresh.cubes[1].id;
const cubesWith = (a: Partial<Cube>, b: Partial<Cube> = {}): Cube[] =>
  fresh.cubes.map((c, i) =>
    i === 0 ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a }
    : i === 1 ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...b } : c);

// (a) minor apart from hotel-lodged mother follows her lodging.
let mother = mk({ id: 301, gender: 'f', birthMonth: TM - 30, householdId: 301, hotelCubeId: plotId });
let kid = mk({ id: 302, birthMonth: TM - 7, householdId: 999, parentIds: [303, 301] });
let out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'hotel' }));
let k = out.find((c) => c.id === 302)!;
ok('minor follows hotel-lodged parent', k.householdId === 301 && k.hotelCubeId === plotId && k.homeCubeId === null,
  `hh=${k.householdId} hotel=${k.hotelCubeId} home=${k.homeCubeId}`);

// (b) stale home on farm is not resident: child not moved onto it.
mother = mk({ id: 301, gender: 'f', birthMonth: TM - 30, householdId: 301, homeCubeId: plotId });
out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'farm' }));
k = out.find((c) => c.id === 302)!;
ok('stale-home parent not resident', k.householdId === 999 && k.homeCubeId === null,
  `hh=${k.householdId} home=${k.homeCubeId}`);

// (c) foreign house is not resident either.
out = repairHouseholdLinksOnHydrate([mother, kid], TM,
  cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] }));
k = out.find((c) => c.id === 302)!;
ok('foreign-house parent not resident', k.householdId === 999);

// (d) orphan guardian: stale-home sibling (lower id) vs hotel
// sibling — hotel wins, orphan lodges there.
const sibStale = mk({ id: 305, birthMonth: TM - 22, householdId: 305, homeCubeId: plotId, parentIds: [390, 391] });
const sibHotel = mk({ id: 306, birthMonth: TM - 20, householdId: 306, hotelCubeId: plot2Id, parentIds: [390, 391] });
const orph = mk({ id: 307, birthMonth: TM - 9, householdId: 307, parentIds: [390, 391] });
out = repairHouseholdLinksOnHydrate([sibStale, sibHotel, orph], TM,
  cubesWith({ themeId: 'farm' }, { themeId: 'hotel' }));
k = out.find((c) => c.id === 307)!;
ok('hotel sibling guardian wins', k.householdId === 306, `hh=${k.householdId}`);
ok('orphan lodges in guardian hotel', k.hotelCubeId === plot2Id && k.homeCubeId === null);

// Controls: standing house parent still followed; degraded house
// keeps residents; second-slot hotel lodges; degraded hotel no.
mother = mk({ id: 301, gender: 'f', birthMonth: TM - 30, householdId: 301, homeCubeId: plotId });
out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'house' }));
k = out.find((c) => c.id === 302)!;
ok('standing-house parent followed (control)', k.householdId === 301 && k.homeCubeId === plotId);
out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'house', degraded: true }));
k = out.find((c) => c.id === 302)!;
ok('degraded-house parent followed (control)', k.householdId === 301 && k.homeCubeId === plotId);
mother = mk({ id: 301, gender: 'f', birthMonth: TM - 30, householdId: 301, hotelCubeId: plotId });
out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'garden', secondThemeId: 'hotel' }));
k = out.find((c) => c.id === 302)!;
ok('second-slot hotel parent followed (control)', k.householdId === 301 && k.hotelCubeId === plotId);
out = repairHouseholdLinksOnHydrate([mother, kid], TM, cubesWith({ themeId: 'hotel', degraded: true }));
k = out.find((c) => c.id === 302)!;
ok('degraded-hotel parent not resident', k.householdId === 999);

console.log(fails === 0 ? 'v3717 OK' : `v3717 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
