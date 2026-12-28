// V3.714: citizen health housing drag read raw homeCubeId — a
// standing-hotel tenant (sheltered by V3.702-V3.713 law) took the
// -8 «بلا بيت» drag and 1.3 homeless crowding, while a stale home
// id on a plot with no house took neither.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeHealthView, formatCitizenCardHealth } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version at least V3.714', Number(GAME_VERSION.replace('V3.', '')) >= 714, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];
const mkCitizen = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: 1, hotelCubeId: null, householdId: 1, wealth: 0,
  memories: [], illness: null,
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - 360,
  ...over,
});
const mkCube = (over: any): any => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, owner: 'player', degraded: false, ...over,
});
const cubes = [
  mkCube({ id: 1, themeId: 'house' }),
  mkCube({ id: 2, themeId: 'hotel' }),
  mkCube({ id: 3, secondThemeId: 'hotel' }),
  mkCube({ id: 4, themeId: 'hotel', degraded: true }),
  mkCube({ id: 5, themeId: 'wheat_farm' }),
  mkCube({ id: 6, themeId: 'house', owner: 'rival' }),
  mkCube({ id: 7, themeId: 'house', degraded: true }),
  mkCube({ id: 8, secondThemeId: 'house' }),
];
const housed = computeHealthView(mkCitizen({}), TM, cubes).score;
const roofless = computeHealthView(mkCitizen({ homeCubeId: null }), TM, cubes).score;
ok('roofless drag is 8', housed - roofless === 8, `${housed}/${roofless}`);

const hotelTenant = mkCitizen({ homeCubeId: null, hotelCubeId: 2 });
ok('standing-hotel tenant no housing drag',
  computeHealthView(hotelTenant, TM, cubes).score === housed);
ok('second-slot hotel tenant no housing drag',
  computeHealthView(mkCitizen({ homeCubeId: null, hotelCubeId: 3 }), TM, cubes).score === housed);
ok('degraded hotel roofs nobody',
  computeHealthView(mkCitizen({ homeCubeId: null, hotelCubeId: 4 }), TM, cubes).score === roofless);
ok('stale home on farm is roofless',
  computeHealthView(mkCitizen({ homeCubeId: 5 }), TM, cubes).score === roofless);
ok('foreign house is roofless',
  computeHealthView(mkCitizen({ homeCubeId: 6 }), TM, cubes).score === roofless);
ok('degraded house keeps residents',
  computeHealthView(mkCitizen({ homeCubeId: 7 }), TM, cubes).score === housed);
ok('second-slot house housed',
  computeHealthView(mkCitizen({ homeCubeId: 8 }), TM, cubes).score === housed);
ok('card health reads standing hotel',
  formatCitizenCardHealth(hotelTenant, TM, undefined, cubes).score === housed);
ok('no drag factor named for hotel tenant',
  !computeHealthView(hotelTenant, TM, cubes).factorsAr.some((f) => f.includes('بلا بيت')));

const health = readFileSync(new URL('../src/game/health.ts', import.meta.url), 'utf8');
ok('onset crowding reads standing shelter, not raw homeCubeId',
  !health.includes('c.homeCubeId === null ? 1.3'));
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok('citizen card passes cubes to health view',
  card.includes('formatCitizenCardHealth(registryCitizen, state.totalMonths, state.prices, state.cubes)'));

console.log(fails ? `v3714 FAIL ${fails}` : 'v3714 PASS');
process.exit(fails ? 1 : 0);
