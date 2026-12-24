/**
 * V3.92 — material chains completion (development only, over V3.89).
 *
 * Clothes / leather / tools are REAL batch chains sold through shops;
 * fish / wood / stone manufacture, transport and sell independently
 * (no chain waits on another). Recipes are data in productionLedger
 * (alternatives never mixed, declared byproducts, loss = yield<1000
 * + mass remainder, quality from the actual input batches). Every
 * batch of cloth/leather/cotton/iron keeps its source identity
 * (sourceAr + parentBatchIds provenance) through split/merge/sale.
 *
 * The shop is the broker: producers sell INTO the nearest shop at its
 * bid, buyers buy FROM the shop at its ask (brokerQuote), and every
 * settled unit hits the instant bourse in the same call
 * (applyInstantTrades) — never tomorrow. Shelf law is احمد's:
 * shop 20 kg, warehouse 40 kg (volume twins 40 L / 80 L); a load
 * that does not fit is refused whole with an Arabic reason, and an
 * in-transit load already reserves its destination shelf.
 */
import {
  PRODUCTION_RECIPES, PRODUCTION_RESOURCES, auditLedger, deserializeLedger,
  provenanceOf, settleSale, transferBatch,
  type Batch, type ProductionLedger, type Result,
} from './productionLedger';
import {
  applyInstantTrades, brokerQuote, qualityPriceFactor,
  type InstantResult, type LivePressure,
} from './liveBourse';
import { SHOP_CAPACITY, WAREHOUSE_CAPACITY } from './storageDistribution';
import type { PriceMap, TradedResourceKey } from './types';
import {
  buildingsCountAr, citizensCountAr, countedVerbAr, pairsCountAr,
  plotsCountAr, seatsCountAr, timesObjectCountAr, unitsCountAr,
  unitsObjectCountAr,
} from './countNounAr';

export interface MaterialChain {
  id: string;
  nameAr: string;
  recipeIds: readonly string[];
  finalGoods: readonly string[];
  shopAr: string;
  /** Manufactures/transports/sells without any other chain. */
  independent: boolean;
}

export const MATERIAL_CHAINS: readonly MaterialChain[] = [
  { id: 'clothes', nameAr: 'سلسلة الملابس', recipeIds: ['grow_cotton', 'grow_flax', 'weave_cloth', 'sew_clothes'], finalGoods: ['clothes'], shopAr: 'محل ملابس/محل وسيط', independent: true },
  { id: 'leather', nameAr: 'سلسلة الجلد والأحذية', recipeIds: ['raise_livestock', 'tan_leather', 'make_shoes'], finalGoods: ['shoes', 'leather'], shopAr: 'محل ملابس/محل وسيط', independent: true },
  { id: 'tools', nameAr: 'سلسلة الأدوات', recipeIds: ['mine_iron_ore', 'smelt_iron', 'forge_tools', 'carpenter_tools'], finalGoods: ['tools'], shopAr: 'محل وسيط', independent: true },
  { id: 'fish', nameAr: 'سلسلة السمك', recipeIds: ['catch_fish', 'smoke_fish'], finalGoods: ['fish', 'smokedFish'], shopAr: 'محل وسيط', independent: true },
  { id: 'wood', nameAr: 'سلسلة الخشب', recipeIds: ['log_wood', 'saw_planks', 'make_charcoal'], finalGoods: ['wood', 'planks', 'charcoal'], shopAr: 'محل وسيط', independent: true },
  { id: 'stone', nameAr: 'سلسلة الحجر', recipeIds: ['quarry_stone', 'cut_stone'], finalGoods: ['stone', 'cutStone', 'gravel'], shopAr: 'محل وسيط/مخزن البنّاء', independent: true },
];

/** Silver anchors for ledger-only goods (starting range, not a cap). */
export const MATERIAL_ANCHORS_SILVER: Readonly<Record<string, number>> = {
  cottonseed: 2, flaxseed: 2, rags: 1.5, leatherScraps: 3, ironOre: 6,
  ironScrap: 5, slag: 1, charcoal: 4, ash: 1, smokedFish: 9, fishOil: 4,
  planks: 8, woodChips: 1.5, cutStone: 10, gravel: 2,
};

