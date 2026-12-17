// V3.597: the istisna pledge search read only the first slot, so a
// building in a cube's second slot was invisible as a pledge, a
// two-building cube was valued at one building although default
// sale sells the whole cube, and a cemetery in the second slot did
// not exclude the cube although graves are never sold. The bank's
// collateral law (V3.357) already values EACH building, both slots.
import { createFreshGameState } from '../src/game/gameState';
import {
  buildingMarketValue,
  findIstisnaPledgeCandidate,
} from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.597', parseFloat(GAME_VERSION.slice(1)) >= 3.597, GAME_VERSION);

function kingdom(themeId: ThemeId | null, secondThemeId: ThemeId | null): GameState {
  const s = createFreshGameState(42);
  const target = s.cubes.find(
    (c) => c.owner === 'player' && c.themeId !== 'palace'
  )!;
  return {
    ...s,
    cubes: s.cubes.map((c) =>
      c.owner !== 'player' || c.themeId === 'palace'
        ? c
        : {
            ...c,
            themeId: c.id === target.id ? themeId : null,
            secondThemeId: c.id === target.id ? secondThemeId : null,
            privateOwnerId: null,
            collateralLoanId: null,
          }
    ),
  };
}

const market = buildingMarketValue('grand_market');
const bakery = buildingMarketValue('bakery');

const secondOnly = findIstisnaPledgeCandidate(kingdom(null, 'grand_market'));
ok('second-slot building is a pledge candidate',
  secondOnly !== null && secondOnly.value === market,
  JSON.stringify(secondOnly));

const both = findIstisnaPledgeCandidate(kingdom('grand_market', 'bakery'));
ok('two-building cube valued at both buildings',
  both !== null && both.value === market + bakery,
  `${both?.value} vs ${market + bakery}`);

const graves = findIstisnaPledgeCandidate(kingdom('grand_market', 'cemetery'));
ok('second-slot cemetery excludes the cube', graves === null,
  JSON.stringify(graves));

const control = findIstisnaPledgeCandidate(kingdom('grand_market', null));
ok('first-slot building still candidate (control)',
  control !== null && control.value === market, JSON.stringify(control));

console.log(fails ? `${fails} FAIL` : 'v3597 ok');
process.exit(fails ? 1 : 0);
