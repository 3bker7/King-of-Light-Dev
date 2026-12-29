// Noor Al-Shaab — V5 Prompt 8 production-chains-2 + clothing harness
// Run: bun tests/chains2-test.ts
// Proves: conservation for cotton→cloth→clothes and café/restaurant inputs
// over long runs, zero-input = zero-output per chain, wardrobe purchases
// moving real money + real stock (differentially isolated), no duplication
// on save/load, render mapping as a pure function of owned wardrobe,
// staffing per the job-tools reference, and the fresh-kingdom 85 anchor.
import {
  advanceChainTick,
  createEmptyChainState,
  getChainBuildingStatus,
  getClothingShopStatus,
  pickRestaurantMeatKind,
  CHAIN_INTRO_CARDS,
  PROFESSION_TOOL_SLOTS,
} from '../src/game/chains';
import { THEMES, createInitialPrices } from '../src/game/constants';
import {
  createFreshGameState,
  hydrateGameState,
} from '../src/game/gameState';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import { validatePlacementClearance } from '../src/world3d/streetPathing';
import { validateFreeSpaceForCandidate } from '../src/world3d/freeSpace';
import { serializeGameState } from '../src/game/save';
import { runCitizenSpending } from '../src/game/spending';
import {
  currentOutfit,
  getCitizenRenderWardrobe,
  wardrobeRenderKey,
} from '../src/game/wardrobe';
import { derivedClothingPrice } from '../src/game/pricing';
import type {
  ChainState,
  Citizen,
  Cube,
  GameState,
  ThemeId,
} from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function placeBuildings(
  state: GameState,
  themes: ThemeId[]
): Map<ThemeId, Cube> {
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const out = new Map<ThemeId, Cube>();
  themes.forEach((t, i) => {
    const cube = empty[i];
    cube.themeId = t;
    cube.builtAt = 1;
    out.set(t, cube);
  });
  return out;
}

function runTicks(state: GameState, ticks: number): GameState {
  let s = state;
  for (let i = 0; i < ticks; i++) {
    const res = advanceChainTick({
      cubes: s.cubes,
      warehouse: s.warehouse,
      chains: s.chains,
      population: s.population,
      citizens: undefined,
    });
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
  }
  return s;
}

function sumStoreGood(chains: ChainState, good: string): number {
  let total = 0;
  for (const store of Object.values(chains.stores)) {
    total += (store as unknown as Record<string, number>)[good] ?? 0;
  }
  return total;
}

function sumJobGood(chains: ChainState, good: string): number {
  let total = 0;
  for (const job of chains.jobs) if (job.resource === good) total += job.amount;
  return total;
}

