import { normalizeStore } from './chains';
import { deriveCitizenClasses } from './classes';
import {
  computeCitizenMood,
  MOOD_CELEBRATION_THRESHOLD,
  MOOD_MOURNING_THRESHOLD,
} from './decisions';
import { ageYears, sumCitizenWealth } from './citizens';
import {
  ageWardrobeOneMonth,
  currentOutfit,
  currentShoes,
  getWardrobe,
  makePurchasedOutfit,
  makePurchasedShoes,
  rewearWardrobeOutfit,
  CLOTHING_BUY_RESERVE,
  MAX_OUTFITS_PER_CITIZEN,
  WEAR_MAX,
} from './wardrobe';
import { derivedClothingPrice, derivedShoesPrice, wholesalePrice } from './pricing';
import { BASE_BUY_PRICES } from './constants';
import { purseAdd, purseValueSilver, roundToCopperStep } from './silver';
import {
  explainFoodShortage,
  listFoodPointsOfSale,
  posGoods,
  shelfStockOf,
  totalShelfStock,
  RETAIL_FOOD_AR,
  type FoodPointOfSale,
  type RetailFoodKey,
} from './foodChannel';
import {
  formatTransferLabelAr,
  transferCitizenToCitizenExact,
  transferSilverExact,
  type CitizenGoldShare,
  type GoldStateSlice,
} from './goldLedger';
import { getTotalFood } from './people';
import { householdNeedThisMonth, chooseNeedGood, groupBuyPrice, compostSeedsFromConsumption, loopReturnsFromConsumption, wheelDemandShare } from './humanNeeds';
import { closenessOf } from './personality';
import { ambitionSavingProfile } from './ambitionSaving';
import { evaluateVenueChoice } from './modelWiring';
import { computeStaffing, makeSlotKey } from './production';
import type {
  ChainState,
  Citizen,
  Cube,
  DecisionRecord,
  FoodResourceKey,
  LastMonthStats,
  LedgerKind,
  PalaceOfPeople,
  PriceMap,
  SlotIndex,
  ThemeId,
  Warehouse,
} from './types';

export const LEISURE_VENUE_MONTHLY_CAP = 20;

/** V3.719: the destination anchor for every citizen purchase reads
 *  standing shelter (V3.704 law), not the raw home id — a standing
 *  hotel tenant anchors at his hotel, a stale home id on a farm or
 *  foreign plot anchors nowhere, and a degraded-house resident
 *  keeps his home (V3.600) while a degraded hotel roofs nobody. */