const TRADED = new Set<string>([
  'fish', 'crops', 'wheat', 'flour', 'fruit', 'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb', 'beef', 'bread',
  'wood', 'water', 'stone', 'iron', 'copper', 'goldOre', 'gem', 'tools',
  'jewelry', 'oil', 'cotton', 'cloth', 'clothes', 'flax', 'hide',
  'leather', 'shoes', 'seeds',
]);
export const isTradedMaterial = (r: string): r is TradedResourceKey => TRADED.has(r);

export type FacilityKind = 'shop' | 'warehouse';
export const capacityOf = (kind: FacilityKind) =>
  kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY;

/** Mass/volume already on a shelf, counting in-transit loads that
 * reserved this destination at dispatch (location `in-transit:<dest>`). */
export function shelfUsage(
  ledger: ProductionLedger, locationId: string,
): { weightGrams: number; volumeMl: number } {
  let weightGrams = 0, volumeMl = 0;
  for (const b of Object.values(ledger.batches)) {
    if (b.remaining <= 0) continue;
    if (b.locationId !== locationId && b.locationId !== `in-transit:${locationId}`) continue;
    const def = PRODUCTION_RESOURCES[b.resource];
    if (!def) continue;
    weightGrams += def.massGramsPerUnit * b.remaining;
    volumeMl += def.volumeMlPerUnit * b.remaining;
  }
  return { weightGrams, volumeMl };
}

export interface CapacityFit {
  ok: boolean;
  reasonAr: string;
  remainingWeightGrams: number;
  remainingVolumeMl: number;
  maxQty: number;
}

/** 20 kg shop / 40 kg warehouse fit for an incoming load, by weight
 * AND volume. Unknown goods are refused, never ignored. */
export function capacityFit(args: {
  ledger: ProductionLedger; locationId: string; kind: FacilityKind;
  resource: string; qty: number;
}): CapacityFit {
  const cap = capacityOf(args.kind);
  const used = shelfUsage(args.ledger, args.locationId);
  const remainingWeightGrams = cap.weightGrams - used.weightGrams;
  const remainingVolumeMl = cap.volumeMl - used.volumeMl;
  const def = PRODUCTION_RESOURCES[args.resource];
  const label = args.kind === 'warehouse' ? 'المخزن (40 كجم)' : 'المحل (20 كجم)';
  if (!def || !Number.isFinite(args.qty) || args.qty <= 0) {
    return { ok: false, reasonAr: `سلعة أو كمية مش مظبوطة — مرفوضة عند ${label}`, remainingWeightGrams, remainingVolumeMl, maxQty: 0 };
  }
  const maxQty = Math.max(0, Math.min(
    Math.floor(remainingWeightGrams / def.massGramsPerUnit),
    Math.floor(remainingVolumeMl / def.volumeMlPerUnit),
  ));
  const ok = args.qty <= maxQty;
  return {
    ok, maxQty, remainingWeightGrams, remainingVolumeMl,
    reasonAr: ok ? '' : `${label} لا يتسع لـ${unitsObjectCountAr(args.qty)} من ${def.nameAr} —\nالمتاح ${unitsCountAr(maxQty)} فقط (وزن/حجم)؛ وزّع على محل/مخزن آخر`,
  };
}

/**
 * Visible transport, leg 1: the carrier takes custody and the load
 * sits at `in-transit:<dest>`, reserving destination shelf from the
 * dispatch moment. Nothing teleports; stock is in exactly one place.
 */
export function dispatchTransport(
  ledger: ProductionLedger,
  input: {
    sourceBatchId: string; quantity: number; destLocationId: string;
    destKind: FacilityKind; carrierCustodyId: string; tick: number;
    idempotencyKey: string; referenceId: string;
  },
): Result<{ ledger: ProductionLedger; batch: Batch }> {
  const source = ledger.batches[input.sourceBatchId];
  if (!source) {
    return { ok: false, error: { code: 'INSUFFICIENT_BATCH', message: 'دفعة النقل مش معروفة' } };
  }
  const fit = capacityFit({
    ledger, locationId: input.destLocationId, kind: input.destKind,
    resource: source.resource, qty: input.quantity,
  });
  if (!fit.ok) return { ok: false, error: { code: 'INVALID_TRANSFER', message: fit.reasonAr } };
  return transferBatch(ledger, {
    sourceBatchId: input.sourceBatchId, quantity: input.quantity,
    toLocationId: `in-transit:${input.destLocationId}`,
    toCustodyId: input.carrierCustodyId, tick: input.tick,
    idempotencyKey: input.idempotencyKey, referenceId: input.referenceId,
    actorOwnerId: source.ownerId, actorCustodyId: source.custodyId,
  });
}

