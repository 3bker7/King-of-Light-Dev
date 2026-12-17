import { BASE_BUY_PRICES, getStorageHeadroom, GRID_SIZE, THEMES } from './constants';
import { transferSilverExact } from './goldLedger';
import type { GoldStateSlice } from './goldLedger';
import {
  buildThemeRemedy,
  freeWorkerRemedies,
  POPULATION_REMEDY,
} from './remedies';
import { wholesalePrice } from './pricing';
import { brokerQuote, type InstantTrade } from './liveBourse';
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY, capacityForTheme, deriveStorageFacilities, handlingTicks,
  ownerSeatOfCube, planReplenishment, resolveLinkedShops,
  storageUsage, transportCostSilver, fatigueForLeg, walkTicks,
  congestionDelayTicks, type StorageCapacity, type StorageFacility, type StockMap,
} from './storageDistribution';
import { bridgeCells, type Bridge } from './bridges';
import { pathEffects } from './pathMemory';
import { mergePrivateBooks } from './privateBooks';
import {
  combinedPaceFactorForWorkers,
  monthsFromGameMinutes,
} from './health';
import {
  accumulatePrayerBonus,
  computeStaffing,
  findPalaceCube,
  makeSlotKey,
  OPERATING_GOOD_AR,
} from './production';
import type {
  BuildingStore,
  ChainResourceKey,
  ChainState,
  ChainTotals,
  KingdomPathState,
  Citizen,
  Cube,
  PriceMap,
  PrivateAd,
  PrivateBooks,
  PurchaseOwner,
  Remedy,
  ResourceKey,
  ShortageReason,
  SlotIndex,
  ThemeId,
  TradedResourceKey,
  TransportJob,
  TransportOrder,
  Warehouse,
} from './types';

/**
 * V3.83 destination claim stamped on every dispatched job: the load's
 * kg/ml reserved on the destination shelf from dispatch, so two
 * inbound shipments can never promise past destination capacity.
 */
// V3.154 perf: precomputed physical rows for effective-usage sums.
// V3.163 perf: flat parallel arrays — profile seed11 welfare had
// effectiveUsageOf at 6.1% self time destructuring entry pairs on
// every capacity check. Same goods, same order, same arithmetic.
const PHYSICAL_ROWS = Object.entries(GOOD_PHYSICAL);
const PHYSICAL_GOODS = PHYSICAL_ROWS.map(([good]) => good as ChainResourceKey);
const PHYSICAL_WEIGHTS = PHYSICAL_ROWS.map(([, phys]) => phys.weightGrams);
const PHYSICAL_VOLUMES = PHYSICAL_ROWS.map(([, phys]) => phys.volumeMl);
const EMPTY_CARRIERS: Citizen[] = [];

export function incomingStamp(resource: ChainResourceKey, amount: number): {
  incomingReservedKg: number; incomingReservedVolumeMl: number;
} {
  const phys = GOOD_PHYSICAL[resource];
  return {
    incomingReservedKg: (amount * phys.weightGrams) / 1000,
    incomingReservedVolumeMl: amount * phys.volumeMl,
  };
}


/**
 * V5 Prompt 7 — Production Chains 1 (Food).
 *
 * The bread chain is PHYSICAL end to end:
 *   wheat farm store →(worker-carried leg)→ mill wheat store
 *   mill: 2 wheat → 2 flour (into the mill's own flour store)
 *   mill flour store →(worker-carried leg)→ bakery flour store
 *   bakery: 1 flour + 1 water → 2 bread (into the bakery's bread store)
 *   bakery bread store →(worker-carried leg)→ central warehouse (palace)
 *
 * Provenance discipline (same as Prompt 3's gold audit): no unit of wheat,
 * flour or bread is ever created except by the recipe that produces it,
 * stock exists in exactly one place at any moment (a building store, a
 * transport job, or the central warehouse), and only central-warehouse
 * stock is eaten or traded. Water is drawn from the central warehouse —
 * it is the kingdom's utility good, exactly as every other theme in the
 * engine already consumes it.
 */

// A staffed shop must be able to hold a month-scale shelf for a
// 50-person kingdom eating 1 unit/person/day across several foods;
// 40 units made monthly retail quantity impossible at silver prices.
export const STORE_CAPACITY_PER_GOOD = 600;
/** V3.110: per-good cap on producer overflow into the central
 *  palace reserve (see dispatchOverflow). */
export const CENTRAL_OVERFLOW_CAP_PER_GOOD = 240;
export const CARRY_BATCH = 4;
export const BREAD_DISPATCH_MIN = 2;
/** Delivered Prompt 7 spec: a carried leg costs 6 game-seconds per cell. */
export const TRAVEL_GAME_SECONDS_PER_CELL = 6;
/** 1 tick = 24 game-seconds (GAME_SECONDS_PER_TICK). */
export const GAME_SECONDS_PER_TICK_FOR_TRAVEL = 24;
export const MAX_ACTIVE_JOBS = 120;

export interface ChainRecipe {
  inputResource: ChainResourceKey | null;
  inputAmount: number;
  /**
   * Chain Step 3, chain-plan element 4 (flax): the weaver's SECOND
   * fiber. When present, the cycle consumes inputAmount of EITHER the
   * primary input OR the alternative — never both, never mixed in one
   * cycle. The choice is the cheaper STOCKED kind by live bourse price
   * that day (ties and missing prices fall back to the primary input),
   * and the kind woven is recorded in the chain totals
   * (cotton/flaxConsumedByWeaver). There is no conversion between the
   * two fibers at any ratio — conversion would print value.
   */
  altInputResource?: ChainResourceKey;
  altInputAmount?: number;
  /** V3.143 third alternative (weaver wool beside cotton/flax). */
  alt2InputResource?: ChainResourceKey;
  alt2InputAmount?: number;
  usesWarehouseWater: number;
  outputResource: ChainResourceKey;
  outputAmount: number;
  /**
   * V5 Prompt 8: extra inputs drawn from the CENTRAL WAREHOUSE at cook
   * time (the warehouse is the palace store; its goods already travelled
   * there physically through production and Prompt 7 legs). Used by the
   * cafe/restaurant kitchens whose full input lists live in the warehouse.
   */
  warehouseInputs?: Array<{ resource: ResourceKey; amount: number }>;
  /** V3.145: alternative warehouse input set (blacksmith steel
   * instead of iron, stronger output); never mixed in one cycle. */
  altWarehouseInputs?: Array<{ resource: ResourceKey; amount: number }>;
  altOutputAmount?: number;
  /**
   * Chain Step 3, chain-plan element 0: the recipe also draws ONE unit
   * of red meat, choosing between lamb and beef at cook time —
   * whichever is CHEAPER on the live bourse that day (ties and missing
   * prices fall back to lamb, the cheaper anchor). A single cycle
   * never mixes the two kinds; the kind cooked is recorded in the
   * chain totals (lamb/beefConsumedByRestaurant).
   * Element 7 (B23): the meat comes from the venue's OWN kitchen store
   * (restocked by paid legs from the warehouse) — the free warehouse
   * draw this field used to name is abolished.
   */
  storeMeatChoice?: number;
}

/** Recipes as a data table — the single source of truth for conversion. */
export const CHAIN_RECIPES: Partial<Record<ThemeId, ChainRecipe>> = {
  wheat_farm: {
    // V3.76: sowing comes before harvest — 1 seed unit bought from the
    // nearest broker shop (selected there from real wheat) + 1 water.
    inputResource: 'seeds',
    inputAmount: 1,
    usesWarehouseWater: 1,
    outputResource: 'wheat',
    outputAmount: 3,
  },
  mill: {
    inputResource: 'wheat',
    inputAmount: 2,
    usesWarehouseWater: 0,
    outputResource: 'flour',
    outputAmount: 2,
  },
  bakery: {
    inputResource: 'flour',
    inputAmount: 1,
    usesWarehouseWater: 1,
    outputResource: 'bread',
    outputAmount: 2,
  },
  // V5 Prompt 8 — clothing chain (physical, same discipline as bread):
  //   cotton farm store ->(carried leg)-> weaver cotton store
  //   weaver: 2 cotton -> 2 cloth (into the weaver's own cloth store)
  //   weaver cloth store ->(carried leg)-> factory cloth store
  //   factory: 2 cloth -> 2 clothes (into the factory's clothes store)
  //   factory clothes store ->(carried leg)-> clothing shop / warehouse
  cotton_farm: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 1,
    outputResource: 'cotton',
    outputAmount: 3,
  },
  // Chain Step 3, chain-plan element 4 (flax): the second fiber farm —
  // 1 water -> 3 flax / 75s (THEMES.flax_farm.cycleSeconds). Faster
  // than cotton (90s) at the same output, so the flax anchor (7) is
  // cheaper than cotton (8) by the cycle ratio. The farm is a walkable
  // field and competes with wheat for the same land and water.
  flax_farm: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 1,
    outputResource: 'flax',
    outputAmount: 3,
  },
  weaver: {
    inputResource: 'cotton',
    inputAmount: 2,
    // The weaver's second fiber: 2 flax -> 2 cloth / 75s — the SAME
    // weaver, the SAME cloth. Cloth is cloth: one fungible stock, no
    // separate "flax cloth". The choice (cheaper stocked fiber that
    // day) is made per cycle by pickWeaverFiberKind.
    altInputResource: 'flax',
    altInputAmount: 2,
    alt2InputResource: 'wool',
    alt2InputAmount: 2,
    usesWarehouseWater: 0,
    outputResource: 'cloth',
    outputAmount: 2,
  },
  clothing_factory: {
    inputResource: 'cloth',
    inputAmount: 2,
    usesWarehouseWater: 0,
    outputResource: 'clothes',
    outputAmount: 2,
  },
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // the pasture's byproduct — it rides the WAREHOUSE beside the meat,
  // so the tannery draws it as a warehouseInput (like the cafe draws
  // crops), and its leather travels by carried leg to the shoe
  // workshop, whose shoes travel by carried leg to the clothing shop.
  // The tannery is the weaver's rhythm twin (90s, one craftsman,
  // wage 12); the shoe workshop is the clothing factory's twin.
  tannery: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 1,
    warehouseInputs: [{ resource: 'hide', amount: 2 }],
    outputResource: 'leather',
    outputAmount: 2,
  },
  shoe_workshop: {
    inputResource: 'leather',
    inputAmount: 2,
    altInputResource: 'rubber',
    altInputAmount: 2,
    usesWarehouseWater: 0,
    outputResource: 'shoes',
    outputAmount: 2,
  },
  // Chain Step 3, chain-plan element 6 (iron/tools): the two specialist
  // tool channels. Both draw their material from the WAREHOUSE (the
  // iron mine and the forest deliver there physically, like the
  // pasture delivers the hide), and their tools travel by carried leg
  // to the warehouse — the generic `tools` stock stays ONE fungible
  // stock; the 134 detailed tools are recipe data (toolRecipes.ts),
  // not separate inventories. The smith never touches wood, the
  // carpenter never touches iron: each stalls naming its own good.
  blacksmith: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 0,
    warehouseInputs: [{ resource: 'iron', amount: 1 }],
    altWarehouseInputs: [{ resource: 'steel', amount: 1 }],
    altOutputAmount: 3,
    outputResource: 'tools',
    outputAmount: 2,
  },
  carpenter: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 0,
    warehouseInputs: [{ resource: 'wood', amount: 2 }],
    altWarehouseInputs: [{ resource: 'gears', amount: 1 }],
    altOutputAmount: 3,
    outputResource: 'tools',
    outputAmount: 1,
  },
  // V5 Prompt 8 — food service. Chain Step 3, element 7 (B23) rewires
  // the kitchens: inputs are the venue's OWN store stock (crops for
  // the cafe; bread + a meat choice for the restaurant), restocked by
  // PAID carried legs from the central warehouse — the free warehouse
  // draw is abolished, so a venue with an empty kitchen store and an
  // empty warehouse stalls honestly instead of cooking from air.
  // Water stays a warehouse utility draw, like every chain building.
  // V3.141 fruit chain (احمد 2026-12-13: many new resource chains,
  // kingdoms specialize in certain resources, not everything):
  // orchard 1 water -> 3 fruit / 150s (THEMES.orchard cycle), fruit
  // travels by carried leg to the nearest broker shop (300g/550ml,
  // shop 20kg cap binds), people buy it there, fruit price moves on
  // the bourse (TRADED_RESOURCES). Sustenance-path specialization:
  // a welfare kingdom founds orchards; a trade kingdom that does not
  // still eats — crops/bread/fish substitute, and fruit can be
  // imported through the shop/bourse at the live price (costly
  // alternative, never hostage: no recipe requires fruit).
  orchard: {
    inputResource: null,
    inputAmount: 0,
    usesWarehouseWater: 1,
    outputResource: 'fruit',
    outputAmount: 3,
  },
  // V3.142 dates+honey (احمد 10 chains): palm grove 1 water -> 3 dates
  // /180s; apiary 1 fruit (orchard blossom/fruit, bought via broker
  // shop or carried leg) -> 2 honey /180s. Both travel to broker shop,
  // citizens buy/eat them; substitutes fruit/crops/bread, no recipe
  // requires dates/honey, so dependence is chosen not hostage.
  palm_grove: { inputResource: null, inputAmount: 0, usesWarehouseWater: 1, outputResource: 'dates', outputAmount: 3 },
  apiary: { inputResource: 'fruit', inputAmount: 1, usesWarehouseWater: 0, outputResource: 'honey', outputAmount: 2 },
  // V3.143 tea+wool: tea farm 2 water -> 3 tea/180s, cafe brews
  // tea OR crops into drink citizens buy; sheep pasture 1 crops
  // -> 3 wool/180s, weaver third fiber -> cloth -> clothes worn.
  // Crops drink + cotton/flax cloth substitute: chosen dependence.
  tea_farm: { inputResource: null, inputAmount: 0, usesWarehouseWater: 2, outputResource: 'tea', outputAmount: 3 },
  sheep_pasture: { inputResource: 'crops', inputAmount: 1, usesWarehouseWater: 0, outputResource: 'wool', outputAmount: 3 },
  // V3.144 brick+glass: kiln 2 stone (warehouse) + 1 water -> 3
  // brick/180s; furnace 1 stone + 2 wood fuel -> 2 glass/210s.
  // Carried to broker shop/warehouse; house material costs use
  // 1 brick + 1 glass, missing stock imports 1.25x (no hostage).
  brick_kiln: { inputResource: null, inputAmount: 0, usesWarehouseWater: 1, warehouseInputs: [{ resource: 'stone', amount: 2 }], outputResource: 'brick', outputAmount: 3 },
  glass_furnace: { inputResource: null, inputAmount: 0, usesWarehouseWater: 0, warehouseInputs: [{ resource: 'stone', amount: 1 }, { resource: 'wood', amount: 2 }], outputResource: 'glass', outputAmount: 2 },
  // V3.145 coal+steel: mine yields 2 coal/180s; steel furnace
  // 1 iron + 1 coal (warehouse) -> 2 steel/240s, carried to shop;
  // blacksmith prefers steel (3 tools) over iron (2 tools).
  coal_mine: { inputResource: null, inputAmount: 0, usesWarehouseWater: 0, outputResource: 'coal', outputAmount: 2 },
  steel_furnace: { inputResource: null, inputAmount: 0, usesWarehouseWater: 0, warehouseInputs: [{ resource: 'iron', amount: 1 }, { resource: 'coal', amount: 1 }], outputResource: 'steel', outputAmount: 2 },
  // V3.146 rubber+gears: grove 2 water -> 2 rubber/240s (shoe
  // soles substitute leather); workshop 1 steel + 1 copper ->
  // 2 gears/240s (carpenter mechanized 3 tools vs 1 wood).
  rubber_grove: { inputResource: null, inputAmount: 0, usesWarehouseWater: 2, outputResource: 'rubber', outputAmount: 2 },
  gear_workshop: { inputResource: null, inputAmount: 0, usesWarehouseWater: 0, warehouseInputs: [{ resource: 'steel', amount: 1 }, { resource: 'copper', amount: 1 }], outputResource: 'gears', outputAmount: 3 },
  cafe: {
    inputResource: 'crops',
    inputAmount: 1,
    altInputResource: 'tea',
    altInputAmount: 1,
    usesWarehouseWater: 1,
    outputResource: 'drink',
    outputAmount: 2,
  },
  restaurant: {
    inputResource: 'bread',
    inputAmount: 1,
    usesWarehouseWater: 1,
    storeMeatChoice: 1,
    outputResource: 'meal',
    outputAmount: 2,
  },
};


/** V3.139 broker-side price for the margin law: a private producer
 *  SELLS its output to the broker shop at the shop's BID and BUYS
 *  its input from the shop at its ASK (dispatch pricing below) —
 *  never at the live mid price. Neutral quote (half-full shelf,
 *  one competitor, reputation 50 as dispatch hardcodes) so the
 *  law reads the spread every cycle actually pays. Unpriced goods
 *  stay 0 (brokerQuote's 0.5 floor must not invent a price). */
export function brokerSidePrice(
  resource: string,
  midSilver: number,
  side: 'bid' | 'ask',
  quote?: { stock: number; capacity: number; competitors: number; cashSilver?: number }
): number {
  if (!(midSilver > 0)) return 0;
  const q = brokerQuote({
    resource: resource as TradedResourceKey,
    midSilver,
    stock: quote?.stock ?? 50,
    capacity: quote?.capacity ?? 100,
    cashSilver: quote?.cashSilver ?? Number.MAX_SAFE_INTEGER,
    reputation: 50,
    competitors: quote?.competitors ?? 1,
  });
  return side === 'bid' ? q.bidSilver : q.askSilver;
}

/** V3.115: one margin law for production, dispatch and crown pull.
 *  True when a private cycle's output is worth no more than its
 *  priced inputs (measured bakery: flour 24.5 in, 2 bread worth
 *  15-20 out, owner drained and died). Unpriced outputs
 *  (meal/drink) never pause on this law.
 *  V3.139 basis: 'broker' values output at bid / input at ask.
 *  Measured seed11 wheat seed buys 43.285 gold > sales 42.165
 *  while the live-mid law read the cycle profitable, so the
 *  owner kept buying seeds into liquidation — but applying the
 *  broker basis to PRODUCTION pause measured worse (welfare
 *  employment 100 -> 86.67, similarity 27.78 -> 29.17): a paused
 *  crew still draws wages and the owner liquidates idle. So the
 *  broker basis gates only NEW input purchases (dispatch);
 *  production with stocked (sunk) input and crown wholesale
 *  pull keep the live-mid basis. */
// V3.159 perf: the loss law is a pure read of (theme, prices,
// basis) and the same prices object serves every slot of a tick
// (applyInstantTrades spreads, never mutates), so verdicts memoize
// by prices identity. A custom brokerPrice function bypasses the
// memo — its answers are not a function of prices alone.
// V3.174 perf: verdicts keyed by theme with a [mid, broker] pair —
// no template-string key allocated per call (profile: this law was
// ~2.3% self time despite the V3.159 memo). Same verdicts.
const LOSS_MEMO = new WeakMap<PriceMap, Map<ThemeId, [boolean | undefined, boolean | undefined]>>();
export function chainCycleLossMaking(
  themeId: ThemeId,
  prices?: PriceMap,
  basis: 'mid' | 'broker' = 'mid',
  brokerPrice?: (resource: string, side: 'bid' | 'ask') => number
): boolean {
  if (prices && !brokerPrice) {
    let byTheme = LOSS_MEMO.get(prices);
    if (!byTheme) { byTheme = new Map(); LOSS_MEMO.set(prices, byTheme); }
    let pair = byTheme.get(themeId);
    if (!pair) { pair = [undefined, undefined]; byTheme.set(themeId, pair); }
    const slot = basis === 'broker' ? 1 : 0;
    const hit = pair[slot];
    if (hit !== undefined) return hit;
    const verdict = chainCycleLossMakingCompute(themeId, prices, basis, brokerPrice);
    pair[slot] = verdict;
    return verdict;
  }
  return chainCycleLossMakingCompute(themeId, prices, basis, brokerPrice);
}

function chainCycleLossMakingCompute(
  themeId: ThemeId,
  prices?: PriceMap,
  basis: 'mid' | 'broker' = 'mid',
  brokerPrice?: (resource: string, side: 'bid' | 'ask') => number
): boolean {
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe || !prices) return false;
  const priceOf = (r: string) =>
    (prices as Record<string, number>)[r] ?? 0;
  const outPrice = basis === 'broker'
    ? brokerPrice
      ? brokerPrice(recipe.outputResource, 'bid')
      : brokerSidePrice(recipe.outputResource, priceOf(recipe.outputResource), 'bid')
    : priceOf(recipe.outputResource);
  const inPrice = (r: string) => basis === 'broker'
    ? brokerPrice
      ? brokerPrice(r, 'ask')
      : brokerSidePrice(r, priceOf(r), 'ask')
    : priceOf(r);
  const outValue = outPrice * recipe.outputAmount;
  let inCost = 0;
  if (recipe.inputResource) {
    inCost += inPrice(recipe.inputResource) * recipe.inputAmount;
    if (recipe.altInputResource) {
      inCost = Math.min(inCost,
        inPrice(recipe.altInputResource)
        * (recipe.altInputAmount ?? recipe.inputAmount));
    }
    if (recipe.alt2InputResource) {
      inCost = Math.min(inCost,
        inPrice(recipe.alt2InputResource)
        * (recipe.alt2InputAmount ?? recipe.inputAmount));
    }
  }
  let whCost = 0;
  for (const inp of recipe.warehouseInputs ?? []) {
    whCost += priceOf(inp.resource) * inp.amount;
  }
  if (recipe.altWarehouseInputs?.length) {
    let altCost = 0;
    for (const inp of recipe.altWarehouseInputs) {
      altCost += priceOf(inp.resource) * inp.amount;
    }
    whCost = Math.min(whCost, altCost);
  }
  inCost += whCost;
  // Warehouse water is a utility draw, not a purchase the owner
  // pays for — counting it paused every wheat farm at wheat 3.5
  // (out 10.5 = seeds 6.5 + water 4) and collapsed the chain m15.
  return outValue > 0 && inCost > 0 && outValue <= inCost;
}

/** V3.140 solvent-owner broker-gate exemption. Measured seed11:
 * V3.139's broker buy gate restored no-tax poverty but cut
 * welfare employment 100 -> 86.67% (seats 15 -> 13): solvent
 * welfare owners were blocked from cycles their purse could
 * carry while keeping a full extra month of crew wages beyond
 * the protected float. An owner holding at least TWO months of
 * his filled crew's wage bill may choose the cycle; settlement
 * still spends only above the one-month float (V3.112), so no
 * wage money is risked and no money is created. A same-owner
 * shop->producer leg pays no spread at all. Actual-stock ask
 * variants were measured and rejected (welfare poverty and/or
 * no-tax poverty and similarity all worsened). */
export function brokerBuyGateExempt(
  sameOwner: boolean,
  ownerPurseSilver: number,
  wageFloatGold: number
): boolean {
  return sameOwner
    || (wageFloatGold > 0
      && ownerPurseSilver >= wageFloatGold * 200);
}

/**
 * V3.138 first-cycle input allowance (measured seed11 no-tax):
 * a new wheat farm held no seeds while both broker shops held 12
 * each; the owner's purse (3.12 gold) sat below his filled crew's
 * one-month wage float (28 gold), so V3.112 wage protection
 * blocked EVERY seed purchase — no sowing, no sales, wage arrears,
 * liquidation in month 11. The founder reserve is one month of
 * crew wages by design, so spendable-above-wage-float is zero
 * until first sales, yet first sales need the first input: a
 * structural deadlock for every input-fed private producer.
 * The allowance is exactly the units missing for ONE recipe cycle
 * at the destination store — never bulk stocking, which keeps
 * V3.112's protection against input buys draining the wage fund.
 */
export function firstCycleInputAllowance(
  themeId: ThemeId | null,
  resource: ChainResourceKey,
  haveUnits: number
): number {
  if (!themeId) return 0;
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe) return 0;
  const need =
    recipe.inputResource === resource
      ? recipe.inputAmount
      : recipe.altInputResource === resource
        ? recipe.altInputAmount ?? recipe.inputAmount
        : recipe.alt2InputResource === resource
          ? recipe.alt2InputAmount ?? recipe.inputAmount
          : 0;
  if (need <= 0) return 0;
  return Math.max(0, need - Math.max(0, Math.floor(haveUnits || 0)));
}

export const CHAIN_THEME_IDS: readonly ThemeId[] = [
  'wheat_farm',
  'mill',
  'bakery',
  'cotton_farm',
  'flax_farm',
  'weaver',
  'clothing_factory',
  'tannery',
  'shoe_workshop',
  'blacksmith',
  'carpenter',
  'cafe',
  'restaurant',
  // V3.142: orchard/palm/apiary stores persist (fruit/dates/honey
  // must survive save/hydrate and ride carried legs, not vanish).
  'orchard',
  'palm_grove',
  'apiary',
  'tea_farm',
  'sheep_pasture',
  'brick_kiln',
  'glass_furnace',
  'coal_mine',
  'steel_furnace',
  'rubber_grove',
  'gear_workshop',
];

// V3.159 perf: Set membership instead of `in` prototype walk on
// every slot of every tick (keys proven identical to
// CHAIN_RECIPES, 24/24).
const CHAIN_THEME_SET: ReadonlySet<string> = new Set(CHAIN_THEME_IDS);
export function isChainTheme(themeId: ThemeId | null): themeId is ThemeId {
  return themeId !== null && CHAIN_THEME_SET.has(themeId);
}

/**
 * Themes that hold a per-building chain store but run no recipe: the
 * clothing shop is a retail endpoint (factory -> shop carried legs, then
 * citizens buy from its shelves). Its store must persist and be cleaned
 * up exactly like a producer's.
 */
export const CHAIN_STORE_THEME_IDS: readonly ThemeId[] = [
  ...CHAIN_THEME_IDS,
  'clothing_shop',
  // Chain Step 3, chain-plan element 7 (B23): the food shops hold a real
  // SHELF store — households buy only what physically sits on it.
  'shop',
  'grand_market',
  // V3.77: a built warehouse holds its OWN 40 kg stock and serves only
  // its owner's linked shops — it needs a real persisted store.
  'warehouse_bldg',
];

const CHAIN_STORE_THEME_SET = new Set<ThemeId>(CHAIN_STORE_THEME_IDS);
export function isChainStoreTheme(themeId: ThemeId | null): themeId is ThemeId {
  // V3.146 cert-speed: hot tick path, O(1) set vs linear scan.
  return themeId !== null && CHAIN_STORE_THEME_SET.has(themeId);
}

/** E5 tools foundation: goods families at data level. */
export const GOODS_FAMILY_BY_RESOURCE: Partial<Record<ResourceKey, string>> = {
  seeds: 'raw_material',
  dates: 'final_food',
  honey: 'final_food',
  tea: 'raw_material',
  wool: 'raw_material',
  brick: 'intermediate',
  glass: 'intermediate',
  coal: 'intermediate',
  steel: 'intermediate',
  rubber: 'intermediate',
  gears: 'intermediate',
  oil: 'intermediate',
  jewelry: 'final_clothing',
  wheat: 'intermediate',
  flour: 'intermediate',
  bread: 'final_food',
  cotton: 'raw_material',
  flax: 'raw_material',
  cloth: 'intermediate',
  clothes: 'final_clothing',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // a raw material, leather an intermediate, shoes a final good.
  hide: 'raw_material',
  leather: 'intermediate',
  shoes: 'final_clothing',
  tools: 'tools',
};

export interface ProfessionToolSlot {
  toolId: string;
  nameAr: string;
  family: 'tools';
  consumable: boolean;
}

/**
 * E5 tools foundation (amendment B3): tool slots exist in data for the
 * chain professions, straight from the job-tools reference (2026-11-27).
 * Workshops will craft these post-20; for now the slots declare what each
 * profession's kit is, so the chain data already knows its tools.
 */
