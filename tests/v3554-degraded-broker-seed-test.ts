// V3.554 — a degraded (stopped) shop/grand market still counted
// as the standing seed broker, blocking the wheat farm's
// saved-seed fallback although the stopped shop sells nothing
// (foodChannel excludes degraded points of sale). The farm
// stalled on no_seeds with saved wheat in its own store.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import * as chains from '../src/game/chains';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.554', Number(GAME_VERSION.split('.')[1]) >= 554, GAME_VERSION);

const src = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
ok('broker definition excludes degraded',
  /hasStandingBroker[\s\S]{0,400}!c\.degraded/.test(src));
ok('tick reads standing-broker definition',
  src.includes('hasBrokerOnce = hasStandingBroker(cubes, staffing.staffedSlots)'));
ok('panel status passes hasBroker like the tick',
  /getChainOperatingConditions\(\{[^}]*hasBroker: hasStandingBroker\(cubes, staffedSlots\)/.test(src));

const base = createFreshGameState();
const withTheme = (themeId: string, degraded: boolean) =>
  base.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: themeId as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined });
const hasStandingBroker = (chains as Record<string, unknown>).hasStandingBroker as
  ((cubes: unknown) => boolean) | undefined;
ok('hasStandingBroker exported', typeof hasStandingBroker === 'function');
if (hasStandingBroker) {
  ok('degraded shop is not a broker', !hasStandingBroker(withTheme('shop', true)));
  ok('degraded grand market is not a broker', !hasStandingBroker(withTheme('grand_market', true)));
  ok('standing shop is a broker', hasStandingBroker(withTheme('shop', false)));
  ok('standing grand market is a broker', hasStandingBroker(withTheme('grand_market', false)));
}

console.log(fails ? `${fails} FAIL` : 'v3554 ok');
process.exit(fails ? 1 : 0);
