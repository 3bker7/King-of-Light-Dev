// V3.586: the land panel read only the first slot — a sea, forest
// or building in a cube's second slot was declared empty buildable
// land, while the visit terrain (V3.575) and objectives (V3.573)
// already read both slots. The land face must name what stands.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import type { ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.586', parseFloat(GAME_VERSION.slice(1)) >= 3.586, GAME_VERSION);

function viewWith(second: ThemeId | null, first: ThemeId | null = null) {
  const state = createFreshGameState(41);
  const cube = state.cubes.find((x) => x.row === 9 && x.col === 9)!;
  cube.owner = 'player';
  cube.themeId = first;
  cube.secondThemeId = second;
  cube.naturalFeature = null;
  cube.privateOwnerId = null;
  return landOwnershipPricePurchaseView(state, cube.id);
}

const sea2 = viewWith('sea');
ok('second-slot sea is resource-only', sea2.resourceOnly, sea2.buildableAr);
ok('second-slot sea face names sea/bridge', sea2.buildableAr.includes('كوبري'), sea2.buildableAr);
const forest2 = viewWith('forest');
ok('second-slot forest is resource-only', forest2.resourceOnly, forest2.buildableAr);
ok('second-slot forest face names forest', forest2.buildableAr.includes('غابة'), forest2.buildableAr);
const bakery2 = viewWith('bakery');
ok('second-slot building is not empty land',
  !bakery2.buildableAr.startsWith('أرض فاضية') && bakery2.buildableAr.includes('مبنى قائم'),
  bakery2.buildableAr);
// Controls: first slot and truly empty unchanged.
const sea1 = viewWith(null, 'sea');
ok('first-slot sea still resource-only', sea1.resourceOnly && sea1.buildableAr.includes('كوبري'), sea1.buildableAr);
const empty = viewWith(null);
ok('empty land still buildable', !empty.resourceOnly && empty.buildableAr.includes('قابلة للبناء'), empty.buildableAr);

console.log(fails ? `${fails} FAIL` : 'v3586 ok');
process.exit(fails ? 1 : 0);
