// V3.579: computeWageMarket counted a degraded stopped
// building's crew posts as standing seats, though its own law
// says seats are posts in standing buildings and staffing
// excludes degraded (V3.576). A stopped farm read as vacant
// posts, pushing its theme's wage factor up month after month
// for a building that hires nobody and produces nothing.
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import {
  computeWageMarket,
  evolveWagePressure,
  genesisWagePressure,
} from '../src/game/wagePressure';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.579', parseFloat(GAME_VERSION.slice(1)) >= 3.579, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const farmWorkers = THEMES.farm.workers;

// Only a degraded stopped farm: no standing seats, no vacancy.
{
  const stopped = cube({ id: 10, themeId: 'farm' as ThemeId, degraded: true });
  const market = computeWageMarket([], [stopped], 0);
  ok('degraded farm seats 0', (market.farm?.seats ?? 0) === 0, JSON.stringify(market.farm));
  ok('degraded farm vacant 0', (market.farm?.vacant ?? 0) === 0, JSON.stringify(market.farm));
  // And its wage factor never climbs on phantom scarcity.
  let st = genesisWagePressure();
  for (let m = 0; m < 3; m++) st = evolveWagePressure(st, [], [stopped], m);
  ok('degraded farm factor stays 1', (st.factors.farm ?? 1) === 1, String(st.factors.farm));
}

// Degraded + standing farm: only the standing posts count.
{
  const stopped = cube({ id: 10, themeId: 'farm' as ThemeId, degraded: true });
  const standing = cube({ id: 11, secondThemeId: 'farm' as ThemeId });
  const market = computeWageMarket([], [stopped, standing], 0);
  ok('mixed seats standing only', market.farm?.seats === farmWorkers, JSON.stringify(market.farm));
  ok('mixed vacant standing only', market.farm?.vacant === farmWorkers, JSON.stringify(market.farm));
}

// Control: two standing farms keep every post (scarcity signal intact).
{
  const a = cube({ id: 12, themeId: 'farm' as ThemeId });
  const b = cube({ id: 13, themeId: 'farm' as ThemeId });
  const market = computeWageMarket([], [a, b], 0);
  ok('control seats all standing', market.farm?.seats === farmWorkers * 2, JSON.stringify(market.farm));
}

console.log(fails ? `${fails} FAIL` : 'v3579 ok');
if (fails) process.exit(1);
