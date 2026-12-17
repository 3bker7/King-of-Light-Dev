// V3.727: grave-visit distance read raw homeCubeId — a standing-hotel
// tenant beside the cemetery got the default far factor, and a stale
// home id on a farm beside it boosted visits as if he lived there.
// Visit anchor must read standing shelter (V3.704 law).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import * as inheritance from '../src/game/inheritance';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.727', parseFloat(GAME_VERSION.slice(1)) >= 3.727, GAME_VERSION);
const anchor = (inheritance as Record<string, unknown>).graveVisitAnchorCube as
  ((cubes: Cube[], c: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>) => Cube | null) | undefined;
ok('graveVisitAnchorCube exported', typeof anchor === 'function');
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
if (anchor) {
  ok('standing house anchors', anchor([house], { homeCubeId: house.id, hotelCubeId: null })?.id === house.id);
  ok('degraded second-slot house anchors', anchor([house2], { homeCubeId: house2.id, hotelCubeId: null })?.id === house2.id);
  ok('hotel tenant anchors at hotel', anchor([hotel], { homeCubeId: null, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('second-slot hotel anchors', anchor([hotel2], { homeCubeId: null, hotelCubeId: hotel2.id })?.id === hotel2.id);
  ok('degraded hotel anchors nowhere', anchor([hotelDegraded], { homeCubeId: null, hotelCubeId: hotel.id }) === null);
  ok('stale farm home anchors nowhere', anchor([farm], { homeCubeId: farm.id, hotelCubeId: null }) === null);
  ok('foreign house anchors nowhere', anchor([foreignHouse], { homeCubeId: foreignHouse.id, hotelCubeId: null }) === null);
  ok('stale home falls back to hotel', anchor([farm, hotel], { homeCubeId: farm.id, hotelCubeId: hotel.id })?.id === hotel.id);
  ok('roofless anchors nowhere', anchor([house], { homeCubeId: null, hotelCubeId: null }) === null);
}
const src = readFileSync(new URL('../src/game/inheritance.ts', import.meta.url), 'utf8');
ok('grave visit uses standing shelter', src.includes('graveVisitAnchorCube(m.cubes, visitor)'));
ok('no raw home grave distance remains', !src.includes('visitor.homeCubeId !== null && graveCube'));
console.log(fails ? `${fails} FAIL` : 'v3727 ok');
process.exit(fails ? 1 : 0);