/** Visible transport, leg 2: the carrier unloads at the destination;
 * only now does destination stock rise. */
export function arriveTransport(
  ledger: ProductionLedger,
  input: {
    inTransitBatchId: string; destCustodyId: string; tick: number;
    idempotencyKey: string; referenceId: string;
  },
): Result<{ ledger: ProductionLedger; batch: Batch }> {
  const batch = ledger.batches[input.inTransitBatchId];
  if (!batch || !batch.locationId.startsWith('in-transit:')) {
    return { ok: false, error: { code: 'INVALID_TRANSFER', message: 'الحمل ده مش في الطريق — مفيش وصول وهمي' } };
  }
  return transferBatch(ledger, {
    sourceBatchId: batch.id, quantity: batch.remaining,
    toLocationId: batch.locationId.slice('in-transit:'.length),
    toCustodyId: input.destCustodyId, tick: input.tick,
    idempotencyKey: input.idempotencyKey, referenceId: input.referenceId,
    actorOwnerId: batch.ownerId, actorCustodyId: batch.custodyId,
  });
}

export interface ShopTradeResult {
  ledger: ProductionLedger;
  batch: Batch;
  balancesMilliSilver: Record<string, number>;
  unitPriceSilver: number;
  totalMilliSilver: number;
  /** Instant bourse outcome for traded goods; null for ledger-only
   * goods (their anchor price still moved the broker quote). */
  bourse: InstantResult | null;
}

function midSilver(resource: string, prices: PriceMap): number {
  if (isTradedMaterial(resource)) return prices[resource];
  return MATERIAL_ANCHORS_SILVER[resource] ?? 1;
}

function instant(
  prices: PriceMap, pressure: LivePressure, resource: string,
  qty: number, side: 'demand' | 'supply', stock: number,
): InstantResult | null {
  if (!isTradedMaterial(resource)) return null;
  return applyInstantTrades(prices, pressure, [{ resource, qty, side, stock }]);
}

/**
 * Producer sells INTO the shop (broker bid, quality-adjusted). The
 * shop must have shelf room (20 kg) and real cash; the sale settles
 * atomically and the supply hits the instant bourse in the same call.
 */
export function sellIntoShop(args: {
  ledger: ProductionLedger;
  balancesMilliSilver: Readonly<Record<string, number>>;
  prices: PriceMap; pressure: LivePressure;
  sourceBatchId: string; quantity: number;
  shopOwnerId: string; shopLocationId: string; shopCustodyId: string;
  shopStockQty: number; shopCapacityQty: number; reputation: number;
  competitors: number; tick: number; idempotencyKey: string; referenceId: string;
}): Result<ShopTradeResult> {
  const source = args.ledger.batches[args.sourceBatchId];
  if (!source) return { ok: false, error: { code: 'INSUFFICIENT_BATCH', message: 'دفعة البيع مش معروفة' } };
  const fit = capacityFit({
    ledger: args.ledger, locationId: args.shopLocationId, kind: 'shop',
    resource: source.resource, qty: args.quantity,
  });
  if (!fit.ok) return { ok: false, error: { code: 'INVALID_TRANSFER', message: fit.reasonAr } };
  const cashSilver = (args.balancesMilliSilver[args.shopOwnerId] ?? 0) / 1000;
  const quote = isTradedMaterial(source.resource)
    ? brokerQuote({
        resource: source.resource, midSilver: midSilver(source.resource, args.prices),
        stock: args.shopStockQty, capacity: args.shopCapacityQty,
        cashSilver, reputation: args.reputation, competitors: args.competitors,
      })
    : null;
  const mid = midSilver(source.resource, args.prices);
  const bid = quote ? quote.bidSilver : Math.max(0.5, mid * 0.92);
  const unitPriceSilver = Math.max(0.5,
    Math.round(bid * qualityPriceFactor(source.qualityPermille / 10) * 2) / 2);
  const settled = settleSale(args.ledger, args.balancesMilliSilver, {
    sourceBatchId: args.sourceBatchId, quantity: args.quantity,
    buyerId: args.shopOwnerId, toLocationId: args.shopLocationId,
    toCustodyId: args.shopCustodyId, tick: args.tick,
    idempotencyKey: args.idempotencyKey, referenceId: args.referenceId,
    priceMilliSilverPerUnit: Math.round(unitPriceSilver * 1000),
    sellerCustodyId: source.custodyId, executorId: source.ownerId,
  });
  if (!settled.ok) return settled;
  return {
    ok: true,
    value: {
      ledger: settled.value.ledger, batch: settled.value.batch,
      balancesMilliSilver: settled.value.balances,
      unitPriceSilver, totalMilliSilver: settled.value.trade.totalMilliSilver,
      bourse: instant(args.prices, args.pressure, source.resource,
        args.quantity, 'supply', args.shopStockQty + args.quantity),
    },
  };
}