export function spendingAnchorCube(
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>,
  cubeById: ReadonlyMap<number, Cube>
): Cube | undefined {
  const home = citizen.homeCubeId != null
    ? cubeById.get(citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return home;
  const hotel = citizen.hotelCubeId != null
    ? cubeById.get(citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return hotel;
  return undefined;
}
/** V3.121 retail-split root (measured seed11 no-tax m13-m18): every
 * citizen retail sale confiscated 30% to the palace and paid the
 * seller 70% of the live price, while a broker shop buys at its bid
 * (~87% of mid) — a guaranteed ~17% loss on every retail unit, on
 * top of the real business tax and wage tax policy. The crown was
 * whole (70% treasury + 30% palace) while the private intermediary
 * bled to death (owner 33->6 gold m13-m17, shop/mill/bakery gone
 * m18) and citizen wealth drained 514->302 into a 5902-gold hoard
 * until no founder could pass the 49-gold shop gate (richest 46).
 * The seller now receives the full price he sold at; taxation is
 * the ruler's declared policy (wage tax + business tax), never a
 * hidden retail confiscation. Money conserved exactly. */
export function retailSellerShare(spendSilver: number): number {
  return Math.max(0, spendSilver);
}
/** One food unit per person per day, aggregated by the monthly pass. */
export const FOOD_UNITS_PER_PERSON_MONTH = 30;

/**
 * V5 Prompt 6 Element 4: Deterministic 32-bit unsigned hash over (citizenId + totalMonths)
 * used to decide whether a citizen revisits their preferred leisure venue (~70% of months).
 */
export function hashVenueChoice(citizenId: number, totalMonths: number): number {
  let h = (Math.trunc(citizenId) + Math.trunc(totalMonths)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = h ^ (h >>> 16);
  return h >>> 0;
}

export function shouldVisitPreferredVenue(
  citizenId: number,
  totalMonths: number
): boolean {
  return hashVenueChoice(citizenId, totalMonths) % 10 < 7;
}

const DOMESTIC_FOOD_PILES: readonly FoodResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'lamb',
  'beef',
  'bread',
];

export function createZeroLastMonthStats(): LastMonthStats {
  return {
    foodRevenue: 0,
    leisureRevenue: 0,
    businessTax: 0,
    importSink: 0,
    leisureSink: 0,
    unmetFood: 0,
    taxWithheld: 0,
    grantsPaid: 0,
  };
}

/**
 * «مؤشر كلفة معيشة» — the living-cost index (Mizan م3's measuring
 * rod): ~2 gold per person per month at index 100. Since element 7
 * this function PRICES NOTHING — households pay the live shelf price
 * for every good. Its remaining jobs are measurement only: the م3
 * allowance's basics basket, and the world market's import unit.
 * Keeping the historical name for compatibility; the concept is the
 * index, not a price.
 */
export function computeFoodUnitCost(inflationIndex: number): number {
  const clamped = Math.max(80, Math.min(160, inflationIndex));
  return Math.round((2 * clamped) / 100);
}

export interface SpendingLedgerItem {
  kind: LedgerKind;
  amount: number;
  labelAr: string;
}

/** V3.479: the spending guard's only honest range. Writers stamp
 * lastSpentMonth with the month that just ran (<= totalMonths; a
 * fresh kingdom starts at 0), so a stamp after the saved total is
 * impossible honestly. It drops to never-ran (0) — never clamped to
 * the current month, which would invent a spent month and freeze
 * citizen food/leisure buying (and the living allowance riding the
 * same guard) behind a forged record. */
export function cleanLastSpentMonth(value: unknown, totalMonths: number): number {
  const total = typeof totalMonths === 'number' && Number.isFinite(totalMonths)
    ? Math.max(0, Math.trunc(totalMonths))
    : 0;
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const month = Math.trunc(value);
  return month >= 0 && month <= total ? month : 0;
}

export interface CitizenSpendingInput {
  cubes: Cube[];
  warehouse: Warehouse;
  gold: number;
  population: number;
  inflationIndex: number;
  /**
   * B22: live bourse prices — the outfit price is the live price of
   * clothes. Absent -> the anchor price (20), so legacy callers keep
   * their behaviour.
   */
  prices?: PriceMap;
  citizens: Citizen[];
  totalMonths: number;
  lastSpentMonth: number;
  palaceOfPeople?: PalaceOfPeople;
  treasurySilver?: number;
  staffedSlots?: Set<string>;
  rng?: () => number;
  /** V5 Prompt 8: chain stores (venue meals/drinks, clothing-shop stock). */
  chains?: ChainState;
  /** Chain Step 5: the citizen-learning wiring switch (absent = OFF
   *  = legacy spending bit-for-bit, no visit records, no flips). */
  citizenLearningEnabled?: boolean;
  /** NoorBrain link study S1: the movement-layer wiring switch,
   *  threaded the same way (absent = OFF); no consumer here. */
  movementLayerEnabled?: boolean;
  /** V3.191: live private ads — an owner's next wage bill + recorded
   * wage debt is project capital, not household spending money.
   * Discretionary gates measure wealth ABOVE that reserve. Absent =
   * legacy (no reserve known). */
  privateAds?: readonly { ownerId: number; wage: number; filledBy: number | null; unpaidWage?: number }[];
}

export interface CitizenSpendingResult {
  warehouse: Warehouse;
  gold: number;
  treasurySilver: number;
  citizens: Citizen[];
  citizenWealth: number;
  palaceOfPeople: PalaceOfPeople;
  lastMonthStats: LastMonthStats;
  lastSpentMonth: number;
  ledgerItems: SpendingLedgerItem[];
  totalCitizenSpent: number;
  treasuryFoodGain: number;
  treasuryLeisureGain: number;
  privateOwnerGains: number;
  foodUnitsSold: number;
  /** Real monthly retail requests by good (units), for price formation. */
  demandVolumes?: Record<string, number>;
  /** Real monthly retail supply made available by good (units). */
  supplyVolumes?: Record<string, number>;
  usedImports: boolean;
  importedFoodUnits?: number;
  /** V5 Prompt 8: chain state after venue consumption + clothing sales. */
  chains?: ChainState;
  /** Chain Step 3 (Step-5 hook 1): this month's mood-gated leisure
   *  decisions, for the caller to write through the single decision
   *  log write point (priors.appendDecisionLog). */
  decisionRecords?: DecisionRecord[];
  /** V3.405: hotel stays paid this month (record only). */
  hotelGuests?: import('./types').HotelGuestRecord[];
  /** Chain Step 3, element 7 (B23): the month's household shopping
   *  trips — who went, to which point of sale, what was carried home,
   *  and the family's internal funding transfers (head → wife). */
  foodTrips?: FoodTripRecord[];
  /** Houses unification: retail sales actually received by each
   * PRIVATE shop cube this month (gold = owner share / 100), booked
   * at the payment second so the shop ledger/profit reads real
   * deals — wholesale settlements already booked in chains.ts.
   * Own-family purchases excluded (no fake internal profit). */
  shopSalesByCube?: Record<number, number>;
}

/**
 * One household's monthly food trip (element 7): the buyer is a real
 * named citizen (head or wife by the shorter real path), the venue a
 * real point of sale, the units real shelf stock, and the internal
 * transfers the family's own documented funding of its buyer.
 */
export interface FoodTripRecord {
  householdId: number;
  buyerId: number;
  venueCubeId: number | null;
  units: number;
  paidGold: number;
  internalTransfers: Array<{ fromId: number; amount: number }>;
}

interface StaffedVenueSlot {
  cubeId: number;
  slot: SlotIndex;
  themeId: 'restaurant' | 'cafe' | 'theater' | 'hotel';
  ownerId: number | null;
  remainingCap: number;
}

function consumeDomesticFoodUnits(warehouse: Warehouse, units: number): number {
  let consumed = 0;
  for (let i = 0; i < units; i++) {
    let bestKey: FoodResourceKey | null = null;
    let bestAmt = 0;
    for (const key of DOMESTIC_FOOD_PILES) {
      const amt = warehouse[key] ?? 0;
      if (amt > bestAmt) {
        bestAmt = amt;
        bestKey = key;
      }
    }
    if (!bestKey && (warehouse.fruit ?? 0) > 0) {
      bestKey = 'fruit';
      bestAmt = warehouse.fruit;
    }
    if (!bestKey || bestAmt <= 0) break;
    warehouse[bestKey] = Math.max(0, warehouse[bestKey] - 1);
    consumed += 1;
  }
  return consumed;
}

function getOrderedHouseholdPayers(
  members: Citizen[],
  totalMonths: number
): Citizen[] {
  const adults = members.filter((c) => ageYears(c, totalMonths) >= 14);
  if (adults.length === 0) return [];

  // Head: oldest adult (preferring original/parent generation, tie-break lowest id)
  const sortedForHead = [...adults].sort((a, b) => {
    const aIsParent = a.parentIds === null ? 0 : 1;
    const bIsParent = b.parentIds === null ? 0 : 1;
    if (aIsParent !== bIsParent) return aIsParent - bIsParent;
    const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
    if (ageDiff !== 0) return ageDiff;
    return a.id - b.id;
  });

  const head = sortedForHead[0];
  const ordered: Citizen[] = [head];
  const seen = new Set<number>([head.id]);

  // Spouse second
  if (head.spouseId !== null) {
    const spouse = adults.find((c) => c.id === head.spouseId);
    if (spouse && !seen.has(spouse.id)) {
      ordered.push(spouse);
      seen.add(spouse.id);
    }
  }

  // Remaining adult members (adult children) sorted deterministically by id
  const rest = adults
    .filter((c) => !seen.has(c.id))
    .sort((a, b) => a.id - b.id);
  ordered.push(...rest);

  return ordered;
}

function buildSequentialShares(
  payers: Citizen[],
  amount: number
): { shares: CitizenGoldShare[]; total: number } {
  let remaining = Math.max(0, Math.round(amount * 2) / 2);
  let total = 0;
  const shares: CitizenGoldShare[] = [];
  for (const p of payers) {
    if (remaining <= 0) break;
    const take = Math.min(purseValueSilver({ gold: p.wealth, silver: p.wageSilver ?? 0 }), remaining);
    if (take > 0) {
      shares.push({ citizenId: p.id, amount: take });
      total += take;
      remaining -= take;
    }
  }
  return { shares, total };
}

// Element 2: Monthly citizen spending engine (runs AFTER payroll inside monthlyProcessor).
// Strict conservation: totalCitizenSpent === treasuryGains + importSink + leisureSink + privateOwnerGains.
export function runCitizenSpending(
  input: CitizenSpendingInput
): CitizenSpendingResult {
  const rng = input.rng ?? Math.random;
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));

  const currentPalaceGold = Math.max(0, Math.floor(input.palaceOfPeople?.gold ?? 0));
  const currentHeldEstates = Math.max(0, Math.floor(input.palaceOfPeople?.heldEstates ?? 0));
  const basePalace: PalaceOfPeople = {
    ...(input.palaceOfPeople ?? { gold: currentPalaceGold, heldEstates: currentHeldEstates }),
    gold: currentPalaceGold,
    heldEstates: currentHeldEstates,
  };

  // Hardening 2: Idempotent per month — never double-charge the same
  // month. V3.479: equality only. A stamp AFTER the current month is
  // impossible honestly (cleanLastSpentMonth); treating it as
  // already-spent froze spending forever behind one forged record,
  // so it runs and stamps the real month instead.
  if (Math.trunc(input.lastSpentMonth) === currentMonth) {
    return {
      warehouse: input.warehouse,
      gold: input.gold,
      treasurySilver: input.treasurySilver ?? 0,
      citizens: input.citizens,
      citizenWealth: sumCitizenWealth(input.citizens),
      palaceOfPeople: basePalace,
      lastMonthStats: createZeroLastMonthStats(),
      lastSpentMonth: currentMonth,
      ledgerItems: [],
      totalCitizenSpent: 0,
      treasuryFoodGain: 0,
      treasuryLeisureGain: 0,
      privateOwnerGains: 0,
      foodUnitsSold: 0,
      demandVolumes: {},
      supplyVolumes: {},
      usedImports: false,
      importedFoodUnits: 0,
      chains: input.chains,
    };
  }

  const nextWarehouse: Warehouse = { ...input.warehouse };
  const initialCitizens: Citizen[] = input.citizens.map((c) => ({
    ...c,
    wealth: Math.max(0, Math.floor(c.wealth)),
    attrs: { ...c.attrs },
    foodPantry: c.foodPantry ? { ...c.foodPantry } : undefined,
    parentIds: c.parentIds ? ([c.parentIds[0], c.parentIds[1]] as [number, number]) : null,
  }));

  let goldSlice: GoldStateSlice = {
    gold: Math.max(0, Math.floor(input.gold)),
    treasurySilver: input.treasurySilver ?? 0,
    citizens: initialCitizens,
    citizenWealth: sumCitizenWealth(initialCitizens),
    palaceOfPeople: basePalace,
    peoplesBank: {
      gold: 0,
      portfolio: {},
      totalTrades: 0,
      lastTradeMonth: null,
      lastTradeAr: null,
    },
    ledger: [],
    day: 0,
  };

  const getCitizens = (): Citizen[] => goldSlice.citizens ?? [];
  // V3.261: purchased food is carried home into the buyer's household
  // pantry — the same stock daily eating later consumes. A sold unit
  // leaves the shelf and enters the pantry in one operation; it is
  // never also charged to the central warehouse by the day rollover.
  const addToPantry = (citizenId: number, good: RetailFoodKey, units: number): void => {
    if (units <= 0) return;
    goldSlice = {
      ...goldSlice,
      citizens: getCitizens().map((c) =>
        c.id === citizenId
          ? {
              ...c,
              foodPantry: {
                ...(c.foodPantry ?? {}),
                [good]: (c.foodPantry?.[good] ?? 0) + units,
              },
            }
          : c
      ),
    };
  };
  const citizenIdSet = new Set<number>(initialCitizens.map((c) => c.id));

  // V5 Prompt 9 (E2): classes derived once for this pass — consumption
  // baskets differ by class truthfully (see the leisure section below).
  const classById = deriveCitizenClasses(
    initialCitizens,
    input.cubes,
    currentMonth
  );
  const citizenById = {
    has: (id: number) => citizenIdSet.has(id),
  };

  const staffedSlots =
    input.staffedSlots ?? computeStaffing(input.cubes, input.population).staffedSlots;

  // V5 Prompt 8: a working copy of the chain stores this pass may consume
  // (restaurant meals, cafe drinks, clothing-shop stock). The caller's
  // state is never mutated; the updated copy returns in the result. When
  // no chain state is supplied, venue stock reads as unlimited (legacy
  // callers keep their exact old behaviour).
  let nextChains: ChainState | null = input.chains
    ? {
        stores: Object.fromEntries(
          Object.entries(input.chains.stores).map(([k, v]) => [k, normalizeStore(v)])
        ),
        jobs: input.chains.jobs.map((j) => ({ ...j })),
        progress: { ...input.chains.progress },
        nextJobId: input.chains.nextJobId,
        tick: input.chains.tick,
        totals: { ...input.chains.totals },
        specializationByProvince: { ...input.chains.specializationByProvince },
      }
    : null;

  const chainStoreOf = (key: string) => {
    if (!nextChains) return null;
    if (!nextChains.stores[key]) nextChains.stores[key] = normalizeStore(undefined);
    return nextChains.stores[key];
  };

  const venueStock = (venue: StaffedVenueSlot): number => {
    if (!nextChains) return Number.POSITIVE_INFINITY;
    const store = chainStoreOf(makeSlotKey(venue.cubeId, venue.slot));
    if (!store) return Number.POSITIVE_INFINITY;
    if (venue.themeId === 'restaurant') return store.meal;
    if (venue.themeId === 'cafe') return store.drink;
    return Number.POSITIVE_INFINITY;
  };

  // Identify private plot owners (used for Element 2.4 smart-saver check)
  // V3.191 owner-liquidity accuracy: separate household purse from
  // project capital. An owner whose filled seats owe next month's
  // wages (plus any recorded wage debt) does not spend that reserve
  // on leisure/clothes/shoes; food buying is untouched (essential).
  const wageReserveByOwner = new Map<number, number>();
  for (const ad of input.privateAds ?? []) {
    const owed = (ad.filledBy != null ? Math.max(0, ad.wage) : 0) + Math.max(0, ad.unpaidWage ?? 0);
    if (owed > 0) wageReserveByOwner.set(ad.ownerId, (wageReserveByOwner.get(ad.ownerId) ?? 0) + owed);
  }
  // V3.206 (Ahmed) ambition saving: who wants rich from zero saves
  // for future/projects and skips best food/drink/leisure until his
  // ambition target is met (ambitious repeats project after project;
  // driven satisfied at 2, balanced at 1, easygoing/content spend).
  // Only the reserve is protected — surplus above it is spendable,
  // and essentials are never gated.
  const ownedProjectsByCitizen = new Map<number, number>();
  for (const cube of input.cubes) {
    if (cube.owner === 'player' && typeof cube.privateOwnerId === 'number') {
      ownedProjectsByCitizen.set(
        cube.privateOwnerId,
        (ownedProjectsByCitizen.get(cube.privateOwnerId) ?? 0) + 1,
      );
    }
  }
  const householdSizeById = new Map<number, number>();
  for (const c of initialCitizens) {
    householdSizeById.set(c.householdId, (householdSizeById.get(c.householdId) ?? 0) + 1);
  }
  const ambitionProfileOf = (c: Citizen) =>
    ambitionSavingProfile(c.traits, ownedProjectsByCitizen.get(c.id) ?? 0, {
      citizenId: c.id,
      householdSize: householdSizeById.get(c.householdId) ?? 1,
      // V3.747: married means a living spouse (V3.743 law), not a stale link.
      // V3.756: a self spouseId is no marriage either (V3.753 law).
      married: c.spouseId !== null && c.spouseId !== c.id && citizenIdSet.has(c.spouseId),
      intelligence: c.attrs.intelligence,
      mood: computeCitizenMood(c, currentMonth),
      recentEvents: (c.memories ?? []).map((m) => m.kind),
      eventMonths: (c.memories ?? []).map((m) => m.month),
      currentMonth,
    });
  const ambitionReserveOf = (c: Citizen) => ambitionProfileOf(c).reserveGold;
  const discretionaryWealth = (c: Citizen) =>
    c.wealth - (wageReserveByOwner.get(c.id) ?? 0) - ambitionReserveOf(c);
  const privateOwnerSet = new Set<number>();
  for (const cube of input.cubes) {
    if (
      cube.owner === 'player' &&
      typeof cube.privateOwnerId === 'number' &&
      citizenById.has(cube.privateOwnerId)
    ) {
      privateOwnerSet.add(cube.privateOwnerId);
    }
  }

  // Check staffed food retail (shop or grand_market) and collect staffed leisure venues
  let hasStaffedFoodSeller = false;
  const venuesByTheme: Record<
    'restaurant' | 'cafe' | 'theater' | 'hotel',
    StaffedVenueSlot[]
  > = {
    restaurant: [],
    cafe: [],
    theater: [],
    hotel: [],
  };

  for (const cube of input.cubes) {
    if (cube.owner !== 'player') continue;
    // V5 Prompt 9 (A2): a degraded building serves no one — its shops do
    // not count as food sellers and its venues host nobody this month.
    if (cube.degraded) continue;
    const ownerId =
      typeof cube.privateOwnerId === 'number' && citizenById.has(cube.privateOwnerId)
        ? cube.privateOwnerId
        : null;
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const s of slots) {
      if (!s.themeId) continue;
      if (!staffedSlots.has(makeSlotKey(cube.id, s.slot))) continue;
      if (s.themeId === 'shop' || s.themeId === 'grand_market') {
        hasStaffedFoodSeller = true;
      }
      if (
        s.themeId === 'restaurant' ||
        s.themeId === 'cafe' ||
        s.themeId === 'theater' ||
        s.themeId === 'hotel'
      ) {
        venuesByTheme[s.themeId].push({
          cubeId: cube.id,
          slot: s.slot,
          themeId: s.themeId,
          ownerId,
          remainingCap: LEISURE_VENUE_MONTHLY_CAP,
        });
      }
    }
  }

  for (const list of Object.values(venuesByTheme)) {
    list.sort((a, b) =>
      a.cubeId !== b.cubeId ? a.cubeId - b.cubeId : a.slot - b.slot
    );
  }

  const stats = createZeroLastMonthStats();
  let totalCitizenSpent = 0;
  let treasuryFoodGain = 0;
  let treasuryLeisureGain = 0;
  // Step-5 hook 1: mood-gated leisure decisions collected here and
  // returned for the caller's single-write-point decision log.
  const decisionRecords: DecisionRecord[] = [];
  const hotelGuests: import('./types').HotelGuestRecord[] = [];
  // Chain Step 5 (D1): the deciding factors of an evaluated venue
  // choice, keyed by citizen — consumed by applyLeisureSpend when
  // the chosen visit actually lands (wiring ON only; stays empty
  // otherwise).
  const pendingChoiceFactors = new Map<
    number,
    { key: string; weight: number }[]
  >();
  let treasuryClothingGain = 0;
  // Chain Step 3, chain-plan element 5 (leather → shoes): the shoes
  // shelf settles into its own treasury line (the clothes line stays
  // clothes-only, so the ledger names what was actually sold).
  let treasuryShoesGain = 0;
  let privateOwnerGains = 0;
  const shopSalesByCube: Record<number, number> = {};
  const bookShopSale = (cubeId: number, ownerShareSilver: number): void => {
    if (ownerShareSilver > 0) {
      shopSalesByCube[cubeId] = (shopSalesByCube[cubeId] ?? 0) + ownerShareSilver / 100;
    }
  };
  let foodUnitsSold = 0;
  let importedFoodUnits = 0;
  const demandVolumes: Record<string, number> = {};
  const supplyVolumes: Record<string, number> = {};

  // 2.2 FOOD SPENDING (essentials BEFORE luxuries)
  // =========================================================================
  // Chain Step 3, chain-plan element 7 (B23) + Mizan م3: the channel is
  // REAL now. Households buy from points of sale — a staffed bakery's
  // bread store, a staffed shop's / grand market's shelf — at the ONE
  // live bourse price of each good (م3: no parallel basics price, no
  // cashier discount; the living allowance is a transfer, never a
  // price). The central warehouse is wholesale-only: no household
  // draws from it. Imports stay the last safety valve in two honest
  // forms: with a point of sale standing, the TREASURY imports the
  // measured shortfall into the warehouse (the restock legs carry it
  // to shelves over the following ticks); with NO point of sale at
  // all, the world market sells through the palace as today (citizens
  // pay the palace 1.5×) — a kingdom with no retail has no shelf for
  // imports to land on, and the cause record says so.
  // Every unmet unit carries its composite cause (foodChannel.ts):
  // the month's stats name the broken links, never a bare shortage.
  const unitCost = computeFoodUnitCost(input.inflationIndex);
  const citizenIdSetForPos = new Set(getCitizens().map((c) => c.id));
  const posList = nextChains
    ? listFoodPointsOfSale(input.cubes, staffedSlots, citizenIdSetForPos)
    : [];
  const retailPrice = (good: RetailFoodKey): number => {
    const live = input.prices?.[good];
    return typeof live === 'number' && live > 0 ? live : BASE_BUY_PRICES[good];
  };
  const cubeByIdForFood = new Map(input.cubes.map((c) => [c.id, c]));
  const distOf = (a: Cube | undefined, b: Cube | undefined): number =>
    a && b ? Math.abs(a.row - b.row) + Math.abs(a.col - b.col) : 0;

  // R4/R14 (smart shopping): the ONE destination comparator for every
  // purchase — nearest first, then the owner's standing, then the
  // buyer's trust in the owner, then cheaper, then (cubeId, slot)
  // for total determinism. ownerId itself is NEVER compared: a crown
  // place and a citizen's place meet on the same reads (crown =
  // reputation 0, trust 0.5 neutral), so there is no owner
  // favouritism by construction.
  interface ShoppingPlace {
    cubeId: number;
    slot: SlotIndex;
    ownerId: number | null;
  }
  // Reputation: the town's regard for the owner = mean PeerAffinity
  // score held toward him by the other citizens (absent entry = 0
  // neutral). The only per-person standing read in live state.
  const ownerReputation = (ownerId: number | null): number => {
    if (ownerId === null) return 0;
    const others = getCitizens().filter((c) => c.id !== ownerId);
    if (others.length === 0) return 0;
    let sum = 0;
    for (const other of others) {
      const entry = other.affinities?.find((p) => p.citizenId === ownerId);
      sum +=
        typeof entry?.score === 'number' && Number.isFinite(entry.score)
          ? entry.score
          : 0;
    }
    return sum / others.length;
  };
  // Trust: buyer -> owner closeness (the codebase's own trust read);
  // a crown place has no owner to trust, so absent = 0.5 neutral.
  const ownerTrust = (buyer: Citizen, ownerId: number | null): number =>
    ownerId === null ? 0.5 : closenessOf(buyer, ownerId);
  const compareShoppingPlaces =
    (
      buyer: Citizen,
      homeCube: Cube | undefined,
      priceOf: (place: ShoppingPlace) => number
    ) =>
    (a: ShoppingPlace, b: ShoppingPlace): number => {
      const dA = distOf(homeCube, cubeByIdForFood.get(a.cubeId));
      const dB = distOf(homeCube, cubeByIdForFood.get(b.cubeId));
      if (dA !== dB) return dA - dB;
      const rA = ownerReputation(a.ownerId);
      const rB = ownerReputation(b.ownerId);
      if (rA !== rB) return rB - rA;
      const tA = ownerTrust(buyer, a.ownerId);
      const tB = ownerTrust(buyer, b.ownerId);
      if (tA !== tB) return tB - tA;
      const pA = priceOf(a);
      const pB = priceOf(b);
      if (pA !== pB) return pA - pB;
      if (a.cubeId !== b.cubeId) return a.cubeId - b.cubeId;
      return a.slot - b.slot;
    };

  // R4: households that went unmet on food this month — recorded
  // here, in the food section (both paths), and read by the leisure
  // and wardrobe sections below. Function-local only: nothing is
  // persisted and no result/stat field is added.
  const householdUnmet = new Set<number>();

  let usedImports = false;
  // Causes-UI sandbox (defect ع-3): causes are collected as records —
  // the sentence plus the root theme explainFoodShortage computed for
  // it — so the root survives into lastMonthStats beside the sentence
  // (foodShortageCauseRoots) instead of being discarded here.
  // Hand-written causes (money / no point of sale / no buyer) record
  // root null: they name their link in words and have no buildable
  // root to deep-link to.
  const foodCauses: Array<{
    sentenceAr: string;
    rootThemeId: ThemeId | null;
  }> = [];
  const foodTrips: FoodTripRecord[] = [];
  let shelfFoodUnitsSold = 0;

  // The treasury import valve (point of sale standing, shelves +
  // warehouse short of the month's mouths): stock lands in the
  // WAREHOUSE as imported crops, priced at the world market's 1.5×
  // the living-cost index unit — the same import price as always,
  // paid by the treasury because the king stocks his market.
  if (posList.length > 0 && nextChains) {
    const shelfTotal = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[]).reduce(
      (s, g) => s + totalShelfStock(nextChains, posList, g),
      0
    );
    const warehouseFood = getTotalFood(nextWarehouse);
    const shortfall = Math.max(0, input.population * FOOD_UNITS_PER_PERSON_MONTH - shelfTotal - warehouseFood);
    if (shortfall > 0) {
      const importUnitPrice = Math.max(1, roundToCopperStep(retailPrice('crops') * 1.5)); // silver, live price
      const affordable = Math.floor(purseValueSilver({ gold: goldSlice.gold, silver: goldSlice.treasurySilver ?? 0 }) / importUnitPrice);
      const units = Math.min(shortfall, affordable);
      if (units > 0) {
        const tx = transferSilverExact(goldSlice, {
          from: 'treasury',
          to: 'palace',
          amountSilver: units * importUnitPrice,
          kind: 'trade',
          labelAr: 'استيراد غذاء إلى مخزن المملكة',
        });
        if (tx.ok) {
          goldSlice = tx.state;
          nextWarehouse.crops = (nextWarehouse.crops ?? 0) + units;
          usedImports = true;
          importedFoodUnits += units;
          stats.importSink += units * importUnitPrice;
        }
      }
    }
  }

  // Monthly quantity law: citizens eat 1 unit/person/day. This pass
  // aggregates the month's daily shelf restocks (the live legs still
  // carry stock day by day): warehouse stock is moved to staffed
  // shelves up to the month's real need, cheapest food first. A
  // private receiver pays the wholesale price to the treasury for
  // every unit moved, exactly as a restock leg's frozen order does;
  // a crown shelf moves its own stock internally. No unit is created.
  if (posList.length > 0 && nextChains) {
    const monthlyNeed = Math.max(0, input.population) * FOOD_UNITS_PER_PERSON_MONTH;
    let shelfAvailable = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[]).reduce(
      (sum, g) => sum + totalShelfStock(nextChains, posList, g), 0);
    const goodsByPrice = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[])
      .sort((a, b) => retailPrice(a) - retailPrice(b));
    for (const good of goodsByPrice) {
      if (shelfAvailable >= monthlyNeed) break;
      for (const pos of posList) {
        if (shelfAvailable >= monthlyNeed) break;
        if (!posGoods(pos).includes(good)) continue;
        const store = chainStoreOf(pos.storeKey);
        if (!store) continue;
        let move = Math.min(
          monthlyNeed - shelfAvailable,
          Math.max(0, Math.floor(nextWarehouse[good] ?? 0)),
          Math.max(0, 600 - (store[good] ?? 0))
        );
        if (move <= 0) continue;
        if (pos.ownerId !== null) {
          const unitWholesale = wholesalePrice(good, input.prices);
          const owner = getCitizens().find((c) => c.id === pos.ownerId);
          const ownerSilver = owner
            ? purseValueSilver({ gold: owner.wealth, silver: owner.wageSilver ?? 0 }) : 0;
          move = Math.min(move, Math.floor(ownerSilver / Math.max(0.5, unitWholesale)));
          if (move <= 0) continue;
          const dueSilver = Math.round(move * unitWholesale * 2) / 2;
          const tx = transferSilverExact(goldSlice, {
            from: 'citizens', to: 'treasury', citizenId: pos.ownerId,
            amountSilver: dueSilver, kind: 'shop',
            labelAr: 'شراء محل خاص غذاء بالجملة', exact: true,
          });
          if (!tx.ok) continue;
          goldSlice = tx.state;
          nextChains.totals.wholesaleToTreasuryGold =
            (nextChains.totals.wholesaleToTreasuryGold ?? 0) + dueSilver / 100;
        }
        nextWarehouse[good] = Math.max(0, (nextWarehouse[good] ?? 0) - move);
        store[good] = (store[good] ?? 0) + move;
        shelfAvailable += move;
      }
    }
    for (const good of Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[]) {
      supplyVolumes[good] = totalShelfStock(nextChains, posList, good);
    }
  }

  // Group citizen ids by household deterministically
  const householdIdsMap = new Map<number, number[]>();
  for (const c of getCitizens()) {
    const arr = householdIdsMap.get(c.householdId);
    if (arr) arr.push(c.id);
    else householdIdsMap.set(c.householdId, [c.id]);
  }
  const sortedHouseholds = Array.from(householdIdsMap.entries()).sort(
    (a, b) => a[0] - b[0]
  );

  // Wealth moves INSIDE the citizens seat (the head funding his wife's
  // shopping trip): total citizen wealth unchanged, both legs named in
  // the trip record — the family's own ledger entry (plan §7-3).
  const moveCitizenWealth = (fromId: number, toId: number, amount: number): void => {
    if (amount <= 0 || fromId === toId) return;
    goldSlice = transferCitizenToCitizenExact(goldSlice, fromId, toId, amount).state;
  };

  for (const [, memberIds] of sortedHouseholds) {
    const memberSet = new Set(memberIds);
    const members = getCitizens().filter((c) => memberSet.has(c.id));
    const householdSize = members.length;
    if (householdSize <= 0) continue;
    const householdFoodNeed = householdSize * FOOD_UNITS_PER_PERSON_MONTH;

    const payers = getOrderedHouseholdPayers(members, currentMonth);
    const totalPayerWealth = payers.reduce((s, p) => s + purseValueSilver({ gold: p.wealth, silver: p.wageSilver ?? 0 }), 0); // silver

    if (posList.length === 0 || !nextChains) {
      // No point of sale in the kingdom (or no chain state supplied by
      // a legacy caller): the palace import channel, exactly as
      // before this element — citizens pay the palace 1.5× per unit.
      usedImports = true;
      let importedThisHousehold = 0;
      let importPaidThisHousehold = 0;
      const fullHouseholdCost = roundToCopperStep(householdFoodNeed * retailPrice('crops') * 1.5); // silver
      if (totalPayerWealth >= fullHouseholdCost) {
        const { shares, total } = buildSequentialShares(payers, fullHouseholdCost);
        let paid = 0;
        if (total > 0 && shares.length > 0) {
          const tx = transferSilverExact(goldSlice, {
            from: 'citizens',
            to: 'palace',
            amountSilver: total,
            citizenShares: shares,
            kind: 'shop',
            labelAr: 'استيراد غذاء للمواطنين',
          });
          if (tx.ok) {
            goldSlice = tx.state;
            paid = tx.movedSilver;
          }
        }
        stats.importSink += paid;
        totalCitizenSpent += paid;
        importPaidThisHousehold = paid;
        importedFoodUnits += householdFoodNeed; importedThisHousehold = householdFoodNeed;
      } else {
        const importUnitCost = Math.max(1, roundToCopperStep(retailPrice('crops') * 1.5)); // silver
        const boughtUnits = Math.min(
          householdFoodNeed,
          Math.floor(totalPayerWealth / importUnitCost)
        );
        if (boughtUnits > 0) {
          const { shares, total } = buildSequentialShares(
            payers,
            boughtUnits * importUnitCost
          );
          let paid = 0;
          if (total > 0 && shares.length > 0) {
            const tx = transferSilverExact(goldSlice, {
              from: 'citizens',
              to: 'palace',
              amountSilver: total,
              citizenShares: shares,
              kind: 'shop',
              labelAr: 'استيراد غذاء للمواطنين',
            });
            if (tx.ok) {
              goldSlice = tx.state;
              paid = tx.movedSilver;
            }
          }
          stats.importSink += paid;
          totalCitizenSpent += paid;
          importPaidThisHousehold = paid;
          importedFoodUnits += boughtUnits; importedThisHousehold = boughtUnits;
        }
        stats.unmetFood += Math.ceil(Math.max(0, householdFoodNeed - boughtUnits) / FOOD_UNITS_PER_PERSON_MONTH);
        // R4: a partially fed (or unfed) household is hungry — no
        // non-food spend for its members this month.
        if (boughtUnits < householdFoodNeed * 0.8) {
          householdUnmet.add(members[0].householdId);
        }
        if (householdFoodNeed - boughtUnits > 0) {
          foodCauses.push({
            sentenceAr:
              'لا نقطة بيع في المملكة (لا محل ولا\nمخبز مُشغّل) — الاستيراد يوزَّع من القصر، ومن\nلا مال له لا يأكل: ابنِ محلًا واشغّله.',
            rootThemeId: null,
          });
        }
      }
      // Matched import is price-neutral (same law as matched world
      // trade, 2026-12-10): only units actually bought count as
      // demand against the imported supply. The unmet remainder here
      // is purse-limited, not scarcity — counting it as crops demand
      // ratcheted the price while food sat unsold.
      demandVolumes.crops = (demandVolumes.crops ?? 0) + importedThisHousehold;
      supplyVolumes.crops = (supplyVolumes.crops ?? 0) + importedThisHousehold;
      // Same retail split as a shelf sale: 70% seller (the treasury as
      // importer of record), 30% palace fee. Without this the import
      // channel starved the treasury and the king could never afford
      // the shop that replaces imports.
      if (importPaidThisHousehold > 0) {
        const sellerShare = retailSellerShare(importPaidThisHousehold);
        if (sellerShare > 0) {
          const txSeller = transferSilverExact(goldSlice, {
            from: 'palace', to: 'treasury', amountSilver: sellerShare,
            kind: 'shop', labelAr: 'حصة الخزينة من استيراد الغذاء', exact: true,
          });
          if (txSeller.ok) {
            goldSlice = txSeller.state;
            treasuryFoodGain += sellerShare;
            stats.foodRevenue += sellerShare;
          }
        }
      }
      // V3.261: imported units are carried home too — same pantry.
      if (importedThisHousehold > 0) {
        addToPantry((payers[0] ?? members[0]).id, 'crops', importedThisHousehold);
      }
      continue;
    }

    // ---- The shelf channel -------------------------------------------
    // The basket: cheapest stocked good first (a real family drops the
    // dear item first), each good from the nearest point of sale that
    // stocks it. Money is the household's own, spent until the need is
    // met, the shelves are empty, or the purse is.
    const homeCube =
      spendingAnchorCube(members[0], cubeByIdForFood) ??
      (payers[0] ? spendingAnchorCube(payers[0], cubeByIdForFood) : undefined);
    const stockedGoods = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[])
      .filter((g) => totalShelfStock(nextChains, posList, g) > 0)
      .sort((a, b) => retailPrice(a) - retailPrice(b));
    const basket = new Map<RetailFoodKey, Array<{ pos: FoodPointOfSale; units: number }>>();
    let remainingNeed = householdFoodNeed;
    let remainingMoney = totalPayerWealth;
    for (const good of stockedGoods) {
      if (remainingNeed <= 0) break;
      const price = retailPrice(good);
      let want = Math.min(remainingNeed, Math.floor(remainingMoney / price));
      if (want <= 0) continue;
      const sellers = posList
        .filter(
          (p) => posGoods(p).includes(good) && shelfStockOf(nextChains, p, good) > 0
        )
        // R14: nearest stocked place first; equidistant sellers break
        // by the owner's standing, then the buyer's trust, then price.
        // The buyer at sort time is the household head (payers[0]) —
        // the buyer is only chosen once the venue is known, and the
        // head is the buyer on a tied path.
        .sort(
          compareShoppingPlaces(payers[0] ?? members[0], homeCube, () =>
            retailPrice(good)
          )
        );
      const legs: Array<{ pos: FoodPointOfSale; units: number }> = [];
      for (const pos of sellers) {
        if (want <= 0) break;
        const take = Math.min(want, shelfStockOf(nextChains, pos, good));
        if (take > 0) {
          legs.push({ pos, units: take });
          want -= take;
        }
      }
      const got = legs.reduce((s, l) => s + l.units, 0);
      if (got > 0) {
        basket.set(good, legs);
        remainingNeed -= got;
        remainingMoney -= got * price;
      }
    }
    const boughtUnits = householdFoodNeed - remainingNeed;
    const totalDue = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[]).reduce(
      (s, g) =>
        s +
        (basket.get(g)?.reduce((a, l) => a + l.units, 0) ?? 0) * retailPrice(g),
      0
    );

    for (const [good, legs] of basket) {
      demandVolumes[good] = (demandVolumes[good] ?? 0) + legs.reduce((a, l) => a + l.units, 0);
    }
    if (remainingNeed > 0) {
      // Only MONEY-BACKED unmet need against EMPTY shelves is price
      // demand (real scarcity). Unmet need while food remains on the
      // shelf is affordability, not scarcity: attributing it all to
      // the cheapest good ratcheted crops to 17.5-23.5 silver (anchor
      // 9) by month 36 despite 400-1136 units in the warehouse
      // (measured 4x6x36, 2026-12-10, after matched-trade fix).
      const shelfNow = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[])
        .reduce((sum, g) => sum + totalShelfStock(nextChains, posList, g), 0);
      const leftoverAfterBasket = shelfNow - boughtUnits;
      // Warehouse food is real available supply too: an empty shelf
      // beside a full warehouse is a shelf-capacity/logistics limit
      // (600/store), not scarcity — v1 of this gate (shelf only)
      // still left crops at 18-19 by month 36 with 408-488 units
      // warehoused (measured balanced 1-3, 2026-12-10).
      const warehouseFood = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[])
        .reduce((sum, g) => sum + Math.max(0, Math.floor(nextWarehouse[g] ?? 0)), 0);
      if (leftoverAfterBasket <= 0 && warehouseFood <= 0 && remainingMoney > 0) {
        const demandGood = stockedGoods[0] ?? 'crops';
        const moneyBacked = Math.min(
          remainingNeed,
          Math.floor(remainingMoney / Math.max(0.5, retailPrice(demandGood)))
        );
        if (moneyBacked > 0) {
          demandVolumes[demandGood] = (demandVolumes[demandGood] ?? 0) + moneyBacked;
        }
      }
    }
    if (boughtUnits <= 0 || totalDue <= 0) {
      stats.unmetFood += householdSize;
      // R4: nothing bought = the household is hungry this month.
      householdUnmet.add(members[0].householdId);
      // The cause: money or stock? If ANY shelf in the kingdom holds
      // food, this household's failure is financial; else walk the
      // cheapest good's chain to its root link.
      const anyStock = stockedGoods.length > 0;
      if (anyStock) {
        foodCauses.push({
          sentenceAr: `أسرة بلا مال كافٍ: الرفوف فيها أكل لكن\nدخل الأسرة لا يغطي سلة الأساسيات — هنا\nتعمل معونة المعيشة (م3).`,
          rootThemeId: null,
        });
      } else {
        const cause = explainFoodShortage({
          good: 'crops',
          cubes: input.cubes,
          warehouse: nextWarehouse,
          chains: nextChains,
          posList,
          staffedSlots,
        });
        foodCauses.push({
          sentenceAr: cause.sentenceAr,
          rootThemeId: cause.rootThemeId,
        });
      }
      continue;
    }

    // The buyer (plan §7-3): the head or his wife — the shorter real
    // path from home to the main venue wins, ties go to the head; the
    // sick and the elderly (60+) are never sent while another adult
    // exists. The trip's venue is the first leg's point of sale.
    const firstLeg = [...basket.values()][0]?.[0];
    const venueCube = firstLeg ? cubeByIdForFood.get(firstLeg.pos.cubeId) : undefined;
    const adults = members.filter((c) => ageYears(c, currentMonth) >= 14);
    const head = payers[0] ?? adults[0];
    let buyer: Citizen | undefined = head;
    if (head && venueCube) {
      const candidates: Citizen[] = [];
      const wife =
        typeof head.spouseId === 'number'
          ? members.find((c) => c.id === head.spouseId)
          : undefined;
      const pushCandidate = (c: Citizen | undefined): void => {
        if (c && ageYears(c, currentMonth) >= 14 && !candidates.includes(c)) {
          candidates.push(c);
        }
      };
      pushCandidate(head);
      pushCandidate(wife);
      for (const a of adults) pushCandidate(a);
      const able = candidates.filter((c) => ageYears(c, currentMonth) < 60);
      const pool = able.length > 0 ? able : candidates;
      let best: Citizen | undefined = pool[0];
      let bestDist = Number.POSITIVE_INFINITY;
      for (const c of pool) {
        const d = distOf(spendingAnchorCube(c, cubeByIdForFood), venueCube);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      buyer = best ?? head;
    }

    // Funding: the payers' shares are computed first; every share that
    // is not the buyer's own moves INTO the buyer's wallet first (the
    // documented internal transfer), then the buyer pays each venue.
    const { shares, total } = buildSequentialShares(payers, totalDue);
    if (total <= 0 || !buyer) {
      stats.unmetFood += householdSize;
      // R4: no able buyer / no money = the household is hungry.
      householdUnmet.add(members[0].householdId);
      foodCauses.push({
        sentenceAr:
          'أسرة بلا بالغ قادر على الشراء أو بلا\nمال — لا رحلة شراء هذا الشهر.',
        rootThemeId: null,
      });
      continue;
    }
    const internalTransfers: Array<{ fromId: number; amount: number }> = [];
    for (const share of shares) {
      if (share.citizenId !== buyer.id && share.amount > 0) {
        moveCitizenWealth(share.citizenId, buyer.id, share.amount);
        internalTransfers.push({ fromId: share.citizenId, amount: share.amount });
      }
    }
    // Pay per point of sale: the retail split of every citizen retail
    // spend in this engine — 30% palace fee, 70% to the seller (the
    // treasury for a crown shop, the owner for a private one). The
    // shelf stock is decremented in the SAME operation: a unit is
    // never sold twice and never below zero.
    let paidTotal = 0;
    let soldUnits = 0;
    for (const [good, legs] of basket) {
      const price = retailPrice(good);
      for (const leg of legs) {
        const due = leg.units * price;
        if (due <= 0) continue;
        const store = chainStoreOf(leg.pos.storeKey);
        if (!store || store[good] < leg.units) continue; // re-verified at payment
        const ownerShare = retailSellerShare(due);
        const sinkShare = due - ownerShare;
        let ok = true;
        if (sinkShare > 0) {
          const txSink = transferSilverExact(goldSlice, {
            from: 'citizens',
            to: 'palace',
            citizenId: buyer.id,
            amountSilver: sinkShare,
            kind: 'shop',
            labelAr: 'رسوم بيع غذاء بالتجزئة',
            exact: true,
          });
          if (!txSink.ok) ok = false;
          else goldSlice = txSink.state;
        }
        if (ok && ownerShare > 0) {
          if (leg.pos.ownerId !== null && leg.pos.ownerId !== buyer.id) {
            moveCitizenWealth(buyer.id, leg.pos.ownerId, ownerShare);
            privateOwnerGains += ownerShare;
          } else if (leg.pos.ownerId === buyer.id) {
            // The family buys from its OWN member's shop: full price is
            // paid (kinship discount forbidden — plan §7 hardening);
            // the owner's share simply stays in the family wallet.
            privateOwnerGains += 0;
          } else {
            const txRev = transferSilverExact(goldSlice, {
              from: 'citizens',
              to: 'treasury',
              citizenId: buyer.id,
              amountSilver: ownerShare,
              kind: 'shop',
              labelAr: 'مبيعات غذاء للمواطنين',
              exact: true,
            });
            if (!txRev.ok) ok = false;
            else {
              goldSlice = txRev.state;
              treasuryFoodGain += ownerShare;
              stats.foodRevenue += ownerShare;
            }
          }
        }
        if (!ok) continue;
        if (leg.pos.ownerId !== null && leg.pos.ownerId !== buyer.id) {
          bookShopSale(leg.pos.cubeId, ownerShare);
        }
        store[good] -= leg.units;
        addToPantry(buyer.id, good, leg.units);
        // Own-shop purchase: only the palace fee actually left the
        // family wallet; the owner's share stayed with the buyer.
        paidTotal +=
          leg.pos.ownerId === buyer.id ? sinkShare : due;
        soldUnits += leg.units;
        foodUnitsSold += leg.units;
        shelfFoodUnitsSold += leg.units;
      }
    }
    totalCitizenSpent += paidTotal;
    const unmet = householdFoodNeed - soldUnits;
    stats.unmetFood += Math.ceil(Math.max(0, unmet) / FOOD_UNITS_PER_PERSON_MONTH);
    // R4: a household below 80% of its monthly food need is hungry.
    if (soldUnits < householdFoodNeed * 0.8) householdUnmet.add(members[0].householdId);
    foodTrips.push({
      householdId: members[0].householdId,
      buyerId: buyer.id,
      venueCubeId: firstLeg?.pos.cubeId ?? null,
      units: soldUnits,
      paidGold: paidTotal / 100, // gold-equivalent of silver paid
      internalTransfers,
    });
    if (unmet > 0) {
      // Partial basket: a cause is ALWAYS recorded (the plan's
      // 100%-causality rule) — money if any shelf still holds food,
      // the producer chain walk if the kingdom's shelves are bare.
      const anyStockLeft = (Object.keys(RETAIL_FOOD_AR) as RetailFoodKey[]).some(
        (g) => totalShelfStock(nextChains, posList, g) > 0
      );
      if (anyStockLeft) {
        foodCauses.push({
          sentenceAr:
            'نفد مال الأسرة قبل اكتمال السلة — الأكل\nموجود على الرفوف والمال هو الحلقة المكسورة.',
          rootThemeId: null,
        });
      } else {
        const cause = explainFoodShortage({
          good: 'crops',
          cubes: input.cubes,
          warehouse: nextWarehouse,
          chains: nextChains,
          posList,
          staffedSlots,
        });
        foodCauses.push({
          sentenceAr: cause.sentenceAr,
          rootThemeId: cause.rootThemeId,
        });
      }
    }
  }
  stats.shelfFoodUnitsSold = shelfFoodUnitsSold;
  // Dedupe by sentence (first occurrence wins, as the old Set did),
  // cap at 6, and store sentences and roots as aligned arrays.
  const dedupedCauses: typeof foodCauses = [];
  for (const cause of foodCauses) {
    if (dedupedCauses.some((c) => c.sentenceAr === cause.sentenceAr)) {
      continue;
    }
    dedupedCauses.push(cause);
    if (dedupedCauses.length >= 6) break;
  }
  stats.foodShortageCauses = dedupedCauses.map((c) => c.sentenceAr);
  stats.foodShortageCauseRoots = dedupedCauses.map((c) => c.rootThemeId);

  // =========================================================================
  // 2.3 & 2.4 LEISURE SPENDING (aged 15+, max 1 spend/month, venue cap 20/month)
  // =========================================================================
  // R14: the venue is the NEAREST stocked place for the need — the
  // same destination comparator as the food shelf (distance, then
  // owner standing, then buyer trust, then price, then cube/slot).
  // A far venue never wins over a near one on cube order alone.
  const LEISURE_PRICES: Record<
    'restaurant' | 'cafe' | 'theater' | 'hotel',
    number
  > = { restaurant: 6, cafe: 4, theater: 3, hotel: 15 };
  const pickAvailableVenue = (
    theme: 'restaurant' | 'cafe' | 'theater' | 'hotel',
    buyer: Citizen,
    homeCube: Cube | undefined
  ): StaffedVenueSlot | null => {
    // V5 Prompt 8: a restaurant/cafe with an empty kitchen store cannot
    // serve — the venue is honestly unavailable, never "open but fake".
    const ranked = venuesByTheme[theme]
      .filter((v) => v.remainingCap > 0 && venueStock(v) > 0)
      .sort(
        compareShoppingPlaces(buyer, homeCube, () => LEISURE_PRICES[theme])
      );
    return ranked[0] ?? null;
  };

  const applyLeisureSpend = (
    citizenId: number,
    venue: StaffedVenueSlot,
    price: number
  ): boolean => {
    const citizen = getCitizens().find((c) => c.id === citizenId);
    if (!citizen) return false;
    const spend = Math.min(purseValueSilver({ gold: citizen.wealth, silver: citizen.wageSilver ?? 0 }), price);
    if (spend < price || spend <= 0) return false;

    const ownerShare = retailSellerShare(spend);
    const sinkShare = spend - ownerShare;
    const ownerExists =
      venue.ownerId !== null && getCitizens().some((c) => c.id === venue.ownerId);

    // 1. Transfer 30% leisure sink: citizens -> palace via transferGold
    let nextSlice = goldSlice;
    if (sinkShare > 0) {
      const txSink = transferSilverExact(nextSlice, {
        from: 'citizens',
        to: 'palace',
        citizenId,
        amountSilver: sinkShare,
        kind: 'shop',
        labelAr: 'رسوم إنفاق ترفيهي',
        exact: true,
      });
      if (!txSink.ok) return false;
      nextSlice = txSink.state;
    }

    // 2. Transfer 70% venue revenue: intra-citizens (private owner) or citizens -> treasury (royal)
    if (ownerShare > 0) {
      if (ownerExists && venue.ownerId !== null) {
        if (venue.ownerId !== citizenId) {
          // Intra-account transfer within 'citizens' (total citizenWealth unchanged)
          nextSlice = transferCitizenToCitizenExact(nextSlice, citizenId, venue.ownerId!, ownerShare).state;
        }
        privateOwnerGains += ownerShare;
      } else {
        const txRev = transferSilverExact(nextSlice, {
          from: 'citizens',
          to: 'treasury',
          citizenId,
          amountSilver: ownerShare,
          kind: 'shop',
          labelAr: 'إنفاق المواطنين: مطاعم وترفيه وفنادق',
          exact: true,
        });
        if (!txRev.ok) return false;
        nextSlice = txRev.state;
        treasuryLeisureGain += ownerShare;
        stats.leisureRevenue += ownerShare;
      }
    }

    // V5 Prompt 8: a paid restaurant/cafe visit consumes ONE real
    // prepared unit from the venue's own store — the citizen eats what
    // was actually cooked. Checked before anything is committed: if the
    // kitchen ran dry between picking and paying, the spend fails whole.
    if (nextChains && (venue.themeId === 'restaurant' || venue.themeId === 'cafe')) {
      const store = chainStoreOf(makeSlotKey(venue.cubeId, venue.slot));
      if (!store) return false;
      if (venue.themeId === 'restaurant') {
        if (store.meal <= 0) return false;
        store.meal -= 1;
        nextChains.totals.mealsConsumedByCitizens += 1;
      } else {
        if (store.drink <= 0) return false;
        store.drink -= 1;
        nextChains.totals.drinksConsumedByCitizens += 1;
      }
    }

    // V5 Prompt 6 Element 4: Remember the visited leisure venue cube (only on successful spend)
    nextSlice = {
      ...nextSlice,
      citizens: (nextSlice.citizens ?? []).map((c) =>
        c.id === citizenId ? { ...c, preferredVenueCubeId: venue.cubeId } : c
      ),
    };

    goldSlice = nextSlice;
    if (venue.themeId === 'hotel') {
      hotelGuests.push({
        citizenId, cubeId: venue.cubeId, slot: venue.slot,
        month: currentMonth, paidSilver: spend,
      });
    }
    venue.remainingCap -= 1;
    totalCitizenSpent += spend;
    stats.leisureSink += sinkShare;
    // Chain Step 5 (D1 -> D2): a served visit is a REAL outcome the
    // citizen learns from. Recorded (wiring ON only) with the
    // venue's real theme first and the real price paid; the
    // engine's deciding factors ride along when this visit came
    // from an evaluated choice. The monthly fold (modelWiring)
    // turns this record into the citizen's own evidence.
    if (input.citizenLearningEnabled === true) {
      const engineFactors = pendingChoiceFactors.get(citizenId);
      pendingChoiceFactors.delete(citizenId);
      decisionRecords.push({
        citizenId,
        month: currentMonth,
        action: 'leisure_visit',
        factors: [
          { key: venue.themeId, weight: price },
          ...(engineFactors ?? []).filter((f) => f.key !== venue.themeId),
        ].slice(0, 4),
        outcome: 1,
      });
    }
    return true;
  };

  const sortedCitizenIds = getCitizens()
    .map((c) => c.id)
    .sort((a, b) => a - b);

  for (const cid of sortedCitizenIds) {
    const citizen = getCitizens().find((c) => c.id === cid);
    if (!citizen) continue;
    if (ageYears(citizen, currentMonth) < 15) continue;
    // R14: the citizen's home cube anchors every destination choice.
    const homeCube = spendingAnchorCube(citizen, cubeByIdForFood);

    // V5 Prompt 10 (E5, B12 foundation): mood colours leisure — it is a
    // pure function of the citizen's real memories, so this is fully
    // inspectable. Deep mourning (a fresh death in the family dominates
    // his memories) skips leisure entirely this month; a citizen in a
    // celebratory mood does not leave his favourite venue to the ~70%
    // hash — he goes. Ordinary moods change NOTHING (legacy behaviour).
    const mood = computeCitizenMood(citizen, currentMonth);
    if (mood <= MOOD_MOURNING_THRESHOLD) {
      // Step-5 hook 1: a consequential decision (leisure skipped in
      // mourning) — recorded for the caller's decision log.
      decisionRecords.push({
        citizenId: citizen.id,
        month: currentMonth,
        action: 'leisure_skipped_mourning',
        factors: [{ key: 'mood', weight: mood }],
        outcome: 0,
      });
      continue;
    }
    const isCelebrating = mood >= MOOD_CELEBRATION_THRESHOLD;
    if (isCelebrating) {
      decisionRecords.push({
        citizenId: citizen.id,
        month: currentMonth,
        action: 'leisure_guaranteed_celebration',
        factors: [{ key: 'mood', weight: mood }],
        outcome: 1,
      });
    }

    // R4: a household that went unmet on food this month spends on
    // NOTHING but food — no theater, no hotel, no clothes, no shoes.
    // Restaurant/cafe serve a real meal, so they stay open to him.
    const householdHungry = householdUnmet.has(citizen.householdId);
    // Element 2.4: intelligence >= 65 skips luxury (theater/hotel) while saving toward land
    const isSmartSaver =
      citizen.attrs.intelligence >= 65 && !privateOwnerSet.has(citizen.id);
    // V5 Prompt 9 (E2 + طباع مالية): class bends the leisure basket, and
    // a stingy temperament (Prompt 5 trait) never pays for theater/hotel.
    const cls = classById.get(cid) ?? 'working';
    // S2: both steps of the stingy side of the generosity axis skip
    // paid theater/hotel leisure (the pole 'stingy' and the lean 'tight').
    const isStingy =
      citizen.traits?.generosity === 'stingy' ||
      citizen.traits?.generosity === 'tight';
    const hotelMinWealth =
      cls === 'investor' || cls === 'rich'
        ? 150
        : cls === 'middle'
          ? 200
          : cls === 'working'
            ? 260
            : 320;
    // Element 2.4: intelligence < 35 takes probabilistic leisure chances twice
    const leisureAttempts = citizen.attrs.intelligence < 35 ? 2 : 1;

    let spent = false;
    let triedHotel = false;

    // V5 Prompt 6 Element 4: ~70% of months (deterministic hash), revisit preferred staffed leisure venue
    // V5 Prompt 10: a celebrating citizen (mood >= threshold) always attempts the revisit.
    if (
      citizen.preferredVenueCubeId !== null &&
      (shouldVisitPreferredVenue(citizen.id, currentMonth) || isCelebrating)
    ) {
      const prefCubeId = citizen.preferredVenueCubeId;
      // R14: among the preferred cube's venues, the nearest-ranked
      // one serves (same cube => the standing/trust tiebreaks
      // decide); the habit itself is kept, only the which-venue
      // part becomes nearest.
      const pickPreferredVenue = (
        theme: 'restaurant' | 'cafe' | 'theater' | 'hotel'
      ): StaffedVenueSlot | null => {
        const ranked = venuesByTheme[theme]
          .filter(
            (v) => v.cubeId === prefCubeId && v.remainingCap > 0 && venueStock(v) > 0
          )
          .sort(
            compareShoppingPlaces(citizen, homeCube, () => LEISURE_PRICES[theme])
          );
        return ranked[0] ?? null;
      };
      const prefRest = pickPreferredVenue('restaurant');
      const prefCafe = pickPreferredVenue('cafe');
      const prefTheater = pickPreferredVenue('theater');
      const prefHotel = pickPreferredVenue('hotel');

      if (prefRest && discretionaryWealth(citizen) >= 30) {
        spent = applyLeisureSpend(citizen.id, prefRest, 6);
      } else if (prefCafe && discretionaryWealth(citizen) >= 30) {
        spent = applyLeisureSpend(citizen.id, prefCafe, 4);
      } else if (
        prefTheater &&
        !householdHungry &&
        !isSmartSaver &&
        !isStingy &&
        discretionaryWealth(citizen) >= 20
      ) {
        spent = applyLeisureSpend(citizen.id, prefTheater, 3);
      } else if (
        prefHotel &&
        !householdHungry &&
        !isSmartSaver &&
        !isStingy &&
        discretionaryWealth(citizen) >= hotelMinWealth
      ) {
        triedHotel = true;
        for (let attempt = 0; attempt < leisureAttempts; attempt++) {
          if (rng() < 0.05) {
            spent = applyLeisureSpend(citizen.id, prefHotel, 15);
            if (spent) break;
          }
        }
      }
    }

    // Chain Step 5 (D1): with the learning wiring ON, the citizen's
    // learned venue priors may reorder the dining choice below —
    // but only where his legacy basket already offers him a REAL
    // choice (both venues exist and can serve this month, and both
    // are in his class's basket: the restaurant-first classes), only
    // under the engine's Q2 umbrella (a dense prior flips, a weak
    // one never does), and only by attempting the flipped venue
    // FIRST at its real price. No flip — or a failed attempt —
    // leaves the legacy block below fully in charge, and with the
    // wiring OFF this whole block is skipped: legacy bit-for-bit.
    if (!spent && discretionaryWealth(citizen) >= 30 && input.citizenLearningEnabled === true) {
      let legacyFirst: 'restaurant' | 'cafe' | null = null;
      let alternative: 'restaurant' | 'cafe' | null = null;
      if (cls === 'rich' || cls === 'investor') {
        legacyFirst = 'restaurant';
        alternative = 'cafe';
      } else if (
        cls !== 'working' &&
        cls !== 'unemployed' &&
        citizen.attrs.social >= 40
      ) {
        legacyFirst = 'restaurant';
        alternative = 'cafe';
      }
      if (legacyFirst && alternative) {
        const firstVenue = pickAvailableVenue(legacyFirst, citizen, homeCube);
        const altVenue = pickAvailableVenue(alternative, citizen, homeCube);
        if (firstVenue && altVenue) {
          const evaluation = evaluateVenueChoice(
            citizen,
            [
              { theme: legacyFirst, baseScore: 20 },
              { theme: alternative, baseScore: 10 },
            ],
            mood
          );
          if (
            evaluation &&
            evaluation.chosen.contextKey === `leisure:${alternative}`
          ) {
            pendingChoiceFactors.set(citizen.id, evaluation.topFactors);
            spent = applyLeisureSpend(
              citizen.id,
              altVenue,
              ({ restaurant: 6, cafe: 4 } as Record<string, number>)[alternative]
            );
            if (!spent) pendingChoiceFactors.delete(citizen.id);
          }
        }
      }
    }

    // 1. Dining: wealth >= 30. V5 Prompt 9 (E2): the basket differs by
    // class — rich & investors demand the restaurant's quality first;
    // working & unemployed protect their coins at the café unless they
    // are truly comfortable (>= 60) and no café can serve them; the
    // middle class keeps the social-based choice it always had.
    if (!spent && discretionaryWealth(citizen) >= 30) {
      if (cls === 'rich' || cls === 'investor') {
        const rest = pickAvailableVenue('restaurant', citizen, homeCube);
        if (rest) {
          spent = applyLeisureSpend(citizen.id, rest, 6);
        } else {
          const cafe = pickAvailableVenue('cafe', citizen, homeCube);
          if (cafe) {
            spent = applyLeisureSpend(citizen.id, cafe, 4);
          }
        }
      } else if (cls === 'working' || cls === 'unemployed') {
        const cafe = pickAvailableVenue('cafe', citizen, homeCube);
        if (cafe) {
          spent = applyLeisureSpend(citizen.id, cafe, 4);
        } else if (discretionaryWealth(citizen) >= 60) {
          const rest = pickAvailableVenue('restaurant', citizen, homeCube);
          if (rest) {
            spent = applyLeisureSpend(citizen.id, rest, 6);
          }
        }
      } else if (citizen.attrs.social >= 40) {
        const rest = pickAvailableVenue('restaurant', citizen, homeCube);
        if (rest) {
          spent = applyLeisureSpend(citizen.id, rest, 6);
        } else {
          const cafe = pickAvailableVenue('cafe', citizen, homeCube);
          if (cafe) {
            spent = applyLeisureSpend(citizen.id, cafe, 4);
          }
        }
      } else {
        const cafe = pickAvailableVenue('cafe', citizen, homeCube);
        if (cafe) {
          spent = applyLeisureSpend(citizen.id, cafe, 4);
        }
      }
    }

    // 2. Theater: spend 3 (not smart-saver, not stingy). V5 Prompt 9:
    // working & unemployed only go when comfortably above essentials.
    // R4: a hungry household never spends on theater.
    const theaterMinWealth =
      cls === 'working' || cls === 'unemployed' ? 35 : 20;
    if (
      !spent &&
      !householdHungry &&
      !isSmartSaver &&
      !isStingy &&
      discretionaryWealth(citizen) >= theaterMinWealth
    ) {
      const theater = pickAvailableVenue('theater', citizen, homeCube);
      if (theater) {
        spent = applyLeisureSpend(citizen.id, theater, 3);
      }
    }

    // 3. Hotel stay: class-scaled wealth gate -> 5% monthly chance, spend 15 (not smart-saver/stingy; 2 rolls if intel < 35)
    // R4: a hungry household never spends on a hotel.
    if (
      !spent &&
      !triedHotel &&
      !householdHungry &&
      !isSmartSaver &&
      !isStingy &&
      discretionaryWealth(citizen) >= hotelMinWealth
    ) {
      const hotel = pickAvailableVenue('hotel', citizen, homeCube);
      if (hotel) {
        for (let attempt = 0; attempt < leisureAttempts; attempt++) {
          if (rng() < 0.05) {
            spent = applyLeisureSpend(citizen.id, hotel, 15);
            if (spent) break;
          }
        }
      }
    }
  }

  // =========================================================================
  // 2.5 V5 Prompt 8: WARDROBE — monthly wear, then clothing-shop purchases
  // =========================================================================
  if (nextChains) {
    // Wear accrues once per monthly pass, on the outfit being worn AND
    // on the shoes (a citizen with shoes but no outfit ages his shoes
    // too — the old condition skipped him entirely).
    goldSlice = {
      ...goldSlice,
      citizens: getCitizens().map((c) =>
        c.wardrobe
          ? // V3.353: after this month's wear, a citizen whose outfit
            // wore out (or who wears none) puts on a wearable spare
            // from his own wardrobe BEFORE any purchase below — he
            // never pays for a new outfit while a wearable one sits
            // in his wardrobe. The spare does not age this pass: it
            // was not worn during the month that just settled.
            { ...c, wardrobe: rewearWardrobeOutfit(ageWardrobeOneMonth(c.wardrobe)) }
          : c
      ),
    };

    // Staffed clothing shops, deterministic order (cube, then slot).
    const clothingShops: Array<{
      cubeId: number;
      slot: SlotIndex;
      ownerId: number | null;
      key: string;
    }> = [];
    for (const cube of input.cubes) {
      if (cube.owner !== 'player') continue;
      // V5 Prompt 9 (A2): a degraded clothing shop sells nothing.
      if (cube.degraded) continue;
      const ownerId =
        typeof cube.privateOwnerId === 'number' && citizenById.has(cube.privateOwnerId)
          ? cube.privateOwnerId
          : null;
      const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
        { slot: 0, themeId: cube.themeId },
        { slot: 1, themeId: cube.secondThemeId },
      ];
      for (const s of slots) {
        if (s.themeId !== 'clothing_shop') continue;
        if (!staffedSlots.has(makeSlotKey(cube.id, s.slot))) continue;
        clothingShops.push({
          cubeId: cube.id,
          slot: s.slot,
          ownerId,
          key: makeSlotKey(cube.id, s.slot),
        });
      }
    }
    clothingShops.sort((a, b) => (a.cubeId !== b.cubeId ? a.cubeId - b.cubeId : a.slot - b.slot));

    if (clothingShops.length > 0) {
      for (const cid of sortedCitizenIds) {
        const citizen = getCitizens().find((c) => c.id === cid);
        if (!citizen) continue;
        if (ageYears(citizen, currentMonth) < 15) continue;
        // Buys only when he has nothing wearable on his back — clothes are
        // a need renewed by wear, not a monthly luxury drain.
        if (currentOutfit(citizen)) continue;
        // R4: a hungry household buys food, never clothes — the
        // driving need this month is food, not the wardrobe.
        if (householdUnmet.has(citizen.householdId)) continue;
        // B22: the outfit costs the LIVE bourse price of clothes at
        // purchase time — never the abolished fixed 15.
        const clothingPrice = derivedClothingPrice(input.prices);
        if (purseValueSilver({ gold: citizen.wealth, silver: citizen.wageSilver ?? 0 }) < clothingPrice + (CLOTHING_BUY_RESERVE + (wageReserveByOwner.get(citizen.id) ?? 0)) * 100) continue;
        // R14: the NEAREST stocked clothing shop serves him — same
        // destination comparator as food and leisure.
        const outfitHomeCube = spendingAnchorCube(citizen, cubeByIdForFood);
        const shop = clothingShops
          .filter((s) => (chainStoreOf(s.key)?.clothes ?? 0) > 0)
          .sort(
            compareShoppingPlaces(citizen, outfitHomeCube, () => clothingPrice)
          )[0];
        if (!shop) break;

        // Money movement: the seller keeps the whole price since
        // V3.121 (retailSellerShare), so the palace sink is zero;
        // the price goes to the shop owner (private) or treasury
        // (royal) through the audited transfers — no gold is minted.
        const spend = clothingPrice;
        const ownerShare = retailSellerShare(spend);
        const sinkShare = spend - ownerShare;
        let nextSlice = goldSlice;
        let ok = true;
        if (sinkShare > 0) {
          const txSink = transferSilverExact(nextSlice, {
            from: 'citizens',
            to: 'palace',
            citizenId: cid,
            amountSilver: sinkShare,
            kind: 'shop',
            labelAr: 'رسوم شراء ملابس',
            exact: true,
          });
          if (!txSink.ok) ok = false;
          else nextSlice = txSink.state;
        }
        if (ok && ownerShare > 0) {
          const ownerExists =
            shop.ownerId !== null && getCitizens().some((c) => c.id === shop.ownerId);
          if (ownerExists && shop.ownerId !== null) {
            if (shop.ownerId !== cid) {
              nextSlice = transferCitizenToCitizenExact(nextSlice, cid, shop.ownerId!, ownerShare).state;
              privateOwnerGains += ownerShare;
            }
            // V3.378: buying from his OWN shop transfers nothing —
            // the seller share stays in his wallet, so it is not a
            // private-owner gain (the food path already records 0).
            // Counting it inflated privateOwnerGains by a share that
            // never moved, while the view rightly says no money moves.
          } else {
            const txRev = transferSilverExact(nextSlice, {
              from: 'citizens',
              to: 'treasury',
              citizenId: cid,
              amountSilver: ownerShare,
              kind: 'shop',
              labelAr: 'شراء ملابس المواطنين',
              exact: true,
            });
            if (!txRev.ok) ok = false;
            else {
              nextSlice = txRev.state;
              treasuryClothingGain += ownerShare;
            }
          }
        }
        if (!ok) continue;

        // Re-verify the shelf BEFORE committing the gold slice: money and
        // goods move together or not at all.
        const store = chainStoreOf(shop.key);
        if (!store || store.clothes <= 0) continue;
        goldSlice = nextSlice;
        if (shop.ownerId !== null && shop.ownerId !== cid) bookShopSale(shop.cubeId, ownerShare);
        store.clothes -= 1;
        nextChains.totals.clothesSoldToCitizens += 1;
        // V3.378: own-shop — only the palace fee (zero since V3.121)
        // left his wallet; the full price is not citizen spending.
        totalCitizenSpent += shop.ownerId === cid ? sinkShare : spend;
        stats.leisureSink += sinkShare;

        // The bought outfit goes on the citizen's back immediately. A
        // full wardrobe sheds a worn-out outfit to make room (history of
        // rags is not kept once it is truly unwearable AND replaced).
        const buyer = getCitizens().find((c) => c.id === cid);
        if (buyer) {
          const wardrobe = getWardrobe(buyer);
          const outfits = [...wardrobe.outfits];
          if (outfits.length >= MAX_OUTFITS_PER_CITIZEN) {
            const wornIdx = outfits.findIndex((o) => o.wear >= WEAR_MAX);
            if (wornIdx >= 0) outfits.splice(wornIdx, 1);
            else outfits.shift();
          }
          outfits.push(
            makePurchasedOutfit(cid, outfits.length + 1, citizen.wealth, currentMonth)
          );
          // Chain-plan element 5: buying an outfit must NOT delete the
          // citizen's shoes — the wardrobe object is replaced whole, so
          // the shoes ride along (the old code dropped them).
          const nextWardrobe = {
            outfits,
            current: outfits.length - 1,
            shoes: wardrobe.shoes ?? null,
          };
          goldSlice = {
            ...goldSlice,
            citizens: getCitizens().map((c) =>
              c.id === cid ? { ...c, wardrobe: nextWardrobe } : c
            ),
          };
        }
      }
    }

    // ── Chain Step 3, chain-plan element 5 (leather → shoes): the
    // SECOND shelf — shoes. The same shops, the same deterministic
    // order, the same money movement as outfits (whole price to
    // owner/treasury, palace zero), the same live-price rule (the shoes price
    // of the day, derivedShoesPrice) and the same reserve. A citizen
    // buys only when he has no wearable shoes — shoes are a need
    // renewed by wear, not a monthly luxury drain. One pair at a time:
    // buying replaces the worn-out pair (the old pair is history).
    if (clothingShops.length > 0) {
      for (const cid of sortedCitizenIds) {
        const citizen = getCitizens().find((c) => c.id === cid);
        if (!citizen) continue;
        if (ageYears(citizen, currentMonth) < 15) continue;
        if (currentShoes(citizen)) continue;
        // R4: a hungry household buys food, never shoes.
        if (householdUnmet.has(citizen.householdId)) continue;
        const shoesPrice = derivedShoesPrice(input.prices);
        if (purseValueSilver({ gold: citizen.wealth, silver: citizen.wageSilver ?? 0 }) < shoesPrice + (CLOTHING_BUY_RESERVE + (wageReserveByOwner.get(citizen.id) ?? 0)) * 100) continue;
        // R14: the NEAREST stocked clothing shop serves him.
        const shoesHomeCube = spendingAnchorCube(citizen, cubeByIdForFood);
        const shop = clothingShops
          .filter((s) => (chainStoreOf(s.key)?.shoes ?? 0) > 0)
          .sort(
            compareShoppingPlaces(citizen, shoesHomeCube, () => shoesPrice)
          )[0];
        if (!shop) break;

        const spend = shoesPrice;
        const ownerShare = retailSellerShare(spend);
        const sinkShare = spend - ownerShare;
        let nextSlice = goldSlice;
        let ok = true;
        if (sinkShare > 0) {
          const txSink = transferSilverExact(nextSlice, {
            from: 'citizens',
            to: 'palace',
            citizenId: cid,
            amountSilver: sinkShare,
            kind: 'shop',
            labelAr: 'رسوم شراء أحذية',
            exact: true,
          });
          if (!txSink.ok) ok = false;
          else nextSlice = txSink.state;
        }
        if (ok && ownerShare > 0) {
          const ownerExists =
            shop.ownerId !== null && getCitizens().some((c) => c.id === shop.ownerId);
          if (ownerExists && shop.ownerId !== null) {
            if (shop.ownerId !== cid) {
              nextSlice = transferCitizenToCitizenExact(nextSlice, cid, shop.ownerId!, ownerShare).state;
              privateOwnerGains += ownerShare;
            }
            // V3.378: buying from his OWN shop transfers nothing —
            // the seller share stays in his wallet, so it is not a
            // private-owner gain (the food path already records 0).
            // Counting it inflated privateOwnerGains by a share that
            // never moved, while the view rightly says no money moves.
          } else {
            const txRev = transferSilverExact(nextSlice, {
              from: 'citizens',
              to: 'treasury',
              citizenId: cid,
              amountSilver: ownerShare,
              kind: 'shop',
              labelAr: 'شراء أحذية المواطنين',
              exact: true,
            });
            if (!txRev.ok) ok = false;
            else {
              nextSlice = txRev.state;
              treasuryShoesGain += ownerShare;
            }
          }
        }
        if (!ok) continue;

        // Re-verify the shelf BEFORE committing the gold slice: money
        // and goods move together or not at all.
        const store = chainStoreOf(shop.key);
        if (!store || store.shoes <= 0) continue;
        goldSlice = nextSlice;
        if (shop.ownerId !== null && shop.ownerId !== cid) bookShopSale(shop.cubeId, ownerShare);
        store.shoes -= 1;
        nextChains.totals.shoesSoldToCitizens += 1;
        totalCitizenSpent += shop.ownerId === cid ? sinkShare : spend;
        stats.leisureSink += sinkShare;

        // The bought pair goes on the citizen's feet immediately.
        const buyer = getCitizens().find((c) => c.id === cid);
        if (buyer) {
          const wardrobe = getWardrobe(buyer);
          const nextWardrobe = {
            ...wardrobe,
            shoes: makePurchasedShoes(cid, 1, citizen.wealth, currentMonth),
          };
          goldSlice = {
            ...goldSlice,
            citizens: getCitizens().map((c) =>
              c.id === cid ? { ...c, wardrobe: nextWardrobe } : c
            ),
          };
        }
      }
    }
  }


  // 2.6 V3.147 HUMAN NEEDS: each fed household has ONE specific need
  // this month (coal warmth, wool clothing, tea, honey, brick/glass
  // housing, steel/rubber/gears tools). It buys 1 unit from a real
  // staffed shop shelf at the live price, above a reserve, preferring
  // the named good and falling back to its substitute; hungry
  // households buy food only. Unmet needs are recorded by good so the
  // signal engine can found the missing specialization producer.
  // Money and stock move together; seller receives full price.
  if (nextChains) {
    const needShops = listFoodPointsOfSale(input.cubes, staffedSlots, citizenIdSet)
      .filter((pos) => pos.themeId === 'shop' || pos.themeId === 'grand_market');
    const heads = new Map<number, Citizen>();
    for (const c of getCitizens()) {
      if (ageYears(c, currentMonth) < 15) continue;
      const cur = heads.get(c.householdId);
      if (!cur || c.id < cur.id) heads.set(c.householdId, c);
    }
    stats.humanNeedUnmet = {};
    stats.humanNeedBought = {};
    stats.humanNeedGroupBuys = 0;
    stats.humanNeedObserved = 0; stats.humanNeedSubstituteBought = 0;
    stats.humanNeedDelivered = 0; stats.humanNeedCompostSeeds = 0; stats.humanNeedLoopReturns = {};
    let consumedFoodDrinkUnits = 0;
    const consumedByGood: Record<string, number> = {};
    // V3.148 cooperative group buying: count fed households needing
    // each specific good first; >=3 form one cooperative contract
    // at a capped 10% bulk price (anti-inflation, limited). Seller
    // receives the agreed price, stock/demand stay unit-honest.
    const needGroupSize = new Map<string, number>();
    for (const head of heads.values()) {
      if (householdUnmet.has(head.householdId)) continue;
      const g = householdNeedThisMonth(head.householdId, currentMonth).good;
      needGroupSize.set(g, (needGroupSize.get(g) ?? 0) + 1);
    }
    for (const head of [...heads.values()].sort((a, b) => a.id - b.id)) {
      if (householdUnmet.has(head.householdId)) continue;
      const citizen = getCitizens().find((c) => c.id === head.id);
      if (!citizen) continue;
      const need = householdNeedThisMonth(citizen.householdId, currentMonth);
      const purse = purseValueSilver({ gold: citizen.wealth, silver: citizen.wageSilver ?? 0 });
      const stockOf = (good: string) => needShops.reduce((sum, pos) => sum + Math.max(0, (chainStoreOf(pos.storeKey) as any)?.[good] ?? 0), 0);
      const rawPriceOf = (good: string) => Math.max(0, Math.round((input.prices as any)?.[good] ?? (BASE_BUY_PRICES as any)[good] ?? 0));
      const priceOf = (good: string) => groupBuyPrice(rawPriceOf(good), needGroupSize.get(need.good) ?? 0);
      const ambition = ambitionProfileOf(citizen);
      const choice = chooseNeedGood(need, stockOf as any, priceOf as any, purse, 200, {
        substituteOnly: ambition.saving && citizen.wealth < ambition.reserveGold,
      });
      stats.humanNeedObserved = (stats.humanNeedObserved ?? 0) + 1;
      demandVolumes[need.good] = (demandVolumes[need.good] ?? 0) + 1;
      if (!choice) {
        stats.humanNeedUnmet[need.good] = (stats.humanNeedUnmet[need.good] ?? 0) + 1;
        continue;
      }
      const shop = needShops.find((pos) => ((chainStoreOf(pos.storeKey) as any)?.[choice.good] ?? 0) >= 1);
      if (!shop) { stats.humanNeedUnmet[need.good] = (stats.humanNeedUnmet[need.good] ?? 0) + 1; continue; }
      const price = priceOf(choice.good);
      let nextSlice = goldSlice; let ok = true;
      if (shop.ownerId !== null && getCitizens().some((c) => c.id === shop.ownerId)) {
        if (shop.ownerId !== citizen.id) {
          nextSlice = transferCitizenToCitizenExact(nextSlice, citizen.id, shop.ownerId!, price).state;
        }
        privateOwnerGains += price;
      } else {
        const tx = transferSilverExact(nextSlice, { from: 'citizens', to: 'treasury', citizenId: citizen.id, amountSilver: price, kind: 'shop', labelAr: `احتياج إنسان: ${need.needAr}`, exact: true });
        if (!tx.ok) ok = false; else { nextSlice = tx.state; treasuryFoodGain += price; }
      }
      if (!ok) { stats.humanNeedUnmet[need.good] = (stats.humanNeedUnmet[need.good] ?? 0) + 1; continue; }
      const store = chainStoreOf(shop.storeKey) as any;
      if (!store || (store[choice.good] ?? 0) < 1) { stats.humanNeedUnmet[need.good] = (stats.humanNeedUnmet[need.good] ?? 0) + 1; continue; }
      goldSlice = nextSlice;
      store[choice.good] -= 1;
      totalCitizenSpent += price;
      if (shop.ownerId !== null && shop.ownerId !== citizen.id) bookShopSale(shop.cubeId, price);
      stats.humanNeedBought[choice.good] = (stats.humanNeedBought[choice.good] ?? 0) + 1;
      if (price < rawPriceOf(choice.good)) stats.humanNeedGroupBuys = (stats.humanNeedGroupBuys ?? 0) + 1;
      if (choice.isSubstitute) stats.humanNeedSubstituteBought = (stats.humanNeedSubstituteBought ?? 0) + 1;
      stats.humanNeedDelivered = (stats.humanNeedDelivered ?? 0) + 1;
      if (need.kind === 'food' || need.kind === 'drink') consumedFoodDrinkUnits += 1;
      consumedByGood[choice.good] = (consumedByGood[choice.good] ?? 0) + 1;
      goldSlice = { ...goldSlice, citizens: getCitizens().map((c) => c.householdId === citizen.householdId
        ? { ...c, needComfortMonth: currentMonth, needComfortPoints: choice.comfort, needComfortGoodAr: need.needAr, needEffectKind: need.effectKind } : c) };
    }
    // 2.7 V3.200 (احمد): bakery ovens + blacksmith forges burn
    // petroleum/gas. Each STAFFED bakery/blacksmith buys ONE oil
    // unit a month from a real shop shelf at the live price and
    // burns it as oven/forge fire — payment from the workplace's
    // owner seat (private owner purse above reserve, else treasury)
    // to the shop's owner seat (private owner, else treasury),
    // money and shelf stock moving together or not at all. It is
    // OPTIONAL fuel, never a gate: no oil on a shelf, oil dearer
    // than twice coal, or an empty purse simply means the oven/
    // forge burns coal/wood that month and production is untouched
    // (beginning of the game cannot be harmed by a fuel it lacks).
    stats.oilOvenFuelUnits = 0;
    stats.oilForgeFuelUnits = 0;
    const oilPrice = Math.max(0, Math.round(input.prices?.oil ?? BASE_BUY_PRICES.oil ?? 0));
    const coalPrice = Math.max(1, Math.round(input.prices?.coal ?? BASE_BUY_PRICES.coal ?? 1));
    if (oilPrice > 0 && oilPrice <= 2 * coalPrice) {
      for (const cube of input.cubes) {
        if (cube.owner !== 'player' || cube.degraded) continue;
        for (const slot of [0, 1] as const) {
          const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
          if (themeId !== 'bakery' && themeId !== 'blacksmith') continue;
          if (!staffedSlots.has(makeSlotKey(cube.id, slot))) continue;
          demandVolumes['oil'] = (demandVolumes['oil'] ?? 0) + 1;
          const shop = needShops.find((pos) => ((chainStoreOf(pos.storeKey) as any)?.oil ?? 0) >= 1);
          if (!shop) continue;
          const payerId = typeof cube.privateOwnerId === 'number'
            && getCitizens().some((c) => c.id === cube.privateOwnerId)
            ? cube.privateOwnerId : null;
          const payeeId = shop.ownerId !== null
            && getCitizens().some((c) => c.id === shop.ownerId)
            ? shop.ownerId : null;
          if (payerId !== null) {
            const payer = getCitizens().find((c) => c.id === payerId)!;
            if (purseValueSilver({ gold: payer.wealth, silver: payer.wageSilver ?? 0 }) < oilPrice + 200) continue;
          }
          let nextSlice = goldSlice; let ok = true;
          const labelAr = themeId === 'bakery' ? 'غاز فرن مخبز' : 'غاز نار حدادة';
          if (payerId !== null && payeeId !== null && payerId !== payeeId) {
            nextSlice = transferCitizenToCitizenExact(nextSlice, payerId, payeeId, oilPrice).state;
            privateOwnerGains += oilPrice;
          } else if (payerId !== null && payeeId === null) {
            const tx = transferSilverExact(nextSlice, { from: 'citizens', to: 'treasury', citizenId: payerId, amountSilver: oilPrice, kind: 'shop', labelAr, exact: true });
            if (!tx.ok) ok = false; else { nextSlice = tx.state; treasuryFoodGain += oilPrice; }
          } else if (payerId === null && payeeId !== null) {
            const tx = transferSilverExact(nextSlice, { from: 'treasury', to: 'citizens', citizenId: payeeId, amountSilver: oilPrice, kind: 'shop', labelAr, exact: true });
            if (!tx.ok) ok = false; else nextSlice = tx.state;
          }
          // payerId===payeeId (same owner) or both crown: internal
          // seat, no payment moves — the fuel is still really burned.
          if (!ok) continue;
          const store = chainStoreOf(shop.storeKey) as any;
          if (!store || (store.oil ?? 0) < 1) continue;
          goldSlice = nextSlice;
          store.oil -= 1;
          if (payerId !== null) totalCitizenSpent += oilPrice;
          if (payeeId !== null && payeeId !== payerId) bookShopSale(shop.cubeId, oilPrice);
          if (themeId === 'bakery') stats.oilOvenFuelUnits += 1;
          else stats.oilForgeFuelUnits += 1;
          stats.humanNeedBought['oil'] = (stats.humanNeedBought['oil'] ?? 0) + 1;
          consumedByGood['oil'] = (consumedByGood['oil'] ?? 0) + 1;
        }
      }
    }
    const compostSeeds = compostSeedsFromConsumption(consumedFoodDrinkUnits);
    if (compostSeeds > 0) {
      nextWarehouse.seeds = (nextWarehouse.seeds ?? 0) + compostSeeds;
      stats.humanNeedCompostSeeds = compostSeeds;
    }
    // V3.149 wider loops: ash/scrap/breakage/worn/packaging return
    // at mass loss to warehouse chains (maintenance/building/repair).
    const loopReturns = loopReturnsFromConsumption(consumedByGood);
    for (const [good, units] of Object.entries(loopReturns)) {
      if (!units) continue;
      (nextWarehouse as any)[good] = ((nextWarehouse as any)[good] ?? 0) + units;
    }
    stats.humanNeedLoopReturns = loopReturns as Record<string, number>;
    const unmetTotal = Object.values(stats.humanNeedUnmet ?? {}).reduce((a, n) => a + n, 0);
    stats.humanNeedWheelShare = wheelDemandShare(stats.humanNeedObserved ?? 0, stats.humanNeedDelivered ?? 0, unmetTotal);
  }

  // Internal price flows above are SILVER; stats/gains/ledger report
  // gold-equivalent so treasury accounting stays in one unit.
  stats.foodRevenue /= 100; stats.leisureRevenue /= 100;
  stats.importSink /= 100; stats.leisureSink /= 100;
  treasuryFoodGain /= 100; treasuryLeisureGain /= 100;
  treasuryClothingGain /= 100; treasuryShoesGain /= 100;
  totalCitizenSpent /= 100; privateOwnerGains /= 100;

  // Aggregated ledger entries (royal revenue only; private owner shares are citizen-to-citizen)
  const ledgerItems: SpendingLedgerItem[] = [];
  if (treasuryFoodGain > 0) {
    ledgerItems.push({
      kind: 'shop',
      amount: treasuryFoodGain,
      labelAr: formatTransferLabelAr('citizens', 'treasury', 'مبيعات غذاء للمواطنين'),
    });
  }
  if (treasuryLeisureGain > 0) {
    ledgerItems.push({
      kind: 'shop',
      amount: treasuryLeisureGain,
      labelAr: formatTransferLabelAr(
        'citizens',
        'treasury',
        'إنفاق المواطنين: مطاعم وترفيه وفنادق'
      ),
    });
  }
  if (treasuryClothingGain > 0) {
    ledgerItems.push({
      kind: 'shop',
      amount: treasuryClothingGain,
      labelAr: formatTransferLabelAr('citizens', 'treasury', 'شراء ملابس المواطنين'),
    });
  }
  if (treasuryShoesGain > 0) {
    ledgerItems.push({
      kind: 'shop',
      amount: treasuryShoesGain,
      labelAr: formatTransferLabelAr('citizens', 'treasury', 'شراء أحذية المواطنين'),
    });
  }

  return {
    warehouse: nextWarehouse,
    gold: goldSlice.gold,
    treasurySilver: goldSlice.treasurySilver ?? 0,
    citizens: getCitizens(),
    citizenWealth: sumCitizenWealth(getCitizens()),
    palaceOfPeople: goldSlice.palaceOfPeople,
    lastMonthStats: stats,
    lastSpentMonth: currentMonth,
    ledgerItems,
    totalCitizenSpent,
    treasuryFoodGain,
    treasuryLeisureGain,
    privateOwnerGains,
    foodUnitsSold,
    demandVolumes,
    supplyVolumes,
    usedImports,
    importedFoodUnits,
    chains: nextChains ?? undefined,
    decisionRecords,
    hotelGuests,
    foodTrips,
    shopSalesByCube,
  };
}

/**
 * Element M1.4:
 * Pure settlement helper when online citizens purchase imported food from the Global Market.
 * Moves `buyerPaysSilver` (capped to the local palace's collected import value) from the local Palace sink
 * to the remote Global Market sale (seller claim + World Palace); unmet remainder stays in local Palace.
 * Never called in local mode.
 */
export function settleOnlineCitizenImport(
  palaceOfPeople: PalaceOfPeople,
  buyerPaysSilver: number
): PalaceOfPeople {
  const safePaidSilver = Math.max(0, Math.floor(buyerPaysSilver));
  const purse = purseAdd(
    { gold: palaceOfPeople.gold, silver: palaceOfPeople.silver ?? 0 },
    -safePaidSilver
  );
  return { ...palaceOfPeople, gold: purse.gold, silver: purse.silver };
}
