// V3.719: citizen spending destination anchor read raw homeCubeId —
// a standing-hotel tenant (sheltered, V3.704) anchored nowhere, so
// nearest-shop/leisure distance was 0 for every place; a stale home
// id on a farm/foreign plot anchored his shopping there. Anchor
// must read standing shelter (house any slot; standing hotel).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spendingAnchorCube } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.719', parseFloat(GAME_VERSION.slice(1)) >= 3.719, GAME_VERSION);

const cube = (id: number, themeId: string | null, extra: Partial<Cube> = {}): Cube =>
  ({ id, row: id, col: 0, owner: 'player', themeId, ...extra } as Cube);
const cubes = [
  cube(1, 'house'),
  cube(2, 'farm', { secondThemeId: 'house' } as Partial<Cube>),
  cube(3, 'hotel'),
  cube(4, 'shop', { secondThemeId: 'hotel' } as Partial<Cube>),
  cube(5, 'hotel', { degraded: true }),
  cube(6, 'farm'),
  cube(7, 'house', { owner: 'neighbor' } as Partial<Cube>),
  cube(8, 'house', { degraded: true }),
];
const cit = (homeCubeId: number | null, hotelCubeId: number | null = null) =>
  ({ homeCubeId, hotelCubeId } as Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>);
const byId = new Map(cubes.map((c) => [c.id, c]));

ok('standing house anchors', spendingAnchorCube(cit(1), byId)?.id === 1);
ok('second-slot house anchors', spendingAnchorCube(cit(2), byId)?.id === 2);
ok('degraded house resident keeps anchor', spendingAnchorCube(cit(8), byId)?.id === 8);
ok('hotel tenant anchors at hotel', spendingAnchorCube(cit(null, 3), byId)?.id === 3);
ok('second-slot hotel anchors', spendingAnchorCube(cit(null, 4), byId)?.id === 4);
ok('degraded hotel anchors nowhere', spendingAnchorCube(cit(null, 5), byId) === undefined);
ok('stale farm home anchors nowhere', spendingAnchorCube(cit(6), byId) === undefined);
ok('foreign house anchors nowhere', spendingAnchorCube(cit(7), byId) === undefined);
ok('stale home falls back to standing hotel', spendingAnchorCube(cit(6, 3), byId)?.id === 3);
ok('roofless anchors nowhere', spendingAnchorCube(cit(null), byId) === undefined);

// No raw home read remains in the spending destination paths.
const src = readFileSync(fileURLToPath(new URL('../src/game/spending.ts', import.meta.url)), 'utf8');
ok('no raw homeCubeId anchor read', !/cubeByIdForFood\.get\([^)]*homeCubeId/.test(src));

console.log(fails === 0 ? 'v3719 OK' : `v3719 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