/**
 * Buyer buys FROM the shop (broker ask, quality-adjusted): real shop
 * stock only, money conserved, demand hits the instant bourse now.
 */
export function buyFromShop(args: {
  ledger: ProductionLedger;
  balancesMilliSilver: Readonly<Record<string, number>>;
  prices: PriceMap; pressure: LivePressure;
  shopBatchId: string; quantity: number;
  buyerId: string; buyerLocationId: string; buyerCustodyId: string;
  shopStockQty: number; shopCapacityQty: number; reputation: number;
  competitors: number; tick: number; idempotencyKey: string; referenceId: string;
}): Result<ShopTradeResult> {
  const source = args.ledger.batches[args.shopBatchId];
  if (!source) return { ok: false, error: { code: 'INSUFFICIENT_BATCH', message: 'دفعة المحل مش معروفة — لا بيع من فراغ' } };
  const cashSilver = (args.balancesMilliSilver[source.ownerId] ?? 0) / 1000;
  const quote = isTradedMaterial(source.resource)
    ? brokerQuote({
        resource: source.resource, midSilver: midSilver(source.resource, args.prices),
        stock: args.shopStockQty, capacity: args.shopCapacityQty,
        cashSilver, reputation: args.reputation, competitors: args.competitors,
      })
    : null;
  const mid = midSilver(source.resource, args.prices);
  const ask = quote ? quote.askSilver : Math.max(0.5, mid * 1.08);
  const unitPriceSilver = Math.max(0.5,
    Math.round(ask * qualityPriceFactor(source.qualityPermille / 10) * 2) / 2);
  const settled = settleSale(args.ledger, args.balancesMilliSilver, {
    sourceBatchId: args.shopBatchId, quantity: args.quantity,
    buyerId: args.buyerId, toLocationId: args.buyerLocationId,
    toCustodyId: args.buyerCustodyId, tick: args.tick,
    idempotencyKey: args.idempotencyKey, referenceId: args.referenceId,
    priceMilliSilverPerUnit: Math.round(unitPriceSilver * 1000),
    sellerCustodyId: source.custodyId, executorId: source.ownerId,
  });
  if (!settled.ok) return settled;
  return {
    ok: true,
    value: {
      ledger: settled.value.ledger, batch: settled.value.batch,
      balancesMilliSilver: settled.value.balances,
      unitPriceSilver, totalMilliSilver: settled.value.trade.totalMilliSilver,
      bourse: instant(args.prices, args.pressure, source.resource,
        args.quantity, 'demand', Math.max(0, args.shopStockQty - args.quantity)),
    },
  };
}

/** Arabic provenance line: every ancestor good + the named source. */
export function provenanceAr(ledger: ProductionLedger, batchId: string): string {
  const batch = ledger.batches[batchId];
  if (!batch) return 'دفعة مش معروفة — مفيش مصدر وهمي';
  const name = (r: string) => PRODUCTION_RESOURCES[r]?.nameAr ?? r;
  const ancestors = provenanceOf(ledger, batchId)
    .map(id => ledger.batches[id])
    .filter(Boolean)
    .map(b => `${name(b.resource)}${b.sourceAr ? ` (${b.sourceAr})` : ''}`);
  const head = `${name(batch.resource)}${batch.sourceAr ? ` من ${batch.sourceAr}` : ''}`;
  return ancestors.length ? `${head} ← ${ancestors.join(' ← ')}` : head;
}

/** Hydrate gate: a forged/corrupt material ledger is dropped whole
 * (conservation audit), never half-trusted. Absent stays absent. */
export function sanitizeMaterialLedgerOnHydrate(
  raw: unknown,
): ProductionLedger | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = deserializeLedger(JSON.stringify(raw));
  if (!r.ok) return undefined;
  return auditLedger(r.value).ok ? r.value : undefined;
}

