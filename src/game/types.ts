import type { Bridge } from './bridges';
import type { ProductionLedger } from './productionLedger';

export type CubeOwner = 'player' | 'neutral' | 'bank';

export type ThemeCategory =
  | 'food'
  | 'mines'
  | 'industry'
  | 'trade'
  | 'welfare';

/** Palace office tabs (مكاتب القصر). Owned here so the game layer
 * (AdvisorAction) can name an office tab without importing a component. */
export type PalaceOfficeTab =
  | 'labor'
  | 'housing'
  | 'marriage'
  | 'police'
  | 'travel'
  | 'citizens'
  | 'eternal'
  | 'shares'
  | 'possessions';

export type ThemeId =
  | 'palace'
  // World-placement fix (2026-12-05): the Diamond & Designs Store — a
  // standalone genesis building beside the palace (owner's law: every
  // system gets its own independent, easy-to-reach home). Like the
  // palace it is crown-placed at genesis, never player-built and never
  // demolishable; it produces nothing and employs nobody.
  | 'diamond_shop'
  // Signal tower (owner spec 2026-12-09): free ready crown building
  // beside the palace, red light blinking every second; tapping it
  // opens the current embassies/world panel. Crown-placed only.
  | 'signal_tower'
  // Category A: Food & Farming
  | 'wheat_farm'
  | 'farm'
  | 'orchard'
  | 'palm_grove'
  | 'apiary'
  | 'tea_farm'
  | 'sheep_pasture'
  | 'brick_kiln'
  | 'glass_furnace'
  | 'coal_mine'
  | 'steel_furnace'
  | 'rubber_grove'
  | 'gear_workshop'
  | 'pasture'
  | 'sea'
  | 'well'
  | 'bakery'
  | 'mill'
  | 'restaurant'
  | 'cafe'
  // V5 Prompt 8: clothing chain
  | 'cotton_farm'
  | 'flax_farm'
  | 'weaver'
  | 'clothing_factory'
  | 'clothing_shop'
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
  // and the shoe workshop are the clothing chain's leather sibling.
  | 'tannery'
  | 'shoe_workshop'
  // Chain Step 3, chain-plan element 6 (iron/tools): the smith and the
  // carpenter are the tool chain's two specialist channels beside the
  // general workshop.
  | 'blacksmith'
  | 'carpenter'
  // Category B: Mines & Raw Wealth
  | 'forest'
  | 'quarry'
  | 'iron_mine'
  | 'copper_mine'
  | 'gold_mine'
  | 'gem_mine'
  | 'oil_well'
  // Category C: Building & Industry
  | 'house'
  | 'warehouse_bldg'
  | 'workshop'
  | 'jeweler'
  // Category D: Investment & Trade
  | 'shop'
  | 'grand_market'
  | 'trade_office'
  | 'hotel'
  // Category E: Welfare & Community
  | 'mosque'
  | 'theater'
  | 'garden'
  // V3.1256 owner: buildable street lamp post (welfare, half plot).
  | 'lamp_post'
  | 'clinic'
  | 'school'
  // V5 Prompt 11: the cemetery — a real place with real graves (inheritance.ts)
  | 'cemetery';

export type ThemeFootprint = 'full' | 'half';

export type ResourceKey =
  | 'fish'
  | 'crops'
  | 'wheat'
  | 'flour'
  | 'fruit'
  | 'dates'
  | 'honey'
  | 'tea'
  | 'wool'
  | 'brick'
  | 'glass'
  | 'coal'
  | 'steel'
  | 'rubber'
  | 'gears'
  | 'lamb'
  | 'beef'
  | 'bread'
  | 'wood'
  | 'water'
  | 'stone'
  | 'iron'
  | 'copper'
  | 'goldOre'
  | 'gem'
  | 'tools'
  | 'jewelry'
  | 'oil'
  | 'cotton'
  | 'cloth'
  | 'clothes'
  // Chain Step 3, chain-plan element 4 (flax): the warehouse holds
  // flax (overflow legs deliver it there) and the bourse trades it.
  | 'flax'
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // the pasture's slaughter byproduct (warehouse, beside the meat);
  // leather is the tannery's output, shoes the shoe workshop's.
  | 'hide'
  | 'leather'
  | 'shoes'
  // V3.76: wheat seeds — the farmer buys them from the shop before sowing.
  | 'seeds';

export type TradedResourceKey =
  | 'fish'
  | 'crops'
  | 'wheat'
  | 'flour'
  | 'fruit'
  | 'dates'
  | 'honey'
  | 'tea'
  | 'wool'
  | 'brick'
  | 'glass'
  | 'coal'
  | 'steel'
  | 'rubber'
  | 'gears'
  | 'lamb'
  | 'beef'
  | 'bread'
  | 'wood'
  | 'water'
  | 'stone'
  | 'iron'
  | 'copper'
  | 'goldOre'
  | 'gem'
  | 'tools'
  | 'jewelry'
  | 'oil'
  // Chain Step 3 (element 2 M4/M5): the fiber goods have bourse prices
  // in BASE_BUY_PRICES and are bought/sold at wholesale by the chain
  // legs, so they belong to the priced-goods type. This is the TYPE
  // only — the bourse rollover's runtime list TRADED_RESOURCES is the
  // separate gate for which prices MOVE each day. Chain-plan element 4
  // (flax) widened that gate to cotton/cloth/clothes/flax, so the
  // fiber prices — including the outfit price — genuinely move now.
  | 'cotton'
  | 'cloth'
  | 'clothes'
  // Chain Step 3, chain-plan element 4 (flax): the second fiber is a
  // bourse good with its own anchor (7) and its own daily price.
  | 'flax'
  // Chain Step 3, chain-plan element 5 (leather → shoes): the leather
  // goods are bourse goods with their own anchors (hide 3, leather 8,
  // shoes 16) — the shoes price the citizen pays must genuinely move,
  // exactly like the outfit price since element 4.
  | 'hide'
  | 'leather'
  | 'shoes'
  | 'seeds';

export type FoodResourceKey =
  | 'fish'
  | 'crops'
  | 'wheat'
  | 'fruit'
  | 'dates'
  | 'honey'
  | 'lamb'
  | 'beef'
  | 'bread';

/** V3.261: retail foods a household can carry home into its pantry —
 *  exactly the shelf goods (foodChannel SHELF_FOOD_KEYS + bread). */
export type PantryFoodKey =
  | 'fish'
  | 'crops'
  | 'fruit'
  | 'dates'
  | 'honey'
  | 'lamb'
  | 'beef'
  | 'bread';

export type SlotIndex = 0 | 1;

export type ShortageReason =
  | 'no_water'
  | 'no_crops'
  | 'no_wheat'
  | 'no_seeds'
  | 'no_flour'
  | 'no_cotton'
  | 'no_fruit'
  | 'no_cloth'
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
  // stalls for lack of raw hide, the shoe workshop for lack of leather.
  | 'no_hide'
  | 'no_leather'
  // Chain Step 3, chain-plan element 6 (iron/tools): the smith stalls
  // for lack of iron, the carpenter for lack of wood — each names the
  // real missing good, never a generic stall.
  | 'no_iron'
  | 'no_wood'
  | 'no_bread_protein'
  | 'no_iron_wood'
  | 'no_gold_gem'
  | 'no_surplus_food'
  | 'loss_making'
  | null;

export interface Cube {
  id: number;
  row: number;
  col: number;
  owner: CubeOwner;
  themeId: ThemeId | null;
  secondThemeId: ThemeId | null;
  builtAt: number | null;
  secondBuiltAt: number | null;
  progress: number;
  secondProgress: number;
  shortage: ShortageReason;
  secondShortage: ShortageReason;
  // Phase 2 terrain & world features
  isRocky: boolean;
  // V2.2 ready natural feature (forest=wood, sea=fish): seeded on
  // neutral land, priced at one quarter of equivalent land, and
  // only works after purchase activates its theme.
  naturalFeature?: 'forest' | 'sea' | null;
  isVillage: boolean;
  villageName: string | null;
  villageLoyaltyDays: number;
  // Prompt 4 Private Sector fields
  privateOwnerId?: number | null;
  privateIntendedTheme?: ThemeId | null;
  privateBuildRetries?: number;
  // V5 Prompt 9 (A2): true while this cube's building upkeep is unpaid —
  // the building is honestly out of production until maintenance is paid.
  degraded?: boolean;
  // V5 Prompt 9: consecutive months a private business could not staff
  // itself because its owner could not afford the wage (closure counter).
  privateIdleMonths?: number;
  // Chain Step 3 (element 2 M4/M5): the business's profit books. The
  // running month accumulates live (sales/purchases from purchase-order
  // settlements, wages from the private payroll, upkeep from the owner's
  // own wallet); at each month boundary the running books are snapshotted
  // into privateBooksLastMonth and zeroed, so the net the king reads is
  // always one completed, auditable month — never a live guess.
  privateBooks?: PrivateBooks;
  privateBooksLastMonth?: PrivateBooks;
  // Chain Step 3 (element 2 M4/M5): consecutive completed months with
  // zero sales while the business held stock — the no-sales closure rule
  // (plan element 3, closure (b)) closes the project at 3.
  privateNoSaleMonths?: number;
  // «السوق يعضّ بالدفتر» (4-أ): the business's declared solvency record —
  // the daily ledger state machine's memory (state + consecutive-day
  // counters + last measured equity/coverage). Written ONLY by the
  // daily solvency pass (insolvency.ts); absent = never evaluated.
  privateSolvency?: PrivateSolvencyRecord;
  // Prompt 5 Bank & Collateral fields
  collateralLoanId?: string | null;
  bankSeizedMonth?: number | null;
  bankAskPrice?: number | null;
  // Chain Step 3 (B29 + Halal Committee ruling, file 3, 2026-11-30):
  // a PROTECTED RESIDENCE RIGHT recorded on the family home's cube.
  // The house enters the estate as faraid shares (AssetShare), but
  // while this right stands the house may not be liquidated, its
  // residents may not be evicted, the palace may not buy it, and its
  // shares trade only between co-heirs — every buyer takes his share
  // WITH the right standing. Holders: the widow (for life, until
  // remarriage or voluntary departure) and minor children (until 18).
  residenceRight?: ResidenceRight | null;
  // Chain Step 3, chain-plan element 0 (meat split, Sheikh's naming
  // ruling): a pasture's animal kind, chosen by its builder and
  // changeable only by a documented conversion (SET_PASTURE_ANIMAL).
  // 'sheep' (the default, and every legacy pasture's migration) yields
  // lamb; 'cattle' yields beef on the slower, larger cycle. The kind
  // decides the pasture's real production spec (PASTURE_SPECS) and its
  // visible herd — one fact, read by logic and graphics alike.
  pastureAnimal?: PastureAnimalType;
}

/** A pasture's animal kind (chain-plan element 0). */
export type PastureAnimalType = 'sheep' | 'cattle';

/**
 * A protected residence right on a home cube (B29, Halal Committee
 * ruling 2026-11-30 — option ج, adopted 3-1). `deceasedId` is whose
 * death created the right; the right lapses holder by holder (death,
 * remarriage, departure, majority) and is cleared when no holder
 * remains.
 */
export interface ResidenceRight {
  deceasedId: number;
  /** The widow's citizen id, or null (no widow / already lapsed). */
  widowId: number | null;
  /** Minor children still protected (each lapses at 18). */
  minorIds: number[];
  sinceMonth: number;
}

/**
 * One heir's exact fractional ownership of an indivisible estate
 * asset (B29 AssetShare ledger). Fractions are exact rationals
 * (num/den, reduced); across one asset's record they ALWAYS sum
 * to exactly 1.
 */
export interface AssetShareEntry {
  citizenId: number;
  num: number;
  den: number;
}

/**
 * Fractional ownership of ONE indivisible asset (a private plot /
 * business, or the family home). Created when the asset's owner
 * dies and his faraid heirs inherit it in shares. The manager
 * (الوكيل) OPERATES a business asset (he is the cube's
 * privateOwnerId) but owns only his own entry — he is an agent,
 * not the owner. A record is deleted when one citizen accumulates
 * 100% (sole ownership restored) — except a home whose cube still
 * carries a residence right, where the record stays so the right
 * has an ownership ledger to bind.
 */
export interface AssetShareRecord {
  cubeId: number;
  /** Whose death first brought this asset into shared ownership. */
  originCitizenId: number;
  /** V3.2259: that deceased's name, stamped at the record's
   *  birth — the eternal record trims to the last 1000 deaths,
   *  so a long-lived estate would otherwise lose a name that
   *  was known when it was created. Display only. */
  originName?: string;
  /** The managing agent (وكيل) for a business asset; null when no
   *  adult shareholder exists (palace administers, business paused)
   *  and for the family home (nobody "operates" a home). */
  managerId: number | null;
  shares: AssetShareEntry[];
  /** The fraction of this asset held by BAYT AL-MAL (the Palace of
   *  the People) itself — real co-ownership, arising whenever an
   *  estate partially reverts (e.g. a lone widow inherits 1/4 of the
   *  house; the palace owns the other 3/4). Citizen shares plus this
   *  fraction ALWAYS sum to exactly 1. The palace's fraction is not
   *  tradable through the share market (the palace is not a citizen
   *  trader); it shrinks only when a co-heir's own estate would add
   *  to it, and the record dies when the palace reaches 1/1 (full
   *  reversion) or a citizen reaches 1/1 (sole ownership). */
  palaceNum: number;
  palaceDen: number;
  createdMonth: number;
}

/**
 * A standing offer to sell part of an AssetShare holding (B29 share
 * trading with شفعة). The offer is open to CO-HEIRS ONLY until the
 * end of the game month it was created in (the shuf'a window);
 * outsiders may accept only from the next month — and never while
 * the asset's home carries a residence right. Acceptance is an
 * instant spot contract at the declared price (تقابض فوري).
 */
export interface ShareOffer {
  id: number;
  cubeId: number;
  sellerId: number;
  /** Fraction OF THE ASSET offered (exact rational, reduced). */
  num: number;
  den: number;
  /** Declared price in silver (exact). */
  priceSilver: number;
  createdMonth: number;
}

export interface ThemeInputSpec {
  resource: TradedResourceKey;
  amount: number;
}

export interface ThemeDefinition {
  id: ThemeId;
  category: ThemeCategory | null;
  footprint: ThemeFootprint;
  cost: number;
  materialCosts?: Partial<Record<TradedResourceKey, number>>;
  cycleSeconds: number | null;
  outputResource?: TradedResourceKey;
  outputAmount?: number;
  inputs?: ThemeInputSpec[];
  workers: number;
  shelters?: number;
  unlockLevel: 1 | 2;
  rockyOnly?: boolean;
  nonDemolishable?: boolean;
}

export type Warehouse = Record<ResourceKey, number>;

// ── V5 Prompt 7: Production Chains 1 (Food) ──────────────────────────────
// Per-building local stock for chain buildings (wheat farm / mill / bakery).
// Only the central warehouse stock is eaten or traded; local stock is an
// intermediate good that must physically travel between buildings.
export interface BuildingStore {
  seeds: number;
  wheat: number;
  flour: number;
  bread: number;
  // V5 Prompt 8: clothing chain + prepared food service.
  cotton: number;
  // Chain Step 3, chain-plan element 4 (flax): the second fiber rides
  // its own store slot — it is never folded into cotton (a stock under
  // two names would be a lie about what the kingdom owns).
  flax: number;
  cloth: number;
  clothes: number;
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
  // rides the WAREHOUSE, not a store (the pasture is not chain-managed
  // and its meat already lands in the warehouse) — but the store type
  // still carries a hide slot, because a leg may one day carry hides
  // and a store must never silently drop a good it cannot name.
  // Leather and shoes ride stores and legs like the rest.
  hide: number;
  leather: number;
  shoes: number;
  // Chain Step 3, chain-plan element 6 (iron/tools): the smith's and
  // the carpenter's forged tools wait in their own stores for the
  // carried leg to the central warehouse, like every chain good.
  tools: number;
  meal: number;
  drink: number;
  // Chain Step 3, chain-plan element 7 (B23 food channel): the raw-food
  // shelf fields. A shop's shelf holds these five; a restaurant's kitchen
  // store holds lamb/beef beside its bread; a cafe's store holds crops.
  // Food leaves a shelf only through a real household purchase — never
  // by a warehouse draw (the warehouse is wholesale-only from here on).
  fish: number;
  crops: number;
  fruit: number;
  dates: number;
  honey: number;
  tea: number;
  wool: number;
  brick: number;
  glass: number;
  coal: number;
  steel: number;
  rubber: number;
  gears: number;
  lamb: number;
  beef: number;
  // V3.200 (احمد): oil/gas + jewelry sit on real shop shelves —
  // households buy gas for cooking/heating, ovens/forges buy fuel,
  // wealthy households buy jewelry for occasions. Warehouse ->
  // shelf by carried restock leg like every other shelf good.
  oil: number;
  jewelry: number;
}

export type ChainResourceKey =
  | 'seeds'
  | 'wheat'
  | 'flour'
  | 'bread'
  | 'cotton'
  | 'flax'
  | 'cloth'
  | 'clothes'
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
  // rides the warehouse (pasture byproduct, beside the meat); leather
  // and shoes ride building stores and transport legs like the rest.
  | 'hide'
  | 'leather'
  | 'shoes'
  // Chain Step 3, chain-plan element 6 (iron/tools): tools ride stores
  // and legs from the smith/carpenter to the warehouse.
  | 'tools'
  | 'meal'
  | 'drink'
  // Chain Step 3, chain-plan element 7 (B23): the raw foods ride restock
  // legs from the central warehouse to shop shelves and venue kitchens.
  | 'fish'
  | 'crops'
  | 'fruit'
  | 'dates'
  | 'honey'
  | 'tea'
  | 'wool'
  | 'brick'
  | 'glass'
  | 'coal'
  | 'steel'
  | 'rubber'
  | 'gears'
  | 'lamb'
  | 'beef'
  | 'oil'
  | 'jewelry';

