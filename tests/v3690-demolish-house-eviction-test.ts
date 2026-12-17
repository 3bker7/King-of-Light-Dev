// V3.690: demolishing the last house unit on a plot left every
// resident's homeCubeId pointing at a cube with no house until the
// monthly aging pass — registry/dashboard/people-filter/advisor
// all read them housed meanwhile. Eviction is immediate now:
// home cleared, housing request filed (one per couple, age 15+).
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { populationDashboard } from '../src/game/hudDetails';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.690', parseFloat(GAME_VERSION.slice(1)) >= 3.690, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const house = fresh.cubes.find((c: any) => c.themeId === 'house' && !c.secondThemeId)
  ?? fresh.cubes.find((c: any) => c.themeId === 'house');
ok('founding house present', !!house);

// Seat a married couple + child in that house, nobody else housed there.
const TM = fresh.totalMonths;
const mk = (id: number, patch: any) => ({
  ...fresh.citizens[0], id, spouseId: null, parentIds: null,
  homeCubeId: house.id, hotelCubeId: null, housingRequestMonth: null,
  householdId: 900, inCamp: false, ...patch,
});
const husband = mk(901, { spouseId: 902, birthMonth: TM - 30 });
const wife = mk(902, { spouseId: 901, birthMonth: TM - 28 });
const child = mk(903, { birthMonth: TM - 8, parentIds: [901, 902] });
const elsewhere = mk(904, { birthMonth: TM - 40, homeCubeId: null, householdId: 901 });
let st: any = {
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === house.id
    ? { ...c, themeId: 'house', secondThemeId: null } : c),
  citizens: fresh.citizens.map((c: any) => ({ ...c, homeCubeId: null }))
    .concat([husband, wife, child, elsewhere]),
  population: fresh.citizens.length + 4,
};
st = act(st, { type: 'DEMOLISH_THEME', cubeId: house.id, slot: 0 });
const byId = (id: number) => st.citizens.find((c: any) => c.id === id);
ok('house demolished', st.cubes[house.id].themeId !== 'house'
  && st.cubes[house.id].secondThemeId !== 'house',
  JSON.stringify({ cube: st.cubes[house.id], toasts: st.toasts.map((t: any) => t.message) }));
ok('husband evicted immediately', byId(901).homeCubeId === null, String(byId(901).homeCubeId));
ok('wife evicted immediately', byId(902).homeCubeId === null, String(byId(902).homeCubeId));
ok('child evicted immediately', byId(903).homeCubeId === null, String(byId(903).homeCubeId));
ok('one housing request for the couple',
  (byId(901).housingRequestMonth === TM) !== (byId(902).housingRequestMonth === TM),
  `${byId(901).housingRequestMonth}/${byId(902).housingRequestMonth} vs ${TM}`);
ok('child files no request', byId(903).housingRequestMonth === null);
const dash = populationDashboard(st);
const homelessStat = dash.stats.find((s: any) => s.id === 'homeless');
ok('dashboard counts evicted homeless',
  !!homelessStat && homelessStat.value >= 3, String(homelessStat?.value));

// Control: demolishing a non-house building evicts nobody.
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm');
let st2: any = {
  ...fresh, toasts: [],
  citizens: fresh.citizens.map((c: any) => ({ ...c, homeCubeId: null }))
    .concat([mk(901, { spouseId: 902, birthMonth: TM - 30 }),
             mk(902, { spouseId: 901, birthMonth: TM - 28 })]),
};
st2 = act(st2, { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
ok('farm demolish keeps residents housed',
  st2.citizens.find((c: any) => c.id === 901).homeCubeId === house.id);

// Control: one of two house units demolished — house remains, no eviction.
const twoHouse: any = {
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === house.id
    ? { ...c, themeId: 'house', secondThemeId: 'house' } : c),
  citizens: fresh.citizens.map((c: any) => ({ ...c, homeCubeId: null }))
    .concat([mk(901, { birthMonth: TM - 30 })]),
};
const st3 = act(twoHouse, { type: 'DEMOLISH_THEME', cubeId: house.id, slot: 1 });
ok('second house unit demolished, residents stay',
  st3.citizens.find((c: any) => c.id === 901).homeCubeId === house.id
  && st3.cubes[house.id].themeId === 'house');

console.log(fails ? `${fails} FAIL` : 'v3690 ok');
if (fails) process.exit(1);
