// V3.726: camp-exit walk read raw homeCubeId — a camp resident
// lodged in a standing hotel vanished instead of walking there,
// and a stale home id on a farm walked him to the farm as if it
// were his house. Exit destination must read standing shelter.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import * as arrivalCamp from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.726', parseFloat(GAME_VERSION.slice(1)) >= 3.726, GAME_VERSION);
const exit = (arrivalCamp as Record<string, unknown>).campExitShelterCube as
  ((cubes: Cube[], c: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>) => Cube | null) | undefined;
ok('campExitShelterCube exported', typeof exit === 'function');
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const [a, b, c] = fresh.cubes;
const mkCube = (base: Cube, extra: Partial<Cube>) => ({ ...base, ...extra }) as Cube;
const house = mkCube(a, { owner: 'player', themeId: 'house', secondThemeId: null, degraded: false });
const house2 = mkCube(a, { owner: 'player', themeId: 'farm', secondThemeId: 'house', degraded: true });
const hotel = mkCube(b, { owner: 'player', themeId: 'hotel', secondThemeId: null, degraded: false });
const hotel2 = mkCube(b, { owner: 'player', themeId: 'farm', secondThemeId: 'hotel', degraded: false });
const hotelDegraded = { ...hotel, degraded: true };
const farm = mkCube(c, { owner: 'player', themeId: 'farm', secondThemeId: null, degraded: false });
const foreignHouse = mkCube(c, { owner: 'foreign' as Cube['owner'], themeId: 'house', secondThemeId: null, degraded: false });
if (exit) {
  ok('standing house is exit', exit([house], { homeCubeId: house.id, hotelCubeId: null })?.id === house.id);
  ok('degraded second-slot house is exit', exit([house2], { homeCubeId: house2.id, hotelCubeId: null })?.id === house2.id);
  ok('hotel tenant walks to hotel', exit([hotel], { homeCubeId: null, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('second-slot hotel is exit', exit([hotel2], { homeCubeId: null, hotelCubeId: hotel2.id })?.id === hotel2.id);
  ok('degraded hotel is no exit', exit([hotelDegraded], { homeCubeId: null, hotelCubeId: hotel.id }) === null);
  ok('stale farm home is no exit', exit([farm], { homeCubeId: farm.id, hotelCubeId: null }) === null);
  ok('foreign house is no exit', exit([foreignHouse], { homeCubeId: foreignHouse.id, hotelCubeId: null }) === null);
  ok('stale home falls back to hotel', exit([farm, hotel], { homeCubeId: farm.id, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('roofless has no exit', exit([house], { homeCubeId: null, hotelCubeId: null }) === null);
}
const agents = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('camp exit uses standing shelter', agents.includes('campExitShelterTarget(cubes, cit)'));
ok('no raw home camp walk remains', !agents.includes('cit.homeCubeId !== null'));
console.log(fails ? `${fails} FAIL` : 'v3726 ok');
process.exit(fails ? 1 : 0);