export const MATERIAL_RECIPE_IDS: readonly string[] =
  MATERIAL_CHAINS.flatMap(c => c.recipeIds);
export const materialRecipe = (id: string) =>
  PRODUCTION_RECIPES.find(r => r.id === id);

/**
 * V3.96 — material chains on the citizen pulse (read-only derivation).
 *
 * The six chains already live in chains.ts/production.ts/spending.ts:
 * real workers gate every cycle, a real carrier walks every leg, and
 * citizens buy clothes/shoes/food monthly with real money. This pulse
 * is the ONE Arabic reading of that live engine per chain — buildings,
 * staffed seats, stock by the one inventory authority (warehouse +
 * stores + in-transit, counted once), real sales/consumption counters,
 * unmet citizen demand, and the first named blocker. Ledger-only
 * goods (planks, charcoal, cut stone, smoked fish…) are declared
 * «وصفة جاهزة — لا مبنى لها بعد», never given invented numbers.
 */
import { getChainBuildingStatus } from './chains';
import { computeStaffing, makeSlotKey } from './production';
import {
  deriveInventoryPositions, inventoryAuthorityLineAr,
} from './inventoryAuthority';
import type { GameState, ThemeId } from './types';

const CHAIN_THEMES: Record<string, readonly ThemeId[]> = {
  // V3.2602: sheep pasture (wool, the weaver's third
  // fiber) is a clothes gatherer — omitting it printed
  // «لا مبنى قائمًا بعد» beside a standing pasture and
  // counted wool stock zero. Meat pasture stays leather.
  clothes: ['cotton_farm', 'flax_farm', 'sheep_pasture', 'weaver', 'clothing_factory', 'clothing_shop'],
  leather: ['pasture', 'tannery', 'shoe_workshop', 'clothing_shop'],
  tools: ['iron_mine', 'forest', 'blacksmith', 'carpenter'],
  // V3.2597: the generic shop is broker for every good,
  // not a fish building — two shops and no sea printed
  // «2 مبنيان» with shop seats/blocker as the fish chain's.
  fish: ['sea'],
  wood: ['forest'],
  stone: ['quarry'],
};
const CHAIN_GOODS: Record<string, readonly string[]> = {
  clothes: ['cotton', 'flax', 'wool', 'cloth', 'clothes'],
  leather: ['hide', 'leather', 'shoes'],
  tools: ['iron', 'wood', 'tools'],
  fish: ['fish'],
  wood: ['wood'],
  stone: ['stone'],
};
const LEDGER_ONLY_AR: Record<string, string> = {
  clothes: 'بذور القطن/الكتان والقصاصات: وصفة جاهزة — لا مبنى لها بعد',
  leather: 'قصاصات الجلد: وصفة جاهزة — لا مبنى لها بعد',
  tools: 'خام الحديد والخردة والخبث: وصفة جاهزة — لا مبنى لها بعد',
  fish: 'السمك المدخّن وزيت السمك: وصفة جاهزة — لا مبنى لها بعد',
  wood: 'الألواح والفحم: وصفة جاهزة — لا مبنى لها بعد',
  stone: 'الحجر المقطوع والحصى: وصفة جاهزة — لا مبنى لها بعد',
};

export interface MaterialChainPulse {
  id: string;
  nameAr: string;
  buildings: number;
  staffedSeats: number;
  stockUnits: number;
  inTransitUnits: number;
  salesAr: string;
  unmetAr: string;
  blockerAr: string | null;
  lineAr: string;
}