// One physical transport leg. Stock leaves the source store at departTick
// and enters the destination store/warehouse only at arriveTick — never
// earlier, never both places at once. 'warehouse' endpoints mean the
// central warehouse, which sits at the palace cube.
// Chain Step 3 (element 2 M4/M5): a purchase order frozen at dispatch.
// The receiver BUYS the goods from the sender at the wholesale price of
// the dispatch moment; the price never moves mid-flight. The payer/payee
// are the OWNER SEATS ('treasury' = the crown, a number = the citizen who
// holds the private business) — they are re-resolved live at delivery so
// an inheritance (the heir takes the operator seat) does not strand a
// paid-for delivery on a dead owner's id; the frozen price is what cannot
// change. Same owner on both ends = no order (an internal move is free).
export type PurchaseOwner = 'treasury' | number;

export interface TransportOrder {
  payer: PurchaseOwner;
  payee: PurchaseOwner;
  /** Frozen wholesale total in SILVER (2026-12-08). Legacy saves carry
   * priceGold; hydrate migrates it x100 to preserve the frozen value. */
  priceSilver: number;
}

export interface TransportJob {
  id: number;
  resource: ChainResourceKey;
  amount: number;
  fromKey: string; // slot key "cubeId:slot" or 'warehouse'
  toKey: string; // slot key "cubeId:slot" or 'warehouse'
  fromCubeId: number;
  toCubeId: number;
  departTick: number;
  arriveTick: number;
  /**
   * V3.88 transport identity: the ONE real registry citizen carrying
   * this leg, reserved exclusively (never two legs at once). Null
   * ONLY while the leg honestly WAITS for a citizen (legacy/forged/
   * dead carrier at hydrate) — carrierWaitReasonAr then names why,
   * the leg does not move and no substitute body is drawn.
   */
  carrierCitizenId: number | null;
  /** Arabic reason this leg waits for a real carrier (null/absent = moving). */
  carrierWaitReasonAr?: string;
  /** Arabic reason this leg waits for a lawful route (bridge/road gone). */
  routeWaitReasonAr?: string;
  /**
   * V3.88 route fingerprint (bridges + transit-blocking layout) the
   * pathCells were computed under. A changed fingerprint on a later
   * tick recomputes the route + arrival; a sealed route freezes the
   * leg with routeWaitReasonAr instead of walking the old line.
   */
  routeSignature?: string;
  /** Street-path length in cells (A* over the transit grid); >= Manhattan. */
  pathCells: number;
  /** Frozen purchase order, or absent when the leg is an internal move. */
  order?: TransportOrder;
  /**
   * V3.77 visible replenishment cycle (warehouse -> own shop): the shop
   * worker first walks EMPTY to the warehouse ('to_source'), loads
   * ('loading'), walks back loaded ('to_dest'), then unloads
   * ('unloading'); shop stock rises only after unloading completes.
   * Absent = legacy one-way leg (already loaded at dispatch).
   * departTick/arriveTick always bound the CURRENT phase.
   */
  phase?: 'to_source' | 'loading' | 'to_dest' | 'unloading' | 'returning' | 'return_blocked';
  /** Replenishment request id that fathered this job (audit/queue). */
  requestId?: string;
  /** Physical load actually carried (anti capacity-evasion record). */
  weightGrams?: number;
  volumeMl?: number;
  /**
   * V3.83 destination claim stamped at dispatch: this load's kg/ml
   * reserved on the destination shelf (toKey — the return warehouse
   * while returning/return_blocked) so two inbound shipments can
   * never promise past destination weight/volume. Recomputed from
   * amount at hydrate; a forged stamp is never trusted.
   */
  incomingReservedKg?: number;
  incomingReservedVolumeMl?: number;
  /** Operating wage share of the carrier for this leg (silver). */
  transportCostSilver?: number;
  /** Carrier fatigue accrued by load x distance (0..100 scale). */
  carrierFatigue?: number;
  /** Congestion/queue delay ticks added at dispatch (declared). */
  queueDelayTicks?: number;
}

/**
 * V3.77 — a storage-use agreement between two DIFFERENT owners.
 * Own storage is internal and free of payment; another owner's
 * warehouse/shop is NEVER free: partnership (profit share), rent
 * (fee), supply/sale (priced goods) are distinct contracts.
 */
export interface StorageAgreement {
  id: string;
  kind: 'partnership' | 'rent' | 'supply' | 'sale';
  grantorOwner: PurchaseOwner;
  granteeOwner: PurchaseOwner;
  facilityKey: string;
  feeSilver?: number;
  profitSharePct?: number;
  priceSilverPerUnit?: number;
  startsTick: number;
  expiresTick: number;
  active: boolean;
}

// Lifetime conservation counters: every unit of flour/bread in existence
// must be traceable to harvested wheat through these numbers.
export interface ChainTotals {
  wheatHarvested: number;
  wheatConsumedByMill: number;
  flourProduced: number;
  flourConsumedByBakery: number;
  breadProduced: number;
  breadDeliveredToWarehouse: number;
  wheatDeliveredToWarehouse: number;
  flourDeliveredToWarehouse: number;
  waterConsumed: number;
  /** Prompt 2 prayer-bonus units granted per resource — ledgered, never silent. */
  prayerBonusWheat: number;
  prayerBonusFlour: number;
  prayerBonusBread: number;
  // V5 Prompt 8: clothing + food-service conservation counters.
  cottonHarvested: number;
  cottonConsumedByWeaver: number;
  /** Chain Step 3, chain-plan element 4 (flax): the second fiber's own
   * conservation counters — the weaver's cloth is one fungible stock,
   * but WHICH fiber was woven is ledgered per kind (like lamb/beef). */
  flaxHarvested: number;
  flaxConsumedByWeaver: number;
  flaxDeliveredToWarehouse: number;
  clothProduced: number;
  clothConsumedByFactory: number;
  clothesProduced: number;
  cottonDeliveredToWarehouse: number;
  clothDeliveredToWarehouse: number;
  clothesDeliveredToWarehouse: number;
  clothesSoldToCitizens: number;
  mealsProduced: number;
  mealsConsumedByCitizens: number;
  /** Prepared perishables discarded when their venue is demolished — ledgered loss, never silent. */
  mealsDiscarded: number;
  drinksProduced: number;
  drinksConsumedByCitizens: number;
  drinksDiscarded: number;
  cropsConsumedByCafe: number;
  breadConsumedByRestaurant: number;
  /** Chain Step 3, element 0 (meat split): restaurant red-meat consumption
   * is ledgered per kind — lamb (sheep pasture) and beef (cattle pasture).
   * A pre-split save's legacy `meatConsumedByRestaurant` total folds 1:1
   * into lamb at hydrate (sanitizeChainStateOnHydrate); the old field no
   * longer exists on this type. */
  lambConsumedByRestaurant: number;
  beefConsumedByRestaurant: number;
  /** Chain Step 3, chain-plan element 5 (leather → shoes): the
   * slaughter-cycle counters are the SOLE source for creating hide —
   * a forged save carrying hides but no cycles is cut at hydrate to
   * the documented cycle output (sheep +1 hide/cycle, cattle +2).
   * The counters are written by the live production tick (the pasture
   * is not chain-managed) and adopted into the totals by the TICK
   * reducer; the offline loop never runs the pasture, so it never
   * writes them either — the hide follows the meat exactly. */
  pastureCyclesSheep: number;
  pastureCyclesCattle: number;
  hideConsumedByTannery: number;
  leatherProduced: number;
  leatherConsumedByShoemaker: number;
  shoesProduced: number;
  shoesSoldToCitizens: number;
  leatherDeliveredToWarehouse: number;
  shoesDeliveredToWarehouse: number;
  prayerBonusLeather: number;
  prayerBonusShoes: number;
  /** Chain Step 3, chain-plan element 6 (iron/tools): the tool chain's
   * ledger — warehouse iron/wood drawn by the two specialist channels,
   * the tools they forge, the tools the carried leg lands in the
   * warehouse, and the prayer-bonus tools (a bonus cycle's output is
   * recorded on its own line, like every other good). */
  ironConsumedByBlacksmith: number;
  woodConsumedByCarpenter: number;
  toolsProduced: number;
  toolsDeliveredToWarehouse: number;
  prayerBonusTools: number;
  /** Chain Step 3, chain-plan element 7 (B23): raw-food units the
   * restock legs carried from the central warehouse onto shop shelves
   * and into venue kitchens — the wholesale channel's own ledger line. */
  foodUnitsRestocked: number;
  /** Cumulative gold citizens paid the treasury buying crown stock at
   * wholesale (R12 leg): chain restock/input orders settled to the
   * treasury + the monthly shelf-restock wholesale in spending.ts.
   * Meter only — the transfers themselves predate this counter. */
  wholesaleToTreasuryGold: number;
  prayerBonusCotton: number;
  prayerBonusFlax: number;
  prayerBonusCloth: number;
  prayerBonusClothes: number;
  prayerBonusMeal: number;
  prayerBonusDrink: number;
  /** V3.76 seed ledger: selected at the broker from real wheat, sown by farms. */
  seedsSelected: number;
  seedsConsumedByFarm: number;
  /** Wheat units turned into seed (broker selection + saved seed). */
  wheatToSeed: number;
}

export interface ChainState {
  /** Per-slot local stock, keyed by slot key "cubeId:slot". */
  stores: Record<string, BuildingStore>;
  /** Goods currently on the road. */
  jobs: TransportJob[];
  /** Per-slot production progress in ticks, keyed by slot key. */
  progress: Record<string, number>;
  nextJobId: number;
  /** Monotonic tick counter for the chain engine (1 tick = 1 real second). */
  tick: number;
  totals: ChainTotals;
  /** B7 roots: optional specialization tag per province id (data only). */
  specializationByProvince: Record<number, string>;
  /**
   * V3.77: explicit warehouse -> shops links chosen by the owner
   * (warehouse slot key -> shop slot keys). Absent warehouse entry =
   * auto-link to ALL shops of the SAME owner. Cross-owner entries are
   * forged and dropped at hydrate/dispatch — a warehouse only ever
   * serves its owner's shops (or a priced agreement, never free).
   */
  storageLinks?: Record<string, string[]>;
  /** V3.77: priced storage agreements between different owners. */
  storageAgreements?: StorageAgreement[];
  /**
   * V3.88: the latest dispatch that could NOT move because no real
   * citizen was free to carry it — goods stayed at the source, this
   * Arabic reason is what the player reads. Cleared when a leg moves.
   */
  transportWait?: {
    reasonAr: string;
    sinceTick: number;
    resource: ChainResourceKey;
    fromKey: string;
    toKey: string;
  } | null;
}

export type PriceMap = Record<ResourceKey, number>;

export type TradeVolumeMap = Record<TradedResourceKey, number>;

export interface NeedsBreakdown {
  food: number;
  water: number;
  housing: number;
  entertainment: number;
}

export interface ObjectiveState {
  id: string;
  level: 1 | 2;
  completed: boolean;
  rewardGold: number;
  /** Completed, gold waiting for «استلم الجائزة» (Ahmed
   *  2026-12-15). Absent on old saves = already auto-paid. */
  rewardReady?: boolean;
}

/** Infinite optional personal levels (احمد, 2026-12-09): generated from
 * the kingdom's real numbers and path, rotating across every system.
 * Never gates free play; the player chooses, changes, or defers. */
export type PersonalGoalCategory =
  | 'food' | 'housing' | 'work' | 'economy' | 'trade' | 'welfare'
  | 'specialization' | 'satisfaction' | 'population' | 'buildings'
  | 'reputation' | 'path';

export interface PersonalGoalChoice {
  category: PersonalGoalCategory;
  labelAr: string;
  reasonAr: string;
  current: number;
  target: number;
  /** XP this goal grants on completion, sized by its strength/size. */
  xp?: number;
}

export interface PersonalGoalState {
  level: number;
  chosen: PersonalGoalChoice | null;
  deferred: boolean;
  history: PersonalGoalCategory[];
  completed: number;
  /** Player preference weights per system; shift gradually with
   * choose/complete/defer so suggestions follow the player. */
  interests?: Partial<Record<PersonalGoalCategory, number>>;
  /** Month the current goal was accepted (state snapshot stamp). */
  chosenMonth?: number;
  /** XP earned inside the current level (Ahmed 2026-12-14: levels are
   *  linked to goals through XP, each goal sized by strength/size). */
  xp?: number;
  totalXp?: number;
  /** Highest owned-land count already paid land-expansion XP;
   *  +100 XP per 10 NEW lands beyond it (never farmable by resale). */
  landsXpWatermark?: number;
  /** Chosen goal completed, waiting for «استلم الجائزة» press
   *  (Ahmed 2026-12-15). Personal goals never expire unpressed. */
  readyClaim?: boolean;
}

/** One emergent accomplishment in the kingdom chronicle (السجل):
 * a real milestone that was never a listed objective, recorded by the
 * action that achieved it. `id` is the milestone's stable key (dedup —
 * a milestone is recorded exactly once per kingdom). */
export interface ChronicleEntry {
  id: string;
  day: number;
  month: number;
  labelAr: string;
}

export interface PriceMoveSummary {
  resource: TradedResourceKey;
  previousPrice: number;
  newPrice: number;
  percentChange: number;
}

export type LedgerKind =
  | 'land'
  | 'build'
  | 'trade'
  | 'shop'
  | 'objective'
  | 'payroll'
  | 'payroll_due'
  | 'payroll_tax'
  | 'payroll_grant'
  | 'palace_funding'
  | 'private_purchase'
  | 'private_sale'
  | 'private_wage'
  | 'materials'
  | 'gift'
  | 'investment_finance'
  | 'fine'
  | 'month_total';

export interface LedgerEntry {
  id: string;
  day: number;
  kind: LedgerKind;
  /** Treasury movement in gold; fractional when silver-exact
   * (amount === amountSilver / 100 whenever amountSilver is set).
   * Memo entries (payroll_due, crown payroll_tax) move 0. */
  amount: number;
  /** V3.244: exact treasury movement in silver, the accounting
   * unit of record. Absent on legacy gold-only entries. */
  amountSilver?: number;
  /** V3.256: explanatory silver that did NOT move (payroll_due and
   * crown payroll_tax). Cash movement stays in amountSilver (0 for
   * these); private payroll_tax is real cash and has no memoSilver. */
  memoSilver?: number;
  /** V3.256: folded totals of rows evicted by the 80-row visible
   * ledger cap, so a month total survives trimming. Present only on
   * kind 'month_total', whose own cash movement is 0. */
  monthCheckpoint?: {
    monthStart: number;
    inSilver: number;
    outSilver: number;
    /** Label-filtered treasury cash (HUD definition), kept apart
     * from the month cash totals above. */
    treasuryInSilver: number;
    treasuryOutSilver: number;
    memoDueSilver: number;
    memoTaxSilver: number;
  };
  labelAr: string;
}

export interface PayrollRecord {
  day: number;
  workers: number;
  due: number;
  paid: number;
  /** V3.265 settlement statement, gold (silver/100): crew gross due
   * incl. incoming arrears, crew gross covered, unpaid debt left,
   * treasury before paying, palace cover moved in, and whether the
   * palace had no cover left while debt stood. Optional: records
   * written before V3.265 carry none of it and show no statement. */
  crewDue?: number;
  crewPaid?: number;
  unpaidDebt?: number;
  treasuryBefore?: number;
  palaceCover?: number;
  palaceExhausted?: boolean;
}

export type SalarySystemMode = 'daily' | 'monthly';

export interface SalarySystemState {
  mode: SalarySystemMode;
  /** Game month (totalMonths) before which the mode may not change. */
  lockedUntilMonth: number;
  /**
   * Board repair V1 (hacker amendment): a requested switch waits
   * here and takes effect at the NEXT month boundary — never
   * mid-month — so no double-pay window can exist. The lock counts
   * from that effective boundary. Null/absent = no switch waiting.
   */
  pendingMode?: SalarySystemMode | null;
  /** The totalMonths value at whose boundary pendingMode applies. */
  pendingEffectiveMonth?: number;
  /**
   * Board repair V1: the king has made his first informed choice
   * (the advisor card at the first month boundary). Before it, the
   * kingdom runs on the pre-choice default ('daily', the cheaper)
   * with no lock. Hydrate default: false for pre-V1 saves — their
   * kings never got the real choice either, so the card is offered
   * at their next boundary.
   */
  choiceMade?: boolean;
  /** The choice card is on the table, waiting for the king's pick. */
  choicePending?: boolean;
  /**
   * Sub-gold remainder (0-99 silver) of the unpaid-wage pool: the
   * arrears state is gold-denominated, and this keeps the pool
   * exact to the silver across settlements (wageSettlement.ts).
   */
  unpaidSilver?: number;
  /** Live daily-mode accumulators for the current month's payroll
   * record (reset by the monthly processor at each boundary). */
  monthDueSilver?: number;
  monthPaidSilver?: number;
  /** V3.244: live daily tax/grant accumulators (exact silver) so
   * the monthly report never floors daily fractions away. */
  monthTaxWithheldSilver?: number;
  monthGrantsPaidSilver?: number;
  /** V3.265 live-daily statement accumulators: crew due/paid and
   * palace cover across the month's daily settlements, plus whether
   * any shortfall day found the palace with no cover left. Reset at
   * each boundary into the payroll record. */
  monthCrewDueSilver?: number;
  monthCrewPaidSilver?: number;
  monthPalaceCoverSilver?: number;
  monthPalaceExhausted?: boolean;
  /** Treasury value at the month's first daily settlement. */
  monthTreasuryBeforeSilver?: number;
  /** V3.244 declared policy: unheld-seat wages are a debt TO THE
   * PALACE in exact silver; whole gold settles per settlement and
   * this sub-gold remainder carries — never crew arrears. */
  palaceWageSilver?: number;
}