export const PROFESSION_TOOL_SLOTS: Partial<Record<ThemeId, ProfessionToolSlot[]>> = {
  wheat_farm: [
    { toolId: 'hoe', nameAr: 'معول / فأس الأرض', family: 'tools', consumable: false },
    { toolId: 'sickle', nameAr: 'منجل', family: 'tools', consumable: false },
    { toolId: 'harvest_basket', nameAr: 'سلة حصاد', family: 'tools', consumable: false },
  ],
  mill: [
    { toolId: 'millstone', nameAr: 'حجر الرحى', family: 'tools', consumable: false },
    { toolId: 'grain_scoop', nameAr: 'مجراف الحبوب', family: 'tools', consumable: false },
    { toolId: 'sacks', nameAr: 'أكياس حبوب ودقيق', family: 'tools', consumable: true },
  ],
  bakery: [
    { toolId: 'flour_sieve', nameAr: 'منخل دقيق', family: 'tools', consumable: false },
    { toolId: 'bakers_peel', nameAr: 'مجارفة الفرن', family: 'tools', consumable: false },
    { toolId: 'rolling_pin', nameAr: 'شوبك / مرقاق', family: 'tools', consumable: false },
  ],
  // V5 Prompt 8: clothing + food-service kits, from the same reference.
  cotton_farm: [
    { toolId: 'hoe', nameAr: 'معول / فأس الأرض', family: 'tools', consumable: false },
    { toolId: 'picking_basket', nameAr: 'سلة قطاف القطن', family: 'tools', consumable: false },
  ],
  weaver: [
    { toolId: 'loom', nameAr: 'نول النسيج', family: 'tools', consumable: false },
    { toolId: 'shuttle', nameAr: 'مكوك النول', family: 'tools', consumable: false },
    { toolId: 'thread', nameAr: 'خيوط الغزل', family: 'tools', consumable: true },
  ],
  clothing_factory: [
    { toolId: 'tailors_shears', nameAr: 'مقصّ قماش', family: 'tools', consumable: false },
    { toolId: 'needles_thread', nameAr: 'إبر وخيوط', family: 'tools', consumable: true },
    { toolId: 'measuring_tape', nameAr: 'مازورة قياس', family: 'tools', consumable: false },
    { toolId: 'tailors_chalk', nameAr: 'طباشير خيّاط', family: 'tools', consumable: true },
  ],
  clothing_shop: [
    { toolId: 'balance_scale', nameAr: 'ميزان كفّتين وأوزان', family: 'tools', consumable: false },
    { toolId: 'ledger', nameAr: 'قلم ومحبرة ودفتر حسابات', family: 'tools', consumable: true },
    { toolId: 'wrapping_bags', nameAr: 'أكياس ولفائف تغليف', family: 'tools', consumable: true },
  ],
  palm_grove: [
    { toolId: 'palm_sickle', nameAr: 'منجل النخيل', family: 'tools', consumable: false },
    { toolId: 'date_basket', nameAr: 'سلة التمر', family: 'tools', consumable: false },
  ],
  apiary: [
    { toolId: 'smoker', nameAr: 'مدخنة النحل', family: 'tools', consumable: false },
    { toolId: 'hive_tool', nameAr: 'عتلة خلية النحل', family: 'tools', consumable: false },
    { toolId: 'honey_jars', nameAr: 'قوارير العسل', family: 'tools', consumable: true },
  ],
  tea_farm: [
    { toolId: 'tea_basket', nameAr: 'سلة قطاف الشاي', family: 'tools', consumable: false },
    { toolId: 'drying_tray', nameAr: 'صينية تجفيف الأوراق', family: 'tools', consumable: false },
  ],
  sheep_pasture: [
    { toolId: 'shears', nameAr: 'مقص جز الصوف', family: 'tools', consumable: false },
    { toolId: 'wool_sacks', nameAr: 'أكياس الصوف', family: 'tools', consumable: true },
  ],
  brick_kiln: [
    { toolId: 'brick_mould', nameAr: 'قالب الطوب', family: 'tools', consumable: false },
    { toolId: 'kiln_shovel', nameAr: 'جاروف الفرن', family: 'tools', consumable: false },
  ],
  glass_furnace: [
    { toolId: 'blowpipe', nameAr: 'أنبوب نفخ الزجاج', family: 'tools', consumable: false },
    { toolId: 'glass_tongs', nameAr: 'ملقط الزجاج الساخن', family: 'tools', consumable: false },
  ],
  coal_mine: [
    { toolId: 'pickaxe', nameAr: 'معول المنجم', family: 'tools', consumable: false },
    { toolId: 'mine_cart', nameAr: 'عربة المنجم', family: 'tools', consumable: false },
  ],
  steel_furnace: [
    { toolId: 'crucible', nameAr: 'بوتقة الصلب', family: 'tools', consumable: false },
    { toolId: 'steel_tongs', nameAr: 'ملقط الصلب', family: 'tools', consumable: false },
  ],
  rubber_grove: [
    { toolId: 'tapping_knife', nameAr: 'سكين شق المطاط', family: 'tools', consumable: false },
    { toolId: 'latex_cups', nameAr: 'أوعية العصارة', family: 'tools', consumable: true },
  ],
  gear_workshop: [
    { toolId: 'lathe', nameAr: 'مخرطة التروس', family: 'tools', consumable: false },
    { toolId: 'calipers', nameAr: 'فرجار قياس', family: 'tools', consumable: false },
  ],
  cafe: [
    { toolId: 'coffee_pot', nameAr: 'ركوة / إبريق تحضير', family: 'tools', consumable: false },
    { toolId: 'cups_tray', nameAr: 'فناجين وصينية تقديم', family: 'tools', consumable: false },
  ],
  restaurant: [
    { toolId: 'chefs_knife', nameAr: 'سكين مطبخ', family: 'tools', consumable: false },
    { toolId: 'cleaver', nameAr: 'ساطور', family: 'tools', consumable: false },
    { toolId: 'ladle', nameAr: 'مغرفة وملاعق خشب', family: 'tools', consumable: false },
    { toolId: 'pots_pan', nameAr: 'قِدر ومقلاة', family: 'tools', consumable: false },
  ],
  // V5 Prompt 12 (B3 tools foundation): the clinic doctor's kit. The
  // job-tools reference (2026-11-27) predates the clinic's clinical
  // role; this kit follows its conventions (signature visible tool,
  // consumables marked) — سماعة الطبيب in his hand, medicine stock
  // depleting with every treated patient.
  clinic: [
    { toolId: 'stethoscope', nameAr: 'سماعة طبيب', family: 'tools', consumable: false },
    { toolId: 'medicine_bag', nameAr: 'حقيبة فحص وأدوات تشخيص', family: 'tools', consumable: false },
    { toolId: 'herbal_pouch', nameAr: 'أكياس أعشاب ومراهم علاجية', family: 'tools', consumable: true },
  ],
  // Chain Step 3, chain-plan element 6 (iron/tools): the two new
  // crafts' kits — ids are TOOL_RECIPES ids (toolRecipes.ts), so the
  // kit a workplace wears is the same data the recipes produce. The
  // smith's own kit is serviced by the OTHER craft where the reference
  // says so (his bellows is the carpenter's and tanner's work) — the
  // monthly tool service (toolService.ts) reads these slots.
  blacksmith: [
    { toolId: 'smith_hammer', nameAr: 'مطرقة حدادة', family: 'tools', consumable: false },
    { toolId: 'anvil', nameAr: 'سندان', family: 'tools', consumable: false },
    { toolId: 'tongs', nameAr: 'ملقط / كماشة نار', family: 'tools', consumable: false },
    { toolId: 'bellows', nameAr: 'منفاخ', family: 'tools', consumable: false },
  ],
  carpenter: [
    { toolId: 'carpenter_saw', nameAr: 'منشار يدوي', family: 'tools', consumable: false },
    { toolId: 'plane', nameAr: 'فارة / مسحاج', family: 'tools', consumable: false },
    { toolId: 'wood_chisels', nameAr: 'أزاميل خشب', family: 'tools', consumable: false },
    { toolId: 'mallet', nameAr: 'مطرقة خشبية', family: 'tools', consumable: false },
  ],
  // The tannery and the shoe workshop wear the tailor's and tanner's
  // kits from the same reference (element 5 shipped their chains; their
  // kits join the service here so every staffed craft workplace draws
  // the same monthly service).
  tannery: [
    { toolId: 'tool_bag', nameAr: 'حقيبة أدوات جلدية', family: 'tools', consumable: false },
  ],
  shoe_workshop: [
    { toolId: 'tailor_shears', nameAr: 'مقص قماش كبير', family: 'tools', consumable: false },
    { toolId: 'needles', nameAr: 'إبر خياطة', family: 'tools', consumable: false },
    { toolId: 'thread', nameAr: 'خيوط خياطة', family: 'tools', consumable: true },
  ],
};

/** E7 / amendment B9: advisor intro-card data for the new features. */
export interface AdvisorIntroCard {
  id: string;
  titleAr: string;
  benefitAr: string;
  helpAr: string;
}

export const CHAIN_INTRO_CARDS: readonly AdvisorIntroCard[] = [
  {
    // S1 — King's Currency (MASTER item 31), introduced the moment
    // the village stands and the currency unlocks.
    id: 'kings_coin',
    titleAr: 'عملة الملك',
    benefitAr: 'منذ قامت قريتك صار لك راتب بعملة خاصة: عملة الملك. تكسبها بلعبك الحقيقي — ساعة لعب حقيقية في اليوم على دفعات موقّعة بأفعالك — وتُموَّل من اقتطاع صغير آلي من الأجر المدفوع فعلًا يحسبه النظام لا أنت، يتقسم بين صندوق راتبك وصندوق مهام مملكتك، وصندوق المهام بياخد فائض خزينة مشروط بس. عملات جوائز الأهداف منحة من اللعبة وقت الاستلام، بتتسجل باحتياطيها من غير خصم من الخزينة، ورسوم السوق والبورصة لصندوق المهام صفر دلوقتي.',
    helpAr: 'سعر العملة يطفو معلنًا بين 8 و12 ذهبًا حول مرساة 1 = 10، ولا تُسكّ عملة إلا وغطاؤها الذهبي كامل في الاحتياطي — نسبة التغطية لا تنزل عن 1.0 أبدًا. راتبك يُدفع أولًا دائمًا، ومهام المملكة تُدفع من صندوقها بأسعار تُقفل عند قبول المهمة. أنفق عملاتك لتخفيف كلفة البناء أو الأرض مع مبناها حتى نصف الكلفة وبحد رصيدك والاحتياطي: العملات بتتحرق وذهبها بيطلع من الاحتياطي. ليست وسيلة دفع في السوق أو البورصة دلوقتي، ولا تُنفق في ماس أو زخارف، ولا تتحول لذهب في إيدك ولا تُباع للاعب تاني. افتح مكتب العمل في قصر الشعب لترى الصندوقين والسعر والتغطية بأرقامها الحقيقية.',
  },
  {
    // Genesis-camp fix (owner, 2026-12-05): the arrival camp used to
    // appear with no introduction at all — tents and people with no
    // reason on screen. B9: the advisor introduces it on first
    // appearance, while camp residents live (see peopleAgents).
    id: 'arrival_camp',
    titleAr: 'مخيم الوصول',
    benefitAr: 'هذه الخيام ليست زينة: أسرة من شعبك بلا بيت تنتظر هنا عند طرف مملكتك — حول النار وفي الخيام — لأن بيوتك لم تسعها بعد. هؤلاء مواطنوك لا زوّار، وانتظارهم لك: ابنِ لهم بيتًا، ومكتب الإسكان هيخصصه بالترتيب لأول طلب مناسب في الدور.',
    helpAr: 'حين يُمنح ساكن المخيم بيتًا ستراه يغادر خيمته ويمشي إلى بيته الجديد على مرأى منك. وأهل المخيم يعيشون يومهم: يجلسون حول النار ويتجولون في المملكة ويعودون — فإن رأيت المخيم فارغًا فأهله في جولة، لا غائبين. افتح مكتب الإسكان في قصر الشعب لترى طابور الانتظار ومن فيه.',
  },
  {
    id: 'mill',
    titleAr: 'الطاحونة',
    benefitAr: 'الطاحونة تحوّل قمح مزارعك إلى دقيق، والدقيق هو ما يخبزه المخبز — من دونها لا خبز من قمحك.',
    helpAr: 'يبني العمال القمح من مخازن مزارع القمح إلى مخزن الطاحونة، ويطحنه الطحّان (عامل واحد) 2 قمح ← 2 دقيق في كل دورة، ثم يرحل الدقيق إلى المخابز.',
  },
  {
    id: 'bread_chain',
    titleAr: 'سلسلة الخبز',
    benefitAr: 'خبز شعبك صار له طريق حقيقي: مزرعة قمح ← طاحونة ← مخبز ← مخزن المملكة. أي حلقة تقف، يجوع الشعب فعلاً.',
    helpAr: 'كل مبنى في السلسلة له مخزنه الخاص، والبضاعة تنتقل بين المباني على ظهور العمال في زمن حقيقي حسب المسافة. افتح أي مبنى لترى مخزونه وحالته وسبب وقوفه إن وقف.',
  },
  {
    id: 'clothing_chain',
    titleAr: 'سلسلة الملابس',
    benefitAr: 'الملابس طريقها: مزرعة قطن أو كتان ← ورشة نسيج ← مصنع ملابس ← محل ملابس. اللي يوصل المحل بس هو اللي المواطن يقدر يشتريه ويلبسه.',
    helpAr: 'النسّاج ينسج 2 قطن أو 2 كتان ← 2 قماش، ويختار الأرخص في البورصة. الخيّاط يخيط 2 قماش ← 2 ملابس. البضاعة بتتنقل على ظهور العمال حسب المسافة.',
  },
  {
    id: 'flax',
    titleAr: 'مزرعة الكتان',
    benefitAr: 'لشعبك الآن ليف ثانٍ غير القطن: الكتان أرخص (7 في البورصة) وأسرع (دورة 75 ثانية بدل 90) — مملكة تتخصص كتانًا تبيع قماشًا أبكر وأرخص، والبورصة تجعل التخصصين يتبادلان الأسعار.',
    helpAr: 'مزرعة الكتان (عاملان، أجر 10): 1 مياه ← 3 كتان كل 75 ثانية، في حقل أزرق الزهر تميّزه عن قطن أبيض وقمح ذهبي من الكاميرا. النسّاج ينسج من الكتان 2 ← 2 قماش، نفس القماش الذي ينسجه من القطن — لا «قماش كتان» منفصل. الحقل قابل للمشي كحقول اليوم، وينافس القمح على الأرض والمياه نفسيهما.',
  },
  {
    id: 'shoe_chain',
    titleAr: 'سلسلة الأحذية',
    benefitAr: 'من المرعى إلى قدم المواطن: كل ذبيحة تترك جلدًا — أغنام +1، أبقار +2 — يدبغه الدبّاغ جلدًا مدبوغًا، فيصنع منه صانع الأحذية حذاءً، فيبيعه محل الملابس على رفّه الثاني. الحذاء يُشترى بسعره الحي في البورصة ويبلى فيعود المواطن ويشتري.',
    helpAr: 'الدباغة (عامل واحد): 2 جلد خام + 1 مياه ← 2 جلد مدبوغ كل 90 ثانية، والجلد الخام من مخزن المملكة (مخزون المراعي). ورشة الأحذية (عامل واحد): 2 جلد مدبوغ ← 2 حذاء كل 90 ثانية، والأحذية ترحل إلى محل الملابس. لا جلد بلا حيوان مات ليُؤكل — السلسلة تحكي قصة الحيوان كاملة: لحم للناس وجلد لأقدامهم. الجلود مقيدة بعدّاد دورات الذبح: حفظ بجلود بلا دورات يُقصّ عند التحميل.',
  },
  {
    id: 'wardrobe',
    titleAr: 'خزانة المواطن',
    benefitAr: 'المواطن يشتري ملابسه من المحل بفلوسه ويلبس اللي اشتراه فعلًا. الملابس بتبلى مع الشهور فيرجع يشتري.',
    helpAr: 'افتح بطاقة أي مواطن تشوف لبسه وحالته. سعر الزي هو سعر الملابس في البورصة يوم الشراء، من فلوس المواطن.',
  },
  {
    id: 'cafe_drinks',
    titleAr: 'مشروبات المقهى',
    benefitAr: 'مشروبات المقهى تُحضّر من مخزون مطبخ المقهى نفسه: خضروات يشتريها المقهى من مخزن المملكة بطلب شراء مدفوع، ومياه المملكة. إن نفدت المدخلات وقف المقهى بصدق، ولا يُقدَّم مشروب من الهواء.',
    helpAr: 'كل دورة (45 ثانية) تستهلك 1 خضروات من مخزن المقهى + 1 مياه وتنتج 2 مشروب، والمواطن الذي يدفع في المقهى يشرب واحداً حقيقياً من المخزن. الخضروات تصل إلى مطبخ المقهى على ظهور الحمّالين من مخزن المملكة — والمقهى الخاص يدفع ثمنها بالجملة من ماله هو.',
  },
  {
    id: 'restaurant_meals',
    titleAr: 'وجبات المطعم',
    benefitAr: 'أطباق المطعم تُطبخ من مخزون مطبخه هو: خبز ولحم غنم أو لحم بقر يشتريهما من مخزن المملكة بطلبات شراء مدفوعة. لا خبز أو لا لحم في المطبخ يعني لا وجبات — والمطعم يقف ويقول السبب.',
    helpAr: 'كل دورة (60 ثانية) تستهلك 1 خبز + 1 لحم (غنم أو بقر — الأرخص سعرًا في البورصة يومها) من مخزن المطعم + 1 مياه وتنتج 2 وجبة، والمواطن الذي يدفع في المطعم يأكل وجبة حقيقية من المخزن. الوجبة الواحدة لا تخلط النوعين في دورة واحدة.',
  },
  {
    id: 'food_channel',
    titleAr: 'طريق الأكل للمحلات',
    benefitAr: 'طريق الأكل: المنتج ← مخزن المملكة بالجملة ← المحلات بنقل مدفوع ← الأسرة. مفيش شراء مباشر من المخزن، واللي مش في المحل مش بيتباع.',
    helpAr: 'المحل والسوق بيبيعوا السمك والخضار والفاكهة واللحم بسعر البورصة نفسه للكل. لو في نقص، افتح المستشار تشوف السبب: المحل فاضي؟ النقل؟ المخزن؟ المنتج واقف؟',
  },
  {
    id: 'share_trading',
    titleAr: 'سجل الأنصبة وتداولها',
    benefitAr: 'حين يموت مالك أصل لا يُقسَّم (بيت أو مشروع) يرثه الورثة شركاء بأنصبة الفرائض الدقيقة — لا يُباع الأصل قسرًا ولا يُجمَّد: كل شريك يملك كسرًا حقيقيًا مسجلًا يستطيع بيعه لشريكه أو لغيره بسعر يعلنه.',
    helpAr: 'من تبويب «سجل الأنصبة» في دواوين القصر ترى كل أصل مشترك وشركاءه وأنصبتهم ونصيب بيت المال، وتسجّل عروض البيع وتقبلها. قاعدة الشفعة: عرض البيع يُفتح أولًا للشركاء الورثة وحدهم حتى نهاية شهر تسجيله، وبعده لأي بالغ قادر — والعقد فوري عند القبول (تقابض فوري) بالفضة المسجلة. حق السكن المحمي (أرملة وقُصّر) يبقى ملازمًا للنصيب ويمنع الإخلاء والبيع القسري مهما تداولت الأنصبة.',
  },
  {
    id: 'mizan',
    titleAr: 'ميزان المملكة',
    benefitAr: 'في بورصتك تقرأ ميزان مملكتك كاملًا: مؤشر سلة المعيشة واتجاهه، والأجر الحقيقي (ما يشتريه أجر العامل فعلًا لا رقمه)، وتغطية خزينتك بالأشهر، وأيام أكل مملكتك، والمسجل مقابل المتاح في كل جهة. الميزان يزن ويُعلن — والملك يحكم: لا عدّاد هنا يغيّر رقمًا في لعبتك.',
    helpAr: 'تحت العدّادات سطران وصفيان بلا حكم: نسبة التداول الفضي (رقم نرصده ولا نضبطه — سوقك هو من يحرّكه) ومتوسط بقاء القيمة عند المواطن قبل إنفاقها. وكاشفات الفشل الستّ (تضخم، انكماش، تضخم طبقي، تعذّر وصول، بطالة مهنية، وإجهاد الخزينة — تغطية خزينتك حين تهبط دون شهر ونصف من مصروفك) لا تفعل شيئًا إلا أن تُريك المرض بأرقامه — علاجها قراراتك أنت عبر السوق.',
  },
  {
    id: 'living_allowance',
    titleAr: 'معونة المعيشة',
    benefitAr: 'لا سعرين للخبز في مملكتك: الفقير والغني يدفعان سعر الرف الحقيقي نفسه. مساعدة الدولة تحويلٌ نقدي موثق اسمه «معونة معيشة»: أسرة دخلها المقاس دون كلفة سلة أساسياتها تأخذ الفرق بالضبط — وكل ذهب دخلٍ إضافي ينقص المعونة ذهبًا، فالعمل يظل أجدى دائمًا.',
    helpAr: 'الدخل يُقاس لا يُصرَّح: الأجر الفعّال لمهنة العامل الحقيقية كما يُدفع فعلًا (وللعامل الخاص: أجر إعلانه نفسه) + صافي دفاتر مشروعه المختومة. والسلة تُقاس بمؤشر كلفة المعيشة. مجموع المعونات في الشهر لا يتجاوز نسبة معلنة من إيراد خزينتك المسجل في الشهر الماضي — سقفٌ يمنع الثقب الدائم في كفة النقد.',
  },
  {
    id: 'wage_market',
    titleAr: 'أجور تتحرك بالسوق',
    benefitAr: 'أجر كل مهنة في مملكتك صار يستجيب لسوقها الحقيقي: مقاعد شاغرة كثيرة ومنتظرون قلّة فيرتفع أجر المنصب تدريجيًا، وفائض منتظرين فينخفض — بحدود معلنة وخطوة شهرية صغيرة، وفوق أرضيتك الملكية دائمًا: لا سوق ينزل بأجرٍ تحت ما قررته أنت حدًّا أدنى.',
    helpAr: 'كل شهر يقيس مكتب العمل كل مهنة بعدّاداتها الحقيقية: المقاعد القائمة في مبانيك، والشاغلون فعلًا، والمنتظرون المؤهلون في طابوره — نسبة الشغور تُوسَّط على ثلاثة شهور، والمعامل يتحرك نحو هدفه بعُشرٍ واحد كحد أقصى في الشهر، داخل نطاق [0.65 – 1.35] من أجر الجدول. الأجر الجديد يسري من الشهر التالي على المناصب المشغولة والوظائف الخاصة معًا؛ والمتأخرات المستحقة قديمًا تُدفع بسعر زمنها أبدًا — أجر العمل المنجز دينٌ ثابت لا يُعاد تسعيره. افتح مفتش مكتب العمل لترى لكل مهنة أجرها وسبب حركته بعدّاداته.',
  },
  {
    id: 'pasture_meat',
    titleAr: 'لحم الغنم ولحم البقر',
    benefitAr: 'المرعى لم يعد ينتج «لحمًا» بلا اسم: كل مرعى يربي قطيعًا واحدًا — أغنام تذبح لحم غنم، أو أبقار تذبح لحم بقر — والذبح حلال مسمّى، واللحم الذي يأكله شعبك معروف نوعه وسعره.',
    helpAr: 'مرعى الأغنام (كما كان): 1 خضروات ← 2 لحم غنم كل 120 ثانية. مرعى الأبقار: 2 خضروات ← 3 لحم بقر كل 240 ثانية، ولحم البقر أغلى في البورصة لأنه أبطأ إنتاجًا. افتح أي مرعى لترى قطيعه وتحوّله — التحويل يعيد دورة الإنتاج الحالية إلى الصفر لأن القطيع القديم يرحل.',
  },
  {
    id: 'tool_craft',
    titleAr: 'حرفة العدد والأدوات',
    benefitAr: 'لأدوات مملكتك الآن صانعون حقيقيون: الحدّاد يطرق الحديد أدواتٍ معدنية، والنجّار يصنع من الخشب أدواتٍ خشبية، والورشة العامة تجمع الاثنين — وعدّة كل مهنة في اللعبة (134 أداة في جدول وصفات واحد) لها صانع معروف ومدخلات معروفة، فلا أداة تظهر من الهواء.',
    helpAr: 'الحدّاد (عاملان، أجر 16): 1 حديد من مخزن المملكة ← 2 أداة كل 120 ثانية. النجّار (عامل واحد، أجر 12): 2 خشب ← 1 أداة كل 100 ثانية. الأدوات ترحل إلى مخزن المملكة مخزونًا واحدًا. وكل شهر تُصان عدّة أماكن العمل المشغّلة عند الحدّاد والنجّار برسوم قانون الأسعار الحي (عُشر سعر الأداة الحي × مؤشر ضغط الطلب)، وتسحب المواد المستهلكة (خيوط وصابون وحبر ونحوها) من مخزون الأدوات نفسه — مكان عمل بلا صيانة يُسجَّل متعذّرًا بصدق ولا يُخترع له بديل.',
  },
  {
    id: 'wealth_classes',
    titleAr: 'طبقات الشعب',
    benefitAr: 'شعبك صار له طبقات حقيقية مشتقة من حاله: بلا عمل، عاملة، متوسطة، أغنياء، مستثمرون. الطبقة لا تُمنح — تُحسب من ثروة المواطن ودخله وعمله ومشاريعه وملابسه، وترتفع وتنخفض مع حياته فعلاً.',
    helpAr: 'افتح بطاقة أي مواطن لترى طبقته وأسبابها سطرًا بسطر. الكريم يطعم قريبه الفقير من ماله، والجائع اليائس قد يسرق إن لم يكن أمينًا، والمشروع الذي يعجز صاحبه عن أجور عماله يُغلق.',
  },
  {
    id: 'kingdom_upkeep',
    titleAr: 'صيانة المملكة',
    benefitAr: 'مبانٍ أكثر وشعب أكبر وأرض أوسع تعني صيانة أغلى تُدفع شهريًا: مباني الملك وشروط المملكة من الخزينة، والمبنى الخاص يدفع صاحبه صيانته من ماله هو لا من الخزينة. مبنى لم تُدفع صيانته يتدهور ويقف عن العمل بصدق حتى تُدفع.',
    helpAr: 'الصيانة = نصف ذهب (50 فضة) لكل وحدة بناء على القطعة (عدا القصر؛ وقطعة بوحدتين تدفع عن الاثنتين) + نصف ذهب لكل 20 مواطنًا + نصف ذهب لكل 16 قطعة أرض مملوكة. وفي شهور التأسيس الأولى تُرحَّل تدريجيًا: الشهر الأول بلا صيانة، ثم ربع القيمة فنصفها فثلاثة أرباعها، وكاملة من الشهر الخامس. افتح القصر لترى توزيع الطبقات وصيانة الشهر القادم قبل أن تحين.',
  },
  {
    id: 'price_law',
    titleAr: 'قانون الأسعار',
    benefitAr: 'لا سعر ثابت في المملكة بعد اليوم: رسوم العيادة وتكاليف البناء وسعر الزي والحذاء كلها تتحرك مع أسعار البورصة الحية — ترتفع حين تغلو موادها وتنخفض حين ترخص. لكن النطاقات ليست واحدة: رسوم العيادة وكلف البناء محكومة بنطاق قانون الأسعار حول مرساها (من 80٪ إلى 125٪ من قيمتها المعتادة) دائمًا، أما سعرا الزي والحذاء فيتبعان سعر البورصة الحي كما هو — ونطاق البورصة نفسه يتّسع مع مستوى مملكتك: في المستوى الأول من 80٪ إلى 125٪ من المرساة، وفي المستوى الثاني من 60٪ إلى 160٪، فقد يبلغ الزي والحذاء 160٪ من مرساهما هناك.',
    helpAr: 'رسوم العيادة = رسم المرض × مؤشر أسعار المملكة، وكلفة البناء = كلفة المبنى × مؤشر مواده هو (الخشب يرفع المباني الخشبية ولا يمسّ الحجرية) — والمؤشران مضغوطان داخل نطاق المستوى الأول [0.8، 1.25] مهما تحركت البورصة. سعر الزي = سعر الملابس في البورصة يوم الشراء، وسعر الحذاء = سعر الأحذية في البورصة يوم شرائه. وعند أسعار المرساة تعود كل الأسعار لقيمها المعتادة بالضبط — فلا صدمة يوم تغيّر السوق.',
  },
  {
    id: 'business_requests',
    titleAr: 'طلبات الأعمال',
    benefitAr: 'لا يطلب مواطن أرضًا لمشروع إلا لسبب مسمّى من واقع المملكة: مخبز واقف لنقص الدقيق، أسر بلا طعام، عاطلون بلا عمل، أو بضاعة في المخزن بلا من يستهلكها. اقرأ السبب على البطاقة قبل أن توافق أو ترفض.',
    helpAr: 'كل طلب يحمل ثيمه وسبب الإشارة وخطة التمويل الذاتي (ثروة صاحبه مقابل الكلفة الكلية) والطاقم الذي سيحتاجه. الأهلية: بالغ 18+، ليس في طاقم مكتمل، يملك نصف الكلفة على الأقل، وطموحه فوق المتوسط أو له مهارة في المهنة. الرفض يُسجَّل بسببه، ويمنع طلبات نفس الثيم ثلاثة أشهر.',
  },
  {
    id: 'private_ownership',
    titleAr: 'المشروع الخاص وربحه',
    benefitAr: 'كل بضاعة تنتقل بين مالكين تُباع وتُشترى بسعر الجملة — مخبز خاص يشتري دقيق طاحونة الملك، وطاحونة خاصة تبيع خبزها للخزينة — ولا نقل مجاني بين مالكين. ودفتر أرباح كل مشروع يحسب صافي الشهر: مبيعات − مشتريات − أجور − صيانة.',
    helpAr: 'أجر العامل الخاص لا ينزل أبدًا عن الحد الأدنى الحيّ الذي يقرّره الملك بمرسومه (12 ذهبًا عند تكوين المملكة، ويستطيع الملك رفعه ولا يستطيع خفضه)، وصاحب المشروع يدفع صيانة مبناه من ماله هو لا من الخزينة. مشروع يعجز عن الأجور ثلاثة أشهر يُغلق، ومشروع بلا مبيعات ولا مخزون ثلاثة أشهر يُغلق، والمالك نفسه يستطيع طلب الإغلاق. عند الإغلاق تُباع البضاعة المتبقية بسعر الجملة، وتُسدَّد الأجور المتأخرة أولاً، والباقي للمالك.',
  },
  {
    id: 'complete_family',
    titleAr: 'الأسرة الكاملة',
    benefitAr: 'كل مواطن يعيش داخل أسرة حقيقية: زوج وأبوان وأبناء مرتبطون ببعضهم. طعام البيت يُشترى مرة واحدة للأسرة كلها من مال أربابها، والأطفال يحملهم والداهم حتى يكبروا ويستقلوا.',
    helpAr: 'افتح بطاقة أي مواطن لترى أسرته كاملة واضغط اسم أي فرد لتنتقل إلى بطاقته. مراحل العمر: طفل (حتى 13) ثم شاب (14-17) ثم بالغ (18-59) ثم مُسنّ (60+). وكل تغيّر في عدد السكان له سبب مسمّى: مولود أو وافد أو وفاة أو مغادرة — لا نمو من العدم.',
  },
  {
    id: 'inheritance',
    titleAr: 'الميراث وتوزيع التركات',
    benefitAr: 'حين يموت مواطن لا تتبخر ثروته ولا تُخلق من العدم: تُحسب تركته من ماله الحقيقي وأراضيه ومشاريعه وملابسه، وتُوزّع على ورثته الأحياء بفرائض علم الفرائض الدقيقة — فروض مقدّرة وحجب وعصبة وعول وردّ، بحساب كسور صحيح لا أوزان مخترعة — وما لم يصل إلى وارث يعود إلى بيت المال (قصر الشعب). والأصول التي لا تُقسَّم (بيت أو أرض أو مشروع) لا تُباع قسرًا ولا تُجمَّد: يملكها الورثة شركاء بأنصبة كسرية مسجّلة، ويُدير المشترك منها وكيلٌ من الشركاء، وبيت الأسرة يحمل حقّ سكن محميًّا للأرملة والقُصّر يمنع الإخلاء والبيع القسري.',
    helpAr: 'قبل الفرائض ترتيب ثابت: تجهيز الجنازة، ثم الديون، ثم الوصية في حدود الثلث — وهذه المراحل الثلاث تُسجَّل صفرًا اليوم، فلا رسم جنازة ولا ديون على المواطنين ولا وصايا في المملكة بعد. الكسور تتحوّل إلى فضة بأكبر باقٍ، فتُحفَظ التركة لآخر فضة. نصيب القاصر (دون 18) لا يدخل جيبه: يبقى أمانة فضّة لدى قصر الشعب حتى يبلغ الرشد فيُصرف له كاملًا. ومن مات بلا وارث حيّ تؤول تركته كلّها إلى قصر الشعب وتُسجَّل باسمه. والأنصبة تُتداول بين الشركاء بالشفعة — لهم أولًا حتى نهاية شهر العرض — وبعقد فوري بالفضة. افتح «السجل الأبدي» في قصر الشعب لترى كل تركة ومن أخذ ماذا بالضبط.',
  },
  {
    id: 'cemetery',
    titleAr: 'المقبرة وزيارة القبور',
    benefitAr: 'لكل متوفى قبر باسمه في مقبرة المملكة، مرتبط بسجله الأبدي — الاسم والتواريخ من مصدر واحد فلا يكذب القبر أبدًا. وأهل المتوفى وأحباؤه يزورون قبره بدافع روابطهم الحقيقية به وحزنهم عليه وقرب بيوتهم من المقبرة.',
    helpAr: 'ابنِ المقبرة من قائمة البناء (فئة الرفاهية) — القطعة الواحدة تسع 30 قبرًا. إن امتلأت أو لم توجد مقبرة، يبقى المتوفى بلا قبر ويصلك تنبيه من السجل المدني حتى تبني أو توسّع. افتح المقبرة أو السجل الأبدي لترى القبور والزيارات.',
  },
  {
    id: 'health',
    titleAr: 'صحة المواطن',
    benefitAr: 'صحة كل مواطن محسوبة من حياته الحقيقية: بنيته الموروثة من أهله، غذاؤه في الأيام الأخيرة، سنّه، سكنه، ومرضه إن مرض. لا رقم يُلصق عشوائيًا — افتح بطاقته ترى العوامل التي صنعت صحته سطرًا بسطر.',
    helpAr: 'الأمراض لا تظهر من العدم: الجوع الطويل يجلب سوء التغذية، ومخالطة مريض تنقل العدوى لأهل بيته وزملاء عمله، والعمل الشاق يصيب عامله، والحرّ يضرب من يعمل تحت الشمس. والمرض يبطئ إنتاج صاحبه فعلًا، والشديد منه قد يقتله إن أُهمل.',
  },
  {
    id: 'clinic',
    titleAr: 'العيادة والدواء',
    benefitAr: 'الخزينة بتستورد الدواء بفلوس حقيقية، وكل مريض بيتعالج بيستهلك دواء من العيادة ويدفع رسمًا. لو ما قدرش، أهله يدفعوا، ولو ما قدروش بيتعالج ويتسجل إعفاء. عيادة من غير طبيب أو دواء مش بتعالج حد وبتقول السبب.',
    helpAr: 'الطبيب بيعالج لحد 12 مريض في الشهر، والأشد مرضًا الأول. افتح العيادة تشوف الدواء ومين اتعالج ومين استنى. أدواته عدّته بس، مش شرط علاج.',
  },
  {
    id: 'citizen_drive',
    titleAr: 'لماذا يفعل ما يفعل؟ — المزاج والدافع',
    benefitAr: 'لكل مواطن مزاج قصير المدى يولد من ذكرياته الحقيقية وحدها: فرحة زواج أو مولود ترفعه، وفقد عزيز يُحزنه، ثم يهدأ مع مرور الشهور. والمزاج يلوّن قراراته بصدق: الحزين يعزف عن الترفيه، والفرحان يقصد مكانه المفضل.',
    helpAr: 'في بطاقة المواطن سطر «لماذا؟» يخبرك بأقوى دافع عنده الآن — طعام أو عمل أو عبادة أو ترفيه أو أسرة أو راحة — محسوبًا من نفس الأرقام التي تحركه فعلًا: رضاه عن الطعام، وظيفته وطموحه، تقواه، مكانه المفضل، أسرته، صحته وسنّه، ومزاجه.',
  },
];

