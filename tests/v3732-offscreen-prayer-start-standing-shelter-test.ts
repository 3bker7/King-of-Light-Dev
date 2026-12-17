// V3.732: an off-screen prayer attendee's walk to the mosque was
// timed from raw homeCubeId — a standing-hotel tenant (sheltered
// everywhere since V3.704, lodged by V3.722 with a stale home id)
// started from the stale farm/foreign plot, or from the palace when
// he had no home id, so his walk time and attendance were measured
// from a place he does not live. The start must read standing
// shelter (V3.704 law): standing house, else standing hotel, else
// palace. Job start is unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { standingShelterCube } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.732', parseFloat(GAME_VERSION.slice(1)) >= 3.732, GAME_VERSION);

const fresh = createFreshGameState(99);
const [a, b, c] = fresh.cubes;
const mkCube = (base: Cube, extra: Partial<Cube>) => ({ ...base, ...extra }) as Cube;
const house = mkCube(a, { owner: 'player', themeId: 'house', secondThemeId: null, degraded: false });
const house2 = mkCube(a, { owner: 'player', themeId: 'farm', secondThemeId: 'house', degraded: true });
const hotel = mkCube(b, { owner: 'player', themeId: 'hotel', secondThemeId: null, degraded: false });
const hotel2 = mkCube(b, { owner: 'player', themeId: 'farm', secondThemeId: 'hotel', degraded: false });
const hotelDegraded = { ...hotel, degraded: true };
const farm = mkCube(c, { owner: 'player', themeId: 'farm', secondThemeId: null, degraded: false });
const foreignHouse = mkCube(c, { owner: 'neighbor' as Cube['owner'], themeId: 'house', secondThemeId: null, degraded: false });
type Shelter = Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>;
const start = (cubes: Cube[], cit: Shelter) => standingShelterCube(cubes, cit)?.id ?? null;

ok('standing house starts at home', start([house], { homeCubeId: house.id, hotelCubeId: null }) === house.id);
ok('degraded second-slot house starts at home', start([house2], { homeCubeId: house2.id, hotelCubeId: null }) === house2.id);
ok('hotel tenant starts at hotel', start([hotel], { homeCubeId: null, hotelCubeId: hotel.id }) === hotel.id);
ok('second-slot hotel tenant starts at hotel', start([hotel2], { homeCubeId: null, hotelCubeId: hotel2.id }) === hotel2.id);
ok('degraded hotel is no start (palace)', start([hotelDegraded], { homeCubeId: null, hotelCubeId: hotel.id }) === null);
ok('stale farm home is no start (palace)', start([farm], { homeCubeId: farm.id, hotelCubeId: null }) === null);
ok('foreign house is no start (palace)', start([foreignHouse], { homeCubeId: foreignHouse.id, hotelCubeId: null }) === null);
ok('stale home falls back to hotel', start([farm, hotel], { homeCubeId: farm.id, hotelCubeId: hotel.id }) === hotel.id);
ok('standing house beats hotel link', start([house, hotel], { homeCubeId: house.id, hotelCubeId: hotel.id }) === house.id);
ok('roofless has no start (palace)', start([house], { homeCubeId: null, hotelCubeId: null }) === null);

// Wiring: the off-screen prayer dispatch must use standing shelter,
// never the raw home id.
const src = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('offscreen prayer start reads standing shelter',
  src.includes('standingShelterCube(this.lastCubes, cit)'));
ok('no raw cit.homeCubeId start remains', !src.includes('cit.homeCubeId'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3732 offscreen prayer start standing shelter OK');