/**
 * S1 — King's Currency (عملة الملك, MASTER item 31) with two funds
 * (kingsCoin.ts). All money is integer silver; the coin balance is
 * hundredths of a coin. The funds and the reserve are real segregated
 * purses: coins are minted ONLY when fund gold converts into the
 * reserve at the published price, under the hard coverage rule
 * B >= 1.0. Hydrate default: a locked, zeroed state (createKingsCoinState).
 */
export interface KingsCoinPlayDay {
  /** Real calendar day key 'YYYY-MM-DD' (local time). */
  dayKey: string;
  /** Signed real play milliseconds today (per-tick capped). */
  playedMs: number;
  /** Distinct signed action kinds today (the AFK defence). */
  kinds: string[];
  /** Wall-clock stamp of the last live tick (live path only). */
  lastTickRealMs: number;
}

export interface KingsCoinMissionPayment {
  id: string;
  /** Remainder still owed, in hundredths of a coin. */
  coinsCents: number;
  /** The price locked at acceptance — never repriced (silver/coin). */
  lockedPriceSilver: number;
  /** Milestone payments may draw the milestone reserve earmark. */
  milestone: boolean;
  labelAr: string;
}

export interface KingsCoinState {
  unlocked: boolean;
  /** The king's coin balance (hundredths). Outstanding = this. */
  coinCents: number;
  /** Earmarked gold backing the outstanding coins (silver). */
  reserveSilver: number;
  /** Unconverted salary-channel gold (silver). */
  salaryFundSilver: number;
  /** Unconverted mission-channel gold (silver). */
  missionFundSilver: number;
  /** Milestone earmark INSIDE the mission fund (silver) — a label
   * on part of missionFundSilver, never counted separately. */
  milestoneSilver: number;
  /** Today's published price (silver per coin, band [800, 1200]). */
  priceSilver: number;
  /** The system-computed wage deduction rate (percent, <= 5). */
  deductionRatePct: number;
  /** -1 locked · 0 village · 1 district · 2 wilaya. */
  rankIndex: number;
  play: KingsCoinPlayDay;
  /** Recent qualified real days (28-of-30 bonus window), cap 40. */
  qualifiedDayKeys: string[];
  /** Accrued unpaid salary entitlement (hundredths) — debt-like. */
  salaryOwedCents: number;
  /** Accrued unpaid monthly-bonus entitlement (hundredths). */
  bonusOwedCents: number;
  /** FIFO mission payments at acceptance-locked prices. */
  missionQueue: KingsCoinMissionPayment[];
  lifetimeIssuedCents: number;
  lifetimeBurnedCents: number;
  /** totalMonths of the last bonus grant (-1 = never). */
  lastBonusMonth: number;
  nextPaymentSeq: number;
}

/**
 * S2 — the Scenario system (scenarioFund.ts + scenarioMissions.ts):
 * the Mission Fund's ledger BOOK and the mission engine for chapter
 * one's five missions. The fund's money itself lives in KingsCoinState
 * (missionFundSilver, S1); this state is its line-by-line book plus
 * the missions' progress. Present on GameState ONLY when the
 * scenarioEnabled flag is on (the flag law: absent = off, and OFF
 * saves stay byte-identical to pre-S2 saves).
 */
export type ScenarioFundLineKind = 'levy' | 'fees' | 'surplus' | 'payout';

export interface ScenarioFundLine {
  /** Book sequence, from 1, strictly increasing. */
  seq: number;
  /** totalMonths when the flow was recorded. */
  month: number;
  /** Absolute game day when the flow was recorded. */
  day: number;
  kind: ScenarioFundLineKind;
  /** Signed silver: inflows positive, payouts negative. The running
   * sum over the whole book always equals the mission purse. */
  amountSilver: number;
  /** Payout lines only: the kingsCoin queue payment id (kc-pay-N). */
  paymentId?: string;
  /** Payout lines only: the mission that earned the payment. */
  missionId?: ScenarioMissionId;
  /** Payout lines only: coins issued by this payment (hundredths). */
  coinsCents?: number;
  /** Payout lines only: the part of the transfer that drew the
   * milestone earmark (milestone payments only). */
  milestoneSilver?: number;
}

export type ScenarioMissionId = 'founding' | 'roofs' | 'fed' | 'work' | 'market';

export type ScenarioMissionStatus = 'locked' | 'active' | 'completed' | 'paid';

export interface ScenarioMissionProgress {
  status: ScenarioMissionStatus;
  /** Consecutive clean days in the current measurement window. Any
   * dirty observation resets it to 0 — failure is a reset, never a
   * penalty (the catalogue's locked rule). */
  windowDays: number;
  /** Silver-per-coin price locked at activation (0 while locked). */
  lockedPriceSilver: number;
  /** The kingsCoin queue payment id once the reward is enqueued. */
  paymentId?: string;
  /** totalMonths at completion. */
  completedMonth?: number;
}

export interface ScenarioState {
  /** The Mission Fund's book: one line per real flow, in order. */
  fundLines: ScenarioFundLine[];
  nextLineSeq: number;
  missions: Record<ScenarioMissionId, ScenarioMissionProgress>;
  /** The first licensed private business cube the market mission
   * currently tracks (null = none tracked right now). */
  marketCubeId: number | null;
  /** Last absolute day a daily observation was applied — the daily
   * observer is idempotent per day, like the solvency pass. */
  lastObservedDay: number;
}

export type CitizenAttrKey =
  | 'physical'
  | 'professional'
  | 'social'
  | 'health'
  | 'intelligence';

export type CitizenAttrs = Record<CitizenAttrKey, number>;

// Mega-audit Tier 2 (S2): each axis has FIVE steps (strong pole, mild
// lean, balanced, mild lean, strong pole) instead of three. The old
// 3-step space held only 3^5 = 243 vectors — smaller than a mature
// population, so 62% of citizens shared an identical vector. The 5-step
// space holds 5^5 = 3125. The three legacy values remain valid members
// of each union, so every pre-S2 save hydrates unchanged.
export type GenerosityTrait =
  | 'generous'
  | 'giving'
  | 'balanced'
  | 'tight'
  | 'stingy';
export type SociabilityTrait =
  | 'social'
  | 'friendly'
  | 'balanced'
  | 'reserved'
  | 'loner';
export type AmbitionTrait =
  | 'ambitious'
  | 'driven'
  | 'balanced'
  | 'easygoing'
  | 'content';
export type HonestyTrait =
  | 'honest'
  | 'upright'
  | 'balanced'
  | 'slippery'
  | 'sly';
export type PietyTrait = 'devout' | 'observant' | 'balanced' | 'casual' | 'lax';

export interface CitizenTraits {
  generosity: GenerosityTrait;
  sociability: SociabilityTrait;
  ambition: AmbitionTrait;
  honesty: HonestyTrait;
  piety: PietyTrait;
}

export type CitizenTraitAxis = keyof CitizenTraits;

export type CitizenMemoryKind =
  | 'job_gained'
  | 'job_lost'
  | 'married'
  | 'child_born'
  | 'got_housing'
  | 'prayer_attended'
  | 'death_in_family'
  | 'land_bought'
  | 'land_denied'
  // V3.55: royal investment grant received (amount = grant gold).
  | 'investment_grant'
  // V5 Prompt 12: the citizen's own illness story enters his memory —
  // falling ill saddens him, recovery lifts him (decisions.ts weights).
  | 'fell_ill'
  | 'recovered';

export interface CitizenMemory {
  month: number;
  kind: CitizenMemoryKind;
  cubeId: number | null;
  amount: number | null;
}

// ── Politics substrate (political-economy note 2026-12-05, §0) ───────
// A ROYAL ACT the citizen personally experienced (or that touched his
// household), remembered with its month and its real magnitude. This
// is the ONLY channel through which the king's governing style enters
// citizen decisions: there is no global policy-stance number anywhere
// in the state, and no aggregate is ever written back into a decision
// (م5: gauges are descriptive only). Entries are recorded ONLY when
// GameState.politicsEnabled is on; absent (undefined) otherwise, so
// pre-substrate saves hydrate unchanged. Kinds whose decrees do not
// exist yet (covenant, inspection, elite grants) are part of the
// vocabulary now so the memory format never has to migrate when those
// decrees land; nothing records them yet.
export type RoyalActKind =
  | 'grant_received'
  | 'take_suffered'
  | 'rate_raised'
  | 'rate_eased'
  | 'land_approved'
  | 'covenant_kept'
  | 'covenant_broken'
  | 'inspection_suffered'
  | 'elite_grant_witnessed';

export interface RoyalMemoryEntry {
  month: number;
  kind: RoyalActKind;
  /** Real magnitude of the act: gold for grants/takes, percent-point
   * burden delta for rate changes, land price for approvals. */
  amount: number;
}

// ── V5 Prompt 8: Citizen wardrobe (خزانة مواطن) ──────────────────────────
// An outfit exists ONLY because a clothing-shop sale created it (the
// citizen paid real money and the shop's real stock fell by one). Wear
// accrues monthly; at WEAR_MAX the outfit is worn out and unwearable.
export interface WardrobeOutfit {
  /** Palette index into the purchase-time wealth band's palette pool. */
  palette: number;
  /** Style variant index (deterministic at purchase time). */
  style: number;
  /** Wealth band at purchase: 0 plain, 1 dressed, 2 fine. */
  band: 0 | 1 | 2;
  /** 0..100 wear; >= 100 means worn out. */
  wear: number;
  boughtMonth: number;
}

export interface CitizenWardrobe {
  outfits: WardrobeOutfit[];
  /** Index into outfits of the outfit currently worn, or -1 for the citizen's default dress. */
  current: number;
  /** Chain Step 3, chain-plan element 5 (leather → shoes): the shoes
   * slot — an extension of the outfit structure, not a parallel
   * system. One pair at a time (no collection): bought from the
   * clothing shop's second shelf at the live bourse price, it wears
   * over the months and is replaced when worn out. Absent (null) on
   * old saves — the citizen is barefoot until he buys his first pair. */
  shoes?: WardrobeShoes | null;
}

/** One pair of leather shoes, bought and worn like an outfit. */
export interface WardrobeShoes {
  /** Leather band at purchase: 0 plain, 1 dressed, 2 fine (same wealth bands as outfits). */
  band: 0 | 1 | 2;
  /** 0..100 wear; >= 100 means worn out. */
  wear: number;
  boughtMonth: number;
}

// ── Mega-audit Tier 6 (FOUNDATIONS) ─────────────────────────────────────
// The character spine the audit found missing (§C): earned skills (F1),
// standing that aggregates into kingdom reputation (F2), peer bonds
// beyond kin (F3), and the conversation seed's per-citizen book.

/**
 * F3: one peer bond between two citizens — NOT kinship (spouse/parents/
 * household live on their own fields). Score -100..+100: positive is
 * friendship built by real shared work/venue contact, negative is a
 * rivalry ground down by trait friction. Capped per citizen
 * (personality.ts MAX_PEER_AFFINITIES) so the save stays bounded.
 */
export interface PeerAffinity {
  citizenId: number;
  score: number;
  /** NB-019 (E6): closeness 0..1 with this citizen — his own axis,
   *  NOT derived from the score (a trusted stranger is not a
   *  friend). Absent = 0 (a stranger); old saves stay valid. */
  closeness?: number;
}

export type ConversationTopicKind =
  | 'prices'
  | 'vacancy_job'
  | 'vacancy_home'
  | 'health'
  | 'king'
  | 'work'
  // Chain Step 5 (E5): the model generator's personal topics — a
  // lived memory, an urgent need, a learned conviction, or plain
  // smalltalk. The seed generator never emits these; the model
  // adapter (modelWiring) does, behind the learning flag.
  | 'memory'
  | 'need'
  | 'prior'
  | 'smalltalk';

export interface ConversationLine {
  speakerId: number;
  textAr: string;
}

/**
 * Conversation SEED record (owner authorization 2026-11-29, planted
 * inside the fix program): generated when two citizens share a real
 * co-location (same crew, same evening venue), composed from their
 * real state — every number it quotes exists in the state it was
 * drawn from — and it MOVES their affinity by affinityDelta. Stored
 * on BOTH participants' logs; read in the CitizenCard book. The full
 * conversation engine (intelligence monitoring, king petitions) is a
 * post-freeze build; this is its data foundation.
 */
export interface ConversationRecord {
  id: string;
  month: number;
  participantIds: [number, number];
  topic: ConversationTopicKind;
  lines: ConversationLine[];
  affinityDelta: number;
  /** Where they met: the shared work/venue theme, or null for home ground. */
  placeThemeId: ThemeId | null;
}

/**
 * F5: the bourse's memory — the last BOURSE_HISTORY_DAYS daily closes
 * per traded resource, and the warehouse stock snapshot taken at the
 * same rollovers. Newest last. The only new state the §7.4 price-
 * advice rule needs; daily volumes already existed (dailyBought/Sold).
 */
export type BourseHistoryMap = Partial<Record<TradedResourceKey, number[]>>;

/**
 * V3.350 (احمد, 2026-12-16): a citizen's mother nationality / origin,
 * recorded once from the real path that brought him here and never
 * rewritten afterwards (a historical snapshot: the mother kingdom
 * later changing its king, name or place does not change it).
 * - born_here: born in our kingdom (the birth event itself).
 * - documented: arrived by visa from a named mother kingdom — her
 *   country name, her king's name and her coordinates as they stood
 *   at arrival.
 * - empire_unknown: founder / legacy save / local arrival with no
 *   documented source. Ahmed's ruling: shown as «من الإمبراطورية»;
 *   no country, king or coordinates are invented for him, and the
 *   absence of arrivedDay is never read as born here.
 */
export type CitizenOrigin =
  | { kind: 'born_here'; birthMonth: number }
  | {
      kind: 'documented';
      countryNameAr: string;
      kingNameAr: string;
      wx: number;
      wy: number;
      kingdomUid?: string;
      enteredDay?: number | null;
      entryMethod: 'visa';
    }
  | { kind: 'empire_unknown' };