export function deriveMaterialChainPulse(state: GameState): {
  authorityLineAr: string;
  chains: MaterialChainPulse[];
} {
  const positions = deriveInventoryPositions(state);
  const staffing = computeStaffing(state.cubes, state.population, state.citizens);
  const totals = state.chains.totals;
  const noOutfit = state.citizens.filter((c) =>
    !c.wardrobe || c.wardrobe.current < 0
    || (c.wardrobe.outfits[c.wardrobe.current]?.wear ?? 100) >= 100).length;
  const noShoes = state.citizens.filter((c) =>
    !c.wardrobe?.shoes || c.wardrobe.shoes.wear >= 100).length;
  const salesAr: Record<string, string> = {
    clothes: `بيع للمواطنين ${plotsCountAr(totals.clothesSoldToCitizens)}`,
    leather: `بيع أحذية للمواطنين ${pairsCountAr(totals.shoesSoldToCitizens)}`,
    tools: `صيانة أدوات الشهر الماضي: خُدم ${timesObjectCountAr(state.lastMonthStats.toolRepairsServed ?? 0)}`,
    fish: `أسماك الرفوف الشهر الماضي: ${unitsCountAr(state.lastMonthStats.shelfFoodUnitsSold ?? 0)}`,
    wood: `استهلك النجار ${unitsCountAr(totals.woodConsumedByCarpenter)} خشب`,
    stone: 'يُستهلك في البناء من المخزن المركزي',
  };
  const unmetAr: Record<string, string> = {
    clothes: `بلا لباس صالح ${citizensCountAr(noOutfit)}`,
    leather: `بلا حذاء صالح ${citizensCountAr(noShoes)}`,
    tools: `صيانة غير ملباة الشهر الماضي ${timesObjectCountAr(
      (state.lastMonthStats.toolRepairsUnmet ?? 0)
      + (state.lastMonthStats.toolConsumablesUnmet ?? 0))}`,
    fish: `غذاء غير ملبّى الشهر الماضي ${citizensCountAr(state.lastMonthStats.unmetFood)}`,
    wood: `مخزون الخشب ${unitsCountAr(state.warehouse.wood)}`,
    stone: `مخزون الحجر ${unitsCountAr(state.warehouse.stone)}`,
  };

  const chains = MATERIAL_CHAINS.map((chain) => {
    const themes = CHAIN_THEMES[chain.id] ?? [];
    const goods = new Set(CHAIN_GOODS[chain.id] ?? []);
    let buildings = 0;
    let staffedSeats = 0;
    let blockerAr: string | null = null;
    for (const cube of state.cubes) {
      if (cube.owner !== 'player') continue;
      const slots = [
        { slot: 0 as const, themeId: cube.themeId },
        { slot: 1 as const, themeId: cube.secondThemeId },
      ];
      for (const { slot, themeId } of slots) {
        if (!themeId || !themes.includes(themeId)) continue;
        buildings++;
        if (staffing.staffedSlots.has(makeSlotKey(cube.id, slot))) staffedSeats++;
        if (!blockerAr) {
          const status = getChainBuildingStatus(
            state.cubes, state.chains, state.warehouse,
            cube.id, slot, staffing.staffedSlots, state.prices);
          if (status?.blockerAr) blockerAr = status.blockerAr;
        }
      }
    }
    let stockUnits = 0;
    let inTransitUnits = 0;
    for (const p of positions) {
      if (!goods.has(p.resource)) continue;
      if (p.locationId.startsWith('in-transit:')) inTransitUnits += p.quantity;
      else stockUnits += p.quantity;
    }
    const pulse: MaterialChainPulse = {
      id: chain.id, nameAr: chain.nameAr, buildings, staffedSeats,
      stockUnits, inTransitUnits,
      salesAr: salesAr[chain.id] ?? 'غير معروف',
      unmetAr: unmetAr[chain.id] ?? 'غير معروف',
      blockerAr,
      lineAr: '',
    };
    pulse.lineAr = buildings === 0
      ? [`${chain.nameAr}: لا مبنى قائمًا بعد.`,
         `${pulse.unmetAr}.`,
         LEDGER_ONLY_AR[chain.id] ?? ''].join('\n')
      : [`${chain.nameAr}: ${buildingsCountAr(buildings)}.`,
         `${countedVerbAr(staffedSeats, 'المقعد العامل', 'المقعدان العاملان', 'المقاعد العاملة')}: ${seatsCountAr(staffedSeats)} · مخزون ${unitsCountAr(stockUnits)}.`,
         // V3.1013: in-transit beside the stock count must
         // declare it is not stock here and no dated arrival
         // is promised.
         ...(inTransitUnits ? [`في الطريق ${unitsCountAr(inTransitUnits)}.`,
           'اللي في الطريق مش مخزون هنا.',
           'ومش وصول مضمون بتاريخ.'] : []),
         `${pulse.salesAr}.`,
         `${pulse.unmetAr}.`,
         ...(blockerAr
           ? ['العائق:', ...blockerAr.split(' — ')]
           : ['لا يوجد توقف.']),
         LEDGER_ONLY_AR[chain.id] ?? ''].join('\n');
    return pulse;
  });
  return { authorityLineAr: inventoryAuthorityLineAr(state), chains };
}
