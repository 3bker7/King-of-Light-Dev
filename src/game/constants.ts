import type {
  Cube,
  FoodResourceKey,
  PriceMap,
  ResourceKey,
  ThemeCategory,
  ThemeDefinition,
  ThemeId,
  TradedResourceKey,
  TradeVolumeMap,
  Warehouse,
} from './types';

// Grid and world geometry
export const GRID_SIZE = 12;
export const TOTAL_CUBES = GRID_SIZE * GRID_SIZE;
export const START_OWNED_MIN_ROW = 9;
export const START_OWNED_MIN_COL = 9;
export const STARTING_PALACE_ROW = 10;
export const STARTING_PALACE_COL = 10;
export const STARTING_HOUSES_ROW = 10;
export const STARTING_HOUSES_COL = 11;
// World-placement fix (2026-12-05), RELOCATED by the coordinator's
// ruling (owner decision 124, 2026-12-05 22:44): ready buildings are
// placed BY SUITABILITY, never hard-coded to one fixed cube. The store
// originally stood at (11,11) / cube 143 — the founding house's southern
// neighbour, the cube its doorstep approach and its children's dwell
// ring live on. Measured on the adopted tree (fix round 1), the shop
// there collapsed the house slot-0 dwell ring from 7/12 lawful points
// to 2/12 (children stacked at the door again) and strangled the house
// door's route network (a sea/full building was refused on 5 of the 6
// remaining owned genesis cubes). Fix round 2 audited EVERY owned
// genesis cube against the properties below (probe evidence:
// linker-world-placement-2026-12-06/fix). Cube 142 — the round-1
// report's candidate — FAILED its own doorstep audit: it is the
// PALACE's doorstep-approach cube, so the shop there displaced the
// palace doorstep to the palace's east side, degraded the house→palace
// walking lanes (one lane could no longer offset, the other crossed a
// building footprint) and broke the C2 layout's baseline behaviour.
// Cubes 119/129/141 each stranded a door in a baseline-tolerated
// layout; 143 is the original defect.
//
// Cube 118 — (9,10), directly north of the palace — is the site that
// passes every property:
//   · owned at genesis, empty, non-rocky;
//   · lawful for a full building under the free-space clearance law
//     (validatePlacementClearance: ok — its own door reachable, no
//     existing door sealed);
//   · outside every doorstep-approach and dwell ring: the palace and
//     founding-house doorsteps keep their exact baseline anchors, and
//     the house dwell ring stays at the baseline 7/12 lawful
//     candidates on BOTH slots with the shop standing here;
//   · door-network reachability preserved: auditDoorReachability names
//     zero unreachable doors at genesis, the C2/A6 citizen-life layouts
//     behave exactly as on the shop-less baseline, and the house→palace
//     street route keeps its baseline geometry (5 waypoints, both
//     lanes offsetting cleanly).
// Its one honest cost, recorded rather than hidden: with the shop
// consuming the owned block's north bridge cell, cube 143 becomes the
// last walking bridge to the house/shop doors — so the clearance law
// refuses a sea or a full building there (since the 2026-12-07 farm
// law, a farm there is refused too: fields are not transit). Every
// other remaining owned cube (119/129/
// 141/142) accepts sea and full buildings exactly as on baseline.
// The world-placement suite pins these properties, so the choice stays
// auditable: if genesis ever changes, the suite re-audits the site.
export const STARTING_SHOP_ROW = 9;
export const STARTING_SHOP_COL = 10;
// Signal tower site (2026-12-09), chosen BY MEASUREMENT like the shop:
// cube 119 (9,11) is owned at genesis, empty, non-rocky and diagonally
// beside the palace (Chebyshev distance 1, the shop audit's own
// definition of beside). The orthogonal west cube 129 was measured to
// strangle the first farm+sea pair (only cube 119 stayed lawful for
// either), and the south cube 142 is the palace doorstep-approach cube
// the shop audit already rejected. With the tower at 119, farm and sea
// both stay lawful on 129/141/142 and no door is unreachable.
export const STARTING_SIGNAL_ROW = 9;
export const STARTING_SIGNAL_COL = 11;
// V3.60 (owner: «ليه مفيش مسجد مش ده مبني جاهز»): the mosque is a
// ready founding building like palace/shop/tower. Measured: every
// empty cube inside the 3x3 owned block kills the first farm+sea
// pair (clearance law), so the mosque stands on its own founding
// plot at (8,11), north of the signal tower — doors reachable and
// farm+sea stay lawful on 129/141/142 exactly as before.
export const STARTING_MOSQUE_ROW = 8;
export const STARTING_MOSQUE_COL = 11;
// AUD-21 founding viability (2026-12-15): a new kingdom must be able
// to eat, drink, house and employ its founders on day one with no
// player intervention. Measured before the fix: satisfaction 1,
// food/water needs 0 (warehouse stock with no real source), seeded
// households 3+ homeless, zero employed at genesis, and 1-2 citizens
// emigrated at the first day rollover in every seed probed. The
// founding farm / food shop / second houses / well stand on the
// remaining owned genesis cubes; cube 143 (11,11) stays empty as the
// walking bridge. Door audit on this layout: 11 doors, 0 unreachable.
export const STARTING_FARM_ROW = 9;
export const STARTING_FARM_COL = 9;
export const STARTING_FOOD_SHOP_ROW = 10;
export const STARTING_FOOD_SHOP_COL = 9;
export const STARTING_FOUNDING_HOUSES2_ROW = 11;
export const STARTING_FOUNDING_HOUSES2_COL = 9;
export const STARTING_WELL_ROW = 11;
export const STARTING_WELL_COL = 10;
// AUD-21 founding employment (2026-12-15): the V3.240 layout seated
// only 5 founders (palace guard 2 + farm 2 + food shop 1) while
// every founding population carries 6-10 work-eligible citizens
// (age >= 18 with a filed CV; measured max 10 across seeds
// 1..5000, classic 6), so eligible founders always started
// jobless. Five more REAL seats stand at genesis, exactly enough
// for the measured maximum and no surplus: a complete level-1
// bread chain that runs from the starting stores (seeds + water
// -> wheat farm 2 -> mill 1 -> bakery 1 -> bread for the shops)
// plus a second broker shop 1. The wheat farm and mill stand on
// their own founding plots west of the owned block (the mosque
// precedent); the bakery (half) shares the well cube and the
// second shop (half) shares the signal-tower cube. This layout
// was the only ring placement whose door audit stays clean:
// 15 doors, 0 unreachable, cube 143 still the empty bridge.
export const STARTING_WHEAT_FARM_ROW = 11;
export const STARTING_WHEAT_FARM_COL = 8;
export const STARTING_MILL_ROW = 10;
export const STARTING_MILL_COL = 8;

// Expansion & Distance Pricing (WP3)
export const CUBE_PURCHASE_BASE_COST = 30;
export const CUBE_DISTANCE_PRICE_STEP = 0.15;
export const CUBE_PRICE_ROUND_STEP = 5;

// Independent Villages (WP3)
export const VILLAGE_JOIN_MIN_REPUTATION = 55;
export const VILLAGE_JOIN_REQUIRED_DAYS = 2;
export const VILLAGE_NAMES = [
  'الواحة',
  'النخيل',
  'الرمال',
  'العين',
  'الغدير',
  'الصفا',
];

// Time and persistence
export const TICK_MS = 1000;
export const TICKS_PER_DAY = 3600; // 1 real hour = 1 game day (24 game-seconds per 1s tick)
export const SAVE_KEY = 'noor-alshaab-save-v1';
export const GOLDEN_SAVE_KEY = 'noor-alshaab-golden-save-v1';
export const TUTORIAL_STORAGE_KEY = 'noor:tutorial:v1';
/** V3.2538: tutorial progress is per identity — 'guest' or
 *  'uid:<uid>' — so one account's progress/skip-all never
 *  crosses to another identity on the same browser. The v1
 *  key above is legacy-migration only. */
export function tutorialStorageKey(identity: string): string {
  return `noor:tutorial:v2:${encodeURIComponent(identity)}`;
}
export const SAVE_VERSION = 3;
export const SAVE_THROTTLE_MS = 2000;
export const MAX_OFFLINE_GAME_DAYS = 90;
export const MAX_OFFLINE_SECONDS = MAX_OFFLINE_GAME_DAYS * TICKS_PER_DAY; // 90 game days cap (324,000 real seconds = 90 real hours)
export const AWAY_MODAL_MIN_SECONDS = 60;
/** @deprecated V3.93: absence population is no longer compressed by
 * a flat ±6 clamp; daily growth/shrink runs chronologically under
 * the declared defection shield in save.ts. Kept for old imports. */
