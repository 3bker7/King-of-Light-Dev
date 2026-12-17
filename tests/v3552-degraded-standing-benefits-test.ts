// V3.552 — a degraded (unpaid-upkeep, stopped) building still
// granted standing benefits through hasThemeBuilt: entertainment
// bonus (theater/cafe/restaurant/shop), trade-office buy discount,
// grand-market sell bonus and school stat gains. Mosque, well and
// clinic already excluded degraded with explicit comments
// (V3.273/V3.17); the shared definition must match.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { hasThemeBuilt, getEntertainmentBreakdown } from '../src/game/people';
import { getEffectiveBuyPrice, getSellPrice } from '../src/game/economy';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.552', parseFloat(GAME_VERSION.slice(1)) >= 3.552, GAME_VERSION);

const s = createFreshGameState();
const withTheme = (themeId: string, degraded: boolean) =>
  s.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: themeId as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined });

ok('standing theater counts', hasThemeBuilt(withTheme('theater', false), 'theater'));
ok('degraded theater does not count', !hasThemeBuilt(withTheme('theater', true), 'theater'));
ok('degraded school does not count', !hasThemeBuilt(withTheme('school', true), 'school'));

const entStanding = getEntertainmentBreakdown(withTheme('theater', false), s.warehouse);
const entDegraded = getEntertainmentBreakdown(withTheme('theater', true), s.warehouse);
ok('degraded theater grants no entertainment', entDegraded.score < entStanding.score,
  `${entDegraded.score} vs ${entStanding.score}`);

const buyStanding = getEffectiveBuyPrice(100, withTheme('trade_office', false));
const buyDegraded = getEffectiveBuyPrice(100, withTheme('trade_office', true));
ok('degraded trade office grants no discount', buyDegraded > buyStanding,
  `${buyDegraded} vs ${buyStanding}`);

const sellStanding = getSellPrice(100, withTheme('grand_market', false));
const sellDegraded = getSellPrice(100, withTheme('grand_market', true));
ok('degraded grand market grants no bonus', sellDegraded < sellStanding,
  `${sellDegraded} vs ${sellStanding}`);

console.log(fails ? `${fails} FAIL` : 'v3552 ok');
process.exit(fails ? 1 : 0);
