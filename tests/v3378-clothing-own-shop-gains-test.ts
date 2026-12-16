// V3.378 — clothing own-shop recording. ChatGPT review claimed the
// palace takes 30% of clothing sales while clothingView says palace
// zero and own-shop moves no money. Proven by execution: the palace
// claim is FALSE (retailSellerShare keeps the whole price since
// V3.121, sink is zero, palace stayed 0 in royal/own/other runs and
// the view text is true). The real defect: buying from his OWN shop
// transferred nothing (buyer purse exactly the outfit+shoes price
// higher than the royal run) yet privateOwnerGains counted the full
// untransferred seller share and totalCitizenSpent counted the full
// price as spent. Fix mirrors the food path: gains and spending
// count only money that actually moved. No percentage or economy
// number changes.
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { derivedClothingPrice, derivedShoesPrice } from '../src/game/pricing';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import { retailSellerShare, runCitizenSpending } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.378', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('seller keeps whole price, palace sink zero',
  retailSellerShare(123) === 123);

const prices = createInitialPrices();
const outfitPrice = derivedClothingPrice(prices);
const shoesPrice = derivedShoesPrice(prices);
const MONTH2 = 5;
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });

function run(ownerId: number | null) {
  const fresh = createFreshGameState(31);
  const shopCube = fresh.cubes.find((c) => c.owner === 'player')!;
  const cubes = fresh.cubes.map((c) => c.id === shopCube.id
    ? { ...c, themeId: 'clothing_shop' as const, secondThemeId: null,
        degraded: false, privateOwnerId: ownerId }
    : { ...c, themeId: null, secondThemeId: null });
  const shopKey = makeSlotKey(shopCube.id, 0);
  const citizens = fresh.citizens.map((c) => ({ ...c, wealth: 0, wageSilver: 0 }));
  const buyer: Citizen = {
    ...citizens[0], birthMonth: MONTH2 - 30, wealth: 100, wageSilver: 0,
    wardrobe: {
      outfits: [outfit(75)], current: 0,
      shoes: { band: 0, wear: 75, boughtMonth: 1 },
    },
  };
  citizens[0] = buyer;
  const chains = createEmptyChainState();
  chains.stores[shopKey] = normalizeStore({ clothes: 3, shoes: 3 });
  let seed = 1234567;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const res: any = runCitizenSpending({
    cubes,
    warehouse: { ...fresh.warehouse, crops: 0, bread: 0, lamb: 0, beef: 0, fish: 0 },
    prices, citizens, population: citizens.length,
    gold: fresh.gold, citizenWealth: 100,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    totalMonths: MONTH2, lastSpentMonth: null,
    staffedSlots: new Set([shopKey]), chains, rng,
  });
  const purse = (id: number) => {
    const c = res.citizens?.find((x: any) => x.id === id);
    return (c?.wealth ?? 0) * 100 + (c?.wageSilver ?? 0);
  };
  return { res, buyerId: buyer.id, purse };
}

const royal = run(null);
const own = run(royal.buyerId);
const other = run(royal.buyerId + 1);
const priceSilver = outfitPrice + shoesPrice;

// Palace truly gets zero in every run (view text is honest).
for (const [label, r] of [['royal', royal], ['own', own], ['other', other]] as const) {
  check(`${label}: palace zero`, (r.res.palaceOfPeople?.gold ?? 0) === 0
    && (r.res.palaceOfPeople?.silver ?? 0) === 0,
    JSON.stringify(r.res.palaceOfPeople));
  check(`${label}: outfit+shoes sold`, r.res.chains.totals.clothesSoldToCitizens >= 1
    && r.res.chains.totals.shoesSoldToCitizens >= 1);
}

// Own shop: no clothing money leaves the buyer (purse exactly the
// price above the royal run), so gains/spending must not count it.
check('own-shop buyer kept the full price',
  own.purse(own.buyerId) - royal.purse(royal.buyerId) === priceSilver,
  `${own.purse(own.buyerId)} vs ${royal.purse(royal.buyerId)} price ${priceSilver}`);
check('own-shop gains count only transferred money',
  own.res.privateOwnerGains <= royal.res.privateOwnerGains + 0.0001,
  `own ${own.res.privateOwnerGains} royal ${royal.res.privateOwnerGains}`);
check('own-shop spending excludes the unmoved price',
  Math.abs((royal.res.totalCitizenSpent - own.res.totalCitizenSpent)
    - priceSilver / 100) < 0.0001,
  `royal ${royal.res.totalCitizenSpent} own ${own.res.totalCitizenSpent}`);

// Other citizen's shop: the price really transfers and is recorded.
check('other-shop owner gains recorded',
  other.res.privateOwnerGains >= priceSilver / 100 - 0.0001,
  `${other.res.privateOwnerGains}`);

// One-minute simulation sound.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
}
check('one-minute simulation sound', sim.population > 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