export interface Citizen {
  id: number;
  name: string;
  gender: 'm' | 'f';
  birthMonth: number;
  householdId: number;
  homeCubeId: number | null;
  spouseId: number | null;
  parentIds: [number, number] | null;
  jobCubeId: number | null;
  jobSlot?: SlotIndex | null;
  jobThemeId: ThemeId | null;
  wealth: number;
  attrs: CitizenAttrs;
  // V5 Prompt 5 Element 1: Stable personality traits (separate from attrs)
  traits: CitizenTraits;
  // V5 Prompt 5 Element 2: Per-citizen personal memories (capped at last 12, hydrate default [])
  memories: CitizenMemory[];
  // V5 Prompt 5 Element 3: Opinion of the king (-100..+100, integer, hydrate default 0)
  opinionOfKing: number;
  /** V3.147 human needs: last month household bought a specific need good + comfort points. */
  needComfortMonth?: number;
  needComfortPoints?: number;
  needComfortGoodAr?: string;
  /** V3.148 distinct effect kind of the bought need good. */
  needEffectKind?: string;
  // V5 Prompt 6 Element 3: Citizen's own daily food scores, newest last, capped at 7 (hydrate default [])
  needHistory7: number[];
  // V5 Prompt 6 Element 4: Last visited leisure venue cube id (hydrate default null)
  preferredVenueCubeId: number | null;
  cvFiled: boolean;
  cvFiledMonth?: number | null;
  housingRequestMonth: number | null;
  marriedMonth?: number | null;
  // Prompt 4 Private Sector fields
  deniedLandMonth?: number | null;
  /**
   * Chain Step 3, element 2: the theme + reason of the king's last
   * land-request denial for this citizen. The denial cooldown
   * (LAND_DENIAL_COOLDOWN_MONTHS) applies only to later requests for
   * the SAME theme; a theme-less denial (pre-element-2 saves) applies
   * to all themes. Cleared when the citizen buys land.
   */
  deniedLandTheme?: ThemeId | null;
  deniedLandReason?: string | null;
  employerId?: number | null;
  // Mega-audit Tier 2 (S5): the month the citizen started their CURRENT
  // job (hydrate default null). The labor office credits incumbents a
  // tenure bonus in displacement checks, so a worker is only replaced
  // by a genuinely better candidate — never by a queue-waiting timer.
  jobSinceMonth?: number | null;
  // Prompt 7 Arrival Camp marker (derived view over housing queue head)
  inCamp?: boolean;
  /** V3.410: temporary hotel lodging while waiting for a permanent house. */
  hotelCubeId?: number | null;
  // Prompt 8 Visa 12-month cooldown marker (hydrate default null)
  lastVisaMonth?: number | null;
  // V5 Prompt 2 Prayer efficiency buff expiry (absolute totalGameMinutes; hydrate default 0)
  prayerBuffUntil?: number;
  // V5 Prompt 8: owned clothing (hydrate default: empty wardrobe, default dress)
  wardrobe?: CitizenWardrobe;
  /** V3.261: the household pantry the buyer carried home — purchased
   *  shelf/import units live here until daily eating consumes them.
   *  One purchased/consumed stock: a unit is never eaten twice (once
   *  from the shelf at purchase, again from the warehouse by day).
   *  Absent on old saves (empty pantry; warehouse fallback through an
   *  operating source covers the uncovered remainder). */
  foodPantry?: Partial<Record<PantryFoodKey, number>>;
  // V5 Prompt 9: derived wealth class (hydrate default: undefined -> derived
  // on first monthly class pass / on demand; NEVER assigned by hand)
  wealthClass?: CitizenClassId;
  // V5 Prompt 9: class transitions, newest last, capped (hydrate default [])
  classHistory?: ClassTransition[];
  // V5 Prompt 10 (B12 foundation): cached short-term mood in [-100, 100].
  // ONLY a cache — the truth is the pure function computeCitizenMood over
  // the citizen's real memories (decisions.ts). Refreshed monthly by the
  // monthly processor; any reader may recompute it on demand.
  mood?: number;
  // V5 Prompt 12: the citizen's ONE active illness, if any (health.ts).
  // Contracted from a named cause (contagion / deprivation / environment
  // / work / inherited constitution) — never pasted on at random, and
  // hydrate re-validates it against the disease table (health.ts).
  // Absent/null = healthy. Old saves have no illness: nobody gains an
  // invented disease history on load.
  illness?: CitizenIllness | null;
  // Mega-audit Tier 6 (F1): earned professional skill — PRACTICE MONTHS
  // per profession theme (skills.ts). A month actually worked in a
  // theme adds one month of practice; the derived level multiplies
  // production pace (skill half of the tools reference's
  // skill × tool-quality rule). Hydrate default {} (no practice).
  skills?: Partial<Record<ThemeId, number>>;
  // Mega-audit Tier 6 (F3): peer bonds beyond kin — friends and rivals
  // formed by real shared work/venue contact (personality.ts).
  // Hydrate default [] (no bonds recorded yet).
  affinities?: PeerAffinity[];
  // Mega-audit Tier 6 (conversation seed): this citizen's readable
  // conversation book — the records he took part in, newest last,
  // capped (conversations.ts). Hydrate default [].
  conversationLog?: ConversationRecord[];
  // Chain Step 3 (Step-5 hook 2, committee D1): this citizen's
  // LEARNED PRIORS — context key -> {weight, evidence, lastMonth}.
  // Read/written ONLY through the priors.ts interface; evidence
  // count is confidence. Hydrate default undefined (nothing learned).
  priors?: CitizenPriors;
  // Politics substrate (§0): this citizen's memory of ROYAL ACTS he
  // experienced — grants received, takes suffered, rate shocks,
  // approvals. Read ONLY through the royalMemory.ts interface
  // (perceived security / justice balance are derived at read time,
  // never stored). Recorded only when GameState.politicsEnabled is
  // on. Hydrate default undefined (no royal acts experienced).
  royalMemory?: RoyalMemoryEntry[];
  // Board repair V1: the citizen's held silver (0-99) — the
  // fractional part of wages received under silver-exact settlement
  // (daily pays and pro-rated advances land partly in silver; the
  // fraction converts to gold automatically as it accumulates past
  // 100). It is the citizen's real money, shown on his card next to
  // his gold. Hydrate default 0. On exit (death/emigration) the
  // fraction settles back into the treasury's silver purse — the
  // mint rule for sub-gold fractions, recorded in AI-LOG.
  wageSilver?: number;
  // Board repair V1: the absolute game day this citizen ENTERED the
  // kingdom (immigration/visa arrival). Absent = born here or a
  // founder (a lifelong resident). Drives the pro-rated first
  // advance: a newcomer cannot harvest a full 125% advance and
  // defect the same week. Hydrate default: absent.
  // V3.350: absence of arrivedDay proves nothing about origin
  // (founder / pre-field arrival / born here) — origin is the
  // separate CitizenOrigin snapshot, never inferred from this.
  arrivedDay?: number | null;
  // NoorBrain link study S4: his own move history (moves +
  // last-move year per kind + accumulated boredom). Absent =
  // never moved. Written ONLY by the executing movement
  // system, behind movementLayerEnabled; the proposal seam
  // reads it, never writes it. Hydrate default: absent.
  movementRecord?: CitizenMovementRecord;
  /** V3.350: mother nationality / origin snapshot (see CitizenOrigin).
   *  Absent on pre-V3.350 saves = empire_unknown, never born_here. */
  origin?: CitizenOrigin;
}

/** One man's own move history (S4). The kinds are Movement.ts's
 *  MOVE_KINDS; the reasons are Life.ts's four. */
export interface CitizenMovementRecord {
  moves: {
    kind: string;
    reason: string | null;
    year: number;
    toProvinceId: string | null;
  }[];
  lastMoveYearByKind: Partial<Record<string, number>>;
  boredom: number;
}

// ── V5 Prompt 12: Health & Disease ───────────────────────────────────────
// One active illness per citizen. The disease's properties (severity,
// duration, contagion, treatment) live in the DISEASES table in
// health.ts (original plan §25: every disease has named properties).
// This record is only the citizen's personal course of the disease.
export type DiseaseId =
  | 'common_cold'
  | 'flu'
  | 'pneumonia'
  | 'malnutrition'
  | 'heat_fever'
  | 'work_injury'
  | 'chronic_asthma';

export type IllnessOrigin =
  | 'contagion'
  | 'deprivation'
  | 'environment'
  | 'work'
  | 'constitution';

export interface CitizenIllness {
  diseaseId: DiseaseId;
  /** Month the disease was contracted (the onset/contagion roll month). */
  contractedMonth: number;
  /** Whole months spent ACTIVELY sick (stays 0 while incubating). */
  monthsSick: number;
  /** 1 = as contracted, 2 = worsened, 3 = critical. Never exceeds 3. */
  stage: 1 | 2 | 3;
  /** Months of clinic treatment actually received (medicine consumed). */
  treatedMonths: number;
  /** The named cause this case began from — shown to the player. */
  origin: IllnessOrigin;
}

/**
 * V5 Prompt 12: kingdom health state — the clinics' real medicine stock
 * (imported by the treasury at a real price, consumed unit by unit when
 * a patient is treated; an empty clinic honestly cannot treat) and the
 * last processed month's per-clinic truth for the Inspector panel.
 * Keys are building slot keys `${cubeId}:${slot}` (chains.ts convention).
 */
export interface HealthState {
  clinicStock: Record<string, number>;
  clinicLastMonth: Record<string, { treated: number; waiting: number }>;
}

/**
 * V5 Prompt 10 (E3): one month of NAMED population causes. Every change
 * to the kingdom's population must be attributable to exactly one of
 * these four causes — births into households, arrivals from outside,
 * deaths (Prompt 4 mortality), and emigration/defection out. The sum
 * births + arrivals - deaths - emigrated must equal the month's actual
 * population delta; the family harness proves this every month.
 */
export interface PopulationMonthCauses {
  month: number;
  births: number;
  arrivals: number;
  deaths: number;
  emigrated: number;
}

/** V5 Prompt 9: the five derived economic classes (original plan §1). */
export type CitizenClassId =
  | 'unemployed'
  | 'working'
  | 'middle'
  | 'rich'
  | 'investor';

export interface ClassTransition {
  month: number;
  classId: CitizenClassId;
}

export type OfficeFaxStatus = 'unread' | 'read' | 'acted' | 'dismissed';

export interface OfficeFax {
  id: string;
  month: number;
  office: 'housing' | 'labor' | 'bank' | 'registry';
  textAr: string;
  actionThemeId?: ThemeId;
  status: OfficeFaxStatus;
}

export type AdvisorAction =
  | { type: 'arm_theme'; themeId: ThemeId }
  | { type: 'open_bourse' }
  | { type: 'open_bank' }
  | { type: 'focus_cube'; cubeId: number }
  // Actionable deep-links (owner rulings 22:23 + 22:26): non-building
  // remedies jump to their own surface instead of a build.
  | { type: 'open_build_dock'; category?: ThemeCategory }
  | { type: 'open_office'; tab: PalaceOfficeTab }
  | { type: 'open_kingdom' }
  | { type: 'open_objectives' }
  | { type: 'none' };

/** One remedy mention inside a warning/panel/advisor line: the exact
 * span of text that renders as a distinctive link, and the action its
 * tap jumps into. The label MUST occur verbatim in the line's text —
 * the renderer only links spans it finds (see splitTextByRemedies),
 * so a stale label can never produce a lying link. */
export interface Remedy {
  labelAr: string;
  action: AdvisorAction;
}

export interface FaxAdvice {
  dataAr: string;
  recommendationAr: string;
  action: AdvisorAction;
  resolved: boolean;
  /** Inline remedies named inside recommendationAr (subset of it). */
  remedies?: Remedy[];
}

export type BriefSeverity = 'critical' | 'high' | 'medium' | 'positive' | 'info';

export interface BriefLine {
  severity: BriefSeverity;
  textAr: string;
  action: AdvisorAction;
}

export interface AdvisorBriefing {
  month: number;
  lines: BriefLine[];
  topAction: AdvisorAction;
}

/**
 * Daily secretary (owner ruling 2026-12-06 15:25): the Advisor's
 * briefing for ONE game day — the day just ended. Three sections, each
 * a list of plain BriefLines (exactly {severity, textAr, action}, the
 * same stored shape as the monthly briefing, so no presentation
 * metadata ever rides the serialized state). `read` tracks whether
 * the king has opened it (drives the header badge); a briefing
 * derived from the records (a missed day) is never stored, so it
 * carries no read flag of its own.
 */
export interface DailyBriefing {
  day: number;
  read: boolean;
  /** (a) What happened since yesterday — real events only. */
  events: BriefLine[];
  /** (b) What he doesn't know / is missing — unmet needs, idle workplaces, blocked chains. */
  missing: BriefLine[];
  /** (c) Guidance — next best actions and warnings. */
  guidance: BriefLine[];
}

/**
 * The daily secretary's start-of-day baseline: the numbers the next
 * rollover diffs against to name what happened during the day
 * (completions, demolitions, treasury/population drift). One small
 * object, rewritten every rollover; absent on pre-secretary saves
 * (their first briefing simply skips the diff lines — nothing is
 * invented for the missing baseline).
 */
export interface AdvisorDaySnapshot {
  day: number;
  gold: number;
  /** Treasury silver remainder (0..99.5) at day start; absent on
   *  pre-V3.1508 saves, whose silver baseline is unknown. */
  treasurySilver?: number;
  population: number;
  /** Player-owned occupied building slots per theme (themeId + secondThemeId). */
  built: Partial<Record<ThemeId, number>>;
}

export type PoliceRecordKind =
  | 'birth'
  | 'marriage'
  | 'housing'
  | 'dissolution'
  | 'land_sale'
  | 'death';

export interface PoliceRecord {
  id: string;
  month: number;
  kind: PoliceRecordKind;
  textAr: string;
  citizenIds: number[];
}

export type DeceasedCause = 'old_age' | 'health' | 'disease';

/**
 * First-session fix S3: WHY a citizen left the kingdom — the why-band
 * the departure record carries. 'conditions' = the kingdom's living
 * conditions pushed him out (the reconcile shrink path); 'visa' = he
 * left through the visa/departure machinery to another kingdom.
 */
export type DepartureReason = 'conditions' | 'visa' | 'defection';

/**
 * First-session fix S3: the permanent record of a citizen who EMIGRATED.
 * A sibling of DeceasedRecord — deliberately NOT a DeceasedRecord:
 * eternalRecord is load-bearing for faraid (kinship derivation and
 * estate sanitization treat every entry as a death), so an emigrant
 * written there would corrupt inheritance and lie in the UI. The
 * departed are recorded here instead, with the same permanence and
 * the same dedupe/cap discipline (mortality.ts).
 */
export interface DepartureRecord {
  readonly citizenId: number;
  readonly name: string;
  readonly gender: 'm' | 'f';
  readonly birthMonth: number;
  readonly departureMonth: number;
  readonly ageAtDeparture: number;
  readonly reason: DepartureReason;
  readonly lastJobThemeId: string | null;
  readonly homeCubeId: number | null;
  readonly spouseId: number | null;
  readonly parentIds: readonly number[];
  readonly childrenCount: number;
  readonly wasMarried: boolean;
  /** V3.350: origin snapshot frozen at departure. Absent on older records. */
  readonly origin?: CitizenOrigin;
}

export interface DeceasedRecord {
  readonly citizenId: number;
  readonly name: string;
  readonly gender: 'm' | 'f';
  readonly birthMonth: number;
  readonly deathMonth: number;
  readonly ageAtDeath: number;
  readonly cause: DeceasedCause;
  readonly lastJobThemeId: string | null;
  readonly homeCubeId: number | null;
  readonly spouseId: number | null;
  readonly parentIds: readonly number[];
  readonly childrenCount: number;
  readonly monthsWorked: number;
  readonly estateAmount: number;
  /** V3.1549: silver purse held at death (half-silver steps, 0-99.5),
   * deposited into palace custody beside the whole-gold estate.
   * Absent on records written before this fix. */
  readonly estateSilver?: number;
  readonly wasMarried: boolean;
  // V5 Prompt 12: for cause === 'disease', the disease's Arabic name —
  // the eternal record names the actual illness, never a vague "مرض".
  // Absent on records written before Prompt 12.
  readonly deathDetailAr?: string;
  // V5 Prompt 11: the deceased's wardrobe outfits captured AT death (the
  // living citizen object is removed by mortality, so the estate's
  // clothing assets must be frozen into the record here). Absent on
  // pre-Prompt-11 records — those deaths have NO estate and are never
  // settled retroactively.
  readonly estateOutfits?: readonly WardrobeOutfit[];
  // Mega-audit Tier 1 (V6): the citizen's LIFE, frozen at death — without
  // this snapshot his traits, defining memories, class journey and final
  // opinion of the king would be deleted with the living object, and no
  // «book» of his life could ever be read. Bounded by construction:
  // traits are 5 short strings, memories are capped at
  // LIFE_SUMMARY_MAX_MEMORIES pre-rendered lines, class history is
  // already capped at CLASS_HISTORY_CAP on the living citizen.
  // Absent on records written before this fix — those books stay thin
  // and are never backfilled with invented history.
  readonly lifeSummary?: DeceasedLifeSummary;
  /** V3.350: origin snapshot frozen at death. Absent on older records. */
  readonly origin?: CitizenOrigin;
}

/**
 * Mega-audit Tier 1 (V6): a bounded, truthful snapshot of who the
 * deceased WAS, taken from his real state at the moment of death
 * (mortality.ts buildLifeSummary). Everything in it was true of the
 * living citizen; nothing is generated for colour.
 */
export interface DeceasedLifeSummary {
  /** His five personality traits, exactly as he lived them. */
  readonly traits: CitizenTraits;
  /** Up to 3 defining memories, strongest mood-weight first, each
   *  pre-rendered with the same memoryTextAr the living card uses. */
  readonly topMemories: readonly LifeMemorySnapshot[];
  /** His class journey (oldest first), copied from classHistory. */
  readonly classHistory: readonly ClassTransition[];
  /** His derived class at death, or null if never derived. */
  readonly finalClass: CitizenClassId | null;
  /** His final opinion of the king (-100..100). */
  readonly opinionOfKing: number;
}

export interface LifeMemorySnapshot {
  readonly month: number;
  readonly kind: CitizenMemoryKind;
  readonly textAr: string;
}

// ── V5 Prompt 11: Inheritance & Cemetery ─────────────────────────────────
// An estate is computed from the deceased's REAL state only (gold moved
// to the palace at death by Prompt 4, private plots/businesses still
// carrying his privateOwnerId, the outfits frozen into his record) and
// settled exactly once. Every gold piece is accounted: sum(shares.gold)
// + toPalace === goldTotal, always (inheritance.ts proves it).

export interface EstateShare {
  /** Living heir's citizen id at settlement time. */
  heirId: number;
  /** Arabic relation of the heir to the deceased (الزوجة، الابن، الأب...). */
  relationAr: string;
  /** LEGACY (pre-B29): the Prompt-11 invented weight this share was
   *  computed with. New faraid records carry 0 here and the exact
   *  fraction below instead. */
  weight: number;
  /** Gold actually received (adults) or held in trust (minors) — the
   *  whole-gold part of `silver` below (its floor). */
  gold: number;
  /** Chain Step 3 (B29): the heir's EXACT share of the distributable
   *  pool in silver, and his exact faraid fraction of that pool
   *  (reduced). Σ shares.silver + toPalaceSilver === poolSilver on
   *  every faraid record — nothing minted, no fraction evaporates.
   *  Legacy records carry silver = gold x 100 and fraction 0/1. */
  silver: number;
  fractionNum: number;
  fractionDen: number;
  /** True when the heir was under 18: gold stays in palace custody. */
  inTrust: boolean;
  /** Private plots/businesses transferred to this heir (custodian only). */
  cubeIds: number[];
  /** Wardrobe outfits physically transferred to this heir. */
  outfitCount: number;
}