// ── Construction / hydration ─────────────────────────────────────────────

export function createEmptyChainTotals(): ChainTotals {
  return {
    wheatHarvested: 0,
    wheatConsumedByMill: 0,
    flourProduced: 0,
    flourConsumedByBakery: 0,
    breadProduced: 0,
    breadDeliveredToWarehouse: 0,
    wheatDeliveredToWarehouse: 0,
    flourDeliveredToWarehouse: 0,
    waterConsumed: 0,
    prayerBonusWheat: 0,
    prayerBonusFlour: 0,
    prayerBonusBread: 0,
    cottonHarvested: 0,
    cottonConsumedByWeaver: 0,
    flaxHarvested: 0,
    flaxConsumedByWeaver: 0,
    flaxDeliveredToWarehouse: 0,
    clothProduced: 0,
    clothConsumedByFactory: 0,
    clothesProduced: 0,
    cottonDeliveredToWarehouse: 0,
    clothDeliveredToWarehouse: 0,
    clothesDeliveredToWarehouse: 0,
    clothesSoldToCitizens: 0,
    mealsProduced: 0,
    mealsConsumedByCitizens: 0,
    mealsDiscarded: 0,
    drinksProduced: 0,
    drinksConsumedByCitizens: 0,
    drinksDiscarded: 0,
    cropsConsumedByCafe: 0,
    breadConsumedByRestaurant: 0,
    lambConsumedByRestaurant: 0,
    beefConsumedByRestaurant: 0,
    // Chain Step 3, chain-plan element 5 (leather → shoes): the
    // slaughter-cycle counters are the sole source for creating hide;
    // the rest ledger the tannery and the shoe workshop.
    pastureCyclesSheep: 0,
    pastureCyclesCattle: 0,
    hideConsumedByTannery: 0,
    leatherProduced: 0,
    leatherConsumedByShoemaker: 0,
    shoesProduced: 0,
    shoesSoldToCitizens: 0,
    leatherDeliveredToWarehouse: 0,
    shoesDeliveredToWarehouse: 0,
    prayerBonusLeather: 0,
    prayerBonusShoes: 0,
    ironConsumedByBlacksmith: 0,
    woodConsumedByCarpenter: 0,
    toolsProduced: 0,
    toolsDeliveredToWarehouse: 0,
    prayerBonusTools: 0,
    foodUnitsRestocked: 0,
    wholesaleToTreasuryGold: 0,
    prayerBonusCotton: 0,
    prayerBonusFlax: 0,
    prayerBonusCloth: 0,
    prayerBonusClothes: 0,
    prayerBonusMeal: 0,
    prayerBonusDrink: 0,
    seedsSelected: 0,
    seedsConsumedByFarm: 0,
    wheatToSeed: 0,
  };
}

export function createEmptyChainState(): ChainState {
  return {
    stores: {},
    jobs: [],
    progress: {},
    nextJobId: 1,
    tick: 0,
    totals: createEmptyChainTotals(),
    specializationByProvince: {},
  };
}

export const CHAIN_RESOURCE_KEYS: readonly ChainResourceKey[] = [
  'seeds',
  'wheat',
  'flour',
  'bread',
  'cotton',
  'flax',
  'cloth',
  'clothes',
  'hide',
  'leather',
  'shoes',
  'tools',
  'meal',
  'drink',
  // Chain Step 3, chain-plan element 7 (B23): the raw foods ride
  // restock legs and sit on shelves — they are chain resources.
  'fish',
  'crops',
  'fruit',
  'dates',
  'honey',
  'tea',
  'wool',
  'brick',
  'glass',
  'coal',
  'steel',
  'rubber',
  'gears',
  'lamb',
  'beef',
  'oil',
  'jewelry',
];

function emptyStore(): BuildingStore {
  return {
    seeds: 0,
    wheat: 0,
    flour: 0,
    bread: 0,
    cotton: 0,
    flax: 0,
    cloth: 0,
    clothes: 0,
    hide: 0,
    leather: 0,
    shoes: 0,
    tools: 0,
    meal: 0,
    drink: 0,
    fish: 0,
    crops: 0,
    fruit: 0,
    dates: 0,
    honey: 0,
    tea: 0,
    wool: 0,
    brick: 0,
    glass: 0,
    coal: 0,
    steel: 0,
    rubber: 0,
    gears: 0,
    lamb: 0,
    beef: 0,
    oil: 0,
    jewelry: 0,
  };
}

/**
 * Fill any missing good with 0 — stores written by older builds (or
 * injected by harnesses) may carry only the Prompt 7 fields, and chain
 * arithmetic must never see undefined.
 */
// V3.158 perf: identity set of stores already proven complete and
// normalized, so a chain tick can share them copy-on-write instead
// of validating + cloning every store every second. A store enters
// only through normalizeStore/emptyStore output below; any forged
// or partial object misses the set and takes the exact rebuild.
const NORMALIZED_STORES = new WeakSet<BuildingStore>();
export function isNormalizedStore(store: BuildingStore): boolean {
  return NORMALIZED_STORES.has(store);
}
export function normalizeStore(store: Partial<BuildingStore> | undefined): BuildingStore {
  if (!store) { const e = emptyStore(); NORMALIZED_STORES.add(e); return e; }
  // V3.159 perf: a store already proven normalized (V3.158 identity
  // set) clones by spread directly — revalidating every key on
  // every read was ~2s of the welfare cert cell. Exact: the COW
  // tick already shares marked stores without revalidation, and
  // mutations only enter through the storeOf clone door.
  if (NORMALIZED_STORES.has(store as BuildingStore)) {
    const c = { ...(store as BuildingStore) };
    NORMALIZED_STORES.add(c);
    return c;
  }
  // V3.114 perf: a complete, already-normalized store (the tick-to-
  // tick common case) clones by spread; anything partial/forged
  // takes the exact rebuild path below, extra keys dropped as before.
  let complete = Object.keys(store).length === CHAIN_RESOURCE_KEYS.length;
  if (complete) {
    for (const key of CHAIN_RESOURCE_KEYS) {
      const value = store[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || Math.floor(value) !== value) {
        complete = false; break;
      }
    }
  }
  if (complete) { const c = { ...(store as BuildingStore) }; NORMALIZED_STORES.add(c); return c; }
  const out = emptyStore();
  for (const key of CHAIN_RESOURCE_KEYS) {
    const value = store[key];
    out[key] =
      typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }
  NORMALIZED_STORES.add(out);
  return out;
}

const EMPTY_STORE_READ: BuildingStore = emptyStore();

export function slotTheme(cube: Cube, slot: SlotIndex): ThemeId | null {
  return slot === 0 ? cube.themeId : cube.secondThemeId;
}

// V3.152 perf: cube ids are dense grid indices (0..143, forced by
// sanitizeCubesOnHydrate), so a tick lookup is a direct array read
// verified by id; building a Map of every cube per chain tick was
// ~7% of the welfare cert cell. Any non-dense layout falls back to
// the exact Map semantics (missing id = undefined).
export function cubeLookup(cubes: Cube[]): { get: (id: number) => Cube | undefined } {
  let fallback: Map<number, Cube> | null = null;
  return {
    get: (id: number): Cube | undefined => {
      const direct = cubes[id];
      if (direct && direct.id === id) return direct;
      if (!fallback) fallback = new Map(cubes.map((c) => [c.id, c]));
      return fallback.get(id);
    },
  };
}

export function chainSlotKeys(cubes: Cube[]): Set<string> {
  const keys = new Set<string>();
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      if (isChainStoreTheme(slotTheme(cube, slot))) keys.add(makeSlotKey(cube.id, slot));
    }
  }
  return keys;
}

function sanitizeAmount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  // Anti-forgery ceiling ONLY. The legacy 600/good count must not
  // silently delete a shop/warehouse stock the physical 20/40 kg law
  // allows (600 seeds = 15 kg in a 20 kg shop); storage inflow stops
  // by weight/volume, non-storage stores by STORE_CAPACITY_PER_GOOD.
  return Math.max(0, Math.min(100_000, Math.floor(value)));
}

// Chain Step 3 (element 2 M4/M5): a frozen purchase order is whole
// only when both seats are the treasury or a finite citizen id and
// the price is a finite non-negative number. Anything else is a
// forged or half-written order — dropped, never repaired.
function isValidTransportOrder(value: unknown): value is TransportOrder {
  if (!value || typeof value !== 'object') return false;
  const o = value as Partial<TransportOrder>;
  const seatOk = (s: unknown): boolean =>
    s === 'treasury' ||
    (typeof s === 'number' && Number.isFinite(s) && Math.floor(s) === s);
  const legacy = o as unknown as { priceGold?: unknown };
  const priceOk =
    (typeof o.priceSilver === 'number' && Number.isFinite(o.priceSilver) && o.priceSilver >= 0) ||
    (typeof legacy.priceGold === 'number' && Number.isFinite(legacy.priceGold) && legacy.priceGold >= 0);
  return seatOk(o.payer) && seatOk(o.payee) && priceOk;
}

function sanitizeTotal(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}

/** V3.470: cycle progress advances by a fractional pace (worker pace
 *  factor x path multiplier), so it revives fractional — flooring it
 *  stole the worked fraction of every cycle on each re-entry. The
 *  tick already clamps progress to the cycle length. */
function sanitizeProgress(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

/** V3.470: wholesale treasury gold is recorded as silver/100, so it
 *  revives on the copper step (0.005 gold), never floored to whole
 *  gold — sub-gold wholesale earnings are real record. */
function sanitizeWholesaleGold(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value * 200) / 200);
}

/**
 * Hydrate-safe: an old save (pre-Prompt-7) has no chain state at all and
 * gets a clean empty one; a corrupt/partial one is clamped field by field.
 * Stores/jobs pointing at buildings that no longer exist are dropped —
 * during live play their goods were already returned to the warehouse by
 * the demolition cleanup, so nothing is silently destroyed here.
 */
export function sanitizeChainStateOnHydrate(
  raw: unknown,
  cubes: Cube[],
  // V3.88: when the living registry is known (live + offline load
  // always pass it), a carrier id must name a real eligible citizen
  // and may carry only ONE leg — forged/dead/duplicate carriers turn
  // the leg into an honest wait, goods preserved, never a substitute.
  citizens?: Citizen[]
): ChainState {
  const base = createEmptyChainState();
  if (!raw || typeof raw !== 'object') return base;
  const data = raw as Partial<ChainState>;
  const validKeys = chainSlotKeys(cubes);
  const cubeIds = new Set(cubes.map((c) => c.id));

  if (data.stores && typeof data.stores === 'object') {
    for (const [key, store] of Object.entries(data.stores)) {
      if (!validKeys.has(key) || !store || typeof store !== 'object') continue;
      const s = store as Partial<BuildingStore>;
      base.stores[key] = {
        seeds: sanitizeAmount(s.seeds),
        wheat: sanitizeAmount(s.wheat),
        flour: sanitizeAmount(s.flour),
        bread: sanitizeAmount(s.bread),
        cotton: sanitizeAmount(s.cotton),
        flax: sanitizeAmount(s.flax),
        cloth: sanitizeAmount(s.cloth),
        clothes: sanitizeAmount(s.clothes),
        hide: sanitizeAmount(s.hide),
        leather: sanitizeAmount(s.leather),
        shoes: sanitizeAmount(s.shoes),
        tools: sanitizeAmount(s.tools),
        meal: sanitizeAmount(s.meal),
        drink: sanitizeAmount(s.drink),
        fish: sanitizeAmount(s.fish),
        crops: sanitizeAmount(s.crops),
        fruit: sanitizeAmount(s.fruit),
        dates: sanitizeAmount(s.dates),
        honey: sanitizeAmount(s.honey),
        tea: sanitizeAmount(s.tea),
        wool: sanitizeAmount(s.wool),
        brick: sanitizeAmount(s.brick),
        glass: sanitizeAmount(s.glass),
        coal: sanitizeAmount(s.coal),
        steel: sanitizeAmount(s.steel),
        rubber: sanitizeAmount(s.rubber),
        gears: sanitizeAmount(s.gears),
        lamb: sanitizeAmount(s.lamb),
        beef: sanitizeAmount(s.beef),
        oil: sanitizeAmount(s.oil),
        jewelry: sanitizeAmount(s.jewelry),
      };
    }
  }

  if (Array.isArray(data.jobs)) {
    const claimedCarriers = new Set<number>();
    const citizenById = citizens
      ? new Map(citizens.map((c) => [c.id, c]))
      : null;
    for (const rawJob of data.jobs) {
      if (!rawJob || typeof rawJob !== 'object') continue;
      const j = rawJob as Partial<TransportJob>;
      const resourceOk =
        typeof j.resource === 'string' &&
        (CHAIN_RESOURCE_KEYS as readonly string[]).includes(j.resource);
      if (!resourceOk) continue;
      if (!cubeIds.has(j.fromCubeId as number) || !cubeIds.has(j.toCubeId as number)) continue;
      const amount = sanitizeAmount(j.amount);
      if (amount <= 0) continue;
      const depart = sanitizeTotal(j.departTick);
      const arrive = sanitizeTotal(j.arriveTick);
      // V3.88 identity gate at the save boundary.
      const rawCarrierId =
        typeof j.carrierCitizenId === 'number' && Number.isFinite(j.carrierCitizenId)
          ? Math.floor(j.carrierCitizenId)
          : null;
      let carrierCitizenId: number | null = rawCarrierId;
      let carrierWaitReasonAr: string | undefined =
        typeof j.carrierWaitReasonAr === 'string' && j.carrierWaitReasonAr.length <= 300
          ? j.carrierWaitReasonAr : undefined;
      if (citizenById) {
        const citizen = rawCarrierId !== null
          ? citizenById.get(rawCarrierId) : undefined;
        if (!citizen || !isEligibleCarrier(citizen)
          || claimedCarriers.has(rawCarrierId as number)) {
          carrierCitizenId = null;
          carrierWaitReasonAr = CARRIER_WAIT_REASON_AR;
        } else {
          claimedCarriers.add(rawCarrierId as number);
          carrierWaitReasonAr = undefined;
        }
      } else if (carrierCitizenId === null && !carrierWaitReasonAr) {
        carrierWaitReasonAr = CARRIER_WAIT_REASON_AR;
      }
      base.jobs.push({
        id: sanitizeTotal(j.id),
        resource: j.resource as ChainResourceKey,
        amount,
        fromKey: typeof j.fromKey === 'string' ? j.fromKey : 'warehouse',
        // V3.83: a returning/return_blocked load is bound HOME by
        // construction — a forged save pointing it at the shop is
        // corrected, never honoured as a delivery.
        toKey: (j.phase === 'returning' || j.phase === 'return_blocked')
          ? (typeof j.fromKey === 'string' ? j.fromKey : 'warehouse')
          : (typeof j.toKey === 'string' ? j.toKey : 'warehouse'),
        fromCubeId: j.fromCubeId as number,
        toCubeId: (j.phase === 'returning' || j.phase === 'return_blocked')
          ? (j.fromCubeId as number)
          : (j.toCubeId as number),
        departTick: depart,
        arriveTick: Math.max(depart, arrive),
        carrierCitizenId,
        ...(carrierWaitReasonAr ? { carrierWaitReasonAr } : {}),
        ...(typeof j.routeWaitReasonAr === 'string' && j.routeWaitReasonAr.length <= 300
          ? { routeWaitReasonAr: j.routeWaitReasonAr } : {}),
        ...(typeof j.routeSignature === 'string' && j.routeSignature.length <= 32
          ? { routeSignature: j.routeSignature } : {}),
        pathCells: Math.max(1, sanitizeTotal(j.pathCells)),
        ...(j.phase === 'to_source' || j.phase === 'loading' || j.phase === 'to_dest' || j.phase === 'unloading' || j.phase === 'returning' || j.phase === 'return_blocked'
          ? { phase: j.phase } : {}),
        ...(typeof j.requestId === 'string' && j.requestId.length <= 80 ? { requestId: j.requestId } : {}),
        weightGrams: amount * GOOD_PHYSICAL[j.resource as ChainResourceKey].weightGrams,
        volumeMl: amount * GOOD_PHYSICAL[j.resource as ChainResourceKey].volumeMl,
        // V3.83: destination claim recomputed, never trusted from save.
        ...incomingStamp(j.resource as ChainResourceKey, amount),
        ...(typeof j.transportCostSilver === 'number' && Number.isFinite(j.transportCostSilver)
          ? { transportCostSilver: Math.max(0, j.transportCostSilver) } : {}),
        ...(typeof j.carrierFatigue === 'number' && Number.isFinite(j.carrierFatigue)
          ? { carrierFatigue: Math.max(0, Math.min(100, j.carrierFatigue)) } : {}),
        ...(typeof j.queueDelayTicks === 'number' && Number.isFinite(j.queueDelayTicks)
          ? { queueDelayTicks: Math.max(0, Math.min(60, Math.floor(j.queueDelayTicks))) } : {}),
        // Chain Step 3 (element 2 M4/M5): a frozen purchase order
        // survives a load only when it is whole — both seats known,
        // a finite non-negative price. A forged or half-written order
        // is dropped, never repaired: the leg then runs free (the
        // legacy behaviour) instead of paying a stranger.
        ...(isValidTransportOrder(j.order)
          ? { order: {
              payer: j.order.payer, payee: j.order.payee,
              priceSilver: typeof j.order.priceSilver === 'number'
                ? j.order.priceSilver
                : ((j.order as unknown as { priceGold: number }).priceGold * 100),
            } }
          : {}),
      });
    }
  }

  if (data.progress && typeof data.progress === 'object') {
    for (const [key, value] of Object.entries(data.progress)) {
      if (!validKeys.has(key)) continue;
      base.progress[key] = sanitizeProgress(value);
    }
  }

  const maxJobId = base.jobs.reduce((m, j) => Math.max(m, j.id), 0);
  base.nextJobId = Math.max(sanitizeTotal(data.nextJobId), maxJobId + 1, 1);
  base.tick = sanitizeTotal(data.tick);

  if (data.totals && typeof data.totals === 'object') {
    const t = data.totals as Partial<ChainTotals>;
    base.totals = {
      wheatHarvested: sanitizeTotal(t.wheatHarvested),
      wheatConsumedByMill: sanitizeTotal(t.wheatConsumedByMill),
      flourProduced: sanitizeTotal(t.flourProduced),
      flourConsumedByBakery: sanitizeTotal(t.flourConsumedByBakery),
      breadProduced: sanitizeTotal(t.breadProduced),
      breadDeliveredToWarehouse: sanitizeTotal(t.breadDeliveredToWarehouse),
      wheatDeliveredToWarehouse: sanitizeTotal(t.wheatDeliveredToWarehouse),
      flourDeliveredToWarehouse: sanitizeTotal(t.flourDeliveredToWarehouse),
      waterConsumed: sanitizeTotal(t.waterConsumed),
      prayerBonusWheat: sanitizeTotal(t.prayerBonusWheat),
      prayerBonusFlour: sanitizeTotal(t.prayerBonusFlour),
      prayerBonusBread: sanitizeTotal(t.prayerBonusBread),
      cottonHarvested: sanitizeTotal(t.cottonHarvested),
      cottonConsumedByWeaver: sanitizeTotal(t.cottonConsumedByWeaver),
      flaxHarvested: sanitizeTotal(t.flaxHarvested),
      flaxConsumedByWeaver: sanitizeTotal(t.flaxConsumedByWeaver),
      flaxDeliveredToWarehouse: sanitizeTotal(t.flaxDeliveredToWarehouse),
      clothProduced: sanitizeTotal(t.clothProduced),
      clothConsumedByFactory: sanitizeTotal(t.clothConsumedByFactory),
      clothesProduced: sanitizeTotal(t.clothesProduced),
      cottonDeliveredToWarehouse: sanitizeTotal(t.cottonDeliveredToWarehouse),
      clothDeliveredToWarehouse: sanitizeTotal(t.clothDeliveredToWarehouse),
      clothesDeliveredToWarehouse: sanitizeTotal(t.clothesDeliveredToWarehouse),
      clothesSoldToCitizens: sanitizeTotal(t.clothesSoldToCitizens),
      mealsProduced: sanitizeTotal(t.mealsProduced),
      mealsConsumedByCitizens: sanitizeTotal(t.mealsConsumedByCitizens),
      mealsDiscarded: sanitizeTotal(t.mealsDiscarded),
      drinksProduced: sanitizeTotal(t.drinksProduced),
      drinksConsumedByCitizens: sanitizeTotal(t.drinksConsumedByCitizens),
      drinksDiscarded: sanitizeTotal(t.drinksDiscarded),
      cropsConsumedByCafe: sanitizeTotal(t.cropsConsumedByCafe),
      breadConsumedByRestaurant: sanitizeTotal(t.breadConsumedByRestaurant),
      lambConsumedByRestaurant:
        sanitizeTotal(t.lambConsumedByRestaurant) +
        // Legacy pre-split total: every old pasture was a sheep pasture.
        sanitizeTotal(
          (t as { meatConsumedByRestaurant?: unknown }).meatConsumedByRestaurant
        ),
      beefConsumedByRestaurant: sanitizeTotal(t.beefConsumedByRestaurant),
      // Chain Step 3, chain-plan element 5 (leather → shoes): the
      // slaughter-cycle counters and the leather ledger. A forged save
      // may carry any counter value — the hide STOCK itself is cut to
      // the documented output separately (capHideToDocumentedCycles,
      // applied at hydrate after the warehouse is cleaned).
      pastureCyclesSheep: sanitizeTotal(t.pastureCyclesSheep),
      pastureCyclesCattle: sanitizeTotal(t.pastureCyclesCattle),
      hideConsumedByTannery: sanitizeTotal(t.hideConsumedByTannery),
      leatherProduced: sanitizeTotal(t.leatherProduced),
      leatherConsumedByShoemaker: sanitizeTotal(t.leatherConsumedByShoemaker),
      shoesProduced: sanitizeTotal(t.shoesProduced),
      shoesSoldToCitizens: sanitizeTotal(t.shoesSoldToCitizens),
      leatherDeliveredToWarehouse: sanitizeTotal(t.leatherDeliveredToWarehouse),
      shoesDeliveredToWarehouse: sanitizeTotal(t.shoesDeliveredToWarehouse),
      prayerBonusLeather: sanitizeTotal(t.prayerBonusLeather),
      prayerBonusShoes: sanitizeTotal(t.prayerBonusShoes),
      ironConsumedByBlacksmith: sanitizeTotal(t.ironConsumedByBlacksmith),
      woodConsumedByCarpenter: sanitizeTotal(t.woodConsumedByCarpenter),
      toolsProduced: sanitizeTotal(t.toolsProduced),
      toolsDeliveredToWarehouse: sanitizeTotal(t.toolsDeliveredToWarehouse),
      prayerBonusTools: sanitizeTotal(t.prayerBonusTools),
      foodUnitsRestocked: sanitizeTotal(t.foodUnitsRestocked),
      wholesaleToTreasuryGold: sanitizeWholesaleGold(t.wholesaleToTreasuryGold),
      prayerBonusCotton: sanitizeTotal(t.prayerBonusCotton),
      prayerBonusFlax: sanitizeTotal(t.prayerBonusFlax),
      prayerBonusCloth: sanitizeTotal(t.prayerBonusCloth),
      prayerBonusClothes: sanitizeTotal(t.prayerBonusClothes),
      prayerBonusMeal: sanitizeTotal(t.prayerBonusMeal),
      prayerBonusDrink: sanitizeTotal(t.prayerBonusDrink),
      seedsSelected: sanitizeTotal(t.seedsSelected),
      wheatToSeed: sanitizeTotal(t.wheatToSeed),
      seedsConsumedByFarm: sanitizeTotal(t.seedsConsumedByFarm),
    };
  }

  // V3.77: warehouse->shop links survive only same-owner; a forged
  // cross-owner link is dropped at the gate, never served.
  if (data.storageLinks && typeof data.storageLinks === 'object') {
    const facilities = deriveStorageFacilities(cubes, base.stores, makeSlotKey);
    const links: Record<string, string[]> = {};
    for (const [whKey, shopKeys] of Object.entries(data.storageLinks)) {
      const wh = facilities.find((f) => f.key === whKey && f.kind === 'warehouse');
      if (!wh || !Array.isArray(shopKeys)) continue;
      const resolved = resolveLinkedShops(
        wh, facilities, shopKeys.filter((k): k is string => typeof k === 'string')
      );
      links[whKey] = resolved.shops.map((x) => x.key);
    }
    if (Object.keys(links).length > 0) base.storageLinks = links;
  }
  if (Array.isArray(data.storageAgreements)) {
    const seatOk = (v: unknown): boolean =>
      v === 'treasury' || (typeof v === 'number' && Number.isFinite(v) && Math.floor(v) === v);
    const agreements = data.storageAgreements.filter((a) =>
      a && typeof a === 'object'
      && typeof a.id === 'string' && a.id.length <= 80
      && (a.kind === 'partnership' || a.kind === 'rent' || a.kind === 'supply' || a.kind === 'sale')
      && seatOk(a.grantorOwner) && seatOk(a.granteeOwner)
      && a.grantorOwner !== a.granteeOwner
      && typeof a.facilityKey === 'string' && validKeys.has(a.facilityKey)
      && Number.isFinite(a.startsTick) && Number.isFinite(a.expiresTick)
      && a.expiresTick >= a.startsTick
    ).slice(0, 64);
    if (agreements.length > 0) base.storageAgreements = agreements;
  }

  if (data.specializationByProvince && typeof data.specializationByProvince === 'object') {
    for (const [key, value] of Object.entries(data.specializationByProvince)) {
      const id = Number(key);
      if (Number.isInteger(id) && typeof value === 'string' && value.length <= 40) {
        base.specializationByProvince[id] = value;
      }
    }
  }

  // V3.88: the no-carrier wait survives a reload with its reason.
  const tw = data.transportWait;
  if (tw && typeof tw === 'object'
    && typeof tw.reasonAr === 'string' && tw.reasonAr.length <= 300
    && typeof tw.resource === 'string'
    && (CHAIN_RESOURCE_KEYS as readonly string[]).includes(tw.resource)
    && typeof tw.fromKey === 'string' && typeof tw.toKey === 'string') {
    base.transportWait = {
      reasonAr: tw.reasonAr,
      sinceTick: sanitizeTotal(tw.sinceTick),
      resource: tw.resource as ChainResourceKey,
      fromKey: tw.fromKey,
      toKey: tw.toKey,
    };
  }

  return base;
}

/**
 * Chain Step 3, chain-plan element 5 (leather → shoes) — the hide bound.
 * The slaughter-cycle counters are the SOLE source for creating hide:
 * a save carrying more hide stock than its documented cycles produced
 * (minus what the tannery consumed) was edited by hand. Cut the excess
 * from the WAREHOUSE first (the most liquid stock), then from the
 * in-flight legs, then from the building stores (in slot order) — an
 * honest kingdom never loses a hide it earned, because its total never
 * exceeds its documented output. Returns the cut amount (0 when the
 * save is honest). Pure: the caller passes the hydrated warehouse,
 * stores and jobs and adopts the result.
 */
export function capHideToDocumentedCycles(
  warehouse: Warehouse,
  totals: ChainTotals,
  stores: Record<string, BuildingStore>,
  jobs: TransportJob[],
  // Decision 136: hide credited by the level-2 materials grant is a
  // DOCUMENTED source beside the slaughter cycles — the caller passes
  // the credited amount (500) so a granted hide is never confiscated
  // on reload; forged hide beyond cycles + grant is still cut.
  documentedGrantHide = 0
): {
  warehouse: Warehouse;
  stores: Record<string, BuildingStore>;
  jobs: TransportJob[];
  cut: number;
} {
  const produced = totals.pastureCyclesSheep * 1 + totals.pastureCyclesCattle * 2;
  const allowed = Math.max(
    0,
    produced - totals.hideConsumedByTannery + Math.max(0, Math.floor(documentedGrantHide))
  );
  let held =
    (warehouse.hide ?? 0) +
    jobs.reduce((a, j) => a + (j.resource === 'hide' ? j.amount : 0), 0) +
    Object.values(stores).reduce((a, s) => a + (s.hide ?? 0), 0);
  let excess = Math.max(0, held - allowed);
  if (excess === 0) return { warehouse, stores, jobs, cut: 0 };
  const cut = excess;
  // 1) The warehouse first.
  const warehouseHide = warehouse.hide ?? 0;
  const warehouseCut = Math.min(excess, warehouseHide);
  excess -= warehouseCut;
  const nextWarehouse = { ...warehouse, hide: warehouseHide - warehouseCut };
  // 2) Then the in-flight legs (the most transient stock).
  let nextJobs = jobs;
  if (excess > 0) {
    nextJobs = jobs.map((j) => {
      if (excess <= 0 || j.resource !== 'hide' || j.amount <= 0) return j;
      const c = Math.min(excess, j.amount);
      excess -= c;
      return { ...j, amount: j.amount - c };
    });
  }
  // 3) Then the building stores, in slot order.
  let nextStores = stores;
  if (excess > 0) {
    nextStores = { ...stores };
    for (const key of Object.keys(nextStores).sort()) {
      if (excess <= 0) break;
      const s = nextStores[key];
      const h = s.hide ?? 0;
      if (h <= 0) continue;
      const c = Math.min(excess, h);
      excess -= c;
      nextStores[key] = { ...s, hide: h - c };
    }
  }
  return { warehouse: nextWarehouse, stores: nextStores, jobs: nextJobs, cut };
}

