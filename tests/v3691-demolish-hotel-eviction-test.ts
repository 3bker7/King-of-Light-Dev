// V3.691: demolishing the last hotel unit on a plot left lodged
// families' hotelCubeId pointing at a cube with no hotel until the
// monthly housing-office pass — personal satisfaction still read
// them roofed (housing 50) meanwhile. Eviction is immediate now:
// hotel link cleared, housing request kept. Same law as V3.690.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenSatisfactionView } from '../src/game/needs';
import { hotelTenantsView } from '../src/game/hotelView';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.691', parseFloat(GAME_VERSION.slice(1)) >= 3.691, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const TM = fresh.totalMonths;
const mk = (id: number, patch: any) => ({
  ...fresh.citizens[0], id, spouseId: null, parentIds: null,
  homeCubeId: null, hotelCubeId: plot.id, housingRequestMonth: TM - 2,
  householdId: 900, inCamp: false, ...patch,
});
const husband = mk(901, { spouseId: 902, birthMonth: TM - 30 });
const wife = mk(902, { spouseId: 901, birthMonth: TM - 28 });
const child = mk(903, { birthMonth: TM - 8, parentIds: [901, 902] });
let st: any = {
  ...fresh, toasts: [],
  // V3.1360: tenants list only under a staffed hotel.
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId: 'hotel', secondThemeId: null, degraded: false }
    : { ...c, themeId: null, secondThemeId: null }),
  citizens: fresh.citizens.map((c: any) => ({ ...c, birthMonth: TM - 30 * 12, cvFiled: true, jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null, homeCubeId: null, hotelCubeId: null }))
    .concat([husband, wife, child]),
  population: fresh.citizens.length + 3,
};
ok('tenants lodged before demolish', hotelTenantsView(st, plot.id).count === 3);
st = act(st, { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
const byId = (id: number) => st.citizens.find((c: any) => c.id === id);
ok('hotel demolished', st.cubes[plot.id].themeId !== 'hotel'
  && st.cubes[plot.id].secondThemeId !== 'hotel',
  JSON.stringify(st.toasts.map((t: any) => t.message)));
ok('husband hotel link cleared immediately', byId(901).hotelCubeId === null, String(byId(901).hotelCubeId));
ok('wife hotel link cleared immediately', byId(902).hotelCubeId === null, String(byId(902).hotelCubeId));
ok('child hotel link cleared immediately', byId(903).hotelCubeId === null, String(byId(903).hotelCubeId));
ok('housing request kept', byId(901).housingRequestMonth === TM - 2
  && byId(902).housingRequestMonth === TM - 2);
ok('no tenants on demolished plot', hotelTenantsView(st, plot.id).count === 0,
  String(hotelTenantsView(st, plot.id).count));
ok('personal housing score roofless',
  citizenSatisfactionView(byId(901), st).housingScore === 0,
  String(citizenSatisfactionView(byId(901), st).housingScore));

// Control: demolishing a non-hotel building clears nobody's lodging.
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm');
let st2: any = {
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId: 'hotel', secondThemeId: null, degraded: false } : c),
  citizens: fresh.citizens.map((c: any) => ({ ...c, homeCubeId: null, hotelCubeId: null }))
    .concat([mk(901, { birthMonth: TM - 30 })]),
};
st2 = act(st2, { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
ok('farm demolish keeps lodging',
  st2.citizens.find((c: any) => c.id === 901).hotelCubeId === plot.id);

// Control: one of two hotel units demolished — hotel remains, lodging stays.
const twoHotel: any = {
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId: 'hotel', secondThemeId: 'hotel', degraded: false } : c),
  citizens: fresh.citizens.map((c: any) => ({ ...c, homeCubeId: null, hotelCubeId: null }))
    .concat([mk(901, { birthMonth: TM - 30 })]),
};
const st3 = act(twoHotel, { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('second hotel unit demolished, lodging stays',
  st3.citizens.find((c: any) => c.id === 901).hotelCubeId === plot.id
  && st3.cubes[plot.id].themeId === 'hotel');

console.log(fails ? `${fails} FAIL` : 'v3691 ok');
if (fails) process.exit(1);
