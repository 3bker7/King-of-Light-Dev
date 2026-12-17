// V3.725: investment land target tie-break measured distance from
// raw homeCubeId — a standing-hotel tenant (sheltered, V3.704)
// anchored at the palace, and a stale home id on a farm/foreign
// plot anchored there though roofless. Anchor must read standing
// shelter.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import * as privateLand from '../src/game/privateLand';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.725', parseFloat(GAME_VERSION.slice(1)) >= 3.725, GAME_VERSION);
const anchor = (privateLand as Record<string, unknown>).investmentAnchorCube as
  ((cubes: Cube[], c: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>) => Cube | null) | undefined;
ok('investmentAnchorCube exported', typeof anchor === 'function');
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
const src = readFileSync(new URL('../src/game/privateLand.ts', import.meta.url), 'utf8');
ok('target tie-break uses anchor', src.includes('investmentAnchorCube(input.cubes, c)'));
ok('no raw home anchor remains', !src.includes('input.cubes[c.homeCubeId]'));
console.log(fails ? `${fails} FAIL` : 'v3725 ok');
process.exit(fails ? 1 : 0);
