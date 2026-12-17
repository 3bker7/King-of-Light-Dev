// V3.711: roofs mission («سقف فوق رأس الجميع») homeless count read
// raw homeCubeId in both wirings (daily tick + absence) — a
// standing-hotel tenant (lodged per V3.702-V3.710) counted homeless
// and reset the mission window, while a stale home id on a plot
// with no house (or a foreign house) hid real homelessness.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { countHomelessResidents } from '../src/game/scenarioMissions';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.711', parseFloat(GAME_VERSION.slice(1)) >= 3.711, GAME_VERSION);

const base: any = createFreshGameState();
const shelterCube = base.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
const count = (cubePatch: any, citizenPatch: any = {}) => {
  const cubes = base.cubes.map((c: any) => c.id === shelterCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : c);
  const citizens = [{
    ...base.citizens[0],
    homeCubeId: null, hotelCubeId: null, inCamp: false,
    ...citizenPatch,
  }];
  return countHomelessResidents(citizens as any, cubes as any);
};
const eq = (n: string, got: number, want: number) =>
  ok(n, got === want, `got ${got} want ${want}`);

eq('roofless counted', count({ themeId: 'house' }), 1);
eq('standing hotel tenant lodged', count({ themeId: 'hotel' }, { hotelCubeId: shelterCube.id }), 0);
eq('second-slot hotel tenant lodged', count({ secondThemeId: 'hotel' }, { hotelCubeId: shelterCube.id }), 0);
eq('stale home id on farm counted', count({}, { homeCubeId: shelterCube.id }), 1);
eq('foreign house counted', count({ themeId: 'house', owner: 'neighbor' }, { homeCubeId: shelterCube.id }), 1);
eq('degraded hotel counted', count({ themeId: 'hotel', degraded: true }, { hotelCubeId: shelterCube.id }), 1);
eq('standing house lodged', count({ themeId: 'house' }, { homeCubeId: shelterCube.id }), 0);
eq('second-slot house lodged', count({ secondThemeId: 'house' }, { homeCubeId: shelterCube.id }), 0);
eq('degraded house keeps home', count({ themeId: 'house', degraded: true }, { homeCubeId: shelterCube.id }), 0);
eq('arrival camp excluded', count({}, { inCamp: true }), 0);

for (const f of ['src/game/gameState.ts', 'src/game/save.ts']) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  ok(`${f} uses standing count`, src.includes('countHomelessResidents(nextCitizens, nextCubes)'));
  ok(`${f} no raw homeless loop`, !src.includes('c.homeCubeId == null && !c.inCamp'));
}

console.log(fails ? `v3711 FAIL ${fails}` : 'v3711 PASS');
process.exit(fails ? 1 : 0);
