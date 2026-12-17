// V3.739: a citizen's village in movement decisions read raw
// homeCubeId — a standing-hotel tenant (sheltered since V3.704,
// lodged since V3.722 keeping a stale home record) had no village
// or the farm/foreign plot's village, so village/want/journey
// proposals judged him from a place he does not live.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { provinceOfCitizen } from '../src/game/movementDecisions';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.739', parseFloat(GAME_VERSION.slice(1)) >= 3.739, GAME_VERSION);

const fresh = createFreshGameState(21);
const base = fresh.cubes.slice(0, 6).map((c, i) => ({
  ...c, id: i + 1, owner: 'player' as const, degraded: false,
  themeId: null, secondThemeId: null,
}));
const cubes = [
  { ...base[0], themeId: 'house' as const },                 // 1 house
  { ...base[1], secondThemeId: 'house' as const, degraded: true }, // 2 degraded 2nd-slot house
  { ...base[2], themeId: 'hotel' as const },                 // 3 hotel
  { ...base[3], secondThemeId: 'hotel' as const },           // 4 2nd-slot hotel
  { ...base[4], themeId: 'hotel' as const, degraded: true }, // 5 degraded hotel
  { ...base[5], themeId: 'wheat_farm' as const },            // 6 farm
];
const provinces = [
  { id: 'home-prov', centerCubeId: 1, nameAr: 'حي البيت', cubeIds: [1, 2], landCubeIds: [1, 2], seaCubeIds: [], houseCount: 2, population: 0, staffedWorkplaces: 0, privatePlots: 0, color: '#000' },
  { id: 'hotel-prov', centerCubeId: 3, nameAr: 'حي الفندق', cubeIds: [3, 4, 5], landCubeIds: [3, 4, 5], seaCubeIds: [], houseCount: 0, population: 0, staffedWorkplaces: 0, privatePlots: 0, color: '#111' },
  { id: 'farm-prov', centerCubeId: 6, nameAr: 'حي المزرعة', cubeIds: [6], landCubeIds: [6], seaCubeIds: [], houseCount: 0, population: 0, staffedWorkplaces: 0, privatePlots: 0, color: '#222' },
];
const citizen = (homeCubeId: number | null, hotelCubeId: number | null) =>
  ({ homeCubeId, hotelCubeId }) as never;
const prov = (home: number | null, hotel: number | null) =>
  provinceOfCitizen(citizen(home, hotel), provinces as never, cubes as never)?.id ?? null;

ok('standing house is his village', prov(1, null) === 'home-prov');
ok('degraded second-slot house keeps village', prov(2, null) === 'home-prov');
ok('hotel tenant village is hotel province', prov(null, 3) === 'hotel-prov', String(prov(null, 3)));
ok('second-slot hotel tenant village', prov(null, 4) === 'hotel-prov', String(prov(null, 4)));
ok('stale farm record does not move tenant village', prov(6, 3) === 'hotel-prov', String(prov(6, 3)));
ok('stale farm record alone is no village', prov(6, null) === null, String(prov(6, null)));
ok('degraded hotel is no village', prov(null, 5) === null, String(prov(null, 5)));
ok('house beats hotel link', prov(1, 3) === 'home-prov');
ok('roofless has no village', prov(null, null) === null);

// Source wiring: movement reads pass cubes, kin gate not raw home.
const src = readFileSync(new URL('../src/game/movementDecisions.ts', import.meta.url), 'utf8');
ok('province reads standing shelter', src.includes('standingShelterCube'));
ok('callers pass ctx.cubes', (src.match(/provinceOfCitizen\([^)]*ctx\.cubes\)/g) ?? []).length >= 3);
ok('kin gate not raw homeCubeId', !src.includes('parent.homeCubeId != null'));

console.log(fails === 0 ? 'v3739 movement province standing shelter: OK' : `v3739: ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