export interface EstateRecord {
  citizenId: number;
  name: string;
  deathMonth: number;
  settledMonth: number;
  /** Gold the deceased truly held at death (=== DeceasedRecord.estateAmount). */
  goldFromWealth: number;
  /** A palace-held inheritance trust the deceased himself never reached
   *  adulthood to claim — folded into his own estate (0 normally). */
  trustFoldedGold: number;
  /** LEGACY (pre-B29): gold the crown paid to liquidate plots for
   *  all-minor heirs. B29 abolished the minors-only liquidation —
   *  indivisible assets now vest as AssetShare fractions instead —
   *  so new faraid records carry 0 here. */
  liquidationGold: number;
  /** goldFromWealth + trustFoldedGold + liquidationGold === sum(shares.gold) + toPalace. */
  goldTotal: number;
  // Chain Step 3 (B29 faraid pipeline, exact in silver). Extraction
  // order is fixed: funeral -> debts -> wasiyya (<= 1/3 of the
  // remainder) -> faraid -> 'asaba -> radd/awl. The live game has no
  // funeral fee, no citizen-debt mechanic and no will mechanic yet,
  // so the three pre-faraid stages honestly record 0 until those
  // systems exist; the engine itself is fully general and
  // battery-tested with non-zero stages.
  funeralSilver: number;
  debtsSilver: number;
  wasiyyaSilver: number;
  /** The exact distributable pool in silver. */
  poolSilver: number;
  /** Exact silver reverting to the Palace of the People (no heir at
   *  all, or the non-radd spouse remainder). `toPalace` below is its
   *  whole-gold floor, kept for display compat. */
  toPalaceSilver: number;
  /** True when the faraid exceeded the pool and were proportionally
   *  reduced (عول), or an excess was returned to the faraid heirs
   *  (رد). */
  awlApplied: boolean;
  raddApplied: boolean;
  /** The heir chosen by the heir-choice rule (plan §17.ثالثًا), or null. */
  primaryHeirId: number | null;
  /** The MANAGER (وكيل) of the deceased's indivisible assets, or
   *  null. B29 semantics: he operates shared business assets as the
   *  cube's privateOwnerId but OWNS only his own AssetShare entry —
   *  an agent, not an owner (pre-B29 this field meant the adult who
   *  received the assets outright). */
  custodianId: number | null;
  shares: EstateShare[];
  /** Gold that went to the Palace of the People (no-heir residue). */
  toPalace: number;
  /** Outfits nobody could hold (all heirs at wardrobe cap) — donated, no gold. */
  outfitsDonated: number;
  /** The deceased's home cube (display truth: the family home is untouched). */
  homeCubeId: number | null;
}

/** One grave. The person's name/dates live ONLY in the eternal record —
 *  a grave joins to it by citizenId, so the two can never disagree. */
export interface GraveRecord {
  citizenId: number;
  /** Cemetery cube the grave is dug in; null while awaiting a plot. */
  cubeId: number | null;
  /** Slot 0..29 inside the plot (30 graves per cemetery cube). */
  slot: number | null;
  /** Month the grave was dug; null while awaiting a plot. */
  buriedMonth: number | null;
  /** Total recorded visits by living kin. */
  visits: number;
  lastVisitMonth: number | null;
}

export interface CemeteryState {
  graves: GraveRecord[];
}

/** Silver-price correction (احمد, 2026-12-08): one neighboring
 * shadow kingdom in the world-demand book. It is a real simulated
 * counterparty, not a money fountain: a finite treasury purse and a
 * finite citizen purse (both silver, copper-exact), a real stock of
 * goods it produced or bought, and a population that consumes.
 * Export silver the player receives leaves this treasury; goods the
 * player sells enter this stock and are consumed by its people. */
export interface WorldDemandKingdom {
  id: string;
  nameAr: string;
  population: number;
  /** Treasury purse in silver (copper half-steps). */
  treasurySilver: number;
  /** Citizens' aggregate purse in silver (copper half-steps). */
  citizenSilver: number;
  stock: Partial<Record<TradedResourceKey, number>>;
  specialtyAr: string;
}

export interface WorldDemandState {
  /** Last month the book settled (idempotence guard). */
  month: number;
  kingdoms: WorldDemandKingdom[];
  lastExportSilver: number;
  lastImportSilver: number;
  lastExportUnits: number;
  lastImportUnits: number;
  /** Arabic sentence naming last month's trade and its cause. */
  lastTradeAr: string;
}

/** Wage-floor indexation (احمد, 2026-12-08): the minimum wage tracks
 * the living basket at a balanced quarterly pace. This state is the
 * memory + the shown reason; the floor itself stays in
 * GameState.minimumWageGold (raise-only, decree law preserved). */
export interface WageIndexState {
  /** Last ≤3 monthly living-basket readings, oldest first. */
  basketHistory: number[];
  lastBasket: number;
  /** Floor the basket implies (12 gold × basket/100), before pacing. */
  targetFloorGold: number;
  lastAdjustmentMonth: number;
  reasonAr: string;
}

/** Kingdom path memory (احمد, 2026-12-09): slow institutional and
 * cultural stocks left by real decisions and monthly evidence. These
 * are causes, not a statistical governor: no stock reads or targets a
 * poverty/class ratio. Changing course erodes a stock over months. */
export interface KingdomPathState {
  month: number;
  specialization: Partial<Record<TradedResourceKey, number>>;
  institutions: {
    marketTrust: number;
    welfareCapacity: number;
    coercion: number;
    openness: number;
    monopoly: number;
    administrativeCapacity: number;
  };
  culture: {
    enterprise: number;
    solidarity: number;
    obedience: number;
  };
  taxMorale: number;
  investmentClimate: number;
  externalReputation: number;
  transitionMonths: number;
  lastReasonAr: string;
  history: Array<{
    month: number;
    kind: string;
    labelAr: string;
    reasonAr: string;
  }>;
}

/**
 * Economy Runtime Bridge v1 (Shadow): the yearly economy layer runs
 * beside the game at each 12-month boundary through the offline
 * bridge, and ONLY this record is saved. Shadow means shadow: its
 * snapshot and settled movements never touch game gold, citizen
 * wealth or population. Rebuilt deterministically from `seed` by
 * replaying `lastAdvancedMonth / 12` years, so no economy state
 * blob rides in the save.
 */
export interface EconomyShadowSnapshot {
  year: number;
  population: number;
  households: number;
  classes: { poor: number; ordinary: number; middle: number; rich: number };
  medianIncomeRatio: number;
  meanIncomeRatio: number;
  giniIncome: number;
  giniWealth: number;
  prices: { food: number; land: number; wageTown: number; wageFarm: number; basket: number };
  firms: number;
  unemployment: number;
  urbanShare: number;
  treasury: number;
}

export interface EconomyShadowState {
  schema: 1;
  seed: number;
  /** Game month the shadow last advanced to; always a multiple of 12. */
  lastAdvancedMonth: number;
  snapshot: EconomyShadowSnapshot | null;
  /** GoldLedger movements settled into the shadow sink before save. */
  settledMovements: number;
  /** Sum of settled movement deltas, in shadow units — never game gold. */
  settledDelta: number;
}

/** V3.266: one private project's business-tax settlement statement,
 *  measured by the monthly settlement itself — due is
 *  8 gold + 2 gold per actual employee; collected is what actually
 *  moved owner -> treasury; uncollected = due - collected (compliance
 *  shortfall and/or the owner's protected reserve); reserveGold is
 *  never taxed. Absent on pre-V3.266 saves/stats. */
export interface ProjectTaxStatement {
  cubeId: number;
  themeId: ThemeId;
  ownerId: number;
  employees: number;
  dueGold: number;
  compliancePercent: number;
  /** V3.306: due after the kingdom compliance share, before the
   *  owner's protected reserve — splits uncollected into compliance
   *  shortfall vs reserve shortfall. Absent on older saves. */
  compliantDueGold?: number;
  collectedGold: number;
  uncollectedGold: number;
  reserveGold: number;
}

export interface LastMonthStats {
  foodRevenue: number;
  leisureRevenue: number;
  businessTax: number;
  importSink: number;
  leisureSink: number;
  unmetFood: number;
  taxWithheld: number;
  grantsPaid: number;
  // V5 Prompt 9 (all optional; absent on pre-Prompt-9 saves/stats):
  upkeepDue?: number;
  upkeepPaid?: number;
  theftsAttempted?: number;
  theftsCaught?: number;
  generosityGiven?: number;
  projectsClosed?: number;
  // V5 Prompt 11 (all optional; absent on pre-Prompt-11 saves/stats):
  estatesSettled?: number;
  inheritanceToHeirs?: number;
  inheritanceToPalace?: number;
  trustsReleased?: number;
  unburiedGraves?: number;
  // V5 Prompt 12 (all optional; absent on pre-Prompt-12 saves/stats):
  sickCitizens?: number;
  // Chain Step 3, element 2 (B20): slot keys ("cubeId:slot") of chain
  // buildings observed stalled (no_input / storage_full) at THIS
  // month's end. Next month's signal engine reads it: a slot stalled
  // at two consecutive month ends has stood still a full month.
  stalledChainSlots?: string[];
  // Chain Step 3, element 7 (B23 + Mizan م3): the food channel's month —
  // units sold from real shelves, the م3 living allowance paid, and the
  // composite shortage causes (one Arabic sentence per broken link,
  // each naming its root). Absent on pre-element-7 saves/stats.
  shelfFoodUnitsSold?: number;
  // Chain Step 3, elements 6+9: the monthly tool service's truth —
  // repairs served/unmet, consumable kits drawn/missed, fees collected.
  // The advisor briefing reads these to advise on craftsmen capacity.
  toolRepairsServed?: number;
  toolRepairsUnmet?: number;
  toolConsumablesDrawn?: number;
  toolConsumablesUnmet?: number;
  toolRepairCollected?: number;
  livingAllowancePaid?: number;
  livingAllowanceHouseholds?: number;
  /** V3.76: measured allowance gap before cap (due - paid = unmet). */
  livingAllowanceDue?: number;
  /** V3.147: households whose specific need went unmet, by good. */
  humanNeedUnmet?: Record<string, number>;
  humanNeedBought?: Record<string, number>;
  /** V3.148 cooperative group purchases (capped bulk price). */
  humanNeedGroupBuys?: number;
  /** V3.148 real demand chain: observed needs, substitute choices,
   * delivered/consumed units, compost seeds returned to warehouse. */
  humanNeedObserved?: number;
  humanNeedSubstituteBought?: number;
  humanNeedDelivered?: number;
  humanNeedCompostSeeds?: number;
  /** V3.149 wider loops: ash/scrap/breakage/worn/packaging returns. */
  humanNeedLoopReturns?: Record<string, number>;
  /** V3.149 production-wheel guaranteed recurring demand share. */
  humanNeedWheelShare?: number;
  /** V3.200: oil/gas units bakeries (oven fire) and blacksmiths
   * (forge fire) bought from shop shelves and burned this month. */
  oilOvenFuelUnits?: number;
  oilForgeFuelUnits?: number;
  foodShortageCauses?: string[];
  // Causes-UI sandbox (Chain-4 follow-up #2, defect ع-3): the root
  // theme of each recorded cause, index-aligned with
  // foodShortageCauses — the very rootThemeId explainFoodShortage
  // computed for that sentence, preserved instead of discarded so the
  // advisor can deep-link the king to the broken link (B8). null =
  // the cause names no buildable root (money / no point of sale /
  // transport in flight). Absent on pre-causes-UI saves/stats.
  foodShortageCauseRoots?: (ThemeId | null)[];
  newIllnessCases?: number;
  recoveredCitizens?: number;
  diseaseDeaths?: number;
  clinicFeesCollected?: number;
  clinicFeesWaived?: number;
  medicineUsed?: number;
  medicineStockTotal?: number;
  // Board queue #2 (all optional; absent on pre-queue-#2 saves/stats):
  istisnaInstallmentsPaid?: number;
  istisnaDeferredAdded?: number;
  istisnaMissed?: number;
  istisnaCollateralSold?: number;
  // Silver-price correction (2026-12-08): world-demand trade settled
  // this month (gold-equivalent revenue/cost + units) and the wage
  // indexation reading. Absent on older saves/stats.
  exportRevenue?: number;
  exportUnits?: number;
  importCost?: number;
  importUnits?: number;
  livingBasketIndex?: number;
  wageFloorGold?: number;
  // Private-sector project tax actually collected this month
  // (8 gold per built private business + 2 gold per actual employee,
  // owner -> treasury; already inside businessTax, read for
  // attribution only).
  projectLandTaxCollected?: number;
  projectLandsTaxed?: number;
  projectTaxUncollected?: number;
  /** V3.266: per-project statement behind the three totals above. */
  projectTaxStatements?: ProjectTaxStatement[];
}

export type TaxPolicyMode = 'none' | 'grant' | 'take';

export interface TaxPolicy {
  mode: TaxPolicyMode;
  percent: number;
}

export type DecreeKind =
  | 'tax_policy'
  | 'land_sale'
  | 'land_reject'
  | 'loan_taken'
  | 'loan_repaid'
  | 'advisor_action';

export interface Decree {
  id: string;
  month: number;
  kind: DecreeKind;
  labelAr: string;
  projectedAr: string;
  projectedValue: number | null;
  actualValue: number | null;
  actualAr: string | null;
  taxMode?: TaxPolicyMode;
}

export interface LandRequest {
  id: string;
  citizenId: number;
  cubeId: number;
  price: number;
  month: number;
  businessThemeId: ThemeId;
  /**
   * Chain Step 3, chain-plan element 2 (B20 business-requests engine):
   * every request is born from a NAMED real shortage signal — never from
   * a generic rich/smart motive. `signal` is the priority class
   * (food > work > service > leisure); `source` names the exact
   * observation; `reasonAr` is the sentence the king reads on the card.
   * `selfContribution` is the citizen's wealth when the request was
   * generated; `totalCost` is land price + derived build cost;
   * `crewNeeded` is THEMES[theme].workers at generation time.
   * Pre-signal saves (source 'legacy') get neutral defaults at hydrate.
   */
  signal: BusinessSignalKind;
  source: BusinessSignalSource;
  reasonAr: string;
  selfContribution: number;
  totalCost: number;
  crewNeeded: number;
  /** V3.55 investment plan (absent on pre-V3.55 / self-funded legacy
   *  requests): grantAsk = deficit the king is asked to grant from
   *  the treasury; reserveGold = extra reserve kept after investing
   *  (a plot price or half, raised to the real class-score gap);
   *  projectCost = derived build + materials estimate; planTotal =
   *  land price + projectCost + reserveGold. */
  grantAsk?: number;
  /** V3.77: financing split — asset leg / working-capital leg. The
   *  reserve is never inside grantAsk. */
  assetFinancingGold?: number;
  workingCapitalFinancingGold?: number;
  reserveGold?: number;
  /** V3.104 partner safety reserve = half crown plot (owner reserve law);
   *  founder reserve may be a full plot for the driven — partners are
   *  never gated by the founder's larger reserve. */
  partnerReserveGold?: number;
  /** V3.69 working capital — crew wages + first input stock, named
   *  separately from the half-to-one-plot owner reserve. */
  workingCapitalGold?: number;
  projectCost?: number;
  planTotal?: number;
}

/**
 * V3.75 — investment finance depth. The founder's deficit
 * (LandRequest.grantAsk, the plan total minus his own stake) is
 * financed, never gifted by default: qard hasan (principal only),
 * musharaka (profit share from the project's real books), istisna'
 * (declared sale margin on the commissioned project part), or a rich
 * citizen partner putting his own liquidity to work.
 */
export type InvestmentFinanceKind =
  | 'qard_hasan'
  | 'musharaka'
  | 'istisna'
  | 'rich_musharaka';

export interface InvestmentContract {
  id: string;
  kind: InvestmentFinanceKind;
  founderId: number;
  /** Rich partner citizen for rich_musharaka; null = the treasury.
   *  V3.104: first/largest syndicate partner (legacy readers). */
  partnerCitizenId: number | null;
  /** V3.104 citizen syndicate: every partner's real contribution.
   *  Sum === amountGold for rich_musharaka. Absent = single partner. */
  partners?: Array<{ citizenId: number; amountGold: number }>;
  cubeId: number;
  /** Capital advanced to the founder at approval. */
  amountGold: number;
  /** Istisna' declared sale margin (0 for every other kind). */
  marginGold: number;
  /** Musharaka profit share, percent of positive monthly book net. */
  sharePct: number;
  /** Still owed (qard/istisna) or capital not yet recovered through
   *  profit distributions (musharaka). Never grows: deferral is free. */
  outstandingGold: number;
  paidGold: number;
  startMonth: number;
  deferredMonths: number;
  status: 'active' | 'settled' | 'written_off';
}

/** Chain Step 3, element 2: priority class of a business signal. */
export type BusinessSignalKind = 'food' | 'work' | 'service' | 'leisure';

/**
 * Chain Step 3, element 2: the exact real observation behind a signal.
 * 'legacy' marks requests filed before the signal engine existed.
 */
export type BusinessSignalSource =
  | 'unemployment'
  | 'stall'
  | 'unmet_demand'
  | 'missing_link'
  | 'missing_service'
  | 'legacy';

/** V3.99 one contract law for the five interdependence tasks:
 * specialization is derived from settled deliveries; supply/state/
 * rescue move real stock; labor guarantees a filled seat. Promise,
 * execution and settlement are separate states, escrow is real silver
 * held in the contract, and settlement/breach can happen once only.
 * counterpartyUid is reserved for a real player when network play
 * exists — absent means a named citizen counterparty, never invented. */
