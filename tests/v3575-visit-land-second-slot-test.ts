// V3.575: published visit land masks read slot 0 for sea and only
// naturalFeature for forest. A sea built in a cube's second slot and
// a built forest (either slot) never reached the visitor's terrain,
// although their building cells were published — visit must show his
// real land (V3.45), never invent or drop it.
import { GAME_VERSION } from '../src/game/updateGuard';
import { buildKingdomShape } from '../src/game/kingdomShape';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.575', parseFloat(GAME_VERSION.slice(1)) >= 3.575, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null,
    ...patch,
  } as Cube;
}

const shape = buildKingdomShape([
  cube({ id: 1, row: 1, col: 2, themeId: 'garden' as ThemeId, secondThemeId: 'sea' as ThemeId }),
  cube({ id: 2, row: 3, col: 4, themeId: 'forest' as ThemeId }),
  cube({ id: 3, row: 5, col: 6, themeId: 'house' as ThemeId, secondThemeId: 'forest' as ThemeId }),
  cube({ id: 4, row: 7, col: 8, themeId: 'sea' as ThemeId }),
  cube({ id: 5, row: 9, col: 10, owner: 'neutral', naturalFeature: 'forest' }),
  cube({ id: 6, row: 2, col: 3, themeId: 'house' as ThemeId }),
], 1_767_225_600_000);

const sea = shape.land!.sea;
const forest = shape.land!.forest;
ok('second-slot sea published', (sea[1] & (1 << 2)) !== 0, JSON.stringify(sea));
ok('built forest published', (forest[3] & (1 << 4)) !== 0, JSON.stringify(forest));
ok('second-slot forest published', (forest[5] & (1 << 6)) !== 0, JSON.stringify(forest));
// Controls: slot-0 sea and natural forest already published; house neither.
ok('slot-0 sea still published', (sea[7] & (1 << 8)) !== 0);
ok('natural forest still published', (forest[9] & (1 << 10)) !== 0);
ok('house is not sea or forest',
  (sea[2] & (1 << 3)) === 0 && (forest[2] & (1 << 3)) === 0);

console.log(fails ? `${fails} FAIL` : 'v3575 ok');
if (fails) process.exit(1);