export const MAX_OFFLINE_POP_DELTA = 6;
export const READY_PULSE_WINDOW_SECONDS = 5;
// V3.93: production runs for the WHOLE externally-bounded absence,
// exactly as it would live, up to the one declared 90-game-day cap.
// The old 12-real-hour maintenance window silently stopped every
// producer while daily/monthly settlements kept running — a
// different equation from live play, now abolished.
export const OFFLINE_PRODUCTION_WINDOW_SECONDS = MAX_OFFLINE_SECONDS;

// Board queue #2 — construction funding (صمام البناء + استصناع البناء).
// The palace release valve may fund CONSTRUCTION only down to this
// reserve: the founding palace endowment is 1,000 and a full month of
// wages + upkeep at the current wage scale runs well under 500 in
// every measured sim, so 500 kept back means the payroll valve can
// always do its original job first — payroll/upkeep keep priority
// over construction by construction of the reserve, not by promise.
export const PALACE_CONSTRUCTION_RESERVE = 500;
// Per-month cap on valve-funded construction release: a palace
// holding ~3,600 cannot drain into a building spree in one month;
// at theme costs of 20–300 this still funds several builds a month.
export const VALVE_CONSTRUCTION_MONTHLY_CAP = 600;
// استصناع البناء (construction ISTISNA' — no riba, by the
// owner's binding order and the sheikh's ruling, audit 2026-11-30
// item 4): the bank commissions the building, bears its delivery
// risk, owns it at delivery, and sells it to the king at a deferred
// price = manufacturing cost + a profit margin whose AMOUNT is
// known at contract. The margin rate is the pricing rule — priced
// off the bourse's own inflation basket: 4% at basket par (index
// 100), ±2 points per 10 basket points, bounded [2%, 12%] — and the
// margin amount it produces is recorded in the contract at the
// build. The price NEVER grows with delay; it is frozen.
export const ISTISNA_MARGIN_BASE = 0.04;
export const ISTISNA_MARGIN_MIN = 0.02;
export const ISTISNA_MARGIN_MAX = 0.12;
export const ISTISNA_MARGIN_PER_BASKET_POINT = 0.002;
// Repayment schedule length (months) from the first financed build
// of a contract — mirrors the bank-loan installment convention.
export const ISTISNA_TERM_MONTHS = 6;
// Commissioning capacity: at most this multiple of one month's recorded
// treasury inflows (lastMonthStats), and never below this floor so a
// young kingdom can commission a first building — always also bounded
// by the bank's real holdings above its reserve floor.
export const ISTISNA_INCOME_MULTIPLE = 2;
export const ISTISNA_LIMIT_FLOOR = 200;
// Consecutive missed installments before new istisna contracts freeze.
export const ISTISNA_FREEZE_MISSES = 2;
// Hard plausibility ceiling for one contract's money fields at
// hydrate (the bank itself starts at 5,000 and world gold is
// conserved; a contract beyond this is a forgery by construction).
export const ISTISNA_FIELD_CAP = 10_000_000;

// ---------------------------------------------------------------------------
// Istisna' ELIGIBILITY GATE (owner decision 2026-11-30, binding):
// the facility is NOT easy money — the bank does not enter
// everything, and the king never reads it as free gold. Six
// conditions, each computed from real kingdom state, checked before
// ANY draw (see evaluateIstisnaEligibility in construction.ts):
//   1. Self-contribution first: the king's own money (treasury +
//      palace valve — both his, never the bank's) covers at least
//      this percent of the build cost; the bank commissions at
//      most the rest. 25% against theme costs of 20–300 gold: a
//      real share (5–75 gold on one building) that a functioning
//      kingdom can raise, never a token 1-gold fig leaf.
//   2. Clean record: no outstanding wage arrears, no overdue
//      istisna' installment, no frozen unsettled contract.
//   3. Proven coverage: last month's recorded income must cover
//      the resulting monthly installment ISTISNA_COVERAGE_MULTIPLE
//      times over (1.5x — the kingdom keeps a third of its income
//      free after the installment; at the measured income scale
//      this admits small first contracts and refuses fantasies).
//   4. Real need or a productive asset: subsistence buildings
//      (food/water/housing/health) and income-producing assets
//      only — never decoration or luxury (construction.ts lists).
//   5. Graduated ceiling by the king's record: the total principal
//      under contract may not exceed the cap for his count of
//      fully settled contracts (ISTISNA_TIER_CAPS_GOLD); beyond
//      the last step only the bank-holdings/income formula binds.
//      Steps are ~2.5x: one settled 200 contract earns real trust,
//      four settled contracts earn an open (formula-bound) line.
//   6. Collateral for large facilities: a contract whose principal
//      would exceed ISTISNA_COLLATERAL_THRESHOLD_GOLD (500 — above
//      the dearest single building, 300) must pledge an existing
//      asset whose market value covers at least
//      ISTISNA_COLLATERAL_COVER_PERCENT of the principal; on
//      default the sheikh's rule applies: the pledge is sold at
//      market price, the bank takes only what it is owed, and the
//      SURPLUS returns to the king.
export const ISTISNA_SELF_CONTRIBUTION_PERCENT = 25;
export const ISTISNA_COVERAGE_MULTIPLE = 1.5;
export const ISTISNA_TIER_CAPS_GOLD: readonly number[] = [200, 500, 1200, 3000];
export const ISTISNA_COLLATERAL_THRESHOLD_GOLD = 500;
export const ISTISNA_COLLATERAL_COVER_PERCENT = 25;
/** Cube collateral marker for an istisna' pledge (bank loans use loan ids). */
export const ISTISNA_COLLATERAL_ID = 'istisna-construction';

// Mega-audit Tier 3 (EXPLOITS): hard plausibility ceilings applied at
// every trust boundary (hydrate, offline restore, cloud-sync actions).
// Gold is conserved by the engine and starts at 6,500 world-wide; no
// honest account, stock or citizen can approach these bounds — they
// exist so a forged save or payload can never inject unbounded value.
// A determined editor of a local save is ultimately stopped by the
// save-integrity stamp (saveIntegrity.ts), not by these caps alone.
export const MAX_GOLD = 2_147_483_647; // 2^31 - 1, per gold account
export const MAX_WAREHOUSE_STOCK = 1_000_000; // per resource
export const MAX_CITIZEN_WEALTH = 10_000_000; // per citizen
export const MAX_VISA_CARRIED_WEALTH = 100_000; // per travelling citizen
export const MAX_VISA_ARRIVALS_PER_ACTION = 30; // net layer fetches <= 25
export const MAX_CLOUD_CLAIM_PER_COLLECT = 1_000_000; // matches the Firestore marketClaims bound
/** Shared-market claims settle in SILVER (currencyVersion 2): the same
 *  ceiling expressed in silver, so migration never shrinks a balance. */
export const MAX_CLOUD_CLAIM_SILVER_PER_COLLECT = 100_000_000;
export const MAX_PLAUSIBLE_TOTAL_MONTHS = 12_000; // 1,000 game years — beyond any honest reign
export const MAX_GRAVE_VISITS = 1_000_000;

// New game starting resources
// Mega-audit Tier 4 (D1) + owner update 2026-11-30: the founding
// endowment must let a new king LEARN before it lets him starve.
// Gold 500 -> 1,500 (owner: enough to move and show his thinking),
// then halved to 750 (close-visual balance, 2026-12-09): at 1,500 the
// dearest building (300) was 20% of the treasury and the essential
// first bundle (farm 30 + well 20 + house 25 + sea 40 = 115) under
// 8%, so no early cost was a real decision. At 750 the bundle is
// 15%, a cemetery 16%, the dearest building 40% — costs bite — while
// 750 still funds ~6 essential bundles (mistakes included) and the
// 10-day food/water buffer below is untouched, so session one stays
// easy. Seeded band recentres to 600-900 (same ±20% luck).
// Crops 20 -> 100 = exactly 10 days of food for 10 citizens at
// FOOD_PER_PERSON_PER_DAY 1 — consumption pressure returns ~day 10,
// it is not abolished. Water 10 -> 50 = 10 days at the founding
// consumption of 5/day (measured: 30 still ran dry on day 7 once
// grace-period growth raised consumption, re-creating a cliff in
// the second resource — both buffers now span the same window, and
// the decline into shortage is a multi-day slope, not a step).
// All three are ENDOWMENTS recorded in the opening ledger
// (createOpeningEndowmentLedger), never recurring gifts.
export const STARTING_GOLD = 750;
export const STARTING_CROPS = 100;
export const STARTING_WATER = 50;
export const STARTING_POPULATION = 10;
export const STARTING_REPUTATION = 50;
export const STARTING_DAY = 1;