// ── Street transit paths (truth layer) ───────────────────────────────────
// Mirrors isCellBlockedForTransit in src/world3d/streetPathing.ts for owned
// land: sea and full-footprint buildings (except walkable fields) block.
// V3.109 divergence, measured seed11 no-tax: a citizen's frontier plot
// touches the kingdom only at a corner (V3.102), so the owned-only law
// gave palace->shop path null forever — genesis seeds never left the
// warehouse, wheat farms starved no_seeds, and every chain project died
// no-sale at age 2 months while its owner still held cash. A goods
// carrier walks open desert: neutral EMPTY land (no village, no theme,
// no natural feature, not rocky) is walkable wilderness, exactly as the
// crew already reaches its frontier job. Village/sea/buildings/rock and
// other owners' land still block; goods never teleport.

const WALKABLE_FIELD_THEMES_MIRROR: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'farm',
  'wheat_farm',
  'cotton_farm',
  // Chain Step 3, chain-plan element 4 (flax): the flax field is a
  // walkable field like the cotton field — mirrored from
  // WALKABLE_FIELD_THEMES (world3d/anchors.ts); the chains harness
  // cross-checks the two lists.
  'flax_farm',
  'orchard',
  'tea_farm',
  'sheep_pasture',
  'pasture',
  'forest',
]);

export function isCellBlockedForChainTransit(
  cube: Cube | undefined,
  bridgeCellKeys?: ReadonlySet<string>
): boolean {
  if (!cube) return true;
  // V3.77: a bridge deck over sea is walkable (never the water itself);
  // without a bridge sea stays blocked and goods wait / detour.
  if (bridgeCellKeys?.has(`${cube.row},${cube.col}`)) return false;
  if (cube.owner === 'neutral') {
    // Open desert wilderness is walkable for a carrier (V3.109 above);
    // anything standing or growing on it is not.
    // Rocky is desert terrain (mine plots) and natural forest is
    // crossed on foot like the woodcutters who work it — the seeded
    // rocky/forest ring must not wall the kingdom in. Village, ready
    // sea (water) and buildings still block.
    return cube.isVillage === true
      || cube.themeId !== null
      || cube.secondThemeId !== null
      || cube.naturalFeature === 'sea';
  }
  if (cube.owner !== 'player') return true;
  if (cube.themeId === 'sea' || cube.secondThemeId === 'sea') return true;
  if (cube.themeId !== null) {
    const def = THEMES[cube.themeId];
    if (def.footprint === 'full' && !WALKABLE_FIELD_THEMES_MIRROR.has(cube.themeId)) {
      return true;
    }
  }
  return false;
}

/**
 * Shortest street path length (in cells) between two buildings, walking
 * only on transit-legal cells and stepping onto each building's doorstep
 * (a walkable orthogonal neighbour, or the building's own cell when it is
 * a walkable field). Returns null when no legal route exists — goods then
 * honestly wait instead of teleporting.
 */
export interface ChainPathCell {
  row: number;
  col: number;
}

/**
 * The actual street route between two buildings: doorstep → transit-legal
 * cells → doorstep, ending with the destination building's own cell. Every
 * intermediate cell is transit-legal (never water, never through a
 * building). Used both for travel time and for the in-world carrier visual.
 */
// V3.113 perf: layout-static path cache. Key = transport route
// signature (owner/theme/second-theme of every cell + bridges) and
// endpoints, so a cached route is exactly the BFS result for that
// layout; any building/bridge change changes the signature.
// Bounded: cleared whole when full, never stale.
const chainPathCache = new Map<string, ChainPathCell[] | null>();

export function findChainPathCellList(
  cubes: Cube[],
  fromCube: Cube,
  toCube: Cube,
  bridges?: readonly Bridge[],
  knownSignature?: string
): ChainPathCell[] | null {
  const cacheKey = `${knownSignature ?? transportRouteSignature(cubes, bridges)}|${fromCube.id}|${toCube.id}`;
  const cached = chainPathCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const result = findChainPathCellListUncached(cubes, fromCube, toCube, bridges);
  if (chainPathCache.size >= 4096) chainPathCache.clear();
  chainPathCache.set(cacheKey, result);
  return result;
}