export type SupplyContractKind = 'supply' | 'state_supply' | 'rescue' | 'labor_shift';
export interface SupplyContract {
  id: string;
  kind: SupplyContractKind;
  counterpartyCitizenId: number;
  counterpartyUid?: string;
  cubeId: number;
  slot: 0 | 1;
  adId?: string;
  workerCitizenId?: number;
  resource: ChainResourceKey;
  quantity: number;
  deliveredQuantity: number;
  unitPriceSilver: number;
  escrowSilver: number;
  compensationCapSilver: number;
  createdMonth: number;
  dueMonth: number;
  status: 'promised' | 'delivered' | 'settled' | 'breached';
  settledMonth?: number;
  reasonAr: string;
}

/** V3.193 (احمد): tapping a material chip in the build menu offers
 * four real routes — build its producer, buy from the bourse,
 * publish a buy request in the market, or request it from the
 * alliance (friends/alliance/embassies). A published/requested
 * route escrows real treasury silver at the bourse price; cancel
 * refunds it whole; a market request can be fulfilled from a real
 * private store's stock (goods to warehouse, escrow to its owner).
 * An alliance request is only recorded when a real ally/embassy
 * exists — never invented. */
export interface MaterialRequest {
  id: string;
  channel: 'market' | 'alliance';
  resource: TradedResourceKey;
  quantity: number;
  unitPriceSilver: number;
  escrowSilver: number;
  createdDay: number;
  status: 'open' | 'fulfilled' | 'cancelled';
  fulfilledByCitizenId?: number;
}

export interface PrivateAd {
  id: string;
  ownerId: number;
  cubeId: number;
  themeId: ThemeId;
  wage: number;
  filledBy: number | null;
  // Chain Step 3 (element 2 M4/M5): wages the owner could not pay when
  // they fell due. The debt stays on the ad (one ad = one crew seat, so
  // the creditor is one worker) and is paid FIRST — before any profit
  // distribution and before the owner sees a dinar of a closure sale.
  unpaidWage?: number;
  /** V3.205 daily cadence: sub-gold remainder of unpaidWage, silver. */
  unpaidWageSilver?: number;
  unpaidWorkerId?: number | null;
}

// Chain Step 3 (element 2 M4/M5): one business's monthly profit books.
// The plan's equation, audited: net = sales − purchases − wages − upkeep.
export interface PrivateBooks {
  sales: number;
  purchases: number;
  wages: number;
  upkeep: number;
  /** V3.68 unified ledger: business tax paid, recorded at settlement
   *  in the same book as every other project money line. Optional on
   *  read for pre-V3.68 saves (absent = 0, never reconstructed). */
  tax?: number;
}

// «السوق يعضّ بالدفتر» (4-أ): a private business's declared solvency
// state. Transitions are ledger rules only (insolvency.ts): cash below
// the real obligations (next payroll's wage bill + one production
// cycle's input cost) for 2 consecutive days = illiquid; net equity
// (owner's cash + stock at today's wholesale market value − recorded
// unpaid wages) negative for 3 consecutive days = insolvent, which
// triggers the forced liquidation. The record is the machine's memory:
// counters are consecutive-day counts, never reconstructed guesses.
export type BusinessSolvencyState = 'solvent' | 'illiquid' | 'insolvent';

export interface PrivateSolvencyRecord {
  state: BusinessSolvencyState;
  /** Consecutive days cash < obligations. */
  shortDays: number;
  /** Consecutive days net equity < 0. */
  negEquityDays: number;
  /** Last measured Cash Coverage Days (4-ب), capped for display. */
  cashCoverDays: number;
  /** Last measured net equity, in gold. */
  lastEquity: number;
  /** The game day the current state began. */
  sinceDay: number;
  /** The last game day this record was evaluated (idempotence guard). */
  lastDay: number;
}

// «السوق يعضّ بالدفتر» (4-ج): one entry of the market-story / forensic
// log. Every entry carries its REAL cause chain — measured values from
// the engine at the moment of the event, never a narrative invented
// afterwards. A significant price move with no entry is a defect the
// gate rejects (the board's rule), so entries are written by the same
// code paths that move the prices / settle the bankruptcies.
export type MarketStoryKind =
  | 'price_move'
  | 'scarcity'
  | 'illiquid'
  | 'insolvent'
  | 'liquidated';

export interface MarketStoryEntry {
  day: number;
  month: number;
  kind: MarketStoryKind;
  resource?: TradedResourceKey;
  cubeId?: number;
  ownerId?: number;
  /** Measured cause chain (Arabic fragments with the real numbers). */
  causes: string[];
  /** The player-readable headline, composed from the same numbers. */
  textAr: string;
}

/** Houses unification: last instant bourse receipt per good
 * (hash-chained) + today's real traded volume. Bounded: one receipt
 * per good, never a growing log in the save. */
export interface BourseReceiptRecord {
  id: string;
  seq: number;
  tick: number;
  resource: TradedResourceKey;
  qty: number;
  priceSilver: number;
  buyer: string;
  seller: string;
  prevHash: string;
  hash: string;
  side: 'demand' | 'supply';
  unitPriceSilver: number;
  day: number;
  sourceAr: string;
}

export interface BourseReceiptBook {
  seq: number;
  headHash: string;
  day: number;
  lastByResource: Partial<Record<TradedResourceKey, BourseReceiptRecord>>;
  volumeToday: Partial<Record<TradedResourceKey, number>>;
  /** V3.93 aggregated ledger totals (absent on pre-V3.93 saves):
   *  lifetime deals/qty/silver, so the book is auditable in
   *  aggregate and never rests on the hash chain alone. */
  totalDeals?: number;
  totalQty?: number;
  totalSilver?: number;
}

export interface GameClock {
  secondsOfDay: number; // 0..86399
  totalGameSeconds: number;
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerLogEntry {
  day: number;
  key: PrayerKey;
  attendance: number;
}

export interface ActivePrayerSession {
  id: number;
  day: number;
  key: PrayerKey;
  nameAr: string;
  triggerAbsMinute: number;
  deadlineAbsMinute: number;
  attendees: Array<{ citizenId: number; mosqueCubeId: number; mosqueSlot: SlotIndex }>;
  completedCitizenIds: number[];
  logged: boolean;
}

export interface PrayerBannerEvent {
  id: number;
  day: number;
  key: PrayerKey;
  nameAr: string;
  selectedCount: number;
  hasStaffedMosque: boolean;
}

export interface AwayReportData {
  elapsedSeconds: number;
  daysElapsed: number;
  wasCapped?: boolean;
  goldEarnedByShops: number;
  resourcesProduced: Partial<Record<TradedResourceKey, number>>;
  populationDelta: number;
  biggestPriceMove: PriceMoveSummary | null;
  payrollPaid: number;
  arrearsAdded: number;
  births: number;
  cvsFiled: number;
  marriages: number;
  housingGranted: number;
  faxesSent: number;
  citizenSpentTotal?: number;
  businessTaxTotal?: number;
  // Prompt 5 Bank offline report fields
  loanInstallmentsPaid?: number;
  loanDeferredAdded?: number;
  bankTradesCount?: number;
  // Prompt 7 Province offline events
  provinceEvents?: ProvinceEvent[];
  // Prompt 8 Online away-report world settlements
  worldSummary?: WorldAwaySummary;
  // V5 Prompt 4 Mortality offline deaths
  deaths?: DeceasedRecord[];
  // First-session fix S3b: citizens who emigrated during the away
  // window, NAMED with their why-band — the same honesty standard as
  // deaths above, never a bare aggregate count.
  emigrated?: DepartureRecord[];
  // V5 Prompt 10 (E3): total named population causes over the away window —
  // births + arrivals - deaths - emigrated === populationDelta, always.
  populationCauses?: {
    births: number;
    arrivals: number;
    deaths: number;
    emigrated: number;
  };
  // V5 Prompt 11: inheritance settled during the away window, named with
  // amounts — no silent transfers, ever.
  inheritance?: {
    settled: number;
    toHeirs: number;
    toPalace: number;
    /** V3.1520: silver-exact beside whole gold; absent in old reports. */
    toHeirsSilver?: number;
    toPalaceSilver?: number;
    newGraves: number;
    unburied: number;
  };
  // V5 Prompt 12: the away window's health truth, named with counts —
  // new cases, recoveries, treatments, and deaths by disease.
  health?: {
    newCases: number;
    recovered: number;
    treated: number;
    deaths: number;
    sickNow: number;
  };
  /** V3.93 aggregated absence truth: clock provenance, declared
   * limits, chronological settlement counts and the defection
   * shield. One summary for the whole window, never a flood. */
  absence?: {
    clockTrust: string;
    trusted: boolean;
    declarationAr: string;
    limitsAr: string;
    rawElapsedSeconds: number;
    productionSeconds: number;
    dailySettlements: number;
    monthlySettlements: number;
    dailyWagePaidSilver: number;
    chainTradeQty: number;
    shieldedDefections: number;
    shieldFloor: number;
    shieldUntilDay: number;
    goldDelta: number;
    /** V3.358: treasury silver movement over the window (the purse
     *  fraction beside goldDelta), and the net arrears change in
     *  exact silver including the silver arrears pool — negative
     *  when old arrears were paid down. Optional for old reports. */
    silverDelta?: number;
    arrearsDeltaSilver?: number;
    /** V3.449: private-project wages actually paid during the
     *  absence (owners pay, treasury does not), exact silver, and
     *  the net change in owners' unpaid-wage debt on their ads.
     *  Optional for old reports — absent reads unknown, never 0. */
    privateWagePaidSilver?: number;
    privateArrearsDeltaSilver?: number;
    reputationDelta: number;
  };
}

export interface EmbassyPlotMarker {
  agreementId: string;
  cubeId: number;
  guestUid: string;
  guestNameAr?: string;
  guestColor?: string;
}

export interface VisaGrantRecord {
  id: string;
  month: number;
  citizenName: string;
  toUid: string;
  toKingdomNameAr?: string;
  direction: 'out' | 'in';
}

export interface WorldAwaySummary {
  feesPaid: number;
  arrearsAdded: number;
  settlementsPaid: number;
  settlementsCollected: number;
  visasDeparted: number;
  visasArrived: number;
  marketReturnsUnits: number;
  lines: string[];
}

export interface Province {
  id: string;
  centerCubeId: number;
  nameAr: string;
  cubeIds: number[];
  landCubeIds: number[];
  seaCubeIds: number[];
  houseCount: number;
  population: number;
  staffedWorkplaces: number;
  privatePlots: number;
  color: string;
  // Complaints bundle (2026-12-05, FIX 1): registry-truth counts.
  // population counts EVERY registry citizen (the homeless are
  // attributed to the palace province, where the arrival camp sits);
  // homelessCount = citizens with no standing house/hotel shelter (V3.710)
  // (non-zero only for the palace province); waitingHouseholds =
  // distinct households in the housing queue (palace province only);
  // employedCitizens = citizens with a job, attributed to their work
  // cube's province; vacantSeats = real empty crew seats on
  // worker-needing staffed slots. staffedWorkplaces stays for
  // compatibility but is no longer displayed as "work".
  homelessCount: number;
  waitingHouseholds: number;
  employedCitizens: number;
  vacantSeats: number;
}

export type ProvinceEventKind =
  | 'village_joined'
  | 'village_defected'
  | 'province_formed'
  | 'province_dissolved'
  | 'camp_full';

export interface ProvinceEvent {
  id: string;
  month: number;
  kind: ProvinceEventKind;
  centerCubeId: number;
  labelAr: string;
}

export interface ArrivalCamp {
  cubeId: number | null;
  residentIds: number[];
}

/** One learned prior of one citizen (Step-5 hook, committee D1):
 *  a context's learned weight, how many evidence units back it
 *  (evidence IS confidence), and when it last moved. */
export interface PriorEntry {
  weight: number;
  evidence: number;
  lastMonth: number;
}

export type CitizenPriors = Record<string, PriorEntry>;

/** One consequential citizen decision, written through the single
 *  write point in priors.ts (Step-5 hook 1): the action, its top
 *  deciding factors, and the numeric outcome. Step 5's «لماذا؟»
 *  line, audit trail and learning evidence all read this log. */
/**
 * Chain Step 3, element 7 (Mizan م7): one month-boundary balance
 * snapshot. Every number is MEASURED from live state at the boundary
 * (prices from the bourse, arrears from payroll, entity gold from the
 * ledger seats, queues from the labour office). The م7 detectors are
 * pure readers of a series of these; nothing in the game may branch
 * on them (م5's descriptive-only law).
 */
export interface MizanEntitySnapshot {
  /** 'treasury' | 'palace' | 'bank'. */
  id: string;
  /** Gold the ledger records for the entity. */
  recorded: number;
  /** Gold reachable NOW for a legitimate standing purpose, after the
   * entity's own reserve/valve rules (palace: above its 500 reserve,
   * capped by the 600/month valve; bank: above its 1,000 floor). */
  available: number;
}

/**
 * Mizan م4 — the wage-pressure market state (Chain Step 3 remainder,
 * sandbox/m4-wage-pressure): per-theme market wage factors and the
 * bounded ring of the last monthly vacancy ratios each factor was
 * derived from. This is MECHANISM state (like prices), not a م5
 * gauge: the payroll reads it to price entitlements. Hydrate
 * default: empty maps — every factor is then exactly 1 and the game
 * settles at the table wage, bit for bit as before م4.
 */
export interface WagePressureState {
  /** Current market factor per theme, each within [1 − P, 1 + P]. */
  factors: Partial<Record<ThemeId, number>>;
  /** Last ≤ 3 monthly vacancy ratios per theme, oldest first. A
   * theme whose seats vanish has its ring cleared (board condition
   * C5): its first observation after the gap starts a fresh ring. */
  ratioRing: Partial<Record<ThemeId, number[]>>;
}

export interface MizanMonthSnapshot {
  totalMonths: number;
  /** Whole-basket inflation index (100 = genesis anchors). */
  basketIndex: number;
  /** Food-only basket index — the class-inflation detector's lens. */
  foodBasketIndex: number;
  /** Building-materials/asset basket index. */
  assetIndex: number;
  /** Silver's share of citizen transaction value, 0..100 — م5's
   * descriptive gauge (element 8): the month's silver-settled wage
   * value ÷ the month's total measured transaction value. */
  silverRatioPct: number | null;
  /** م5's second descriptive gauge (element 8): average months a
   * unit of value dwells with a citizen before being spent
   * (citizen wealth ÷ the month's citizen spending). Optional —
   * absent on snapshots measured before element 8. */
  valueDwellMonths?: number | null;
  /** QW3 (treasury stress alert): this month's treasury cover in
   * months of measured outflow — the §3-2 gauge's own formula
   * measured at the boundary: (treasury + palace-reachable) ÷
   * (payroll paid + upkeep paid + living allowance paid). Optional —
   * absent on snapshots measured before QW3; the alert detector
   * stays silent without a measurement. Display only. */
  treasuryCoverMonths?: number | null;
  /** QW3: the cover denominator's real decomposition — gold paid
   * this month per channel (the same three channels the gauge's
   * outflow sums). Lets the alert name its top real cause from the
   * ledger, or stay silent when nothing was recorded. */
  treasuryOutflow?: {
    payrollGold: number;
    upkeepGold: number;
    livingAllowanceGold: number;
  } | null;
  /** QW3: this month's measured income on the gauge's own revenue
   * trio (food revenue + leisure revenue + business tax). Optional —
   * absent on snapshots measured before QW3. Display only. */
  treasuryIncomeGold?: number | null;
  /** Wage arrears outstanding at the boundary, in silver. */
  arrearsSilver: number;
  entities: MizanEntitySnapshot[];
  /** Labour-office waiting citizens per wanted theme id. */
  waitingByTheme: Record<string, number>;
  /** Theme ids with staffed-shortfall (vacant) seats this month. */
  vacantThemes: string[];
}

/** V3.405: one paid hotel stay — real citizen, real hotel cube,
 *  real month and price. Record only; no economy number changes. */
export interface HotelGuestRecord {
  citizenId: number;
  cubeId: number;
  slot: number;
  month: number;
  paidSilver: number;
}

export interface DecisionRecord {
  citizenId: number;
  month: number;
  action: string;
  factors: { key: string; weight: number }[];
  outcome: number;
}

/** One kingdom-culture dimension (Step-5 hook 3, committee D4):
 *  INTEGER sum + evidence count; the value (sum / evidence) is
 *  derived, never stored. Descriptive measurement only in Chain
 *  Step 3 — no decision system may read it. */
export interface CultureDim {
  sum: number;
  evidence: number;
}

export type CultureVector = Record<string, CultureDim>;

export interface CultureEvidenceEntry {
  dim: string;
  delta: number;
  month: number;
}

/** The culture evidence ledger (Step-5 hook 6): the vector is a
 *  CACHE of this ledger — checkpoint (folded old entries) + live
 *  entries must rebuild it exactly. */
export interface CultureEvidenceLedger {
  checkpoint: CultureVector;
  entries: CultureEvidenceEntry[];
}

export interface PalaceOfPeople {
  gold: number;
  heldEstates: number;
  totalSinksCollected?: number;
  // Chain Step 3 (B29 faraid): the palace's fractional silver purse
  // (0-99), the exact counterpart of treasurySilver. Estate custody
  // value = heldEstates x 100 + (silver ?? 0); faraid shares are
  // computed and paid exactly in silver, and this purse is where the
  // sub-gold fractions live between settlements — no fraction is ever
  // minted or evaporated. Hydrate default 0.
  silver?: number;
}

/**
 * A QARD HASAN (benevolent loan) from the Palace of the People,
 * secured by pledged land. Sheikh fix (audit item 3, 2026-11-30):
 * the old facility charged a stipulated increase on a cash loan —
 * removed. A qard hasan is repaid at exactly its principal:
 * `repayable` always equals `principal`, no increase is ever added
 * (not for the term, not for delay), and there is deliberately no
 * profit field on this record.
 */
export interface BankLoan {
  id: string;
  principal: number;
  repayable: number;
  termMonths: number;
  startMonth: number;
  monthsElapsed: number;
  collateralCubeIds: number[];
  missedCount: number;
  deferredDue: number;
  paidSoFar: number;
  status: 'active' | 'repaid' | 'defaulted';
}

/**
 * Board queue #2 — استصناع البناء (construction ISTISNA'), the
 * People's Bank's Sharia construction contract, in the form ruled
 * binding by the board's Islamic scholar (sheikh audit 2026-11-30,
 * item 4): a cash-loan Murabaha misrepresents construction — the
 * bank never owns the building in that form. Under Istisna' the
 * bank COMMISSIONS the building from the palace (the manufacturer),
 * bears the manufacturing and non-delivery risk itself, OWNS the
 * building at the moment of delivery, and then SELLS it to the king
 * at the declared deferred price: the manufacturing cost plus a
 * profit margin whose AMOUNT is known and agreed at contract time.
 * The king's debt is that sale price — it arises from the delivered
 * building, never from cash changing hands, and it is frozen at
 * contract: delay NEVER grows it and no late fee exists. If a build
 * cannot be delivered, the loss is the bank's and the king owes
 * nothing for it (in this engine placement is atomic with funding,
 * so an undelivered build records no payment and no debt — the
 * failure clause is structural, and a test pins it). A missed
 * installment at hardship is deferred as a duty (إنظار المعسر), not
 * a favour: the scheduled amount waits, capped by
 * repayable − paidSoFar, and default costs bank trust, freezes new
 * contracts after repeated misses, and feeds the satisfaction
 * arrears channel via `deferredDue`. One contract at a time:
 * 'none' (never activated) →
 * 'ready' (facility activated, nothing owed) → 'active' (debt
 * outstanding) → 'frozen' (active + new financing blocked) →
 * 'settled' (fully repaid; may finance again).
 */
export interface ConstructionIstisna {
  status: 'none' | 'ready' | 'active' | 'frozen' | 'settled';
  /** Manufacturing cost of the delivered buildings under this contract (what the bank paid the manufacturer). */
  principal: number;
  /** Total declared profit margin summed over all financed builds. */
  margin: number;
  /** principal + margin at contract time — NEVER grows afterwards. */
  repayable: number;
  paidSoFar: number;
  /** Scheduled amount deferred by missed installments (≤ repayable − paidSoFar). */
  deferredDue: number;
  monthsElapsed: number;
  /** Consecutive missed installments (live play only; offline defers silently, mirroring bank loans). */
  missedCount: number;
  startMonth: number;
  /** Lifetime commissioned manufacturing cost (truth/stats; never owed). */
  totalCommissioned: number;
  /**
   * Owner decision 2026-11-30, eligibility condition 5: lifetime
   * count of contracts settled IN FULL — the king's credit record.
   * The graduated ceiling (ISTISNA_TIER_CAPS_GOLD) reads it; it is
   * earned only by behaviour, never bought.
   */
  settledContracts: number;
  /**
   * Owner decision 2026-11-30, eligibility condition 6: the cube
   * whose building is pledged for a large facility (its cube
   * carries collateralLoanId = ISTISNA_COLLATERAL_ID). On default
   * the pledge is sold at market price; the bank takes only what
   * it is owed and the surplus returns to the king (sheikh's rule).
   * Null = no pledge on the current contract.
   */
  pledgedCubeId: number | null;
}

/**
 * Level-2 materials grant record (owner ruling 2026-12-05 23:45,
 * decision 136; level2Grant.ts). The REAL entitlement record: its
 * presence with credited=true is the only proof the +500-per-raw-
 * material milestone grant was paid. Absent = not credited (the
 * absent-when-default law: a genesis kingdom carries no trace).
 */
export interface Level2GrantRecord {
  credited: true;
  /** Game day the credit landed. */
  day: number;
  /** 'auto' = the retroactive migration on load / on reaching level 2;
   *  'check' = the player's «فحص» claim-check paid it. */
  via: 'auto' | 'check';
  /** Per-material amount credited (500). */
  amountPerMaterial: number;
}

export type Level2GrantCheckResult =
  | 'granted'
  | 'already_received'
  | 'not_entitled'
  | 'entitled_uncredited';

/**
 * A system notice stored as DATA in the kingdom's own record, for the
 * «إشعارات» panel to display (the panel itself is built on the
 * dev-notifications line; it renders these records beside the
 * developer broadcasts). `checkable` marks a notice that carries the
 * «فحص» claim-check button.
 */
export interface SystemNoticeRecord {
  id: string;
  kind: 'level2_grant';
  titleAr: string;
  bodyAr: string;
  day: number;
  checkable: boolean;
}

export interface PeoplesBank {
  gold: number;
  /** Silver/copper purse (0..99.5) beside gold; hydrate default 0. */
  silver?: number;
  portfolio: Partial<Record<TradedResourceKey, number>>;
  totalTrades: number;
  lastTradeMonth: number | null;
  lastTradeAr: string | null;
}

export type ToastTone = 'info' | 'success' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  focusCubeId?: number;
  /** V3.365: a placement refusal toast — cleared the moment a
   *  build succeeds, so a stale refusal never sits beside a
   *  successful build and its gold deduction.
   *  V3.376: a trade refusal toast — never deduped away, every
   *  zero-trade attempt visibly answers again (V3.372 lesson).
   *  V3.379: a royal-decree refusal toast — same law for salary
   *  system / minimum wage / tax policy attempts.
   *  V3.380: a theme-package refusal toast — same law for claim /
   *  activate / building-variant attempts.
   *  V3.381: a personal-goal refusal toast — same law for choose /
   *  defer / claim attempts.
   *  V3.382: a pasture/project refusal toast — same law for herd
   *  conversion / private-project closure attempts.
   *  V3.395: a demolish-success toast — never deduped away, every
   *  demolish answers by name (building demolish was silent). */
  kind?:
    | 'placement-refusal'
    | 'trade-refusal'
    | 'decree-refusal'
    | 'package-refusal'
    | 'personal-goal-refusal'
    | 'project-refusal'
    | 'action-refusal'
    | 'action-success';
}

