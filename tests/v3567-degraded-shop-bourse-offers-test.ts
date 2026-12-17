// V3.567: the bourse house view counted a degraded
// (maintenance-stopped) shop's shelf as standing sell offers and
// its shelf deficit as standing buy requests, although a stopped
// shop sells nothing (spending/foodChannel exclude it) and buys
// nothing (brokerSlots exclude it, V3.562). Offers/requests now
// read standing shops only.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { deriveStorageFacilities } from '../src/game/storageDistribution';
import { bourseHouseView } from '../src/game/houses';
import { makeSlotKey } from '../src/game/production';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.567', parseFloat(GAME_VERSION.slice(1)) >= 3.567, GAME_VERSION);

function run(shopDegraded: boolean) {
  const state = createFreshGameState(1_000_000);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const shop = state.cubes.find((x) => x.row === 9 && x.col === 9)!;
  shop.owner = 'player'; shop.themeId = 'shop' as never; shop.secondThemeId = null; shop.builtAt = 1;
  shop.degraded = shopDegraded;
  const stores = { [makeSlotKey(shop.id, 0)]: { wheat: 10 } as never };
  const facilities = deriveStorageFacilities(state.cubes, stores, makeSlotKey);
  return bourseHouseView({
    resource: 'wheat' as never,
    priceSilver: 10,
    previousPriceSilver: 10,
    receipts: undefined,
    facilities,
    cashSilverOf: () => 100000,
    dailyBought: 0,
    dailySold: 0,
    livePressure: 0,
    marketStoryAr: null,
  });
}

const degraded = run(true);
ok('degraded shop shelf is no sell offer', degraded.offersQty === 0, degraded.offersAr);
ok('degraded shop deficit is no buy request', degraded.requestsQty === 0, degraded.requestsAr);
const standing = run(false);
ok('standing shop shelf still offers', standing.offersQty === 10, standing.offersAr);

if (fails) { console.log(`${fails} FAILURES`); process.exit(1); }
console.log('v3567 degraded shop bourse offers: all pass');
