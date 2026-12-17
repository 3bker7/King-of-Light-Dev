// V3.728: the visible agent's home spot read raw homeCubeId only —
// a standing-hotel tenant (and any roofless citizen) was assigned a
// stranger's house by roster index and walked/slept there. Visual
// home must read standing shelter (V3.704 law): standing house,
// else standing hotel, else no house at all (palace fallback).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import * as houses from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.728', parseFloat(GAME_VERSION.slice(1)) >= 3.728, GAME_VERSION);
const shelter = (houses as Record<string, unknown>).standingShelterCube as
  ((cubes: Cube[], c: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>) => Cube | null) | undefined;
ok('standingShelterCube exported', typeof shelter === 'function');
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
if (shelter) {
  ok('standing house is home', shelter([house], { homeCubeId: house.id, hotelCubeId: null })?.id === house.id);
  ok('degraded second-slot house is home', shelter([house2], { homeCubeId: house2.id, hotelCubeId: null })?.id === house2.id);
  ok('hotel tenant homes at hotel', shelter([hotel], { homeCubeId: null, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('second-slot hotel is home', shelter([hotel2], { homeCubeId: null, hotelCubeId: hotel2.id })?.id === hotel2.id);
  ok('degraded hotel is no home', shelter([hotelDegraded], { homeCubeId: null, hotelCubeId: hotel.id }) === null);
  ok('stale farm home is no home', shelter([farm], { homeCubeId: farm.id, hotelCubeId: null }) === null);
  ok('foreign house is no home', shelter([foreignHouse], { homeCubeId: foreignHouse.id, hotelCubeId: null }) === null);
  ok('stale home falls back to hotel', shelter([farm, hotel], { homeCubeId: farm.id, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('standing house beats hotel link', shelter([house, hotel], { homeCubeId: house.id, hotelCubeId: hotel.id })?.id === house.id);
  ok('roofless has no home', shelter([house], { homeCubeId: null, hotelCubeId: null }) === null);
}
const src = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('visual home uses standing shelter', src.includes('standingShelterCube(cubes, spec.citizen)'));
ok('no stranger-house roster fallback remains', !src.includes('this.houseSpots[i % this.houseSpots.length]'));
console.log(fails ? `${fails} FAIL` : 'v3728 ok');
process.exit(fails ? 1 : 0);