/** V3.445: ONE verdict law. Every *-refusal kind and action-success
 *  is the verdict on the player's own press: it is never deduped
 *  away, never auto-dismissed, never evicted by ambient notices,
 *  and always renders. Before this, trade/decree/package/
 *  personal-goal/project refusals still expired in 2.5s and could
 *  be pushed out of the 3-cap — the same silence Instinct kept
 *  reporting for demolition, one family over. */
export function isVerdictToastKind(kind: ToastItem['kind']): boolean {
  return kind !== undefined;
}

export type AudioCue =
  | 'build'
  | 'reward'
  | 'day'
  | 'levelUp'
  | 'trade'
  | 'error'
  | 'prayer';

export interface GameState {
  cubes: Cube[];
  warehouse: Warehouse;
  gold: number;
  population: number;
  satisfaction: number;
  reputation: number;
  hungerFlag: boolean;
  needs: NeedsBreakdown;
  day: number;
  tickInDay: number;
  clock: GameClock;
  prices: PriceMap;
  previousPrices: PriceMap;
  // Mega-audit Tier 6 (F5): the bourse's 7-day memory — daily closes
  // and warehouse snapshots per traded resource (economy.ts). The
  // §7.4 advisor advice rule reads these; BoursePanel shows them.
  // Hydrate default {} (memory starts accumulating from the next
  // rollover; an old save honestly has no past to remember).
  priceHistory: BourseHistoryMap;
  stockHistory: BourseHistoryMap;
  // «السوق يعضّ بالدفتر»: the bourse memory's third ring — recorded
  // daily SALES volume per good (the market leg of Days of Cover, 12-أ),
  // the last measured Days of Cover per good (the band state the player
  // sees), and the market-story / forensic log (4-ج): every significant
  // price move, scarcity entry and bankruptcy with its real cause chain.
  soldHistory: BourseHistoryMap;
  bourseCoverDays: Partial<Record<TradedResourceKey, number>>;
  marketStory: MarketStoryEntry[];
  dailyBought: TradeVolumeMap;
  dailySold: TradeVolumeMap;
  /** V3.76 live bourse: fractional silver pressure carried between
   * instant trades, and today's king-trade units already applied
   * instantly (excluded from the daily rollover to avoid double count).
   * Optional/absent on old saves. */
  livePressure?: Partial<Record<TradedResourceKey, number>>;
  liveInstantToday?: { bought: TradeVolumeMap; sold: TradeVolumeMap };
  /** Houses unification: instant receipt book (absent on old saves). */
  bourseReceipts?: BourseReceiptBook;
  /** V3.93 material-chain batch ledger (clothes/leather/tools/fish/
   * wood/stone with source identity). Absent until first use. */
  materialLedger?: ProductionLedger;
  /** V3.96: persisted offline RNG state + id-counter high-water marks,
   * so split absence equals whole absence and trimmed records can
   * never cause id reuse. Absent on pre-V3.96 saves. */
  offlineRngState?: number;
  counterHighWater?: { police: number; goldLedger: number; privateAd: number };
  tickerMessage: string;
  level: 1 | 2;
  objectives: ObjectiveState[];
  personalGoal?: PersonalGoalState;
  // Event-driven registration (owner, 2026-12-05 21:05): the chronicle
  // of EMERGENT accomplishments — real milestones that are not listed
  // objectives, written into the record (السجل) by the very action that
  // achieves them. OPTIONAL and absent until the first milestone, so a
  // kingdom that has earned none stays byte-identical (soak law).
  chronicle?: ChronicleEntry[];
  /** V3.53 bridges over sea cells; absent until first built (flag law). */
  bridges?: Bridge[];
  villagesJoined: number;
  lastJoinedVillageCubeId: number | null;
  lastJoinedVillageSeq: number;
  // Milestone alerts shown as clickable buttons (never auto-opening modals)
  level2UnlockedNotice: boolean;
  level2CompletedNotice: boolean;
  level2CompletedShown: boolean;
  // Decision 136: the level-2 materials grant record + its «إشعارات»
  // system notice. BOTH absent until the grant is credited, so an
  // untouched (genesis / level-1) kingdom stays byte-identical.
  level2Grant?: Level2GrantRecord;
  systemNotices?: SystemNoticeRecord[];
  // Transient (never persisted): the last «فحص» claim-check outcome,
  // for the notice's button to report («تم الاستلام» etc.).
  level2GrantCheckResult?: Level2GrantCheckResult;
  muted: boolean;
  lastSavedAt: number;
  /** V3.93 post-absence defection shield: daily satisfaction shrink
   * may not carry population below this floor until this day, giving
   * the returned king a declared grace period to repair causes. */
  trustedSavedAt?: number;
  /** V3.279: the player forfeited an untrusted absence while no
   * trusted timestamp was available. The old anchor is inert until
   * the first later trusted sample establishes a new one; nothing
   * before that sample may ever settle. */
  absenceForfeitPendingAnchor?: boolean;
  absenceShieldFloor?: number;
  absenceShieldUntilDay?: number;
  toasts: ToastItem[];
  pendingAudioCue: { id: number; cue: AudioCue } | null;
  // Prompt 2 Economic Spine fields
  citizenWealth: number;
  arrears: number;
  lastPayroll: PayrollRecord | null;
  // Wage system (owner 2026-11-30; board repair V1): the king's
  // cadence choice. 'monthly' — the full month's wage + the 25%
  // monthly-system premium (علاوة النظام الشهري) paid IN ADVANCE at
  // the month's start, so citizens can eat, buy and dress from day
  // one; 'daily' — 100% of the wage paid day by day in exact silver
  // (wageSettlement.ts). A new reign starts on 'daily' (the cheaper
  // pre-choice default); at the first month boundary the advisor
  // presents the choice with the player's own crew numbers, and the
  // 3-month lock runs from the choice / from the boundary at which
  // a switch takes effect.
  salarySystem: SalarySystemState;
  // S1 — King's Currency with two funds (kingsCoin.ts). Genesis:
  // locked and zeroed; unlocks when the village stands (level 2).
  kingsCoin: KingsCoinState;
  /** V3.167 Ahmed open daily/weekly/monthly goals; absent on old saves. */
  openGoals?: import('./openGoals').OpenGoalsState;
  // Wage floor: the royal minimum wage (gold/month), LIVE from
  // genesis at GENESIS_MINIMUM_WAGE_GOLD (12 — the owner's 1,000 at
  // the current economy's measured scale; see constants.ts for the
  // redenomination condition). A decree may only RAISE it. Applied
  // to every paid worker before the cadence premium.
  minimumWageGold: number;
  // Silver-price correction (2026-12-08): neighboring shadow-kingdom
  // demand book + wage-indexation memory. Optional so older saves
  // hydrate with a fresh book (birth endowment, named in the ledger
  // of the world — never silently minted into the player's purse).
  worldDemand?: WorldDemandState;
  wageIndex?: WageIndexState;
  kingdomPath?: KingdomPathState;
  /** V3.89 gradual defection book (defection.ts); absent until the first monthly assessment. */
  defection?: import('./defection').DefectionBook;
  // Economy Runtime Bridge v1 Shadow (optional; absent until the
  // first 12-month offline crossing, so younger saves are unchanged).
  economyShadow?: EconomyShadowState;
  // Board repair V1: the treasury's silver purse (0-99) — the
  // fractional half of the treasury account under silver-exact wage
  // settlement. Treasury value = gold x 100 + treasurySilver,
  // always; settlements move value, never mint or burn it.
  treasurySilver: number;
  dailyShopGold: number;
  inflationIndex: number;
  ledger: LedgerEntry[];
  lastInflationWarnMonth: number;
  // Prompt 3 Citizen Lifecycle & Palace Offices fields
  citizens: Citizen[];
  nextCitizenId: number;
  totalMonths: number;
  officeFaxes: OfficeFax[];
  policeRecords: PoliceRecord[];
  // Prompt 4 Private Sector fields
  lastMonthStats: LastMonthStats;
  monthlyBusinessTax: number;
  landRequests: LandRequest[];
  /** V3.75 investment finance contracts; absent until first financing. */
  investmentContracts?: InvestmentContract[];
  /** V3.99 interdependence contracts; absent until first promise. */
  supplyContracts?: SupplyContract[];
  /** V3.193 material buy/alliance requests; absent until first. */
  materialRequests?: MaterialRequest[];
  privateAds: PrivateAd[];
  lastSpentMonth: number;
  // Prompt 5 Bank & Palace of the People fields
  palaceOfPeople: PalaceOfPeople;
  bankTrust: number;
  bankLoans: BankLoan[];
  peoplesBank: PeoplesBank;
  // Board queue #2: construction Istisna contract + the palace
  // valve's construction-release accounting for the current month.
  constructionIstisna: ConstructionIstisna;
  valveConstructionMonth: number;
  valveConstructionReleased: number;
  lastBankNetWorthWarnMonth?: number;
  // Prompt 6 Advisor, Tax Policy & Decree Log fields
  advisorBriefing: AdvisorBriefing | null;
  // Daily secretary (owner ruling 2026-12-06 15:25): the last 7 daily
  // briefings + the start-of-day baseline. OPTIONAL and absent on
  // fresh state — the OFF soak hashes the whole serialized state, so
  // a fresh kingdom must stay byte-identical to pre-secretary saves
  // (the flag law: serialized only once a briefing exists).
  advisorDailyBriefings?: DailyBriefing[];
  advisorDailySnapshot?: AdvisorDaySnapshot;
  taxPolicy: TaxPolicy;
  decrees: Decree[];
  // Politics substrate master flag (political-economy note §0):
  // absent/false = the substrate is fully inert — no royal acts are
  // recorded, the founding security gate and the private collection
  // gap stay at their legacy behavior, and saves stay byte-identical
  // to pre-substrate saves (the key is serialized only when true).
  politicsEnabled?: boolean;
  // Prompt 7 Provinces, Arrival Camp & Province Events
  provinces: Province[];
  camp: ArrivalCamp;
  pendingArrivals: number;
  provinceEvents: ProvinceEvent[];
  lastDefectedCubeId: number | null;
  lastDefectedSeq: number;
  // Prompt 8 Shared World optional local profile & world position (null/undefined in local mode)
  myWorldPos?: { wx: number; wy: number } | null;
  kingdomNameAr?: string;
  rulerName?: string;
  // Prompt 8 Part 3 state fields (hydrate defaults: embassyPlots [], borderOpen true)
  embassyPlots: EmbassyPlotMarker[];
  borderOpen: boolean;
  visaHistory?: VisaGrantRecord[];
  lastMarketClaimAt?: number;
  lastEmbassyPaymentAt?: number;
  lastImportedFoodUnits?: number;
  // V5 Prompt 2 Prayer state fields (hydrate defaults: [], null, {})
  prayerLog: PrayerLogEntry[];
  lastPrayerTriggerKey: string | null;
  prayerBonusPool: Record<number, number>;
  // Transient live-only prayer state (never persisted; never triggered offline)
  activePrayer: ActivePrayerSession | null;
  prayerBanner: PrayerBannerEvent | null;
  // V5 Prompt 4 Mortality & Eternal Record (hydrate default [], cap 1000)
  eternalRecord: DeceasedRecord[];
  // First-session fix S3: permanent record of citizens who emigrated
  // (hydrate default [], cap 1000 — same discipline as eternalRecord).
  departureRecord: DepartureRecord[];
  // First-session fix S8: the food-days figure the guidance last
  // printed, and the population it was computed for. The day rollover
  // re-issues the guidance when growth halves the real figure.
  lastFoodGuideDays: number;
  lastFoodGuidePopulation: number;
  lastDeathMonth?: number;
  // Graphics Round 2: named theme-package selection (presentation ONLY —
  // never read by game logic; hydrate default = base package, no overrides)
  visualSelection: import('./themePackages').VisualSelection;
  // Admin console / promo codes (2026-12-06, katib 9b): recorded-grant
  // bookkeeping. ALL optional and ABSENT until a grant is actually
  // claimed, so an untouched kingdom stays byte-identical (level2Grant
  // precedent). claimedGrantIds is the reducer-side replay guard: a
  // grant id applies at most once, ever.
  claimedGrantIds?: string[];
  /** Recorded Diamond credit from claimed Diamond grants (no Diamond wallet exists in this tree). */
  adminDiamondCredit?: number;
  /** V3.1415 tutorial steps whose light gold grant was claimed
   *  by the player's press; restart/reload never re-grants. */
  tutorialClaimed?: string[];
  /** V3.1247 paid smart advisor: 5 gold/month, stoppable.
   *  V3.1450: persisted, so a reload never re-charges the
   *  month already paid. */
  advisorHelp?: { enabled: boolean; paidMonth: number };
  /** Epoch ms at which a promo-granted PRO lapses; absent = no promo PRO. */
  promoProExpiresAt?: number | null;
  /** Permanent grant-delivered PRO (no lapse). Distinct from absent:
      promoProExpiresAt=null alone must never mean permanent. */
  promoProPermanent?: boolean;
  /** Last developer promo-PRO revocation timestamp applied locally (once per timestamp). */
  promoProRevokedAppliedAt?: number;
  /** Temporary skin grants: package + lapse instant (null = permanent record kept for audit). */
  promoSkinGrants?: Array<{
    packageId: import('./themePackages').PackageId;
    expiresAt: number | null;
  }>;
  // V5 Prompt 7 Production Chains 1: per-building stores + physical transport
  chains: ChainState;
  // V5 Prompt 10 (E3): named population causes per month, newest last,
  // capped at 24 months (family.ts). Hydrate default [].
  populationLedger: PopulationMonthCauses[];
  // V5 Prompt 11: settled estates (cap 200), the cemetery's graves, and
  // minor heirs' inheritance trusts held in palace custody (heirId ->
  // gold; the gold itself stays inside palaceOfPeople.heldEstates and is
  // NEVER part of the minor's spendable wealth). Hydrate defaults:
  // [], { graves: [] }, {}.
  estates: EstateRecord[];
  cemetery: CemeteryState;
  inheritanceTrusts: Record<number, number>;
  // Chain Step 3 (B29): minor heirs' trusts denominated EXACTLY in
  // silver (heirId -> silver). This is the canonical store from B29
  // on; the legacy gold `inheritanceTrusts` above is folded into it
  // once at hydrate (x 100) and kept at {} afterwards. The value
  // stays inside palace custody (heldEstates x 100 + palace silver)
  // and is NEVER part of the minor's spendable wealth.
  inheritanceTrustsSilver: Record<number, number>;
  // Chain Step 3 (B29): the fractional-ownership ledger for
  // indivisible estate assets, and the standing share-sale offers
  // (shuf'a window enforced by the engine). Hydrate defaults [], [].
  assetShares: AssetShareRecord[];
  shareOffers: ShareOffer[];
  // Chain Step 3 (Step-5 hooks 1+3): the decision log (bounded ring,
  // written only via priors.appendDecisionLog) and the kingdom
  // culture vector + its evidence ledger (descriptive only — no
  // decision system reads them in this step). Hydrate defaults:
  // [], {}, { checkpoint: {}, entries: [] }.
  decisionLog: DecisionRecord[];
  /** V3.405 owner: real hotel guests recorded when a stay is paid. */
  hotelGuests?: HotelGuestRecord[];
  cultureVector: CultureVector;
  cultureLedger: CultureEvidenceLedger;
  // Chain Step 5 (D2/D1): the citizen-learning wiring switch. ABSENT
  // = OFF = the pre-wiring game bit-for-bit (the Instinct flag law:
  // off flags are absent from state, never false). When true, the
  // monthly learning fold runs and learned priors may reorder the
  // leisure dining choice (modelWiring.ts). Hydrate default: absent.
  citizenLearningEnabled?: boolean;
  // NoorBrain link study S1: the movement-layer wiring switch.
  // ABSENT = OFF (the flag law: off flags are absent from state,
  // never false). When true, live systems may consume the
  // movementView seam (S2+). Hydrate default: absent.
  movementLayerEnabled?: boolean;
  // Scenario S2: the mission-engine wiring switch. ABSENT = OFF
  // (the flag law). When true, the Mission Fund book is kept and
  // the five chapter-one missions are observed from real state
  // (scenarioMissions.ts). Hydrate default: absent.
  scenarioEnabled?: boolean;
  // Scenario S2: the fund book + mission progress. Present only
  // when scenarioEnabled is on; absent otherwise, so OFF saves
  // stay byte-identical. Hydrate default: absent.
  scenario?: ScenarioState;
  // Chain Step 3, element 7 (Mizan م7): the last monthly balance
  // snapshots (bounded ring, newest last) the read-only failure
  // detectors read. DESCRIPTIVE ONLY — no decision system may read
  // them (the م5 fs-scan rule covers this field too). Hydrate
  // default: [] (detectors stay silent until two snapshots exist).
  mizanSnapshots: MizanMonthSnapshot[];
  // Mizan م4: the wage-pressure market state (factors + ratio rings).
  // Evolved once per month boundary inside runMonthlyProcessor from
  // the labour market's real counts; read by the wage settlement,
  // the private ad sync, the payroll projection and the living
  // allowance's income measurement. Hydrate default: empty maps
  // (every factor 1 — the pre-م4 game, exactly).
  wagePressure: WagePressureState;
  // V5 Prompt 12: clinic medicine stock + per-clinic monthly truth.
  // Hydrate default: empty stock (clinics restock on the next month).
  health: HealthState;
  // Mega-audit Tier 3 (E5): world-market escrow — stock deducted from
  // the warehouse by RESERVE_MARKET_LISTING and held against open
  // listings. RETURN_MARKET_STOCK may return at most what escrow
  // holds; before this field the reducer paid out payload quantities
  // with no local proof (100,000 fish from nothing). Hydrate default {}.
  reservedByResource: Partial<Record<TradedResourceKey, number>>;
  // V3.93: permanent market receipt ids already applied locally —
  // the exactly-once guard for buy/collect/deposit/reserve/return.
  // Bounded ring (last 300); the server receipt + aggregated ledger
  // remain the permanent record beyond the ring.
  appliedMarketReceiptIds: string[];
}