function findChainPathCellListUncached(
  cubes: Cube[],
  fromCube: Cube,
  toCube: Cube,
  bridges?: readonly Bridge[]
): ChainPathCell[] | null {
  const bridgeCellKeys = new Set<string>(
    (bridges ?? []).flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`))
  );
  if (fromCube.id === toCube.id) return [{ row: fromCube.row, col: fromCube.col }];
  const byId = new Map(cubes.map((c) => [c.id, c]));
  const key = (row: number, col: number) => row * GRID_SIZE + col;

  const doorsteps = (cube: Cube): ChainPathCell[] => {
    if (!isCellBlockedForChainTransit(cube, bridgeCellKeys)) return [{ row: cube.row, col: cube.col }];
    const cells: ChainPathCell[] = [];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = cube.row + dr;
      const nc = cube.col + dc;
      if (nr < 0 || nc < 0 || nr >= GRID_SIZE || nc >= GRID_SIZE) continue;
      const n = byId.get(key(nr, nc));
      if (n && !isCellBlockedForChainTransit(n, bridgeCellKeys)) cells.push({ row: nr, col: nc });
    }
    return cells;
  };

  const starts = doorsteps(fromCube);
  const goalCells = doorsteps(toCube);
  if (starts.length === 0 || goalCells.length === 0) return null;
  const goals = new Set(goalCells.map((c) => key(c.row, c.col)));

  const cameFrom = new Map<number, number>();
  const dist = new Map<number, number>();
  const queue: ChainPathCell[] = [];
  for (const s of starts) {
    const k = key(s.row, s.col);
    if (!dist.has(k)) {
      dist.set(k, 0);
      queue.push(s);
    }
  }
  let head = 0;
  let foundKey: number | null = null;
  while (head < queue.length) {
    const cur = queue[head++];
    const curKey = key(cur.row, cur.col);
    const d = dist.get(curKey) ?? 0;
    if (goals.has(curKey)) {
      foundKey = curKey;
      break;
    }
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const nr = cur.row + dr;
      const nc = cur.col + dc;
      if (nr < 0 || nc < 0 || nr >= GRID_SIZE || nc >= GRID_SIZE) continue;
      const nk = key(nr, nc);
      if (dist.has(nk)) continue;
      const cell = byId.get(nk);
      if (!cell || isCellBlockedForChainTransit(cell, bridgeCellKeys)) continue;
      dist.set(nk, d + 1);
      cameFrom.set(nk, curKey);
      queue.push({ row: nr, col: nc });
    }
  }
  if (foundKey === null) return null;

  const cells: ChainPathCell[] = [];
  let k: number | undefined = foundKey;
  while (k !== undefined) {
    cells.push({ row: Math.floor(k / GRID_SIZE), col: k % GRID_SIZE });
    k = cameFrom.get(k);
  }
  cells.reverse();
  cells.push({ row: toCube.row, col: toCube.col });
  return cells;
}

export function findChainPathCells(
  cubes: Cube[],
  fromCube: Cube,
  toCube: Cube,
  bridges?: readonly Bridge[],
  knownSignature?: string
): number | null {
  const list = findChainPathCellList(cubes, fromCube, toCube, bridges, knownSignature);
  return list ? list.length : null;
}

/**
 * V3.88 route fingerprint: bridges + every cell's transit-blocking
 * layout (owner/theme/second theme). Building/demolishing on the road,
 * painting sea, or building/removing a bridge all change it — that is
 * the signal an in-flight leg recomputes its route instead of walking
 * the line it was dispatched on.
 */
export function transportRouteSignature(
  cubes: Cube[],
  bridges?: readonly Bridge[]
): string {
  // V3.113 perf: identical FNV-1a over the identical character
  // sequence, fed char-by-char without building template strings or
  // sorting an already id-ordered cube list (the normal layout).
  let h = 2166136261;
  const mixChar = (code: number) => {
    h ^= code;
    h = Math.imul(h, 16777619);
  };
  const mixStr = (str: string) => {
    for (let i = 0; i < str.length; i++) mixChar(str.charCodeAt(i));
  };
  const mixInt = (n: number) => mixStr(String(n));
  let ordered = true;
  for (let i = 1; i < cubes.length; i++) {
    if (cubes[i].id < cubes[i - 1].id) { ordered = false; break; }
  }
  const sorted = ordered ? cubes : [...cubes].sort((a, b) => a.id - b.id);
  for (const c of sorted) {
    mixInt(c.id); mixChar(58); // :
    mixStr(c.owner); mixChar(58);
    if (c.themeId) mixStr(c.themeId);
    mixChar(58);
    if (c.secondThemeId) mixStr(c.secondThemeId);
    mixChar(58);
    // V3.113: natural blockers are part of the route layout too —
    // a painted sea / village cell must change the signature (and
    // the path-cache key), not only built themes.
    if (c.isVillage) mixChar(118); // v
    if (c.naturalFeature) mixStr(c.naturalFeature);
    mixChar(59); // ;
  }
  const bs = bridges && bridges.length > 1
    ? [...bridges].sort((a, b) => a.id - b.id)
    : bridges ?? [];
  for (const b of bs) {
    mixChar(66); // B
    mixInt(b.id); mixChar(58);
    mixStr(b.kind); mixChar(58);
    mixInt(b.row); mixChar(44); // ,
    mixInt(b.col); mixChar(58);
    mixStr(b.dir); mixChar(59);
  }
  return (h >>> 0).toString(36);
}

/**
 * V3.88 carrier eligibility: a real registry citizen old enough to
 * work. cvFiled is the registry's own work-seeking stamp (adults);
 * ageYears covers a grown citizen whose stamp lags; a citizen already
 * employed at a building is by definition working. Children never carry.
 */
export function isEligibleCarrier(
  citizen: Citizen,
  totalMonths?: number
): boolean {
  if (!citizen || !Number.isFinite(citizen.id)) return false;
  // Arrival-camp residents are not yet kingdom workers, and a
  // critically ill citizen does not carry loads.
  if (citizen.inCamp) return false;
  if ((citizen.illness?.stage ?? 0) >= 3) return false;
  if (citizen.cvFiled) return true;
  if (citizen.jobCubeId !== null && citizen.jobCubeId !== undefined) return true;
  const age = Math.trunc(totalMonths ?? 0) - Math.trunc(citizen.birthMonth);
  return age >= 18;
}

export const CARRIER_WAIT_REASON_AR =
  'النقل ينتظر مواطنًا حقيقيًا حرًّا يحمله — لا يوجد عامل متاح الآن، والبضاعة باقية مكانها حتى يفرغ مواطن، بلا بديل وهمي.';
export const ROUTE_WAIT_REASON_AR =
  'النقل متوقف: لا طريق قانوني الآن (جسر أُزيل أو طريق أُغلق) — الحمّال ينتظر مكانه حتى يعود مسار، ولا يعبر الماء ولا يمشي على خط قديم.';

export function travelTicksForPath(pathCells: number): number {
  return Math.max(
    1,
    Math.ceil((pathCells * TRAVEL_GAME_SECONDS_PER_CELL) / GAME_SECONDS_PER_TICK_FOR_TRAVEL)
  );
}

// ── Read helpers (UI + harness) ──────────────────────────────────────────

export function getBuildingStore(
  chains: ChainState,
  cubeId: number,
  slot: SlotIndex
): BuildingStore {
  return normalizeStore(chains.stores[makeSlotKey(cubeId, slot)]);
}

export function getProvinceSpecializationTag(
  chains: ChainState,
  provinceId: number
): string | null {
  return chains.specializationByProvince[provinceId] ?? null;
}

export type ChainBuildingStateKind =
  | 'working'
  | 'no_input'
  | 'no_workers'
  | 'storage_full'
  | 'no_route'
  | 'degraded';

export interface ChainBuildingStatus {
  themeId: ThemeId;
  state: ChainBuildingStateKind;
  /** The blocker sentence — why this building stands idle, or null. */
  blockerAr: string | null;
  /** Production-cycle truth: the unmet operating conditions, named
   * (empty while the building runs). The panel lists these under
   * «يجب تحقيق شروط التشغيل» — the same list the tick gate reads. */
  conditionsAr: string[];
  /** Actionable deep-links: the remedies the blocker sentence NAMES,
   * each with the action its tap jumps into. Empty when the sentence
   * names no player action (an explanation, not a remedy). Every label
   * is a verbatim substring of blockerAr (enforced by the test). */
  remedies: Remedy[];
  store: BuildingStore;
  progressPct: number;
  /** V3.472: real cycle pace (worker pace x kingdom-path multiplier,
   *  the same product the tick advances progress by) and the honest
   *  seconds left at that pace. The panel used to print raw cycle
   *  units as «ثانية متبقية», so the counter disagreed with the
   *  clock whenever pace was not exactly 1 (Instinct live). */
  pace: number;
  etaSeconds: number;
  inbound: BuildingStore;
  outbound: BuildingStore;
  /** V3.88: Arabic transport wait touching this building (no free
   * real carrier, or route sealed), or null when legs move. */
  transportWaitAr: string | null;
}

export const BLOCKER_SENTENCES: Record<string, string> = {
  degraded:
    'المبنى متدهور: صيانته الشهرية غير مدفوعة من خزينة المملكة — حين تُدفع الصيانة يعود للعمل من جديد.',
  mill_no_input:
    'الطاحونة واقفة: لا يوجد قمح في مخزنها — ازرع القمح أو ابنِ مزرعة قمح وانتظر الحمّالين.',
  mill_no_workers:
    'الطاحونة واقفة: لا يوجد طحّان يعمل فيها — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  mill_storage_full:
    'الطاحونة واقفة: مخزن دقيقها ممتلئ — ابنِ مخبزاً يستهلك الدقيق.',
  bakery_no_input:
    'المخبز واقف: لا يوجد دقيق في مخزنه — ابنِ طاحونة وانتظر وصول الدقيق.',
  bakery_no_water:
    'المخبز واقف: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  bakery_no_workers:
    'المخبز واقف: لا يوجد خبّاز يعمل فيه — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  bakery_storage_full:
    'المخبز واقف: مخزن خبزه ممتلئ حتى يفرغه الحمّالون إلى مخزن المملكة.',
  farm_no_seeds:
    'مزرعة القمح واقفة: لا بذور عند الفلاح — يشتري بذور القمح من أقرب محل، والمحل ينتقيها من قمح حقيقي.',
  farm_no_water:
    'مزرعة القمح واقفة: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  farm_storage_full:
    'مزرعة القمح واقفة: مخزن قمحها ممتلئ — ابنِ طاحونة أو انتظر الحمّالين.',
  farm_no_workers:
    'مزرعة القمح واقفة: لا يوجد عمال يعملون فيها.',
  cotton_no_water:
    'مزرعة القطن واقفة: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  cotton_storage_full:
    'مزرعة القطن واقفة: مخزن قطنها ممتلئ — ابنِ ورشة نسيج أو انتظر الحمّالين.',
  cotton_no_workers:
    'مزرعة القطن واقفة: لا يوجد عمال يعملون فيها.',
  // Chain Step 3, chain-plan element 4 (flax): the blue-flowered field
  // stalls for the same honest reasons as the cotton field — no water,
  // a full store, or no hands.
  flax_no_water:
    'مزرعة الكتان واقفة: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  flax_storage_full:
    'مزرعة الكتان واقفة: مخزن كتانها ممتلئ — ابنِ ورشة نسيج أو انتظر الحمّالين.',
  flax_no_workers:
    'مزرعة الكتان واقفة: لا يوجد عمال يعملون فيها.',
  weaver_no_input:
    'ورشة النسيج واقفة: لا يوجد قطن ولا كتان ولا صوف في مخزنها — ازرع القطن أو الكتان أو جزّ الصوف وانتظر الحمّالين.',
  weaver_storage_full:
    'ورشة النسيج واقفة: مخزن قماشها ممتلئ — ابنِ مصنع ملابس يستهلك القماش.',
  weaver_no_workers:
    'ورشة النسيج واقفة: لا يوجد نسّاج يعمل فيها — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  factory_no_input:
    'مصنع الملابس واقف: لا يوجد قماش في مخزنه — ابنِ ورشة نسيج وانتظر وصول القماش.',
  factory_storage_full:
    'مصنع الملابس واقف: مخزن ملابسه ممتلئ — ابنِ محل ملابس يبيعها للمواطنين.',
  factory_no_workers:
    'مصنع الملابس واقف: لا يوجد خيّاط يعمل فيه — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
  // and the shoe workshop name their real missing good.
  tannery_no_hide:
    'الدباغة واقفة: لا يوجد جلد خام كافٍ في مخزن المملكة — اذبح من المراعي (أغنام +1، أبقار +2 جلد في كل دورة).',
  tannery_no_water:
    'الدباغة واقفة: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  tannery_storage_full:
    'الدباغة واقفة: مخزن جلدها المدبوغ ممتلئ — ابنِ ورشة أحذية تستهلك الجلد.',
  tannery_no_workers:
    'الدباغة واقفة: لا يوجد دبّاغ يعمل فيها — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  shoemaker_no_leather:
    'ورشة الأحذية واقفة: لا يوجد جلد مدبوغ في مخزنها — ابنِ دباغة وانتظر وصول الجلد.',
  shoemaker_storage_full:
    'ورشة الأحذية واقفة: مخزن أحذيتها ممتلئ — ابنِ محل ملابس يبيعها للمواطنين.',
  shoemaker_no_workers:
    'ورشة الأحذية واقفة: لا يوجد صانع أحذية يعمل فيها — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  // Chain Step 3, chain-plan element 6 (iron/tools): each specialist
  // names its own missing good — the smith starves for iron, never for
  // wood; the carpenter for wood, never for iron.
  smith_no_iron:
    'ورشة الحدّاد واقفة: لا يوجد حديد كافٍ في مخزن المملكة — ابنِ منجم حديد أو اشترِ الحديد من البورصة.',
  smith_storage_full:
    'ورشة الحدّاد واقفة: مخزن أدواتها ممتلئ حتى يفرغه الحمّالون إلى مخزن المملكة.',
  smith_no_workers:
    'ورشة الحدّاد واقفة: لا يوجد حدّادان يعملان فيها — زِد عدد السكان أو حرّر عاملَين من عمل آخر.',
  carpenter_no_wood:
    'المنجرة واقفة: لا يوجد خشب كافٍ في مخزن المملكة — ابنِ غابة أو اشترِ الخشب من البورصة.',
  carpenter_storage_full:
    'المنجرة واقفة: مخزن أدواتها ممتلئ حتى يفرغه الحمّالون إلى مخزن المملكة.',
  carpenter_no_workers:
    'المنجرة واقفة: لا يوجد نجّار يعمل فيها — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  cafe_no_crops:
    'المقهى واقف: مخزن مطبخه بلا خضروات ولا شاي — يصلان من مخزن المملكة بطلب شراء مدفوع، فانظر مخزن المملكة وسلسلة المزارع.',
  cafe_no_water:
    'المقهى واقف: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  cafe_storage_full:
    'المقهى واقف: مخزن مشروباته ممتلئ حتى يشربها المواطنون.',
  cafe_no_workers:
    'المقهى واقف: لا يوجد عامل يعمل فيه — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  restaurant_no_inputs:
    'المطعم واقف: مطبخه بلا خبز أو بلا لحم — يصل الخبز واللحم من مخزن المملكة بطلبات شراء مدفوعة، فأكمِل سلسلة الخبز والمراعي.',
  restaurant_no_water:
    'المطعم واقف: لا توجد مياه كافية في مخزن المملكة — ابنِ بئراً.',
  restaurant_storage_full:
    'المطعم واقف: مخزن وجباته ممتلئ حتى يأكلها المواطنون.',
  restaurant_no_workers:
    'المطعم واقف: لا يوجد طبّاخ يعمل فيه — زِد عدد السكان أو حرّر عاملاً من عمل آخر.',
  no_route:
    'النقل واقف: لا يوجد طريق سالك بين المباني — وصّل أراضي المملكة ببعضها.',
};

// ── Actionable deep-links: the remedy each blocker sentence names ────────
// A blocker sentence is a WARNING line, so the remedy it names is a link:
// the span renders distinctively coloured and its tap jumps into the
// action (placement with the building preselected, the bourse, the labor
// office, the kingdom card). Sentences that name no player action offer
// no remedy and honestly stay plain text:
//   - storage-full (bakery / smith / carpenter / cafe / restaurant):
//     the porters drain the store; there is nothing to build.
//   - tannery_no_hide: slaughter is automatic per pasture cycle.
//   - farm_no_workers: the sentence names no remedy at all.
//   - degraded: upkeep pays itself from the treasury when gold exists.
//   - no_route: dead sentence, never emitted by getChainBuildingStatus.
// remediesForBlocker filters every candidate by verbatim inclusion in its
// sentence, so a label that drifts from its sentence can never render as
// a lying link.
function cheaperFiberFarm(prices?: PriceMap): ThemeId {
  // Same rule as stallThemeFor (businessSignals.ts): the weaver needs
  // the CHEAPER fiber's farm by live bourse price; ties fall to flax,
  // the cheaper anchor. Missing prices fall back to the anchors.
  return (prices?.flax ?? BASE_BUY_PRICES.flax) <=
    (prices?.cotton ?? BASE_BUY_PRICES.cotton)
    ? 'flax_farm'
    : 'cotton_farm';
}

type BlockerRemedyFn = (prices?: PriceMap) => Remedy[];

const BLOCKER_REMEDY_CANDIDATES: Record<string, BlockerRemedyFn> = {
  mill_no_input: () => [buildThemeRemedy('wheat_farm')],
  mill_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  mill_storage_full: () => [buildThemeRemedy('bakery')],
  bakery_no_input: () => [buildThemeRemedy('mill')],
  bakery_no_water: () => [buildThemeRemedy('well')],
  bakery_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  farm_no_seeds: () => [buildThemeRemedy('shop')],
  farm_no_water: () => [buildThemeRemedy('well')],
  farm_storage_full: () => [buildThemeRemedy('mill')],
  cotton_no_water: () => [buildThemeRemedy('well')],
  cotton_storage_full: () => [buildThemeRemedy('weaver')],
  flax_no_water: () => [buildThemeRemedy('well')],
  flax_storage_full: () => [buildThemeRemedy('weaver')],
  // The weaver's sentence writes «ازرع القطن أو الكتان» — no «ابنِ» at
  // all — so the link is the cheaper fiber's NAME, jumping to its farm.
  weaver_no_input: (prices) => {
    const farm = cheaperFiberFarm(prices);
    return [
      {
        labelAr: farm === 'flax_farm' ? 'الكتان' : 'القطن',
        action: { type: 'arm_theme', themeId: farm },
      },
    ];
  },
  weaver_storage_full: () => [buildThemeRemedy('clothing_factory')],
  weaver_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  factory_no_input: () => [buildThemeRemedy('weaver')],
  factory_storage_full: () => [buildThemeRemedy('clothing_shop')],
  factory_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  tannery_no_water: () => [buildThemeRemedy('well')],
  tannery_storage_full: () => [buildThemeRemedy('shoe_workshop')],
  tannery_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  shoemaker_no_leather: () => [buildThemeRemedy('tannery')],
  shoemaker_storage_full: () => [buildThemeRemedy('clothing_shop')],
  shoemaker_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  smith_no_iron: () => [
    buildThemeRemedy('iron_mine'),
    { labelAr: 'اشترِ الحديد من البورصة', action: { type: 'open_bourse' } },
  ],
  smith_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  carpenter_no_wood: () => [
    buildThemeRemedy('forest'),
    { labelAr: 'اشترِ الخشب من البورصة', action: { type: 'open_bourse' } },
  ],
  carpenter_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  cafe_no_crops: () => [
    { labelAr: 'مخزن المملكة', action: { type: 'open_kingdom' } },
  ],
  cafe_no_water: () => [buildThemeRemedy('well')],
  cafe_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
  restaurant_no_water: () => [buildThemeRemedy('well')],
  restaurant_no_workers: () => [POPULATION_REMEDY, ...freeWorkerRemedies()],
};

/** The remedies a blocker sentence names, each with its jump action.
 * Only labels that occur verbatim in the sentence are returned. */
export function remediesForBlocker(
  blockerKey: string,
  prices?: PriceMap
): Remedy[] {
  const sentence = BLOCKER_SENTENCES[blockerKey];
  if (!sentence) return [];
  const candidates = BLOCKER_REMEDY_CANDIDATES[blockerKey];
  if (!candidates) return [];
  return candidates(prices).filter((r) => sentence.includes(r.labelAr));
}

// The blocker KEY behind each no-workers sentence (the theme->key mapping
// is not uniform: clothing_factory -> factory, shoe_workshop -> shoemaker,
// blacksmith -> smith). The wheat farm has no entry: it falls back to
// farm_no_workers, whose sentence names no remedy.
// MERGE RECONCILIATION (linker, deep-links adoption): the values here are
// KEYS, not sentences — both consumers use them as blockerKeys
// (getChainOperatingConditions, and the old ladder's remediesForBlocker
// call). Main's map of the same name was sentence-valued (a leftover from
// the pre-truth code, where it was read as the sentence itself); the
// production-cycle rewrite kept the name but started reading it as a key,
// so on main an unstaffed cotton/flax/weaver/factory/tannery/shoemaker/
// smith/carpenter/cafe/restaurant carried its whole sentence as the
// blockerKey and the status came back blockerAr: null (proven on the
// 9fc405c baseline probe). The key-valued map repairs that: the status
// now names its sentence, and the no-workers remedies can fire.
const NO_WORKERS_SENTENCE: Partial<Record<ThemeId, string>> = {
  cotton_farm: 'cotton_no_workers',
  flax_farm: 'flax_no_workers',
  weaver: 'weaver_no_workers',
  clothing_factory: 'factory_no_workers',
  tannery: 'tannery_no_workers',
  shoe_workshop: 'shoemaker_no_workers',
  blacksmith: 'smith_no_workers',
  carpenter: 'carpenter_no_workers',
  cafe: 'cafe_no_workers',
  restaurant: 'restaurant_no_workers',
};

export interface ChainOperatingCondition {
  /** Short Arabic name of the missing requirement, e.g. 'دقيق في مخزن المبنى'. */
  labelAr: string;
  /** The BLOCKER_SENTENCES key for the status sentence. */
  blockerKey: string;
  /** The status kind this condition maps to. */
  state: ChainBuildingStateKind;
}

/**
 * Production-cycle truth (owner play 2026-12-05 22:23, universal law
 * 22:25): the SINGLE source of truth for whether a chain building may
 * run its cycle. The tick gate AND the panel read this one function, so
 * the displayed cycle and the building's real state cannot disagree
 * again: a cycle exists only while every condition holds — upkeep paid,
 * staffed, output room, inputs in the building store, warehouse inputs,
 * water — and halts the moment one breaks. Order matches the status
 * precedence (degraded → workers → storage → inputs → water), so the
 * first unmet condition is exactly the status + blocker sentence.
 */
export function getChainOperatingConditions(args: {
  themeId: ThemeId;
  store: BuildingStore;
  warehouse: Warehouse;
  staffed: boolean;
  degraded: boolean;
  /** V3.76: a broker shop standing means seed is bought there; without
   * one, saved wheat in the farm store satisfies sowing. */
  hasBroker?: boolean;
}): ChainOperatingCondition[] {
  const { themeId, store, warehouse, staffed, degraded } = args;
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe) return [];
  const conditions: ChainOperatingCondition[] = [];

  if (degraded) {
    conditions.push({
      labelAr: 'صيانة مدفوعة',
      blockerKey: 'degraded',
      state: 'degraded',
    });
  }
  if (!staffed) {
    conditions.push({
      labelAr: 'عمّال يعملون في المبنى',
      blockerKey:
        themeId === 'mill'
          ? 'mill_no_workers'
          : themeId === 'bakery'
            ? 'bakery_no_workers'
            : (NO_WORKERS_SENTENCE[themeId] ?? 'farm_no_workers'),
      state: 'no_workers',
    });
  }
  // Output room first (as the status always checked it): a full store
  // stalls the cycle before inputs are even considered.
  if (
    store[recipe.outputResource] + recipe.outputAmount >
    STORE_CAPACITY_PER_GOOD
  ) {
    conditions.push({
      labelAr: `مخزن ${OPERATING_GOOD_AR[recipe.outputResource]} ممتلئ`,
      blockerKey: CHAIN_STORAGE_BLOCKER[themeId],
      state: 'storage_full',
    });
  }
  // The building store's own input (weaver: either fiber; restaurant:
  // bread AND a meat kind — each named separately).
  if (recipe.altInputResource && recipe.inputResource) {
    const alts: Array<[ChainResourceKey, number]> = [
      [recipe.inputResource, recipe.inputAmount],
      [recipe.altInputResource, recipe.altInputAmount ?? recipe.inputAmount],
      ...(recipe.alt2InputResource
        ? [[recipe.alt2InputResource, recipe.alt2InputAmount ?? recipe.inputAmount] as [ChainResourceKey, number]]
        : []),
    ];
    if (alts.every(([r, n]) => store[r] < n)) {
      conditions.push({
        labelAr: `${alts.map(([r]) => OPERATING_GOOD_AR[r]).join(' أو ')} في مخزن المبنى`,
        blockerKey: CHAIN_INPUT_BLOCKER[themeId],
        state: 'no_input',
      });
    }
  } else if (themeId === 'restaurant') {
    if (store.bread < 1) {
      conditions.push({
        labelAr: 'خبز في مخزن المطعم',
        blockerKey: 'restaurant_no_inputs',
        state: 'no_input',
      });
    }
    if (store.lamb + store.beef < 1) {
      conditions.push({
        labelAr: 'لحم (غنم أو بقر) في مخزن المطعم',
        blockerKey: 'restaurant_no_inputs',
        state: 'no_input',
      });
    }
  } else if (
    recipe.inputResource &&
    store[recipe.inputResource] < recipe.inputAmount &&
    !(themeId === 'wheat_farm' && !args.hasBroker && (store.wheat >= 1 || (warehouse.seeds ?? 0) >= 1))
  ) {
    conditions.push({
      labelAr: `${OPERATING_GOOD_AR[recipe.inputResource]} في مخزن المبنى`,
      blockerKey: CHAIN_INPUT_BLOCKER[themeId],
      state: 'no_input',
    });
  }
  // Warehouse inputs (tannery hide, smith iron, carpenter wood).
  for (const inp of recipe.warehouseInputs ?? []) {
    if ((warehouse[inp.resource] ?? 0) < inp.amount) {
      conditions.push({
        labelAr: `${OPERATING_GOOD_AR[inp.resource] ?? inp.resource} في مخزن المملكة`,
        blockerKey: CHAIN_WAREHOUSE_INPUT_BLOCKER[themeId],
        state: 'no_input',
      });
    }
  }
  // Water from the central warehouse.
  if (
    recipe.usesWarehouseWater > 0 &&
    (warehouse.water ?? 0) < recipe.usesWarehouseWater
  ) {
    conditions.push({
      labelAr: 'مياه في مخزن المملكة',
      blockerKey: CHAIN_WATER_BLOCKER[themeId],
      state: 'no_input',
    });
  }
  return conditions;
}

/** The cube.shortage stamp for a no_input blocker (the field the old
 * completion branches used to stamp after a fake run to completion).
 * Kept truthful on the blocked path so any reader of the field — and
 * the smith test that pins it — still sees the real missing good, now
 * stamped the moment the stall starts instead of after a cycle that
 * never should have run. */
const CHAIN_BLOCKER_SHORTAGE: Record<string, ShortageReason> = {
  farm_no_seeds: 'no_seeds',
  mill_no_input: 'no_wheat',
  bakery_no_input: 'no_flour',
  bakery_no_water: 'no_water',
  farm_no_water: 'no_water',
  cotton_no_water: 'no_water',
  flax_no_water: 'no_water',
  weaver_no_input: 'no_cotton',
  factory_no_input: 'no_cloth',
  tannery_no_hide: 'no_hide',
  tannery_no_water: 'no_water',
  shoemaker_no_leather: 'no_leather',
  smith_no_iron: 'no_iron',
  carpenter_no_wood: 'no_wood',
  cafe_no_crops: 'no_crops',
  cafe_no_water: 'no_water',
  restaurant_no_inputs: 'no_bread_protein',
  restaurant_no_water: 'no_water',
};

/** BLOCKER_SENTENCES keys per theme — storage, store input, water,
 * warehouse input. Each map is exhaustive for the themes that can reach
 * its branch (verified against the recipes); a missing key would be a
 * data bug, not a silent pass. */
const CHAIN_STORAGE_BLOCKER: Record<string, string> = {
  wheat_farm: 'farm_storage_full',
  mill: 'mill_storage_full',
  bakery: 'bakery_storage_full',
  cotton_farm: 'cotton_storage_full',
  flax_farm: 'flax_storage_full',
  weaver: 'weaver_storage_full',
  clothing_factory: 'factory_storage_full',
  tannery: 'tannery_storage_full',
  shoe_workshop: 'shoemaker_storage_full',
  blacksmith: 'smith_storage_full',
  carpenter: 'carpenter_storage_full',
  cafe: 'cafe_storage_full',
  restaurant: 'restaurant_storage_full',
};
const CHAIN_INPUT_BLOCKER: Record<string, string> = {
  wheat_farm: 'farm_no_seeds',
  mill: 'mill_no_input',
  bakery: 'bakery_no_input',
  weaver: 'weaver_no_input',
  clothing_factory: 'factory_no_input',
  shoe_workshop: 'shoemaker_no_leather',
  cafe: 'cafe_no_crops',
  restaurant: 'restaurant_no_inputs',
};
const CHAIN_WATER_BLOCKER: Record<string, string> = {
  wheat_farm: 'farm_no_water',
  bakery: 'bakery_no_water',
  cotton_farm: 'cotton_no_water',
  flax_farm: 'flax_no_water',
  tannery: 'tannery_no_water',
  cafe: 'cafe_no_water',
  restaurant: 'restaurant_no_water',
};
const CHAIN_WAREHOUSE_INPUT_BLOCKER: Record<string, string> = {
  tannery: 'tannery_no_hide',
  blacksmith: 'smith_no_iron',
  carpenter: 'carpenter_no_wood',
};

export function getChainBuildingStatus(
  cubes: Cube[],
  chains: ChainState,
  warehouse: Warehouse,
  cubeId: number,
  slot: SlotIndex,
  staffedSlots: Set<string>,
  // Live bourse prices, for the weaver's cheaper-fiber remedy. Absent
  // prices fall back to the anchors (flax, the cheaper one).
  prices?: PriceMap,
  // V3.472: pace context for the honest ETA — same inputs the tick
  // reads. Absent context = pace 1 (legacy callers/tests).
  paceContext?: {
    citizens?: readonly Citizen[];
    totalMonths?: number;
    kingdomPath?: KingdomPathState;
  }
): ChainBuildingStatus | null {
  const cube = cubes.find((c) => c.id === cubeId);
  if (!cube) return null;
  const themeId = slotTheme(cube, slot);
  if (!isChainTheme(themeId)) return null;
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe) return null;
  const key = makeSlotKey(cubeId, slot);
  const store = getBuildingStore(chains, cubeId, slot);
  const cycle = THEMES[themeId].cycleSeconds ?? 1;
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(((chains.progress[key] ?? 0) / cycle) * 100))
  );

  const inbound = emptyStore();
  const outbound = emptyStore();
  for (const job of chains.jobs) {
    if (job.toKey === key) inbound[job.resource] += job.amount;
    if (job.fromKey === key) outbound[job.resource] += job.amount;
  }

  // Production-cycle truth: state + blocker + named conditions all come
  // from getChainOperatingConditions — the SAME check the tick gate
  // reads — so the panel can never again show a running cycle on a
  // building this function calls stopped.
  const conditions = getChainOperatingConditions({
    themeId,
    store,
    warehouse,
    staffed: staffedSlots.has(key),
    degraded: cube.degraded ?? false,
  });
  const first = conditions[0];
  const state: ChainBuildingStateKind = first ? first.state : 'working';
  const blockerAr: string | null = first
    ? (BLOCKER_SENTENCES[first.blockerKey] ?? null)
    : null;
  const conditionsAr: string[] = conditions.map((c) => c.labelAr);


  // Deep-link remedies come from the FIRST unmet condition's blockerKey
  // — the same key space remediesForBlocker consumes, and the same
  // sentence the panel shows. Keys with no named remedy (degraded,
  // farm_no_workers, restaurant_no_inputs, storage-full drains) yield []
  // and honestly stay plain text.
  const blockerKey: string | null = first ? first.blockerKey : null;
  // V3.88: a leg waiting for a citizen/route that touches this
  // building, or a dispatch that could not leave/enter it for lack
  // of a carrier, is named on its panel — never silent.
  const waitingJob = chains.jobs.find(
    (j) => (j.fromKey === key || j.toKey === key)
      && (j.carrierWaitReasonAr || j.routeWaitReasonAr));
  const transportWaitAr = waitingJob
    ? (waitingJob.carrierWaitReasonAr ?? waitingJob.routeWaitReasonAr ?? null)
    : chains.transportWait
      && (chains.transportWait.fromKey === key || chains.transportWait.toKey === key)
      ? chains.transportWait.reasonAr
      : null;
  let pace = 1;
  if (paceContext) {
    const workers = (paceContext.citizens ?? []).filter(
      (c) => c.jobCubeId === cubeId && (c.jobSlot ?? 0) === slot
    );
    if (workers.length > 0) {
      pace = combinedPaceFactorForWorkers(
        workers, Math.max(0, Math.trunc(paceContext.totalMonths ?? 0)), themeId
      );
    }
    pace *= pathEffects(paceContext.kingdomPath)
      .productionMultiplier(recipe.outputResource as never);
  }
  if (!Number.isFinite(pace) || pace <= 0) pace = 1;
  const etaSeconds = Math.max(0, cycle - (chains.progress[key] ?? 0)) / pace;
  return { themeId, state, blockerAr, conditionsAr, remedies: blockerKey ? remediesForBlocker(blockerKey, prices) : [], store, progressPct, pace, etaSeconds, inbound, outbound, transportWaitAr };
}

export interface ClothingShopStatus {
  store: BuildingStore;
  inbound: BuildingStore;
  /** Kingdom-wide outfits sold to citizens so far (chain totals). */
  soldToCitizens: number;
  /** Chain Step 3, chain-plan element 5 (leather → shoes): the second
   * shelf — kingdom-wide shoes sold to citizens so far. */
  shoesSoldToCitizens: number;
  hasStock: boolean;
  hasShoesStock: boolean;
}

/** E7: the clothing shop's own truthful panel data (retail endpoint). */
export function getClothingShopStatus(
  chains: ChainState,
  cubeId: number,
  slot: SlotIndex
): ClothingShopStatus | null {
  const key = makeSlotKey(cubeId, slot);
  const store = getBuildingStore(chains, cubeId, slot);
  const inbound = emptyStore();
  let exists = false;
  for (const job of chains.jobs) {
    if (job.toKey === key) {
      inbound[job.resource] += job.amount;
      exists = true;
    }
  }
  if (!exists && !chains.stores[key] && store.clothes <= 0) {
    // Still a valid (empty) shop panel: the caller only asks for real shops.
  }
  return {
    store,
    inbound,
    soldToCitizens: chains.totals.clothesSoldToCitizens,
    shoesSoldToCitizens: chains.totals.shoesSoldToCitizens,
    hasStock: store.clothes > 0,
    hasShoesStock: store.shoes > 0,
  };
}

// ── The chain tick ───────────────────────────────────────────────────────

export interface ChainTickInput {
  cubes: Cube[];
  warehouse: Warehouse;
  chains: ChainState;
  population: number;
  /** V3.88: the living registry — every leg is carried by one real
   * citizen from this list, reserved exclusively. Live + offline
   * always pass it; an empty list honestly waits, never invents. */
  citizens: Citizen[];
  /** Prompt 2 prayer-bonus plumbing (same pool as the production tick). */
  prayerBonusPool?: Record<number, number>;
  nowTotalGameMinutes?: number;
  /** V5 Prompt 12: current month for illness pace (defaults to the
   * month derived from nowTotalGameMinutes). */
  totalMonths?: number;
  /** Chain Step 3, element 0: live bourse prices, used ONLY to choose
   * which red meat the restaurant cooks (the cheaper kind that day).
   * Optional — absent prices fall back to the anchors (lamb 9 < beef
   * 12), so legacy callers keep a deterministic choice. */
  prices?: PriceMap;
  /** Chain Step 3, element 2 (M4/M5): the gold slice purchase-order
   * settlements move through (treasury + citizens + ledger + day).
   * Optional — a caller without gold (a bare test harness) settles
   * nothing and deliveries run free, the legacy behaviour; the live
   * game (TICK reducer + offline loop) ALWAYS threads it, so in play
   * no cross-owner leg is ever free. */
  gold?: GoldStateSlice;
  kingdomPath?: KingdomPathState;
  /** V3.77: bridges make their sea cells walkable for carriers. */
  bridges?: readonly Bridge[];
  /** V3.112: filled private seats whose next wage bill is protected
   * from input purchases (working-capital priority). */
  privateAds?: readonly PrivateAd[];
  /** V3.114 perf: layout-static hints from the absence segment.
   * Layout (owner/themes/natural/village/bridges) cannot change
   * inside one absence segment — production/chain ticks mutate
   * progress/stores/jobs only — so the segment computes the route
   * signature and valid slot keys once and passes them in. Values
   * are identical to recomputing every tick; live callers omit
   * them and recompute as before. */
  routeSignatureHint?: string;
  validSlotKeysHint?: ReadonlySet<string>;
}

/**
 * Chain element 0: which red meat a restaurant cycle cooks — the
 * cheaper of lamb/beef among the kinds actually in stock (a meal never
 * mixes kinds in one cycle). Returns null when neither is stocked.
 */
export function pickRestaurantMeatKind(
  stock: { lamb?: number; beef?: number },
  prices?: PriceMap
): 'lamb' | 'beef' | null {
  const lamb = stock.lamb ?? 0;
  const beef = stock.beef ?? 0;
  if (lamb <= 0 && beef <= 0) return null;
  if (lamb <= 0) return 'beef';
  if (beef <= 0) return 'lamb';
  const lambPrice = prices?.lamb ?? BASE_BUY_PRICES.lamb;
  const beefPrice = prices?.beef ?? BASE_BUY_PRICES.beef;
  return beefPrice < lambPrice ? 'beef' : 'lamb';
}

/**
 * Chain-plan element 4 (flax): which fiber a weaver cycle weaves — the
 * cheaper of cotton/flax among the kinds actually in the weaver's
 * store with at least their own required amount (a cycle never mixes
 * kinds). The weaver does not idle while one fiber sits in its store:
 * if only one kind is stocked, it weaves that one even when it is the
 * dearer. Ties and missing prices fall back to cotton (the legacy
 * fiber). Returns null when neither fiber reaches its need.
 */
export function pickWeaverFiberKind(
  store: BuildingStore,
  needCotton: number,
  needFlax: number,
  prices?: PriceMap,
  needWool = 2
): 'cotton' | 'flax' | 'wool' | null {
  const kinds = ([
    ['cotton', store.cotton ?? 0, needCotton, prices?.cotton ?? BASE_BUY_PRICES.cotton],
    ['flax', store.flax ?? 0, needFlax, prices?.flax ?? BASE_BUY_PRICES.flax],
    ['wool', store.wool ?? 0, needWool, prices?.wool ?? BASE_BUY_PRICES.wool],
  ] as const).filter(([, have, need]) => have >= need);
  if (!kinds.length) return null;
  return [...kinds].sort((a, b) => a[3] - b[3])[0][0];
}

/** V3.143 cafe: cheaper stocked drink input (crops or tea). */
export function pickCafeInputKind(
  store: BuildingStore, prices?: PriceMap
): 'crops' | 'tea' | null {
  const kinds = ([
    ['crops', store.crops ?? 0, prices?.crops ?? BASE_BUY_PRICES.crops],
    ['tea', store.tea ?? 0, prices?.tea ?? BASE_BUY_PRICES.tea],
  ] as const).filter(([, have]) => have >= 1);
  if (!kinds.length) return null;
  return [...kinds].sort((a, b) => a[2] - b[2])[0][0];
}

export interface ChainTickResult {
  cubes: Cube[];
  warehouse: Warehouse;
  chains: ChainState;
  /** V3.76 live bourse: real dispatched trades this tick (broker buys =
   * supply, broker sells / consumer pulls = demand). The caller applies
   * them to prices in the SAME second via applyInstantTrades; these
   * units must NOT also enter daily bought/sold (double count). */
  tradeEvents: InstantTrade[];
  prayerBonusPool: Record<number, number>;
  /** The gold slice after purchase-order settlements (present exactly
   * when the input carried one; the caller adopts it wholesale). */
  gold?: GoldStateSlice;
}

// V3.114 perf: static label record, built once not per tick.
const ORDER_RESOURCE_AR: Record<ChainResourceKey, string> = {
  seeds: 'بذور قمح',
  wheat: 'قمح',
  flour: 'دقيق',
  bread: 'خبز',
  cotton: 'قطن',
  flax: 'كتان',
  cloth: 'قماش',
  clothes: 'ملابس',
  hide: 'جلد خام',
  leather: 'جلد مدبوغ',
  shoes: 'حذاء',
  tools: 'أدوات',
  meal: 'وجبة',
  drink: 'مشروب',
  fish: 'سمك',
  crops: 'خضروات',
  fruit: 'فاكهة',
  dates: 'تمر',
  honey: 'عسل',
  tea: 'شاي',
  wool: 'صوف',
  brick: 'طوب',
  glass: 'زجاج',
  coal: 'فحم',
  steel: 'صلب',
  rubber: 'مطاط',
  gears: 'تروس',
  lamb: 'لحم ضأن',
  beef: 'لحم بقر',
  oil: 'نفط/غاز',
  jewelry: 'مجوهرات',
};

export function advanceChainTick(input: ChainTickInput): ChainTickResult {
  const { cubes, population, citizens } = input;
  const warehouse: Warehouse = { ...input.warehouse };
  const tick = input.chains.tick + 1;

  const stores: Record<string, BuildingStore> = {};
  // V3.158 perf: copy-on-write stores. A proven-normalized input
  // store is shared by reference until storeOf (the only mutation
  // door) clones it once; untouched stores keep identity across
  // ticks, exactly like V3.153 cubes. Partial/forged stores still
  // normalize eagerly, and input stores are never written.
  // V3.163 perf: ownership by store identity (WeakSet), not key
  // strings — storeOf was ~3.4% self time in the seed11 welfare
  // profile. A store object shared under two keys still clones
  // per key: only the clone is owned, the shared original is not.
  const ownedStores = new WeakSet<object>();
  for (const [k, v] of Object.entries(input.chains.stores)) {
    if (v && isNormalizedStore(v)) stores[k] = v;
    else { const n = normalizeStore(v); stores[k] = n; ownedStores.add(n); }
  }
  const progress: Record<string, number> = { ...input.chains.progress };
  const totals: ChainTotals = { ...input.chains.totals };
  let jobs: TransportJob[] = input.chains.jobs.map((j) => ({ ...j }));
  // V3.129 perf: inbound cache stamp without rescanning jobs.
  let jobsVersion = 0;
  const tradeEvents: InstantTrade[] = [];
  let nextJobId = input.chains.nextJobId;
  let prayerBonusPool: Record<number, number> = input.prayerBonusPool
    ? { ...input.prayerBonusPool }
    : {};

  // Prompt 2 parity: a completed chain cycle earns the same +28% prayer
  // efficiency bonus as any other production, computed by the shared
  // helper and ledgered per resource in totals (never silent creation).
  // Blessed surplus may exceed the store capacity — capacity gates
  // recipes and deliveries, not blessings.
  const applyChainPrayerBonus = (
    cubeId: number,
    slot: SlotIndex,
    resource: ChainResourceKey,
    baseAmount: number,
    store: BuildingStore
  ): void => {
    const res = accumulatePrayerBonus(
      prayerBonusPool,
      cubeId,
      slot,
      citizens,
      baseAmount,
      input.nowTotalGameMinutes
    );
    prayerBonusPool = res.pool;
    if (res.extraUnits <= 0) return;
    store[resource] += res.extraUnits;
    if (resource === 'wheat') totals.prayerBonusWheat += res.extraUnits;
    if (resource === 'flour') totals.prayerBonusFlour += res.extraUnits;
    if (resource === 'bread') totals.prayerBonusBread += res.extraUnits;
    if (resource === 'cotton') totals.prayerBonusCotton += res.extraUnits;
    if (resource === 'flax') totals.prayerBonusFlax += res.extraUnits;
    if (resource === 'cloth') totals.prayerBonusCloth += res.extraUnits;
    if (resource === 'clothes') totals.prayerBonusClothes += res.extraUnits;
    if (resource === 'leather') totals.prayerBonusLeather += res.extraUnits;
    if (resource === 'shoes') totals.prayerBonusShoes += res.extraUnits;
    if (resource === 'tools') totals.prayerBonusTools += res.extraUnits;
    if (resource === 'meal') totals.prayerBonusMeal += res.extraUnits;
    if (resource === 'drink') totals.prayerBonusDrink += res.extraUnits;
  };

  // Warehouse delivery ledger: the six durable chain goods land in the
  // central warehouse; prepared perishables (meal/drink) never do — if a
  // leg carrying them loses its endpoint they spoil, and the loss is
  // ledgered in totals, never silent.
  const ledgerWarehouseDelivery = (resource: ChainResourceKey, amount: number): void => {
    if (resource === 'meal') {
      totals.mealsDiscarded += amount;
      return;
    }
    if (resource === 'drink') {
      totals.drinksDiscarded += amount;
      return;
    }
    warehouse[resource] += amount;
    if (resource === 'bread') totals.breadDeliveredToWarehouse += amount;
    if (resource === 'wheat') totals.wheatDeliveredToWarehouse += amount;
    if (resource === 'flour') totals.flourDeliveredToWarehouse += amount;
    if (resource === 'cotton') totals.cottonDeliveredToWarehouse += amount;
    if (resource === 'flax') totals.flaxDeliveredToWarehouse += amount;
    if (resource === 'cloth') totals.clothDeliveredToWarehouse += amount;
    if (resource === 'clothes') totals.clothesDeliveredToWarehouse += amount;
    if (resource === 'leather') totals.leatherDeliveredToWarehouse += amount;
    if (resource === 'shoes') totals.shoesDeliveredToWarehouse += amount;
    if (resource === 'tools') totals.toolsDeliveredToWarehouse += amount;
  };

  const storeOf = (key: string): BuildingStore => {
    const existing = stores[key];
    if (!existing) {
      const created = normalizeStore(undefined);
      stores[key] = created;
      ownedStores.add(created);
      return created;
    }
    if (ownedStores.has(existing)) return existing;
    const clone = { ...existing };
    NORMALIZED_STORES.add(clone);
    stores[key] = clone;
    ownedStores.add(clone);
    return clone;
  };
  // Read-only door: never clones, never creates. Missing = zeros.
  const readStoreOf = (key: string): BuildingStore =>
    stores[key] ?? EMPTY_STORE_READ;

  const cubeById = cubeLookup(cubes);
  const validKeys = input.validSlotKeysHint ?? chainSlotKeys(cubes);

  // ── V3.88 transport identity ─────────────────────────────────────
  // One leg = one real eligible citizen, reserved exclusively for
  // the whole reservation/loading/walking/unloading cycle. No free
  // citizen = the goods stay at the source and transportWait names
  // why in Arabic; a drawn substitute body never exists.
  const routeSignature = input.routeSignatureHint ?? transportRouteSignature(cubes, input.bridges);
  // V3.125 perf: citizen index built lazily on first carrier lookup
  // (welfare ticks often have no arriving carrier to resolve).
  let citizenByIdCache: Map<number, Citizen> | null = null;
  let workersBySlot: Map<string, Citizen[]> | null = null;
  const citizenById = {
    get: (id: number): Citizen | undefined => {
      if (!citizenByIdCache) citizenByIdCache = new Map((citizens ?? []).map((c) => [c.id, c]));
      return citizenByIdCache.get(id);
    },
  };
  const reservedCarriers = new Set<number>();
  let transportWait: ChainState['transportWait'] =
    input.chains.transportWait ?? null;
  const noteCarrierWait = (
    resource: ChainResourceKey, fromKey: string, toKey: string
  ): void => {
    transportWait = {
      reasonAr: CARRIER_WAIT_REASON_AR,
      sinceTick: transportWait?.sinceTick ?? tick,
      resource, fromKey, toKey,
    };
  };
  /** Claim + reserve a real carrier, or null when none is free.
   * Preference: destination staff, source staff, unemployed adults,
   * then any eligible citizen — always a registry person. */
  // V3.125 perf: eligible carriers indexed once per tick (welfare
  // profile: claimCarrier rescanned every citizen per dispatch).
  // Preference order and citizens order are preserved exactly:
  // destination staff, source staff, unemployed, then any eligible.
  let eligibleByJob: Map<number | null, Citizen[]> | null = null;
  let eligibleAll: Citizen[] = [];
  // V3.175 cert speed, exact-preserving: reserved carriers never
  // un-reserve inside a tick, so each preference list's first
  // unreserved index only moves forward. The pointer skips exactly
  // the citizens the old find() would skip; choice order unchanged.
  const carrierPtr = new Map<Citizen[], number>();
  const firstFreeCarrier = (list: Citizen[]): Citizen | null => {
    let i = carrierPtr.get(list) ?? 0;
    while (i < list.length && reservedCarriers.has(list[i].id)) i++;
    carrierPtr.set(list, i);
    return i < list.length ? list[i] : null;
  };
  const claimCarrier = (fromCubeId: number, toCubeId: number): Citizen | null => {
    if (!citizens) return null;
    if (!eligibleByJob) {
      eligibleByJob = new Map();
      eligibleAll = [];
      for (const c of citizens) {
        if (!isEligibleCarrier(c, input.totalMonths)) continue;
        eligibleAll.push(c);
        const list = eligibleByJob.get(c.jobCubeId);
        if (list) list.push(c); else eligibleByJob.set(c.jobCubeId, [c]);
      }
    }
    const found =
      firstFreeCarrier(eligibleByJob.get(toCubeId) ?? EMPTY_CARRIERS)
      ?? firstFreeCarrier(eligibleByJob.get(fromCubeId) ?? EMPTY_CARRIERS)
      ?? firstFreeCarrier(eligibleByJob.get(null) ?? EMPTY_CARRIERS)
      ?? firstFreeCarrier(eligibleAll);
    if (found) reservedCarriers.add(found.id);
    return found;
  };
  /** Freeze a leg in place this tick (carrier/route wait): progress
   * fraction is preserved, delivery cannot fire while waiting. */
  const freezeJob = (job: TransportJob): void => {
    const newArrive = Math.max(job.arriveTick + 1, tick + 1);
    job.departTick += newArrive - job.arriveTick;
    job.arriveTick = newArrive;
  };

  // ── V3.77 physical storage capacity (20 kg/40 L shop, 40 kg/80 L warehouse) ──
  // Inbound jobs reserve room at the destination from dispatch, so a
  // shop can never be promised beyond weight OR volume, and in-transit
  // goods count exactly once (job, not source, not destination).
  // V3.152 perf: input cube themes cannot change during this tick
  // (mutations land on nextCubes), so cache per slot key.
  const themeBySlotKey = new Map<string, ThemeId | null>();
  const themeOfSlotKey = (key: string): ThemeId | null => {
    if (key === 'warehouse') return null;
    const cached = themeBySlotKey.get(key);
    if (cached !== undefined) return cached;
    // V3.129 perf: parse without split/map allocations (hot path).
    const sep = key.indexOf(':');
    const cube = cubeById.get(Number(key.slice(0, sep)));
    const theme = cube ? slotTheme(cube, (Number(key.slice(sep + 1)) || 0) as SlotIndex) : null;
    themeBySlotKey.set(key, theme);
    return theme;
  };
  // V3.124 perf (welfare slowness profile): inboundStockOf rescanned
  // every transport job on every capacity check. Cache the whole
  // inbound map per jobs state; the stamp (count + total amount +
  // nextJobId) changes on dispatch, delivery and partial-accept
  // amount mutation, so the cached values are exact, never stale.
  // Callers only read the returned map.
  let inboundCache: Map<string, StockMap> | null = null;
  let inboundStamp = -1;
  const inboundStockOf = (key: string): StockMap => {
    const stamp = jobsVersion;
    if (!inboundCache || stamp !== inboundStamp) {
      inboundCache = new Map();
      inboundStamp = stamp;
      for (const job of jobs) {
        let out = inboundCache.get(job.toKey);
        if (!out) { out = {}; inboundCache.set(job.toKey, out); }
        out[job.resource] = (out[job.resource] ?? 0) + job.amount;
      }
    }
    return inboundCache.get(key) ?? {};
  };
  // V3.155 perf: dispatch congestion counts. The old filters
  // rescanned every job per dispatch (O(jobs^2) per tick once
  // many legs fly). Counts are built once after the delivery
  // loop (phases no longer mutate) and maintained incrementally
  // by pushJob; job reassignment invalidates. Exact same counts.
  let jobCounts: {
    byTo: Map<string, number>;
    loadingByFrom: Map<string, number>;
    loadingByFromTo: Map<string, number>;
  } | null = null;
  const ensureJobCounts = () => {
    if (!jobCounts) {
      jobCounts = { byTo: new Map(), loadingByFrom: new Map(), loadingByFromTo: new Map() };
      for (const j of jobs) {
        jobCounts.byTo.set(j.toKey, (jobCounts.byTo.get(j.toKey) ?? 0) + 1);
        if (j.phase === 'loading') {
          jobCounts.loadingByFrom.set(j.fromKey, (jobCounts.loadingByFrom.get(j.fromKey) ?? 0) + 1);
          const k = `${j.fromKey}|${j.toKey}`;
          jobCounts.loadingByFromTo.set(k, (jobCounts.loadingByFromTo.get(k) ?? 0) + 1);
        }
      }
    }
    return jobCounts;
  };
  const pushJob = (job: TransportJob): void => {
    jobsVersion++;
    jobs.push(job);
    if (jobCounts) {
      jobCounts.byTo.set(job.toKey, (jobCounts.byTo.get(job.toKey) ?? 0) + 1);
      if (job.phase === 'loading') {
        jobCounts.loadingByFrom.set(job.fromKey, (jobCounts.loadingByFrom.get(job.fromKey) ?? 0) + 1);
        const k = `${job.fromKey}|${job.toKey}`;
        jobCounts.loadingByFromTo.set(k, (jobCounts.loadingByFromTo.get(k) ?? 0) + 1);
      }
    }
  };
  const effectiveStockOf = (key: string): StockMap => {
    const out: StockMap = { ...readStoreOf(key) };
    for (const [good, qty] of Object.entries(inboundStockOf(key))) {
      const g = good as ChainResourceKey;
      out[g] = (out[g] ?? 0) + (qty ?? 0);
    }
    return out;
  };
  // V3.154 perf: physical usage of store+inbound without building
  // the effective-stock object. Exact vs storageUsage(effective):
  // same per-good summed quantity, non-positive sums skipped,
  // unknown inbound goods ignored, integer weights/volumes.
  const effectiveUsageOf = (key: string): StorageCapacity => {
    const store = readStoreOf(key);
    const inbound = inboundStockOf(key);
    let weightGrams = 0, volumeMl = 0;
    for (let i = 0; i < PHYSICAL_GOODS.length; i++) {
      const good = PHYSICAL_GOODS[i];
      const qty = (store[good] ?? 0) + (inbound[good] ?? 0);
      if (!qty || qty <= 0) continue;
      weightGrams += PHYSICAL_WEIGHTS[i] * qty;
      volumeMl += PHYSICAL_VOLUMES[i] * qty;
    }
    return { weightGrams, volumeMl };
  };
  /** Units of `resource` that may still be dispatched INTO `key`. */
  const freeUnitsFor = (key: string, resource: ChainResourceKey): number => {
    // V3.185 perf: read store/inbound once (was 3x each plus a
    // re-read inside effectiveUsageOf). Same objects, same sums.
    const store = readStoreOf(key);
    const inbound = inboundStockOf(key);
    const perGood = STORE_CAPACITY_PER_GOOD
      - (store[resource] ?? 0)
      - (inbound[resource] ?? 0);
    const theme = themeOfSlotKey(key);
    const capacity = capacityForTheme(theme);
    if (!capacity) return Math.max(0, perGood);
    // Houses unification: a shop/warehouse stops by weight/volume
    // alone — the legacy 600 count never contradicts the actual
    // capacity stop reason (capacityStop in houses.ts names it).
    // Broker reserve: finished/retail goods may not evict the chain
    // inputs (seeds/wheat/flour minimums) from a 20 kg shop — without
    // this a bread glut deadlocks the mill/farm behind a full shelf
    // (measured: bread 234 -> 52). Inputs themselves use full room.
    let cap = capacity;
    if ((theme === 'shop' || theme === 'grand_market')
      && resource !== 'seeds' && resource !== 'wheat' && resource !== 'flour') {
      let reserveW = 0, reserveV = 0;
      for (const input of ['seeds', 'wheat', 'flour'] as ChainResourceKey[]) {
        const deficit = Math.max(0, GOOD_PHYSICAL[input].minStock
          - ((store[input] ?? 0) + (inbound[input] ?? 0)));
        reserveW += deficit * GOOD_PHYSICAL[input].weightGrams;
        reserveV += deficit * GOOD_PHYSICAL[input].volumeMl;
      }
      cap = {
        weightGrams: Math.max(0, capacity.weightGrams - reserveW),
        volumeMl: Math.max(0, capacity.volumeMl - reserveV),
      };
    }
    // V3.185: effective usage inline over the already-read
    // store/inbound — identical loop to effectiveUsageOf.
    let usedW = 0, usedV = 0;
    for (let i = 0; i < PHYSICAL_GOODS.length; i++) {
      const good = PHYSICAL_GOODS[i];
      const qty = (store[good] ?? 0) + (inbound[good] ?? 0);
      if (!qty || qty <= 0) continue;
      usedW += PHYSICAL_WEIGHTS[i] * qty;
      usedV += PHYSICAL_VOLUMES[i] * qty;
    }
    const phys = GOOD_PHYSICAL[resource];
    return Math.max(0, Math.min(
      Math.floor((cap.weightGrams - usedW) / phys.weightGrams),
      Math.floor((cap.volumeMl - usedV) / phys.volumeMl)
    ));
  };
  const physicalRoomFor = (key: string, resource: ChainResourceKey, amount: number): boolean =>
    freeUnitsFor(key, resource) >= amount;

  // Chain Step 3 (element 2 M4/M5): purchase-order settlement.
  //
  // Every leg between two different owners is a SALE at the wholesale
  // price frozen at dispatch: the receiver pays, the sender is paid,
  // and the treasury clears citizen-to-citizen trades (two audited
  // transferGold calls — the buyer pays the treasury as
  // 'private_purchase', the treasury pays the seller as 'private_sale'
  // — because the audited transfer moves one citizen endpoint per
  // call). A leg inside one owner is an internal move and is free.
  // Settlement is exact: a payer who cannot cover the frozen price
  // does not receive the goods — they return to the sender's store
  // when it has room, and the carrier waits a tick when it does not.
  // No transfer ever runs without its ledger entry: transferGold logs
  // every treasury-involving move, and every leg here involves the
  // treasury on at least one side (the clearing house).
  let goldSlice: GoldStateSlice | undefined = input.gold;
  let wageFloatByOwner: Map<number, number> | null = null;
  // The books' sales/purchases lines for this tick, keyed by business
  // cube. Recorded at settlement time, applied to the tick's output
  // cubes once production maps them (below). Only PRIVATE cubes keep
  // books — a crown building has no owner to profit.
  const bookDeltas = new Map<number, Partial<PrivateBooks>>();
  const recordBookSale = (cubeId: number, price: number): void => {
    const cube = cubeById.get(cubeId);
    if (!cube || typeof cube.privateOwnerId !== 'number') return;
    const prev = bookDeltas.get(cubeId) ?? {};
    bookDeltas.set(cubeId, { ...prev, sales: (prev.sales ?? 0) + price });
  };
  const recordBookPurchase = (cubeId: number, price: number): void => {
    const cube = cubeById.get(cubeId);
    if (!cube || typeof cube.privateOwnerId !== 'number') return;
    const prev = bookDeltas.get(cubeId) ?? {};
    bookDeltas.set(cubeId, {
      ...prev,
      purchases: (prev.purchases ?? 0) + price,
    });
  };
  const ownerOfCube = (cube: Cube | null | undefined): PurchaseOwner =>
    typeof cube?.privateOwnerId === 'number'
      ? cube.privateOwnerId
      : 'treasury';
  // V3.140: actual broker quote for ORDER pricing, extracted so
  // competitor counts are tick-cached (stock/cash stay live).
  // The margin gate keeps V3.139's neutral quote: actual-stock
  // ask variants measured worse on poverty/similarity.
  // V3.154 perf: competitor count is layout-static within a tick.
  // One scan builds total broker cubes + count by cube id; the old
  // per-broker scan excluded every cube sharing the broker's id,
  // and that exact semantics is preserved below.
  let brokerCubeTotal: number | null = null;
  let brokerCubesById: Map<number, number> | null = null;
  const brokerUnitPriceFor = (
    brokerKey: string,
    brokerCube: Cube,
    resource: ChainResourceKey,
    side: 'bid' | 'ask',
    fallbackMid = 0
  ): number => {
    const mid = input.prices?.[resource as TradedResourceKey] ?? fallbackMid;
    if (!(mid > 0)) return 0;
    const owner = ownerOfCube(brokerCube);
    const citizen = typeof owner === 'number'
      ? citizenById.get(owner) : undefined;
    const cashSilver = citizen
      ? citizen.wealth * 100 + (citizen.wageSilver ?? 0)
      : goldSlice
        ? goldSlice.gold * 100 + (goldSlice.treasurySilver ?? 0)
        : 0;
    if (brokerCubeTotal === null || !brokerCubesById) {
      brokerCubeTotal = 0;
      brokerCubesById = new Map();
      for (const c of cubes) {
        if (c.owner !== 'player') continue;
        if (c.themeId === 'shop' || c.themeId === 'grand_market'
          || c.secondThemeId === 'shop'
          || c.secondThemeId === 'grand_market') {
          brokerCubeTotal += 1;
          brokerCubesById.set(c.id, (brokerCubesById.get(c.id) ?? 0) + 1);
        }
      }
    }
    const competitors = brokerCubeTotal - (brokerCubesById.get(brokerCube.id) ?? 0);
    const brokerStock = readStoreOf(brokerKey)[resource];
    return brokerSidePrice(resource, mid, side, {
      stock: brokerStock,
      capacity: Math.max(1, brokerStock + freeUnitsFor(brokerKey, resource)),
      competitors,
      cashSilver,
    });
  };
  // The owner SEAT is resolved live at delivery: the frozen order keeps
  // the price and the direction, but an inheritance hands the operator
  // seat to the heir, so the citizen id frozen at dispatch may already
  // be a dead owner. The frozen id is the fallback when the cube itself
  // is gone (the salvage path).
  const liveOrderParty = (
    cubeId: number,
    frozen: PurchaseOwner
  ): PurchaseOwner => {
    const live = cubeById.get(cubeId);
    return live ? ownerOfCube(live) : frozen;
  };
  const orderLabel = (job: TransportJob, verb: 'شراء' | 'بيع'): string =>
    `${verb} ${job.amount} ${ORDER_RESOURCE_AR[job.resource] ?? job.resource} بسعر الجملة (${job.order?.priceSilver ?? 0} فضة)`;
  const settleOrder = (job: TransportJob): boolean => {
    const order = job.order;
    if (!order) return true;
    if (!goldSlice) return true;
    const payer: PurchaseOwner =
      job.toKey === 'warehouse'
        ? 'treasury'
        : liveOrderParty(job.toCubeId, order.payer);
    const payee: PurchaseOwner = liveOrderParty(job.fromCubeId, order.payee);
    if (payer === payee) return true;
    let price = Math.max(0, Math.round(order.priceSilver * 2) / 2);
    if (price <= 0) return true;
    // V3.112 working-capital priority (measured seed11: mill sales82
    // then input buys114 left wage0 and the crew stopped). A private
    // buyer may spend only the purse ABOVE one month of his filled
    // crew's real wage bill on inputs; the affordable part of the
    // load settles at the frozen unit price and the remainder
    // returns to the seller. Wages already owed outrank new inputs;
    // no credit, no riba, no minted money, no goods from nothing.
    if (payer !== 'treasury' && input.privateAds) {
      // V3.162 perf: filled-crew wage float by owner is static for
      // this tick (privateAds never change inside it); build once
      // instead of reducing every ad on every settlement.
      if (!wageFloatByOwner) {
        wageFloatByOwner = new Map<number, number>();
        for (const ad of input.privateAds) {
          if (ad && ad.filledBy != null) {
            wageFloatByOwner.set(ad.ownerId,
              (wageFloatByOwner.get(ad.ownerId) ?? 0)
              + Math.max(0, Math.floor(ad.wage || 0)));
          }
        }
      }
      const wageFloatGold = wageFloatByOwner.get(payer) ?? 0;
      if (wageFloatGold > 0) {
        const buyer = (goldSlice.citizens ?? citizens ?? [])
          .find((c) => c.id === payer);
        const purseSilver = buyer
          ? Math.max(0, Math.floor(buyer.wealth || 0)) * 100
            + Math.max(0, buyer.wageSilver || 0)
          : 0;
        const spendable = Math.max(0, purseSilver - wageFloatGold * 100);
        if (price > spendable) {
          const unitSilver = price / Math.max(1, job.amount);
          // V3.138: one cycle's missing input may dip into the wage
          // float (paid from the real purse, never credit) — without
          // it a new producer can never make the first sale the
          // float is waiting for. Bulk beyond one cycle stays
          // protected exactly as V3.112 measured.
          const destCube = cubeById.get(job.toCubeId);
          const allowance =
            (destCube?.privateBooksLastMonth?.sales ?? 0) > 0
              ? 0 // established seller: V3.112 protection stands in full
              : firstCycleInputAllowance(
                  themeOfSlotKey(job.toKey),
                  job.resource,
                  readStoreOf(job.toKey)[job.resource] ?? 0
                );
          const accepted = Math.min(
            job.amount,
            Math.max(
              Math.floor(spendable / unitSilver),
              Math.min(allowance, Math.floor(purseSilver / unitSilver))
            )
          );
          if (accepted <= 0) return false;
          const remainder = job.amount - accepted;
          if (remainder > 0 && !returnCargoToSender(job, remainder)) return false;
          job.amount = accepted; jobsVersion++;
          price = Math.floor((unitSilver * accepted) * 2) / 2;
          order.priceSilver = price;
          if (price <= 0) return true;
        }
      }
    }
    if (payer === 'treasury') {
      // The crown buys: treasury → the selling citizen.
      const tx = transferSilverExact(goldSlice, {
        from: 'treasury',
        to: 'citizens',
        amountSilver: price,
        kind: 'private_sale',
        labelAr: orderLabel(job, 'بيع'),
        citizenId: payee as number,
        exact: true,
      });
      if (!tx.ok) return false;
      recordBookSale(job.fromCubeId, price / 100);
      goldSlice = tx.state;
      return true;
    }
    if (payee === 'treasury') {
      // A citizen buys from the crown: the citizen → treasury.
      const tx = transferSilverExact(goldSlice, {
        from: 'citizens',
        to: 'treasury',
        amountSilver: price,
        kind: 'private_purchase',
        labelAr: orderLabel(job, 'شراء'),
        citizenId: payer as number,
        exact: true,
      });
      if (!tx.ok) return false;
      recordBookPurchase(job.toCubeId, price / 100);
      totals.wholesaleToTreasuryGold = (totals.wholesaleToTreasuryGold ?? 0) + price / 100;
      goldSlice = tx.state;
      return true;
    }
    // Citizen to citizen: clear through the treasury. The second call
    // cannot fail — the first just put the price into the treasury.
    const txIn = transferSilverExact(goldSlice, {
      from: 'citizens',
      to: 'treasury',
      amountSilver: price,
      kind: 'private_purchase',
      labelAr: orderLabel(job, 'شراء'),
      citizenId: payer as number,
      exact: true,
    });
    if (!txIn.ok) return false;
    const txOut = transferSilverExact(txIn.state, {
      from: 'treasury',
      to: 'citizens',
      amountSilver: price,
      kind: 'private_sale',
      labelAr: orderLabel(job, 'بيع'),
      citizenId: payee as number,
      exact: true,
    });
    if (!txOut.ok) return false;
    recordBookSale(job.fromCubeId, price / 100);
    recordBookPurchase(job.toCubeId, price / 100);
    goldSlice = txOut.state;
    return true;
  };
  // A delivery the payer cannot cover returns the cargo to the
  // sender's store (the sender keeps his goods); when the store has
  // no room the carrier holds the cargo and retries next tick.
  const returnCargoToSender = (job: TransportJob, amount = job.amount): boolean => {
    if (job.fromKey === 'warehouse') return false;
    const src = storeOf(job.fromKey);
    if (!capacityForTheme(themeOfSlotKey(job.fromKey))
      && src[job.resource] + amount > STORE_CAPACITY_PER_GOOD) return false;
    // V3.77/V3.83: returning cargo may not push a shop/warehouse past
    // 20/40 kg — counting stock AND other shipments' incomingReservedKg
    // claims on the sender shelf, not stock alone.
    const capacity = capacityForTheme(themeOfSlotKey(job.fromKey));
    if (capacity) {
      const used = storageUsage(src);
      const inbound = storageUsage(inboundStockOf(job.fromKey));
      const phys = GOOD_PHYSICAL[job.resource];
      if (used.weightGrams + inbound.weightGrams + amount * phys.weightGrams > capacity.weightGrams
        || used.volumeMl + inbound.volumeMl + amount * phys.volumeMl > capacity.volumeMl) return false;
    }
    src[job.resource] += amount;
    return true;
  };

  // 0) Demolition cleanup: a chain slot that no longer holds a chain
  //    building returns its stock to the central warehouse — goods are
  //    never silently destroyed. The seizure iterates the COMPLETE
  //    resource key list (DEF-02, auditor 2026-12-01): the earlier
  //    hand-written six-good list silently deleted ten real goods
  //    (flax/hide/leather/shoes/tools and the five shelf foods) with
  //    the store. Every CHAIN_RESOURCE_KEYS good returns; only the
  //    prepared perishables (meal/drink — not warehouse goods) spoil,
  //    as a ledgered loss in the totals.
  for (const key of Object.keys(stores)) {
    if (validKeys.has(key)) continue;
    const store = stores[key];
    for (const resource of CHAIN_RESOURCE_KEYS) {
      // meal/drink are prepared perishables, not warehouse goods —
      // they spoil below as a ledgered loss, never returned.
      if (resource === 'meal' || resource === 'drink') continue;
      const amount = Math.max(0, Math.floor(store[resource] ?? 0));
      if (amount > 0) warehouse[resource] += amount;
    }
    // Prepared perishables in a demolished venue spoil — ledgered loss.
    totals.mealsDiscarded += store.meal;
    totals.drinksDiscarded += store.drink;
    delete stores[key];
    delete progress[key];
  }
  // Jobs whose endpoints vanished mid-flight: cargo returns to warehouse.
  // V3.181 cert speed, exact-preserving: only allocate the filtered
  // jobs array when a leg actually vanished; the salvage side
  // effects below run for exactly the same invalid legs.
  jobsVersion++; jobCounts = null;
  if (jobs.some((job) => !((job.fromKey === 'warehouse' || validKeys.has(job.fromKey))
    && (job.toKey === 'warehouse' || validKeys.has(job.toKey))))) jobs = jobs.filter((job) => {
    const fromOk = job.fromKey === 'warehouse' || validKeys.has(job.fromKey);
    const toOk = job.toKey === 'warehouse' || validKeys.has(job.toKey);
    if (fromOk && toOk) return true;
    // Salvage: a LIVING sender is paid for his orphaned cargo (the
    // crown buys the salvage at the frozen wholesale price); a sender
    // whose building is gone has no business left to pay — the
    // demolition seizure rule governs his whole stock, cargo included.
    // The goods salvage in either case: they never vanish. The payment
    // is best-effort: a broke treasury still takes the cargo in.
    if (fromOk && job.order && goldSlice) {
      const payee = liveOrderParty(job.fromCubeId, job.order.payee);
      if (payee !== 'treasury') {
        const tx = transferSilverExact(goldSlice, {
          from: 'treasury',
          to: 'citizens',
          amountSilver: Math.max(0, Math.round(job.order.priceSilver * 2) / 2),
          kind: 'private_sale',
          labelAr: orderLabel(job, 'بيع'),
          citizenId: payee,
          exact: true,
        });
        if (tx.ok) {
          goldSlice = tx.state;
          recordBookSale(job.fromCubeId, Math.max(0, job.order.priceSilver) / 100);
        }
      }
    }
    ledgerWarehouseDelivery(job.resource, job.amount);
    return false;
  });

  // 0b) V3.88 identity + route truth for in-flight legs, BEFORE any
  // delivery can fire: a carrier who died/left/was forged/duplicated
  // is replaced only by another real free citizen (takeover), else
  // the leg freezes with its Arabic reason; a bridge built/removed
  // or a road blocked/opened (routeSignature changed) recomputes
  // pathCells + remaining arrival, and a sealed route freezes the
  // carrier where he stands — never the old line, never the sea.
  if (citizens) {
    // First pass: valid carriers keep their leg (first claim wins).
    for (const job of jobs) {
      const citizen = job.carrierCitizenId !== null
        ? citizenById.get(job.carrierCitizenId) : undefined;
      if (citizen && isEligibleCarrier(citizen, input.totalMonths)
        && !reservedCarriers.has(citizen.id)) {
        reservedCarriers.add(citizen.id);
        delete job.carrierWaitReasonAr;
      } else {
        job.carrierCitizenId = null;
      }
    }
    // Second pass: waiting legs take a real free citizen or freeze.
    for (const job of jobs) {
      if (job.carrierCitizenId !== null) continue;
      const takeover = claimCarrier(job.fromCubeId, job.toCubeId);
      if (takeover) {
        job.carrierCitizenId = takeover.id;
        delete job.carrierWaitReasonAr;
      } else {
        job.carrierWaitReasonAr = CARRIER_WAIT_REASON_AR;
        freezeJob(job);
      }
    }
  }
  for (const job of jobs) {
    if (job.routeSignature === routeSignature && !job.routeWaitReasonAr) {
      continue;
    }
    const fromCube = cubeById.get(job.fromCubeId);
    const toCube = cubeById.get(job.toCubeId);
    if (!fromCube || !toCube) continue;
    const newPath = findChainPathCells(cubes, fromCube, toCube, input.bridges, routeSignature);
    if (newPath === null) {
      // Sealed: freeze every phase except unloading (already at the
      // destination door) and return_blocked (already holding).
      job.routeWaitReasonAr = ROUTE_WAIT_REASON_AR;
      if (job.phase !== 'unloading' && job.phase !== 'return_blocked'
        && !job.carrierWaitReasonAr) {
        freezeJob(job);
      }
      continue; // signature NOT adopted: recheck every tick
    }
    const walking = job.phase === undefined || job.phase === 'to_source'
      || job.phase === 'to_dest' || job.phase === 'returning';
    if (walking && job.arriveTick > tick && job.pathCells > 0
      && newPath !== job.pathCells) {
      const remaining = job.arriveTick - tick;
      job.arriveTick = tick + Math.max(
        1, Math.round((remaining * newPath) / job.pathCells));
    }
    job.pathCells = newPath;
    job.routeSignature = routeSignature;
    delete job.routeWaitReasonAr;
  }

  // 1) Deliveries: goods enter the destination only at arriveTick.
  // V3.155 perf: per-destination / per-source job lists so the
  // FIFO earlier-claims and loading-congestion checks scan only
  // legs sharing the shelf/source, not every flying job. Lists
  // hold live job references: phase/amount mutations during the
  // loop are read exactly as the old full filters read them.
  const jobsByToKey = new Map<string, TransportJob[]>();
  const jobsByFromKey = new Map<string, TransportJob[]>();
  for (const j of jobs) {
    const a = jobsByToKey.get(j.toKey); if (a) a.push(j); else jobsByToKey.set(j.toKey, [j]);
    const b = jobsByFromKey.get(j.fromKey); if (b) b.push(j); else jobsByFromKey.set(j.fromKey, [j]);
  }
  // V3.181 cert speed, exact-preserving: one loop, no filtered
  // array or per-leg accumulator objects; same FIFO earlier set,
  // same sums in the same order.
  const earlierClaims = (job: TransportJob) => {
    let weightGrams = 0; let volumeMl = 0;
    for (const j of jobsByToKey.get(job.toKey) ?? []) {
      if (j === job || j.id >= job.id) continue;
      const jp = GOOD_PHYSICAL[j.resource];
      weightGrams += j.amount * jp.weightGrams;
      volumeMl += j.amount * jp.volumeMl;
    }
    return { weightGrams, volumeMl };
  };
  const loadingCongestion = (job: TransportJob) => {
    let n = 0;
    for (const j of jobsByFromKey.get(job.fromKey) ?? []) {
      if (j !== job && j.phase === 'loading') n++;
    }
    return n;
  };
  const stillFlying: TransportJob[] = [];
  for (const job of jobs) {
    if (job.arriveTick > tick) {
      stillFlying.push(job);
      continue;
    }
    // ── V3.78 visible replenishment cycle ──
    // Worker walked empty shop->warehouse (to_source), loads
    // (loading), walks loaded warehouse->shop (to_dest), unloads
    // (unloading); destination stock rises ONLY after unloading.
    // Reserved goods live in the job alone through every phase.
    if (job.phase && job.phase !== 'unloading') {
      const phys = GOOD_PHYSICAL[job.resource];
      const loadKg = (job.amount * phys.weightGrams) / 1000;
      if (job.phase === 'to_source') {
        job.phase = 'loading';
        job.departTick = tick;
        job.arriveTick = tick + handlingTicks(job.amount, job.resource)
          + congestionDelayTicks(loadingCongestion(job));
      } else if (job.phase === 'loading') {
        job.phase = 'to_dest';
        job.departTick = tick;
        job.arriveTick = tick + walkTicks(job.pathCells, loadKg, job.carrierFatigue ?? 0);
      } else if (job.phase === 'return_blocked') {
        // V3.83: cancelled after loading with no return room. The
        // carrier holds the load and its incomingReservedKg claim on
        // the return shelf (toKey already points home); each tick it
        // retries — earlier inbound claims keep priority (FIFO by id,
        // so the queue always drains and never deadlocks).
        const dest = storeOf(job.toKey);
        const capacity = capacityForTheme(themeOfSlotKey(job.toKey));
        const earlierOnly = earlierClaims(job);
        const used = storageUsage(dest);
        if (capacity
          && (used.weightGrams + earlierOnly.weightGrams + job.amount * phys.weightGrams > capacity.weightGrams
            || used.volumeMl + earlierOnly.volumeMl + job.amount * phys.volumeMl > capacity.volumeMl)) {
          job.arriveTick = tick + 1; // still no return room: hold, lossless
          stillFlying.push(job);
          continue;
        }
        job.phase = 'returning';
        job.departTick = tick;
        job.arriveTick = tick + walkTicks(job.pathCells, loadKg, job.carrierFatigue ?? 0);
      } else if (job.phase === 'to_dest' || job.phase === 'returning') {
        const dest = storeOf(job.toKey);
        const capacity = capacityForTheme(themeOfSlotKey(job.toKey));
        if (capacity) {
          const used = storageUsage(dest);
          // V3.83 FIFO: earlier dispatched claims on this shelf land
          // first — a later load may not jump them into overfill.
          const earlierOnly = earlierClaims(job);
          if (used.weightGrams + earlierOnly.weightGrams + job.amount * phys.weightGrams > capacity.weightGrams
            || used.volumeMl + earlierOnly.volumeMl + job.amount * phys.volumeMl > capacity.volumeMl) {
            job.arriveTick = tick + 1; // full shop: worker waits with load, lossless
            stillFlying.push(job);
            continue;
          }
        }
        job.phase = 'unloading';
        job.departTick = tick;
        job.arriveTick = tick + handlingTicks(job.amount, job.resource);
      }
      stillFlying.push(job);
      continue;
    }
    if (job.phase === 'unloading') {
      const dest = storeOf(job.toKey);
      if (!settleOrder(job)) {
        if (returnCargoToSender(job)) continue;
        job.arriveTick = tick + 1;
        stillFlying.push(job);
        continue;
      }
      dest[job.resource] += job.amount; // delivery: stock rises now, not before
      continue;
    }
    if (job.toKey === 'warehouse') {
      // Tier 4 (D3): the central warehouse has a capacity too — a
      // delivery that does not fit WAITS (the same lossless pattern
      // as full building stores below), it never overflows the cap
      // and never vanishes. Perishables keep their spoil-on-delivery
      // rule inside ledgerWarehouseDelivery.
      if (
        job.resource !== 'meal' &&
        job.resource !== 'drink' &&
        getStorageHeadroom(cubes, warehouse, job.resource) < job.amount
      ) {
        job.arriveTick = tick + 1;
        stillFlying.push(job);
        continue;
      }
      // Purchase order: the payer settles first; an unpaid delivery
      // returns to the sender (or waits when the sender is full).
      if (!settleOrder(job)) {
        if (returnCargoToSender(job)) continue;
        job.arriveTick = tick + 1;
        stillFlying.push(job);
        continue;
      }
      ledgerWarehouseDelivery(job.resource, job.amount);
      continue;
    }
    const dest = storeOf(job.toKey);
    if (!capacityForTheme(themeOfSlotKey(job.toKey))
      && dest[job.resource] + job.amount > STORE_CAPACITY_PER_GOOD) {
      // Lossless safety: wait one more tick rather than overflow/vanish.
      job.arriveTick = tick + 1;
      stillFlying.push(job);
      continue;
    }
    // V3.77/V3.83: delivery may not exceed 20 kg shop / 40 kg warehouse
    // in weight or volume, counting earlier inbound claims first
    // (FIFO) — the carrier waits (lossless) until room frees.
    {
      const capacity = capacityForTheme(themeOfSlotKey(job.toKey));
      if (capacity) {
        const used = storageUsage(dest);
        const phys = GOOD_PHYSICAL[job.resource];
        const earlierOnly = earlierClaims(job);
        if (used.weightGrams + earlierOnly.weightGrams + job.amount * phys.weightGrams > capacity.weightGrams
          || used.volumeMl + earlierOnly.volumeMl + job.amount * phys.volumeMl > capacity.volumeMl) {
          job.arriveTick = tick + 1;
          stillFlying.push(job);
          continue;
        }
      }
    }
    if (!settleOrder(job)) {
      if (returnCargoToSender(job)) continue;
      job.arriveTick = tick + 1;
      stillFlying.push(job);
      continue;
    }
    dest[job.resource] += job.amount;
  }
  jobsVersion++; jobCounts = null; jobs = stillFlying;

  // 2) Production.
  const staffing = computeStaffing(cubes, population, citizens);
  // Kingdom-path effects cannot change during this tick: derive once
  // and cache each output resource's multiplier for every chain slot.
  const pathFx = pathEffects(input.kingdomPath);
  const pathMultiplierByResource = new Map<string, number>();
  const pathMultiplier = (resource: string): number => {
    let value = pathMultiplierByResource.get(resource);
    if (value === undefined) {
      value = pathFx.productionMultiplier(resource as never);
      pathMultiplierByResource.set(resource, value);
    }
    return value;
  };
  // V3.113 perf: broker presence cannot change inside one tick.
  const hasBrokerOnce = cubes.some(
    (c) => c.owner === 'player' &&
      (c.themeId === 'shop' || c.themeId === 'grand_market' ||
       c.secondThemeId === 'shop' || c.secondThemeId === 'grand_market')
  );
  // V3.153 perf: copy-on-write cubes. The old map cloned all 144
  // cubes every chain tick although only three sites mutate a cube
  // (books, shortage stamp, progress mirror). Unchanged cubes keep
  // their identity (production.ts already returns them as-is);
  // values are identical, fingerprint-proven.
  const nextCubes = cubes.slice();
  const clonedCubes = new Map<number, Cube>();
  const mutableNextCube = (cubeId: number): Cube | undefined => {
    const hit = clonedCubes.get(cubeId);
    if (hit) return hit;
    const orig = cubeById.get(cubeId);
    if (!orig) return undefined;
    const copy = { ...orig };
    clonedCubes.set(cubeId, copy);
    const idx = nextCubes[cubeId]?.id === cubeId
      ? cubeId
      : nextCubes.findIndex((c) => c.id === cubeId);
    if (idx >= 0) nextCubes[idx] = copy;
    return copy;
  };
  const peekNextCube = (cubeId: number): Cube | undefined =>
    clonedCubes.get(cubeId) ?? cubeById.get(cubeId);

  // Chain Step 3 (element 2 M4/M5): the settlements this tick made
  // land on the businesses' books. In place on the mapped cubes —
  // the production loop below mutates through the same map, so the
  // books must ride the same objects, not replacements.
  for (const [cubeId, delta] of bookDeltas) {
    const target = mutableNextCube(cubeId);
    if (!target) continue;
    target.privateBooks = mergePrivateBooks(target.privateBooks, delta);
  }

  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      const themeId = slotTheme(cube, slot);
      if (!isChainTheme(themeId)) continue;
      const recipe = CHAIN_RECIPES[themeId];
      if (!recipe) continue;
      const key = makeSlotKey(cube.id, slot);
      const cycle = THEMES[themeId].cycleSeconds ?? 0;
      if (cycle <= 0) continue;
      const setShortage = (value: ShortageReason) => {
        const cur = peekNextCube(cube.id);
        if (!cur) return;
        if ((slot === 0 ? cur.shortage : cur.secondShortage) === value) return;
        const nextCube = mutableNextCube(cube.id);
        if (!nextCube) return;
        if (slot === 0) nextCube.shortage = value;
        else nextCube.secondShortage = value;
      };
      // Mirror progress onto the cube so the world's ground progress ring
      // (which reads cube.progress) shows the chain cycle truthfully.
      const setProgressMirror = (value: number) => {
        const cur = peekNextCube(cube.id);
        if (!cur) return;
        if ((slot === 0 ? cur.progress : cur.secondProgress) === value) return;
        const nextCube = mutableNextCube(cube.id);
        if (!nextCube) return;
        if (slot === 0) nextCube.progress = value;
        else nextCube.secondProgress = value;
      };

      const store = storeOf(key);
      // Production-cycle truth (owner play 2026-12-05 22:23, universal
      // law 22:25): a cycle advances ONLY while every operating
      // condition holds — the SAME check the panel reads. A starved
      // building's progress FREEZES where it stands (no advancing bar,
      // no countdown toward a completion that can never happen) and
      // resumes the moment the conditions return; it never burns a
      // cycle that silently fails at the end.
      const conditions = getChainOperatingConditions({
        themeId,
        store,
        warehouse,
        staffed: staffing.staffedSlots.has(key),
        degraded: cube.degraded ?? false,
        hasBroker: hasBrokerOnce,
      });
      if (conditions.length > 0) {
        // Keep the cube's shortage stamp truthful while starved: the
        // first unmet INPUT condition names the missing good (the
        // stamp the old code set only after a fake run to completion).
        const inputBlock = conditions.find((c) => c.state === 'no_input');
        if (inputBlock) {
          const stamp = CHAIN_BLOCKER_SHORTAGE[inputBlock.blockerKey];
          if (stamp) setShortage(stamp);
        }
        // Legacy held progress (pre-fix saves let it grow past the
        // cycle while starved): pull it back to the cycle so the
        // frozen bar reads at most full, never beyond it.
        if ((progress[key] ?? 0) > cycle) {
          progress[key] = cycle;
          setProgressMirror(cycle);
        }
        continue; // honestly idle: progress frozen, nothing consumed
      }
      // V3.115 margin pause (measured seed11 m13-m16): flour rose to
      // 24.5 silver while bread fell to 7.5-10, so every bakery cycle
      // bought 1 flour to sell 2 bread worth less than the flour —
      // yet production never paused, the owner drained to 4 gold and
      // the bakery died m16 while wheat farms multiplied. A real
      // private owner stops a loss-making cycle and resumes when the
      // margin returns; crown buildings keep serving the kingdom.
      // Sunk input stock is held (resaleable), nothing is consumed.
      if (typeof cube.privateOwnerId === 'number'
        && chainCycleLossMaking(themeId, input.prices)) {
        setShortage('loss_making');
        if ((progress[key] ?? 0) > cycle) {
          progress[key] = cycle;
          setProgressMirror(cycle);
        }
        continue;
      }
      // V5 Prompt 9 (plan §3): the crew's recent living standard bends
      // the pace — exactly +1 when no worker has a recorded history.
      // V5 Prompt 12: the same combined factor also carries the crew's
      // illness (healthy crew = Prompt 9 pace bit-for-bit).
      let pace = 1;
      if (citizens && citizens.length > 0) {
        // V3.151 perf: slot workers from the tick index (exact order).
        if (!workersBySlot) {
          workersBySlot = new Map();
          for (const c of citizens) {
            if (c.jobCubeId === null) continue;
            const k = `${c.jobCubeId}:${c.jobSlot ?? 0}`;
            const list = workersBySlot.get(k);
            if (list) list.push(c); else workersBySlot.set(k, [c]);
          }
        }
        const workers = workersBySlot.get(`${cube.id}:${slot}`) ?? [];
        if (workers.length > 0) {
          const paceMonths =
            typeof input.totalMonths === 'number' &&
            Number.isFinite(input.totalMonths)
              ? Math.max(0, Math.trunc(input.totalMonths))
              : monthsFromGameMinutes(input.nowTotalGameMinutes ?? 0);
          pace = combinedPaceFactorForWorkers(workers, paceMonths, themeId);
        }
      }
      // A cycle never runs past its own length: progress clamps at the
      // cycle (a held cycle completes the moment its inputs return,
      // and pre-fix saves can no longer push it past completion).
      pace *= pathMultiplier(recipe.outputResource);
      const current = Math.min((progress[key] ?? 0) + pace, cycle);
      progress[key] = current;
      setProgressMirror(current);
      if (current < cycle) continue;

      // Cycle complete — attempt the recipe. On any shortage the cycle
      // HOLDS at completion and retries next tick; nothing is consumed
      // partially and nothing is produced from nothing.
      if (themeId === 'wheat_farm') {
        if (store.wheat + recipe.outputAmount > STORE_CAPACITY_PER_GOOD) {
          continue; // storage full
        }
        if (store.seeds < recipe.inputAmount) {
          // Saved-seed fallback: with NO broker standing the farmer
          // sows from his own saved wheat (1 wheat held back as seed).
          // With a shop standing he buys seed there instead — the
          // broker chain is the living path, this is only the floor.
          const hasBroker = hasBrokerOnce;
          if (!hasBroker && (store.wheat >= 1 || (warehouse.seeds ?? 0) >= 1) && (warehouse.water ?? 0) >= recipe.usesWarehouseWater) {
            // Crown seed stock is a utility draw (like water) until a
            // broker exists; saved wheat is the floor after it runs out.
            if ((warehouse.seeds ?? 0) >= 1) warehouse.seeds -= 1;
            else { store.wheat -= 1; totals.wheatToSeed += 1; }
            totals.seedsConsumedByFarm += recipe.inputAmount;
            warehouse.water -= recipe.usesWarehouseWater;
            totals.waterConsumed += recipe.usesWarehouseWater;
            store.wheat += recipe.outputAmount;
            totals.wheatHarvested += recipe.outputAmount;
            applyChainPrayerBonus(cube.id, slot, 'wheat', recipe.outputAmount, store);
            progress[key] = 0;
            setProgressMirror(0);
            setShortage(null);
            continue;
          }
          setShortage('no_seeds');
          continue;
        }
        if ((warehouse.water ?? 0) < recipe.usesWarehouseWater) {
          setShortage('no_water');
          continue;
        }
        store.seeds -= recipe.inputAmount;
        totals.seedsConsumedByFarm += recipe.inputAmount;
        warehouse.water -= recipe.usesWarehouseWater;
        totals.waterConsumed += recipe.usesWarehouseWater;
        store.wheat += recipe.outputAmount;
        totals.wheatHarvested += recipe.outputAmount;
        applyChainPrayerBonus(cube.id, slot, 'wheat', recipe.outputAmount, store);
        progress[key] = 0;
        setProgressMirror(0);
        setShortage(null);
      } else if (themeId === 'mill') {
        if (store.wheat < recipe.inputAmount) {
          setShortage('no_wheat');
          continue;
        }
        if (store.flour + recipe.outputAmount > STORE_CAPACITY_PER_GOOD) {
          continue; // flour store full
        }
        store.wheat -= recipe.inputAmount;
        totals.wheatConsumedByMill += recipe.inputAmount;
        store.flour += recipe.outputAmount;
        totals.flourProduced += recipe.outputAmount;
        applyChainPrayerBonus(cube.id, slot, 'flour', recipe.outputAmount, store);
        progress[key] = 0;
        setProgressMirror(0);
        setShortage(null);
      } else if (themeId === 'bakery') {
        if (store.flour < recipe.inputAmount) {
          setShortage('no_flour');
          continue;
        }
        if ((warehouse.water ?? 0) < recipe.usesWarehouseWater) {
          setShortage('no_water');
          continue;
        }
        if (store.bread + recipe.outputAmount > STORE_CAPACITY_PER_GOOD) {
          continue; // bread store full
        }
        store.flour -= recipe.inputAmount;
        totals.flourConsumedByBakery += recipe.inputAmount;
        warehouse.water -= recipe.usesWarehouseWater;
        totals.waterConsumed += recipe.usesWarehouseWater;
        store.bread += recipe.outputAmount;
        totals.breadProduced += recipe.outputAmount;
        applyChainPrayerBonus(cube.id, slot, 'bread', recipe.outputAmount, store);
        progress[key] = 0;
        setProgressMirror(0);
        setShortage(null);
      } else {
        // V5 Prompt 8 generic recipe path: cotton_farm, weaver,
        // clothing_factory, cafe, restaurant. Same discipline as the
        // bread chain above: the cycle HOLDS at completion on any
        // shortage; inputs are consumed only when ALL of them exist;
        // output is created only by the completed recipe.
        const out = recipe.outputResource;
        if (store[out] + recipe.outputAmount > STORE_CAPACITY_PER_GOOD) {
          continue; // output store full
        }
        // Chain-plan element 4: the weaver's fiber is chosen per cycle —
        // the cheaper STOCKED kind (cotton or flax) by live bourse price.
        // A cycle never mixes kinds; the kind woven is ledgered below.
        // Any other theme keeps its single recipe input.
        let chosenInput: ChainResourceKey | null = recipe.inputResource;
        let chosenAmount = recipe.inputAmount;
        if (themeId === 'weaver' && recipe.altInputResource) {
          const kind = pickWeaverFiberKind(
            store,
            recipe.inputAmount,
            recipe.altInputAmount ?? recipe.inputAmount,
            input.prices,
            recipe.alt2InputAmount ?? recipe.inputAmount
          );
          if (!kind) {
            setShortage('no_cotton');
            continue;
          }
          chosenInput = kind;
          chosenAmount =
            kind === 'flax'
              ? (recipe.altInputAmount ?? recipe.inputAmount)
              : kind === 'wool'
                ? (recipe.alt2InputAmount ?? recipe.inputAmount)
                : recipe.inputAmount;
        } else if (themeId === 'shoe_workshop' && recipe.altInputResource) {
          // V3.146 rubber soles: leather preferred, rubber stocked
          // substitute; never mixed, citizens wear either shoe.
          if (store.leather < recipe.inputAmount && store.rubber >= (recipe.altInputAmount ?? 2)) {
            chosenInput = 'rubber';
            chosenAmount = recipe.altInputAmount ?? 2;
          }
        } else if (themeId === 'cafe' && recipe.altInputResource) {
          const kind = pickCafeInputKind(store, input.prices);
          if (!kind) { setShortage('no_crops'); continue; }
          chosenInput = kind;
          chosenAmount = 1;
        }
        if (chosenInput && store[chosenInput] < chosenAmount) {
          setShortage(
            themeId === 'weaver'
              ? 'no_cotton'
              : themeId === 'clothing_factory'
                ? 'no_cloth'
                : themeId === 'cafe'
                  ? 'no_crops'
                  : themeId === 'restaurant'
                    ? 'no_bread_protein'
                    : themeId === 'apiary'
                      ? 'no_fruit'
                      : null
          );
          continue;
        }
        // V3.145: alt warehouse set (steel) preferred when stocked.
        const useAltWh = !!recipe.altWarehouseInputs?.length
          && recipe.altWarehouseInputs.every(
            (inp) => (warehouse[inp.resource] ?? 0) >= inp.amount);
        const whInputs = useAltWh
          ? recipe.altWarehouseInputs!
          : recipe.warehouseInputs ?? [];
        let whShortage: ShortageReason = null;
        for (const inp of whInputs) {
          if ((warehouse[inp.resource] ?? 0) < inp.amount) {
            // Chain-plan element 5: a tannery short of hide stalls for
            // lack of HIDE, not crops — the blocker sentence must name
            // the real missing good.
            whShortage =
              themeId === 'restaurant'
                ? 'no_bread_protein'
                : themeId === 'tannery'
                  ? 'no_hide'
                  : themeId === 'blacksmith'
                    ? 'no_iron'
                    : themeId === 'carpenter'
                      ? 'no_wood'
                      : 'no_crops';
            break;
          }
        }
        // Chain element 0 + element 7: the meat choice is part of the
        // same all-or-nothing input check — no lamb AND no beef IN THE
        // KITCHEN STORE, no cycle (the warehouse no longer feeds the
        // kitchen directly; the restock legs do, for pay).
        let meatKind: 'lamb' | 'beef' | null = null;
        if (!whShortage && recipe.storeMeatChoice) {
          meatKind = pickRestaurantMeatKind(store, input.prices);
          if (!meatKind) whShortage = 'no_bread_protein';
        }
        if (whShortage) {
          setShortage(whShortage);
          continue;
        }
        if ((warehouse.water ?? 0) < recipe.usesWarehouseWater) {
          setShortage('no_water');
          continue;
        }
        if (chosenInput) {
          store[chosenInput] -= chosenAmount;
          if (themeId === 'weaver') {
            if (chosenInput === 'flax') {
              totals.flaxConsumedByWeaver += chosenAmount;
            } else {
              totals.cottonConsumedByWeaver += chosenAmount;
            }
          }
          if (themeId === 'clothing_factory') {
            totals.clothConsumedByFactory += chosenAmount;
          }
          if (themeId === 'shoe_workshop') {
            totals.leatherConsumedByShoemaker += chosenAmount;
          }
          if (themeId === 'cafe' && chosenInput === 'crops') {
            totals.cropsConsumedByCafe += chosenAmount;
          }
          if (themeId === 'restaurant' && chosenInput === 'bread') {
            totals.breadConsumedByRestaurant += chosenAmount;
          }
        }
        for (const inp of whInputs) {
          warehouse[inp.resource] = (warehouse[inp.resource] ?? 0) - inp.amount;
          if (themeId === 'cafe' && inp.resource === 'crops') {
            totals.cropsConsumedByCafe += inp.amount;
          }
          if (themeId === 'restaurant' && inp.resource === 'bread') {
            totals.breadConsumedByRestaurant += inp.amount;
          }
          if (themeId === 'tannery' && inp.resource === 'hide') {
            totals.hideConsumedByTannery += inp.amount;
          }
          if (themeId === 'blacksmith' && inp.resource === 'iron') {
            totals.ironConsumedByBlacksmith += inp.amount;
          }
          if (themeId === 'carpenter' && inp.resource === 'wood') {
            totals.woodConsumedByCarpenter += inp.amount;
          }
        }
        if (meatKind && recipe.storeMeatChoice) {
          store[meatKind] -= recipe.storeMeatChoice;
          if (meatKind === 'lamb') {
            totals.lambConsumedByRestaurant += recipe.storeMeatChoice;
          } else {
            totals.beefConsumedByRestaurant += recipe.storeMeatChoice;
          }
        }
        if (recipe.usesWarehouseWater > 0) {
          warehouse.water -= recipe.usesWarehouseWater;
          totals.waterConsumed += recipe.usesWarehouseWater;
        }
        store[out] += useAltWh && recipe.altOutputAmount
          ? recipe.altOutputAmount : recipe.outputAmount;
        if (themeId === 'cotton_farm') totals.cottonHarvested += recipe.outputAmount;
        if (themeId === 'flax_farm') totals.flaxHarvested += recipe.outputAmount;
        if (themeId === 'weaver') totals.clothProduced += recipe.outputAmount;
        if (themeId === 'clothing_factory') totals.clothesProduced += recipe.outputAmount;
        if (themeId === 'tannery') totals.leatherProduced += recipe.outputAmount;
        if (themeId === 'shoe_workshop') totals.shoesProduced += recipe.outputAmount;
        if (themeId === 'blacksmith' || themeId === 'carpenter') {
          totals.toolsProduced += recipe.outputAmount;
        }
        if (themeId === 'cafe') totals.drinksProduced += recipe.outputAmount;
        if (themeId === 'restaurant') totals.mealsProduced += recipe.outputAmount;
        applyChainPrayerBonus(cube.id, slot, out, recipe.outputAmount, store);
        progress[key] = 0;
        setProgressMirror(0);
        setShortage(null);
      }
    }
  }

  // 3) Dispatch: move stock between buildings on real carried legs.
  const palace = findPalaceCube(cubes);
  const palaceCubeId = palace ? palace.id : -1;

  const inboundReserved = (toKey: string, resource: ChainResourceKey): number => {
    let sum = 0;
    for (const job of jobs) if (job.toKey === toKey && job.resource === resource) sum += job.amount;
    return sum;
  };

  // V3.88: claimCarrier (above) replaced findCarrier — a leg is
  // dispatched only with a real citizen reserved exclusively for it.

  const dispatch = (
    fromKey: string,
    fromCube: Cube,
    resource: ChainResourceKey,
    amount: number,
    destKey: string,
    destCube: Cube
  ): boolean => {
    if (amount <= 0 || jobs.length >= MAX_ACTIVE_JOBS) return false;
    // V3.115: a paused loss-making private consumer does not buy
    // more of its recipe input (the bakery must not keep purchasing
    // 24.5-silver flour while its cycle is stopped).
    // V3.139: when the source is a broker shop the purchase pays
    // the shop's ASK and the output will sell at its BID, so the
    // buy gate reads the broker basis; crown wholesale legs keep
    // the live-mid basis they actually price at.
    if (destKey !== 'warehouse'
      && typeof destCube.privateOwnerId === 'number') {
      const destTheme0 = slotTheme(destCube,
        (Number(destKey.split(':')[1]) || 0) as SlotIndex);
      const destRecipe = destTheme0 ? CHAIN_RECIPES[destTheme0] : undefined;
      const fromTheme0 = fromKey === 'warehouse'
        ? null
        : slotTheme(fromCube, (Number(fromKey.split(':')[1]) || 0) as SlotIndex);
      const isBrokerSource = fromTheme0 === 'shop'
        || fromTheme0 === 'grand_market';
      if (destTheme0 && destRecipe
        && (destRecipe.inputResource === resource
          || destRecipe.altInputResource === resource
          || destRecipe.alt2InputResource === resource)) {
        if (!isBrokerSource) {
          if (chainCycleLossMaking(destTheme0, input.prices)) return false;
        } else if (chainCycleLossMaking(destTheme0, input.prices, 'broker')) {
          // Only a cycle the broker basis would block pays the
          // exemption lookup (ads/citizen scan) — hot-path guard.
          const destOwner = ownerOfCube(destCube);
          const wageFloatGold = typeof destOwner === 'number'
            ? (input.privateAds ?? []).reduce((sum, ad) =>
              ad && ad.ownerId === destOwner && ad.filledBy != null
                ? sum + Math.max(0, Math.floor(ad.wage || 0)) : sum, 0)
            : 0;
          const destCitizen = typeof destOwner === 'number'
            ? citizenById.get(destOwner) : undefined;
          const destPurseSilver = destCitizen
            ? Math.max(0, Math.floor(destCitizen.wealth || 0)) * 100
              + Math.max(0, destCitizen.wageSilver || 0)
            : 0;
          const exempt = brokerBuyGateExempt(
            ownerOfCube(fromCube) === destOwner,
            destPurseSilver,
            wageFloatGold
          );
          // Exempt owners still obey the live-mid margin law: a
          // cycle losing even before the spread never buys.
          if (!exempt
            || chainCycleLossMaking(destTheme0, input.prices)) return false;
        }
      }
    }
    // V3.77: destination physical room (20/40 kg, 40/80 L, inbound reserved)
    // is a hard gate at dispatch — never promise beyond capacity.
    if (destKey !== 'warehouse' && !physicalRoomFor(destKey, resource, amount)) return false;
    const pathCells = findChainPathCells(cubes, fromCube, destCube, input.bridges, routeSignature);
    if (pathCells === null) return false; // no legal street/bridge route: goods wait, never sea
    const source = storeOf(fromKey);
    if (source[resource] < amount) return false;
    // V3.88 identity gate: reserve the carrier BEFORE stock moves.
    // No free real citizen = goods wait at source with the reason.
    const carrier = claimCarrier(fromCube.id, destCube.id);
    if (citizens && !carrier) {
      noteCarrierWait(resource, fromKey, destKey);
      return false;
    }
    source[resource] -= amount;
    // Chain Step 3 (element 2 M4/M5): a leg between two different
    // owners is a purchase order — the receiver buys at the wholesale
    // price of this moment, frozen for the flight. Same owner =
    // internal move, free. Meal/drink never ride a leg (no bourse
    // price), so they never carry an order. No gold plumbing (a bare
    // test harness) = no order frozen, delivery runs free.
    // V3.76 broker margin: a shop/grand-market leg prices at the
    // broker's own quote — it BUYS at its bid (stock/liquidity/
    // competition/reputation/risk) and SELLS at its ask; the spread is
    // its living and its risk. Non-broker legs keep the wholesale law.
    const themeOfKey = (key: string, cube: Cube): ThemeId | null =>
      key === 'warehouse' ? null : slotTheme(cube, (Number(key.split(':')[1]) || 0) as SlotIndex);
    const fromTheme = themeOfKey(fromKey, fromCube);
    const destTheme = themeOfKey(destKey, destCube);
    const isBroker = (t: ThemeId | null) => t === 'shop' || t === 'grand_market';
    const brokerUnitPrice = (brokerKey: string, brokerCube: Cube, side: 'bid' | 'ask'): number =>
      // Order pricing historically falls back to wholesale/0.8 when
      // no live price exists; the margin gate above never does.
      brokerUnitPriceFor(brokerKey, brokerCube, resource, side,
        wholesalePrice(resource as TradedResourceKey, input.prices) / 0.8);
    let order: TransportOrder | undefined;
    if (goldSlice) {
      const payee = ownerOfCube(fromCube);
      const payer = ownerOfCube(destCube);
      if (
        payee !== payer &&
        resource !== 'meal' &&
        resource !== 'drink'
      ) {
        const unit = isBroker(destTheme)
          ? brokerUnitPrice(destKey, destCube, 'bid')
          : isBroker(fromTheme)
            ? brokerUnitPrice(fromKey, fromCube, 'ask')
            : wholesalePrice(resource, input.prices);
        order = {
          payer,
          payee,
          priceSilver: Math.max(0.5, Math.round(amount * unit * 2) / 2),
        };
      }
    }
    // V3.76 live-bourse event: broker buying = supply arriving;
    // broker selling / consumer pulling = demand leaving the market.
    // Internal same-owner transport is NOT a market trade: no bourse
    // volume, no price impact (only cross-owner deals move the bourse).
    if (resource !== 'meal' && resource !== 'drink'
      && ownerOfCube(fromCube) !== ownerOfCube(destCube)) {
      tradeEvents.push({
        resource: resource as TradedResourceKey,
        qty: amount,
        side: isBroker(destTheme) || destKey === 'warehouse' ? 'supply' : 'demand',
        stock: destKey === 'warehouse'
          ? Math.max(0, Math.floor(warehouse[resource as TradedResourceKey] ?? 0))
          : readStoreOf(destKey)[resource],
      });
    }
    const phys = GOOD_PHYSICAL[resource];
    const loadKg = (amount * phys.weightGrams) / 1000;
    const queueDelay = congestionDelayTicks(ensureJobCounts().byTo.get(destKey) ?? 0);
    pushJob({
      id: nextJobId++,
      resource,
      amount,
      fromKey,
      toKey: destKey,
      fromCubeId: fromCube.id,
      toCubeId: destCube.id,
      departTick: tick,
      // Loaded walk is slower than empty; congestion queues honestly.
      arriveTick: tick + walkTicks(pathCells, loadKg) + queueDelay,
      carrierCitizenId: carrier?.id ?? null,
      routeSignature,
      pathCells,
      weightGrams: amount * phys.weightGrams,
      volumeMl: amount * phys.volumeMl,
      ...incomingStamp(resource, amount),
      transportCostSilver: transportCostSilver(pathCells, amount, resource),
      carrierFatigue: fatigueForLeg(pathCells, loadKg),
      queueDelayTicks: queueDelay,
      ...(order ? { order } : {}),
    });
    transportWait = null;
    return true;
  };

  // V3.154 perf: one pass builds every slot index this tick needs
  // (chain, broker, store, private-pull, warehouses by owner, and
  // store slots by theme). Input cube themes cannot change during
  // the tick (mutations land on nextCubes), and every list keeps
  // the exact cube-then-slot order the separate scans produced.
  // V3.76 broker slots: shops/grand markets are the intermediary every
  // good passes through (nearest first). No shop standing = the legacy
  // direct producer->consumer flow, byte-for-byte the old economy.
  type SlotEntry = { cube: Cube; slot: SlotIndex; themeId: ThemeId };
  const chainSlots: SlotEntry[] = [];
  const brokerSlots: SlotEntry[] = [];
  const storeSlots: SlotEntry[] = [];
  const pullSlots: SlotEntry[] = [];
  const storeSlotsByTheme = new Map<ThemeId, SlotEntry[]>();
  const warehousesByOwner = new Map<PurchaseOwner, Array<{ cube: Cube; slot: SlotIndex }>>();
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      const themeId = slotTheme(cube, slot);
      if (!themeId) continue;
      const entry: SlotEntry = { cube, slot, themeId };
      if (isChainTheme(themeId)) chainSlots.push(entry);
      if (themeId === 'shop' || themeId === 'grand_market') brokerSlots.push(entry);
      if (isChainStoreTheme(themeId)) {
        storeSlots.push(entry);
        const byTheme = storeSlotsByTheme.get(themeId);
        if (byTheme) byTheme.push(entry); else storeSlotsByTheme.set(themeId, [entry]);
      }
      if (typeof cube.privateOwnerId === 'number'
        && (isChainTheme(themeId) || themeId === 'clothing_shop')) {
        pullSlots.push(entry);
      }
      if (themeId === 'warehouse_bldg') {
        const owner = ownerOfCube(cube);
        const list = warehousesByOwner.get(owner);
        if (list) list.push({ cube, slot }); else warehousesByOwner.set(owner, [{ cube, slot }]);
      }
    }
  }

  // V3.129 perf: fill penalty was recomputed inside every sort
  // comparison (each one rescanning inbound jobs). Scores cannot
  // change during a sort, so compute once per entry — same order.
  const sortByDistance = <T extends { cube: Cube; slot?: SlotIndex }>(
    list: T[], from: Cube
  ): T[] => {
    // V3.177 cert speed, exact-preserving: a 0/1-entry list is
    // already in distance order; building the score Map and
    // reading effective usage (pure reads, no side effects) for
    // it changed nothing. Most dispatch target lists are singletons.
    if (list.length <= 1) return list;
    const score = new Map<T, number>();
    for (const e of list) {
      const dist = Math.abs(e.cube.row - from.row) + Math.abs(e.cube.col - from.col);
      let fillPenalty = 0;
      if (e.slot !== undefined) {
        const key = makeSlotKey(e.cube.id, e.slot);
        const cap = capacityForTheme(themeOfSlotKey(key));
        if (cap) {
          const used = effectiveUsageOf(key);
          fillPenalty = Math.max(used.weightGrams / cap.weightGrams, used.volumeMl / cap.volumeMl) * 8;
        }
      }
      score.set(e, dist + fillPenalty);
    }
    return list.sort((a, b) => (score.get(a) ?? 0) - (score.get(b) ?? 0));
  };

  // V3.77 overflow: producer surplus goes to a SAME-OWNER warehouse
  // (40 kg, linked to his shops) before the palace central reserve —
  // a citizen's surplus is never dumped free into the king's store
  // when her own warehouse has room, and vice versa.
  const dispatchOverflow = (
    fromKey: string, fromCube: Cube, resource: ChainResourceKey, amount: number
  ): boolean => {
    const owner = ownerOfCube(fromCube);
    const warehouses = [...(warehousesByOwner.get(owner) ?? [])];
    sortByDistance(warehouses, fromCube);
    for (const wh of warehouses) {
      const whKey = makeSlotKey(wh.cube.id, wh.slot);
      const qty = Math.min(amount, freeUnitsFor(whKey, resource));
      if (qty > 0 && dispatch(fromKey, fromCube, resource, qty, whKey, wh.cube)) return true;
    }
    if (palace && palaceCubeId >= 0) {
      // V3.110 measured seed11: the central reserve accepted
      // UNLIMITED producer overflow (flour 1323, flax 722, wheat
      // 1309 units), so producers never filled their own store,
      // never stalled, and flooded every price to the 1-silver
      // floor while owners went illiquid paying wages. The palace
      // reserve is a month-scale buffer, not an infinite sink:
      // beyond the per-good cap the surplus stays in the
      // producer's store, storage_full stalls production honestly,
      // and downstream drain restarts it. Genesis/other stocks
      // already above the cap simply receive no new overflow.
      const held = Math.max(0, Math.floor(warehouse[resource as TradedResourceKey] ?? 0));
      const inbound = inboundReserved('warehouse', resource);
      const room = CENTRAL_OVERFLOW_CAP_PER_GOOD - held - inbound;
      if (room <= 0) return false;
      return dispatch(fromKey, fromCube, resource, Math.min(amount, room), 'warehouse', palace);
    }
    return false;
  };

  // V3.65 crown wholesale priority: before producer-push dispatch, a
  // PRIVATE chain consumer whose input store runs low buys from the
  // crown warehouse FIRST, on a real carried leg at the wholesale
  // price (payer = the private owner, payee = treasury). Measured
  // V3.62: warehouse wheat/flour had no leg into a chain consumer at
  // all — crown stock sat stranded (or exported raw) while private
  // mills and bakeries starved beside it, and wholesale to treasury
  // read only ~27 gold/month. Crown consumers keep producer-push
  // sourcing (an internal move is not a sale). No stock, no leg.
  if (palace && palaceCubeId >= 0) {
    for (const entry of pullSlots) {
      if (jobs.length >= MAX_ACTIVE_JOBS) break;
      const recipe = CHAIN_RECIPES[entry.themeId];
      // Chain consumers pull their recipe input (the weaver pulls
      // whichever fiber the crown actually stocks, cheaper first);
      // the clothing shop pulls its two shelf goods. Venues already
      // restock from the warehouse in section 3b below.
      type PullResource = Exclude<ChainResourceKey, 'meal' | 'drink'>;
      const inputRes = recipe?.inputResource as PullResource | undefined;
      const altRes = recipe?.altInputResource as PullResource | undefined;
      const alt2Res = recipe?.alt2InputResource as PullResource | undefined;
      const wants: Array<{ resource: PullResource; need: number }> =
        entry.themeId === 'wheat_farm' && brokerSlots.length > 0
          ? [] // V3.76: the farmer buys seed from the shop, not the crown store
          : entry.themeId === 'clothing_shop'
          ? [
              { resource: 'clothes', need: 8 },
              { resource: 'shoes', need: 8 },
            ]
          : inputRes &&
              entry.themeId !== 'cafe' &&
              entry.themeId !== 'restaurant'
            ? [
                {
                  resource: ([inputRes, altRes, alt2Res]
                    .filter((r): r is PullResource => !!r && (warehouse[r] ?? 0) > 0)
                    .sort((a, b) => wholesalePrice(a, input.prices) - wholesalePrice(b, input.prices))[0]
                    ?? inputRes),
                  need: Math.max(8, (recipe?.inputAmount ?? 1) * 4),
                },
              ]
            : [];
      if (chainCycleLossMaking(entry.themeId, input.prices)) continue;
      const destKey = makeSlotKey(entry.cube.id, entry.slot);
      const store = storeOf(destKey);
      for (const want of wants) {
        if (jobs.length >= MAX_ACTIVE_JOBS) break;
        const have = store[want.resource] + inboundReserved(destKey, want.resource);
        if (have >= want.need) continue;
        const stocked = Math.max(0, Math.floor(warehouse[want.resource] ?? 0));
        if (stocked <= 0) continue;
        const amount = Math.min(
          CARRY_BATCH,
          stocked,
          want.need - have,
          freeUnitsFor(destKey, want.resource)
        );
        if (amount <= 0) continue;
        const pathCells = findChainPathCells(cubes, palace, entry.cube, input.bridges, routeSignature);
        if (pathCells === null) continue;
        const carrier = claimCarrier(palace.id, entry.cube.id);
        if (citizens && !carrier) {
          noteCarrierWait(want.resource, 'warehouse', destKey);
          continue;
        }
        warehouse[want.resource] = stocked - amount;
        let order: TransportOrder | undefined;
        if (goldSlice) {
          order = {
            payer: ownerOfCube(entry.cube),
            payee: 'treasury',
            priceSilver: Math.max(
              0.5,
              Math.round(amount * wholesalePrice(want.resource, input.prices) * 2) / 2
            ),
          };
        }
        pushJob({
          id: nextJobId++,
          resource: want.resource,
          amount,
          fromKey: 'warehouse',
          toKey: destKey,
          fromCubeId: palace.id,
          toCubeId: entry.cube.id,
          departTick: tick,
          arriveTick: tick + travelTicksForPath(pathCells),
          carrierCitizenId: carrier?.id ?? null,
          routeSignature,
          pathCells,
          ...incomingStamp(want.resource, amount),
          ...(order ? { order } : {}),
        });
        transportWait = null;
      }
    }
  }

  const chainSlotsByTheme = new Map<ThemeId, SlotEntry[]>();
  for (const entry of chainSlots) {
    const list = chainSlotsByTheme.get(entry.themeId);
    if (list) list.push(entry); else chainSlotsByTheme.set(entry.themeId, [entry]);
  }

  // Farms: wheat → nearest broker shop (V3.76; legacy: nearest mill), overflow → central warehouse.
  for (const entry of chainSlotsByTheme.get('wheat_farm') ?? []) {
    const key = makeSlotKey(entry.cube.id, entry.slot);
    const store = storeOf(key);
    if (store.wheat <= 0) continue;
    // No broker: hold back 1 wheat as saved seed for the next sowing.
    const seedReserve = brokerSlots.length === 0 && store.seeds < 4 ? 1 : 0;
    let remaining = Math.min(CARRY_BATCH, Math.max(0, store.wheat - seedReserve));
    const mills = (brokerSlots.length > 0
      ? brokerSlots
      : [...(chainSlotsByTheme.get('mill') ?? [])]
    );
    sortByDistance(mills, entry.cube);
    for (const mill of mills) {
      if (remaining <= 0) break;
      const millKey = makeSlotKey(mill.cube.id, mill.slot);
      const free = freeUnitsFor(millKey, 'wheat');
      if (free <= 0) continue;
      const amount = Math.min(remaining, free);
      if (dispatch(key, entry.cube, 'wheat', amount, millKey, mill.cube)) {
        remaining -= amount;
      }
    }
    if (remaining > 0) dispatchOverflow(key, entry.cube, 'wheat', remaining);
  }

  // Mills: flour → nearest broker shop (V3.76; legacy: nearest bakery), overflow → central warehouse.
  for (const entry of chainSlotsByTheme.get('mill') ?? []) {
    const key = makeSlotKey(entry.cube.id, entry.slot);
    const store = storeOf(key);
    if (store.flour <= 0) continue;
    let remaining = Math.min(CARRY_BATCH, store.flour);
    const bakeries = (brokerSlots.length > 0
      ? brokerSlots
      : [...(chainSlotsByTheme.get('bakery') ?? [])]
    );
    sortByDistance(bakeries, entry.cube);
    for (const bakery of bakeries) {
      if (remaining <= 0) break;
      const bakeryKey = makeSlotKey(bakery.cube.id, bakery.slot);
      const free = freeUnitsFor(bakeryKey, 'flour');
      if (free <= 0) continue;
      const amount = Math.min(remaining, free);
      if (dispatch(key, entry.cube, 'flour', amount, bakeryKey, bakery.cube)) {
        remaining -= amount;
      }
    }
    if (remaining > 0) dispatchOverflow(key, entry.cube, 'flour', remaining);
  }

  // Bakeries: bread → nearest broker shop shelf (V3.76: shops sell
  // bread to people); no shop standing = central warehouse (legacy).
  for (const entry of chainSlotsByTheme.get('bakery') ?? []) {
    const key = makeSlotKey(entry.cube.id, entry.slot);
    const store = storeOf(key);
    if (store.bread < BREAD_DISPATCH_MIN) continue;
    let remaining = Math.min(CARRY_BATCH, store.bread);
    for (const broker of sortByDistance([...brokerSlots], entry.cube)) {
      if (remaining <= 0) break;
      const brokerKey = makeSlotKey(broker.cube.id, broker.slot);
      const free = freeUnitsFor(brokerKey, 'bread');
      if (free <= 0) continue;
      const amount = Math.min(remaining, free);
      if (dispatch(key, entry.cube, 'bread', amount, brokerKey, broker.cube)) remaining -= amount;
    }
    if (remaining > 0) dispatchOverflow(key, entry.cube, 'bread', remaining);
  }

  // V5 Prompt 8: clothing flows — identical carried-leg discipline:
  // nearest consumer with room first, durable overflow to the warehouse.
  // V3.175 cert speed, exact-preserving: the target list for a
  // theme set is layout-static this tick; cache the filtered list
  // (same storeSlots order) and copy it before the in-place sort.
  const dispatchTargetsCache = new Map<string, SlotEntry[]>();
  const dispatchFlow = (
    fromTheme: ThemeId,
    resource: ChainResourceKey,
    targetThemes: readonly ThemeId[],
    overflowToWarehouse: boolean
  ): void => {
    // V3.177 cert speed, exact-preserving: ~35 flows are named
    // every tick and most source themes do not stand in a given
    // kingdom — return before the cache-key join and target
    // filter. Single-theme keys skip the join; a 0/1-target list
    // needs no copy before the (now no-op) sort, and the loop
    // below never mutates the target list it iterates.
    const sources = storeSlotsByTheme.get(fromTheme);
    if (!sources || sources.length === 0) return;
    const cacheKey = targetThemes.length === 1
      ? targetThemes[0]
      : targetThemes.join('|');
    let baseTargets = dispatchTargetsCache.get(cacheKey);
    if (!baseTargets) {
      baseTargets = storeSlots.filter((e) => targetThemes.includes(e.themeId));
      dispatchTargetsCache.set(cacheKey, baseTargets);
    }
    for (const entry of sources) {
      const key = makeSlotKey(entry.cube.id, entry.slot);
      const store = storeOf(key);
      if (store[resource] <= 0) continue;
      let remaining = Math.min(CARRY_BATCH, store[resource]);
      const targets = baseTargets.length <= 1
        ? baseTargets
        : sortByDistance([...baseTargets], entry.cube);
      for (const target of targets) {
        if (remaining <= 0) break;
        const targetKey = makeSlotKey(target.cube.id, target.slot);
        const free = freeUnitsFor(targetKey, resource);
        if (free <= 0) continue;
        const amount = Math.min(remaining, free);
        if (dispatch(key, entry.cube, resource, amount, targetKey, target.cube)) {
          remaining -= amount;
        }
      }
      if (remaining > 0 && overflowToWarehouse) {
        dispatchOverflow(key, entry.cube, resource, remaining);
      }
    }
  };

  dispatchFlow('cotton_farm', 'cotton', ['weaver'], true);
  // Chain-plan element 4 (flax): the blue field's fiber rides the same
  // carried-leg discipline to the weaver, with warehouse overflow.
  dispatchFlow('flax_farm', 'flax', ['weaver'], true);
  dispatchFlow('weaver', 'cloth', ['clothing_factory'], true);
  dispatchFlow('clothing_factory', 'clothes', ['clothing_shop'], true);
  // Chain-plan element 5 (leather → shoes): the tannery's leather rides
  // a carried leg to the shoe workshop, whose shoes ride a carried leg
  // to the clothing shop's second shelf — both with warehouse overflow,
  // and both carrying a frozen purchase order when the two ends have
  // different owners (the element-3 machinery, automatic here).
  dispatchFlow('tannery', 'leather', ['shoe_workshop'], true);
  dispatchFlow('shoe_workshop', 'shoes', ['clothing_shop'], true);
  // Chain-plan element 6: forged tools ride the carried leg to the
  // central warehouse — the one fungible tools stock lives there.
  dispatchFlow('blacksmith', 'tools', [], true);
  dispatchFlow('carpenter', 'tools', [], true);
  // V3.76 broker onward legs: the shop sells wheat to the nearest mill
  // and flour to the nearest bakery (at its ask). Bread stays on the
  // shelf for people. No overflow: unsold broker stock is its risk.
  // V3.76 seed selection (أصل البذور): a broker shop selects seed from
  // its real wheat stock — 1 wheat -> 2 seed units, ledgered, only
  // while its seed shelf runs low, reserving seed wheat BEFORE the
  // mill leg drains the shelf (1 seed sows 3 wheat: selection sustains). This is the recycling loop that keeps sowing alive
  // after the genesis seed stock is spent; no seed from nothing.
  for (const broker of brokerSlots) {
    const key = makeSlotKey(broker.cube.id, broker.slot);
    const store = storeOf(key);
    if (store.seeds >= 8 || store.wheat < 3) continue;
    const convert = Math.min(2, store.wheat - 2, Math.ceil((8 - store.seeds) / 2));
    if (convert <= 0) continue;
    store.wheat -= convert;
    totals.wheatToSeed += convert;
    store.seeds += convert * 2;
    totals.seedsSelected += convert * 2;
    tradeEvents.push({ resource: 'seeds', qty: convert * 2, side: 'supply', stock: store.seeds });
    tradeEvents.push({ resource: 'wheat', qty: convert, side: 'demand', stock: store.wheat });
  }
  dispatchFlow('shop', 'seeds', ['wheat_farm'], false);
  dispatchFlow('grand_market', 'seeds', ['wheat_farm'], false);
  dispatchFlow('shop', 'wheat', ['mill'], false);
  dispatchFlow('grand_market', 'wheat', ['mill'], false);
  dispatchFlow('shop', 'flour', ['bakery'], false);
  // V3.142 dates/honey + orchard repair: fruit/dates/honey ride real
  // carried legs to the broker shop shelf (citizens buy there);
  // orchard fruit may also feed an apiary directly, and a shop sells
  // fruit onward to an apiary (ask-gated private purchase). Overflow
  // to warehouse only when no broker shelf has room.
  dispatchFlow('orchard', 'fruit', ['shop', 'grand_market', 'apiary'], true);
  dispatchFlow('palm_grove', 'dates', ['shop', 'grand_market'], true);
  dispatchFlow('apiary', 'honey', ['shop', 'grand_market'], true);
  dispatchFlow('shop', 'fruit', ['apiary'], false);
  dispatchFlow('grand_market', 'fruit', ['apiary'], false);
  // V3.143 tea+wool carried legs: tea farm -> broker shop/cafe,
  // shop sells tea onward to cafe; sheep pasture -> weaver/shop,
  // shop sells wool onward to weaver. Overflow warehouse.
  dispatchFlow('tea_farm', 'tea', ['shop', 'grand_market', 'cafe'], true);
  dispatchFlow('sheep_pasture', 'wool', ['weaver', 'shop', 'grand_market'], true);
  dispatchFlow('brick_kiln', 'brick', ['shop', 'grand_market'], true);
  dispatchFlow('glass_furnace', 'glass', ['shop', 'grand_market'], true);
  dispatchFlow('coal_mine', 'coal', ['steel_furnace', 'shop', 'grand_market'], true);
  dispatchFlow('steel_furnace', 'steel', ['gear_workshop', 'shop', 'grand_market'], true);
  dispatchFlow('rubber_grove', 'rubber', ['shoe_workshop', 'shop', 'grand_market'], true);
  dispatchFlow('gear_workshop', 'gears', ['shop', 'grand_market'], true);
  dispatchFlow('shop', 'tea', ['cafe'], false);
  dispatchFlow('grand_market', 'tea', ['cafe'], false);
  dispatchFlow('shop', 'wool', ['weaver'], false);
  dispatchFlow('grand_market', 'wool', ['weaver'], false);
  dispatchFlow('shop', 'crops', ['sheep_pasture'], false);
  dispatchFlow('grand_market', 'crops', ['sheep_pasture'], false);
  dispatchFlow('grand_market', 'flour', ['bakery'], false);

  // ── V3.77 warehouse distribution (40 kg -> owner's shops at shortage) ──
  // The warehouse serves ONLY its owner's linked shops (explicit group
  // or all same-owner). Priorities/minimums/distance/cost come from
  // planReplenishment; every leg is a real carried job, stock counted
  // once (warehouse-available -> job -> shop at delivery only).
  let tickFacilities: StorageFacility[] | null = null;
  {
    const facilities = deriveStorageFacilities(cubes, stores, makeSlotKey);
    tickFacilities = facilities;
    const shopFacilities = facilities.filter((f) => f.kind === 'shop');
    const distributed = new Set<string>();
    for (const wh of facilities.filter((f) => f.kind === 'warehouse')) {
      if (jobs.length >= MAX_ACTIVE_JOBS) break;
      // Owner shop list is mandatory at the API (V3.81): no explicit
      // group means the owner declares all his own shops, explicitly.
      const explicit = input.chains.storageLinks?.[wh.key]
        ?? shopFacilities.filter((x) => x.owner === wh.owner).map((x) => x.key);
      const linked = resolveLinkedShops(wh, shopFacilities, explicit).shops
        .map((shop) => ({ ...shop, stock: effectiveStockOf(shop.key) }));
      if (linked.length === 0) continue;
      const whCube = cubeById.get(wh.cubeId);
      if (!whCube) continue;
      const plan = planReplenishment({
        warehouse: { ...wh, stock: { ...readStoreOf(wh.key) } },
        shops: linked,
        tick,
        agreements: input.chains.storageAgreements,
        carryBatch: CARRY_BATCH,
      });
      for (const t of plan.transfers) {
        if (jobs.length >= MAX_ACTIVE_JOBS) break;
        const destCube = cubeById.get(Number(t.toKey.split(':')[0]));
        if (!destCube) continue;
        // V3.78/V3.88: a real worker (shop staff first, then
        // warehouse staff, then any free eligible citizen) walks
        // empty to the warehouse, loads, walks back — the SAME
        // citizen reserved for the whole cycle. No free citizen =
        // the transfer waits at the warehouse with its reason;
        // never a legacy leg carried by nobody.
        const pathCells = findChainPathCells(cubes, destCube, whCube, input.bridges, routeSignature);
        const carrier = pathCells !== null
          && readStoreOf(wh.key)[t.good] >= t.qty
          && physicalRoomFor(t.toKey, t.good, t.qty)
          ? claimCarrier(whCube.id, destCube.id)
          : null;
        if (citizens && pathCells !== null && !carrier
          && readStoreOf(wh.key)[t.good] >= t.qty
          && physicalRoomFor(t.toKey, t.good, t.qty)) {
          noteCarrierWait(t.good, wh.key, t.toKey);
        }
        if (carrier && pathCells !== null) {
          storeOf(wh.key)[t.good] -= t.qty; // reserve: available falls now
          const phys = GOOD_PHYSICAL[t.good];
          const loadKg = (t.qty * phys.weightGrams) / 1000;
          const jc = ensureJobCounts();
          const queueDelay = congestionDelayTicks(
            (jc.byTo.get(t.toKey) ?? 0)
            + (jc.loadingByFrom.get(wh.key) ?? 0)
            - (jc.loadingByFromTo.get(`${wh.key}|${t.toKey}`) ?? 0)
          );
          pushJob({
            id: nextJobId++, resource: t.good, amount: t.qty,
            fromKey: wh.key, toKey: t.toKey,
            fromCubeId: whCube.id, toCubeId: destCube.id,
            departTick: tick,
            arriveTick: tick + walkTicks(pathCells, 0) + queueDelay,
            carrierCitizenId: carrier.id,
            routeSignature,
            pathCells,
            phase: 'to_source',
            requestId: `req-${tick}-${wh.key}-${t.toKey}-${t.good}`,
            weightGrams: t.qty * phys.weightGrams,
            volumeMl: t.qty * phys.volumeMl,
            ...incomingStamp(t.good, t.qty),
            transportCostSilver: transportCostSilver(pathCells, t.qty, t.good),
            carrierFatigue: fatigueForLeg(pathCells, loadKg),
            queueDelayTicks: queueDelay,
          });
          distributed.add(`${t.toKey}:${t.good}`);
          transportWait = null;
        } else if (!citizens
          && dispatch(wh.key, whCube, t.good, t.qty, t.toKey, destCube)) {
          distributed.add(`${t.toKey}:${t.good}`);
        }
      }
      // Stock the warehouse itself from the palace central reserve
      // when a linked shop is short and the warehouse is empty: crown
      // warehouse = internal move; citizen warehouse = wholesale SALE
      // (she buys, the king never gives free and never draws hers).
      if (palace && palaceCubeId >= 0) {
        for (const good of ['seeds', 'bread', 'wheat', 'flour'] as const) {
          if (jobs.length >= MAX_ACTIVE_JOBS) break;
          const phys = GOOD_PHYSICAL[good];
          const whHave = readStoreOf(wh.key)[good] + inboundReserved(wh.key, good);
          const shopShort = linked.some(
            (shop) => ((readStoreOf(shop.key)[good] ?? 0)
              + (inboundStockOf(shop.key)[good] ?? 0)) < phys.minStock
          );
          if (!shopShort || whHave >= phys.minStock) continue;
          const amount = Math.min(
            CARRY_BATCH, Math.max(0, Math.floor(warehouse[good] ?? 0)),
            phys.targetStock - whHave, freeUnitsFor(wh.key, good)
          );
          if (amount <= 0) continue;
          const pathCells = findChainPathCells(cubes, palace, whCube, input.bridges, routeSignature);
          if (pathCells === null) continue;
          const carrier = claimCarrier(palace.id, wh.cubeId);
          if (citizens && !carrier) {
            noteCarrierWait(good, 'warehouse', wh.key);
            continue;
          }
          warehouse[good] = Math.floor(warehouse[good] ?? 0) - amount;
          let order: TransportOrder | undefined;
          if (goldSlice && wh.owner !== 'treasury') {
            order = {
              payer: wh.owner, payee: 'treasury',
              priceSilver: Math.max(0.5, Math.round(amount * wholesalePrice(good, input.prices) * 2) / 2),
            };
          }
          const loadKg = (amount * phys.weightGrams) / 1000;
          pushJob({
            id: nextJobId++, resource: good, amount,
            fromKey: 'warehouse', toKey: wh.key,
            fromCubeId: palace.id, toCubeId: wh.cubeId,
            departTick: tick,
            arriveTick: tick + walkTicks(pathCells, loadKg),
            carrierCitizenId: carrier?.id ?? null,
            routeSignature,
            pathCells,
            weightGrams: amount * phys.weightGrams,
            volumeMl: amount * phys.volumeMl,
            ...incomingStamp(good, amount),
            transportCostSilver: transportCostSilver(pathCells, amount, good),
            carrierFatigue: fatigueForLeg(pathCells, loadKg),
            ...(order ? { order } : {}),
          });
          transportWait = null;
        }
      }
    }
    // Surplus relief: a tight/full shop sheds above-target stock to
    // its owner's warehouse, freeing 20 kg shelf for essentials.
    for (const shop of shopFacilities) {
      if (jobs.length >= MAX_ACTIVE_JOBS) break;
      // V3.154 perf: same fill/state as storagePressure on the
      // effective stock, without building that object or paying
      // its second usage sum for the signed remainder.
      const usedEff = effectiveUsageOf(shop.key);
      const fillRatio = Math.max(
        usedEff.weightGrams / SHOP_CAPACITY.weightGrams,
        usedEff.volumeMl / SHOP_CAPACITY.volumeMl
      );
      if (fillRatio < 0.8) continue;
      const shopCube = cubeById.get(shop.cubeId);
      if (!shopCube) continue;
      const ownWarehouses = facilities.filter(
        (f) => f.kind === 'warehouse' && f.owner === shop.owner
          && resolveLinkedShops(f, [shop],
            input.chains.storageLinks?.[f.key] ?? (f.owner === shop.owner ? [shop.key] : [])).shops.length > 0
      );
      for (const good of ['bread', 'crops', 'fruit', 'dates', 'honey', 'fish', 'clothes', 'shoes'] as ChainResourceKey[]) {
        if (distributed.has(`${shop.key}:${good}`)) continue;
        const excess = Math.floor(readStoreOf(shop.key)[good] ?? 0) - GOOD_PHYSICAL[good].targetStock;
        if (excess <= 0) continue;
        for (const wh of ownWarehouses) {
          const whCube = cubeById.get(wh.cubeId);
          if (!whCube) continue;
          const qty = Math.min(CARRY_BATCH, excess, freeUnitsFor(wh.key, good));
          if (qty > 0 && dispatch(shop.key, shopCube, good, qty, wh.key, whCube)) break;
        }
      }
    }
  }

  // No broker standing: genesis/warehouse seed reaches the farm on a
  // real leg (legacy fallback, exactly like direct farm->mill). With a
  // shop standing the farmer buys from the shop instead — never both.
  if (brokerSlots.length === 0 && palace && palaceCubeId >= 0) {
    for (const entry of chainSlots) {
      if (entry.themeId !== 'wheat_farm') continue;
      const destKey = makeSlotKey(entry.cube.id, entry.slot);
      const have = readStoreOf(destKey).seeds + inboundReserved(destKey, 'seeds');
      if (have >= 8 || (warehouse.seeds ?? 0) <= 0) continue;
      const amount = Math.min(CARRY_BATCH, warehouse.seeds ?? 0, 8 - have);
      if (amount <= 0) continue;
      const pathCells = findChainPathCells(cubes, palace, entry.cube, input.bridges, routeSignature);
      if (pathCells === null) continue;
      const carrier = claimCarrier(palace.id, entry.cube.id);
      if (citizens && !carrier) {
        noteCarrierWait('seeds', 'warehouse', destKey);
        continue;
      }
      warehouse.seeds = (warehouse.seeds ?? 0) - amount;
      pushJob({
        id: nextJobId++, resource: 'seeds', amount,
        fromKey: 'warehouse', toKey: destKey,
        fromCubeId: palace.id, toCubeId: entry.cube.id,
        departTick: tick, arriveTick: tick + travelTicksForPath(pathCells),
        carrierCitizenId: carrier?.id ?? null, routeSignature, pathCells,
        ...incomingStamp('seeds', amount),
      });
      transportWait = null;
      tradeEvents.push({ resource: 'seeds', qty: amount, side: 'demand', stock: warehouse.seeds });
    }
  }

  // 3b) Restock (chain-plan element 7, B23): the central warehouse is
  // WHOLESALE ONLY — raw food reaches a shop's shelf or a venue's
  // kitchen store on a real carried leg out of the palace, and a
  // PRIVATE receiver BUYS it: the leg freezes a purchase order at the
  // wholesale price (payer = the receiving owner, payee = the
  // treasury), settled at delivery by the same machinery as every
  // other order. A crown receiver moves its own stock for free. No
  // path, no leg — the shelf stays empty and the shortage cause chain
  // (foodChannel.ts) says exactly that.
  if (palace && palaceCubeId >= 0) {
    type RestockKey = 'fish' | 'crops' | 'fruit' | 'dates' | 'honey' | 'tea' | 'wool' | 'brick' | 'glass' | 'coal' | 'steel' | 'rubber' | 'gears' | 'lamb' | 'beef' | 'bread' | 'seeds' | 'oil' | 'jewelry';
    const RESTOCK_GOODS: Partial<Record<ThemeId, readonly RestockKey[]>> = {
      shop: ['fish', 'crops', 'fruit', 'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb', 'beef', 'bread', 'seeds', 'oil', 'jewelry'],
      grand_market: ['fish', 'crops', 'fruit', 'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb', 'beef', 'bread', 'seeds', 'oil', 'jewelry'],
      restaurant: ['bread', 'lamb', 'beef'],
      cafe: ['crops', 'tea'],
    };
    for (const entry of storeSlots) {
      const goods = RESTOCK_GOODS[entry.themeId];
      if (!goods) continue;
      const destKey = makeSlotKey(entry.cube.id, entry.slot);
      const store = storeOf(destKey);
      const threshold = entry.themeId === 'restaurant' || entry.themeId === 'cafe' ? 6 : 12;
      for (const good of goods) {
        if (jobs.length >= MAX_ACTIVE_JOBS) break;
        const have = store[good] + inboundReserved(destKey, good);
        if (have >= threshold) continue;
        if ((warehouse[good] ?? 0) <= 0) continue;
        const amount = Math.min(
          CARRY_BATCH,
          warehouse[good] ?? 0,
          freeUnitsFor(destKey, good)
        );
        if (amount <= 0) continue;
        const pathCells = findChainPathCells(cubes, palace, entry.cube, input.bridges, routeSignature);
        if (pathCells === null) continue; // no street route: goods wait
        const carrier = claimCarrier(palace.id, entry.cube.id);
        if (citizens && !carrier) {
          noteCarrierWait(good as ChainResourceKey, 'warehouse', destKey);
          continue;
        }
        warehouse[good] = (warehouse[good] ?? 0) - amount;
        let order: TransportOrder | undefined;
        if (goldSlice) {
          const payer = ownerOfCube(entry.cube);
          if (payer !== 'treasury') {
            order = {
              payer,
              payee: 'treasury',
              priceSilver: Math.max(
                0.5,
                Math.round(amount * wholesalePrice(good, input.prices) * 2) / 2
              ),
            };
          }
        }
        pushJob({
          id: nextJobId++,
          resource: good as ChainResourceKey,
          amount,
          fromKey: 'warehouse',
          toKey: destKey,
          fromCubeId: palace.id,
          toCubeId: entry.cube.id,
          departTick: tick,
          arriveTick: tick + travelTicksForPath(pathCells),
          carrierCitizenId: carrier?.id ?? null,
          routeSignature,
          pathCells,
          ...incomingStamp(good as ChainResourceKey, amount),
          ...(order ? { order } : {}),
        });
        transportWait = null;
        totals.foodUnitsRestocked += amount;
      }
    }
  }

  // Drop empty store records to keep saves lean.
  for (const key of Object.keys(stores)) {
    const s = stores[key];
    if (CHAIN_RESOURCE_KEYS.every((k) => s[k] === 0)) delete stores[key];
  }

  return {
    cubes: nextCubes,
    warehouse,
    chains: {
      stores,
      jobs,
      progress,
      nextJobId,
      tick,
      totals,
      specializationByProvince: { ...input.chains.specializationByProvince },
      ...(input.chains.storageLinks
        ? { storageLinks: Object.fromEntries(
            Object.entries(input.chains.storageLinks).map(([whKey, shopKeys]) => {
              // Link resolution reads key/kind/owner only (layout-
              // static this tick); reuse the distribution facilities.
              const facilities = tickFacilities
                ?? deriveStorageFacilities(cubes, stores, makeSlotKey);
              const wh = facilities.find((f) => f.key === whKey && f.kind === 'warehouse');
              return [whKey, wh ? resolveLinkedShops(wh, facilities,
                Array.isArray(shopKeys) ? shopKeys.filter((k): k is string => typeof k === 'string') : []).shops.map((x) => x.key) : []];
            })
          ) }
        : {}),
      ...(input.chains.storageAgreements?.length
        ? { storageAgreements: input.chains.storageAgreements }
        : {}),
      transportWait,
    },
    prayerBonusPool,
    gold: goldSlice,
    tradeEvents,
  };
}

/**
 * V3.78/V3.83 cancel a replenishment leg without losing goods:
 * before loading the reservation releases back to the warehouse
 * available stock; after loading the worker RETURNS with the load
 * (phase 'returning') — but only when the return shelf truly has
 * room for stock + other shipments' incomingReservedKg claims +
 * this load. With no return room the job becomes 'return_blocked':
 * the carrier holds the load, its destination claim transfers to
 * the return warehouse with priority, and the tick retries until
 * room frees. Never vanish, never fake-deliver, never overfill.
 * `returnCapacity` defaults to the warehouse law (40 kg/80 L) —
 * a replenishment leg's source is a warehouse_bldg; a caller
 * cancelling a shop-sourced leg must declare the shop capacity.
 */
export function cancelReplenishmentJob(
  chains: ChainState, jobId: number,
  opts?: { returnCapacity?: StorageCapacity }
): { chains: ChainState; ok: boolean; blocked: boolean; reasonAr: string } {
  const job = chains.jobs.find((j) => j.id === jobId);
  if (!job || !job.phase) {
    return { chains, ok: false, blocked: false, reasonAr: 'لا طلب تموين بهذا الرقم' };
  }
  if (job.order) {
    return { chains, ok: false, blocked: false, reasonAr: 'دي شحنة بيع بين مالكين، مفيش إلغاء بعد خروجها — تمنها بيتسوى عند التسليم.' };
  }
  if (job.phase === 'returning' || job.phase === 'return_blocked') {
    return { chains, ok: false, blocked: false, reasonAr: 'دي أصلًا راجعة لمخزن المصدر بعد إلغاء، مفيش إلغاء تاني.' };
  }
  if (job.phase === 'unloading') {
    return { chains, ok: false, blocked: false, reasonAr: 'التفريغ بدأ — الإلغاء الآن يكسر التسليم، انتظر اكتماله' };
  }
  const capacity = opts?.returnCapacity ?? WAREHOUSE_CAPACITY;
  const phys = GOOD_PHYSICAL[job.resource];
  const srcStock = normalizeStore(chains.stores[job.fromKey]);
  const used = storageUsage(srcStock);
  // Other inbound claims on the return shelf (this job excluded: its
  // claim currently sits on the shop, or on home while blocked).
  const others = chains.jobs
    .filter((j) => j.id !== jobId && j.toKey === job.fromKey)
    .reduce((acc, j) => {
      const jp = GOOD_PHYSICAL[j.resource];
      return {
        weightGrams: acc.weightGrams + j.amount * jp.weightGrams,
        volumeMl: acc.volumeMl + j.amount * jp.volumeMl,
      };
    }, { weightGrams: 0, volumeMl: 0 });
  const returnFits =
    used.weightGrams + others.weightGrams + job.amount * phys.weightGrams <= capacity.weightGrams
    && used.volumeMl + others.volumeMl + job.amount * phys.volumeMl <= capacity.volumeMl;
  const stamp = incomingStamp(job.resource, job.amount);
  if (!returnFits) {
    const jobs = chains.jobs.map((j) => j.id === jobId
      ? { ...j, phase: 'return_blocked' as const, toKey: j.fromKey, toCubeId: j.fromCubeId,
          departTick: chains.tick, arriveTick: chains.tick + 1, ...stamp }
      : j);
    return {
      chains: { ...chains, jobs }, ok: true, blocked: true,
      reasonAr: `اتلغت بعد التحميل ومفيش مكان عودة دلوقتي: مخزن صاحبها سعته ${capacity.weightGrams / 1000} كيلو/${capacity.volumeMl / 1000} لتر، والموجود فيه والجاي في الطريق (${(others.weightGrams / 1000).toFixed(1)} كيلو) مش سايبين مكان للحمل ${stamp.incomingReservedKg} كيلو. الحمل يفضل مع العامل ومكانه محجوز بأولوية لحد ما يفضى مكان — البضاعة مش بتضيع ومش بتتسلم بالوهم.`,
    };
  }
  if (job.phase === 'to_source' || job.phase === 'loading') {
    const stores = { ...chains.stores };
    const src = normalizeStore(stores[job.fromKey]);
    src[job.resource] += job.amount;
    stores[job.fromKey] = src;
    return {
      chains: { ...chains, stores, jobs: chains.jobs.filter((j) => j.id !== jobId) },
      ok: true, blocked: false,
      reasonAr: 'اتلغت قبل التحميل: مكانها المحجوز في المحل اتفك، والبضاعة رجعت متاحة في مخزن صاحبها.',
    };
  }
  const jobs = chains.jobs.map((j) => j.id === jobId
    ? { ...j, phase: 'returning' as const, toKey: j.fromKey, toCubeId: j.fromCubeId,
        departTick: chains.tick, arriveTick: chains.tick + walkTicks(j.pathCells, (j.amount * phys.weightGrams) / 1000),
        ...stamp }
    : j);
  return {
    chains: { ...chains, jobs }, ok: true, blocked: false,
    reasonAr: 'اتلغت بعد التحميل: العامل راجع بالحمل لمخزن صاحبه ومكانه محجوز هناك — البضاعة مش بتضيع ومش بتتسلم بالوهم.',
  };
}

/** Damage in transit: declared loss deducted from the load, never delivered. */
export function applyTransportDamage(
  chains: ChainState, jobId: number, damagedQty: number
): { chains: ChainState; ok: boolean; lostQty: number; reasonAr: string } {
  const job = chains.jobs.find((j) => j.id === jobId);
  if (!job) return { chains, ok: false, lostQty: 0, reasonAr: 'لا شحنة بهذا الرقم' };
  const lostQty = Math.max(0, Math.min(job.amount, Math.floor(damagedQty)));
  if (lostQty <= 0) return { chains, ok: false, lostQty: 0, reasonAr: 'لا تلف' };
  const remaining = job.amount - lostQty;
  const phys = GOOD_PHYSICAL[job.resource];
  const jobs = remaining <= 0
    ? chains.jobs.filter((j) => j.id !== jobId)
    : chains.jobs.map((j) => j.id === jobId
      ? { ...j, amount: remaining, weightGrams: remaining * phys.weightGrams, volumeMl: remaining * phys.volumeMl,
          ...incomingStamp(j.resource, remaining) }
      : j);
  return {
    chains: { ...chains, jobs }, ok: true, lostQty,
    reasonAr: `تلف معلن: خُصم ${lostQty} من الحمل وسُجل خسارة — لا يصل للمحل`,
  };
}