// Adjacency & Aura bonuses
export const SEA_ADJACENCY_BONUS_STEP = 0.25;
export const SEA_ADJACENCY_BONUS_MAX = 1.0;
// Mega-audit Tier 5 (A3): the old WAREHOUSE_AURA_RANGE /
// WAREHOUSE_GOLD_BONUS constants were deleted — no code ever read them,
// and the warehouse building's real effect is storage capacity
// (getStorageCapacityPerGood below), which its summary now states.
export const GRAND_MARKET_AURA_RANGE = 3;
export const GRAND_MARKET_SHOP_BONUS = 0.5;
export const GRAND_MARKET_SELL_BONUS = 0.1;
export const TRADE_OFFICE_BUY_DISCOUNT = 0.05;
export const SCHOOL_REPUTATION_MULTIPLIER = 1.5;

// People, Needs, Satisfaction, Reputation
export const HOUSE_CAPACITY = 5;
export const FOOD_PER_PERSON_PER_DAY = 1;
export const PEOPLE_PER_WATER_PER_DAY = 2;

export const WEIGHT_FOOD = 0.45;
export const WEIGHT_WATER = 0.20;
export const WEIGHT_HOUSING = 0.20;
export const WEIGHT_ENTERTAINMENT = 0.15;

// Exact Phase 2 Entertainment Formula (WP4)
export const ENTERTAINMENT_SEA_BONUS = 25;
export const ENTERTAINMENT_SHOP_OR_MARKET_BONUS = 15;
export const ENTERTAINMENT_THEATER_BONUS = 30;
export const ENTERTAINMENT_MOSQUE_BONUS = 30;
export const ENTERTAINMENT_VARIETY_BONUS = 15;
export const ENTERTAINMENT_CAFE_BONUS = 10;
export const ENTERTAINMENT_RESTAURANT_BONUS = 15;
export const ENTERTAINMENT_VARIETY_MIN_TYPES = 2;

export const HUNGER_SATISFACTION_CAP = 30;
// Mega-audit Tier 2 (S3): the old ARREARS_SATISFACTION_CAP = 50 was a
// binary cliff — ANY arrears > 0 flattened satisfaction to exactly 50,
// and since every mature kingdom carries some arrears, satisfaction
// pinned at 50 under all five opposite king personas (the audit's
// single biggest similarity driver). Arrears now cost a PROPORTIONAL
// penalty: ARREARS_PENALTY_PER_CAPITA points per gold of arrears per
// citizen, bounded by ARREARS_PENALTY_MAX. A kingdom a few gold behind
// barely feels it; a kingdom drowning in unpaid wages loses up to 30.
export const ARREARS_PENALTY_PER_CAPITA = 8;
export const ARREARS_PENALTY_MAX = 30;

export const GROWTH_SATISFACTION_MIN = 60;
export const SHRINK_SATISFACTION_BELOW = 35;
export const POPULATION_CHANGE_STEP = 2;
export const LEVEL_1_POPULATION_FLOOR = 5;
/** V3.330: street/work citizen figures drawn at once (peopleAgents).
 *  Camp residents get their own figures and the advisor figure is
 *  not a citizen; neither is inside this cap. One source so the
 *  population panel can declare the exact limit the renderer uses. */
export const MAX_VISIBLE_CITIZEN_FIGURES = 36;
export const REPUTATION_DRIFT_FACTOR = 0.1;

// Bourse (Market) Base Buy Prices - SILVER per unit (owner ruling 2026-12-08).
// Character-used goods START inside 1..20 silver — that is a starting
// range, NOT a cap: supply/demand may carry any price beyond 20 silver.
// GoldOre/gem/jewelry are rare non-character goods starting above 20.
export const BASE_BUY_PRICES: PriceMap = {
  fish: 10,
  crops: 9,
  wheat: 9,
  flour: 14,
  fruit: 14,
  dates: 16,
  honey: 20,
  tea: 14,
  wool: 10,
  brick: 14,
  glass: 20,
  coal: 12,
  steel: 20,
  rubber: 16,
  gears: 20,
  lamb: 16,
  beef: 20,
  bread: 20,
  wood: 8,
  water: 4,
  stone: 12,
  iron: 20,
  copper: 20,
  goldOre: 60,
  gem: 120,
  tools: 20,
  jewelry: 220,
  oil: 20,
  cotton: 14,
  // Chain Step 3, chain-plan element 4 (flax): the second fiber's
  // anchor is DERIVED from its cycle speed, not invented — cotton 14 x
  // (75s / 90s) ≈ 11.7 → 12. Cheaper and faster than cotton.
  flax: 12,
  cloth: 16,
  clothes: 20,
  // Chain Step 3, chain-plan element 5 (leather → shoes): the anchors
  // are DERIVED, not invented — hide 6 (a byproduct below wood 8); leather 14
  // from tanning value; shoes 20 at the character-goods starting ceiling.
  hide: 6,
  leather: 14,
  shoes: 20,
  // V3.76 seeds: 1 wheat (9) selects into 2 seed units at the broker;
  // anchor 6 = half the wheat + sorting/storage margin.
  seeds: 6,
};

export const ALL_RESOURCES: ResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'flour',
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
  'bread',
  'wood',
  'water',
  'stone',
  'iron',
  'copper',
  'goldOre',
  'gem',
  'tools',
  'jewelry',
  'oil',
  'cotton',
  'cloth',
  'clothes',
  'flax',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // a warehouse good the tannery draws; leather and shoes ride stores
  // and legs. All three are bourse goods with anchors 3/8/16.
  'hide',
  'leather',
  'shoes',
  'seeds',
];

export const TRADED_RESOURCES: TradedResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'flour',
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
  'bread',
  'wood',
  'water',
  'stone',
  'iron',
  'copper',
  'goldOre',
  'gem',
  'tools',
  'jewelry',
  'oil',
  // Chain Step 3, chain-plan element 4 (flax): the fiber goods join
  // the daily rollover — their prices now MOVE, which is also the fix
  // for element 1's frozen outfit price (clothes was priced but never
  // rolled, and sanitizePricesOnHydrate reset it to base on every
  // load). The bank's monthly trading and the advisor's surplus check
  // iterate this same list, so they trade/advise fiber surpluses now
  // too, inside their existing caps (BANK_TRADE_UNITS 10, portfolio
  // cap 50 per resource, reserve floor 1000; surplus advice needs
  // qty ≥ 20 and price ≥ base).
  'cotton',
  'cloth',
  'clothes',
  'flax',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the leather
  // prices MOVE daily like the fiber prices (element 4) — the shoes
  // price the citizen pays is genuinely live, not frozen at its anchor.
  'hide',
  'leather',
  'shoes',
  'seeds',
];

// Food strictly counts Fish + Crops + Wheat + Fruit + Meat + Bread (Water NEVER counts as food)
export const FOOD_RESOURCES: FoodResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'fruit',
  'dates',
  'honey',
  'lamb',
  'beef',
  'bread',
];

// Shop surplus food conversion priority order
export const SHOP_FOOD_PRIORITY: TradedResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'fruit',
  'dates',
  'honey',
  'lamb',
  'beef',
];

export const SELL_PRICE_RATIO = 0.7;
export const MIN_BOURSE_PRICE = 1;
export const MAX_BOURSE_PRICE_MULTIPLIER = 3;

export const LEVEL_1_PRICE_DRIFT_RANGE = 0.07;
export const LEVEL_2_PRICE_DRIFT_RANGE = 0.15;
export const BOURSE_VOLUME_THRESHOLD = 20;
export const BOURSE_VOLUME_MODIFIER = 0.1;

// Economic Spine: Month cycle, anti-inflation price bands, inflation basket, and ledger cap
export const MONTH_DAYS = 30;
export const PRICE_BANDS = {
  level1: { lo: 0.8, hi: 1.25 },
  level2: { lo: 0.6, hi: 1.6 },
} as const;

// «السوق يعضّ بالدفتر» (board fun consultation 2026-12-01, item 12-أ):
// the bourse ceiling is elastised by REAL scarcity — Days of Cover of
// the kingdom's stock against its real daily consumption. The ceiling
// climbs from the level band's hi toward SCARCITY_MID_CEILING as cover
// falls below 2 days, and toward the hard SCARCITY_CEILING_CAP as
// cover falls below 1 day. The cap is ABSOLUTE: 2.0× the anchor, never
// more (anything above 2.0 is parked for the owner's own ruling — the
// board approved up to 2.0 only). The FLOOR never moves with scarcity:
// it stays bound to the level band exactly as before (the cost floor
// is law — no price below it except spoilage, which is not priced
// here at all).
export const SCARCITY_CEILING_CAP = 2.0;
export const SCARCITY_MID_CEILING = 1.6;
export const SCARCITY_FULL_COVER_DAYS = 2;
export const SCARCITY_CRITICAL_COVER_DAYS = 1;
export const INFLATION_BASKET_WEIGHTS: Readonly<
  Partial<Record<TradedResourceKey, number>>