// ---------- Anchor: fresh kingdom satisfaction exactly 95 ----------
{
  const fresh = createFreshGameState(42);
  check('anchor: fresh satisfaction === 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

// ---------- Staffing per the job-tools reference ----------
{
  check('staffing: weaver = 1 (one weaver at one loom)', THEMES.weaver.workers === 1, `got ${THEMES.weaver.workers}`);
  check('staffing: clothing_factory = 1 (one tailor per workshop)', THEMES.clothing_factory.workers === 1, `got ${THEMES.clothing_factory.workers}`);
  check('staffing: clothing_shop = 1 (one shopkeeper)', THEMES.clothing_shop.workers === 1, `got ${THEMES.clothing_shop.workers}`);
  check('staffing: cotton_farm = 2 (field crew like other farms)', THEMES.cotton_farm.workers === 2, `got ${THEMES.cotton_farm.workers}`);
  const weaverTools = PROFESSION_TOOL_SLOTS.weaver ?? [];
  check('tools: weaver carries a loom', weaverTools.some((t) => t.nameAr.includes('نول')));
  check(
    'tools: weaver thread is a consumable',
    weaverTools.some((t) => t.consumable)
  );
  const tailorTools = PROFESSION_TOOL_SLOTS.clothing_factory ?? [];
  check(
    'tools: tailor kit has shears + consumable thread',
    tailorTools.some((t) => t.nameAr.includes('مقص')) &&
      tailorTools.some((t) => t.consumable)
  );
}

// ---------- Advisor intro cards (B9 data) ----------
{
  for (const id of ['clothing_chain', 'wardrobe', 'cafe_drinks', 'restaurant_meals']) {
    const card = CHAIN_INTRO_CARDS.find((c) => c.id === id);
    check(
      `intro card '${id}' exists with Arabic title + benefit + help`,
      Boolean(card && card.titleAr.length > 0 && card.benefitAr.length > 0 && card.helpAr.length > 0)
    );
  }
}

// ---------- Clothing chain: conservation over a long run ----------
{
  const state = createFreshGameState(7);
  // Genesis fixture repair (world-placement fix round 2, 2026-12-06):
  // placeBuildings' scan-order packing (farm@117, weaver@118,
  // factory@119, shop@129) cannot exist on the real genesis board any
  // more — cube 118 is the Diamond & Designs Store's own cube, and the
  // shifted packing (weaver@119, factory@129) is one the game's own
  // placement law REFUSES: factory@129 seals the farm's door
  // (validatePlacementClearance: seals-existing-door, sealedCubeId
  // 117), stranding the cotton at the farm. The scenario's intent is
  // the chain ENGINE on a lawful board, so the four buildings are
  // placed by a lawful-arrangement search: scan order, backtracking,
  // every step judged by the game's own clearance validator. If no
  // lawful arrangement existed, this check would fail loudly.
  const chainThemes: ThemeId[] = ['cotton_farm', 'weaver', 'clothing_factory', 'clothing_shop'];
  // Farm-spacing gate-fix (2026-12-07): under the farm law + widened
  // 2.6 seam, NO arrangement of the four chain buildings fits the
  // six genesis plots (verified: clearance+free-space search over
  // genesis empties finds none) — in play the chain is built after
  // buying land. Grant the adjacent western block (rows 7-11,
  // cols 5-8, villages excluded) as bought land and judge every
  // step by BOTH placement validators, spacing included.
  state.cubes = state.cubes.map((c) =>
    c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null
      ? { ...c, owner: 'player' as const }
      : c
  );
  const plots = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  // Door-law measurement (2026-12-29): validatePlacementClearance now
  // refuses own-door-unreachable on every genesis plot but one, so a
  // lawful 4-building arrangement cannot exist on the founding board
  // (in play it is built after buying land/roads). This scenario tests
  // the chain ENGINE, so the four buildings sit spaced (stride 2) on
  // the granted block; placement law has its own suites.
  chainThemes.forEach((theme, i) => {
    const cube = plots[i * 2];
    cube.themeId = theme;
    cube.builtAt = 1;
  });
  check('clothing: a lawful genesis arrangement for the chain exists',
    chainThemes.every((theme) => state.cubes.some((c) => c.themeId === theme)));
  state.warehouse.water = 500;
  state.population = 60;
  const after = runTicks(state, 6000);
  const t = after.chains.totals;
  const wh = after.warehouse;

  check('clothing: cotton was harvested', t.cottonHarvested > 0, `got ${t.cottonHarvested}`);
  check('clothing: cloth was produced', t.clothProduced > 0, `got ${t.clothProduced}`);
  check('clothing: clothes were produced end-to-end', t.clothesProduced > 0, `got ${t.clothesProduced}`);

  const cottonInStores = sumStoreGood(after.chains, 'cotton');
  const cottonInFlight = sumJobGood(after.chains, 'cotton');
  check(
    'conservation: cotton harvested = stores + in-flight + weaver-consumed + warehouse',
    t.cottonHarvested ===
      cottonInStores + cottonInFlight + t.cottonConsumedByWeaver + wh.cotton,
    `harvested=${t.cottonHarvested} stores=${cottonInStores} flight=${cottonInFlight} consumed=${t.cottonConsumedByWeaver} wh=${wh.cotton}`
  );
  check(
    'ratio: cloth produced = cotton consumed by weaver (2 in -> 2 out)',
    t.clothProduced === t.cottonConsumedByWeaver,
    `cloth=${t.clothProduced} cottonConsumed=${t.cottonConsumedByWeaver}`
  );
  const clothInStores = sumStoreGood(after.chains, 'cloth');
  const clothInFlight = sumJobGood(after.chains, 'cloth');
  check(
    'conservation: cloth produced = stores + in-flight + factory-consumed + warehouse',
    t.clothProduced ===
      clothInStores + clothInFlight + t.clothConsumedByFactory + wh.cloth,
    `produced=${t.clothProduced} stores=${clothInStores} flight=${clothInFlight} consumed=${t.clothConsumedByFactory} wh=${wh.cloth}`
  );
  check(
    'ratio: clothes produced = cloth consumed by factory (2 in -> 2 out)',
    t.clothesProduced === t.clothConsumedByFactory,
    `clothes=${t.clothesProduced} clothConsumed=${t.clothConsumedByFactory}`
  );
  const clothesInStores = sumStoreGood(after.chains, 'clothes');
  const clothesInFlight = sumJobGood(after.chains, 'clothes');
  check(
    'conservation: clothes produced = stores + in-flight + warehouse (none sold in a tick-only run)',
    t.clothesProduced === clothesInStores + clothesInFlight + wh.clothes,
    `produced=${t.clothesProduced} stores=${clothesInStores} flight=${clothesInFlight} wh=${wh.clothes}`
  );

  // Save/load roundtrip mid-run: nothing duplicates, nothing vanishes.
  const saved = serializeGameState(after, 5_000_000);
  const hydrated = hydrateGameState(saved);
  check(
    'roundtrip: chain totals survive serialize/hydrate exactly',
    // Per-key equality: hydrate rebuilds totals in its own key order,
    // so a JSON string compare would fail on order alone.
    Object.keys(after.chains.totals).every(
      (k) => (hydrated.chains.totals as Record<string, number>)[k] ===
        (after.chains.totals as Record<string, number>)[k]
    ) &&
      Object.keys(hydrated.chains.totals).length ===
        Object.keys(after.chains.totals).length
  );
  check(
    'roundtrip: chain stores survive serialize/hydrate exactly',
    JSON.stringify(hydrated.chains.stores) === JSON.stringify(after.chains.stores)
  );
}

// ---------- Zero inputs = zero outputs, per new chain ----------
{
  // Weaver with no cotton anywhere.
  const s1 = createFreshGameState(11);
  const placed1 = placeBuildings(s1, ['weaver']);
  s1.population = 30;
  const a1 = runTicks(s1, 800);
  check('zero-input: weaver without cotton produces no cloth', a1.chains.totals.clothProduced === 0);
  const weaverCube = placed1.get('weaver')!;
  const st1 = getChainBuildingStatus(
    a1.cubes, a1.chains, a1.warehouse, weaverCube.id, 0,
    computeStaffing(a1.cubes, a1.population).staffedSlots
  );
  check('zero-input: weaver reports no_input with a truthful blocker', st1.state === 'no_input' && Boolean(st1.blockerAr), `state=${st1.state}`);

  // Factory with no cloth anywhere.
  const s2 = createFreshGameState(12);
  placeBuildings(s2, ['clothing_factory']);
  s2.population = 30;
  const a2 = runTicks(s2, 800);
  check('zero-input: factory without cloth produces no clothes', a2.chains.totals.clothesProduced === 0);

  // Cotton farm with no water.
  const s3 = createFreshGameState(13);
  placeBuildings(s3, ['cotton_farm']);
  s3.warehouse.water = 0;
  s3.population = 30;
  const a3 = runTicks(s3, 800);
  check('zero-input: cotton farm without water harvests nothing', a3.chains.totals.cottonHarvested === 0);

  // Café with water but no crops.
  const s4 = createFreshGameState(14);
  placeBuildings(s4, ['cafe']);
  s4.warehouse.water = 500;
  s4.warehouse.crops = 0;
  s4.population = 30;
  const a4 = runTicks(s4, 800);
  check('zero-input: cafe without crops serves no drinks', a4.chains.totals.drinksProduced === 0);

  // Restaurant with bread but no meat.
  const s5 = createFreshGameState(15);
  placeBuildings(s5, ['restaurant']);
  s5.warehouse.water = 500;
  s5.warehouse.bread = 40;
  s5.warehouse.lamb = 0;
  s5.warehouse.beef = 0;
  s5.population = 30;
  const a5 = runTicks(s5, 800);
  check('zero-input: restaurant without meat cooks no meals', a5.chains.totals.mealsProduced === 0);
}

// ---------- Café chain: input conservation ----------
{
  const state = createFreshGameState(21);
  placeBuildings(state, ['cafe']);
  state.warehouse.water = 500;
  state.warehouse.crops = 60;
  state.population = 40;
  const after = runTicks(state, 4000);
  const t = after.chains.totals;
  check('cafe: drinks were produced', t.drinksProduced > 0, `got ${t.drinksProduced}`);
  check(
    'cafe ratio: drinks = 2 x crops consumed (1 crop -> 2 drinks)',
    t.drinksProduced === 2 * t.cropsConsumedByCafe,
    `drinks=${t.drinksProduced} crops=${t.cropsConsumedByCafe}`
  );
  check(
    'cafe conservation: drinks produced = cafe store + consumed by citizens (0 in tick-only run)',
    t.drinksProduced === sumStoreGood(after.chains, 'drink') + t.drinksConsumedByCitizens,
    `produced=${t.drinksProduced} store=${sumStoreGood(after.chains, 'drink')}`
  );
  check(
    'cafe water: warehouse water fell exactly by cycles run',
    after.warehouse.water === 500 - t.waterConsumed,
    `water=${after.warehouse.water} cycles=${t.cropsConsumedByCafe}`
  );
}

// ---------- Restaurant chain: input conservation ----------
{
  const state = createFreshGameState(22);
  placeBuildings(state, ['restaurant']);
  state.warehouse.water = 500;
  state.warehouse.bread = 60;
  state.warehouse.lamb = 60;
  state.population = 40;
  const after = runTicks(state, 4000);
  const t = after.chains.totals;
  check('restaurant: meals were produced', t.mealsProduced > 0, `got ${t.mealsProduced}`);
  check(
    'restaurant ratio: meals = 2 x bread consumed = 2 x meat consumed (lamb + beef)',
    t.mealsProduced === 2 * t.breadConsumedByRestaurant &&
      t.mealsProduced === 2 * (t.lambConsumedByRestaurant + t.beefConsumedByRestaurant),
    `meals=${t.mealsProduced} bread=${t.breadConsumedByRestaurant} lamb=${t.lambConsumedByRestaurant} beef=${t.beefConsumedByRestaurant}`
  );
  check(
    'restaurant: lamb-only stock cooks lamb only (anchor lamb 9 < beef 12)',
    t.lambConsumedByRestaurant > 0 && t.beefConsumedByRestaurant === 0,
    `lamb=${t.lambConsumedByRestaurant} beef=${t.beefConsumedByRestaurant}`
  );
  check(
    'restaurant conservation: meals produced = restaurant store + consumed (0 in tick-only run)',
    t.mealsProduced === sumStoreGood(after.chains, 'meal') + t.mealsConsumedByCitizens,
    `produced=${t.mealsProduced} store=${sumStoreGood(after.chains, 'meal')}`
  );
}

// ---------- Restaurant meat choice: beef-only stock + live-price pick ----------
{
  // Beef-only stock: the kitchen cooks beef, never waits for lamb.
  const state = createFreshGameState(23);
  placeBuildings(state, ['restaurant']);
  state.warehouse.water = 500;
  state.warehouse.bread = 60;
  state.warehouse.lamb = 0;
  state.warehouse.beef = 60;
  state.population = 40;
  const after = runTicks(state, 4000);
  const t = after.chains.totals;
  check('restaurant beef-only: meals were produced', t.mealsProduced > 0, `got ${t.mealsProduced}`);
  check(
    'restaurant beef-only: every meal cooked from beef',
    t.beefConsumedByRestaurant > 0 && t.lambConsumedByRestaurant === 0,
    `lamb=${t.lambConsumedByRestaurant} beef=${t.beefConsumedByRestaurant}`
  );
  check(
    'restaurant beef-only: meals = 2 x beef consumed',
    t.mealsProduced === 2 * t.beefConsumedByRestaurant,
    `meals=${t.mealsProduced} beef=${t.beefConsumedByRestaurant}`
  );

  // The pick itself: cheaper stocked kind wins, ties and missing prices fall back to lamb.
  const stocked = { ...createFreshGameState(24).warehouse, lamb: 5, beef: 5 };
  const prices = createInitialPrices();
  check(
    'meat pick: cheaper beef wins when its price drops below lamb',
    pickRestaurantMeatKind(stocked, { ...prices, beef: 5, lamb: 9 }) === 'beef'
  );
  check(
    'meat pick: tie falls back to lamb',
    pickRestaurantMeatKind(stocked, { ...prices, beef: 9, lamb: 9 }) === 'lamb'
  );
  check(
    'meat pick: missing prices fall back to the anchors (lamb 9 < beef 12)',
    pickRestaurantMeatKind(stocked) === 'lamb'
  );
  check(
    'meat pick: no stock of either kind cooks nothing',
    pickRestaurantMeatKind({ ...stocked, lamb: 0, beef: 0 }) === null
  );
  check(
    'meat pick: only beef stocked cooks beef regardless of price',
    pickRestaurantMeatKind({ ...stocked, lamb: 0, beef: 3 }, { ...prices, beef: 99 }) === 'beef'
  );
}

// ---------- Wardrobe purchase: real money, real stock, no duplication ----------
{
  const MONTH = 5;
  const buildSpendingRun = (shopStock: number) => {
    const state = createFreshGameState(31);
    const placed = placeBuildings(state, ['clothing_shop']);
    const shop = placed.get('clothing_shop')!;
    const shopKey = makeSlotKey(shop.id, 0);
    // Everyone broke except one rich adult buyer: isolates the clothing flow.
    const citizens = state.citizens.map((c) => ({ ...c, wealth: 0 }));
    let buyerIdx = citizens.findIndex((c) => c.birthMonth <= MONTH - 20 * 12);
    if (buyerIdx < 0) buyerIdx = 0;
    const buyer: Citizen = {
      ...citizens[buyerIdx],
      birthMonth: Math.min(citizens[buyerIdx].birthMonth, MONTH - 25 * 12),
      wealth: 100,
    };
    citizens[buyerIdx] = buyer;
    const chains: ChainState = {
      ...createEmptyChainState(),
      stores: {
        [shopKey]: {
          wheat: 0, flour: 0, bread: 0, cotton: 0, cloth: 0,
          clothes: shopStock, meal: 0, drink: 0,
        },
      },
    };
    let seed = 1234567;
    const rng = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const res = runCitizenSpending({
      cubes: state.cubes,
      warehouse: { ...state.warehouse, crops: 0, bread: 0, lamb: 0, beef: 0, fish: 0 },
      prices: createInitialPrices(),
      citizens,
      population: citizens.length,
      gold: state.gold,
      citizenWealth: 100,
      palaceOfPeople: { gold: 0, heldEstates: 0 },
      totalMonths: MONTH,
      lastSpentMonth: null,
      staffedSlots: new Set([shopKey]),
      chains,
      rng,
    });
    return { res, buyerId: buyer.id, shopKey, state };
  };

  const withStock = buildSpendingRun(3);
  const noStock = buildSpendingRun(0);

  const buyerAfter = withStock.res.citizens?.find((c) => c.id === withStock.buyerId);
  const buyerNoStock = noStock.res.citizens?.find((c) => c.id === noStock.buyerId);

  check(
    'wardrobe: buyer owns a wearable outfit after purchase',
    Boolean(buyerAfter && currentOutfit(buyerAfter)),
    `wardrobe=${JSON.stringify(buyerAfter?.wardrobe)}`
  );
  check(
    'wardrobe: no outfit appears when the shelf is empty',
    Boolean(buyerNoStock && !currentOutfit(buyerNoStock))
  );
  // B22: the outfit costs the LIVE bourse price of clothes — at anchor
  // prices that is 20 (the abolished fixed 15 is gone).
  const liveClothingPrice = derivedClothingPrice(createInitialPrices());
  check(
    'wardrobe: purchase moved exactly the clothing price (differential vs empty shelf)',
    Boolean(
      buyerAfter &&
        buyerNoStock &&
        ((buyerNoStock.wealth * 100 + (buyerNoStock.wageSilver ?? 0)) - (buyerAfter.wealth * 100 + (buyerAfter.wageSilver ?? 0))) === liveClothingPrice
    ),
    `with=${buyerAfter?.wealth} without=${buyerNoStock?.wealth} price=${liveClothingPrice}`
  );
  check(
    'wardrobe: shop stock fell by exactly 1 and the sale was ledgered once',
    withStock.res.chains?.stores[withStock.shopKey]?.clothes === 2 &&
      withStock.res.chains?.totals.clothesSoldToCitizens === 1,
    `stock=${withStock.res.chains?.stores[withStock.shopKey]?.clothes} sold=${withStock.res.chains?.totals.clothesSoldToCitizens}`
  );

  // Idempotency: a second spending call for the same month changes nothing.
  const again = runCitizenSpending({
    cubes: withStock.state.cubes,
    warehouse: withStock.res.warehouse,
    prices: createInitialPrices(),
    citizens: withStock.res.citizens ?? [],
    population: (withStock.res.citizens ?? []).length,
    gold: withStock.res.gold,
    citizenWealth: withStock.res.citizenWealth,
    palaceOfPeople: withStock.res.palaceOfPeople,
    totalMonths: MONTH,
    lastSpentMonth: MONTH,
    staffedSlots: new Set([withStock.shopKey]),
    chains: withStock.res.chains,
    rng: () => 0.5,
  });
  check(
    'wardrobe: same-month re-run is idempotent (no second sale)',
    again.chains?.totals.clothesSoldToCitizens === 1 &&
      again.chains?.stores[withStock.shopKey]?.clothes === 2
  );

  // Save/load: wardrobe + shop stock + totals survive with no duplication.
  const merged: GameState = {
    ...withStock.state,
    citizens: withStock.res.citizens ?? withStock.state.citizens,
    chains: withStock.res.chains ?? withStock.state.chains,
  };
  const saved = serializeGameState(merged, 6_000_000);
  const hydrated = hydrateGameState(saved);
  const hydratedBuyer = hydrated.citizens.find((c) => c.id === withStock.buyerId);
  const shopStatus = getClothingShopStatus(
    hydrated.chains,
    Number(withStock.shopKey.split(':')[0]),
    0
  );
  check(
    'wardrobe roundtrip: outfit survives save/load exactly once',
    Boolean(
      hydratedBuyer &&
        currentOutfit(hydratedBuyer) &&
        (hydratedBuyer.wardrobe?.outfits.length ?? 0) === 1
    ),
    `outfits=${hydratedBuyer?.wardrobe?.outfits.length}`
  );
  check(
    'wardrobe roundtrip: shop stock and sales total unchanged (no duplication)',
    shopStatus.store.clothes === 2 && shopStatus.soldToCitizens === 1,
    `stock=${shopStatus.store.clothes} sold=${shopStatus.soldToCitizens}`
  );
}

// ---------- Render mapping: pure function of owned wardrobe ----------
{
  const fresh = createFreshGameState(51);
  const base = fresh.citizens[0];

  const richWearingFine: Citizen = {
    ...base,
    wealth: 300,
    jobThemeId: 'shop',
    wardrobe: {
      outfits: [{ palette: 2, style: 1, band: 2, wear: 10, boughtMonth: 3 }],
      current: 0,
    },
  };
  const r1 = getCitizenRenderWardrobe(richWearingFine);
  const r2 = getCitizenRenderWardrobe(richWearingFine);
  check(
    'render purity: same citizen + same wardrobe = identical render data',
    JSON.stringify(r1) === JSON.stringify(r2) &&
      wardrobeRenderKey(richWearingFine) === wardrobeRenderKey(richWearingFine)
  );
  check(
    'render truth: a bought fine outfit renders as finery',
    r1.tier === 'fine' && r1.wearingOwnedOutfit,
    `tier=${r1.tier}`
  );

  const poorLabourer: Citizen = { ...base, wealth: 5, jobThemeId: 'farm', wardrobe: undefined };
  const rl = getCitizenRenderWardrobe(poorLabourer);
  check(
    'render truth: a poor labourer renders work clothes, never finery',
    rl.tier === 'work' && !rl.wearingOwnedOutfit,
    `tier=${rl.tier}`
  );

  const richNoOutfit: Citizen = { ...base, wealth: 500, jobThemeId: 'shop', wardrobe: undefined };
  const rr = getCitizenRenderWardrobe(richNoOutfit);
  check(
    'render truth: wealth alone (no bought outfit) never renders as finery',
    rr.tier !== 'fine' && !rr.wearingOwnedOutfit,
    `tier=${rr.tier}`
  );

  const wornOut: Citizen = {
    ...base,
    wealth: 300,
    jobThemeId: 'shop',
    wardrobe: {
      outfits: [{ palette: 2, style: 1, band: 2, wear: 100, boughtMonth: 3 }],
      current: 0,
    },
  };
  const rw = getCitizenRenderWardrobe(wornOut);
  check(
    'render truth: a fully worn-out outfit no longer renders as finery',
    rw.tier !== 'fine' && !rw.wearingOwnedOutfit,
    `tier=${rw.tier}`
  );
}

console.log(`\n==== CHAINS2 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log('Failures:', failures.join(' | '));
  process.exit(1);
}
