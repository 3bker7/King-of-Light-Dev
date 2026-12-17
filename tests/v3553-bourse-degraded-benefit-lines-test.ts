// V3.553 — bourse panel claimed a degraded (stopped) trade
// office / grand market still lowered/raised prices, while the
// price engine (V3.552 hasThemeBuilt) grants no benefit.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { boursePriceDealSourceView } from '../src/game/bourseView';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.553', parseFloat(GAME_VERSION.slice(1)) >= 3.553, GAME_VERSION);

const base = createFreshGameState();
const withTheme = (themeId: string, degraded: boolean) => ({
  ...base,
  cubes: base.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: themeId as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
});

const officeDegraded = boursePriceDealSourceView(withTheme('trade_office', true) as never);
ok('degraded office not counted working', !officeDegraded.hasTradeOffice);
ok('degraded office line names stop, not active discount',
  officeDegraded.linesAr.some((l) => l.includes('مكتب التجارة') && l.includes('متوقف')),
  officeDegraded.linesAr.filter((l) => l.includes('مكتب')).join(' | '));

const marketDegraded = boursePriceDealSourceView(withTheme('grand_market', true) as never);
ok('degraded market not counted working', !marketDegraded.hasGrandMarket);
ok('degraded market line names stop, not active bonus',
  marketDegraded.linesAr.some((l) => l.includes('سوق المدينة') && l.includes('متوقف')),
  marketDegraded.linesAr.filter((l) => l.includes('سوق المدينة')).join(' | '));

const officeStanding = boursePriceDealSourceView(withTheme('trade_office', false) as never);
ok('standing office still counted', officeStanding.hasTradeOffice);
const marketStanding = boursePriceDealSourceView(withTheme('grand_market', false) as never);
ok('standing market still counted', marketStanding.hasGrandMarket);

console.log(fails ? `${fails} FAIL` : 'v3553 ok');
process.exit(fails ? 1 : 0);
