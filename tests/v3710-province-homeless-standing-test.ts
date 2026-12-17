// V3.710: province population/homeless counts read raw homeCubeId —
// a standing-hotel tenant (lodged per V3.702-V3.709) counted
// homeless in ProvincePanel, while a stale home id on a plot with
// no house (or a foreign house) hid real homelessness and put the
// citizen in that plot's province population.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeProvinces } from '../src/game/provinces';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.710', parseFloat(GAME_VERSION.slice(1)) >= 3.710, GAME_VERSION);

const base: any = createFreshGameState();
const shelterCube = base.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
const totals = (cubePatch: any, citizenPatch: any = {}) => {
  const cubes = base.cubes.map((c: any) => c.id === shelterCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : c);
  const citizens = [{
    ...base.citizens[0],
    homeCubeId: null, hotelCubeId: null, inCamp: false,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    ...citizenPatch,
  }];
  const provinces = computeProvinces({
    cubes, citizens, population: citizens.length, totalMonths: base.totalMonths,
  } as any);
  return {
    homeless: provinces.reduce((s: number, p: any) => s + p.homelessCount, 0),
    population: provinces.reduce((s: number, p: any) => s + p.population, 0),
  };
};
const both = (n: string, cubePatch: any, citizenPatch: any, homeless: number) => {
  const t = totals(cubePatch, citizenPatch);
  ok(`${n} homeless`, t.homeless === homeless, JSON.stringify(t));
  ok(`${n} population preserved`, t.population === 1, JSON.stringify(t));
};

both('roofless', { themeId: 'house' }, {}, 1);
both('standing hotel tenant', { themeId: 'hotel' }, { hotelCubeId: shelterCube.id }, 0);
both('second-slot hotel tenant', { secondThemeId: 'hotel' }, { hotelCubeId: shelterCube.id }, 0);
both('stale home id on farm', {}, { homeCubeId: shelterCube.id }, 1);
both('foreign house', { themeId: 'house', owner: 'neighbor' }, { homeCubeId: shelterCube.id }, 1);
both('degraded hotel', { themeId: 'hotel', degraded: true }, { hotelCubeId: shelterCube.id }, 1);
both('standing house', { themeId: 'house' }, { homeCubeId: shelterCube.id }, 0);
both('second-slot house', { secondThemeId: 'house' }, { homeCubeId: shelterCube.id }, 0);
both('degraded house keeps home', { themeId: 'house', degraded: true }, { homeCubeId: shelterCube.id }, 0);

console.log(fails ? `v3710 FAIL ${fails}` : 'v3710 PASS');
process.exit(fails ? 1 : 0);