export interface PersistedSaveData {
  version: 1 | 2 | 3;
  cubes: Cube[];
  warehouse: Warehouse;
  gold: number;
  population: number;
  satisfaction: number;
  reputation: number;
  hungerFlag: boolean;
  day: number;
  tickInDay: number;
  clock?: GameClock;
  prices: PriceMap;
  previousPrices: PriceMap;
  dailyBought: TradeVolumeMap;
  dailySold: TradeVolumeMap;
  livePressure?: Partial<Record<TradedResourceKey, number>>;
  liveInstantToday?: { bought: TradeVolumeMap; sold: TradeVolumeMap };
  /** Houses unification: instant receipt book (absent on old saves). */
  bourseReceipts?: BourseReceiptBook;
  /** V3.93 material-chain batch ledger; absent on old saves. */
  materialLedger?: ProductionLedger;
  /** V3.96: persisted offline RNG state + id-counter high-water marks,
   * so split absence equals whole absence and trimmed records can
   * never cause id reuse. Absent on pre-V3.96 saves. */
  offlineRngState?: number;
  counterHighWater?: { police: number; goldLedger: number; privateAd: number };
  tickerMessage: string;
  level: 1 | 2;
  objectives: ObjectiveState[];
  personalGoal?: PersonalGoalState;
  // Event-driven registration: persisted only once a milestone exists.
  chronicle?: ChronicleEntry[];
  bridges?: Bridge[];
  villagesJoined?: number;
  // V3.459: pending milestone banners, written only while true so a
  // pressed banner stays absent (and gone) in the save.
  level2UnlockedNotice?: boolean;
  level2CompletedNotice?: boolean;
  level2CompletedShown: boolean;
  // Decision 136 (optional; written only once the grant is credited).
  level2Grant?: Level2GrantRecord;
  systemNotices?: SystemNoticeRecord[];
  muted: boolean;
  lastSavedAt: number;
  /** V3.93 external-time anchor for this save. Absent = the save
   * cannot prove when it was written and grants no absence. */
  trustedSavedAt?: number;
  /** V3.279: persisted forfeit mark — see GameState. Written only
   * while true, so ordinary saves stay byte-identical. */
  absenceForfeitPendingAnchor?: boolean;
  absenceShieldFloor?: number;
  absenceShieldUntilDay?: number;
  // Prompt 2 optional persisted fields (backward-compatible with v1/v2 saves)
  citizenWealth?: number;
  arrears?: number;
  lastPayroll?: PayrollRecord | null;
  // Tier 4 wage system (optional for pre-Tier-4 saves).
  salarySystem?: SalarySystemState;
  /** V3.1247 paid smart advisor: salary month stamp. */
  advisorHelp?: { enabled: boolean; paidMonth: number };
  /** V3.1415 tutorial steps whose light gold grant was claimed
   *  by the player's press; restart never re-grants. */
  tutorialClaimed?: string[];
  // S1 — King's Currency (optional for pre-S1 saves).
  kingsCoin?: KingsCoinState;
  openGoals?: import('./openGoals').OpenGoalsState;
  /** V3.281: recorded diamond grant balance. Written only once
   *  positive, so a diamond-free save stays byte-identical and a
   *  legacy save without it hydrates to zero. Not a wallet. */
  adminDiamondCredit?: number;
  /** V3.457: recorded-grant bookkeeping + hotel guests. Written
   *  only once non-empty, so an untouched save stays byte-identical;
   *  before this a claimed PRO grant and the hotel panel emptied on
   *  reload and the grant replay guard forgot every id. */
  claimedGrantIds?: string[];
  promoProExpiresAt?: number | null;
  promoProPermanent?: boolean;
  promoProRevokedAppliedAt?: number;
  promoSkinGrants?: Array<{
    packageId: import('./themePackages').PackageId;
    expiresAt: number | null;
  }>;
  hotelGuests?: HotelGuestRecord[];
  minimumWageGold?: number;
  worldDemand?: WorldDemandState;
  wageIndex?: WageIndexState;
  kingdomPath?: KingdomPathState;
  /** V3.89 gradual defection book (defection.ts); absent until the first monthly assessment. */
  defection?: import('./defection').DefectionBook;
  economyShadow?: EconomyShadowState;
  // Politics substrate flag (optional; written only when true, so
  // pre-substrate saves and OFF saves carry no trace of it).
  politicsEnabled?: boolean;
  // Board repair V1: treasury silver purse (optional for pre-V1 saves).
  treasurySilver?: number;
  dailyShopGold?: number;
  inflationIndex?: number;
  ledger?: LedgerEntry[];
  lastInflationWarnMonth?: number;
  // Prompt 3 optional persisted fields (backward-compatible with v1/v2 saves)
  citizens?: Citizen[];
  nextCitizenId?: number;
  totalMonths?: number;
  officeFaxes?: OfficeFax[];
  policeRecords?: PoliceRecord[];
  // Prompt 4 optional persisted fields (backward-compatible with v1/v2 saves)
  lastMonthStats?: LastMonthStats;
  monthlyBusinessTax?: number;
  landRequests?: LandRequest[];
  investmentContracts?: InvestmentContract[];
  supplyContracts?: SupplyContract[];
  materialRequests?: MaterialRequest[];
  privateAds?: PrivateAd[];
  lastSpentMonth?: number;
  // Prompt 5 optional persisted fields
  palaceOfPeople?: PalaceOfPeople;
  bankTrust?: number;
  bankLoans?: BankLoan[];
  peoplesBank?: PeoplesBank;
  // Board queue #2 (optional for pre-queue-#2 saves).
  constructionIstisna?: ConstructionIstisna;
  valveConstructionMonth?: number;
  valveConstructionReleased?: number;
  lastBankNetWorthWarnMonth?: number;
  // Prompt 6 optional persisted fields
  advisorBriefing?: AdvisorBriefing | null;
  // Daily secretary: optional on old saves (their first briefing
  // skips the diff lines; nothing is invented for the missing days).
  advisorDailyBriefings?: DailyBriefing[];
  advisorDailySnapshot?: AdvisorDaySnapshot;
  taxPolicy?: TaxPolicy;
  decrees?: Decree[];
  // Prompt 7 optional persisted fields (provinces themselves are NEVER persisted; always recomputed on load)
  camp?: ArrivalCamp;
  pendingArrivals?: number;
  provinceEvents?: ProvinceEvent[];
  // Prompt 8 optional persisted world spawn position & profile names
  myWorldPos?: { wx: number; wy: number } | null;
  kingdomNameAr?: string;
  rulerName?: string;
  embassyPlots?: EmbassyPlotMarker[];
  borderOpen?: boolean;
  visaHistory?: VisaGrantRecord[];
  lastMarketClaimAt?: number;
  lastEmbassyPaymentAt?: number;
  /** V3.460: pending citizen food-import units, written only while
   *  positive beside the importSink that paid toward them. */
  lastImportedFoodUnits?: number;
  // V5 Prompt 2 optional persisted prayer fields
  prayerLog?: PrayerLogEntry[];
  lastPrayerTriggerKey?: string | null;
  prayerBonusPool?: Record<number, number>;
  /** V3.461: pending prayer session, written only while unlogged
   *  with attendees — its trigger key already fired and saved. */
  activePrayer?: ActivePrayerSession;
  // V5 Prompt 4 optional persisted eternal record
  eternalRecord?: DeceasedRecord[];
  // First-session fix S3/S8 optional persisted fields
  departureRecord?: DepartureRecord[];
  lastFoodGuideDays?: number;
  lastFoodGuidePopulation?: number;
  lastDeathMonth?: number;
  // Graphics Round 2 optional persisted theme-package selection
  visualSelection?: import('./themePackages').VisualSelection;
  // V5 Prompt 7 optional persisted production-chain state
  chains?: ChainState;
  // V5 Prompt 10 optional persisted population-cause ledger
  populationLedger?: PopulationMonthCauses[];
  // V5 Prompt 11 optional persisted inheritance & cemetery state
  estates?: EstateRecord[];
  cemetery?: CemeteryState;
  inheritanceTrusts?: Record<number, number>;
  // Chain Step 3 (B29) optional persisted faraid state
  inheritanceTrustsSilver?: Record<number, number>;
  assetShares?: AssetShareRecord[];
  shareOffers?: ShareOffer[];
  // Chain Step 3 (Step-5 hooks) optional persisted hook state
  decisionLog?: DecisionRecord[];
  cultureVector?: CultureVector;
  cultureLedger?: CultureEvidenceLedger;
  // Chain Step 5: the citizen-learning wiring switch (absent = off).
  citizenLearningEnabled?: boolean;
  // NoorBrain link study S1: the movement-layer wiring switch (absent = off).
  movementLayerEnabled?: boolean;
  // Scenario S2: the mission-engine wiring switch (absent = off).
  scenarioEnabled?: boolean;
  // Scenario S2: the fund book + mission progress (absent = off).
  scenario?: ScenarioState;
  // Chain Step 3, element 7 (Mizan م7) optional persisted snapshots
  mizanSnapshots?: MizanMonthSnapshot[];
  // Mizan م4 optional persisted wage-pressure state (absent on
  // pre-م4 saves: every factor then reads as exactly 1).
  wagePressure?: WagePressureState;
  // V5 Prompt 12 optional persisted health state (clinic medicine stock)
  health?: HealthState;
  // Mega-audit Tier 3 (E5) optional persisted market escrow
  reservedByResource?: Partial<Record<TradedResourceKey, number>>;
  // V3.93 optional persisted exactly-once market receipt ring
  appliedMarketReceiptIds?: string[];
  // Mega-audit Tier 6 (F5) optional persisted bourse memory
  priceHistory?: BourseHistoryMap;
  stockHistory?: BourseHistoryMap;
  // «السوق يعضّ بالدفتر» optional persisted market-bites state
  soldHistory?: BourseHistoryMap;
  bourseCoverDays?: Partial<Record<TradedResourceKey, number>>;
  marketStory?: MarketStoryEntry[];
  // Mega-audit Tier 3 anti-cheat: HMAC stamp over the canonical save
  // (saveIntegrity.ts). Absent on pre-Tier-3 saves (accepted once as
  // legacy and restamped); a present-but-mismatching stamp = tampered.
  integrity?: string;
}

export interface StaffingStatus {
  totalWorkersNeeded: number;
  totalWorkersEmployed: number;
  staffedSlots: Set<string>;
  /** V3.422 partial crew per slot key: seated+paid, production still
   * requires the full crew in staffedSlots. */
  partialSlots?: Map<string, number>;
}