> = {
  fish: 3,
  crops: 3,
  wheat: 2,
  lamb: 1,
  beef: 1,
  bread: 2,
  wood: 2,
  stone: 1,
};
export const MAX_LEDGER_ENTRIES = 80;

export const TRADE_BATCH_QUANTITIES = [1, 10] as const;

export const CATEGORY_ORDER: ThemeCategory[] = [
  'food',
  'mines',
  'industry',
  'trade',
  'welfare',
];

// Complete Phase 2 Building Catalog
export const THEMES: Record<ThemeId, ThemeDefinition> = {
  palace: {
    id: 'palace',
    category: null,
    footprint: 'full',
    cost: 0,
    cycleSeconds: null,
    // Guards-as-citizens (owner law, 2026-12-06): the palace guard is a
    // REAL post — two crew seats at the palace, filled by the labor
    // office from the registry's unemployed like every crown job, and
    // paid the palace wage (WAGE_BY_THEME.palace). Before this, the
    // palace declared workers: 0 and the visual layer invented 1-2
    // synthetic 'police' bodies with no registry citizen behind them —
    // the fake («وهمية») guard card the owner rejected. An unfilled
    // guard post now simply stands empty: no body is spawned for it.
    workers: 2,
    unlockLevel: 1,
    nonDemolishable: true,
  },
  // World-placement fix (2026-12-05): the Diamond & Designs Store's own
  // building beside the palace. Category null keeps it out of the build
  // dock (it is crown-placed at genesis like the palace); it runs no
  // production cycle, employs nobody and shelters nobody, so it is
  // inert for needs, staffing and the satisfaction anchor.
  diamond_shop: {
    id: 'diamond_shop',
    category: null,
    footprint: 'full',
    cost: 0,
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 1,
    nonDemolishable: true,
  },
  // Signal tower (owner spec 2026-12-09): free, ready at genesis beside
  // the palace, red light blinking every second, tap opens the current
  // embassies/world panel. Category null keeps it out of the build dock;
  // no production, no workers, no upkeep (crown landmark like the shop).
  signal_tower: {
    id: 'signal_tower',
    category: null,
    // Half footprint, honest to the narrow shaft: a full-footprint
    // tower anywhere in the genesis block was measured to seal the
    // diamond shop's door against the first farm (clearance law), so
    // the tower takes half a cube and leaves corridors + the other
    // half lawful.
    footprint: 'half',
    cost: 0,
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 1,
    nonDemolishable: true,
  },

  // CATEGORY A — Food & Farming
  wheat_farm: {
    id: 'wheat_farm',
    category: 'food',
    footprint: 'full',
    cost: 30,
    materialCosts: { wood: 1 },
    cycleSeconds: 90,
    outputResource: 'wheat',
    outputAmount: 3,
    inputs: [{ resource: 'water', amount: 1 }],
    workers: 2,
    unlockLevel: 1,
  },
  farm: {
    id: 'farm',
    category: 'food',
    footprint: 'full',
    cost: 30,
    materialCosts: { wood: 1 },
    cycleSeconds: 90,
    outputResource: 'crops',
    outputAmount: 3,
    inputs: [{ resource: 'water', amount: 1 }],
    workers: 2,
    unlockLevel: 1,
  },
  orchard: {
    id: 'orchard',
    category: 'food',
    footprint: 'full',
    cost: 55,
    materialCosts: { wood: 1 },
    cycleSeconds: 150,
    outputResource: 'fruit',
    outputAmount: 3,
    workers: 2,
    unlockLevel: 2,
  },
  palm_grove: {
    id: 'palm_grove', category: 'food', footprint: 'full', cost: 65,
    materialCosts: { wood: 2 }, cycleSeconds: 180, outputResource: 'dates',
    outputAmount: 3, inputs: [{ resource: 'water', amount: 1 }],
    workers: 2, unlockLevel: 2,
  },
  apiary: {
    id: 'apiary', category: 'food', footprint: 'half', cost: 60,
    materialCosts: { wood: 2 }, cycleSeconds: 180, outputResource: 'honey',
    outputAmount: 2, inputs: [{ resource: 'fruit', amount: 1 }],
    workers: 1, unlockLevel: 2,
  },
  // V3.143 tea+wool (احمد 10 chains): tea farm drinks 2 water ->
  // 3 tea/180s (cafe alternative to crops); sheep pasture eats
  // 1 crops -> 3 wool/180s (weaver third fiber). Substitutes keep
  // dependence chosen, never hostage.
  tea_farm: {
    id: 'tea_farm', category: 'food', footprint: 'full', cost: 60,
    materialCosts: { wood: 2 }, cycleSeconds: 180, outputResource: 'tea',
    outputAmount: 3, inputs: [{ resource: 'water', amount: 2 }],
    workers: 2, unlockLevel: 2,
  },
  sheep_pasture: {
    id: 'sheep_pasture', category: 'food', footprint: 'full', cost: 55,
    materialCosts: { wood: 2 }, cycleSeconds: 180, outputResource: 'wool',
    outputAmount: 3, inputs: [{ resource: 'crops', amount: 1 }],
    workers: 2, unlockLevel: 2,
  },
  // V3.144 brick+glass (احمد 10 chains): brick kiln burns
  // 2 stone + water -> 3 brick/180s; glass furnace melts
  // 1 stone + 2 wood fuel -> 2 glass/210s. Both ride carried
  // legs to broker shop/warehouse and enter house material
  // costs (citizens live in them); missing stock imports at
  // 1.25x, so housing is never hostage to either specialty.
  brick_kiln: {
    id: 'brick_kiln', category: 'industry', footprint: 'full', cost: 70,
    materialCosts: { stone: 2, wood: 1 }, cycleSeconds: 180, outputResource: 'brick',
    outputAmount: 3, inputs: [{ resource: 'stone', amount: 2 }, { resource: 'water', amount: 1 }],
    workers: 2, unlockLevel: 2,
  },
  glass_furnace: {
    id: 'glass_furnace', category: 'industry', footprint: 'full', cost: 85,
    materialCosts: { stone: 2, iron: 1 }, cycleSeconds: 210, outputResource: 'glass',
    outputAmount: 2, inputs: [{ resource: 'stone', amount: 1 }, { resource: 'wood', amount: 2 }],
    workers: 2, unlockLevel: 2,
  },
  // V3.145 coal+steel: coal mine rockyOnly 2 coal/180s (difficulty
  // 4, limited seams); steel furnace 1 iron + 1 coal -> 2 steel
  // /240s (difficulty 5). Steel feeds blacksmith (3 tools vs iron
  // 2); wood/iron tools substitute, no hostage.
  coal_mine: {
    id: 'coal_mine', category: 'mines', footprint: 'full', cost: 90,
    materialCosts: { wood: 3 }, cycleSeconds: 180, outputResource: 'coal',
    outputAmount: 2, workers: 3, unlockLevel: 2, rockyOnly: true,
  },
  steel_furnace: {
    id: 'steel_furnace', category: 'industry', footprint: 'full', cost: 110,
    materialCosts: { stone: 2, iron: 1 }, cycleSeconds: 240, outputResource: 'steel',
    outputAmount: 2, inputs: [{ resource: 'iron', amount: 1 }, { resource: 'coal', amount: 1 }],
    workers: 2, unlockLevel: 2,
  },
  // V3.146 rubber+gears closes the 10: grove 2 water -> 2 rubber
  // /240s (difficulty 4, thirsty trees); gear workshop 1 steel +
  // 1 copper -> 2 gears/240s (difficulty 5, two chains). Rubber
  // soles substitute leather in shoes; gears mechanize carpentry
  // (3 tools vs 1 wood); leather/wood/manual alternatives remain.
  rubber_grove: {
    id: 'rubber_grove', category: 'food', footprint: 'full', cost: 80,
    materialCosts: { wood: 2 }, cycleSeconds: 240, outputResource: 'rubber',
    outputAmount: 2, inputs: [{ resource: 'water', amount: 2 }],
    workers: 2, unlockLevel: 2,
  },
  gear_workshop: {
    id: 'gear_workshop', category: 'industry', footprint: 'full', cost: 120,
    materialCosts: { stone: 2, iron: 1 }, cycleSeconds: 240, outputResource: 'gears',
    outputAmount: 3, inputs: [{ resource: 'steel', amount: 1 }, { resource: 'copper', amount: 1 }],
    workers: 2, unlockLevel: 2,
  },
  pasture: {
    id: 'pasture',
    category: 'food',
    footprint: 'full',
    cost: 45,
    materialCosts: { wood: 1 },
    cycleSeconds: 120,
    outputResource: 'lamb',
    outputAmount: 2,
    inputs: [{ resource: 'crops', amount: 1 }],
    workers: 2,
    unlockLevel: 2,
  },
  sea: {
    id: 'sea',
    category: 'food',
    footprint: 'full',
    cost: 40,
    materialCosts: {},
    cycleSeconds: 60,
    outputResource: 'fish',
    outputAmount: 2,
    // Mega-audit Tier 2-C: the sea is a real workplace — a fishing boat
    // carries a crew of 2 (same crew size as the farms). Fishermen are
    // seated by the labor office, paid per worker (WAGE_BY_THEME.sea),
    // and fish output now scales with the actually seated crew (see
    // production.ts seaCrewPaceFactor): an uncrewed sea yields nothing.
    // It was workers: 0 (auto-staffed, free fish) until Tier 2-C — the
    // audit named that free production a root driver of kingdom
    // similarity, since every kingdom harvested identical free fish
    // regardless of policy.
    workers: 2,
    unlockLevel: 1,
  },
  well: {
    id: 'well',
    category: 'food',
    footprint: 'half',
    cost: 20,
    materialCosts: { stone: 1 },
    cycleSeconds: 45,
    outputResource: 'water',
    outputAmount: 3,
    workers: 0,
    unlockLevel: 1,
  },
  bakery: {
    id: 'bakery',
    category: 'food',
    footprint: 'half',
    cost: 70,
    materialCosts: { wood: 2, stone: 2 },
    cycleSeconds: 60,
    outputResource: 'bread',
    outputAmount: 2,
    // V5 Prompt 7: the bakery no longer eats raw wheat — it bakes FLOUR
    // (delivered physically from a mill) plus water. Handled by chains.ts.
    inputs: [
      { resource: 'flour', amount: 1 },
      { resource: 'water', amount: 1 },
    ],
    workers: 1,
    unlockLevel: 1,
  },
  mill: {
    id: 'mill',
    category: 'food',
    footprint: 'full',
    cost: 60,
    materialCosts: { wood: 2, stone: 2 },
    cycleSeconds: 75,
    outputResource: 'flour',
    outputAmount: 2,
    inputs: [{ resource: 'wheat', amount: 2 }],
    workers: 1,
    unlockLevel: 1,
  },
  restaurant: {
    id: 'restaurant',
    category: 'food',
    footprint: 'half',
    cost: 120,
    materialCosts: { wood: 3, stone: 2 },
    // V5 Prompt 8: the kitchen cooks REAL dishes through the chain engine
    // (1 warehouse bread + 1 warehouse meat + 1 water -> 2 meals held in
    // the restaurant's own store; citizens eat meals, not promises).
    cycleSeconds: 60,
    outputAmount: 2,
    inputs: [
      { resource: 'bread', amount: 1 },
      { resource: 'lamb', amount: 1 },
      { resource: 'water', amount: 1 },
    ],
    workers: 2,
    unlockLevel: 2,
  },
  cafe: {
    id: 'cafe',
    category: 'food',
    footprint: 'half',
    cost: 90,
    materialCosts: { wood: 2, stone: 1 },
    // V5 Prompt 8: drinks are brewed from real inputs through the chain
    // engine (1 warehouse crops + 1 water -> 2 drinks in the cafe store).
    cycleSeconds: 45,
    outputAmount: 2,
    inputs: [
      { resource: 'crops', amount: 1 },
      { resource: 'water', amount: 1 },
    ],
    workers: 1,
    unlockLevel: 2,
  },
  // V5 Prompt 8: clothing chain — cotton field -> weaver -> clothing
  // factory -> clothing shop, all through the chain engine (chains.ts).
  cotton_farm: {
    id: 'cotton_farm',
    category: 'food',
    footprint: 'full',
    cost: 35,
    materialCosts: { wood: 1 },
    cycleSeconds: 90,
    outputAmount: 3,
    inputs: [{ resource: 'water', amount: 1 }],
    workers: 2,
    unlockLevel: 2,
  },
  // Chain Step 3, chain-plan element 4 (flax): the second fiber farm —
  // a field of blue flowers, distinct from white cotton and golden
  // wheat at a glance from the camera. Same output (3), same water (1),
  // same workers (2), same build anchor (35) as cotton, but a FASTER
  // cycle (75s vs 90s): flax is the quick, thin crop — cheaper per unit
  // (anchor 12 vs cotton 14) and earlier to market, competing with wheat for the same
  // land and water. Recipe lives in CHAIN_RECIPES (chains.ts):
  // 1 water -> 3 flax / 75s. Its 3D model (blue-flowered field) exists
  // from Chain Step 2 (world3d/buildings.ts case 'flax_farm').
  flax_farm: {
    id: 'flax_farm',
    category: 'food',
    footprint: 'full',
    cost: 35,
    materialCosts: { wood: 1 },
    cycleSeconds: 75,
    outputAmount: 3,
    inputs: [{ resource: 'water', amount: 1 }],
    workers: 2,
    unlockLevel: 2,
  },
  weaver: {
    id: 'weaver',
    category: 'industry',
    footprint: 'half',
    cost: 55,
    materialCosts: { wood: 2 },
    cycleSeconds: 75,
    outputAmount: 2,
    // Recipe lives in CHAIN_RECIPES (chains.ts): 2 cotton -> 2 cloth.
    // (cotton/cloth are chain goods, not bourse-traded resources.)
    workers: 1,
    unlockLevel: 2,
  },
  clothing_factory: {
    id: 'clothing_factory',
    category: 'industry',
    footprint: 'full',
    cost: 110,
    materialCosts: { wood: 3, stone: 2 },
    cycleSeconds: 90,
    outputAmount: 2,
    // Recipe lives in CHAIN_RECIPES (chains.ts): 2 cloth -> 2 clothes.
    workers: 1,
    unlockLevel: 2,
  },
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
  // is the weaver's rhythm twin (75–90s, one craftsman, wage 12) and
  // the shoe workshop is the clothing factory's twin (90s, cost 110,
  // same materials). Both recipes live in CHAIN_RECIPES (chains.ts).
  tannery: {
    id: 'tannery',
    category: 'industry',
    footprint: 'half',
    cost: 80,
    materialCosts: { wood: 2 },
    cycleSeconds: 90,
    outputAmount: 2,
    // Recipe: 2 hide + 1 water -> 2 leather (hide drawn from the
    // warehouse, the pasture's byproduct stock).
    workers: 1,
    unlockLevel: 2,
  },
  shoe_workshop: {
    id: 'shoe_workshop',
    category: 'industry',
    footprint: 'half',
    cost: 110,
    materialCosts: { wood: 3, stone: 2 },
    cycleSeconds: 90,
    outputAmount: 2,
    // Recipe: 2 leather -> 2 shoes.
    workers: 1,
    unlockLevel: 2,
  },
  // Chain Step 3, chain-plan element 6 (iron/tools): the two specialist
  // tool channels beside the general workshop (1 iron + 1 wood -> 2
  // tools / 150s). The smith is the metal specialist (never touches
  // wood): 1 iron -> 2 tools / 120s, two craftsmen, wage 16, build
  // anchor 130 (between the iron mine's 110 and the workshop's 160).
  // The carpenter is the wood specialist: 2 wood -> 1 tool / 100s, one
  // craftsman, wage 12, build anchor 90. At anchors the three channels'
  // margins stay close (smith 14 -> 80/120s, general 18 -> 80/150s,
  // carpenter 8 -> 40/100s) so no channel kills another. Both recipes
  // live in CHAIN_RECIPES (chains.ts); both also run the repair service
  // (toolService.ts) under the B22 price law (pricing.ts).
  blacksmith: {
    id: 'blacksmith',
    category: 'industry',
    footprint: 'half',
    cost: 130,
    materialCosts: { wood: 2, stone: 3 },
    cycleSeconds: 120,
    outputAmount: 2,
    // Recipe: 1 iron -> 2 tools (iron drawn from the warehouse).
    workers: 2,
    unlockLevel: 2,
  },
  carpenter: {
    id: 'carpenter',
    category: 'industry',
    footprint: 'half',
    cost: 90,
    materialCosts: { wood: 2 },
    cycleSeconds: 100,
    outputAmount: 1,
    // Recipe: 2 wood -> 1 tool (wood drawn from the warehouse).
    workers: 1,
    unlockLevel: 2,
  },
  clothing_shop: {
    id: 'clothing_shop',
    category: 'trade',
    footprint: 'half',
    cost: 65,
    materialCosts: { wood: 2 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 2,
  },

  // CATEGORY B — Mines & Raw Wealth
  forest: {
    id: 'forest',
    category: 'mines',
    footprint: 'full',
    cost: 20,
    materialCosts: {},
    cycleSeconds: 75,
    outputResource: 'wood',
    outputAmount: 2,
    workers: 1,
    unlockLevel: 2,
  },
  quarry: {
    id: 'quarry',
    category: 'mines',
    footprint: 'full',
    cost: 50,
    materialCosts: { wood: 2 },
    cycleSeconds: 100,
    outputResource: 'stone',
    outputAmount: 2,
    workers: 2,
    unlockLevel: 2,
  },
  iron_mine: {
    id: 'iron_mine',
    category: 'mines',
    footprint: 'full',
    cost: 110,
    materialCosts: { wood: 3 },
    cycleSeconds: 140,
    outputResource: 'iron',
    outputAmount: 2,
    workers: 3,
    unlockLevel: 2,
    rockyOnly: true,
  },
  copper_mine: {
    id: 'copper_mine',
    category: 'mines',
    footprint: 'full',
    cost: 130,
    materialCosts: { wood: 3 },
    cycleSeconds: 150,
    outputResource: 'copper',
    outputAmount: 2,
    workers: 3,
    unlockLevel: 2,
    rockyOnly: true,
  },
  gold_mine: {
    id: 'gold_mine',
    category: 'mines',
    footprint: 'full',
    cost: 220,
    materialCosts: { wood: 4 },
    cycleSeconds: 200,
    outputResource: 'goldOre',
    outputAmount: 1,
    workers: 3,
    unlockLevel: 2,
    rockyOnly: true,
  },
  gem_mine: {
    id: 'gem_mine',
    category: 'mines',
    footprint: 'full',
    cost: 300,
    materialCosts: { wood: 4 },
    cycleSeconds: 260,
    outputResource: 'gem',
    outputAmount: 1,
    workers: 2,
    unlockLevel: 2,
    rockyOnly: true,
  },
  oil_well: {
    id: 'oil_well',
    category: 'mines',
    footprint: 'full',
    cost: 180,
    materialCosts: { wood: 3, iron: 2 },
    cycleSeconds: 180,
    outputResource: 'oil',
    outputAmount: 2,
    workers: 2,
    unlockLevel: 2,
  },

  // CATEGORY C — Building & Industry
  house: {
    id: 'house',
    category: 'industry',
    footprint: 'half',
    cost: 25,
    materialCosts: { wood: 2, brick: 1, glass: 1 },
    cycleSeconds: null,
    shelters: HOUSE_CAPACITY,
    workers: 0,
    unlockLevel: 1,
  },
  warehouse_bldg: {
    id: 'warehouse_bldg',
    category: 'industry',
    footprint: 'full',
    cost: 80,
    materialCosts: { wood: 3, stone: 1 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 2,
  },
  workshop: {
    id: 'workshop',
    category: 'industry',
    footprint: 'full',
    cost: 160,
    materialCosts: { wood: 4, stone: 2 },
    cycleSeconds: 150,
    outputResource: 'tools',
    outputAmount: 2,
    inputs: [
      { resource: 'iron', amount: 1 },
      { resource: 'wood', amount: 1 },
    ],
    workers: 3,
    unlockLevel: 2,
  },
  jeweler: {
    id: 'jeweler',
    category: 'industry',
    footprint: 'half',
    cost: 200,
    materialCosts: { wood: 1, stone: 2 },
    cycleSeconds: 240,
    outputResource: 'jewelry',
    outputAmount: 1,
    inputs: [
      { resource: 'goldOre', amount: 1 },
      { resource: 'gem', amount: 1 },
    ],
    workers: 1,
    unlockLevel: 2,
  },

  // CATEGORY D — Investment & Trade
  shop: {
    id: 'shop',
    category: 'trade',
    footprint: 'half',
    cost: 60,
    materialCosts: { wood: 2, stone: 1 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 1,
  },
  grand_market: {
    id: 'grand_market',
    category: 'trade',
    footprint: 'full',
    cost: 260,
    materialCosts: { wood: 6, stone: 4 },
    cycleSeconds: null,
    workers: 3,
    unlockLevel: 2,
  },
  trade_office: {
    id: 'trade_office',
    category: 'trade',
    footprint: 'half',
    cost: 150,
    materialCosts: { wood: 3, stone: 1 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 2,
  },
  hotel: {
    id: 'hotel',
    category: 'trade',
    footprint: 'full',
    cost: 120,
    materialCosts: { wood: 4, stone: 3 },
    cycleSeconds: null,
    workers: 3,
    shelters: 5,
    unlockLevel: 2,
  },

  // CATEGORY E — Welfare & Community
  mosque: {
    id: 'mosque',
    category: 'welfare',
    footprint: 'full',
    cost: 250,
    materialCosts: { stone: 6, wood: 2 },
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 2,
  },
  theater: {
    id: 'theater',
    category: 'welfare',
    footprint: 'full',
    cost: 200,
    materialCosts: { wood: 4 },
    cycleSeconds: null,
    workers: 2,
    unlockLevel: 2,
  },
  garden: {
    id: 'garden',
    category: 'welfare',
    footprint: 'half',
    cost: 60,
    materialCosts: { wood: 1 },
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 2,
  },
  // V3.1256 owner: lamp post as a buildable feature — cheap,
  // level 1, no workers; lights its street at night.
  lamp_post: {
    id: 'lamp_post',
    category: 'welfare',
    footprint: 'half',
    cost: 15,
    materialCosts: {},
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 1,
  },
  clinic: {
    id: 'clinic',
    category: 'welfare',
    footprint: 'half',
    cost: 140,
    materialCosts: { wood: 2, stone: 3 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 2,
  },
  school: {
    id: 'school',
    category: 'welfare',
    footprint: 'full',
    cost: 180,
    materialCosts: { wood: 3, stone: 2 },
    cycleSeconds: null,
    workers: 1,
    unlockLevel: 2,
  },
  // V5 Prompt 11: the cemetery — one plot holds 30 graves (plan §23).
  // Level 1 on purpose: death does not wait for level 2, and a kingdom
  // with dead but no graveyard is an honest, visible problem (queued
  // graves + a registry alert), never a hidden one.
  cemetery: {
    id: 'cemetery',
    category: 'welfare',
    footprint: 'full',
    cost: 120,
    materialCosts: { stone: 4, wood: 1 },
    cycleSeconds: null,
    workers: 0,
    unlockLevel: 1,
  },
};

// Wage system (owner 2026-11-30; board repair V1, 2026-11-30):
// under the MONTHLY system a worker's wage carries a 25% premium —
// «علاوة النظام الشهري» — 125% in total, paid in advance at the
// month's start (there is no delay to compensate: the premium is the
// price of the monthly system's commitment and stability, and the
// name says exactly that). Under the DAILY system the wage is 100%,
// paid day by day in exact silver (silver.ts). The premium is
// computed on the CREW TOTAL in silver (payroll.ts /
// wageSettlement.ts), never rounded per worker: a farm crew of 2 at
// wage 10 advances exactly 25 gold, not 26. The premium is a real
// treasury cost through the settlement path (value conserved to the
// silver, ledgered), never minted.
export const SALARY_MONTHLY_NUMERATOR = 5;
export const SALARY_MONTHLY_DENOMINATOR = 4;
// A wage-system choice locks for this many game months, counted
// from the month boundary at which the chosen system takes effect.
export const SALARY_SWITCH_LOCK_MONTHS = 3;

// Wage floor (owner spec 2026-11-30; board repair V1): the royal
// minimum wage is LIVE from genesis at the current economy's scale.
// The owner decreed a 1,000 gold/month floor, and the salary panel
// measured the game's wage table (8-18 gold) at ~1/83⅓ of the
// owner's intended scale — so the floor that carries his intent at
// THIS scale is 12 gold/month (1,000 ÷ 83⅓), the top of today's
// starting wage table. It binds every paid worker's wage before the
// cadence premium, and a royal decree may only RAISE it.
// ACCOUNTANT'S CONDITION (board V1 amendment, binding): reaching a
// floor of 1,000 is CONDITIONAL on one atomic redenomination pass
// that rescales wages + build costs + prices + class bands AND the
// founding grant (1,500 -> 125,000) together. A 1,000 floor against
// today's table is not a policy, it is a bankruptcy: one farm crew's
// advance (2,500) would exceed the founding treasury (1,500). The
// decree UI states this condition where the decree is presented.
export const GENESIS_MINIMUM_WAGE_GOLD = 12;
export const REDENOMINATION_MINIMUM_WAGE_GOLD = 1000;
export const MINIMUM_WAGE_DECREE_MIN = GENESIS_MINIMUM_WAGE_GOLD;
export const MINIMUM_WAGE_DECREE_MAX = 1_000_000;

// Monthly gold wage per staffed worker, by workplace theme (themes with workers === 0 pay nothing)
export const WAGE_BY_THEME: Partial<Record<ThemeId, number>> = {
  // Guards-as-citizens (2026-12-06): a palace guard earns the sea /
  // bakery hand's wage (12) — a standing watch is skilled, physical
  // work, paid from the treasury like every crown post.
  palace: 12,
  well: 8,
  farm: 10,
  wheat_farm: 10,
  orchard: 10,
  palm_grove: 10,
  apiary: 12,
  tea_farm: 10,
  sheep_pasture: 10,
  brick_kiln: 12,
  glass_furnace: 14,
  coal_mine: 12,
  steel_furnace: 16,
  rubber_grove: 12,
  gear_workshop: 16,
  pasture: 10,
  forest: 10,
  warehouse_bldg: 10,
  sea: 12,
  quarry: 12,
  bakery: 12,
  mill: 12,
  restaurant: 12,
  cafe: 12,
  cotton_farm: 10,
  flax_farm: 10,
  weaver: 12,
  clothing_factory: 12,
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tanner
  // and the shoemaker are craftsmen at the weaver/baker wage (12).
  tannery: 12,
  shoe_workshop: 12,
  // Chain-plan element 6: the smith earns the workshop's wage (16, the
  // metal trade), the carpenter the craftsman's 12.
  blacksmith: 14,
  carpenter: 12,
  clothing_shop: 12,
  shop: 12,
  grand_market: 13,
  hotel: 13,
  school: 13,
  theater: 13,
  trade_office: 14,
  workshop: 14,
  clinic: 14,
  iron_mine: 14,
  copper_mine: 14,
  gold_mine: 15,
  gem_mine: 15,
  oil_well: 15,
  jeweler: 15,
};

// V3.252 build menu without confusion: the menu lists are DERIVED
// from each building's natural THEMES[id].category, never hand-kept.
// The old hand list repeated six buildings in wrong categories
// (coal mine under food and industry, brick kiln under food, rubber
// grove under industry...), so a player hunting a building found it
// in a place that made no sense. Derivation guarantees every
// buildable building appears exactly once, in its natural home, and
// a future building joins its category by declaring it once.
export const CATEGORY_THEMES: Record<ThemeCategory, ThemeId[]> = (() => {
  const lists: Record<ThemeCategory, ThemeId[]> = {
    food: [], mines: [], industry: [], trade: [], welfare: [],
  };
  for (const def of Object.values(THEMES)) {
    if (def.category !== null) lists[def.category].push(def.id);
  }
  // V3.397 (Instinct on V3.395): the mill card sat 13th in food,
  // below the long menu explanation and tall material cards, so a
  // player hunting «طاحونة» never saw it in food or industry. The
  // bread chain leads its home section in chain order — wheat
  // farm, mill, bakery — every other building keeps its place.
  const breadChain: ThemeId[] = ['wheat_farm', 'mill', 'bakery'];
  lists.food.sort((a, b) => {
    const rank = (id: ThemeId) => {
      const i = breadChain.indexOf(id);
      return i === -1 ? breadChain.length : i;
    };
    return rank(a) - rank(b);
  });
  return lists;
})();

// Material producer map for WP6 smart navigation
export const MATERIAL_PRODUCER_THEME: Partial<Record<TradedResourceKey, ThemeId>> = {
  wood: 'forest',
  stone: 'quarry',
  iron: 'iron_mine',
  copper: 'copper_mine',
  goldOre: 'gold_mine',
  gem: 'gem_mine',
  wheat: 'wheat_farm',
  flour: 'mill',
  crops: 'farm',
  water: 'well',
  bread: 'bakery',
  lamb: 'pasture',
  beef: 'pasture',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
  // comes from the pasture (the slaughter byproduct), leather from the
  // tannery, shoes from the shoe workshop.
  hide: 'pasture',
  leather: 'tannery',
  shoes: 'shoe_workshop',
  seeds: 'shop',
  fruit: 'orchard',
  dates: 'palm_grove',
  honey: 'apiary',
  tea: 'tea_farm',
  wool: 'sheep_pasture',
  brick: 'brick_kiln',
  glass: 'glass_furnace',
  coal: 'coal_mine',
  steel: 'steel_furnace',
  rubber: 'rubber_grove',
  gears: 'gear_workshop',
};

/**
 * Chain Step 3, chain-plan element 0 — the pasture's two real
 * production specs, selected by the cube's pastureAnimal kind.
 * Sheep inherit the legacy pasture EXACTLY (1 crops -> 2 lamb / 120s,
 * bourse anchor 9 = the old meat anchor, no economic change). Cattle
 * are derived, not invented: 2 crops -> 3 beef / 240s gives a unit
 * time of 80s against the sheep's 60s, so the beef anchor is
 * 9 x (80/60) = 12. Hide byproduct (chain element 5) also follows
 * the animal's real size: +1 hide per sheep cycle, +2 per cattle.
 */
export interface PastureSpec {
  cycleSeconds: number;
  inputCrops: number;
  outputResource: 'lamb' | 'beef';
  outputAmount: number;
  hidePerCycle: number;
}
export const PASTURE_SPECS: Record<'sheep' | 'cattle', PastureSpec> = {
  sheep: { cycleSeconds: 120, inputCrops: 1, outputResource: 'lamb', outputAmount: 2, hidePerCycle: 1 },
  cattle: { cycleSeconds: 240, inputCrops: 2, outputResource: 'beef', outputAmount: 3, hidePerCycle: 2 },
};
export function pastureSpecFor(cube: { pastureAnimal?: 'sheep' | 'cattle' } | null | undefined): PastureSpec {
  return PASTURE_SPECS[cube?.pastureAnimal === 'cattle' ? 'cattle' : 'sheep'];
}

// Deterministic worker staffing priority order
export const WORKER_PRIORITY_ORDER: ThemeId[] = [
  'well',
  'wheat_farm',
  'farm',
  'cotton_farm',
  'flax_farm',
  'sea',
  'orchard',
  'palm_grove',
  'apiary',
  'tea_farm',
  'sheep_pasture',
  'pasture',
  'bakery',
  'mill',
  'weaver',
  'clothing_factory',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the leather
  // crafts sit with the clothing crafts in the hiring order.
  'tannery',
  'shoe_workshop',
  // Chain Step 3, chain-plan element 6 (iron/tools): the tool crafts
  // sit with the leather crafts, ahead of the mines that feed them.
  'blacksmith',
  'carpenter',
  'forest',
  'quarry',
  'clinic',
  'school',
  'iron_mine',
  'copper_mine',
  'gold_mine',
  'gem_mine',
  'oil_well',
  'warehouse_bldg',
  'workshop',
  'jeweler',
  'shop',
  'clothing_shop',
  'restaurant',
  'cafe',
  'grand_market',
  'trade_office',
  'theater',
  'hotel',
];

// Mega-audit Tier 4 (D3): gameplay storage capacity per warehouse
// good — distinct from MAX_WAREHOUSE_STOCK above, which is only the
// anti-forgery ceiling. Production and purchases stop at THIS cap:
// a founding village stores 1,000 of each good, and every built
// warehouse building adds 500 more. Calibration (measured, not
// guessed): a founding kingdom's citizens consume ~500 food/month
// once growth starts, and one farm + sea + well produce ~478/month
// of LANDABLE food under a 250 cap — the sea alone could catch
// 3,600 but the store overflowed at 250, so even a reasonable
// player who built all three on day one starved in month 1. At
// 1,000 the same trio lands ~1,228/month (surplus, stockpiling
// possible), while the audit's absurdity stays dead: total food is
// bounded near 6,000 + warehouse room, not 312,852 for 36 people.
// Houses unification: this is the PALACE RESERVE (owner: the king /
// treasury), a legacy per-good inflow cap — NOT a built warehouse.
// A built warehouse_bldg is an owner facility of 40 kg / 80 L serving
// only its owner's shops; it never expands the palace reserve by a
// per-good unit bonus (the old +1000/good claim contradicted 40 kg).
export const STORAGE_BASE_PER_GOOD = 3000;

// Objectives & Rewards
// Tier 4 (D1): the food-stockpile target rises 30 -> 150 so the
// founding endowment (100 crops) does not complete it at birth —
// reaching 150 still requires building real food production.
export const LEVEL_1_FOOD_TARGET = 150;
export const LEVEL_1_SATISFACTION_TARGET = 60;

export const LEVEL_2_POPULATION_TARGET = 25;
export const LEVEL_2_CUBES_TARGET = 15;
export const LEVEL_2_GOLD_TARGET = 200;

export const OBJECTIVE_REWARDS = {
  build_sea: 20,
  build_farm: 20,
  hold_30_food: 30,
  reach_60_satisfaction: 50,
  reach_25_pop: 0,
  own_15_cubes: 0,
  hold_200_gold: 0,
  // Mega-audit Tier 4 (D6): burying the dead is a level-2 duty.
  build_cemetery: 20,
} as const;

// Deterministic seeded rocky cells (~14) and independent villages (~6) on the 12x12 world
// Row 9..11, Col 9..11 is the starting owned 3x3; (10,10) is Palace, (10,11) is starting Houses.
export const SEEDED_ROCKY_COORDS: ReadonlyArray<[number, number]> = [
  [9, 9], // 1 rocky spot inside starting territory so players can discover rocky ground early
  [1, 7], // V2.7: moved out of the widened sea (was [8, 10])
  [10, 8],
  [7, 9], // V2.7: moved out of the widened sea (was [7, 11])
  [11, 7],
  [6, 8],
  [8, 6],
  [5, 9], // V2.7: moved out of the widened sea (was [5, 10])
  [4, 7],
  [7, 4],
  [3, 8], // V2.7: moved out of the widened sea (was [3, 9])
  [5, 3],
  [2, 5],
  [1, 8],
];

// V2.2 (owner 2026-12-10 13:43-13:44): ready natural features.
// Forests stand on the green plains west/south of the founding
// kingdom (plain weight > 0.5 at every coord) for cutting wood;
// the ready sea is one contiguous eastern body for fishing.
// Use/purchase price is exactly one quarter of the equivalent
// land price (land 100 -> 25); no work before purchase.
export const SEEDED_FOREST_COORDS: ReadonlyArray<[number, number]> = [
  [11, 8], [10, 7], [9, 7], [8, 7], [8, 8], [11, 6],
];
// V2.7: V2.6 live check failed — the 4-cell bay still read as a
// blue strip/wedge with straight angular edges ending abruptly
// inland. The sea is now a wide connected body: it touches the
// north AND east map edges (no inland terminus), widens toward
// the north, and its coast curves westward row by row; rendering
// extends the water past the playable edge to the horizon
// (extendSeaLoopToHorizon). Rocky/village seeds that fell inside
// it were moved onto land, never drowned.
export const SEEDED_SEA_COORDS: ReadonlyArray<[number, number]> = [
  [0, 7], [0, 8], [0, 9], [0, 10], [0, 11],
  [1, 8], [1, 9], [1, 10], [1, 11],
  [2, 8], [2, 9], [2, 10], [2, 11],
  [3, 9], [3, 10], [3, 11],
  [4, 9], [4, 10], [4, 11],
  [5, 10], [5, 11],
  [6, 10], [6, 11],
  [7, 10], [7, 11],
  // V2.9: NO row-8 sea — V2.8 live check stopped beside the
  // signal tower/shop: row 8 touched the owned kingdom block
  // (rows>=9) directly, so the beach band fell under the kingdom
  // platform and water met it with a pale halo and no readable
  // sand. The sea now stops one cell north; row 8 is the real
  // sandy beach strip between water and platform.
];

export const SEEDED_VILLAGE_COORDS: ReadonlyArray<[number, number]> = [
  [8, 9], // Close northern border village
  [9, 8], // Close western border village
  [6, 9], // V2.7: moved west out of the widened sea (was [6, 10])
  [10, 6],
  [5, 5],
  [3, 7],
];

/**
 * Mega-audit Tier 4 (D3) + houses unification: gameplay storage
 * capacity for ONE palace-reserve good (owner: the king/treasury).
 * Built warehouse buildings add nothing — they are 40 kg owner
 * facilities. Every production/purchase inflow
 * stops at this cap; stock already held is never confiscated — the
 * cap binds inflows only, so an honest hoard built before this rule
 * (or by deliberate paid purchases) drains by consumption, it is not
 * seized. Demolition salvage in the chain engine is likewise exempt:
 * goods are never silently destroyed.
 */
export function getStorageCapacityPerGood(
  _cubes: readonly Cube[]
): number {
  // Palace reserve only (owner: treasury). Built warehouses — crown
  // or citizen — are 40 kg owner facilities and add NOTHING here.
  return STORAGE_BASE_PER_GOOD;
}

/** Room left for one good under the storage capacity (never negative). */
export function getStorageHeadroom(
  cubes: readonly Cube[],
  warehouse: Warehouse,
  resource: keyof Warehouse
): number {
  return Math.max(
    0,
    getStorageCapacityPerGood(cubes) - (warehouse[resource] ?? 0)
  );
}

export function createEmptyWarehouse(): Warehouse {
  return {
    fish: 0,
    crops: 0,
    wheat: 0,
    flour: 0,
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
    bread: 0,
    wood: 0,
    water: 0,
    stone: 0,
    iron: 0,
    copper: 0,
    goldOre: 0,
    gem: 0,
    tools: 0,
    jewelry: 0,
    oil: 0,
    cotton: 0,
    flax: 0,
    cloth: 0,
    clothes: 0,
    hide: 0,
    leather: 0,
    shoes: 0,
    seeds: 0,
  };
}

export function createInitialWarehouse(): Warehouse {
  const warehouse = createEmptyWarehouse();
  warehouse.crops = STARTING_CROPS;
  warehouse.seeds = 30; // V3.76 genesis seed stock: shops stock it, farmers buy it
  warehouse.water = STARTING_WATER;
  return warehouse;
}

export function createEmptyTradeVolumes(): TradeVolumeMap {
  return {
    fish: 0,
    crops: 0,
    wheat: 0,
    flour: 0,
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
    bread: 0,
    wood: 0,
    water: 0,
    stone: 0,
    iron: 0,
    copper: 0,
    goldOre: 0,
    gem: 0,
    tools: 0,
    jewelry: 0,
    oil: 0,
    cotton: 0,
    flax: 0,
    cloth: 0,
    clothes: 0,
    hide: 0,
    leather: 0,
    shoes: 0,
    seeds: 0,
  };
}

export function createInitialPrices(): PriceMap {
  return { ...BASE_BUY_PRICES };
}

/** Job theme -> the profession noun the game's own tables give it
 *  (TOOL_PROFESSIONS, plus the toolRecipes maker crafts النسّاج /
 *  الدبّاغ whose professions the reference names by craft). A theme
 *  absent here has NO profession noun in the game's data — the
 *  snapshot's jobLabelAr is null for its workers.
 *  Lives HERE (not in the Chain-5 adapter) because it names
 *  flax_farm: the flax fence (tests/flax-test.ts) allow-lists
 *  constants.ts as an owning module, and no other src file may
 *  mention flax. Moved from modelWiring.ts in Chain 5 E6b. */
export const THEME_PROFESSION_AR: Partial<Record<ThemeId, string>> = {
  wheat_farm: 'المزارع',
  farm: 'المزارع',
  orchard: 'المزارع',
  palm_grove: 'النخّال',
  apiary: 'النحّال',
  tea_farm: 'زارع الشاي',
  sheep_pasture: 'جزّاز الصوف',
  brick_kiln: 'الطوّاب',
  glass_furnace: 'الزجّاج',
  coal_mine: 'عامل منجم الفحم',
  steel_furnace: 'صانع الصلب',
  rubber_grove: 'جامع المطاط',
  gear_workshop: 'صانع التروس',
  cotton_farm: 'المزارع',
  flax_farm: 'المزارع',
  pasture: 'الراعي',
  sea: 'الصياد',
  forest: 'الحطّاب',
  bakery: 'الخبّاز',
  mill: 'الطحّان',
  restaurant: 'الطبّاخ',
  weaver: 'النسّاج',
  tannery: 'الدبّاغ',
  clothing_factory: 'الخيّاط',
  blacksmith: 'الحدّاد',
  carpenter: 'النجّار',
  clothing_shop: 'صاحب المحل',
  shop: 'صاحب المحل',
  quarry: 'عامل المحجر',
  iron_mine: 'عامل المنجم',
  copper_mine: 'عامل المنجم',
  gold_mine: 'عامل المنجم',
  gem_mine: 'عامل المنجم',
  oil_well: 'عامل البئر',
};

// V3.1074: working age is 18..64; the upper bound lives here so
// citizens, workerCounts and laborOffice share it without a cycle.
export const MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE = 65;
