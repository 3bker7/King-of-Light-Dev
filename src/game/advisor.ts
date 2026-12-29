import {
  BASE_BUY_PRICES,
  FOOD_PER_PERSON_PER_DAY,
  FOOD_RESOURCES,
  MATERIAL_PRODUCER_THEME,
  MONTH_DAYS,
  PEOPLE_PER_WATER_PER_DAY,
  THEMES,
  TRADED_RESOURCES,
} from './constants';
import { computePeoplesBankNetWorth, getBankCubeAskPrice } from './bank';
import { computeWaterDaysOfSupply, getPantryFoodTotal, getTotalFood } from './people';
import { computeNeedsAndSatisfaction, getEntertainmentBreakdown } from './people';
import { computeStaffing, getProductionOperatingConditions, makeSlotKey } from './production';
import { chainCycleLossMaking, getChainBuildingStatus, isChainTheme, slotTheme } from './chains';
import { computeTaxMoodDelta } from './taxPolicy';
import { isTreasuryLedgerEntry, ledgerEntrySilver, ledgerMemoSilver, ledgerMonthStart } from './goldLedger';
import {
  computeClassDistribution,
  crownUpkeepDue,
} from './classes';
import { computeBourseAdvice } from './economy';
import { computeMonthlyPayroll } from './payroll';
import { getHousingQueue } from './housingOffice';
import { getActiveCVs } from './laborOffice';
import {
  chebyshevDistance,
  findProvinceForCube,
  formatProvinceTitle,
  PALACE_PROVINCE_NAME,
} from './provinces';
import {
  computeIstisnaMarginRate,
  computeIstisnaPotentialCapacity,
  istisnaIncomeBaseline,
  istisnaOutstanding,
  istisnaTierCap,
} from './construction';
import { buildThemeRemedy, remedyLabelForAction } from './remedies';
import { adviceAvailability } from './adviceAvailability';
import { playerLevelFromState } from './personalGoals';
import { adsCountAr, buildingsCountAr, childrenCountAr, citizensCountAr, citizensObjectCountAr, clothesThemAr, contractsCountAr, contractsObjectCountAr, countedNounAr, countedVerbAr, daysCountAr, deceasedCountAr, familiesCountAr, faxesCountAr, gravesCountAr, injuriesCountAr, linesCountAr, monthsCountAr, movementsCountAr, newcomersCountAr, newcomersWaitingCountAr, outfitSetsCountAr, patientsCountAr, plotsCountAr, pointsCountAr, reportsCountAr, resumesCountAr, resumesWaitingCountAr, routesCountAr, seekersCountAr, stoppedPlacesCountAr, teachesThemAr, theftsCountAr, timesObjectCountAr, unemployedCountAr, unitsObjectCountAr, workersCountAr, workersObjectCountAr } from './countNounAr';
import { computeEmploymentCounts } from './workerCounts';
import { satisfactionReasons } from './hudDetails';
import { HUMAN_NEEDS } from './humanNeeds';
import { citizenHousingLabelAr } from './houses';
import { settledEstatesFaxLinesAr } from './inheritance';
import { deathsNoticeLinesAr, orphanFaxLinesAr } from './mortality';
import {
  CLINIC_MEDICINE_CAPACITY,
  CLINIC_PATIENTS_PER_MONTH,
  DISEASE_BY_ID,
  MEDICINE_IMPORT_PRICE,
} from './health';
import { MOSQUE_CAPACITY_PER_BUILDING } from './prayer';
import { ageYears } from './citizens';
import { currentOutfit, getWardrobe, wearableWardrobeOutfitIndex } from './wardrobe';
import { STRINGS } from './strings';
import { SILVER_PER_GOLD, averageCitizenWealthGold, formatGoldAmountAr, roundToCopperStep, treasuryExactGold } from './silver';
import { describeKingdomPath, economicPathShares, pathEffects } from './pathMemory';
import { auditDependenceNetwork, buildDependenceEdges, describeDependenceAr, describeJusticeStopAr, describeKingdomIdentityAr, judgeJusticeStop, seatCaptureShare } from './kingdomIdentity';
import type {
  AdvisorAction,
  AdvisorBriefing,
  AdvisorDaySnapshot,
  BankLoan,
  BourseHistoryMap,
  BriefLine,
  BriefSeverity,
  ChainState,
  Citizen,
  ConstructionIstisna,
  Cube,
  DailyBriefing,
  FaxAdvice,
  GameState,
  GraveRecord,
  KingdomPathState,
  LastMonthStats,
  LedgerEntry,
  LedgerKind,
  MarketStoryEntry,
  NeedsBreakdown,
  OfficeFax,
  OfficeFaxStatus,
  PeoplesBank,
  PriceMap,
  Province,
  ProvinceEvent,
  SalarySystemMode,
  TaxPolicy,
  ThemeId,
  TradedResourceKey,
  Warehouse,
} from './types';

const VALID_FAX_STATUSES: ReadonlySet<OfficeFaxStatus> = new Set([
  'unread',
  'read',
  'acted',
  'dismissed',
]);

/** V3.2570: the advisor focus button names the place itself.
 * Cubes are data only and row/column coordinates are technical
 * wording, so neither reaches the player's face; the flight
 * itself resolves which same-named building is meant. */
export function advisorFocusPlaceNameAr(
  cubes: Pick<Cube, 'id' | 'themeId' | 'secondThemeId'>[],
  cubeId: number,
  lineTextAr = ''
): string {
  const cube = cubes.find((c) => c.id === cubeId);
  if (!cube) return 'مكان';
  const names = [cube.themeId, cube.secondThemeId]
    .map((themeId) => themeId ? STRINGS.themes[themeId]?.name : undefined)
    .filter((name): name is string => Boolean(name));
  if (names.length === 0) return 'أرض';
  // Two buildings share the land: only the name the line itself
  // mentions is honest; naming the first slot could lie.
  const named = names.find((name) => lineTextAr.includes(name));
  const name = named ?? (names.length === 1 ? names[0] : undefined);
  if (!name) return 'مكان';
  // Same-named places stay distinguishable without coordinates:
  // ordinal among places carrying that name, by stable id order.
  const same = cubes
    .filter((c) => [c.themeId, c.secondThemeId].some(
      (themeId) => themeId && STRINGS.themes[themeId]?.name === name))
    .sort((a, b) => a.id - b.id);
  if (same.length < 2) return name;
  const at = same.findIndex((c) => c.id === cubeId) + 1;
  return `${name} (${at} من ${same.length} بنفس الاسم)`;
}

const SEVERITY_ORDER: Record<BriefSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  positive: 3,
  info: 4,
};

// ── Playtest truth helpers (2026-12-09) ─────────────────────────────
// The advisor must never contradict the warehouse or the staffing
// engine: food is FOOD_RESOURCES via getTotalFood (flour is NOT
// food — the old sum counted it and overstated days of stock), a
// food «source» is a STAFFED source (an uncrewed farm produces
// nothing), and a sellable «surplus» is what remains above a real
// reserve, not any pile of 20.

export const FOOD_SOURCE_THEME_IDS: readonly ThemeId[] = [
  'farm',
  'wheat_farm',
  'sea',
  'orchard',
  'pasture',
  // V3.2599: palm grove (dates), apiary (honey) and
  // bakery (bread) are food producers too — category
  // 'food', outputs in FOOD_RESOURCES, already in the
  // opportunity producer list. Omitting them read a
  // staffed one as «لا مصدر طعام» and locked warehouse
  // food beside it. Tea stays out (not FOOD_RESOURCES).
  'palm_grove',
  'apiary',
  'bakery',
];

export interface FoodSourceState {
  /** A food building stands (staffed or not). */
  exists: boolean;
  /** At least one food building is staffed per computeStaffing. */
  working: boolean;
  /** First unstaffed food building, for a focus remedy. */
  idleCubeId: number | null;
  /** A food building stands stopped by unpaid upkeep (degraded
   *  produces nothing) and none is working. */
  degraded: boolean;
  /** V3.1305: first stopped food building, even beside a working
   *  one — low food reopens it before building new. */
  stoppedCubeId: number | null;
  /** V3.1413: crew already seated at the idle source the words
   *  name (0 when truly workerless or maintenance-stopped) and
   *  the full crew it needs — a partial crew is seated and
   *  paid (V3.422), so «بلا عمال» would deny those workers. */
  partialCrew: number;
  neededCrew: number;
}

export function foodSourceState(
  cubes: Cube[],
  population: number,
  citizens: Citizen[]
): FoodSourceState {
  const staffing = computeStaffing(cubes, population, citizens);
  let exists = false;
  let working = false;
  let idleCubeId: number | null = null;
  let degraded = false;
  let stoppedCubeId: number | null = null;
  let partialCrew = 0;
  let neededCrew = 0;
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      if (!themeId || !FOOD_SOURCE_THEME_IDS.includes(themeId)) continue;
      exists = true;
      // A degraded building is stopped (production returns early):
      // staffed or not, it feeds nobody and never silences the
      // food warning.
      if (cube.degraded) {
        degraded = true;
        if (stoppedCubeId === null) stoppedCubeId = cube.id;
        if (idleCubeId === null) idleCubeId = cube.id;
      } else if (staffing.staffedSlots.has(makeSlotKey(cube.id, slot))) {
        working = true;
      } else if (idleCubeId === null) {
        idleCubeId = cube.id;
        partialCrew = staffing.partialSlots?.get(
          makeSlotKey(cube.id, slot)) ?? 0;
        neededCrew = THEMES[themeId]?.workers ?? 0;
      }
    }
  }
  return {
    exists, working,
    // V3.1408: words read `degraded`, button reads idleCubeId —
    // degraded words must open the stopped source (school law).
    idleCubeId: degraded && !working ? stoppedCubeId : idleCubeId,
    degraded: degraded && !working, stoppedCubeId,
    partialCrew: degraded && !working ? 0 : partialCrew,
    neededCrew: degraded && !working ? 0 : neededCrew,
  };
}

export interface AdvisorCurrentState {
  arrears?: number;
  /** Silver remainder of the arrears pool (0–99). Absent ⇒ 0. */
  arrearsSilver?: number;
  satisfaction?: number;
  gold?: number;
  inflationIndex?: number;
  citizenWealth?: number;
  totalMonths?: number;
  /** Live warehouse tools stock; absent ⇒ unknown, line kept. */
  toolsStock?: number;
}

/**
 * V3.296: a stored briefing line is advice about the month/day it
 * was written — when its cause has since resolved, showing it
 * again is stale counsel. Lines whose driving condition no longer
 * holds in the CURRENT state are dropped at render; historical
 * event lines are never passed through here. A condition the
 * caller did not supply keeps its line (never guess a resolution).
 */
/** A well counts only while it actually produces: a degraded well
 *  is a stopped well, so it never silences the water warning. */
export function advisorHasWorkingWell(cubes: readonly Cube[]): boolean {
  return cubes.some(
    (c) =>
      c.owner === 'player' &&
      !c.degraded &&
      (c.themeId === 'well' || c.secondThemeId === 'well')
  );
}

/** V3.1380: the palace card shows the upkeep forecast, so an
 *  upkeep warning takes the player there (either half); with
 *  no palace standing, the kingdom card is the honest place. */
export function advisorPalaceAction(
  cubes: readonly Cube[]
): AdvisorAction {
  const palace = cubes.find(
    (c) =>
      c.owner === 'player' &&
      (c.themeId === 'palace' || c.secondThemeId === 'palace')
  );
  return palace
    ? { type: 'focus_cube', cubeId: palace.id }
    : { type: 'open_kingdom' };
}

/** V3.1298: a stopped well is opened, not replaced — same law
 *  as the food source and clinic steps. */
export function advisorWellState(
  cubes: readonly Cube[]
): { built: boolean; working: boolean; idleCubeId: number | null } {
  let built = false;
  let working = false;
  let idleCubeId: number | null = null;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId !== 'well' && c.secondThemeId !== 'well') continue;
    built = true;
    if (!c.degraded) working = true;
    else if (idleCubeId === null) idleCubeId = c.id;
  }
  // V3.1304: a stopped well beside a working one is still
  // offered — low water reopens it before building new.
  return { built, working, idleCubeId };
}

/** V3.1370: one water-summary truth for the monthly and daily
 *  briefings. With no working well, a maintenance-stopped well is
 *  named and opened — never «مفيش بئر» and never build advice —
 *  whatever the stored days say. No well keeps the build line;
 *  a working well keeps only the low-supply capacity line. */
export function advisorWaterSummaryLine(
  cubes: readonly Cube[],
  waterDays: number
): { textAr: string; action: AdvisorAction } | null {
  const well = advisorWellState(cubes);
  if (!well.working && well.idleCubeId !== null) {
    return {
      textAr: waterDays < 1
        ? 'الماء أقل من يوم — البئر واقف صيانة، ادفعها.'
        : waterDays < 5
          ? `الماء يكفي ${daysCountAr(Math.floor(waterDays))} — البئر واقف صيانة، ادفعها.`
          : 'البئر واقف صيانة — الماء المخزن ما يوصلش للناس.',
      action: { type: 'focus_cube', cubeId: well.idleCubeId },
    };
  }
  if (waterDays < 5) {
    return {
      textAr: waterDays < 1
        ? 'الماء أقل من يوم — ابنِ بئرًا الآن.'
        : `الماء يكفي ${daysCountAr(Math.floor(waterDays))}، شرب وإنتاج معًا — ابنِ بئرًا.`,
      action: { type: 'arm_theme', themeId: 'well' },
    };
  }
  if (!well.working) {
    return {
      textAr: 'مفيش بئر — الماء المخزن ما يوصلش للناس، ابنِ بئراً.',
      action: { type: 'arm_theme', themeId: 'well' },
    };
  }
  return null;
}

/** A clinic treats only while staffed and non-degraded (health.ts
 *  gates treatment and medicine import on both): a degraded clinic
 *  is a stopped clinic, so it never silences the sick warning. */
export function advisorClinicState(
  cubes: Cube[],
  citizens: Citizen[],
  population: number
): { built: boolean; working: boolean; degraded: boolean; idleCubeId: number | null; stoppedCubeId: number | null; workingSlots: number; workingCubeId: number | null } {
  const staffing = computeStaffing(cubes, population, citizens);
  let built = false;
  let working = false;
  let degraded = false;
  let idleCubeId: number | null = null;
  let stoppedCubeId: number | null = null;
  let workingSlots = 0;
  let workingCubeId: number | null = null;
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      if (themeId !== 'clinic') continue;
      built = true;
      if (cube.degraded) {
        degraded = true;
        if (stoppedCubeId === null) stoppedCubeId = cube.id;
        if (idleCubeId === null) idleCubeId = cube.id;
      } else if (staffing.staffedSlots.has(makeSlotKey(cube.id, slot))) {
        working = true;
        workingSlots++;
        if (workingCubeId === null) workingCubeId = cube.id;
      } else if (idleCubeId === null) {
        idleCubeId = cube.id;
      }
    }
  }
  return {
    built, working, degraded: degraded && !working,
    // V3.1408: degraded words open the stopped clinic.
    idleCubeId: degraded && !working ? stoppedCubeId : idleCubeId,
    stoppedCubeId, workingSlots, workingCubeId,
  };
}

/** V3.1294: a shop counts only while standing and not degraded —
 *  without one citizens cannot buy food or clothes at all.
 *  V3.1299: a stopped shop is opened, not replaced — same law
 *  as the well/food/clinic steps.
 *  V3.1309: a shop with no worker sells nothing (foodChannel
 *  requires a staffed shop slot), so unstaffed is not working;
 *  it is opened and named honestly, not called maintenance. */
export function advisorShopState(
  cubes: readonly Cube[],
  citizens?: Citizen[],
  population?: number,
  stores?: Record<string, Record<string, number> | undefined>
): {
  built: boolean; working: boolean; degraded: boolean;
  idleCubeId: number | null; workingCubeId: number | null;
  stocked: boolean;
  /** V3.1414: the idle place by its own name (a grand market is
   *  not «المحل»), plus crew already seated there and the full
   *  crew it needs — a partial crew is seated and paid
   *  (V3.422), so «بلا عامل» would deny those workers. */
  idleNameAr: string; partialCrew: number; neededCrew: number;
} {
  const staffing = citizens
    ? computeStaffing(cubes as Cube[], population ?? citizens.length, citizens)
    : null;
  let built = false;
  let working = false;
  let degraded = false;
  let idleCubeId: number | null = null;
  let stoppedCubeId: number | null = null;
  let workingCubeId: number | null = null;
  let stocked = false;
  let idleNameAr = 'المحل';
  let stoppedNameAr = 'المحل';
  let partialCrew = 0;
  let neededCrew = 0;
  // V3.1327: spending.ts buys only where the shelf holds food
  // (shelfStockOf > 0) — a staffed shop with an empty shelf
  // sells nobody, same law as the clothing shop (V3.1325).
  // Stocked bakery bread is real food for sale too.
  const SHELF_FOODS = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? c.themeId : c.secondThemeId;
      const staffed = !staffing ||
        staffing.staffedSlots.has(makeSlotKey(c.id, slot));
      if (themeId === 'bakery' && !c.degraded && staffed) {
        if ((stores?.[makeSlotKey(c.id, slot)]?.bread ?? 0) > 0) {
          stocked = true;
        }
        continue;
      }
      if (themeId !== 'shop' && themeId !== 'grand_market') continue;
      built = true;
      if (c.degraded) {
        degraded = true;
        if (stoppedCubeId === null) {
          stoppedCubeId = c.id;
          stoppedNameAr = themeId === 'grand_market'
            ? 'السوق الكبير' : 'المحل';
        }
        if (idleCubeId === null) idleCubeId = c.id;
      } else if (staffed) {
        working = true;
        if (workingCubeId === null) workingCubeId = c.id;
        const store = stores?.[makeSlotKey(c.id, slot)];
        if (store && SHELF_FOODS.some((g) => (store[g] ?? 0) > 0)) {
          stocked = true;
        }
      } else if (idleCubeId === null) {
        idleCubeId = c.id;
        idleNameAr = themeId === 'grand_market'
          ? 'السوق الكبير' : 'المحل';
        partialCrew = staffing?.partialSlots?.get(
          makeSlotKey(c.id, slot)) ?? 0;
        neededCrew = THEMES[themeId]?.workers ?? 0;
      }
    }
  }
  return {
    built,
    working,
    degraded: degraded && !working,
    // V3.1408: degraded words open the stopped shop.
    idleCubeId: working ? null
      : (degraded ? stoppedCubeId : idleCubeId),
    workingCubeId,
    stocked,
    idleNameAr: degraded && !working ? stoppedNameAr : idleNameAr,
    partialCrew: degraded && !working ? 0 : partialCrew,
    neededCrew: degraded && !working ? 0 : neededCrew,
  };
}

/** V3.1300: a stopped cemetery is opened, not replaced — same
 *  law as the well/food/clinic/shop steps. A degraded cemetery
 *  receives no burial (V3.568), so it never silences the
 *  unburied warning. V3.1306: beside a full working cemetery it
 *  is still offered — reopening beats building new. */
export function advisorCemeteryState(
  cubes: readonly Cube[]
): { built: boolean; working: boolean; idleCubeId: number | null } {
  let built = false;
  let working = false;
  let idleCubeId: number | null = null;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId !== 'cemetery' && c.secondThemeId !== 'cemetery') continue;
    built = true;
    if (!c.degraded) working = true;
    else if (idleCubeId === null) idleCubeId = c.id;
  }
  return { built, working, idleCubeId };
}

/** V3.1301: a stopped house is opened, not replaced — same law
 *  as the well/food/clinic/shop/cemetery steps. A degraded house
 *  grants nobody new (V3.600), so while people are homeless it
 *  is named even beside a working house. */
export function advisorHouseState(
  cubes: readonly Cube[]
): { built: boolean; working: boolean; idleCubeId: number | null } {
  let built = false;
  let working = false;
  let idleCubeId: number | null = null;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId !== 'house' && c.secondThemeId !== 'house') continue;
    built = true;
    if (!c.degraded) working = true;
    else if (idleCubeId === null) idleCubeId = c.id;
  }
  return { built, working, idleCubeId };
}

/** V3.1308: prayer needs a standing mosque (prayer.ts sends
 *  citizens only to a non-degraded staffed mosque); a stopped
 *  mosque is opened, not replaced — same law as the other steps.
 *  V3.1311: capacity counts too — each standing mosque holds
 *  MOSQUE_CAPACITY_PER_BUILDING worshippers (prayer.ts), so a
 *  stopped mosque beside a working one is still offered when
 *  worshippers overflow, same law as the clinic (V3.1307). */
export function advisorMosqueState(
  cubes: readonly Cube[]
): {
  built: boolean;
  working: boolean;
  idleCubeId: number | null;
  stoppedCubeId: number | null;
  workingCount: number;
} {
  let built = false;
  let working = false;
  let idleCubeId: number | null = null;
  let stoppedCubeId: number | null = null;
  let workingCount = 0;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId !== 'mosque' && c.secondThemeId !== 'mosque') continue;
    built = true;
    if (!c.degraded) {
      working = true;
      workingCount++;
    } else {
      if (stoppedCubeId === null) stoppedCubeId = c.id;
      if (idleCubeId === null) idleCubeId = c.id;
    }
  }
  return {
    built,
    working,
    idleCubeId: working ? null : idleCubeId,
    stoppedCubeId,
    workingCount,
  };
}

/** V3.1319: a school teaches only while staffed and standing
 *  (institutions.ts gates the monthly learning on both): a
 *  teacherless or stopped school never silences the children
 *  warning, and it is opened, not replaced — same law as the
 *  clinic/shop steps. */
export function advisorSchoolState(
  cubes: readonly Cube[],
  citizens: Citizen[],
  population: number
): { built: boolean; working: boolean; degraded: boolean; idleCubeId: number | null } {
  const staffing = computeStaffing(cubes as Cube[], population, citizens);
  let built = false;
  let working = false;
  let degraded = false;
  let idleCubeId: number | null = null;
  let degradedCubeId: number | null = null;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? c.themeId : c.secondThemeId;
      if (themeId !== 'school') continue;
      built = true;
      if (c.degraded) {
        degraded = true;
        if (degradedCubeId === null) degradedCubeId = c.id;
        if (idleCubeId === null) idleCubeId = c.id;
      } else if (staffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
        working = true;
      } else if (idleCubeId === null) {
        idleCubeId = c.id;
      }
    }
  }
  return {
    built,
    working,
    degraded: degraded && !working,
    // V3.1407: the step's words read `degraded`, its button reads
    // idleCubeId — a teacherless school listed first kept the
    // destination while a stopped one set the maintenance words.
    // One school, one truth: degraded words open the stopped one.
    idleCubeId: working ? null : (degradedCubeId ?? idleCubeId),
  };
}

/** V3.1322: clothes sell only from a staffed standing clothing
 *  shop (spending.ts gates the monthly purchase on both); a
 *  sellerless or stopped one never silences the outfit warning,
 *  and it is opened, not replaced — same law as school/shop. */
export function advisorClothingShopState(
  cubes: readonly Cube[],
  citizens: Citizen[],
  population: number,
  stores?: Record<string, { clothes?: number } | undefined>
): {
  built: boolean; working: boolean; degraded: boolean;
  idleCubeId: number | null; workingCubeId: number | null;
  stocked: boolean; stockTotal: number;
} {
  const staffing = computeStaffing(cubes as Cube[], population, citizens);
  let built = false;
  let working = false;
  let degraded = false;
  let idleCubeId: number | null = null;
  let stoppedCubeId: number | null = null;
  let workingCubeId: number | null = null;
  let stocked = false;
  let stockTotal = 0;
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? c.themeId : c.secondThemeId;
      if (themeId !== 'clothing_shop') continue;
      built = true;
      if (c.degraded) {
        degraded = true;
        if (stoppedCubeId === null) stoppedCubeId = c.id;
        if (idleCubeId === null) idleCubeId = c.id;
      } else if (staffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
        working = true;
        if (workingCubeId === null) workingCubeId = c.id;
        // V3.1325: spending.ts buys only from a stocked shop —
        // a staffed shop with empty shelves sells nobody.
        // V3.1333: each outfit consumes one unit, so the total
        // across working shops is what can actually be sold.
        const units = stores?.[makeSlotKey(c.id, slot)]?.clothes ?? 0;
        if (Number.isFinite(units) && units > 0) {
          stocked = true;
          stockTotal += Math.floor(units);
        }
      } else if (idleCubeId === null) {
        idleCubeId = c.id;
      }
    }
  }
  return {
    built,
    working,
    degraded: degraded && !working,
    // V3.1408: degraded words open the stopped clothing shop.
    idleCubeId: working ? null
      : (degraded ? stoppedCubeId : idleCubeId),
    workingCubeId,
    stocked,
    stockTotal,
  };
}

/** V3.1323: entertainment venues serve only while staffed and
 *  standing (people.ts breakdown gates theater/cafe/restaurant
 *  bonuses on both); a crewless or stopped venue never silences
 *  the entertainment warning, and it is opened, not replaced —
 *  same law as the school/clothing steps. */
export function advisorEntertainmentState(
  cubes: readonly Cube[],
  citizens: Citizen[],
  population: number,
  stores?: Record<string, { meal?: number; drink?: number } | undefined>
): {
  built: boolean; working: boolean; degraded: boolean;
  idleCubeId: number | null;
  emptyVenue: { cubeId: number; themeId: 'cafe' | 'restaurant' } | null;
} {
  const staffing = computeStaffing(cubes as Cube[], population, citizens);
  let built = false;
  let working = false;
  // V3.1409: idle venues are collected, not first-wins — the
  // step keys on the missing theater (V3.1335), so an idle
  // theater outranks an idle restaurant, which outranks an
  // idle cafe (same order as the satisfaction cause, V3.1397).
  // First-wins let a crewless cafe hide a stopped theater.
  const idleVenues: {
    cubeId: number; themeId: string; degraded: boolean;
  }[] = [];
  const stockedTypes = new Set<string>();
  const emptyVenues: { cubeId: number; themeId: 'cafe' | 'restaurant' }[] = [];
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? c.themeId : c.secondThemeId;
      if (themeId !== 'theater' && themeId !== 'cafe' &&
          themeId !== 'restaurant') continue;
      built = true;
      if (c.degraded) {
        idleVenues.push({ cubeId: c.id, themeId, degraded: true });
      } else if (staffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
        working = true;
        // V3.1337: a staffed cafe/restaurant with an empty
        // kitchen serves nobody (spending.ts venueStock: a paid
        // visit consumes one real drink/meal) — named and
        // opened, same law as the empty shop (V3.1327). A
        // stocked venue of the same type serves, so it silences
        // its empty twin; unknown stores stay unknown.
        if (stores && themeId !== 'theater') {
          const store = stores[makeSlotKey(c.id, slot)];
          const units = themeId === 'cafe' ? store?.drink : store?.meal;
          if ((units ?? 0) > 0) stockedTypes.add(themeId);
          else emptyVenues.push({ cubeId: c.id, themeId });
        }
      } else {
        idleVenues.push({ cubeId: c.id, themeId, degraded: false });
      }
    }
  }
  // V3.1335: a staffed cafe beside a crewless/stopped theater —
  // the idle venue is still opened, not hidden by the working
  // one, and degraded names that venue, not any venue.
  // V3.1409: the chosen idle venue is theater first, then
  // restaurant, then cafe; degraded is that venue's own state,
  // so the step's words and button name the same place.
  const idle = ['theater', 'restaurant', 'cafe']
    .map((t) => idleVenues.find((v) => v.themeId === t))
    .find((v) => v !== undefined) ?? null;
  return {
    built,
    working,
    degraded: idle?.degraded ?? false,
    idleCubeId: idle?.cubeId ?? null,
    emptyVenue: emptyVenues.find((v) => !stockedTypes.has(v.themeId)) ?? null,
  };
}

/** V3.1303: a stopped workplace is opened, not replaced — same
 *  law as the house/well/food/clinic/shop/cemetery steps. A seat
 *  in a degraded workplace is no work and no wage (V3.680), so
 *  its holder counts unemployed; reopening it is the first step
 *  before building a new shop for jobs. */
export function advisorStoppedWorkplaceCubeId(
  cubes: readonly Cube[]
): number | null {
  for (const c of cubes) {
    if (c.owner !== 'player' || !c.degraded) continue;
    for (const themeId of [c.themeId, c.secondThemeId]) {
      if (themeId && (THEMES[themeId]?.workers ?? 0) > 0) return c.id;
    }
  }
  return null;
}

/** V3.1392: a maintenance-stopped building of one theme (either
 *  half) is opened, not replaced — the tool lines armed a new
 *  blacksmith/workshop beside a stopped one ready to serve
 *  again once its upkeep is paid. */
export function advisorStoppedThemeCubeId(
  cubes: readonly Cube[],
  themeId: ThemeId
): number | null {
  for (const c of cubes) {
    if (c.owner !== 'player' || !c.degraded) continue;
    if (c.themeId === themeId || c.secondThemeId === themeId) return c.id;
  }
  return null;
}

export function filterStaleAdvisorLines(
  lines: readonly BriefLine[],
  cubes: Cube[],
  population: number,
  citizens: Citizen[],
  current: AdvisorCurrentState = {}
): BriefLine[] {
  const food = foodSourceState(cubes, population, citizens);
  const hasWell = advisorHasWorkingWell(cubes);
  const housingQueue =
    current.totalMonths !== undefined
      ? getHousingQueue(citizens, current.totalMonths, cubes).length
      : null;
  const employment =
    current.totalMonths !== undefined && citizens.length >= 5
      ? computeEmploymentCounts(cubes, citizens, current.totalMonths)
      : null;
  // V3.2573: same working-age denominator as the briefing —
  // children/pensioners neither raise nor dilute unemployment.
  const unemployedShare = employment
    ? employment.workingAge >= 5
      ? employment.unemployed / employment.workingAge
      : 0
    : null;
  const avgCitizenWealth =
    current.citizenWealth !== undefined
      ? averageCitizenWealthGold(citizens, current.citizenWealth, population)
      : null;
  return lines.filter((line) => {
    const t = line.textAr;
    if (food.working && /لا مصدر طعام|مصدر الطعام موجود لكنه بلا عمال/.test(t)) return false;
    if (food.exists && /لا مصدر طعام بعد/.test(t)) return false;
    if (hasWell && /الماء يكفي|ابنِ بئراً|لا مصدر مياه/.test(t)) return false;
    // V3.1507: arrears are one exact pool — silver-only arrears
    // (gold 0, silver standing) never resolve the stored line.
    if (current.arrears !== undefined &&
      arrearsPoolSilver(current.arrears, current.arrearsSilver) <= 0 &&
      /متأخرات رواتب|متأخرات أجور/.test(t)) return false;
    if (housingQueue !== null && housingQueue < 5 &&
      /طابور الإسكان|أسر بلا بيوت/.test(t)) return false;
    if (unemployedShare !== null && unemployedShare < 0.34 &&
      /بلا عمل/.test(t)) return false;
    // V3.2575: a stored jobs line prints its month's count; while
    // the share stayed high the old count stood beside the live
    // first step/statistics (relayed 1 vs 2 vs 4). Only the exact
    // live count may stand — an older format whose count cannot
    // be verified against the one source drops too.
    if (employment && t.startsWith('بلا عمل')) {
      const printed = /^بلا عمل (\d+) \S+ من (\d+) \S+ من سن الشغل/
        .exec(t);
      if (!printed ||
        Number(printed[1]) !== employment.unemployed ||
        Number(printed[2]) !== employment.workingAge) return false;
    }
    if (current.inflationIndex !== undefined && current.inflationIndex <= 130 &&
      /الغلاء/.test(t)) return false;
    if (current.satisfaction !== undefined && current.satisfaction < 75 &&
      /الشعب راضٍ|رضا الشعب في قمته/.test(t)) return false;
    if (current.satisfaction !== undefined && current.satisfaction >= 75 &&
      /أكبر سبب نازل/.test(t)) return false;
    if (current.gold !== undefined && current.gold <= 3000 &&
      /الخزينة ممتلئة|ذهب الخزينة يفيض/.test(t)) return false;
    if (avgCitizenWealth !== null && (avgCitizenWealth >= 20 || population < 10) &&
      /جيوب المواطنين شبه فارغة|الشعب فقير/.test(t)) return false;
    if (current.toolsStock !== undefined && Number.isFinite(current.toolsStock) &&
      current.toolsStock > 0 && /مخزن الأدوات فارغ/.test(t)) return false;
    return true;
  });
}

/**
 * V3.2752 clarity pack: the monthly briefing is frozen at
 * month start, so its satisfaction number is dated at display
 * — «رضا الشهر: 90 (من أول الشهر)» — and never reads as the
 * live value beside the top bar. Display only: stored lines,
 * the monthly generation gate and the live value are untouched,
 * so an existing save's frozen 90 is dated immediately.
 */
export function monthlyBriefingDisplayLines(
  lines: readonly BriefLine[]
): BriefLine[] {
  return lines.map((line) => {
    const t = line.textAr;
    const dated = (n: string) => `رضا الشهر: ${n} (من أول الشهر)`;
    const peak = /^رضا الشعب في قمته \((\d+) من 100\).*$/s.exec(t);
    if (peak) return { ...line, textAr: dated(peak[1]) };
    const content = /^الشعب راضٍ \((\d+) من 100\).*$/s.exec(t);
    if (content) return { ...line, textAr: dated(content[1]) };
    const cause = /^رضا الشعب (\d+) من 100: (.+)$/s.exec(t);
    if (cause) return { ...line, textAr: `${dated(cause[1])} — ${cause[2]}` };
    return line;
  });
}

/**
 * V3.296: when satisfaction is under the content line, the advisor
 * names the single biggest real cause — the weakest component of
 * the engine's own needs breakdown (satisfactionReasons, the same
 * source the satisfaction panel reads) — with its recorded reason
 * and its fix, instead of a generic satisfaction remark. Silent
 * when every component is whole: then no component cause exists
 * to name, and none is invented.
 */
export function satisfactionCauseLine(input: {
  satisfaction: number;
  needs?: NeedsBreakdown;
  cubes: Cube[];
  citizens: Citizen[];
  totalMonths: number;
  arrears: number;
  /** Silver remainder of the arrears pool (0–99). Absent ⇒ 0. */
  arrearsSilver?: number;
  population: number;
  hungerFlag?: boolean;
  constructionIstisna?: ConstructionIstisna;
  level?: number;
}): BriefLine | null {
  if (input.satisfaction >= 75 || !input.needs) return null;
  const worst = satisfactionReasons({
    needs: input.needs,
    cubes: input.cubes,
    citizens: input.citizens,
    totalMonths: input.totalMonths,
    arrears: input.arrears,
    // V3.1513: exact arrears pool — the silver remainder reaches
    // the reasons, so silver-only arrears name themselves here
    // exactly as on the satisfaction panel (V3.1502).
    salarySystem: { unpaidSilver: input.arrearsSilver } as never,
    population: input.population,
    hungerFlag: Boolean(input.hungerFlag),
    constructionIstisna: input.constructionIstisna as ConstructionIstisna,
    level: input.level,
  })[0];
  if (!worst || worst.score >= 100) return null;
  const action: AdvisorAction =
    worst.fix.kind === 'build'
      ? { type: 'arm_theme', themeId: worst.fix.themeId as ThemeId }
      : worst.fix.kind === 'cube'
        ? { type: 'focus_cube', cubeId: worst.fix.cubeId }
        : { type: 'none' };
  return {
    severity: input.satisfaction < 50 ? 'high' : 'medium',
    // V3.1059: advice on its own line — joined it reached 17 words.
    textAr: `رضا الشعب ${input.satisfaction} من 100: ${worst.labelAr} ${worst.score} من 100\n${worst.adviceAr}`,
    action,
  };
}

/** Live warehouse tools stock. Last month's unmet consumables do
 *  not prove the store is empty now — restocked tools end the
 *  alarm. Forged/negative/non-finite reads as empty. */
export function advisorToolsStock(
  warehouse: Pick<Warehouse, 'tools'> | undefined
): number {
  const tools = warehouse?.tools;
  return typeof tools === 'number' && Number.isFinite(tools) && tools > 0
    ? Math.floor(tools)
    : 0;
}

/** Days the REAL food stock feeds the people: central warehouse
 *  plus families' bought pantry (eaten first) plus the shop
 *  shelf people buy from (V3.1343: shelf food was invisible, so
 *  a full shelf beside an empty warehouse read 0 days). Flour
 *  is not food, and neither are clothes on the same shelf.
 *  With cubes given, only a staffed shop/market/bakery shelf
 *  counts — a stopped shop sells nobody (V3.1309 law); an
 *  unknown shelf (no stores passed) keeps the old reading.
 *  V3.1351: with cubes given, warehouse food counts only when
 *  reachable — a staffed food source or staffed point of sale
 *  (same law as the mizan gauge V3.1350); a locked storehouse
 *  feeds nobody, however full. Pantry food already home counts
 *  either way; unknown cubes keep the old reading. */
export function advisorFoodDaysLeft(
  warehouse: Warehouse,
  population: number,
  citizens: readonly Pick<Citizen, 'foodPantry'>[] = [],
  stores?: Record<string, Record<string, number> | undefined>,
  cubes?: readonly Cube[]
): number {
  const SHELF_FOODS = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
  const staffing = cubes
    ? computeStaffing(cubes as Cube[], population, citizens as Citizen[])
    : null;
  const warehouseReachable = !cubes || !staffing || cubes.some((cube) =>
    cube.owner === 'player' && !cube.degraded &&
    ([0, 1] as const).some((slot) => {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      return themeId !== null &&
        (FOOD_SOURCE_THEME_IDS.includes(themeId) ||
          themeId === 'shop' || themeId === 'grand_market' ||
          themeId === 'bakery') &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, slot));
    }));
  let shelf = 0;
  if (stores) {
    for (const [key, store] of Object.entries(stores)) {
      if (!store) continue;
      if (cubes && staffing) {
        const [cubeIdRaw, slotRaw] = key.split(':');
        const cube = cubes.find((c) => c.id === Number(cubeIdRaw));
        const slot = slotRaw === '1' ? 1 : 0;
        const themeId = cube
          ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
        if (!cube || cube.owner !== 'player' || cube.degraded ||
            (themeId !== 'shop' && themeId !== 'grand_market' &&
             themeId !== 'bakery') ||
            !staffing.staffedSlots.has(makeSlotKey(cube.id, slot as 0 | 1))) {
          continue;
        }
      }
      for (const good of SHELF_FOODS) {
        const qty = store[good];
        if (typeof qty === 'number' && Number.isFinite(qty) && qty > 0) {
          shelf += qty;
        }
      }
    }
  }
  return Math.floor(
    ((warehouseReachable ? getTotalFood(warehouse) : 0) +
      getPantryFoodTotal(citizens) + shelf) /
      Math.max(1, population * FOOD_PER_PERSON_PER_DAY)
  );
}

/** What the king can actually pay wages with: treasury and palace,
 *  gold AND silver (wages settle in exact silver). Gold-only
 *  understated his resources by every silver he held. */
export function advisorPayrollAvailable(input: {
  gold: number;
  treasurySilver?: number;
  palaceGold?: number;
  palaceSilver?: number;
}): number {
  const clean = (v: number | undefined) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0;
  return (
    clean(input.gold) +
    clean(input.treasurySilver) / 100 +
    clean(input.palaceGold) +
    clean(input.palaceSilver) / 100
  );
}

/** Sick citizens NOW, from the live registry — not last month's
 *  snapshot, which alarmed for the cured and hid the newly sick. */
/**
 * V3.1491: available funds include the silver purses, so the
 * payroll/upkeep warnings printed a bare decimal with no currency
 * («مواردك 1.25»). Name gold and silver; zero stays «0 ذهب».
 */
export // V3.1503: wage arrears are one exact pool — whole gold in
// state.arrears plus the silver remainder in
// salarySystem.unpaidSilver. Advisor faces name both.
function arrearsAmountAr(gold: number, silverRemainder?: number): string {
  // V3.1526: arrears silver settles in copper steps — keep the half.
  const silver = Math.min(99.5, Math.max(0, Math.round((silverRemainder ?? 0) * 2) / 2));
  return formatGoldAmountAr(Math.max(0, Math.floor(gold)) + silver / 100);
}
function arrearsPoolSilver(gold: number, silverRemainder?: number): number {
  return Math.max(0, Math.floor(gold)) * 100 +
    Math.min(99.5, Math.max(0, Math.round((silverRemainder ?? 0) * 2) / 2));
}

function advisorAvailableAr(available: number): string {
  return available > 0 ? formatGoldAmountAr(available) : '0 ذهب';
}

export function advisorSickCount(
  citizens: readonly Pick<Citizen, 'illness'>[]
): number {
  return citizens.filter((c) => c.illness).length;
}

/** Medicine in clinics NOW — not last month's snapshot, which
 *  alarmed after restock and hid a later depletion. */
export function advisorMedicineStockTotal(
  clinicStock: Record<string, number> | undefined
): number {
  if (!clinicStock) return 0;
  return Object.values(clinicStock).reduce(
    (sum, v) =>
      sum + (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0),
    0
  );
}

/** Unburied dead NOW, from the live grave registry — not last
 *  month's snapshot, which alarmed for the buried and hid the
 *  newly unburied until month end. */
export function advisorUnburiedCount(
  graves: readonly Pick<GraveRecord, 'cubeId'>[]
): number {
  return graves.filter((g) => g.cubeId === null).length;
}

/** True when the standing cemeteries cannot hold the queued
 *  graves — no standing cemetery at all (a degraded one is
 *  stopped and receives no burial, V3.568), or every standing
 *  plot full. Graves already buried in a stopped plot stay
 *  buried and never fake fullness. Space waiting for the
 *  monthly burial pass is not a defect. */
export function cemeteryLacksSpace(
  cubes: Cube[],
  graves: readonly Pick<GraveRecord, 'cubeId'>[]
): boolean {
  const standingIds = new Set(
    cubes
      .filter(
        (c) =>
          c.owner === 'player' &&
          !c.degraded &&
          (c.themeId === 'cemetery' || c.secondThemeId === 'cemetery')
      )
      .map((c) => c.id)
  );
  const queued = graves.filter((g) => g.cubeId === null).length;
  const buriedStanding = graves.filter(
    (g) => g.cubeId !== null && standingIds.has(g.cubeId)
  ).length;
  return queued > standingIds.size * 30 - buriedStanding;
}

export interface AdvisorSurplus {
  resource: TradedResourceKey;
  qty: number;
  /** Units that must stay: a week of food/water, else a 20 floor. */
  reserve: number;
  surplusQty: number;
  unitPrice: number;
}

/**
 * The one resource the advisor may honestly call a sellable surplus:
 * stock above its reserve AND priced at/above base. Food keeps a
 * week of eating, water a week of drinking; other goods keep 20.
 * Returns null when nothing is truly surplus — the advisor then
 * must not invent a sale.
 */
export function pickAdvisorSurplusResource(
  warehouse: Warehouse,
  prices: PriceMap,
  population: number
): AdvisorSurplus | null {
  const pop = Math.max(0, Math.floor(population));
  let best: AdvisorSurplus | null = null;
  let bestValue = -1;
  for (const resource of TRADED_RESOURCES) {
    const qty = Math.max(0, Math.floor(warehouse[resource] ?? 0));
    const price = prices[resource] ?? 0;
    const base = BASE_BUY_PRICES[resource] ?? Infinity;
    const reserve = (FOOD_RESOURCES as readonly string[]).includes(resource)
      ? pop * FOOD_PER_PERSON_PER_DAY * 7
      : resource === 'water'
        ? Math.ceil((pop / PEOPLE_PER_WATER_PER_DAY) * 7)
        : 20;
    const surplusQty = qty - reserve;
    if (surplusQty <= 0 || price < base) continue;
    const value = surplusQty * price;
    if (value > bestValue) {
      bestValue = value;
      best = { resource, qty, reserve, surplusQty, unitPrice: price };
    }
  }
  return best;
}

/** V3.2526 owner: advisor ordered a shop with nothing
 * sellable (wheat cannot sit on a shop shelf). Rank real
 * opportunity first: raw -> manufacture -> trade. Null
 * only when sellable food exists or its producer stands. */
export function advisorStaffedThemes(
  state: Pick<GameState, 'cubes' | 'population' | 'citizens'>
): string[] {
  // V3.2536: one registered worker is not a running slot —
  // production.ts computeStaffing staffs a slot only when the
  // eligible pool covers the theme's full crew, and a partial
  // crew produces nothing. Read that same engine truth here;
  // counting any single registration hid stuck production
  // behind «افتح شغلًا».
  const citizens = state.citizens ?? [];
  const population = Math.max(0,
    Math.trunc(state.population ?? citizens.length));
  const staffing = computeStaffing(
    state.cubes ?? [], population, citizens);
  const themes: string[] = [];
  for (const cube of state.cubes ?? []) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    for (const slot of [0, 1] as const) {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      if (!themeId) continue;
      if (staffing.staffedSlots.has(makeSlotKey(cube.id, slot))) {
        themes.push(themeId);
      }
    }
  }
  return themes;
}

export function advisorIdleProductionCube(
  state: Pick<GameState, 'cubes' | 'population' | 'citizens'> &
    { warehouse?: GameState['warehouse'] }
): {cubeId:number;themeId:string}|null {
  const staffed=new Set(advisorStaffedThemes(state));
  const citizens=state.citizens??[];
  const population=Math.max(0,Math.trunc(state.population??citizens.length));
  const staffing=computeStaffing(state.cubes??[],population,citizens);
  const qty=(k:string)=>Math.max(0,state.warehouse?.[k]??0);
  const wanted = qty('flour')>0&&!staffed.has('bakery')?'bakery':qty('wheat')>0&&!staffed.has('mill')?'mill':qty('wheat')>0&&!staffed.has('bakery')?'bakery':null;
  // V3.2603: sea/apiary were absent — a stopped sea or
  // apiary beside a working food source read as no standing
  // production, so the shop was ordered before its repair.
  // V3.2605: cotton/flax/rubber gatherers were absent the
  // same way, although tea/sheep (also non-sellable) stood
  // in the list and cotton/flax gather beside sheep for
  // clothing — a stopped one ordered a shop before repair.
  // V3.2606: every category-'mines' gatherer (forest,
  // quarry, coal/iron/copper/gold/gem mines, oil well)
  // was absent too — a stopped wood/stone/metal gatherer
  // beside sellable bread ordered a shop before repair.
  // V3.2607: every industry producer (weaver, clothing
  // factory, tannery, shoe workshop, blacksmith,
  // carpenter, brick kiln, glass/steel furnaces, gear
  // workshop, workshop, jeweler) was absent the same
  // way — a stopped manufacture link beside sellable
  // bread ordered a shop before repair. Restaurant/cafe
  // are service and stay out.
  const themes=wanted?[wanted]:['wheat_farm','farm','sea','orchard','palm_grove','apiary','tea_farm','pasture','sheep_pasture','cotton_farm','flax_farm','rubber_grove','forest','quarry','coal_mine','iron_mine','copper_mine','gold_mine','gem_mine','oil_well','weaver','clothing_factory','tannery','shoe_workshop','blacksmith','carpenter','brick_kiln','glass_furnace','steel_furnace','gear_workshop','workshop','jeweler','bakery','mill'];
  for(const themeId of themes){
    // Per-cube truth (V3.2536): a full-crew building must not
    // hide a second building of the same theme stuck on a
    // partial crew; degraded slots are never staffed, so they
    // stay the open-it target.
    const cube=(state.cubes??[]).find(c=>c.owner==='player'&&
      ([0,1] as const).some(slot=>(slot===0?c.themeId:c.secondThemeId)===themeId&&
        !staffing.staffedSlots.has(makeSlotKey(c.id,slot))));
    if(cube) return {cubeId:cube.id,themeId};
  } return null;
}
/** Food that can actually sit on a shop shelf today.
 * Wheat/flour are not sellable: they must be manufactured
 * first (owner 2026-12-23 gather -> manufacture -> trade). */
export function advisorHasSellableFood(
  warehouse: Partial<Record<string, number>> | undefined,
): boolean {
  return ['fish','crops','fruit','dates','honey',
    'lamb','beef','bread']
    .some((k) => Math.max(0, warehouse?.[k] ?? 0) > 0);
}

/** V3.2748: a trade shop needs sellable goods with a NET
 * surplus after the reserve — a week of eating stays for the
 * people (same reserve law as pickAdvisorSurplusResource).
 * One sellable unit is not a trade; the advisor then ranks
 * gather/manufacture first instead of ordering a shop whose
 * shelf would eat the reserve. Null = no honest trade yet. */
export interface AdvisorSellableSurplus {
  resource: string;
  qty: number;
  reserve: number;
  surplusQty: number;
}
export function advisorSellableSurplus(
  warehouse: Partial<Record<string, number>> | undefined,
  population: number,
): AdvisorSellableSurplus | null {
  const pop = Math.max(0, Math.floor(population));
  const reserve = pop * FOOD_PER_PERSON_PER_DAY * 7;
  let total = 0;
  let best: { resource: string; qty: number } | null = null;
  for (const k of ['fish','crops','fruit','dates','honey',
    'lamb','beef','bread']) {
    const qty = Math.max(0, Math.floor(warehouse?.[k] ?? 0));
    total += qty;
    if (qty > 0 && (!best || qty > best.qty))
      best = { resource: k, qty };
  }
  const surplusQty = total - reserve;
  if (!best || surplusQty <= 0) return null;
  return { resource: best.resource, qty: total, reserve, surplusQty };
}

export function advisorProductionOpportunity(
  warehouse: Partial<Record<string, number>> | undefined,
  builtThemes: readonly string[],
): { themeId: string; titleAr: string; reasonAr: string;
  buttonAr: string } | null {
  const qty = (k: string) => Math.max(0, warehouse?.[k] ?? 0);
  const sellable = advisorHasSellableFood(warehouse);
  // V3.2589: the sea was absent — staffed fishermen with
  // no fish landed yet read as «no resources, grow wheat».
  // V3.2590: the apiary was absent the same way — a staffed
  // beekeeper with fruit in his store and no honey landed
  // yet read as «no resources, grow wheat» in the briefing.
  const producer = ['farm','wheat_farm','sea','orchard',
    'palm_grove','apiary','pasture','bakery']
    .some((t) => builtThemes.includes(t));
  // V3.2528: stuck flour/wheat outranks one sellable unit; the
  // sellable stock only cancels the grow-first fallback below.
  if (qty('flour') > 0 && !builtThemes.includes('bakery'))
    return { themeId: 'bakery', titleAr: 'ابدأ من هنا: ابنِ مخبزًا',
      reasonAr: 'عندك دقيق، المخبز يحوله خبزًا يتباع.',
      buttonAr: 'جهّز مخبزًا' };
  if (qty('wheat') > 0 && !builtThemes.includes('mill'))
    return { themeId: 'mill', titleAr: 'ابدأ من هنا: ابنِ طاحونة',
      reasonAr: 'عندك قمح، الطاحونة تحوله دقيقًا للمخبز.',
      buttonAr: 'جهّز طاحونة' };
  if (qty('wheat') > 0 && !builtThemes.includes('bakery'))
    return { themeId: 'bakery', titleAr: 'ابدأ من هنا: ابنِ مخبزًا',
      reasonAr: 'القمح يتصنع خبزًا في المخبز قبل التجارة.',
      buttonAr: 'جهّز مخبزًا' };
  if (sellable) return null;
  if (!producer)
    return { themeId: 'wheat_farm',
      titleAr: 'ابدأ من هنا: ازرع قمحًا',
      reasonAr: 'مفيش موارد للتجارة، نزرع قمحًا الأول.',
      buttonAr: 'جهّز مزرعة قمح' };
  return null;
}

/** V3.2584: production is running but has not produced
 * anything sellable yet (wheat/flour only, or a staffed
 * producer with empty shelves). Opportunity is null here
 * exactly as when food is ready — callers must not read
 * that null as «ready food» and order a shop. */
export function advisorProductionPending(
  warehouse: Partial<Record<string, number>> | undefined,
  staffedThemes: readonly string[],
): boolean {
  return advisorProductionOpportunity(warehouse, staffedThemes)
      === null &&
    !advisorHasSellableFood(warehouse) &&
    ['farm','wheat_farm','sea','orchard','palm_grove',
      'apiary','pasture','bakery']
      .some((t) => staffedThemes.includes(t));
}

/** V3.2588: pending (no shop yet) is not running. A full
 * crew with no inputs made the briefing claim «الإنتاج
 * شغال» while the engine froze the cycle. Running reads
 * the same operating gate the tick/panels read, per
 * staffed food building (mill included as chain link);
 * tea/sheep outputs are not sellable food. Blocked
 * pending still suppresses the shop, but names the stop
 * and opens the stopped place instead of claiming work. */
export interface AdvisorFoodProductionState {
  pending: boolean;
  running: boolean;
  blockedCubeId: number | null;
  blockedThemeId: string | null;
}
export function advisorFoodProductionState(input: {
  cubes: Cube[]; citizens: Citizen[]; population: number;
  warehouse: Warehouse;
  stores?: Record<string, Record<string, number> | undefined>;
  /** Live chain state for production-running truth. */
  chains?: ChainState;
  prices?: PriceMap;
}): AdvisorFoodProductionState {
  const staffedThemes = advisorStaffedThemes(input);
  const pending = advisorProductionPending(
    input.warehouse, staffedThemes);
  if (!pending) return { pending: false, running: false,
    blockedCubeId: null, blockedThemeId: null };
  const staffing = computeStaffing(
    input.cubes, input.population, input.citizens);
  const chains = input.chains ?? ({ stores: input.stores ?? {},
    jobs: [], progress: {} } as unknown as ChainState);
  const foodThemes = new Set(['farm', 'wheat_farm', 'sea',
    'mill', 'orchard', 'palm_grove', 'apiary', 'pasture',
    'bakery']);
  let blockedCubeId: number | null = null;
  let blockedThemeId: string | null = null;
  for (const cube of input.cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    for (const slot of [0, 1] as const) {
      const themeId = slotTheme(cube, slot);
      if (!themeId || !foodThemes.has(themeId)) continue;
      if (!staffing.staffedSlots.has(
        makeSlotKey(cube.id, slot))) continue;
      const running = isChainTheme(themeId)
        ? getChainBuildingStatus(input.cubes, chains,
            input.warehouse, cube.id, slot,
            staffing.staffedSlots, input.prices)
            ?.state === 'working' &&
          !(typeof cube.privateOwnerId === 'number' &&
            chainCycleLossMaking(themeId, input.prices))
        : getProductionOperatingConditions(themeId, cube,
            input.cubes, input.warehouse, true).length === 0;
      if (running) return { pending: true, running: true,
        blockedCubeId: null, blockedThemeId: null };
      if (blockedCubeId === null) {
        blockedCubeId = cube.id;
        blockedThemeId = themeId;
      }
    }
  }
  return { pending: true, running: false,
    blockedCubeId, blockedThemeId };
}

/** V3.2586 owner: the advisor ordered a clothing shop
 * (65 gold) with outfit-less citizens, clothes/cotton/
 * cloth 0/0/0 and no clothing chain staffed — the shop
 * would sell nothing. Rank gather -> manufacture ->
 * trade: fiber farm -> weaver -> factory -> shop.
 * V3.2591: a full crew is not a running chain either.
 * Staffed themes alone claimed «النسيج شغال» and ordered
 * or filled the shop while the gathering/weaver/factory
 * cycle could not run (split fiber, one cloth, dry farm,
 * sheep with no crops in its own store, private loss).
 * Running reads the same operating gate the tick/panels
 * read, per building (mirror of advisorFoodProductionState
 * V3.2588); stock counts per fiber kind at recipe size,
 * in building stores and on the road, not as a summed
 * warehouse total. Null only when ready clothes cover
 * the outfit-less or a chain link is really working /
 * dispatching toward them. A staffed but stopped link
 * is opened (cubeId), never replaced or hidden behind
 * a shop order. */
export interface AdvisorClothingOpportunity {
  themeId: string; titleAr: string; reasonAr: string;
  buttonAr: string; cubeId?: number;
}
export function advisorClothingOpportunity(input: {
  cubes: Cube[]; citizens: Citizen[]; population: number;
  warehouse: Warehouse;
  chains?: ChainState;
  stores?: ChainState['stores'];
  prices?: PriceMap;
}, needingOutfit = 0): AdvisorClothingOpportunity | null {
  const cubes = input.cubes ?? [];
  const citizens = input.citizens ?? [];
  const population = Math.max(0,
    Math.trunc(input.population ?? citizens.length));
  const staffing = computeStaffing(cubes, population, citizens);
  const chains = input.chains ?? ({ stores: input.stores ?? {},
    jobs: [], progress: {} } as unknown as ChainState);
  const stores = chains.stores ?? input.stores ?? {};
  const jobs = chains.jobs ?? [];
  const qty = (v: unknown) => Number.isFinite(v as number)
    ? Math.max(0, Math.floor(v as number)) : 0;
  const who = needingOutfit > 0
    ? `فيه ${citizensCountAr(needingOutfit)} بلا طقم: `
    : '';
  const gatherThemes = ['flax_farm', 'cotton_farm',
    'sheep_pasture'];
  const chainThemes = new Set([...gatherThemes, 'weaver',
    'clothing_factory']);
  interface Link {
    cube: Cube; slot: 0 | 1; themeId: string;
    staffed: boolean; working: boolean; loss: boolean;
    state: string | null;
  }
  const links: Link[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slotTheme(cube, slot);
      if (!themeId || !chainThemes.has(themeId)) continue;
      const staffed = !cube.degraded &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, slot));
      const loss = staffed &&
        typeof cube.privateOwnerId === 'number' &&
        chainCycleLossMaking(themeId as never, input.prices);
      const status = staffed
        ? getChainBuildingStatus(cubes, chains,
            input.warehouse, cube.id, slot,
            staffing.staffedSlots, input.prices)
        : null;
      links.push({ cube, slot, themeId, staffed, loss,
        state: status?.state ?? null,
        working: staffed && !loss &&
          status?.state === 'working' });
    }
  }
  const staffedHas = (t: string) =>
    links.some((l) => l.themeId === t && l.staffed);
  const workingHas = (t: string) =>
    links.some((l) => l.themeId === t && l.working);
  const gatheringStaffed = gatherThemes.some(staffedHas);
  const gatheringWorking = gatherThemes.some(workingHas);
  const weaverStaffed = staffedHas('weaver');
  const weaverWorking = workingHas('weaver');
  const factoryStaffed = staffedHas('clothing_factory');
  const factoryWorking = workingHas('clothing_factory');
  // A private consumer pulls its input from the central
  // warehouse (chains pullSlots); a crown one does not, so
  // warehouse stock alone never proves its cycle runs.
  const privateStaffed = (t: string) => links.some((l) =>
    l.themeId === t && l.staffed && !l.loss &&
    typeof l.cube.privateOwnerId === 'number');
  const brokerKeys = new Set<string>();
  for (const c of cubes) {
    if (c.owner !== 'player' || c.degraded) continue;
    for (const slot of [0, 1] as const) {
      const t = slotTheme(c, slot);
      const key = makeSlotKey(c.id, slot);
      if ((t === 'shop' || t === 'grand_market') &&
          staffing.staffedSlots.has(key)) brokerKeys.add(key);
    }
  }
  const brokerStanding = brokerKeys.size > 0;
  const storeQty = (themes: string[], resource: string) => {
    let total = 0;
    for (const cube of cubes) {
      if (cube.owner !== 'player' || cube.degraded) continue;
      for (const slot of [0, 1] as const) {
        const t = slotTheme(cube, slot);
        if (!t || !themes.includes(t)) continue;
        const store = stores[makeSlotKey(cube.id, slot)] as unknown as
          Record<string, number | undefined> | undefined;
        total += qty(store?.[resource]);
      }
    }
    return total;
  };
  const jobQtyTo = (resource: string, keys: Set<string>) =>
    jobs.filter((j) => j.resource === resource &&
      keys.has(j.toKey))
      .reduce((a, j) => a + qty(j.amount), 0);
  const standingKeys = (themes: string[]) => {
    const keys = new Set<string>();
    for (const cube of cubes) {
      if (cube.owner !== 'player' || cube.degraded) continue;
      for (const slot of [0, 1] as const) {
        const t = slotTheme(cube, slot);
        if (t && themes.includes(t))
          keys.add(makeSlotKey(cube.id, slot));
      }
    }
    return keys;
  };
  // V3.2595: ready clothes count only where they can be
  // sold — standing factory/clothing-shop stores and jobs
  // addressed to them. Central-warehouse clothes (and jobs
  // bound there) reach only a private clothing shop's
  // pull leg; a crown shop never receives them, and
  // clothes bound for a private warehouse building or a
  // degraded shop land stranded. All counted for everyone
  // and ordered a shop with nothing to sell.
  const privateClothingShop = cubes.some((cube) =>
    cube.owner === 'player' && !cube.degraded &&
    typeof cube.privateOwnerId === 'number' &&
    ([0, 1] as const).some((slot) =>
      slotTheme(cube, slot) === 'clothing_shop'));
  const readyClothes =
    storeQty(['clothing_factory', 'clothing_shop'], 'clothes') +
    jobQtyTo('clothes', standingKeys(
      ['clothing_factory', 'clothing_shop'])) +
    (privateClothingShop
      ? qty(input.warehouse?.clothes) +
        jobQtyTo('clothes', new Set(['warehouse']))
      : 0);
  // Ready stock covering everyone orders/fills the shop;
  // ready stock beside a working shop fills it first and
  // deriveFirstStep names the remaining shortfall there.
  // Ready stock short of everyone with no working shop
  // does not hide a stopped/absent chain behind a shop.
  const clothingShopWorking = advisorClothingShopState(
    cubes, citizens, population, stores).working;
  if (readyClothes > 0 &&
      (readyClothes >= Math.max(1, needingOutfit) ||
        clothingShopWorking)) return null;
  // Cloth that can reach a factory: weaver stores dispatch
  // onward and cloth jobs addressed to a standing factory
  // or weaver. V3.2595: warehouse-bound cloth jobs counted
  // for a crown factory that can never pull them (only a
  // private factory pulls the central warehouse), and jobs
  // to a private warehouse/degraded factory land stranded.
  const clothDispatch = storeQty(['weaver'], 'cloth') +
    jobQtyTo('cloth', standingKeys(
      ['clothing_factory', 'weaver']));
  // Warehouse cloth is excluded: a new crown factory
  // cannot pull it, so it never proves «عندك قماش».
  const clothTotal = clothDispatch +
    storeQty(['clothing_factory'], 'cloth');
  // Reachable is per staffed non-loss factory: its own
  // store, jobs addressed to it, weaver cloth dispatch
  // actually sends it, and central warehouse cloth/inbound
  // only through its private pull. V3.2596: dispatchFlow
  // sends weaver cloth to the NEAREST standing factory
  // regardless of staffing, up to its 600-per-good store
  // room (chains freeUnitsFor; factories carry no physical
  // capacity) — summing every weaver store for a farther
  // staffed factory returned null while a nearer unstaffed
  // factory absorbed the cloth and nothing could sew.
  // Allocate each weaver pool (store + inbound cloth)
  // nearest-first with that same room law.
  const factoryLinks = links.filter((l) =>
    l.themeId === 'clothing_factory' && !l.cube.degraded);
  const factoryRoom = new Map<string, number>();
  const clothAllocated = new Map<string, number>();
  for (const factory of factoryLinks) {
    const key = makeSlotKey(factory.cube.id, factory.slot);
    const store = stores[key] as unknown as
      Record<string, number | undefined> | undefined;
    factoryRoom.set(key, Math.max(0, 600 -
      qty(store?.cloth) -
      jobQtyTo('cloth', new Set([key]))));
    clothAllocated.set(key, 0);
  }
  for (const weaver of links.filter((l) =>
    l.themeId === 'weaver' && !l.cube.degraded)) {
    const weaverKey = makeSlotKey(weaver.cube.id,
      weaver.slot);
    const store = stores[weaverKey] as unknown as
      Record<string, number | undefined> | undefined;
    let pool = qty(store?.cloth) +
      jobQtyTo('cloth', new Set([weaverKey]));
    const targets = [...factoryLinks].sort((a, b) =>
      (Math.abs(a.cube.row - weaver.cube.row) +
        Math.abs(a.cube.col - weaver.cube.col)) -
      (Math.abs(b.cube.row - weaver.cube.row) +
        Math.abs(b.cube.col - weaver.cube.col)));
    for (const target of targets) {
      if (pool <= 0) break;
      const key = makeSlotKey(target.cube.id, target.slot);
      const sent = Math.min(pool, factoryRoom.get(key) ?? 0);
      if (sent <= 0) continue;
      factoryRoom.set(key, (factoryRoom.get(key) ?? 0) - sent);
      clothAllocated.set(key,
        (clothAllocated.get(key) ?? 0) + sent);
      pool -= sent;
    }
  }
  const clothReachable = factoryLinks
    .filter((l) => l.staffed && !l.loss)
    .some((factory) => {
      const factoryKey = makeSlotKey(factory.cube.id,
        factory.slot);
      const ownStore = stores[factoryKey] as unknown as
        Record<string, number | undefined> | undefined;
      const reachable = qty(ownStore?.cloth) +
        jobQtyTo('cloth', new Set([factoryKey])) +
        (clothAllocated.get(factoryKey) ?? 0) +
        (typeof factory.cube.privateOwnerId === 'number'
          ? qty(input.warehouse?.cloth) +
            jobQtyTo('cloth', new Set(['warehouse']))
          : 0);
      return reachable >= 2;
    });
  // Cloth dispatch strands at an unstaffed factory while
  // no staffed factory can complete a recipe: opening
  // that factory is the real next step, not a shop.
  const strandedFactory = factoryLinks.find((l) =>
    !l.staffed && (clothAllocated.get(
      makeSlotKey(l.cube.id, l.slot)) ?? 0) > 0);
  // Fiber per kind at recipe size (2 of ONE kind; the
  // weaver never mixes kinds in a cycle).
  const fiberSources: Record<string, string[]> = {
    cotton: ['cotton_farm', 'weaver'],
    flax: ['flax_farm', 'weaver'],
    wool: ['sheep_pasture', 'weaver', 'shop', 'grand_market'],
  };
  // V3.2598: fiberTotal is destination-aware like
  // clothTotal (V3.2595). Central-warehouse cotton/flax
  // has no leg to a crown weaver (only a private weaver
  // pulls the warehouse; wool only via broker restock),
  // and jobs bound for the warehouse or a warehouse
  // building land stranded — counting them ordered a
  // weaver with «عندك ألياف» it could never receive.
  const privateWeaverStanding = links.some((l) =>
    l.themeId === 'weaver' && !l.cube.degraded &&
    typeof l.cube.privateOwnerId === 'number');
  const fiberTotal: Record<string, number> = {};
  for (const kind of Object.keys(fiberSources)) {
    fiberTotal[kind] =
      storeQty(fiberSources[kind], kind) +
      jobQtyTo(kind, standingKeys(fiberSources[kind])) +
      (privateWeaverStanding ||
        (kind === 'wool' && brokerStanding)
        ? qty((input.warehouse as
            Record<string, number>)?.[kind]) +
          jobQtyTo(kind, new Set(['warehouse']))
        : 0);
  }
  const fiberKindReady = Object.values(fiberTotal)
    .some((n) => n >= 2);
  // V3.2594: reachable is per staffed weaver, destination
  // and kind. The aggregate above counted cotton 1+1 in
  // two weaver stores and jobs bound for the warehouse as
  // a recipe, returning null (shop order/fill) while no
  // single weaver could receive 2 of one kind. A weaver
  // counts its own store, jobs addressed to it, source
  // stores that dispatch onward (farm/sheep/broker shelf),
  // wool jobs addressed to a broker (shop -> weaver leg),
  // its private warehouse pull, and broker-restocked
  // warehouse wool. Warehouse-bound jobs count for nobody.
  const fiberSourceThemes: Record<string, string[]> = {
    cotton: ['cotton_farm'],
    flax: ['flax_farm'],
    wool: ['sheep_pasture', 'shop', 'grand_market'],
  };
  const fiberSourceKeys: Record<string, Set<string>> = {};
  for (const kind of Object.keys(fiberSources)) {
    const keys = new Set<string>();
    for (const cube of cubes) {
      if (cube.owner !== 'player' || cube.degraded) continue;
      for (const slot of [0, 1] as const) {
        const t = slotTheme(cube, slot);
        if (t && fiberSourceThemes[kind].includes(t))
          keys.add(makeSlotKey(cube.id, slot));
      }
    }
    fiberSourceKeys[kind] = keys;
  }
  const fiberReachable = links
    .filter((l) => l.themeId === 'weaver' && l.staffed &&
      !l.loss)
    .some((weaver) => {
      const weaverKey = makeSlotKey(weaver.cube.id,
        weaver.slot);
      const ownStore = stores[weaverKey] as unknown as
        Record<string, number | undefined> | undefined;
      return Object.keys(fiberSources).some((kind) => {
        const warehouseQty = qty(
          (input.warehouse as Record<string, number>)?.[kind]) +
          jobQtyTo(kind, new Set(['warehouse']));
        const reachable =
          qty(ownStore?.[kind]) +
          jobQtyTo(kind, new Set([weaverKey])) +
          storeQty(fiberSourceThemes[kind], kind) +
          jobQtyTo(kind, fiberSourceKeys[kind]) +
          // Warehouse stock (and warehouse-bound jobs on
          // arrival) feed only a private weaver's pull leg,
          // or wool through broker restock then the
          // shop -> weaver leg (chains dispatchFlow).
          (typeof weaver.cube.privateOwnerId === 'number' ||
            (kind === 'wool' && brokerStanding)
            ? warehouseQty : 0);
        return reachable >= 2;
      });
    });
  const openLink = (link: Link): AdvisorClothingOpportunity => ({
    themeId: link.themeId, cubeId: link.cube.id,
    titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج القائم',
    reasonAr: `${who}مكان الإنتاج واقف — افتحه وشغّله.`,
    buttonAr: 'افتح مكان الإنتاج',
  });
  const blockedLink = (themes: string[]) => links.find((l) =>
    themes.includes(l.themeId) && l.staffed && !l.working);
  const orderFactory = (reasonAr: string):
    AdvisorClothingOpportunity => ({
      themeId: 'clothing_factory',
      titleAr: 'ابدأ من هنا: ابنِ مصنع ملابس',
      reasonAr, buttonAr: 'جهّز مصنع ملابس',
    });
  const orderWeaver = (reasonAr: string):
    AdvisorClothingOpportunity => ({
      themeId: 'weaver',
      titleAr: 'ابدأ من هنا: ابنِ ورشة نسيج',
      reasonAr, buttonAr: 'جهّز ورشة نسيج',
    });
  const orderGather = (reasonAr: string):
    AdvisorClothingOpportunity => ({
      themeId: 'flax_farm',
      titleAr: 'ابدأ من هنا: ازرع كتانًا',
      reasonAr, buttonAr: 'جهّز مزرعة كتان',
    });
  // Really running / dispatching toward clothes: ordering
  // or filling the shop is honest.
  if (factoryWorking) return null;
  // V3.2592: a seated private loss-making factory is
  // paused by the engine — beside a working weaver it
  // still sews nothing, so null here ordered/filled a
  // clothing shop with zero clothes coming. The loss
  // link below opens it instead (gathering branch law).
  if (weaverWorking && factoryStaffed &&
      !blockedLink(['clothing_factory'])?.loss) return null;
  if (gatheringWorking && weaverStaffed && factoryStaffed &&
      !blockedLink(['weaver'])?.loss &&
      !blockedLink(['clothing_factory'])?.loss) return null;
  // A private loss-making link is paused by the engine;
  // open it instead of claiming its output.
  const lossLink = links.find((l) => l.loss &&
    !(l.themeId === 'weaver' && weaverWorking) &&
    !(l.themeId === 'clothing_factory' && factoryWorking) &&
    !(gatherThemes.includes(l.themeId) && gatheringWorking));
  if (lossLink && (clothTotal < 2 || lossLink.themeId !== 'weaver'))
    return openLink(lossLink);
  if (factoryStaffed && !clothReachable && strandedFactory &&
      clothTotal >= 2) return openLink(strandedFactory);
  if (factoryStaffed && clothReachable) return null;
  if (weaverStaffed && factoryStaffed && fiberReachable)
    return null;
  if (!factoryStaffed) {
    if (clothTotal >= 2)
      return orderFactory(
        `${who}عندك قماش، المصنع يخيطه ملابس.`);
    if (weaverWorking)
      return orderFactory(
        `${who}النسيج شغال، المصنع يخيط ملابس.`);
    if (gatheringWorking && weaverStaffed)
      return orderFactory(
        `${who}الألياف بتتجهز، المصنع يخيط ملابس.`);
    if (weaverStaffed && fiberKindReady) {
      const blocked = blockedLink(['weaver']);
      if (blocked) return openLink(blocked);
    }
    if (!weaverStaffed && (fiberKindReady || gatheringWorking))
      return orderWeaver(gatheringWorking
        ? `${who}الألياف بتتجهز، النسيج يعمل قماشًا.`
        : `${who}عندك ألياف، النسيج يعمل قماشًا.`);
    const blockedGather = blockedLink(gatherThemes);
    if (blockedGather && !gatheringWorking)
      return openLink(blockedGather);
    return orderGather(readyClothes > 0
      ? `${who}الملابس ما تكفيش الكل، نزرع كتانًا.`
      : `${who}مفيش ملابس للبيع، نزرع كتانًا.`);
  }
  // Factory staffed but starved: name the missing link.
  if (clothTotal >= 2) {
    const blocked = blockedLink(['clothing_factory']);
    if (blocked) return openLink(blocked);
  }
  if (!weaverStaffed) {
    if (fiberKindReady || gatheringWorking)
      return orderWeaver(gatheringWorking
        ? `${who}الألياف بتتجهز، النسيج يعمل قماشًا.`
        : `${who}عندك ألياف، النسيج يعمل قماشًا.`);
    const blockedGather = blockedLink(gatherThemes);
    if (blockedGather && !gatheringWorking)
      return openLink(blockedGather);
    return orderGather(
      `${who}القماش ما يكفيش المصنع، نزرع كتانًا.`);
  }
  if (fiberKindReady) {
    const blocked = blockedLink(['weaver']);
    if (blocked) return openLink(blocked);
  }
  const blockedGather = blockedLink(gatherThemes);
  if (blockedGather && !gatheringWorking)
    return openLink(blockedGather);
  if (gatheringStaffed && !gatheringWorking) {
    const blocked = blockedLink(gatherThemes);
    if (blocked) return openLink(blocked);
  }
  return orderGather(
    `${who}الألياف ما تكفيش النسيج، نزرع كتانًا.`);
}

/** V3.2586: a standing but unstaffed/stopped clothing
 * chain building is opened, not replaced (same law as
 * advisorIdleProductionCube, per-cube). */
export function advisorIdleClothingCube(
  state: Pick<GameState, 'cubes' | 'population' | 'citizens'>,
  themeId: string,
): { cubeId: number; themeId: string } | null {
  const citizens = state.citizens ?? [];
  const population = Math.max(0,
    Math.trunc(state.population ?? citizens.length));
  const staffing = computeStaffing(
    state.cubes ?? [], population, citizens);
  const themes = themeId === 'flax_farm'
    ? ['flax_farm', 'cotton_farm'] : [themeId];
  for (const t of themes) {
    const cube = (state.cubes ?? []).find((c) =>
      c.owner === 'player' &&
      ([0, 1] as const).some((slot) =>
        (slot === 0 ? c.themeId : c.secondThemeId) === t &&
        !staffing.staffedSlots.has(makeSlotKey(c.id, slot))));
    if (cube) return { cubeId: cube.id, themeId: t };
  }
  return null;
}

// ── First-minute guidance (V3.289, Instinct defect on V3.285) ─────
// After the story the map gave a new player no first step: no
// «ابدأ من هنا», the advisor showed statistics with no named step,
// and the loudest tappable things were land-price signs, so the
// first tap was buying land before building. deriveFirstStep names
// ONE step from the kingdom's real current shortage (same sources
// the panels read: homeless citizens, water/food days, staffed food
// source, employment counts) and routes one tap to its remedy. When
// the basics are covered it honestly says so and sends the player
// to today's goals instead of inventing a shortage. The step is
// derived, never stored: fix the shortage and it changes/vanishes.
export interface FirstStep {
  id: 'housing' | 'water' | 'food_source' | 'food_stock' | 'clinic' | 'medicine' | 'treasury' | 'arrears' | 'cemetery' | 'shop' | 'jobs' | 'mosque' | 'school' | 'clothing' | 'entertainment' | 'goals';
  titleAr: string;
  reasonAr: string;
  buttonAr: string;
  action: AdvisorAction;
  /** V3.1245: honest build cost + shortage, one short line. */
  costAr?: string;
  /** Workers, land and chain place for a build step. */
  planAr?: string;
}

/** The banner is for a kingdom in its first month only; an older
 *  kingdom is never nagged by it (the advisor card still names the
 *  current step for everyone). */
export function isFirstMonthKingdom(state: Pick<GameState, 'totalMonths'>): boolean {
  return Math.trunc(state.totalMonths ?? 0) < 1;
}

/** V3.1455: the advisor card names the real price of pressing
 *  «شغّل المساعدة» now — free in the first month (V3.1452),
 *  free again in a month already paid (V3.1451), otherwise the
 *  declared 5-gold salary. The face never promises a charge
 *  that will not happen. */
export function advisorHelpFaceLineAr(
  state: Pick<GameState, 'totalMonths' | 'advisorHelp'>
): string {
  if (!state.advisorHelp?.enabled && isFirstMonthKingdom(state)) {
    return 'أول شهر بلا مرتب — ينبّه ويجهّز، لا يصرف.';
  }
  if (!state.advisorHelp?.enabled &&
      state.advisorHelp?.paidMonth === Math.trunc(state.totalMonths ?? 0)) {
    return 'مرتب الشهر مدفوع — ينبّه ويجهّز، لا يصرف.';
  }
  return 'مرتب المستشار 5 ذهب — ينبّه ويجهّز، لا يصرف.';
}

/** V3.1453: dismissing the advice pill silences that step for
 *  the month it was dismissed in only. The paid advisor's salary
 *  is deducted every month for «ينبّه ويجهّز», so the same step
 *  must alert again when a new month is paid for. */
export function advisorPillDismissalKey(
  totalMonths: number,
  stepId: string
): string {
  return `${Math.trunc(totalMonths ?? 0)}:${stepId}`;
}

export function advisorPillDismissed(
  dismissedKey: string | string[] | null,
  totalMonths: number,
  stepId: string
): boolean {
  const key = advisorPillDismissalKey(totalMonths, stepId);
  return Array.isArray(dismissedKey)
    ? dismissedKey.includes(key)
    : dismissedKey === key;
}

/** V3.1454: the dismissal survives a reload inside its month —
 *  presentation state in localStorage, like tutorial progress.
 *  Validated on load: a forged value cannot silence a step. */
export const ADVISOR_PILL_DISMISSAL_STORAGE_KEY =
  'noor:advisor-pill-dismissed';

const ADVISOR_PILL_STEP_IDS = [
  'housing', 'water', 'food_source', 'food_stock', 'clinic',
  'medicine', 'treasury', 'arrears', 'cemetery', 'shop', 'jobs',
  'mosque', 'school', 'clothing', 'entertainment', 'goals',
];

export function parseAdvisorPillDismissalKey(
  raw: unknown
): string | null {
  if (typeof raw !== 'string') return null;
  const m = /^(\d+):([a-z_]+)$/.exec(raw);
  if (!m || !ADVISOR_PILL_STEP_IDS.includes(m[2])) return null;
  return `${Number(m[1])}:${m[2]}`;
}

/** V3.1456: dismissals are a set, not one slot — dismissing a
 *  second step in the same month must not resurrect the first
 *  step the player already closed that month. The saved set is
 *  validated entry by entry (a forged entry cannot silence a
 *  step), and the pre-V3.1456 single-key save still loads. */
export function parseAdvisorPillDismissalKeys(
  raw: unknown
): string[] {
  if (typeof raw !== 'string' || raw === '') return [];
  let entries: unknown[] = [raw];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) entries = parsed;
  } catch { /* legacy single key, not JSON */ }
  const keys: string[] = [];
  for (const entry of entries) {
    const key = parseAdvisorPillDismissalKey(entry);
    if (key && !keys.includes(key)) keys.push(key);
  }
  return keys.slice(-64);
}

export function advisorPillDismissalStorageKey(identity:string):string{return `noor:advisor-pill-dismissed:v2:${encodeURIComponent(identity)}`;}
export function loadAdvisorPillDismissals(identity:string):string[]{try{return parseAdvisorPillDismissalKeys(localStorage.getItem(advisorPillDismissalStorageKey(identity)));}catch{return[];}}
export function saveAdvisorPillDismissals(identity:string,keys:string[]):void{try{localStorage.setItem(advisorPillDismissalStorageKey(identity),JSON.stringify(keys));}catch{}}
export function clearAdvisorPillDismissals(identity:string):void{try{localStorage.removeItem(advisorPillDismissalStorageKey(identity));}catch{}}
export function migrateLegacyAdvisorPillDismissals(uid:string|null,slotOwnerUid:string|null):void{try{const raw=localStorage.getItem(ADVISOR_PILL_DISMISSAL_STORAGE_KEY);if(!raw)return;if(slotOwnerUid&&slotOwnerUid!==uid)return;const identity=uid?`uid:${uid}`:'guest';if(parseAdvisorPillDismissalKeys(raw).length===0){if(slotOwnerUid===uid)localStorage.removeItem(ADVISOR_PILL_DISMISSAL_STORAGE_KEY);return;}if(localStorage.getItem(advisorPillDismissalStorageKey(identity))!==null){localStorage.removeItem(ADVISOR_PILL_DISMISSAL_STORAGE_KEY);return;}localStorage.setItem(advisorPillDismissalStorageKey(identity),raw);if(localStorage.getItem(advisorPillDismissalStorageKey(identity))===raw)localStorage.removeItem(ADVISOR_PILL_DISMISSAL_STORAGE_KEY);}catch{}}
export function addAdvisorPillDismissal(
  keys: string[],
  totalMonths: number,
  stepId: string
): string[] {
  const month = Math.trunc(totalMonths ?? 0);
  // Older months can never match again — prune them so the set
  // stays this month's dismissals only.
  const kept = keys.filter((k) => k.startsWith(`${month}:`));
  const key = advisorPillDismissalKey(month, stepId);
  return kept.includes(key) ? kept : [...kept, key].slice(-64);
}

export function deriveFirstStep(state: GameState, playerLevel = 1): FirstStep {
  const citizens = state.citizens ?? [];
  const population = Math.max(0, Math.trunc(state.population ?? citizens.length));
  const goalsStep: FirstStep = {
    id: 'goals',
    titleAr: 'ابدأ من هنا: افتح أهداف اليوم',
    reasonAr: 'الأساسيات مغطاة — اختر هدف اليوم.',
    buttonAr: 'افتح أهداف اليوم',
    action: { type: 'open_objectives' },
  };
  // V3.1981: RES_AR covers every materialCosts key
  // (wood/stone/iron/brick/glass) — brick/glass printed raw
  // English («1 brick و1 glass»), and the amounts were bare
  // («ناقصك 2 خشب») while sibling shortage faces name the
  // unit («ينقص 2 وحدتين», V3.1928).
  const RES_AR: Record<string, string> = { wood: 'خشب', stone: 'حجر', iron: 'حديد', wheat: 'قمح', bread: 'خبز', brick: 'طوب', glass: 'زجاج' };
  const withCost = (s: FirstStep): FirstStep => {
    if (s.action.type !== 'arm_theme') return s;
    const def = THEMES[s.action.themeId];
    // V3.2542: «ناقصك» names the difference, not the
    // full bill — holding 1 of 2 wood lacked 1, not 2.
    const missing = Object.entries(def.materialCosts ?? {})
      .filter(([res, amt]) => (state.warehouse?.[res as never] ?? 0) < (amt ?? 0))
      .map(([res, amt]) => `${unitsObjectCountAr((amt ?? 0) - Math.max(0, state.warehouse?.[res as never] ?? 0))} ${RES_AR[res] ?? res}`);
    const goldShort = (state.gold ?? 0) < def.cost;
    s.costAr = missing.length || goldShort
      ? `التكلفة ${def.cost} ذهب —\nناقصك ${[...(goldShort ? ['ذهب'] : []), ...missing].join(' و')}.`
      : `التكلفة ${def.cost} ذهب — جاهز، اضغط وحطّه.`;
    const landAr = def.footprint === 'half' ? 'نصف أرض' : 'أرض كاملة';
    const workersAr = def.workers === 0
      ? 'بلا عمال'
      : def.workers === 1
        ? 'عامل واحد'
        : def.workers === 2
          ? 'عاملان'
          : workersCountAr(def.workers);
    const chainAr = def.category === 'trade'
      ? 'السلسلة: جمع وتصنيع، ثم تجارة هنا.'
      : (def.inputs?.length ?? 0) > 0
        ? 'السلسلة: جمع أولًا، تصنيع هنا، ثم تجارة.'
        : def.outputResource
          ? 'السلسلة: جمع هنا، ثم تصنيع وتجارة.'
          : 'خدمة للناس، بلا بيع مباشر.';
    s.planAr = `يحتاج ${workersAr} و${landAr}.\n${chainAr}`;
    return s;
  };
  // V3.2748 Advisor Actionability: a build step is presented
  // ready only when gold + every binding material is in hand
  // now (materials bind from level 2, checkMaterialCosts law).
  // Missing material routes to its ONE source place — the
  // standing producer cube, else arming that producer, else
  // the producer's own missing material (quarry needs wood,
  // so forest first: gather order). Gold-short with no source
  // route falls to goals, never an impossible «جهّز».
  const missingMaterials = (themeId: ThemeId): string[] =>
    playerLevel < 2 ? [] : Object.entries(
      THEMES[themeId].materialCosts ?? {})
      .filter(([res, amt]) =>
        (state.warehouse?.[res as never] ?? 0) < (amt ?? 0))
      .map(([res]) => res);
  const buildableNow = (themeId: ThemeId): boolean =>
    (state.gold ?? 0) >= THEMES[themeId].cost &&
    missingMaterials(themeId).length === 0;
  const materialSourceStep = (
    s: FirstStep, resource: string, depth: number,
  ): FirstStep | null => {
    if (depth > 3) return null;
    const producer = MATERIAL_PRODUCER_THEME[
      resource as TradedResourceKey];
    if (!producer) return null;
    const resAr = RES_AR[resource] ?? resource;
    const placeAr = STRINGS.themes[producer]?.name ?? producer;
    const standing = (state.cubes ?? []).find((c) =>
      c.owner === 'player' &&
      (c.themeId === producer || c.secondThemeId === producer));
    if (standing) return {
      id: s.id,
      titleAr: `ابدأ من هنا: هات ${resAr} أولًا`,
      reasonAr: `ناقص ${resAr} قبل البناء — افتح مصدره.`,
      buttonAr: `افتح ${placeAr}`,
      action: { type: 'focus_cube', cubeId: standing.id },
    };
    if (!adviceAvailability(
      { type: 'arm_theme', themeId: producer }, playerLevel)
      .available) return null;
    const producerMissing = missingMaterials(producer);
    if (producerMissing.length > 0)
      return materialSourceStep(s, producerMissing[0], depth + 1);
    if ((state.gold ?? 0) < THEMES[producer].cost) return null;
    return withCost({
      id: s.id,
      titleAr: `ابدأ من هنا: هات ${resAr} أولًا`,
      reasonAr: `ناقص ${resAr} قبل البناء — ابنِ مصدره.`,
      buttonAr: `جهّز ${placeAr}`,
      action: { type: 'arm_theme', themeId: producer },
    });
  };
  const step = (s: FirstStep): FirstStep => {
    const availability = adviceAvailability(s.action, playerLevel);
    if (availability.available) {
      if (s.action.type === 'arm_theme' &&
          !buildableNow(s.action.themeId)) {
        const missing = missingMaterials(s.action.themeId);
        if (missing.length > 0) {
          const source = materialSourceStep(s, missing[0], 0);
          if (source) return source;
        }
        return goalsStep;
      }
      return withCost(s);
    }
    // V3.1457: sick citizens are not «الأساسيات مغطاة» — the
    // clinic unlocks at level 2 and nobody heals without one
    // (V3.1251), so name the locked clinic and its opening
    // level (AUD-11) and route to goals, the way up. Locked
    // mosque/school/clothing/theater keep the no-nag goals
    // fallthrough: basics really are covered before them.
    if (s.id === 'clinic' && availability.unlockLevel !== null) {
      return {
        id: 'clinic',
        titleAr: 'ابدأ من هنا: مرضى بلا علاج',
        reasonAr: `العيادة تفتح في المستوى ${availability.unlockLevel} — كمّل أهدافك.`,
        buttonAr: 'افتح أهداف اليوم',
        action: { type: 'open_objectives' },
      };
    }
    return goalsStep;
  };

  const homeless = citizens.filter(
    (c) => citizenHousingLabelAr(c, state.cubes ?? []) === 'بلا سكن',
  ).length;
  if (homeless > 0) {
    const house = advisorHouseState(state.cubes ?? []);
    if (house.idleCubeId !== null) {
      return step({
        id: 'housing',
        titleAr: 'ابدأ من هنا: شغّل البيت الواقف',
        reasonAr: 'بيت واقف صيانة — افتحه وشوف المطلوب.',
        buttonAr: 'افتح البيت',
        action: { type: 'focus_cube', cubeId: house.idleCubeId },
      });
    }
    return step({
      id: 'housing',
      titleAr: 'ابدأ من هنا: ابنِ بيتًا',
      // V3.1806: name the counted noun («2 مواطنان بلا سكن»),
      // like the school step's childrenCountAr.
      reasonAr: `فيه ${citizensCountAr(homeless)} بلا سكن — البيت هو أول خطوة.`,
      buttonAr: 'جهّز بيتًا',
      action: { type: 'arm_theme', themeId: 'house' },
    });
  }
  const waterDays = computeWaterDaysOfSupply(state.warehouse, state.cubes, population);
  const well = advisorWellState(state.cubes ?? []);
  // V3.1324: stored water nobody can draw satisfies no one
  // (people.ts waterScore is 0 with no standing well), so a
  // missing/stopped well is the water step whatever the stored
  // days say; a working well beside a stopped one only steps
  // in on low water (V3.1304).
  if (!well.working || (Number.isFinite(waterDays) && waterDays < 3)) {
    if (well.built && well.idleCubeId !== null) {
      return step({
        id: 'water',
        titleAr: 'ابدأ من هنا: شغّل البئر',
        reasonAr: 'البئر واقفة صيانة — افتحها وشوف المطلوب.',
        buttonAr: 'افتح البئر',
        action: { type: 'focus_cube', cubeId: well.idleCubeId },
      });
    }
    return step({
      id: 'water',
      titleAr: 'ابدأ من هنا: ابنِ بئرًا',
      reasonAr: !well.working && waterDays >= 3
        ? 'مفيش بئر — الماء المخزن ما يوصلش للناس.'
        : `الماء يكفي ${daysCountAr(Math.max(0, Math.floor(waterDays)))}، شرب وإنتاج معًا — ابنِ بئرًا.`,
      buttonAr: 'جهّز بئرًا',
      action: { type: 'arm_theme', themeId: 'well' },
    });
  }
  const food = foodSourceState(state.cubes, population, citizens);
  if (!food.exists) {
    return step({
      id: 'food_source',
      titleAr: 'ابدأ من هنا: ابنِ مزرعة',
      reasonAr: 'لا مصدر طعام بعد.\nالمزرعة أول خطوة عشان الناس تأكل.',
      buttonAr: 'جهّز مزرعة',
      action: { type: 'arm_theme', themeId: 'farm' },
    });
  }
  if (!food.working && food.idleCubeId !== null) {
    return step({
      id: 'food_source',
      titleAr: 'ابدأ من هنا: شغّل مصدر الطعام',
      reasonAr: food.degraded
        ? 'مصدر الطعام متوقف صيانة.\nافتحه وشوف الصيانة المطلوبة.'
        : food.partialCrew > 0
          ? `مصدر الطعام طاقمه ناقص: ${workersCountAr(food.partialCrew)} من ${workersObjectCountAr(food.neededCrew)}.\nزوّد عاملًا يكمل الطاقم.`
          : 'مصدر الطعام بلا عمال.\nافتحه وشوف مين يشتغل فيه.',
      buttonAr: 'افتح مصدر الطعام',
      action: { type: 'focus_cube', cubeId: food.idleCubeId },
    });
  }
  const foodDays = advisorFoodDaysLeft(
    state.warehouse, population, citizens,
    state.chains?.stores, state.cubes ?? []);
  if (foodDays < 3) {
    // V3.1305: a stopped food source beside a working one is
    // reopened before building a new farm, same law as the well.
    if (food.stoppedCubeId !== null) {
      return step({
        id: 'food_stock',
        titleAr: 'ابدأ من هنا: شغّل مصدر الطعام الواقف',
        reasonAr: 'مصدر طعام واقف صيانة — افتحه وشوف المطلوب.',
        buttonAr: 'افتح مصدر الطعام',
        action: { type: 'focus_cube', cubeId: food.stoppedCubeId },
      });
    }
    return step({
      id: 'food_stock',
      titleAr: 'ابدأ من هنا: زوّد الأكل',
      reasonAr: `الأكل يكفي ${daysCountAr(Math.max(0, foodDays))} — ابنِ مزرعة.\nمخزون أسرة ما بيغذي غيرها.`,
      buttonAr: 'جهّز مزرعة',
      action: { type: 'arm_theme', themeId: 'farm' },
    });
  }
  const sick = advisorSickCount(citizens);
  const clinic = advisorClinicState(state.cubes ?? [], citizens, population);
  if (sick > 0 && !clinic.working) {
    return step(clinic.built && clinic.idleCubeId !== null ? {
      id: 'clinic',
      titleAr: 'ابدأ من هنا: شغّل العيادة',
      reasonAr: `فيه ${patientsCountAr(sick)} والعيادة واقفة — افتحها.`,
      buttonAr: 'افتح العيادة',
      action: { type: 'focus_cube', cubeId: clinic.idleCubeId },
    } : {
      id: 'clinic',
      titleAr: 'ابدأ من هنا: ابنِ عيادة',
      reasonAr: `فيه ${patientsCountAr(sick)} بلا عيادة — العيادة أول خطوة.`,
      buttonAr: 'جهّز عيادة',
      action: { type: 'arm_theme', themeId: 'clinic' },
    });
  }
  if (sick > clinic.workingSlots * CLINIC_PATIENTS_PER_MONTH) {
    // V3.1307: sick beyond the working clinics' monthly capacity
    // wait untreated — reopen the stopped clinic first, else
    // build another, instead of silence.
    if (clinic.stoppedCubeId !== null) {
      return step({
        id: 'clinic',
        titleAr: 'ابدأ من هنا: شغّل العيادة الواقفة',
        reasonAr: 'مرضى أكثر من طاقة العيادة — افتح الواقفة.',
        buttonAr: 'افتح العيادة',
        action: { type: 'focus_cube', cubeId: clinic.stoppedCubeId },
      });
    }
    return step({
      id: 'clinic',
      titleAr: 'ابدأ من هنا: ابنِ عيادة تانية',
      reasonAr: 'مرضى أكثر من طاقة العيادة — عيادة تانية تلزم.',
      buttonAr: 'جهّز عيادة',
      action: { type: 'arm_theme', themeId: 'clinic' },
    });
  }
  // V3.1328: a staffed clinic with zero medicine treats nobody
  // needing medicine (health.ts assignment requires stock), and
  // restock imports floor(gold / price) units — below one unit's
  // price that is zero forever, yet the advisor skipped the sick
  // for clothing. V3.1332: a partial stock/import short of the
  // units the cases need leaves the rest untreated just the
  // same. V3.1334: stock is per clinic, not summed — assignment
  // needs ONE clinic holding a case's units, so 1+1 across two
  // clinics cannot treat pneumonia (2 units). Mirror health.ts:
  // sequential import fills staffed clinics in cube order, then
  // triage assigns each case to the first clinic with capacity
  // and enough stock. Name the exact gold shortfall that makes
  // every case treatable; treatable cases stay silent.
  const medicineSeekers = citizens
    .flatMap((c) => {
      const def = c.illness
        ? DISEASE_BY_ID.get(c.illness.diseaseId) : undefined;
      return def && def.medicineUnits > 0 && c.illness
        ? [{ id: c.id, def, illness: c.illness }] : [];
    })
    .sort((a, b) => {
      const sevA = a.def.severity * 10 + a.illness.stage;
      const sevB = b.def.severity * 10 + b.illness.stage;
      if (sevB !== sevA) return sevB - sevA;
      if (b.illness.monthsSick !== a.illness.monthsSick) {
        return b.illness.monthsSick - a.illness.monthsSick;
      }
      return a.id - b.id;
    });
  if (clinic.working && medicineSeekers.length > 0) {
    const staffing = computeStaffing(
      state.cubes ?? [], population, citizens);
    const clinicStocks: number[] = [];
    for (const cube of state.cubes ?? []) {
      if (cube.owner !== 'player' || cube.degraded) continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
        if (themeId !== 'clinic') continue;
        const key = makeSlotKey(cube.id, slot);
        if (!staffing.staffedSlots.has(key)) continue;
        const stock = state.health?.clinicStock?.[key];
        clinicStocks.push(
          typeof stock === 'number' && Number.isFinite(stock)
            ? Math.max(0, Math.floor(stock)) : 0);
      }
    }
    const workingMedicine = clinicStocks.reduce((s, u) => s + u, 0);
    const importRoom = clinicStocks.reduce(
      (s, u) => s + Math.max(0, CLINIC_MEDICINE_CAPACITY - u), 0);
    const gold = Math.max(0, Math.floor(state.gold ?? 0));
    const allTreatable = (extraImportUnits: number): boolean => {
      const stocks = [...clinicStocks];
      let importLeft = Math.min(
        importRoom,
        Math.floor(gold / MEDICINE_IMPORT_PRICE) + extraImportUnits);
      for (let i = 0; i < stocks.length && importLeft > 0; i++) {
        const add = Math.min(
          Math.max(0, CLINIC_MEDICINE_CAPACITY - stocks[i]), importLeft);
        stocks[i] += add;
        importLeft -= add;
      }
      const capacity = stocks.map(() => CLINIC_PATIENTS_PER_MONTH);
      for (const seeker of medicineSeekers) {
        const idx = stocks.findIndex(
          (u, i) => capacity[i] > 0 && u >= seeker.def.medicineUnits);
        if (idx < 0) return false;
        stocks[idx] -= seeker.def.medicineUnits;
        capacity[idx] -= 1;
      }
      return true;
    };
    if (!allTreatable(0)) {
      let extraUnits = 0;
      while (extraUnits < importRoom && !allTreatable(extraUnits + 1)) {
        extraUnits += 1;
      }
      extraUnits += 1;
      // V3.1612: name the treasury silver purse exactly — 4 gold
      // + 99.5 silver lacks 1 gold + 0.5 silver for 3 units, not
      // 2 whole gold. Forged silver clamped at the 99.5 fraction
      // cap, NaN zero. Display only; the import gate is whole
      // gold in health.ts and stays untouched.
      const treasurySilver = Math.min(99.5, Math.max(0, Math.round(
        (typeof state.treasurySilver === 'number' &&
        Number.isFinite(state.treasurySilver)
          ? state.treasurySilver : 0) * 2) / 2));
      const treasuryExactGold = gold + treasurySilver / 100;
      const missingGold = extraUnits <= importRoom
        ? extraUnits * MEDICINE_IMPORT_PRICE -
          (gold % MEDICINE_IMPORT_PRICE) - treasurySilver / 100
        : Math.max(
            MEDICINE_IMPORT_PRICE,
            (medicineSeekers.reduce((s, x) => s + x.def.medicineUnits, 0) -
              workingMedicine) * MEDICINE_IMPORT_PRICE - treasuryExactGold);
      return step({
        id: 'medicine',
        titleAr: 'ابدأ من هنا: زوّد الخزينة للدواء',
        reasonAr: workingMedicine <= 0 && gold < MEDICINE_IMPORT_PRICE
          ? `العيادة بلا دواء، الوحدة بـ${MEDICINE_IMPORT_PRICE} ذهب وخزينتك ${advisorAvailableAr(treasuryExactGold)}.`
          : `الدواء ما يكفيش المرضى — ناقص ${formatGoldAmountAr(missingGold)} للاستيراد.`,
        buttonAr: 'افتح البنك',
        action: { type: 'open_bank' },
      });
    }
  }
  if ((state.gold ?? 0) <= 0) {
    return step({
      id: 'treasury',
      titleAr: 'ابدأ من هنا: الخزينة فاضية',
      reasonAr: 'مفيش ذهب للبناء — افتح بنك الشعب.',
      buttonAr: 'افتح البنك',
      action: { type: 'open_bank' },
    });
  }
  if (arrearsPoolSilver(state.arrears ?? 0, state.salarySystem?.unpaidSilver) > 0) {
    // V3.1297: unpaid wages lower satisfaction gradually — the
    // advisor names them before shop/jobs instead of skipping.
    return step({
      id: 'arrears',
      titleAr: 'ابدأ من هنا: ادفع الأجور المتأخرة',
      reasonAr: `عليك ${arrearsAmountAr(state.arrears ?? 0, state.salarySystem?.unpaidSilver)} أجور متأخرة مجمعة.\nبتخصم من الرضا بالتدريج، وبتتسوى مع الرواتب.`,
      buttonAr: 'افتح البنك',
      action: { type: 'open_bank' },
    });
  }
  const unburied = advisorUnburiedCount(state.cemetery?.graves ?? []);
  if (unburied > 0 && cemeteryLacksSpace(state.cubes ?? [], state.cemetery?.graves ?? [])) {
    // V3.1300: the unburied dead outrank shop/jobs — dignity
    // first; a stopped cemetery is opened, not replaced.
    const cemetery = advisorCemeteryState(state.cubes ?? []);
    if (cemetery.built && cemetery.idleCubeId !== null) {
      return step({
        id: 'cemetery',
        titleAr: 'ابدأ من هنا: شغّل المقبرة',
        reasonAr: 'المقبرة واقفة صيانة — افتحها وشوف المطلوب.',
        buttonAr: 'افتح المقبرة',
        action: { type: 'focus_cube', cubeId: cemetery.idleCubeId },
      });
    }
    return step({
      id: 'cemetery',
      titleAr: 'ابدأ من هنا: ابنِ مقبرة',
      reasonAr: `فيه ${deceasedCountAr(unburied)} بلا قبر — المقبرة أول خطوة.`,
      buttonAr: 'جهّز مقبرة',
      action: { type: 'arm_theme', themeId: 'cemetery' },
    });
  }
  const shop = advisorShopState(
    state.cubes ?? [], citizens, population, state.chains?.stores);
  // V3.2534 owner: production before trade at the branch
  // level too — stuck wheat/flour must not hide behind
  // «املأ/شغّل المحل» when nothing sellable can fill it.
  const productionOpp = advisorProductionOpportunity(
    state.warehouse, advisorStaffedThemes(state));
  if (productionOpp) {
    const idleProduction = advisorIdleProductionCube(state);
    if (idleProduction && idleProduction.themeId === productionOpp.themeId) {
      return step({ id: 'jobs',
        titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج القائم',
        reasonAr: 'مكان الإنتاج موجود واقف — افتحه وشغّله أولًا.',
        buttonAr: 'افتح مكان الإنتاج',
        action: { type: 'focus_cube', cubeId: idleProduction.cubeId } });
    }
    return step({ id: 'jobs', titleAr: productionOpp.titleAr,
      reasonAr: productionOpp.reasonAr, buttonAr: productionOpp.buttonAr,
      action: { type: 'arm_theme', themeId: productionOpp.themeId as never } });
  }
  // V3.2584 owner: a running chain that has not produced
  // yet (wheat only, mill+bakery staffed) made this branch
  // claim «عندك أكل جاهز» and order a shop with nothing
  // sellable, or «املأ المحل» with nothing to fill it.
  // Shop steps need real sellable food; otherwise fall
  // through to the next real shortage (jobs/mosque/...).
  // V3.2748: trade needs net surplus after the reserve, not
  // any sellable unit (see advisorSellableSurplus).
  const sellableFood = advisorSellableSurplus(
    state.warehouse, population) !== null;
  if (sellableFood && shop.working && !shop.stocked &&
      shop.workingCubeId !== null) {
    // V3.1327: staffed but empty shelves sell nobody food
    // (spending.ts stocked filter) — open the shop and name
    // the shelf instead of moving on in silence.
    return step({
      id: 'shop',
      titleAr: 'ابدأ من هنا: املأ المحل',
      reasonAr: 'المحل فاضي — افتحه وشوف مخزونه.',
      buttonAr: 'افتح المحل',
      action: { type: 'focus_cube', cubeId: shop.workingCubeId },
    });
  }
  if (sellableFood && !shop.working) {
    if (shop.built && shop.idleCubeId !== null) {
      return step({
        id: 'shop',
        titleAr: `ابدأ من هنا: شغّل ${shop.idleNameAr}`,
        reasonAr: shop.degraded
          ? `${shop.idleNameAr} واقف صيانة — افتحه وشوف المطلوب.`
          : shop.partialCrew > 0
            ? `${shop.idleNameAr} طاقمه ناقص: ${workersCountAr(shop.partialCrew)} من ${workersObjectCountAr(shop.neededCrew)}.\nزوّد عاملًا.`
            : `${shop.idleNameAr} بلا عامل — افتحه وشوف مين يشتغل.`,
        buttonAr: `افتح ${shop.idleNameAr}`,
        action: { type: 'focus_cube', cubeId: shop.idleCubeId },
      });
    }
    const idleProd = advisorIdleProductionCube(state);
    if (idleProd) return step({ id: 'jobs',
      titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج القائم',
      reasonAr: 'مكان الإنتاج موجود واقف — افتحه وشغّله أولًا.',
      buttonAr: 'افتح مكان الإنتاج',
      action: { type: 'focus_cube', cubeId: idleProd.cubeId } });
    const opp = advisorProductionOpportunity(state.warehouse,
      advisorStaffedThemes(state));
    if (opp) return step({ id: 'jobs', titleAr: opp.titleAr,
      reasonAr: opp.reasonAr, buttonAr: opp.buttonAr,
      action: { type: 'arm_theme', themeId: opp.themeId as never } });
    return step({
      id: 'shop',
      titleAr: 'ابدأ من هنا: ابنِ محلًا',
      reasonAr: 'عندك أكل جاهز، المحل يبيعه للناس.',
      buttonAr: 'جهّز محلًا',
      action: { type: 'arm_theme', themeId: 'shop' },
    });
  }
  const unemployed = computeEmploymentCounts(state.cubes, citizens, state.totalMonths).unemployed;
  if (unemployed > 0) {
    const stoppedWorkplace = advisorStoppedWorkplaceCubeId(state.cubes ?? []);
    if (stoppedWorkplace !== null) {
      return step({
        id: 'jobs',
        titleAr: 'ابدأ من هنا: شغّل مكان العمل الواقف',
        reasonAr: 'مكان عمل واقف صيانة — افتحه وشوف المطلوب.',
        buttonAr: 'افتح مكان العمل',
        action: { type: 'focus_cube', cubeId: stoppedWorkplace },
      });
    }
    const idleProd = advisorIdleProductionCube(state);
    if (idleProd) return step({ id: 'jobs',
      titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج القائم',
      reasonAr: 'مكان الإنتاج موجود واقف — افتحه وشغّله أولًا.',
      buttonAr: 'افتح مكان الإنتاج',
      action: { type: 'focus_cube', cubeId: idleProd.cubeId } });
    const opp = advisorProductionOpportunity(state.warehouse,
      advisorStaffedThemes(state));
    if (opp) return step({ id: 'jobs', titleAr: opp.titleAr,
      reasonAr: opp.reasonAr, buttonAr: opp.buttonAr,
      action: { type: 'arm_theme', themeId: opp.themeId as never } });
    // V3.2584/V3.2588: production pending must not arm a
    // shop for jobs either. Running falls through to the
    // next real shortage; blocked opens the stopped place.
    const foodProduction = advisorFoodProductionState({
      cubes: state.cubes ?? [], citizens, population,
      warehouse: state.warehouse, chains: state.chains,
      stores: state.chains?.stores, prices: state.prices });
    if (foodProduction.pending && !foodProduction.running &&
        foodProduction.blockedCubeId !== null)
      return step({ id: 'jobs',
        titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج الواقف',
        reasonAr: 'الإنتاج واقف — افتحه وشوف الناقص.',
        buttonAr: 'افتح مكان الإنتاج',
        action: { type: 'focus_cube',
          cubeId: foodProduction.blockedCubeId } });
    if (!foodProduction.pending) {
      // V3.2748: providing work is not starting trade. The
      // jobs step arms a real workplace in gather ->
      // manufacture order that is buildable now; a shop is
      // ordered only by the trade branch above, with net
      // surplus and materials in hand. If none is buildable,
      // the step gate routes to the missing material source.
      const workplace = (['forest', 'wheat_farm', 'farm',
        'quarry', 'mill', 'bakery'] as ThemeId[]).find((t) =>
        adviceAvailability({ type: 'arm_theme', themeId: t },
          playerLevel).available && buildableNow(t))
        ?? (['forest', 'wheat_farm', 'farm'] as ThemeId[])
          .find((t) => adviceAvailability(
            { type: 'arm_theme', themeId: t }, playerLevel)
            .available);
      if (workplace) {
        const placeAr = STRINGS.themes[workplace]?.name
          ?? workplace;
        return step({
          id: 'jobs',
          titleAr: 'ابدأ من هنا: افتح شغلًا',
          reasonAr: `فيه ${unemployedCountAr(unemployed)} عن الشغل — مكان عمل جديد يشغّلهم.`,
          buttonAr: `جهّز ${placeAr}`,
          action: { type: 'arm_theme', themeId: workplace },
        });
      }
    }
  }
  const mosque = advisorMosqueState(state.cubes ?? []);
  if (!mosque.working) {
    // V3.1308: basics covered but prayer has no standing mosque —
    // name it instead of silence; locked levels fall to goals.
    if (mosque.built && mosque.idleCubeId !== null) {
      return step({
        id: 'mosque',
        titleAr: 'ابدأ من هنا: شغّل المسجد',
        reasonAr: 'المسجد واقف صيانة — افتحه وشوف المطلوب.',
        buttonAr: 'افتح المسجد',
        action: { type: 'focus_cube', cubeId: mosque.idleCubeId },
      });
    }
    return step({
      id: 'mosque',
      titleAr: 'ابدأ من هنا: ابنِ مسجدًا',
      reasonAr: 'بلا مسجد الناس ما تصليش جماعة.',
      buttonAr: 'جهّز مسجدًا',
      action: { type: 'arm_theme', themeId: 'mosque' },
    });
  }
  // V3.1311: worshippers beyond the standing mosques' places
  // (prayer.ts: age 14+, not in camp, 24 per mosque) have
  // nowhere to pray — reopen the stopped mosque first, else
  // build another, instead of silence.
  const worshippers = citizens.filter(
    (c) => !c.inCamp && ageYears(c, state.totalMonths) >= 14,
  ).length;
  if (worshippers > mosque.workingCount * MOSQUE_CAPACITY_PER_BUILDING) {
    if (mosque.stoppedCubeId !== null) {
      return step({
        id: 'mosque',
        titleAr: 'ابدأ من هنا: شغّل المسجد الواقف',
        reasonAr: 'المصلين أكثر من سعة المسجد — افتح الواقف.',
        buttonAr: 'افتح المسجد',
        action: { type: 'focus_cube', cubeId: mosque.stoppedCubeId },
      });
    }
    return step({
      id: 'mosque',
      titleAr: 'ابدأ من هنا: ابنِ مسجدًا تانيًا',
      reasonAr: 'المصلين أكثر من سعة المسجد — مسجد تاني يلزم.',
      buttonAr: 'جهّز مسجدًا',
      action: { type: 'arm_theme', themeId: 'mosque' },
    });
  }
  // V3.1319: children aged 6-13 learn only from a staffed
  // standing school (institutions.ts); with none working the
  // advisor named nothing and sent the player to goals.
  const children = citizens.filter(
    (c) => !c.inCamp && ageYears(c, state.totalMonths) >= 6 &&
      ageYears(c, state.totalMonths) <= 13,
  ).length;
  if (children > 0) {
    const school = advisorSchoolState(state.cubes ?? [], citizens, population);
    if (!school.working) {
      if (school.built && school.idleCubeId !== null) {
        return step({
          id: 'school',
          titleAr: 'ابدأ من هنا: شغّل المدرسة',
          reasonAr: school.degraded
            ? 'المدرسة واقفة صيانة — افتحها وشوف المطلوب.'
            : 'المدرسة بلا معلم — افتحها وشوف مين يعلّم.',
          buttonAr: 'افتح المدرسة',
          action: { type: 'focus_cube', cubeId: school.idleCubeId },
        });
      }
      return step({
        id: 'school',
        titleAr: 'ابدأ من هنا: ابنِ مدرسة',
        // V3.1995: pronoun agrees with the child count
        // («1 طفل … تعلّمه», «2 طفلان … تعلّمهما»).
        reasonAr: `فيه ${childrenCountAr(children)} بلا مدرسة — المدرسة ${teachesThemAr(children)}.`,
        buttonAr: 'جهّز مدرسة',
        action: { type: 'arm_theme', themeId: 'school' },
      });
    }
  }
  // V3.1322: adults with no outfit and no wearable spare buy
  // only from a staffed clothing shop (spending.ts); with none
  // working the advisor named nothing and sent the player to
  // goals, while the shop step promised clothes it never sells.
  const needingOutfit = citizens.filter(
    (c) => !c.inCamp && ageYears(c, state.totalMonths) >= 15 &&
      !currentOutfit(c) &&
      wearableWardrobeOutfitIndex(getWardrobe(c)) < 0,
  ).length;
  if (needingOutfit > 0) {
    const clothing = advisorClothingShopState(
      state.cubes ?? [], citizens, population, state.chains?.stores);
    // V3.2586 owner: no shop order/fill with nothing
    // sellable and no chain running — rank the chain
    // first (gather -> manufacture -> trade). A stocked
    // shop covering everyone stays covered/silent.
    const clothingCovered = clothing.working &&
      clothing.stockTotal >= needingOutfit;
    const clothingOpp = clothingCovered ? null
      : advisorClothingOpportunity({
          cubes: state.cubes ?? [], citizens, population,
          warehouse: state.warehouse, chains: state.chains,
          stores: state.chains?.stores, prices: state.prices,
        }, needingOutfit);
    if (clothingOpp) {
      // V3.2591: a staffed but stopped chain link is opened
      // by its own cubeId; an unstaffed standing one is
      // opened instead of replaced (V3.2586).
      const idleChain = clothingOpp.cubeId !== undefined
        ? { cubeId: clothingOpp.cubeId }
        : advisorIdleClothingCube(state, clothingOpp.themeId);
      if (idleChain) {
        return step({ id: 'clothing',
          titleAr: 'ابدأ من هنا: شغّل مكان الإنتاج القائم',
          reasonAr: 'مكان الإنتاج موجود واقف — افتحه وشغّله أولًا.',
          buttonAr: 'افتح مكان الإنتاج',
          action: { type: 'focus_cube',
            cubeId: idleChain.cubeId } });
      }
      return step({ id: 'clothing',
        titleAr: clothingOpp.titleAr,
        reasonAr: clothingOpp.reasonAr,
        buttonAr: clothingOpp.buttonAr,
        action: { type: 'arm_theme',
          themeId: clothingOpp.themeId as never } });
    }
    if (clothing.working && clothing.stockTotal < needingOutfit &&
        clothing.workingCubeId !== null) {
      // V3.1325: staffed but empty shelves sell nobody an
      // outfit (spending.ts stocked filter) — open the shop
      // and name the stock instead of moving on in silence.
      // V3.1333: a partial stock short of the adults needing
      // an outfit leaves the rest unclothed just the same —
      // each outfit consumes one unit.
      return step({
        id: 'clothing',
        titleAr: 'ابدأ من هنا: املأ محل الملابس',
        reasonAr: clothing.stockTotal <= 0
          ? 'محل الملابس فاضي — افتحه وشوف مخزونه.'
          : `الملابس ما تكفيش الكل — ناقص ${outfitSetsCountAr(needingOutfit - clothing.stockTotal)}.`,
        buttonAr: 'افتح محل الملابس',
        action: { type: 'focus_cube', cubeId: clothing.workingCubeId },
      });
    }
    if (!clothing.working) {
      if (clothing.built && clothing.idleCubeId !== null) {
        return step({
          id: 'clothing',
          titleAr: 'ابدأ من هنا: شغّل محل الملابس',
          reasonAr: clothing.degraded
            ? 'محل الملابس واقف صيانة — افتحه وشوف المطلوب.'
            : 'محل الملابس بلا بائع — افتحه وشوف مين يبيع.',
          buttonAr: 'افتح محل الملابس',
          action: { type: 'focus_cube', cubeId: clothing.idleCubeId },
        });
      }
      return step({
        id: 'clothing',
        titleAr: 'ابدأ من هنا: ابنِ محل ملابس',
        // V3.1806: name the counted noun («3 مواطنين بلا طقم»).
        // V3.1996: pronoun agrees with the outfit-less count
        // («1 مواطن … يكسوه», «2 مواطنان … يكسوهما»).
        reasonAr: `فيه ${citizensCountAr(needingOutfit)} بلا طقم — محل الملابس ${clothesThemAr(needingOutfit)}.`,
        buttonAr: 'جهّز محل ملابس',
        action: { type: 'arm_theme', themeId: 'clothing_shop' },
      });
    }
  }
  // V3.1323: basics, school and clothing covered, but no staffed
  // theater/cafe/restaurant — entertainment caps satisfaction
  // (people.ts) and the advisor named nothing. One clear step.
  // V3.1335: a staffed cafe alone still leaves entertainment at
  // 55 (mosque 30 + shop 15 + cafe 10) — below enough — so the
  // step keys on the missing theater, not on every venue.
  const entertainment = getEntertainmentBreakdown(
    state.cubes ?? [], state.warehouse, citizens, state.totalMonths);
  if (entertainment.score < 60 && !entertainment.theater) {
    const venue = advisorEntertainmentState(
      state.cubes ?? [], citizens, population);
    if (venue.built && venue.idleCubeId !== null) {
      return step({
        id: 'entertainment',
        titleAr: 'ابدأ من هنا: شغّل مكان الترفيه',
        reasonAr: venue.degraded
          ? 'مكان الترفيه واقف صيانة — افتحه وشوف المطلوب.'
          : 'مكان الترفيه بلا طاقم — افتحه وشوف مين يشتغل.',
        buttonAr: 'افتح مكان الترفيه',
        action: { type: 'focus_cube', cubeId: venue.idleCubeId },
      });
    }
    return step({
      id: 'entertainment',
      titleAr: 'ابدأ من هنا: ابنِ مسرحًا',
      reasonAr: entertainment.cafe || entertainment.restaurant
        ? 'الترفيه لسه قليل — المسرح يرفع رضاهم.'
        : 'مفيش ترفيه للناس — المسرح يرفع رضاهم.',
      buttonAr: 'جهّز مسرحًا',
      action: { type: 'arm_theme', themeId: 'theater' },
    });
  }
  // V3.1337: score reads enough only because an empty kitchen
  // still counts its bonus — name filling that venue instead
  // of silence to goals.
  const emptyVenue = advisorEntertainmentState(
    state.cubes ?? [], citizens, population, state.chains?.stores,
  ).emptyVenue;
  if (emptyVenue !== null) {
    const isCafe = emptyVenue.themeId === 'cafe';
    return step({
      id: 'entertainment',
      titleAr: isCafe ? 'ابدأ من هنا: املأ المقهى' : 'ابدأ من هنا: املأ المطعم',
      reasonAr: isCafe
        ? 'المقهى فاضي — افتحه وشوف مخزونه.'
        : 'المطعم فاضي — افتحه وشوف مخزونه.',
      buttonAr: isCafe ? 'افتح المقهى' : 'افتح المطعم',
      action: { type: 'focus_cube', cubeId: emptyVenue.cubeId },
    });
  }
  return goalsStep;
}

/** V3.1266 (احمد 16:16; Instinct live V3.1262): the advisor's first
 *  step on the MAIN screen for every kingdom — the advice pill only
 *  shows in the first month / with advisor help on, so an older
 *  kingdom saw no advice until opening the panel. Same
 *  deriveFirstStep the panel shows first, shortened for the existing
 *  advisor button (no new block on a crowded screen). Hidden while
 *  the pill itself or a long panel is open. Derived, never stored:
 *  fix the shortage and the text updates on its own. */
export function mainScreenAdvisorStepAr(
  state: GameState,
  playerLevel: number,
  opts: { pillVisible: boolean; longPanelOpen: boolean }
): string | null {
  if (opts.pillVisible || opts.longPanelOpen) return null;
  return deriveFirstStep(state, playerLevel).titleAr.replace(
    /^ابدأ من هنا:\s*/,
    ''
  );
}

export function sanitizeOfficeFaxesOnHydrate(
  raw: OfficeFax[] | undefined
): OfficeFax[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  return raw.map((f, idx) => {
    let id =
      typeof f.id === 'string' && f.id.length > 0 ? f.id : `fax-${f.month ?? 0}-${idx}`;
    if (seenIds.has(id)) {
      id = `${id}-dup-${idx}`;
    }
    seenIds.add(id);
    // V3.823: rebuild the old joined settled-estates fax from its own
    // stored count, names and totals; each fact gets its own line.
    const settledFax =
      typeof f.textAr === 'string'
        ? /^سُوّيت (\d+) تركة هذا الشهر \((.*)\):\n(\d+) ذهب للورثة والأمانات، (\d+) ذهب لقصر الشعب\.$/.exec(
            f.textAr
          )
        : null;
    // V3.839: rebuild old joined death/orphan faxes from their own
    // stored names and counts; each name gets its own line.
    const splitNames = (joined: string) => {
      const extra = /\s*\+(\d+) آخرون$/.exec(joined);
      return {
        names: joined
          .replace(/\s*\+\d+ آخرون$/, '')
          .split('،')
          .map((name) => name.trim())
          .filter(Boolean),
        extra: extra ? Number(extra[1]) : 0,
      };
    };
    const deathsFax =
      typeof f.textAr === 'string'
        ? /^(?:وفاة مواطن|سُجّلت (\d+) وفيات) هذا الشهر: (.+)\.$/.exec(f.textAr)
        : null;
    const orphanFax =
      typeof f.textAr === 'string'
        ? /^أسرة يتيمة \(#(\d+)\): (.+) بحاجة لاهتمام\nالملك — الأطفال باقون في مسكنهم\.$/.exec(
            f.textAr
          )
        : null;
    const textAr = settledFax
      ? settledEstatesFaxLinesAr(
          settledFax[2]
            .replace(/\s*\+\d+ آخرون$/, '')
            .split('،')
            .map((name) => name.trim())
            .filter(Boolean),
          Number(settledFax[1]),
          Number(settledFax[3]),
          Number(settledFax[4])
        ).join('\n')
      : deathsFax
        ? (() => {
            const { names, extra } = splitNames(deathsFax[2]);
            return deathsNoticeLinesAr(
              names,
              deathsFax[1] ? Number(deathsFax[1]) : 1,
              extra
            ).join('\n');
          })()
        : orphanFax
          ? (() => {
              const { names, extra } = splitNames(orphanFax[2]);
              return orphanFaxLinesAr(
                names,
                Number(orphanFax[1]),
                extra
              ).join('\n');
            })()
          : f.textAr;
    return {
      ...f,
      id,
      textAr,
      status: VALID_FAX_STATUSES.has(f.status) ? f.status : 'unread',
    };
  });
}

export function countUnreadFaxes(officeFaxes: OfficeFax[]): number {
  let count = 0;
  for (let i = 0; i < officeFaxes.length; i++) {
    if (officeFaxes[i].status === 'unread') count += 1;
  }
  return count;
}

export function classifyBankFaxKind(
  fax: OfficeFax
): 'networth' | 'seize' | 'missed_installment' {
  if (
    fax.id.startsWith('fax-bankwarn-') ||
    fax.textAr.includes('ثروة بنك الشعب')
  ) {
    return 'networth';
  }
  if (
    fax.id.startsWith('fax-seize-') ||
    fax.textAr.includes('محجوزة')
  ) {
    return 'seize';
  }
  return 'missed_installment';
}

export function getFaxIssueKey(fax: OfficeFax): string {
  if (fax.office === 'housing') return 'housing:queue';
  if (fax.office === 'labor') return 'labor:cv';
  if (fax.office === 'registry') {
    return fax.id.startsWith('fax-orphan-') ? 'registry:orphan' : 'registry:death';
  }
  if (fax.id.startsWith('fax-bank-offline-')) return 'bank:offline_deferred';
  return `bank:${classifyBankFaxKind(fax)}`;
}

// Element 5.1 & H5: Offline flood control — merge unread faxes of same (office, issueKey),
// never touching read/acted/dismissed history.
export function appendOrMergeFaxes(
  existing: OfficeFax[],
  incoming: OfficeFax[],
  isOffline: boolean
): OfficeFax[] {
  if (incoming.length === 0) return existing;
  const next = existing.map((f) => ({ ...f }));
  for (const fax of incoming) {
    const normalized: OfficeFax = {
      ...fax,
      status: VALID_FAX_STATUSES.has(fax.status) ? fax.status : 'unread',
    };
    if (isOffline && normalized.status === 'unread') {
      const key = getFaxIssueKey(normalized);
      let mergedIndex = -1;
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].status === 'unread' && getFaxIssueKey(next[i]) === key) {
          mergedIndex = i;
          break;
        }
      }
      if (mergedIndex !== -1) {
        next[mergedIndex] = {
          ...next[mergedIndex],
          month: normalized.month,
          textAr: normalized.textAr,
          actionThemeId: normalized.actionThemeId ?? next[mergedIndex].actionThemeId,
        };
        continue;
      }
    }
    next.push(normalized);
  }
  return next;
}

/**
 * V3.738: a resolved fax is history. Its stored text was true
 * when sent; presented bare above «انتهت الحاجة» + «تمت
 * المعالجة» it reads as a current claim contradicting the live
 * line under it (Instinct V3.737: «تجاوزت 3 أضعاف» over
 * «لم تعد تتجاوز 3 أضعاف», ratio 2.30). Frame it as the past
 * telegram it is; an unresolved fax stands unframed.
 */
export function faxDisplayTextAr(
  fax: Pick<OfficeFax, 'textAr'>,
  advice: Pick<FaxAdvice, 'resolved'>
): string {
  return advice.resolved ? `برقية سابقة: ${fax.textAr}` : fax.textAr;
}

// Element 1.2 & H1: Pure, deterministic live-state advice (never stored, never uses Date.now/Math.random).
// V3.2905: one honest bank-ratio line for every advisor
// surface. The warning fax fires/resolves at 3x (bank.ts,
// adviseFax); the advisor warns above 2x. At 2.5x the old
// vague «تتضخم» beside a resolved «اتحلّت» fax and a stored
// «تجاوزت 3 أضعاف» read as contradiction (Instinct daily
// sim on V3.2898: bank 5807, treasury 2320). Name the band.
export function bankNetWorthLineAr(
  bankNetWorth: number,
  gold: number
): string {
  const amount = formatGoldAmountAr(bankNetWorth);
  if (bankNetWorth > 4 * gold)
    return `بنك الشعب أغنى من خزينتك بأضعاف: ${amount}`;
  if (bankNetWorth > 3 * gold)
    return `ثروة بنك الشعب ${amount} تجاوزت 3 أضعاف خزينتك`;
  return `ثروة بنك الشعب ${amount}، أكثر من ضعف خزينتك`;
}

export function adviseFax(fax: OfficeFax, state: GameState): FaxAdvice {
  if (fax.office === 'housing') {
    // V3.741: cubes always — without them the queue reads the raw
    // home record and a stale-home applicant vanishes, so the fax
    // declared the housing problem solved while his family waited.
    const queue = getHousingQueue(state.citizens, state.totalMonths, state.cubes);
    const oldestWaiting = queue.reduce((m, q) => Math.max(m, q.waitingMonths), 0);
    if (queue.length === 0) {
      return {
        dataAr: 'طابور الإسكان الحالي: 0 أسرة منتظرة',
        recommendationAr: 'انتهت الحاجة — تم حل مشكلة السكن',
        action: { type: 'none' },
        resolved: true,
      };
    }
    return {
      // V3.1998: oldest word agrees with the family count
      // («1 أسرة · أقدمها», «2 أسرتان · أقدمهما»), never the
      // fixed masculine plural after a feminine count.
      dataAr: `طابور إسكان: ${familiesCountAr(queue.length)} · ${countedVerbAr(queue.length, 'أقدمها', 'أقدمهما', 'أقدمها')} ${monthsCountAr(oldestWaiting)}، بلا معاد مضمون`,
      // V3.962: one house holds five and families share it —
      // never demand one house per waiting family.
      recommendationAr: 'يُنصح ببناء بيوت تكفي المنتظرين',
      action: { type: 'arm_theme', themeId: 'house' },
      remedies: [
        {
          labelAr: 'ببناء بيوت تكفي المنتظرين',
          action: { type: 'arm_theme', themeId: 'house' },
        },
      ],
      resolved: false,
    };
  }

  if (fax.office === 'bank') {
    const kind = classifyBankFaxKind(fax);

    if (kind === 'networth' || kind === 'seize') {
      const bankNetWorth = computePeoplesBankNetWorth(
        state.peoplesBank,
        state.cubes,
        state.prices,
        state.totalMonths
      );
      const bankCubes = state.cubes.filter((c) => c.owner === 'bank');
      let cheapestCube: Cube | null = null;
      let cheapestAsk = Infinity;
      for (const c of bankCubes) {
        const ask = getBankCubeAskPrice(state.cubes, c, state.totalMonths, state.prices);
        if (
          ask < cheapestAsk ||
          (ask === cheapestAsk && cheapestCube !== null && c.id < cheapestCube.id)
        ) {
          cheapestAsk = ask;
          cheapestCube = c;
        }
      }

      if (kind === 'seize') {
        if (bankCubes.length === 0) {
          return {
            dataAr: `${countedVerbAr(bankCubes.length, 'الأرض', 'الأرضان', 'الأراضي')} لدى بنك الشعب: 0 قطعة · خزينة المملكة: ${formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))}`,
            recommendationAr: 'انتهت الحاجة — تم استرداد الأراضي المحجوزة',
            action: { type: 'none' },
            resolved: true,
          };
        }
        return {
          dataAr: `${countedVerbAr(bankCubes.length, 'الأرض', 'الأرضان', 'الأراضي')} لدى بنك الشعب: ${plotsCountAr(bankCubes.length)}\nأرخص سعر استرداد: ${cheapestAsk} ذهب`,
          recommendationAr: cheapestCube
            ? `راجع الأراضي المحجوزة للاسترداد (الأرخص حالياً ${cheapestAsk} ذهب)`
            : 'راجع لوحة البنك لاسترداد الأراضي المحجوزة',
          action: cheapestCube
            ? { type: 'focus_cube', cubeId: cheapestCube.id }
            : { type: 'open_bank' },
          remedies: cheapestCube
            ? [
                {
                  labelAr: 'الأراضي المحجوزة',
                  action: { type: 'focus_cube', cubeId: cheapestCube.id },
                },
              ]
            : [{ labelAr: 'لوحة البنك', action: { type: 'open_bank' } }],
          resolved: false,
        };
      }

      // People's Bank netWorth warning fax
      const dataAr = `ثروة بنك الشعب ${formatGoldAmountAr(bankNetWorth)} · وخزينتك ${formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))}`;
      // V3.737: the warning fax fires above 3x (bank.ts); it
      // resolves at the same 3x — resolving only at 2x kept it
      // presented as a current «تجاوزت 3 أضعاف» warning at 2.30x
      // (Instinct V3.732: bank 5006, treasury 2173).
      if (bankNetWorth <= 3 * Math.max(1, state.gold)) {
        return {
          dataAr,
          recommendationAr: 'انتهت الحاجة — ثروة البنك لم تعد تتجاوز 3 أضعاف خزنتك',
          action: { type: 'none' },
          resolved: true,
        };
      }

      if (cheapestCube) {
        return {
          dataAr,
          recommendationAr: `يُنصح بمراجعة الأراضي المحجوزة للاسترداد (الأرخص ${cheapestAsk} ذهب)`,
          action: { type: 'focus_cube', cubeId: cheapestCube.id },
          remedies: [
            {
              labelAr: 'الأراضي المحجوزة',
              action: { type: 'focus_cube', cubeId: cheapestCube.id },
            },
          ],
          resolved: false,
        };
      }
      return {
        dataAr,
        recommendationAr: 'راجع لوحة بنك الشعب لموازنة الخزنة ومتابعة استثماراته',
        action: { type: 'open_bank' },
        remedies: [{ labelAr: 'لوحة بنك الشعب', action: { type: 'open_bank' } }],
        resolved: false,
      };
    }

    // Missed-installment / offline deferred bank fax
    const activeLoan = state.bankLoans.find((l) => l.status === 'active') ?? null;
    if (!activeLoan) {
      return {
        dataAr: 'لا يوجد قرض حسن قائم حالياً في قصر الشعب',
        recommendationAr: 'انتهت الحاجة — لا يوجد قرض قائم',
        action: { type: 'none' },
        resolved: true,
      };
    }

    const dataAr = `قرض حسن: سُدّد ${formatGoldAmountAr(activeLoan.paidSoFar)} من ${formatGoldAmountAr(activeLoan.repayable)}\nتعثر ${timesObjectCountAr(activeLoan.missedCount)} من ${timesObjectCountAr(3)}`;

    // Warehouse surplus: only stock ABOVE its reserve (a week of
    // food/water, else 20) priced at/above base, and only once the
    // bourse is unlocked (level >= 2). A pile of 20 bread feeding
    // 30 people is not a surplus and is never advised for sale.
    const surplus =
      playerLevelFromState(state) >= 2
        ? pickAdvisorSurplusResource(
            state.warehouse,
            state.prices,
            state.population
          )
        : null;

    if (surplus) {
      const resLabel = STRINGS.resources[surplus.resource] ?? surplus.resource;
      return {
        dataAr,
        recommendationAr: `بِع ${unitsObjectCountAr(surplus.surplusQty)} ${resLabel} بالبورصة؛ يبقى احتياطي ${surplus.reserve} ${countedNounAr(surplus.reserve, { one: 'وحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة' })}.`,
        action: { type: 'open_bourse' },
        remedies: [{ labelAr: 'في البورصة', action: { type: 'open_bourse' } }],
        resolved: false,
      };
    }

    return {
      dataAr,
      // V3.956: early repayment is full-only (executeRepayLoanFull
      // refuses gold below the remaining debt) — never promise
      // a partial early repayment that does not exist.
      recommendationAr: 'راجع لوحة البنك: السداد المبكر كامل بس',
      action: { type: 'open_bank' },
      remedies: [{ labelAr: 'لوحة البنك', action: { type: 'open_bank' } }],
      resolved: false,
    };
  }

  if (fax.office === 'registry') {
    const totalDeceased = state.eternalRecord.length;
    // V3.1521/V3.1533: custody is held gold plus palace silver
    // fraction, half steps kept (forged clamped at 99.5).
    const heldEstatesAr = formatGoldAmountAr(
      Math.max(0, state.palaceOfPeople.heldEstates) +
      Math.min(99.5, Math.max(0, Math.round((state.palaceOfPeople.silver ?? 0) * 2) / 2)) / 100
    );
    if (fax.id.startsWith('fax-orphan-')) {
      return {
        dataAr: `بلاغ أسرة يتيمة من السجل المدني\nإجمالي السجل الأبدي: ${deceasedCountAr(totalDeceased)}`,
        recommendationAr: 'الأطفال في مسكنهم بأمان — تابع أحوال السجل المدني ورعايتهم',
        action: { type: 'none' },
        resolved: false,
      };
    }
    // The inheritance fax itself names the remedy when the dead lie
    // unburied and no cemetery stands («ابنِ مقبرة…»): the advice names
    // it too, as a link straight into placement — not the registry tab.
    const unburied = advisorUnburiedCount(state.cemetery.graves);
    if (unburied > 0 && cemeteryLacksSpace(state.cubes, state.cemetery.graves)) {
      return {
        dataAr: `${countedVerbAr(totalDeceased, 'وفاة السجل الأبدي', 'وفيتا السجل الأبدي', 'وفيات السجل الأبدي')}: ${deceasedCountAr(totalDeceased)} · تركات محفوظة: ${heldEstatesAr}`,
        recommendationAr: `ابنِ مقبرة: ${deceasedCountAr(unburied)} بلا قبر.`,
        action: { type: 'arm_theme', themeId: 'cemetery' },
        remedies: [buildThemeRemedy('cemetery')],
        resolved: false,
      };
    }
    return {
      dataAr: `${countedVerbAr(totalDeceased, 'وفاة السجل الأبدي', 'وفيتا السجل الأبدي', 'وفيات السجل الأبدي')}: ${deceasedCountAr(totalDeceased)} · تركات محفوظة: ${heldEstatesAr}`,
      recommendationAr: 'اطّلع على تبويب السجل الأبدي في مكاتب القصر لحفظ أسماء المتوفين',
      action: { type: 'none' },
      remedies: [
        { labelAr: 'السجل الأبدي', action: { type: 'open_office', tab: 'eternal' } },
      ],
      resolved: false,
    };
  }

  // office === 'labor'
  const cvs = getActiveCVs(state.citizens, state.totalMonths, state.cubes);
  const unfilledAds = state.privateAds.filter((a) => a.filledBy === null).length;
  const dataAr = `${countedVerbAr(cvs.length, 'السيرة الذاتية النشطة', 'السيرتان الذاتيتان النشطتان', 'السير الذاتية النشطة')}: ${resumesCountAr(cvs.length)}\n${countedVerbAr(unfilledAds, 'إعلان القطاع الخاص الشاغر', 'إعلانا القطاع الخاص الشاغران', 'إعلانات القطاع الخاص الشاغرة')}: ${adsCountAr(unfilledAds)}`;

  if (cvs.length === 0) {
    return {
      dataAr,
      recommendationAr: 'انتهت الحاجة — لا توجد سير ذاتية بانتظار التوظيف',
      action: { type: 'none' },
      resolved: true,
    };
  }

  // Bucket CV top attributes into farms (physical), workshops (professional), services (social)
  let physicalCount = 0;
  let professionalCount = 0;
  let socialCount = 0;
  for (const cv of cvs) {
    if (cv.topAttribute === 'physical' || cv.topAttribute === 'health') {
      physicalCount += 1;
    } else if (
      cv.topAttribute === 'professional' ||
      cv.topAttribute === 'intelligence'
    ) {
      professionalCount += 1;
    } else {
      socialCount += 1;
    }
  }

  const buckets = [
    { themeId: 'farm' as ThemeId, label: 'المزارع', count: physicalCount },
    { themeId: 'workshop' as ThemeId, label: 'الورش', count: professionalCount },
    { themeId: 'shop' as ThemeId, label: 'المحلات والخدمات', count: socialCount },
  ].sort((a, b) => b.count - a.count);
  const bucket = buckets[0];
  const themeName = STRINGS.themes[bucket.themeId]?.name ?? bucket.themeId;
  const unlockLevel = THEMES[bucket.themeId]?.unlockLevel ?? 1;
  const seekersAr = bucket.count === 1 ? 'باحث واحد' : bucket.count === 2 ? 'باحثان' : seekersCountAr(bucket.count);
  const fitVerbAr = bucket.count === 1 ? 'يناسب' : bucket.count === 2 ? 'يناسبان' : 'يناسبون';
  if (playerLevelFromState(state) < unlockLevel) {
    return {
      dataAr,
      recommendationAr: `${seekersAr} ${fitVerbAr} ${bucket.label} — تُفتح بالمستوى ${unlockLevel}`,
      action: { type: 'none' },
      resolved: false,
    };
  }
  return {
    dataAr,
    recommendationAr: `${seekersAr} ${fitVerbAr} ${bucket.label} — ابنِ ${themeName}`,
    action: { type: 'arm_theme', themeId: bucket.themeId },
    remedies: [
      {
        labelAr: `ابنِ ${themeName}`,
        action: { type: 'arm_theme', themeId: bucket.themeId },
      },
    ],
    resolved: false,
  };
}

export interface AdvisorBriefingInput {
  month: number;
  arrears: number;
  /** Silver remainder of the arrears pool (0–99). Absent ⇒ 0. */
  arrearsSilver?: number;
  bankLoans: BankLoan[];
  inflationIndex: number;
  lastMonthStats: LastMonthStats;
  /** Live grave registry; absent ⇒ last-month snapshot fallback. */
  graves?: GraveRecord[];
  /** Live clinic medicine stock; absent ⇒ snapshot fallback. */
  clinicStock?: Record<string, number>;
  citizens: Citizen[];
  totalMonths: number;
  peoplesBank: PeoplesBank;
  cubes: Cube[];
  prices: PriceMap;
  gold: number;
  citizenWealth: number;
  population: number;
  satisfaction: number;
  provinces?: Province[];
  provinceEvents?: ProvinceEvent[];
  pendingArrivals?: number;
  // Tier 4 (D1): the advisor reads the real stores for the founding
  // food guidance. Optional so older direct callers keep compiling.
  warehouse?: Warehouse;
  /** Live shop shelves; absent ⇒ shelf unknown, old reading. */
  stores?: Record<string, Record<string, number> | undefined>;
  // Mega-audit Tier 6 (F5): the bourse's 7-day memory. When present,
  // the §7.4 price-advice rule speaks (with its honesty note); when
  // absent or short, it honestly stays silent.
  priceHistory?: BourseHistoryMap;
  stockHistory?: BourseHistoryMap;
  // Board repair V1: the payroll-projection warning's inputs — the
  // palace fund beside the treasury, and the wage system that prices
  // the next payroll. Optional for older direct callers.
  palaceGold?: number;
  treasurySilver?: number;
  palaceSilver?: number;
  salaryMode?: SalarySystemMode;
  minimumWageGold?: number;
  /** Mizan م4: the market factor map — the payroll projection
   * quotes the wage the settlement will actually pay. Absent ⇒
   * every factor 1 (the pre-م4 table projection). */
  wagePressure?: Partial<Record<ThemeId, number>>;
  // Board queue #2: the Istisna' construction contract, so the
  // advisor can quote the bank's real commissioning capacity and
  // name a frozen/deferred contract with its true numbers (B8:
  // the bank is one tap away via open_bank). Optional for older
  // direct callers.
  constructionIstisna?: ConstructionIstisna;
  kingdomPath?: KingdomPathState;
  supplyContracts?: GameState['supplyContracts'];
  // V3.246: the level build availability is judged by (the same
  // the one effective player level the build dock and remedy guard read). Absent
  // means level 1, so a locked building is never advised by default.
  playerLevel?: number;
  // V3.296: the engine needs breakdown behind satisfaction, so a
  // low-satisfaction line can name its biggest real cause.
  needs?: NeedsBreakdown;
  hungerFlag?: boolean;
}

// V3.246/V3.257: a cause may only become a current step when the
// unified availability check says its destination is open at the
// player's level — a locked building AND the locked bourse alike.
// When it is locked, the line keeps the real cause, drops the
// build/bourse instruction, names the lock, and says the solution
// waits for the unlock — no invented alternative is offered, because
// a farm does not produce the fruit/dates/honey whose absence was
// recorded, and the bourse that could import them is locked too.
// Exported so the overlay can gate stored lines from older saves
// through the exact same check at render time.
export function gateLockedAdviceLines(
  lines: BriefLine[],
  playerLevel: number,
  isDeveloper = false
): BriefLine[] {
  return lines.map((line) => {
    if (line.action.type === 'none') return line;
    const availability = adviceAvailability(line.action, playerLevel, isDeveloper);
    if (availability.available) return line;
    const cause = line.textAr
      .replace(/\s*—\s*(?:ابنِ|ازرع|راجع البورصة|اشتري|بِع|اشترِ|بيع)[^.]*\.?$/, '')
      .replace(/\s*(?:ابنِ|ازرع)[^.]*\.?$/, '')
      .trim();
    const unlock = availability.unlockLevel;
    // V3.1059: cause, lock reason and unlock wait each on their
    // own line — joined, the inflation line reached 16 words.
    return {
      ...line,
      textAr: `${cause}\n${availability.lockedReasonAr ?? 'هذا غير متاح الآن.'}${unlock ? `\nالحل ينتظر فتح المستوى ${unlock}.` : ''}`,
      action: { type: 'none' } as AdvisorAction,
    };
  });
}

// ── V3.331 advisor diagnosis/route/fix honesty ────────────────────
// One view over the same sources the overlay reads: the live first
// step (derived, never stored), the stored monthly briefing after
// the stale-cause filter and the level gate, the stored daily
// briefings (last 7 kept), and the fax statuses. It declares what
// a remedy press actually does — navigate, open a panel, focus a
// plot, or arm a building in hand — and that it never builds, pays,
// employs, or fixes the cause by itself. A fax whose route was
// opened is «فتحت طريقها», not executed or solved; «تمت المعالجة»
// is judged live from current data, never from the stored status.
export interface AdvisorDiagnosisRouteFixView {
  titleAr: string;
  linesAr: string[];
  firstStepId: FirstStep['id'];
  monthlyMonth: number | null;
  monthlyStoredLines: number;
  monthlyShownLines: number;
  monthlyStaleDropped: number;
  monthlyRouteButtons: number;
  monthlyLockedRoutes: number;
  dailyStoredDays: number;
  dailyUnread: number;
  faxTotal: number;
  faxUnread: number;
  faxRouteOpened: number;
  faxDismissed: number;
}

export function advisorDiagnosisRouteFixView(
  state: GameState,
  isDeveloper = false
): AdvisorDiagnosisRouteFixView {
  const level = playerLevelFromState(state);
  const step = deriveFirstStep(state, level);
  const stored = state.advisorBriefing?.lines ?? [];
  const shown = filterStaleAdvisorLines(stored, state.cubes, state.population, state.citizens, {
    arrears: state.arrears,
    arrearsSilver: state.salarySystem?.unpaidSilver,
    satisfaction: state.satisfaction,
    gold: state.gold,
    inflationIndex: state.inflationIndex,
    citizenWealth: state.citizenWealth,
    totalMonths: state.totalMonths,
    toolsStock: state.warehouse.tools ?? 0,
  });
  const gated = gateLockedAdviceLines(shown, level, isDeveloper);
  const lockedRoutes = shown.filter(
    (l) => l.action.type !== 'none' && !adviceAvailability(l.action, level, isDeveloper).available
  ).length;
  const routeButtons = gated.filter((l) => l.action.type !== 'none').length;
  const daily = state.advisorDailyBriefings ?? [];
  const faxes = state.officeFaxes ?? [];
  const faxRouteOpened = faxes.filter((f) => f.status === 'acted').length;
  const faxDismissed = faxes.filter((f) => f.status === 'dismissed').length;
  const linesAr: string[] = [
    `خطوتك الجاية: «${step.titleAr}»`,
    step.reasonAr,
    'تُحسب عند العرض، مش محفوظة.',
    'لو السبب اتصلح، بتتغير لوحدها.',
    ...(state.advisorBriefing
      ? [
          `التقرير الشهري لشهر ${state.advisorBriefing.month + 1}.`,
          `${countedVerbAr(stored.length, 'المحفوظ', 'المحفوظان', 'المحفوظة')} ${linesCountAr(stored.length)} · ${countedVerbAr(shown.length, 'الظاهر', 'الظاهران', 'الظاهرة')} ${linesCountAr(shown.length)}.`,
          `${countedVerbAr(stored.length - shown.length, 'المحذوف لانتهاء سببه', 'المحذوفان لانتهاء سببهما', 'المحذوفة لانتهاء سببها')}: ${linesCountAr(stored.length - shown.length)}.`,
          'مش كشف لحظي لكل مشكلة.',
          'أحداث تقرير اليوم التاريخية ثابتة.',
        ]
      : [
          'التقرير الشهري لسه ما اتكتبش.',
          'بيجهز أول كل شهر.',
          'غيابه مش معناه مفيش مشكلة.',
        ]),
    `تقرير اليوم المحفوظ: ${daysCountAr(daily.length)}.`,
    'المحفوظ آخر 7 أيام بس.',
    `لسه ما اتفتحش: ${reportsCountAr(countUnreadDailyBriefings(daily))}.`,
    'اليوم اللي مش محفوظ بيبان من سجلاته.',
    'ومش بيتحفظ بعدها.',
    `${countedVerbAr(routeButtons, 'سطر', 'سطران', 'أسطر')} بزر طريق: ${linesCountAr(routeButtons)}.`,
    `${countedVerbAr(lockedRoutes, 'طريقها مقفول بمستواك', 'طريقهما مقفول بمستواك', 'طريقها مقفول بمستواك')}: ${routesCountAr(lockedRoutes)}.`,
    'القفل يُسمّى سببه ومستوى فتحه.',
    'الزر يوديك لمكان الطريق.',
    'أو يجهّز المبنى في إيدك.',
    'أو يفتح اللوحة أو يركّز الأرض.',
    'الضغط ما بيبنيش ولا يدفع.',
    'ولا يشغّل حد ولا يصلح السبب.',
    'البناء والدفع بخطواتك بعد الوصول.',
    'مفيش ضمان خطوة تحل الكل.',
    `${countedVerbAr(faxes.length, 'البرقية', 'البرقيتان', 'البرقيات')} ${faxesCountAr(faxes.length)} · ${countedVerbAr(countUnreadFaxes(faxes), 'جديدة', 'جديدتان', 'جديدة')} ${faxesCountAr(countUnreadFaxes(faxes))}.`,
    `${countedVerbAr(faxRouteOpened, 'فتحت طريقها', 'فتحتا طريقهما', 'فتحت طريقها')} ${faxesCountAr(faxRouteOpened)} · ${countedVerbAr(faxDismissed, 'مغلقة', 'مغلقتان', 'مغلقة')} ${faxesCountAr(faxDismissed)}.`,
    '«فتحت طريقها» مش معناها اتحلّت.',
    '«اتحلّت» من حال المملكة دلوقتي.',
  ];
  return {
    titleAr: 'المستشار — يعرف المشكلة وطريقها',
    linesAr,
    firstStepId: step.id,
    monthlyMonth: state.advisorBriefing?.month ?? null,
    monthlyStoredLines: stored.length,
    monthlyShownLines: shown.length,
    monthlyStaleDropped: stored.length - shown.length,
    monthlyRouteButtons: routeButtons,
    monthlyLockedRoutes: lockedRoutes,
    dailyStoredDays: daily.length,
    dailyUnread: countUnreadDailyBriefings(daily),
    faxTotal: faxes.length,
    faxUnread: countUnreadFaxes(faxes),
    faxRouteOpened,
    faxDismissed,
  };
}

// Element 1.3 & H1: Pure, deterministic monthly briefing computed once per month boundary.
export function computeAdvisorBriefing(
  input: AdvisorBriefingInput
): AdvisorBriefing {
  const lines: BriefLine[] = [];
  const activeLoan = input.bankLoans.find((l) => l.status === 'active') ?? null;
  const housingQueue = getHousingQueue(input.citizens, input.totalMonths, input.cubes);
  const bankNetWorth = computePeoplesBankNetWorth(
    input.peoplesBank,
    input.cubes,
    input.prices,
    input.totalMonths
  );
  const avgCitizenWealth = averageCitizenWealthGold(
    input.citizens, input.citizenWealth, input.population
  );

  // 1. arrears > 0 -> critical. Mega-audit Tier 5: the old line claimed
  // satisfaction is "capped at 50" — Tier 2 (S3) replaced that cliff
  // with a proportional per-capita penalty, so the text now says what
  // the engine does. Tier 5 (E4): persistent lines carry a second
  // phrasing chosen by the band of their own driving value, so a
  // months-long condition does not read byte-identical every month —
  // the wording changes because the kingdom's numbers changed.
  if (arrearsPoolSilver(input.arrears, input.arrearsSilver) > 0) {
    lines.push({
      severity: 'critical',
      textAr:
        input.arrears >= 500
          ? `متأخرات رواتب مجمعة ${arrearsAmountAr(input.arrears, input.arrearsSilver)} تخفض الرضا شهريًا.`
          // V3.973: wage arrears settle with payroll; there is
          // no manual payment to order.
          : `متأخرات رواتب مجمعة ${arrearsAmountAr(input.arrears, input.arrearsSilver)} — تتسوى مع الرواتب.`,
      // V3.1379: critical line, same remedy as the first step
      // (V3.1297) — open the bank instead of naming it buttonless.
      action: { type: 'open_bank' },
    });
  }

  // 1b. Board repair V1 — the payroll-projection warning (the salary
  // panel's honesty valve): when the projected NEXT payroll under
  // the king's own system exceeds a quarter of everything he can
  // actually pay with (treasury + palace fund), the advisor says so
  // with the real numbers — no decree is blocked, but none is
  // silent either. The projection is the engine's own payroll
  // computation on the current crew, not an estimate.
  if (input.salaryMode) {
    const projected = computeMonthlyPayroll(
      input.cubes,
      input.population,
      input.salaryMode,
      input.minimumWageGold ?? 0,
      input.wagePressure
    );
    const available = advisorPayrollAvailable(input);
    if (projected.workers > 0 && projected.due > available / 4) {
      lines.push({
        severity: 'high',
        textAr:
          input.salaryMode === 'monthly'
            ? `رواتب قادمة ${formatGoldAmountAr(projected.due)} لـ${workersObjectCountAr(projected.workers)}؛ مواردك ${advisorAvailableAr(available)}.`
            : `رواتب يومية قادمة ${formatGoldAmountAr(projected.due)} لـ${workersObjectCountAr(projected.workers)}؛ مواردك ${advisorAvailableAr(available)}.`,
        // V3.1381: high warning, same bank place the arrears
        // lines open for these wages (V3.1379) — never buttonless.
        action: { type: 'open_bank' },
      });
    }
  }

  if (input.kingdomPath && input.kingdomPath.month > 0) {
    lines.push({
      severity: 'info',
      textAr: describeKingdomPath(input.kingdomPath),
      action: { type: 'none' },
    });
    // R-092 amended strategy: identity is descriptive — central
    // problem, dependence network, recovery, knowledge — never
    // forced difference, never player punishment.
    lines.push({
      severity: 'info',
      textAr: describeKingdomIdentityAr(
        pathEffects(input.kingdomPath).dominantPath,
        economicPathShares(input.kingdomPath)
      ),
      action: { type: 'none' },
    });
  }
  // R-067/081/088: real dependence network + justice stop, from
  // actual private intermediaries, open contracts and arrears.
  {
    const audit = auditDependenceNetwork(buildDependenceEdges(input.cubes, input.supplyContracts ?? []));
    // V3.1385: high line, never buttonless — focus the top
    // owner's own intermediary cube (either half); a contract-
    // only single point has no cube, so prepare the alternative
    // shop the line itself names as the remedy.
    let dependenceAction: AdvisorAction = { type: 'none' };
    if (audit.singlePointOfFailure) {
      const intermediary = new Set(['shop', 'grand_market', 'clothing_shop']);
      const slots = new Map<number, number>();
      for (const c of input.cubes) {
        if (c.privateOwnerId == null || c.degraded) continue;
        for (const theme of [c.themeId, c.secondThemeId]) {
          if (theme && intermediary.has(theme)) {
            slots.set(c.privateOwnerId, (slots.get(c.privateOwnerId) ?? 0) + 1);
          }
        }
      }
      // Same weights the audit itself uses: every edge counts 1
      // (auditDependenceNetwork clamps each share to at most 1),
      // so a contract-heavy owner is never mistaken for the
      // minority shop owner, and vice versa.
      for (const k of input.supplyContracts ?? []) {
        if (k.status !== 'promised') continue;
        const open = Math.max(0, k.quantity - k.deliveredQuantity);
        if (open > 0) {
          slots.set(k.counterpartyCitizenId,
            (slots.get(k.counterpartyCitizenId) ?? 0) + 1);
        }
      }
      const topOwner = [...slots.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      const topCube = input.cubes.find((c) =>
        c.privateOwnerId === topOwner && !c.degraded &&
        ((c.themeId && intermediary.has(c.themeId)) ||
          (c.secondThemeId && intermediary.has(c.secondThemeId))));
      dependenceAction = topCube
        ? { type: 'focus_cube', cubeId: topCube.id }
        : { type: 'arm_theme', themeId: 'shop' };
    }
    lines.push({ severity: audit.singlePointOfFailure ? 'high' : 'info', textAr: describeDependenceAr(audit), action: dependenceAction });
    const justice = judgeJusticeStop({ arrearsGold: input.arrears, arrearsSilver: input.arrearsSilver, seatCaptureShare: seatCaptureShare(input.cubes), informationCaptureShare: 0, classImpoverished: false });
    if (justice.stop) {
      // V3.1383: high line, never buttonless — arrears open the
      // bank (same place as the arrears line, V3.1379); seat
      // capture alone focuses the capturing owner's own cube.
      const hasArrears = arrearsPoolSilver(input.arrears, input.arrearsSilver) > 0;
      const action: AdvisorAction = hasArrears
        ? { type: 'open_bank' }
        : { type: 'open_office', tab: 'labor' };
      const remedyAr = hasArrears
        ? 'ادفع الأجور المتأخرة من البنك.'
        : 'راجع مكتب العمل وافتح شغلًا آخر.';
      lines.push({
        severity: 'high',
        textAr: `${describeJusticeStopAr(justice)}\n${remedyAr}`,
        action,
      });
    }
  }

  // 2. active loan && missedCount >= 2 -> critical
  if (activeLoan && activeLoan.missedCount >= 2) {
    lines.push({
      severity: 'critical',
      textAr: 'قسطان متعثران — الحجز بعد شهر واحد',
      action: { type: 'open_bank' },
    });
  }

  // 2b. Board queue #2 — Istisna' construction (استصناع البناء):
  // the advisor speaks only with the contract's real numbers. A
  // frozen contract is critical; a deferred installment is named
  // with its duty framing (إنظار المعسر — the price never grows);
  // and when the treasury cannot build while the bank could
  // commission, the line quotes the real capacity and the declared
  // margin rate, one tap from the bank (B8 deep-link).
  const istisna = input.constructionIstisna;
  if (istisna) {
    const marginPct = (computeIstisnaMarginRate(input.inflationIndex) * 100)
      .toFixed(1)
      .replace(/\.0$/, '');
    if (istisna.status === 'frozen') {
      lines.push({
        severity: 'critical',
        textAr: `استصناع مجمّد: باقي ${formatGoldAmountAr(istisnaOutstanding(istisna))}،\nمؤجل ${formatGoldAmountAr(istisna.deferredDue)}.`,
        action: { type: 'open_bank' },
      });
    } else if (istisna.status === 'active' && istisna.deferredDue > 0) {
      lines.push({
        severity: 'high',
        textAr: `أقساط مؤجلة ${formatGoldAmountAr(istisna.deferredDue)} من\n${formatGoldAmountAr(istisna.repayable)}؛ لا زيادة.`,
        action: { type: 'open_bank' },
      });
    } else if (
      (istisna.status === 'none' || istisna.status === 'ready') &&
      input.gold < 100
    ) {
      const capacity =
        istisna.status === 'ready'
          ? Math.max(
              0,
              computeIstisnaPotentialCapacity(
                input.peoplesBank.gold,
                input.lastMonthStats
              ) - istisnaOutstanding(istisna)
            )
          : computeIstisnaPotentialCapacity(
              input.peoplesBank.gold,
              input.lastMonthStats
            );
      if (capacity >= 100) {
        lines.push({
          severity: 'medium',
          textAr:
            // V3.1514: treasury named with its silver wallet, like
            // sibling lines — whole gold alone hid 99 silver.
            istisna.status === 'ready'
              ? `خزينتك ${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))}؛\nاستصناع حتى ${capacity} ذهب بربح ${marginPct}٪.`
              : `خزينتك ${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))}؛\nفعّل استصناعًا حتى ${capacity} ذهب بربح ${marginPct}٪.`,
          action: { type: 'open_bank' },
        });
      }
    }
    // Eligibility gate (owner decision 2026-11-30): when the king
    // is poor enough to reach for the facility, the advisor names
    // the standing conditions that would refuse him — with their
    // numbers and a deep-link to where each is fixed (B8). The
    // per-build refusal itself is named by the build toast.
    if (
      (istisna.status === 'ready' || istisna.status === 'active') &&
      input.gold < 100
    ) {
      if (arrearsPoolSilver(input.arrears, input.arrearsSilver) > 0) {
        const palace = input.cubes.find((c) => c.themeId === 'palace');
        lines.push({
          severity: 'high',
          textAr: `متأخرات أجور مجمعة ${arrearsAmountAr(input.arrears, input.arrearsSilver)} تمنع الاستصناع.`,
          action: palace
            ? { type: 'focus_cube', cubeId: palace.id }
            : { type: 'open_bank' },
        });
      } else if (istisnaIncomeBaseline(input.lastMonthStats) <= 0) {
        lines.push({
          severity: 'medium',
          textAr: 'الاستصناع يشترط دخل شهر كامل مسجلًا.',
          action: { type: 'open_bank' },
        });
      } else {
        const tierCap = istisnaTierCap(istisna.settledContracts);
        const potential = Math.max(
          0,
          computeIstisnaPotentialCapacity(
            input.peoplesBank.gold,
            input.lastMonthStats
          ) - istisnaOutstanding(istisna)
        );
        if (Number.isFinite(tierCap) && tierCap < potential) {
          lines.push({
            severity: 'medium',
            textAr: `سقف استصناعك ${tierCap} ذهب؛ سددت ${contractsObjectCountAr(istisna.settledContracts)}.`,
            action: { type: 'open_bank' },
          });
        }
      }
    }
  }

  // 3. inflationIndex > 130 -> high
  if (input.inflationIndex > 130) {
    lines.push({
      severity: 'high',
      textAr: `الغلاء ${pointsCountAr(input.inflationIndex)} — الأسعار تلتهم المرتبات`,
      action: { type: 'open_bourse' },
    });
  }

  // 4. lastMonthStats.unmetFood > 0 -> high
  // Causes-UI sandbox (Chain-4 defect ع-3): the hunger toast and the
  // food_channel card send the king HERE "to see the broken link and
  // its cause" — so the recorded causes are rendered, not just the
  // headcount. Each cause line is the engine's own recorded sentence
  // verbatim (lastMonthStats.foodShortageCauses), and its action is
  // the deep link to ITS broken link: arm_theme of the root theme the
  // cause object itself computed (foodShortageCauseRoots, index-
  // aligned). A cause with no buildable root (money, transport)
  // carries no button rather than a generic one that lies. When no
  // causes were recorded (pre-causes-UI saves), the headcount line
  // keeps its legacy farm deep link and no cause lines appear.
  if (input.lastMonthStats.unmetFood > 0) {
    // Display cap only (recorded order preserved): at most six
    // causes reach the player even if a record carries more. This
    // reads stats; it never writes treasury, stock or simulation.
    const shortageCauses = (input.lastMonthStats.foodShortageCauses ?? []).slice(0, 6);
    const shortageRoots = input.lastMonthStats.foodShortageCauseRoots ?? [];
    // V3.1393: a maintenance-stopped root building is opened, not
    // replaced — the cause lines armed a new building of the root
    // theme beside a stopped one ready to serve again, and the
    // legacy headcount armed a new farm beside a stopped farm.
    const stoppedFarm = advisorStoppedThemeCubeId(input.cubes, 'farm');
    lines.push({
      severity: 'high',
      // V3.1967: the verb agrees with its count («2 مواطنان لم
      // يجدا», «3 مواطنين لم يجدوا»), never fixed singular.
      textAr: `${citizensCountAr(input.lastMonthStats.unmetFood)} ${countedVerbAr(input.lastMonthStats.unmetFood, 'لم يجد', 'لم يجدا', 'لم يجدوا')} غذاءً كافياً الشهر الماضي`,
      action:
        shortageCauses.length > 0
          ? { type: 'none' }
          : stoppedFarm !== null
            ? { type: 'focus_cube', cubeId: stoppedFarm }
            : { type: 'arm_theme', themeId: 'farm' },
    });
    for (let i = 0; i < shortageCauses.length; i++) {
      const root = shortageRoots[i] ?? null;
      const stoppedRoot = root
        ? advisorStoppedThemeCubeId(input.cubes, root)
        : null;
      lines.push({
        severity: 'high',
        textAr: shortageCauses[i],
        action: !root
          ? { type: 'none' }
          : stoppedRoot !== null
            ? { type: 'focus_cube', cubeId: stoppedRoot }
            : { type: 'arm_theme', themeId: root },
      });
    }
  }

  // 5. housing queue >= 5 -> medium
  if (housingQueue.length >= 5) {
    // V3.1374: same stopped-house law as the daily queue line
    // (V3.1371) — a maintenance-stopped house is opened, not
    // replaced, while families queue.
    const stoppedHouse = advisorHouseState(input.cubes).idleCubeId;
    lines.push({
      severity: 'medium',
      textAr: stoppedHouse !== null
        ? `طابور الإسكان ${familiesCountAr(housingQueue.length)} — بيت واقف صيانة، ادفعها.`
        : housingQueue.length >= 15
          ? `${familiesCountAr(housingQueue.length)} بلا بيوت تنتظر منذ شهور، بلا معاد مضمون`
          : `طابور الإسكان وصل ${familiesCountAr(housingQueue.length)}، ومفيش معاد مضمون للسكن`,
      action: stoppedHouse !== null
        ? { type: 'focus_cube', cubeId: stoppedHouse }
        : { type: 'arm_theme', themeId: 'house' },
    });
  }

  // 6. peoplesBank netWorth > 2 * gold -> medium
  if (bankNetWorth > 2 * input.gold) {
    lines.push({
      severity: 'medium',
      textAr: bankNetWorthLineAr(bankNetWorth, input.gold),
      action: { type: 'open_bank' },
    });
  }

  // 7. average citizen wealth < 20 && population >= 10 -> medium
  if (avgCitizenWealth < 20 && input.population >= 10) {
    // V3.1394: poverty named with no button took the player
    // nowhere. Unpaid wages are the direct cause when arrears
    // stand (bank, same remedy as the arrears lines); a stopped
    // workplace is opened, not replaced; otherwise the shop
    // build that opens jobs is armed (V3.1376 remedy).
    // V3.1512: arrears are one exact pool — silver-only arrears
    // (gold 0, silver standing) are unpaid wages too, never a
    // stopped workplace or a new shop instead of the bank.
    const stoppedWorkplace = advisorStoppedWorkplaceCubeId(input.cubes);
    const arrearsStanding =
      arrearsPoolSilver(input.arrears, input.arrearsSilver) > 0;
    // V3.2547: poverty remedy ranks production before trade —
    // stuck wheat/flour (or no resources at all) arms the
    // mill/bakery/wheat farm the first step names, never a
    // shop with nothing sellable; an idle building of that
    // theme is opened, not rebuilt. Sellable goods, or no
    // warehouse reading at all, keep the shop fallback.
    const povertyOpp = !arrearsStanding &&
        stoppedWorkplace === null && input.warehouse
      ? advisorProductionOpportunity(input.warehouse,
          advisorStaffedThemes(input))
      : null;
    const povertyIdle = povertyOpp
      ? advisorIdleProductionCube(input)
      : null;
    // V3.2584: production running, nothing sellable yet —
    // no shop armed; the line names the wait honestly.
    const povertyProduction = !arrearsStanding &&
        stoppedWorkplace === null && input.warehouse
      ? advisorFoodProductionState({ cubes: input.cubes,
          citizens: input.citizens,
          population: input.population,
          warehouse: input.warehouse, chains: input.chains,
          stores: input.stores, prices: input.prices })
      : null;
    const povertyPending = !!povertyProduction?.pending;
    lines.push({
      severity: 'medium',
      textAr:
        (!arrearsStanding && stoppedWorkplace !== null
          ? `متوسط ثروة المواطن ${formatGoldAmountAr(avgCitizenWealth)} — مكان عمل واقف صيانة، ادفعها.`
          : avgCitizenWealth < 10
            ? `جيوب المواطنين شبه فارغة: متوسط الثروة ${formatGoldAmountAr(avgCitizenWealth)} فقط`
            : `متوسط ثروة المواطن ${formatGoldAmountAr(avgCitizenWealth)} — الشعب فقير`) +
        // V3.2550: the production remedy names its reason
        // on a second short line; first line unchanged so
        // stale-line filtering keeps working.
        (povertyOpp && povertyIdle &&
            povertyIdle.themeId === povertyOpp.themeId
          ? '\nمكان الإنتاج قائم واقف — افتحه وشغّله.'
          : povertyOpp
            ? `\n${povertyOpp.reasonAr}`
            : povertyPending
              ? povertyProduction!.running
                ? '\nالإنتاج شغال، الأكل بيجهز.'
                : '\nالإنتاج واقف — افتح مكان الإنتاج.'
              : ''),
      action:
        arrearsStanding
          ? { type: 'open_bank' }
          : stoppedWorkplace !== null
            ? { type: 'focus_cube', cubeId: stoppedWorkplace }
            : povertyOpp && povertyIdle &&
                povertyIdle.themeId === povertyOpp.themeId
              ? { type: 'focus_cube', cubeId: povertyIdle.cubeId }
              : povertyOpp
                ? { type: 'arm_theme', themeId: povertyOpp.themeId }
                : povertyPending
                  ? povertyProduction!.blockedCubeId !== null
                    ? { type: 'focus_cube',
                        cubeId: povertyProduction!.blockedCubeId }
                    : { type: 'none' }
                  : { type: 'arm_theme', themeId: 'shop' },
    });
  }

  // 8. gold > 3000 && no active loan -> positive
  if (input.gold > 3000 && !activeLoan) {
    lines.push({
      severity: 'positive',
      textAr:
        input.gold > 8000
          ? `خزينتك ${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))} — استثمرها قبل الغلاء.`
          : `الخزينة ممتلئة (${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))}) سعر الأرض بالمسافة، مش بالوقت`,
      action: { type: 'none' },
    });
  }

  // 9. satisfaction: content -> positive; under the line -> name
  // the biggest real cause and its fix (V3.296), never generic.
  const satisfactionCause = satisfactionCauseLine({
    satisfaction: input.satisfaction,
    needs: input.needs,
    cubes: input.cubes,
    citizens: input.citizens,
    totalMonths: input.totalMonths,
    arrears: input.arrears,
    arrearsSilver: input.arrearsSilver,
    population: input.population,
    hungerFlag: input.hungerFlag,
    constructionIstisna: input.constructionIstisna,
    level: input.playerLevel ?? 1,
  });
  if (satisfactionCause) lines.push(satisfactionCause);
  if (input.satisfaction >= 75) {
    lines.push({
      severity: 'positive',
      textAr:
        input.satisfaction >= 90
          ? `رضا الشعب في قمته (${input.satisfaction} من 100)، يجذب قادمين جدد`
          : `الشعب راضٍ (${input.satisfaction} من 100) — ظروف مثالية للنمو والتوسع`,
      action: { type: 'none' },
    });
  }

  // Prompt 7 Element 5.2: Province & Arrival Camp briefing lines
  const provinces = input.provinces ?? [];
  const provinceEvents = input.provinceEvents ?? [];
  const pendingArrivals = Math.max(0, Math.floor(input.pendingArrivals ?? 0));
  const resolveProvinceTitle = (centerCubeId: number): string => {
    const direct = findProvinceForCube(provinces, centerCubeId);
    if (direct) return formatProvinceTitle(direct.nameAr);
    const refCube = input.cubes[centerCubeId];
    if (refCube && provinces.length > 0) {
      let nearest = provinces[0];
      let bestDist = Infinity;
      for (let i = 0; i < provinces.length; i++) {
        const pCube = input.cubes[provinces[i].centerCubeId];
        if (!pCube) continue;
        const d = chebyshevDistance(refCube, pCube);
        if (
          d < bestDist ||
          (d === bestDist && provinces[i].centerCubeId < nearest.centerCubeId)
        ) {
          bestDist = d;
          nearest = provinces[i];
        }
      }
      if (bestDist < Infinity) {
        return formatProvinceTitle(nearest.nameAr);
      }
    }
    return formatProvinceTitle(PALACE_PROVINCE_NAME);
  };

  // V5 Prompt 9: class economy truth — distribution computed from the
  // citizens themselves, upkeep forecast from the real formula. At most
  // one class line and one upkeep line, most urgent first.
  {
    const crownUpkeep = crownUpkeepDue(
      input.cubes,
      input.population,
      input.totalMonths
    );
    // V3.1623: exact wallets — raw silver invented/hid gold.
    const available = treasuryExactGold(input.gold, input.treasurySilver) +
      treasuryExactGold(input.palaceGold ?? 0, input.palaceSilver);
    const stats = input.lastMonthStats;
    if (crownUpkeep > available) {
      lines.push({
        severity: 'high',
        textAr: `صيانة قادمة ${formatGoldAmountAr(crownUpkeep)}؛ المتاح ${advisorAvailableAr(available)}.`,
        // V3.1380: high warning, same palace place that shows
        // the upkeep forecast — never buttonless.
        action: advisorPalaceAction(input.cubes),
      });
    } else if (
      typeof stats.upkeepDue === 'number' &&
      typeof stats.upkeepPaid === 'number' &&
      stats.upkeepPaid < stats.upkeepDue
    ) {
      lines.push({
        severity: 'medium',
        textAr: `صيانة الشهر الماضي ناقصة:\nدُفع ${formatGoldAmountAr(stats.upkeepPaid)} من ${formatGoldAmountAr(stats.upkeepDue)}.`,
        action: advisorPalaceAction(input.cubes),
      });
    }

    const totalCitizens = input.citizens.length;
    if (totalCitizens >= 5) {
      const dist = computeClassDistribution(
        input.citizens,
        input.cubes,
        input.totalMonths
      );
      // V3.2573 owner truth: class «unemployed» is inherited by
      // children and can include pensioners, while a rich jobless
      // adult is not in it at all. The jobs line reads the one
      // employment source: working-age citizens without a real
      // working seat, over working-age citizens.
      const employment = computeEmploymentCounts(
        input.cubes, input.citizens, input.totalMonths);
      const unemployedShare = employment.workingAge >= 5
        ? employment.unemployed / employment.workingAge
        : 0;
      const wealthyShare = (dist.rich + dist.investor) / totalCitizens;
      if (unemployedShare >= 0.34) {
        // V3.1372: a maintenance-stopped workplace is opened, not
        // replaced (first-step law V3.1303) — name it and focus it
        // instead of advising new projects beside one.
        // V3.1376: with none to reopen, «ابنِ مشاريع» arms the
        // shop build, the same jobs remedy the first step offers.
        const stoppedWorkplace = advisorStoppedWorkplaceCubeId(input.cubes);
        // V3.2566 owner: unemployment remedy ranks production
        // before trade, same law as first step/poverty line —
        // stuck wheat/flour or no resources arms mill/bakery/
        // wheat farm (idle standing one opened), never a shop
        // with nothing sellable. Sellable/absent warehouse
        // keeps the shop fallback.
        const jobsOpp = stoppedWorkplace === null && input.warehouse
          ? advisorProductionOpportunity(input.warehouse,
              advisorStaffedThemes(input))
          : null;
        const jobsIdle = jobsOpp
          ? advisorIdleProductionCube(input) : null;
        const jobsIdleMatch = !!(jobsOpp && jobsIdle &&
          jobsIdle.themeId === jobsOpp.themeId);
        // V3.2584: production running, nothing sellable
        // yet — no shop armed for jobs either.
        const jobsProduction = stoppedWorkplace === null &&
            input.warehouse
          ? advisorFoodProductionState({ cubes: input.cubes,
              citizens: input.citizens,
              population: input.population,
              warehouse: input.warehouse,
              chains: input.chains, stores: input.stores,
              prices: input.prices })
          : null;
        const jobsPending = !!jobsProduction?.pending;
        lines.push({
          severity: 'high',
          textAr: stoppedWorkplace !== null
            ? `بلا عمل ${citizensCountAr(employment.unemployed)} من ${citizensObjectCountAr(employment.workingAge)} من سن الشغل\nمكان عمل واقف صيانة، ادفعها.`
            : jobsOpp
              ? `بلا عمل ${citizensCountAr(employment.unemployed)} من ${citizensObjectCountAr(employment.workingAge)} من سن الشغل\n${jobsIdleMatch
                  ? 'مكان الإنتاج قائم واقف — افتحه وشغّله.'
                  : jobsOpp.reasonAr}`
              : jobsPending
                ? `بلا عمل ${citizensCountAr(employment.unemployed)} من ${citizensObjectCountAr(employment.workingAge)} من سن الشغل\n${jobsProduction!.running ? 'الإنتاج شغال، الأكل بيجهز.' : 'الإنتاج واقف — افتح مكان الإنتاج.'}`
              // V3.2568: shop fallback explains itself in
              // one shape both bands — generic «ابنِ مشاريع»
              // / drama line armed a shop unexplained.
              : `بلا عمل ${citizensCountAr(employment.unemployed)} من ${citizensObjectCountAr(employment.workingAge)} من سن الشغل\nمحل جديد يفتح مكان عمل.`,
          action: stoppedWorkplace !== null
            ? { type: 'focus_cube', cubeId: stoppedWorkplace }
            : jobsIdleMatch
              ? { type: 'focus_cube', cubeId: jobsIdle!.cubeId }
              : jobsOpp
                ? { type: 'arm_theme', themeId: jobsOpp.themeId }
                : jobsPending
                  ? jobsProduction!.blockedCubeId !== null
                    ? { type: 'focus_cube',
                        cubeId: jobsProduction!.blockedCubeId }
                    : { type: 'none' }
                  : { type: 'arm_theme', themeId: 'shop' },
        });
      } else if ((stats.theftsCaught ?? 0) > 0) {
        // V3.1395: medium line naming hungry thieves, never
        // buttonless — a maintenance-stopped farm is opened, not
        // replaced; otherwise arm the farm that grows more food,
        // the same hunger remedy the food lines offer.
        const stoppedFarm = advisorStoppedThemeCubeId(input.cubes, 'farm');
        lines.push({
          severity: 'medium',
          textAr: stoppedFarm !== null
            ? `ضُبطت ${theftsCountAr(stats.theftsCaught)} الشهر الماضي — مزرعة واقفة صيانة، ادفعها.`
            : `ضُبطت ${theftsCountAr(stats.theftsCaught)} الشهر الماضي — جائعون يائسون يمدّون أيديهم`,
          action: stoppedFarm !== null
            ? { type: 'focus_cube', cubeId: stoppedFarm }
            : { type: 'arm_theme', themeId: 'farm' },
        });
      } else if (wealthyShare >= 0.25) {
        lines.push({
          severity: 'positive',
          textAr: `${countedVerbAr(dist.rich + dist.investor, 'الغني والمستثمر', 'الغنيان والمستثمران', 'الأغنياء والمستثمرون')} ${citizensCountAr(dist.rich + dist.investor)} من ${citizensObjectCountAr(totalCitizens)}.`,
          action: { type: 'none' },
        });
      }
    }
  }

  // V5 Prompt 12: health truth — disease deaths first, then a sick
  // kingdom with no clinic (or a clinic with no doctor / no medicine).
  // Every number comes from lastMonthStats and the real map/registry.
  {
    const stats = input.lastMonthStats;
    const sick = advisorSickCount(input.citizens);
    const clinic = advisorClinicState(input.cubes, input.citizens, input.population);
    const medicineStock = input.clinicStock
      ? advisorMedicineStockTotal(input.clinicStock)
      : (stats.medicineStockTotal ?? 0);
    if ((stats.diseaseDeaths ?? 0) > 0) {
      lines.push({
        severity: 'critical',
        textAr: `مات بالمرض الشهر الماضي ${citizensCountAr(stats.diseaseDeaths ?? 0)} — العيادة والدواء والطبيب.`,
        // V3.1377: deaths must not hide the remedy behind a
        // buttonless line — route to the same place the sick
        // lines below (and the first step) already use: build
        // the missing clinic, open the idle one, or fund the
        // medicine import at the bank. A staffed, stocked
        // clinic has no current remedy to open.
        action: !clinic.built
          ? { type: 'arm_theme', themeId: 'clinic' }
          : clinic.idleCubeId !== null
            ? { type: 'focus_cube', cubeId: clinic.idleCubeId }
            : medicineStock <= 0
              ? { type: 'open_bank' }
              : { type: 'none' },
      });
    } else if (sick >= 1 && !clinic.built) {
      lines.push({
        severity: 'high',
        textAr: `${patientsCountAr(sick)} بلا عيادة — ابنِ عيادة.`,
        // V3.1375: advice takes the player to the place — arm the
        // clinic build instead of naming it with no action.
        action: { type: 'arm_theme', themeId: 'clinic' },
      });
    } else if (sick >= 1 && clinic.degraded) {
      lines.push({
        severity: 'high',
        textAr: `${patientsCountAr(sick)} والعيادة متوقفة صيانة — ادفع الصيانة.`,
        action: clinic.idleCubeId !== null
          ? { type: 'focus_cube', cubeId: clinic.idleCubeId }
          : { type: 'none' },
      });
    } else if (sick >= 1 && clinic.built && !clinic.working) {
      lines.push({
        severity: 'high',
        textAr: `${patientsCountAr(sick)} والعيادة بلا طبيب — الدواء وحده لا يعالج أحدًا`,
        // V3.1375: focus the doctorless clinic itself, like the
        // degraded line above already does.
        action: clinic.idleCubeId !== null
          ? { type: 'focus_cube', cubeId: clinic.idleCubeId }
          : { type: 'none' },
      });
    } else if (sick >= 3 && medicineStock <= 0) {
      lines.push({
        severity: 'medium',
        textAr: `${patientsCountAr(sick)} ودواء العيادات نفد — الاستيراد يحتاج ذهبًا في الخزينة`,
        // V3.1377: the line names treasury gold — open the bank,
        // the same remedy the medicine first step offers.
        action: { type: 'open_bank' },
      });
    } else if ((stats.newIllnessCases ?? 0) >= 5) {
      lines.push({
        severity: 'medium',
        textAr: `انتشار مرضي: ${injuriesCountAr(stats.newIllnessCases)} جديدة الشهر الماضي — راقب العيادات والمخالطين`,
        // V3.1378: «راقب العيادات» must take the player there —
        // arm the missing clinic, open the idle one, or open
        // the working clinic the line tells him to watch.
        action: !clinic.built
          ? { type: 'arm_theme', themeId: 'clinic' }
          : clinic.idleCubeId !== null
            ? { type: 'focus_cube', cubeId: clinic.idleCubeId }
            : clinic.workingCubeId !== null
              ? { type: 'focus_cube', cubeId: clinic.workingCubeId }
              : { type: 'none' },
      });
    }
  }

  const monthEvents = provinceEvents.filter((ev) => ev.month === input.month);
  const emittedProvinceTexts = new Set<string>();
  const pushUniqueLine = (line: BriefLine) => {
    if (emittedProvinceTexts.has(line.textAr)) return;
    emittedProvinceTexts.add(line.textAr);
    lines.push(line);
  };

  for (let i = 0; i < monthEvents.length; i++) {
    const ev = monthEvents[i];
    if (ev.kind === 'village_joined') {
      const title = resolveProvinceTitle(ev.centerCubeId);
      pushUniqueLine({
        severity: 'positive',
        textAr: `انضمت قرية جديدة — ${title} كبرت`,
        // V3.1404: a line naming the village takes the player
        // to its place, like the defected line below (V3.1382).
        action: { type: 'focus_cube', cubeId: ev.centerCubeId },
      });
    } else if (ev.kind === 'village_defected') {
      const title = resolveProvinceTitle(ev.centerCubeId);
      pushUniqueLine({
        severity: 'critical',
        textAr: `قرية انفصلت عنك — راجع رضا ${title}`,
        // V3.1382: critical line takes the player to the
        // defected village's own place, never buttonless.
        action: { type: 'focus_cube', cubeId: ev.centerCubeId },
      });
    } else if (ev.kind === 'province_formed') {
      const title = resolveProvinceTitle(ev.centerCubeId);
      pushUniqueLine({
        severity: 'info',
        textAr: `تشكلت ولاية جديدة: ${title}`,
        // V3.1404: same place law as the joined/defected lines.
        action: { type: 'focus_cube', cubeId: ev.centerCubeId },
      });
    }
  }

  if (pendingArrivals > 0) {
    // V3.1371: a maintenance-stopped house is reopened first
    // (V3.1301), never replaced while arrivals wait.
    const stoppedHouse = advisorHouseState(input.cubes).idleCubeId;
    lines.push({
      severity: 'medium',
      textAr: stoppedHouse !== null
        ? `مخيم الوصول: ${newcomersWaitingCountAr(pendingArrivals)} — بيت واقف صيانة، ادفعها.`
        : `مخيم الوصول ممتلئ — ${newcomersWaitingCountAr(pendingArrivals)}، ومفيش معاد مضمون`,
      action: stoppedHouse !== null
        ? { type: 'focus_cube', cubeId: stoppedHouse }
        : { type: 'arm_theme', themeId: 'house' },
    });
  }

  // Mega-audit Tier 4 (D1): the founding lessons, repeated monthly
  // until they are DONE — food first, then water (amendment B8: the
  // advice is a deep-link button to the building itself). Days of
  // stock are computed from the real warehouse, never scripted.
  if (input.warehouse) {
    // A source counts only while STAFFED (foodSourceState reads the
    // same computeStaffing the engine gates production on); days of
    // stock count real food only, never flour.
    const foodSource = foodSourceState(
      input.cubes,
      input.population,
      input.citizens
    );
    const hasFoodSource = foodSource.working;
    if (!hasFoodSource) {
      const daysLeft = advisorFoodDaysLeft(input.warehouse, input.population, input.citizens, input.stores, input.cubes);
      lines.push({
        severity: daysLeft <= 3 ? 'critical' : 'high',
        textAr: foodSource.degraded
          ? `مصدر طعام متوقف صيانة؛ المخزون ${daysCountAr(daysLeft)}.\nمخزون أسرة ما بيغذي غيرها.`
          : foodSource.partialCrew > 0
            ? `مصدر طعام طاقمه ناقص: ${workersCountAr(foodSource.partialCrew)} من ${workersObjectCountAr(foodSource.neededCrew)}.\nالمخزون ${daysCountAr(daysLeft)}، مخزون أسرة ما بيغذي غيرها.`
            : foodSource.exists
              ? `مصدر طعام بلا عمال؛ المخزون ${daysCountAr(daysLeft)}.\nمخزون أسرة ما بيغذي غيرها.`
              : `لا مصدر طعام؛ المخزون ${daysCountAr(daysLeft)} — ابنِ مزرعة.\nمخزون أسرة ما بيغذي غيرها.`,
        action: foodSource.degraded && foodSource.idleCubeId !== null
          ? { type: 'focus_cube', cubeId: foodSource.idleCubeId }
          : foodSource.exists
            ? { type: 'open_office', tab: 'labor' }
            : { type: 'arm_theme', themeId: 'farm' },
      });
    }
    // First-session fix S1: the water lesson is a founding lesson in
    // its OWN right — the old code only mentioned the well in the
    // else-branch (after a food source existed), so a kingdom could
    // hit water 0 on day 2 while the advisor talked only about food.
    // Days of water are computed from the real flows (drinking +
    // farm draw − well production). Urgent line when supply < 5 days
    // (critical < 2); the gentle "next lesson" line remains for the
    // plentiful case. Never both at once.
    {
      const waterDays = computeWaterDaysOfSupply(
        input.warehouse,
        input.cubes,
        input.population
      );
      // V3.1352/V3.1370: stored water with no working well reaches
      // nobody whatever the stored days say; a stopped well is
      // named and opened, not replaced.
      const waterLine = advisorWaterSummaryLine(input.cubes, waterDays);
      if (waterLine) {
        lines.push({
          severity: waterDays < 2 ? 'critical' : 'high',
          ...waterLine,
        });
      }
    }
  }

  // Mega-audit Tier 4 (D6): the unburied dead. The inheritance pass
  // already files a registry fax every month, but a fax never lands
  // as a prompt — with more than ten unburied the advisor says it
  // plainly, with the cemetery one tap away (B8 deep-link).
  {
    const unburied = input.graves
      ? advisorUnburiedCount(input.graves)
      : (input.lastMonthStats.unburiedGraves ?? 0);
    if (unburied > 10 && cemeteryLacksSpace(input.cubes, input.graves ?? Array.from({ length: unburied }, () => ({ cubeId: null })))) {
      // V3.1373: a stopped cemetery is opened, not replaced
      // (first-step law V3.1300) — name it and focus it instead
      // of arming a new cemetery beside one.
      const stoppedCemetery = advisorCemeteryState(input.cubes).idleCubeId;
      lines.push({
        severity: 'high',
        textAr: stoppedCemetery !== null
          ? `${gravesCountAr(unburied)} بلا دفن — المقبرة واقفة صيانة، ادفعها.`
          : unburied > 30
            ? `${gravesCountAr(unburied)} بلا دفن — ابنِ مقبرة.`
            : `${gravesCountAr(unburied)} بلا دفن — ابنِ مقبرة تليق بموتى المملكة`,
        action: stoppedCemetery !== null
          ? { type: 'focus_cube', cubeId: stoppedCemetery }
          : { type: 'arm_theme', themeId: 'cemetery' },
      });
    }
  }

  // Chain Step 3, element 9: the tool service speaks. Unmet repairs
  // mean workplaces ran on worn kits — the cause is craftsmen
  // capacity (or a private owner's empty wallet, which the line does
  // not claim to know); unmet consumables mean the warehouse ran out
  // of tool stock. Both lines carry their measured counts, and the
  // repair line deep-links to arming a blacksmith (B8).
  // V3.147 human needs: unmet specific needs named with producer.
  {
    const unmet = input.lastMonthStats.humanNeedUnmet ?? {};
    const entries = Object.entries(unmet).filter(([, n]) => n > 0);
    if (entries.length > 0) {
      const total = entries.reduce((a, [, n]) => a + n, 0);
      // V3.1387: medium line, never buttonless — route to the
      // biggest unmet need's own producer (HUMAN_NEEDS order
      // breaks ties, the same truth the founding signal reads):
      // standing producer (either half, stopped included) is
      // focused, missing producer build is prepared; unknown
      // goods have no producer truth and stay buttonless.
      let unmetAction: AdvisorAction = { type: 'none' };
      let biggest: (typeof HUMAN_NEEDS)[number] | null = null;
      let biggestCount = 0;
      for (const need of HUMAN_NEEDS) {
        const n = unmet[need.good] ?? 0;
        if (n > biggestCount) {
          biggest = need;
          biggestCount = n;
        }
      }
      if (biggest) {
        const producer = input.cubes.find(
          (c) =>
            c.owner === 'player' &&
            (c.themeId === biggest.producerTheme ||
              c.secondThemeId === biggest.producerTheme)
        );
        unmetAction = producer
          ? { type: 'focus_cube', cubeId: producer.id }
          : { type: 'arm_theme', themeId: biggest.producerTheme };
      }
      lines.push({
        severity: 'medium',
        // V3.806: each unmet need on its own visual line with its
        // Arabic name — never the raw English resource key, and no
        // joined line reaching 12 words (احمد law 2026-12-17).
        textAr: [
          // V3.1987: pronoun agrees with the total («2 أسرتان بلا
          // احتياجهما»), never fixed singular after the dual.
          `${familiesCountAr(total)} بلا ${countedVerbAr(total, 'احتياجها', 'احتياجهما', 'احتياجها')} الشهر الماضي:`,
          ...entries.map(
            ([g, n]) => `${STRINGS.resources[g] ?? 'احتياج'}: ${familiesCountAr(n)}`
          ),
        ].join('\n'),
        action: unmetAction,
      });
    }
  }
  // V3.148 cooperative group buying + distinct effects, named.
  if ((input.lastMonthStats.humanNeedGroupBuys ?? 0) > 0) {
    lines.push({
      severity: 'info',
      textAr: `شراء تعاوني الشهر الماضي ${timesObjectCountAr(input.lastMonthStats.humanNeedGroupBuys)} بسعر جملة.`,
      action: { type: 'none' },
    });
  }
  if ((input.lastMonthStats.humanNeedObserved ?? 0) > 0) {
    lines.push({ severity: 'info',
      textAr: `${countedVerbAr(input.lastMonthStats.humanNeedObserved, 'طلب الشهر الماضي', 'طلبا الشهر الماضي', 'طلبات الشهر الماضي')} ${input.lastMonthStats.humanNeedObserved} ${countedNounAr(input.lastMonthStats.humanNeedObserved, { one: 'طلب', two: 'طلبان', few: 'طلبات', many: 'طلبًا' })}؛ وصل ${input.lastMonthStats.humanNeedDelivered ?? 0} ${countedNounAr(input.lastMonthStats.humanNeedDelivered ?? 0, { one: 'طلب', two: 'طلبان', few: 'طلبات', many: 'طلبًا' })}؛ بديل ${input.lastMonthStats.humanNeedSubstituteBought ?? 0} ${countedNounAr(input.lastMonthStats.humanNeedSubstituteBought ?? 0, { one: 'طلب', two: 'طلبان', few: 'طلبات', many: 'طلبًا' })}.`,
      action: { type: 'none' } });
  }
  if ((input.lastMonthStats.humanNeedWheelShare ?? 0) > 0) {
    lines.push({ severity: 'info',
      textAr: `طلب متخصص مضمون الشهر الماضي ${Math.round((input.lastMonthStats.humanNeedWheelShare ?? 0) * 100)}٪.`,
      action: { type: 'none' } });
  }
  if ((input.lastMonthStats.toolRepairsUnmet ?? 0) > 0) {
    // V3.1392: a stopped blacksmith is opened, not replaced.
    const stoppedBlacksmith = advisorStoppedThemeCubeId(input.cubes, 'blacksmith');
    lines.push({
      severity: 'medium',
      textAr: stoppedBlacksmith !== null
        ? `صيانة عدّة ناقصة الشهر الماضي ${timesObjectCountAr(input.lastMonthStats.toolRepairsUnmet)} — الحداد واقف صيانة، ادفعها.`
        : `صيانة عدّة ناقصة الشهر الماضي ${timesObjectCountAr(input.lastMonthStats.toolRepairsUnmet)} — زوّد الحدادين والنجارين.`,
      action: stoppedBlacksmith !== null
        ? { type: 'focus_cube', cubeId: stoppedBlacksmith }
        : { type: 'arm_theme', themeId: 'blacksmith' },
    });
  }
  if ((input.lastMonthStats.toolConsumablesUnmet ?? 0) > 0 &&
    (!input.warehouse || advisorToolsStock(input.warehouse) <= 0)) {
    // V3.1392: a stopped workshop is opened, not replaced.
    const stoppedWorkshop = advisorStoppedThemeCubeId(input.cubes, 'workshop');
    lines.push({
      severity: 'medium',
      textAr: stoppedWorkshop !== null
        ? `عدّة ناقصة الشهر الماضي ${timesObjectCountAr(input.lastMonthStats.toolConsumablesUnmet)} — الورشة واقفة صيانة، ادفعها.`
        : `عدّة ناقصة الشهر الماضي ${timesObjectCountAr(input.lastMonthStats.toolConsumablesUnmet)} — مخزن الأدوات فارغ.`,
      action: stoppedWorkshop !== null
        ? { type: 'focus_cube', cubeId: stoppedWorkshop }
        : { type: 'arm_theme', themeId: 'workshop' },
    });
  }

  // Mega-audit Tier 6 (F5): the §7.4 price-advice rule — keyed to the
  // price engine's own mean-reversion anchor over the full 7-day
  // memory, at most two actionable lines, and ALWAYS followed by its
  // honesty note when it speaks (a rule claiming more precision than
  // the formula contains would break this game's truth law).
  if (input.priceHistory && input.stockHistory && input.warehouse) {
    const advice = computeBourseAdvice(
      input.prices,
      input.priceHistory,
      input.stockHistory,
      input.warehouse
    ).filter((a) => a.kind !== 'hold');
    if (advice.length > 0) {
      for (const a of advice.slice(0, 2)) {
        lines.push({
          severity: a.kind === 'urgent_sell' ? 'high' : 'medium',
          textAr: a.textAr,
          action: { type: 'open_bourse' },
        });
      }
      lines.push({
        severity: 'info',
        textAr: STRINGS.bourse.adviceHonesty,
        action: { type: 'none' },
      });
    }
  }

  // V3.246: gate every build recommendation through the unified
  // availability check before it can reach the player.
  const gatedLines = gateLockedAdviceLines(lines, input.playerLevel ?? 1);
  lines.length = 0;
  lines.push(...gatedLines);

  // Stable sort by severity
  lines.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const topLine = lines.find((l) => l.action.type !== 'none');
  const topAction: AdvisorAction = topLine ? topLine.action : { type: 'none' };

  return {
    month: input.month,
    lines,
    topAction,
  };
}

// Element 1.3 & H1: Pure, deterministic monthly briefing computed directly from GameState.
export function advisorBriefing(state: GameState): AdvisorBriefing {
  return computeAdvisorBriefing({
    month: state.totalMonths,
    arrears: state.arrears,
    arrearsSilver: state.salarySystem?.unpaidSilver,
    bankLoans: state.bankLoans,
    inflationIndex: state.inflationIndex,
    lastMonthStats: state.lastMonthStats,
    graves: state.cemetery.graves,
    clinicStock: state.health.clinicStock,
    citizens: state.citizens,
    totalMonths: state.totalMonths,
    peoplesBank: state.peoplesBank,
    cubes: state.cubes,
    prices: state.prices,
    gold: state.gold,
    citizenWealth: state.citizenWealth,
    population: state.population,
    satisfaction: state.satisfaction,
    provinces: state.provinces,
    provinceEvents: state.provinceEvents,
    pendingArrivals: state.pendingArrivals,
    warehouse: state.warehouse,
    stores: state.chains?.stores,
    chains: state.chains,
    priceHistory: state.priceHistory,
    stockHistory: state.stockHistory,
    palaceGold: state.palaceOfPeople.gold,
    treasurySilver: state.treasurySilver,
    palaceSilver: state.palaceOfPeople.silver,
    salaryMode: state.salarySystem?.mode,
    minimumWageGold: state.minimumWageGold,
    wagePressure: state.wagePressure.factors,
    constructionIstisna: state.constructionIstisna,
    kingdomPath: state.kingdomPath,
    supplyContracts: state.supplyContracts,
    playerLevel: playerLevelFromState(state),
  });
}

// H4 Shared selector: single source of truth for month window treasury summary used by BOTH
// Inspector (خزينة المملكة) and AdvisorOverlay (موجز المملكة).
export function computeMonthLedgerSummary(ledger: LedgerEntry[], day: number): {
  monthStart: number;
  monthIn: number;
  monthOut: number;
  monthNet: number;
  /** V3.256: exact silver totals (legacy gold entries converted at
   * 100 silver/gold; folded month checkpoints included, so the
   * 80-row visible cap cannot erase the month). */
  monthInSilver: number;
  monthOutSilver: number;
  monthNetSilver: number;
  /** Explanatory silver that did NOT move — never in cash totals. */
  memoDueSilver: number;
  memoTaxSilver: number;
} {
  const monthStart = ledgerMonthStart(day);
  const monthEnd = monthStart + MONTH_DAYS - 1;
  let monthInSilver = 0;
  let monthOutSilver = 0;
  let memoDueSilver = 0;
  let memoTaxSilver = 0;
  for (const e of ledger) {
    if (!e) continue;
    if (e.kind === 'month_total' && e.monthCheckpoint) {
      if (e.monthCheckpoint.monthStart !== monthStart) continue;
      // V3.329: treasury totals only — the all-account checkpoint
      // fields inflated the treasury month with palace/bank/citizen
      // movements the HUD treasury summary never counted.
      monthInSilver += Math.max(0, e.monthCheckpoint.treasuryInSilver ?? e.monthCheckpoint.inSilver ?? 0);
      monthOutSilver += Math.max(0, e.monthCheckpoint.treasuryOutSilver ?? e.monthCheckpoint.outSilver ?? 0);
      memoDueSilver += Math.max(0, e.monthCheckpoint.memoDueSilver || 0);
      memoTaxSilver += Math.max(0, e.monthCheckpoint.memoTaxSilver || 0);
      continue;
    }
    if (e.day < monthStart || e.day > monthEnd) continue;
    if (isTreasuryLedgerEntry(e)) {
      const cash = ledgerEntrySilver(e);
      if (cash > 0) monthInSilver += cash;
      else if (cash < 0) monthOutSilver += -cash;
    }
    const memo = ledgerMemoSilver(e);
    if (memo > 0 && e.kind === 'payroll_due') memoDueSilver += memo;
    if (memo > 0 && e.kind === 'payroll_tax') memoTaxSilver += memo;
  }
  const monthNetSilver = monthInSilver - monthOutSilver;
  return {
    monthStart,
    monthIn: monthInSilver / 100,
    monthOut: monthOutSilver / 100,
    monthNet: monthNetSilver / 100,
    monthInSilver,
    monthOutSilver,
    monthNetSilver,
    memoDueSilver,
    memoTaxSilver,
  };
}

// =====================================================================
// DAILY SECRETARY (owner ruling 2026-12-06 15:25): the Advisor as a
// daily secretary — every game day it briefs the king on (a) what
// happened since yesterday, (b) what he doesn't know / is missing,
// (c) guidance. TRUTH LAW: every line is derived from real game
// state — the day's ledger, the market story, the rollover's own
// counts, a start-of-day snapshot diff, and live-state checks. No
// line is ever invented: a day with no sourced event reports none.
//
// The briefing is a pure observer like the monthly one: it reads the
// finished day and writes nothing back into the simulation except its
// own list + the next snapshot. The monthly processor is untouched
// (its briefing and every other duty stay exactly as they are).
// =====================================================================

/** Player-owned occupied building slots per theme (themeId + secondThemeId). */
export function countBuiltThemes(
  cubes: Cube[]
): Partial<Record<ThemeId, number>> {
  const out: Partial<Record<ThemeId, number>> = {};
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const themeId of [cube.themeId, cube.secondThemeId]) {
      if (!themeId) continue;
      out[themeId] = (out[themeId] ?? 0) + 1;
    }
  }
  return out;
}

/** The start-of-day baseline the next rollover diffs against. */
export function takeAdvisorDaySnapshot(
  day: number,
  gold: number,
  population: number,
  cubes: Cube[],
  treasurySilver?: number
): AdvisorDaySnapshot {
  return {
    day,
    gold: Math.max(0, Math.floor(gold)),
    // V3.1508: keep the silver remainder so a silver-only treasury
    // move still gets its daily line. Absent stays absent (old
    // saves: silver baseline unknown, never invented).
    ...(typeof treasurySilver === 'number' &&
    Number.isFinite(treasurySilver)
      ? {
          treasurySilver: Math.min(
            99.5,
            Math.max(0, Math.round(treasurySilver * 2) / 2)
          ),
        }
      : {}),
    population: Math.max(0, Math.floor(population)),
    built: countBuiltThemes(cubes),
  };
}

/** The day-of-month a daily-wage ledger label names («رواتب يومية — يوم X من الشهر»). */
export function parseDailyWageDayOfMonth(labelAr: string): number | null {
  const m = /^رواتب يومية — يوم (\d+) من الشهر$/.exec(labelAr);
  if (!m) return null;
  const n = Math.trunc(Number(m[1]));
  return n >= 1 && n <= MONTH_DAYS ? n : null;
}

/**
 * The ledger entries that belong to one game day — the attribution
 * rule, stated once so the live briefing and the missed-day
 * derivation agree. Grounded in how the engine actually stamps wages
 * (wageSettlement.ts + gameState.ts rollover + monthlyProcessor.ts):
 * - ordinary entries: the engine's own day stamp (entry.day === day);
 * - payroll, LIVE daily rollover: the settlement is written at the
 *   rollover INTO the new day and names that new day's day-of-month
 *   (stamped 6, naming 6) — it settles the day that just ended, so it
 *   belongs to day stamp − 1. The live briefing reports this same
 *   settlement from the rollover results, so the two must agree;
 * - payroll, COMPRESSED monthly replay (offline): the monthly
 *   processor replays a whole month's wages in one batch, every entry
 *   stamped the boundary day (31/61/91…), each naming its own
 *   day-of-month — an entry naming 5 stamped 31 belongs to absolute
 *   day 5 (stamp − 30 + named − 1). The batch is detected by its
 *   siblings (see below); a lone boundary-stamped entry naming day 1
 *   is the live rollover into the new month, not a replay;
 * - payroll, UNNAMED (the palace valve transfer): no day of its own —
 *   it belongs to its stamp day.
 * Entries the ledger has already trimmed (cap 80) are simply absent —
 * the briefing reports what survives, never reconstructs it.
 */
export function ledgerEntriesForDay(
  ledger: LedgerEntry[],
  day: number
): LedgerEntry[] {
  // Which stamps hold a COMPRESSED monthly replay? The monthly
  // processor (offline) replays a whole month's wages in one batch:
  // every entry stamped the boundary day (31/61/91…), each naming its
  // own day-of-month. A batch is detected by its siblings — an entry
  // stamped a boundary day that names a day OTHER than the boundary's
  // own day-of-month can only be a replay entry, and it proves the
  // whole stamp is a batch (including the sibling that names day 1).
  // A lone entry stamped a boundary day naming day 1 is NOT a batch:
  // it is the live rollover into the new month, settling the day that
  // just ended (see below).
  const batchStamps = new Set<number>();
  for (const e of ledger) {
    if (e.kind !== 'payroll' && e.kind !== 'payroll_due' &&
        e.kind !== 'payroll_tax' && e.kind !== 'payroll_grant' &&
        e.kind !== 'palace_funding') continue;
    const named = parseDailyWageDayOfMonth(e.labelAr);
    if (named === null) continue;
    const stampDom = ((e.day - 1) % MONTH_DAYS) + 1;
    if (e.day > 1 && (e.day - 1) % MONTH_DAYS === 0 && named !== stampDom) {
      batchStamps.add(e.day);
    }
  }
  const out: LedgerEntry[] = [];
  for (const e of ledger) {
    if (e.kind === 'month_total') continue;
    if (e.kind === 'payroll' || e.kind === 'payroll_due' ||
        e.kind === 'payroll_tax' || e.kind === 'payroll_grant' ||
        e.kind === 'palace_funding') {
      const named = parseDailyWageDayOfMonth(e.labelAr);
      if (named === null) {
        // Unnamed payroll (e.g. the palace valve) carries no day of
        // its own — it belongs to the day it was stamped on.
        if (e.day === day) out.push(e);
        continue;
      }
      if (batchStamps.has(e.day)) {
        // Compressed replay: the entry names its own day in the month
        // that just ended (stamp 31 naming 5 → absolute day 5;
        // stamp 61 naming 5 → absolute day 35).
        if (e.day - MONTH_DAYS + named - 1 === day) out.push(e);
        continue;
      }
      // Live daily rollover: the settlement is written at the rollover
      // INTO e.day and names e.day's own day-of-month — it settles
      // the day that just ended (stamp 6 naming 6 → day 5; the live
      // briefing for day 5 reports this same settlement from the
      // rollover results, so the derived briefing must agree).
      if (e.day === day + 1) out.push(e);
      continue;
    }
    if (e.day === day) out.push(e);
  }
  return out;
}

/** Arabic labels for the ledger kinds (the briefing groups flows by their real label). */
const LEDGER_KIND_LABELS: Record<LedgerKind, string> = {
  land: 'شراء أراضٍ',
  build: 'بناء',
  trade: 'تجارة البورصة',
  shop: 'مبيعات المحلات',
  objective: 'مكافآت الأهداف',
  payroll: 'رواتب',
  payroll_due: 'رواتب مستحقة',
  payroll_tax: 'ضرائب مرتبات',
  payroll_grant: 'منح مرتبات',
  palace_funding: 'تمويل قصر الشعب',
  private_purchase: 'شراء خاص',
  private_sale: 'بيع خاص',
  private_wage: 'أجور خاصة',
  materials: 'مواد بناء',
  gift: 'هبات',
  investment_finance: 'تمويل استثمار مواطن',
  fine: 'غرامات',
  month_total: 'مجموع شهر محفوظ',
};

function ledgerKindAction(kind: LedgerKind): AdvisorAction {
  return kind === 'trade' ? { type: 'open_bourse' } : { type: 'none' };
}

const DAILY_BRIEFING_CAP = 7;

export function countUnreadDailyBriefings(
  briefings: DailyBriefing[] | null | undefined
): number {
  if (!briefings) return 0;
  let n = 0;
  for (const b of briefings) if (!b.read) n += 1;
  return n;
}

export interface DailyBriefingInput {
  /** The day just ended (state.day at the rollover tick). */
  day: number;
  /** Start-of-day baseline; null on pre-secretary saves / the first day. */
  snapshot: AdvisorDaySnapshot | null;
  cubes: Cube[];
  citizens: Citizen[];
  warehouse: Warehouse;
  prices: PriceMap;
  gold: number;
  population: number;
  satisfaction: number;
  hungerFlag: boolean;
  taxPolicy: TaxPolicy;
  citizenWealth: number;
  ledger: LedgerEntry[];
  marketStory: MarketStoryEntry[];
  /** The rollover's own population counts (reconcileCitizens). */
  births: number;
  arrivals: number;
  emigrated: number;
  villagesJoined: Array<{ id: number; name: string }>;
  /** Daily-system wages settled for this day (whole gold; 0 when monthly). */
  wagePaidGold: number;
  wageDueGold: number;
  wageWorkers: number;
  /** Month-boundary payroll total (whole gold; 0 on ordinary days). */
  monthPayrollPaid: number;
  monthPayrollWorkers: number;
  arrears: number;
  /** Silver remainder of the arrears pool (0–99). Absent ⇒ 0. */
  arrearsSilver?: number;
  bankLoans: BankLoan[];
  inflationIndex: number;
  pendingArrivals: number;
  totalMonths: number;
  chains: ChainState;
  peoplesBank: PeoplesBank;
  palaceGold: number;
  treasurySilver?: number;
  palaceSilver?: number;
  lastMonthStats: LastMonthStats;
  graves?: GraveRecord[];
  salaryMode?: SalarySystemMode;
  minimumWageGold?: number;
  wagePressure?: Partial<Record<ThemeId, number>>;
  constructionIstisna?: ConstructionIstisna;
  // V3.250: same level the monthly briefing and build dock read.
  // Absent means level 1, so a locked building is never advised
  // in the daily text by default.
  playerLevel?: number;
  // V3.296: same needs breakdown the monthly briefing reads.
  needs?: NeedsBreakdown;
}

// Food-source / days-of-stock truth lives in foodSourceState +
// advisorFoodDaysLeft above (shared with the monthly briefing).

function themeName(themeId: ThemeId): string {
  return STRINGS.themes[themeId]?.name ?? themeId;
}

/**
 * V3.1265: brief ledger totals are gold amounts that can carry
 * half-silver precision (1 gold = 100 silver, 2 copper = 1 silver),
 * so 455.115 gold is exactly «+455 ذهب و11.5 فضة» — never the raw
 * three-decimal «+455.115 ذهب» the player saw. Display only: the
 * ledger amount and every sum stay untouched. (formatGoldAmountAr
 * rounds to whole silver and would lose the half.)
 */
export function formatAdvisorBriefGoldAr(gold: number): string {
  const totalSilver = roundToCopperStep(Math.abs(gold) * SILVER_PER_GOLD);
  const wholeGold = Math.floor(totalSilver / SILVER_PER_GOLD);
  const silver = totalSilver - wholeGold * SILVER_PER_GOLD;
  const silverText = Number.isInteger(silver) ? `${silver}` : silver.toFixed(1);
  const sign = gold > 0 ? '+' : gold < 0 ? '-' : '';
  if (wholeGold > 0 && silver > 0) return `${sign}${wholeGold} ذهب و${silverText} فضة`;
  if (wholeGold > 0) return `${sign}${wholeGold} ذهب`;
  if (silver > 0) return `${sign}${silverText} فضة`;
  return '0 ذهب';
}

/**
 * Pure, deterministic daily briefing for the day just ended. Every
 * section is built from the inputs only — no Date.now, no randomness,
 * no stored prose. Sections are severity-sorted (critical first).
 */
export function computeDailyBriefing(input: DailyBriefingInput): DailyBriefing {
  const events: BriefLine[] = [];
  const missing: BriefLine[] = [];
  const guidance: BriefLine[] = [];
  const day = Math.max(1, Math.trunc(input.day));

  // ---- (a) What happened since yesterday -------------------------
  const snap = input.snapshot;
  // Snapshot diff: completions / demolitions of the king's own
  // buildings. The baseline counts ONLY when it is this day's own
  // start (snap.day === day) — after an offline jump the stored
  // baseline is stale and the diff lines are skipped, never
  // attributed to the wrong day. A joined village becomes a house by
  // the engine, so its house is subtracted from the diff (it is
  // reported by name below).
  if (snap && snap.day === day) {
    const nowBuilt = countBuiltThemes(input.cubes);
    const themes = new Set<ThemeId>([
      ...Object.keys(snap.built),
      ...Object.keys(nowBuilt),
    ] as ThemeId[]);
    const joinedHouses = input.villagesJoined.length;
    for (const themeId of themes) {
      let delta = (nowBuilt[themeId] ?? 0) - (snap.built[themeId] ?? 0);
      // A joined village becomes a house by the engine: subtract its
      // houses from a POSITIVE house delta only, so the join is not
      // also reported as a build. A demolition (negative delta) is
      // never clamped — it is a real loss and must be reported.
      if (themeId === 'house' && delta > 0) {
        delta = Math.max(0, delta - joinedHouses);
      }
      if (delta > 0) {
        events.push({
          severity: 'positive',
          textAr:
            delta === 1
              ? `أضفت ${themeName(themeId)} إلى المملكة`
              : `أضفت إلى المملكة: ${themeName(themeId)} ${buildingsCountAr(delta)}`,
          action: { type: 'none' },
        });
      } else if (delta < 0) {
        events.push({
          severity: 'medium',
          textAr:
            delta === -1
              ? `أُزيل ${themeName(themeId)} من المملكة`
              : `أُزيل من المملكة: ${themeName(themeId)} ${buildingsCountAr(-delta)}`,
          // V3.1386: a removed buildable building prepares its
          // rebuild — never a medium loss line buttonless. Crown
          // landmarks (no build-dock category: palace, diamond
          // box, signal tower) cannot be rebuilt from the dock,
          // so they stay honestly buttonless; a locked building
          // is gated below with its opening level.
          action: THEMES[themeId]?.category
            ? { type: 'arm_theme', themeId }
            : { type: 'none' },
        });
      }
    }
    // V3.1508: exact silver delta when the snapshot carries the
    // silver remainder — a silver-only move is a real treasury
    // move and gets its line, named in gold and silver. Old
    // snapshots without silver keep the whole-gold truth only.
    if (typeof snap.treasurySilver === 'number') {
      const nowSilver = Math.floor(input.gold) * 100 +
        treasuryExactGold(0, input.treasurySilver) * 100;
      const deltaSilver = nowSilver - (snap.gold * 100 + snap.treasurySilver);
      if (deltaSilver !== 0) {
        events.push({
          severity: 'info',
          textAr: `الخزينة: ${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))} (${formatAdvisorBriefGoldAr(deltaSilver / 100)} عن أمس)`,
          action: { type: 'none' },
        });
      }
    } else {
      const goldDelta = Math.floor(input.gold) - snap.gold;
      if (goldDelta !== 0) {
        events.push({
          severity: 'info',
          textAr: `الخزينة: ${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))} (${formatAdvisorBriefGoldAr(goldDelta)} عن أمس)`,
          action: { type: 'none' },
        });
      }
    }
    const popDelta = Math.floor(input.population) - snap.population;
    if (popDelta !== 0) {
      events.push({
        severity: 'info',
        textAr: `السكان: ${citizensCountAr(Math.floor(input.population))} (${popDelta > 0 ? '+' : '-'}${citizensCountAr(Math.abs(popDelta))} عن أمس)`,
        action: { type: 'none' },
      });
    }
  }

  // Rollover population counts (the reconcile's own numbers).
  if (input.births > 0) {
    events.push({
      severity: 'positive',
      textAr:
        input.births === 1 ? 'وُلد طفل جديد في المملكة' : `وُلد ${childrenCountAr(input.births)} في المملكة`,
      action: { type: 'none' },
    });
  }
  if (input.arrivals > 0) {
    events.push({
      severity: 'positive',
      textAr:
        input.arrivals === 1
          ? 'وصل قادم جديد وانضم إلى المملكة'
          : `وصل ${newcomersCountAr(input.arrivals)} إلى المملكة`,
      action: { type: 'none' },
    });
  }
  if (input.emigrated > 0) {
    events.push({
      severity: 'high',
      textAr:
        input.emigrated === 1
          ? 'غادر مواطن واحد المملكة'
          : `غادر ${citizensCountAr(input.emigrated)} المملكة`,
      action: { type: 'open_kingdom' },
    });
  }
  for (const jv of input.villagesJoined) {
    events.push({
      severity: 'positive',
      textAr: `انضمت قرية ${jv.name} إلى مملكتك`,
      // V3.1404: jv.id is the joined village's own cube
      // (gameState joinedVillagesThisTick) — take the player
      // to the place the line names.
      action: { type: 'focus_cube', cubeId: jv.id },
    });
  }

  // Wages settled for this day (the settlement's own figures).
  if (input.wageWorkers > 0) {
    const unpaid = Math.max(0, input.wageDueGold - input.wagePaidGold);
    events.push({
      severity: unpaid > 0 ? 'high' : 'info',
      textAr:
        unpaid > 0
          ? `رواتب اليوم ${formatGoldAmountAr(input.wagePaidGold)}؛ متأخر ${formatGoldAmountAr(unpaid)}.`
          : `رواتب اليوم: دُفع ${formatGoldAmountAr(input.wagePaidGold)} لـ${workersObjectCountAr(input.wageWorkers)}`,
      // V3.1384: unpaid wages are the arrears the bank line
      // opens for (V3.1379) — never a high line buttonless.
      action: unpaid > 0 ? { type: 'open_bank' } : { type: 'none' },
    });
  } else if (input.monthPayrollWorkers > 0) {
    events.push({
      severity: 'info',
      textAr: `رواتب الشهر: دُفع ${formatGoldAmountAr(input.monthPayrollPaid)} لـ${workersObjectCountAr(input.monthPayrollWorkers)}`,
      action: { type: 'none' },
    });
  }

  // Ledger flows recorded for this day (payroll excluded — wages are
  // reported from the settlement above, never double-counted).
  {
    const dayEntries = ledgerEntriesForDay(input.ledger, day).filter(
      (e) => e.kind !== 'payroll' && e.kind !== 'payroll_due' &&
        e.kind !== 'payroll_tax' && e.kind !== 'payroll_grant' &&
        e.kind !== 'palace_funding'
    );
    const byLabel = new Map<string, { kind: LedgerKind; total: number; count: number }>();
    for (const e of dayEntries) {
      const key = e.labelAr;
      const slot = byLabel.get(key) ?? {
        kind: e.kind,
        total: 0,
        count: 0,
      };
      slot.total += e.amount;
      slot.count += 1;
      byLabel.set(key, slot);
    }
    const groups = [...byLabel.entries()].sort(
      (a, b) =>
        Math.abs(b[1].total) - Math.abs(a[1].total) ||
        (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)
    );
    for (const [label, g] of groups.slice(0, 3)) {
      events.push({
        severity: 'info',
        textAr:
          g.count === 1
            ? `${label}: ${formatAdvisorBriefGoldAr(g.total)}`
            : `${label}: ${formatAdvisorBriefGoldAr(g.total)} (${movementsCountAr(g.count)})`,
        action: ledgerKindAction(g.kind),
      });
    }
    if (groups.length > 3) {
      const rest = groups.slice(3);
      const restTotal = rest.reduce((s, [, g]) => s + g.total, 0);
      const restCount = rest.reduce((s, [, g]) => s + g.count, 0);
      events.push({
        severity: 'info',
        textAr: `${countedVerbAr(restCount, 'حركة أخرى', 'حركتان أخريان', 'حركات أخرى')}: ${formatAdvisorBriefGoldAr(restTotal)} (${movementsCountAr(restCount)})`,
        action: { type: 'none' },
      });
    }
  }

  // Price moves + scarcity: this rollover's own market-story entries
  // (stamped with the new day — they are the close of the day just
  // ended), quoted verbatim with their real numbers.
  {
    const moves = input.marketStory.filter(
      (e) =>
        e.day === day + 1 && (e.kind === 'price_move' || e.kind === 'scarcity')
    );
    for (const e of moves.slice(0, 2)) {
      events.push({
        severity: e.kind === 'scarcity' ? 'medium' : 'info',
        textAr: `${e.textAr}\n— راجع البورصة`,
        action: { type: 'open_bourse' },
      });
    }
  }

  // ---- (b) What he doesn't know / is missing (live state) --------
  const housingQueue = getHousingQueue(input.citizens, input.totalMonths, input.cubes);
  if (housingQueue.length >= 1) {
    const oldestWaiting = housingQueue.reduce(
      (m, q) => Math.max(m, q.waitingMonths),
      0
    );
    // V3.1371: a maintenance-stopped house is reopened first
    // (V3.1301), never replaced while families queue.
    const stoppedHouse = advisorHouseState(input.cubes).idleCubeId;
    missing.push({
      severity: housingQueue.length >= 5 ? 'high' : 'medium',
      textAr: stoppedHouse !== null
        ? `طابور إسكان: ${familiesCountAr(housingQueue.length)} — بيت واقف صيانة، ادفعها.`
        : oldestWaiting > 0
          ? `إسكان: ${familiesCountAr(housingQueue.length)}؛ أقدم انتظار ${monthsCountAr(oldestWaiting)}، ومفيش معاد مضمون للسكن.`
          : `طابور إسكان: ${familiesCountAr(housingQueue.length)} — ابنِ بيوتًا، بلا معاد مضمون`,
      action: stoppedHouse !== null
        ? { type: 'focus_cube', cubeId: stoppedHouse }
        : { type: 'arm_theme', themeId: 'house' },
    });
  }

  // Idle / blocked workplaces: chain buildings read the same status
  // the tick gate and the panels read (getChainBuildingStatus);
  // ordinary workplaces read the shared staffing truth
  // (computeStaffing). At most 3 named, then an overflow line.
  {
    const staffing = computeStaffing(
      input.cubes,
      input.population,
      input.citizens
    );
    const idle: BriefLine[] = [];
    for (const cube of input.cubes) {
      if (cube.owner !== 'player') continue;
      for (const slot of [0, 1] as const) {
        const themeId = slotTheme(cube, slot);
        if (!themeId) continue;
        // NOTE: isChainTheme is declared as `themeId is ThemeId`, so
        // its else-branch narrows themeId to never — keep a plain
        // ThemeId alias for the non-chain branch below.
        const tid: ThemeId = themeId;
        if (isChainTheme(themeId)) {
          const status = getChainBuildingStatus(
            input.cubes,
            input.chains,
            input.warehouse,
            cube.id,
            slot,
            staffing.staffedSlots,
            input.prices
          );
          if (!status || status.state === 'working') continue;
          // V3.858: newer chains have no blocker sentence — name
          // the building, then each condition its own short line
          // (joined, a glass furnace reached 12 words unnamed).
          const blocker = status.blockerAr
            ?? [`${themeName(themeId)} واقفة:`, ...status.conditionsAr].join('\n');
          const remedy = status.remedies[0];
          idle.push({
            severity:
              THEMES[themeId]?.category === 'food' ? 'high' : 'medium',
            // The line IS the engine's own blocker sentence (it names
            // the building and the cause); the remedy is the sentence's
            // own link, or a focus on the building when it names none.
            textAr: blocker,
            action: remedy
              ? remedy.action
              : { type: 'focus_cube', cubeId: cube.id },
          });
        } else {
          const workers = THEMES[tid]?.workers ?? 0;
          if (workers <= 0) continue;
          if (staffing.staffedSlots.has(makeSlotKey(cube.id, slot))) continue;
          const name = themeName(tid);
          // V3.1412: a partial crew is seated and paid (V3.422)
          // while production waits for the full crew — «بلا
          // عمال — لا أحد يعمل» denied the workers already
          // there. Count the real short crew instead.
          const partial = staffing.partialSlots?.get(
            makeSlotKey(cube.id, slot)) ?? 0;
          idle.push({
            severity:
              THEMES[tid]?.category === 'food' ? 'high' : 'medium',
            // V3.604: staffing excludes degraded buildings, so a
            // maintenance-stopped workplace reached this branch and
            // was blamed on missing workers. Name the real cause,
            // like the chain branch's degraded precedence.
            textAr: cube.degraded
              ? `${name} واقفة صيانة — ادفع صيانتها ترجع تشتغل`
              : partial > 0
                ? `${name} طاقمه ناقص: ${workersCountAr(partial)} من ${workersObjectCountAr(workers)}.\nزوّد عاملًا.`
                : `${name} بلا عمال — لا أحد يعمل فيها اليوم`,
            action: { type: 'focus_cube', cubeId: cube.id },
          });
        }
      }
    }
    // V3.692 (Instinct V3.687): identical warnings repeated per
    // building (bakery no-flour x3) and crowded distinct causes
    // out of the cap. Group verbatim lines with a named repeat
    // count (V3.1893); the overflow counts hidden places, not
    // hidden groups.
    const groupedIdle = groupBriefLines(idle);
    for (const g of groupedIdle.slice(0, 3)) missing.push(g.line);
    const hiddenPlaces = groupedIdle
      .slice(3)
      .reduce((sum, g) => sum + g.count, 0);
    if (hiddenPlaces > 0) {
      missing.push({
        severity: 'medium',
        textAr: `و${stoppedPlacesCountAr(hiddenPlaces)}.`,
        action: { type: 'open_kingdom' },
      });
    }
  }

  // Food & water — the founding lessons, day-true from the warehouse.
  const foodSourceStateNow = foodSourceState(
    input.cubes,
    input.population,
    input.citizens
  );
  const foodSource = foodSourceStateNow.working;
  const daysLeft = advisorFoodDaysLeft(input.warehouse, input.population, input.citizens, input.chains?.stores, input.cubes);
  if (!foodSource) {
    missing.push({
      severity: daysLeft <= 3 ? 'critical' : 'high',
      textAr: foodSourceStateNow.degraded
        ? `مصدر طعام متوقف صيانة؛ المخزون ${daysCountAr(daysLeft)}.\nمخزون أسرة ما بيغذي غيرها.`
        : foodSourceStateNow.partialCrew > 0
          ? `مصدر طعام طاقمه ناقص: ${workersCountAr(foodSourceStateNow.partialCrew)} من ${workersObjectCountAr(foodSourceStateNow.neededCrew)}.\nالمخزون ${daysCountAr(daysLeft)}، مخزون أسرة ما بيغذي غيرها.`
          : foodSourceStateNow.exists
            ? `مصدر طعام بلا عمال؛ المخزون ${daysCountAr(daysLeft)}.\nمخزون أسرة ما بيغذي غيرها.`
            : `لا مصدر طعام؛ المخزون ${daysCountAr(daysLeft)} — ابنِ مزرعة.\nمخزون أسرة ما بيغذي غيرها.`,
      action: foodSourceStateNow.degraded && foodSourceStateNow.idleCubeId !== null
        ? { type: 'focus_cube', cubeId: foodSourceStateNow.idleCubeId }
        : foodSourceStateNow.exists
          ? { type: 'open_office', tab: 'labor' }
          : { type: 'arm_theme', themeId: 'farm' },
    });
  } else if (daysLeft <= 3) {
    // V3.1389: low food days never arm a new farm beside a
    // stopped food source — same law as the first step
    // (V3.1305): the stopped source is named and opened first,
    // a new farm is armed only when none stands stopped.
    const stoppedFood = foodSourceStateNow.stoppedCubeId;
    missing.push({
      severity: 'high',
      textAr: stoppedFood !== null
        ? `الطعام يكفي ${daysCountAr(daysLeft)} — مصدر واقف صيانة، ادفعها.\nمخزون أسرة ما بيغذي غيرها.`
        : `الطعام يكفي ${daysCountAr(daysLeft)} — ابنِ مزرعة.\nمخزون أسرة ما بيغذي غيرها.`,
      action: stoppedFood !== null
        ? { type: 'focus_cube', cubeId: stoppedFood }
        : { type: 'arm_theme', themeId: 'farm' },
    });
  }
  const hasWell = advisorHasWorkingWell(input.cubes);
  if (!hasWell) {
    const waterDays = computeWaterDaysOfSupply(
      input.warehouse,
      input.cubes,
      input.population
    );
    // V3.1352/V3.1370: plenty stored but no working well — the
    // water is locked and thirst is real; a stopped well is
    // named and opened, not replaced.
    const waterLine = advisorWaterSummaryLine(input.cubes, waterDays);
    if (waterLine) {
      missing.push({
        severity: waterDays < 2 ? 'critical' : 'high',
        ...waterLine,
      });
    }
  }

  if (input.pendingArrivals > 0) {
    // V3.1371: same stopped-house law as the queue line above.
    const stoppedHouse = advisorHouseState(input.cubes).idleCubeId;
    missing.push({
      severity: 'medium',
      textAr: stoppedHouse !== null
        ? `${newcomersWaitingCountAr(input.pendingArrivals)} — بيت واقف صيانة، ادفعها.`
        : `${newcomersWaitingCountAr(input.pendingArrivals)} بيوتًا، ومفيش معاد مضمون.`,
      action: stoppedHouse !== null
        ? { type: 'focus_cube', cubeId: stoppedHouse }
        : { type: 'arm_theme', themeId: 'house' },
    });
  }

  const cvs = getActiveCVs(input.citizens, input.totalMonths, input.cubes);
  if (cvs.length > 0) {
    missing.push({
      severity: 'medium',
      textAr: `${resumesWaitingCountAr(cvs.length)} عملاً — راجع مكتب العمل`,
      action: { type: 'open_office', tab: 'labor' },
    });
  }

  if (input.hungerFlag) {
    // V3.1388: hunger never arms a new farm beside a stopped or
    // workerless food source — same law as the founding line
    // above: stopped source is named and opened, workerless
    // source sends the king to labor, farm armed only when no
    // food source stands at all.
    const stoppedFood = foodSourceStateNow.stoppedCubeId;
    missing.push({
      severity: 'critical',
      textAr: stoppedFood !== null
        ? 'الشعب جائع اليوم — مصدر واقف صيانة، ادفعها'
        : !foodSource && foodSourceStateNow.partialCrew > 0
          ? `الشعب جائع اليوم — مصدر طعام طاقمه ناقص:\n${workersCountAr(foodSourceStateNow.partialCrew)} من ${workersObjectCountAr(foodSourceStateNow.neededCrew)}`
          : !foodSource && foodSourceStateNow.exists
            ? 'الشعب جائع اليوم — مصدر طعام بلا عمال'
            : 'الشعب جائع اليوم — المخزون لم يكفِ الجميع — ابنِ مزرعة',
      action: stoppedFood !== null
        ? { type: 'focus_cube', cubeId: stoppedFood }
        : !foodSource && foodSourceStateNow.exists
          ? { type: 'open_office', tab: 'labor' }
          : { type: 'arm_theme', themeId: 'farm' },
    });
  }

  // Needs scores (current-state, computed here from the finished day
  // so the briefing never reads yesterday's scores).
  {
    const mood = computeTaxMoodDelta(
      input.taxPolicy,
      input.citizenWealth,
      input.population
    );
    const needs = computeNeedsAndSatisfaction(
      input.cubes,
      input.warehouse,
      input.population,
      input.hungerFlag,
      mood,
      input.citizens,
      input.totalMonths
    ).needs;
    if (foodSource && needs.food < 50) {
      // V3.1390: low food score never arms a new farm beside a
      // stopped food source — same law as the first step and
      // the low-food-days line (V3.1305/V3.1389): the stopped
      // source is named and opened first.
      const stoppedFood = foodSourceStateNow.stoppedCubeId;
      missing.push({
        severity: 'high',
        textAr: stoppedFood !== null
          ? `الغذاء قليل (درجته ${needs.food} من 100) — مصدر واقف صيانة، ادفعها`
          : `الغذاء لا يكفي حالياً (درجته ${needs.food} من 100) — ابنِ مزرعة`,
        action: stoppedFood !== null
          ? { type: 'focus_cube', cubeId: stoppedFood }
          : { type: 'arm_theme', themeId: 'farm' },
      });
    }
    if (hasWell && needs.water < 50) {
      // V3.1391: low water score never arms a new well beside
      // a stopped well — same law as the first step and the
      // water summary line (V3.1304/V3.1370): the stopped
      // well is named and opened first.
      const stoppedWell = advisorWellState(input.cubes).idleCubeId;
      missing.push({
        severity: 'high',
        textAr: stoppedWell !== null
          ? `الماء قليل (درجته ${needs.water} من 100) — البئر واقف صيانة، ادفعها`
          : `الماء شحيح حالياً (درجته ${needs.water} من 100) — ابنِ بئراً`,
        action: stoppedWell !== null
          ? { type: 'focus_cube', cubeId: stoppedWell }
          : { type: 'arm_theme', themeId: 'well' },
      });
    }
  }

  // Unburied dead (the standing count — no cemetery, no dignity).
  {
    const unburied = input.graves
      ? advisorUnburiedCount(input.graves)
      : (input.lastMonthStats.unburiedGraves ?? 0);
    if (unburied > 10) {
      if (cemeteryLacksSpace(input.cubes, input.graves ?? Array.from({ length: unburied }, () => ({ cubeId: null })))) {
        // V3.1373: same stopped-cemetery law as the monthly line.
        const stoppedCemetery = advisorCemeteryState(input.cubes).idleCubeId;
        missing.push({
          severity: 'high',
          textAr: stoppedCemetery !== null
            ? `${gravesCountAr(unburied)} بلا دفن — المقبرة واقفة صيانة، ادفعها.`
            : unburied > 30
              ? `${gravesCountAr(unburied)} بلا دفن — ابنِ مقبرة.`
              : `${gravesCountAr(unburied)} بلا دفن حالياً — ابنِ مقبرة تليق بموتى المملكة`,
          action: stoppedCemetery !== null
            ? { type: 'focus_cube', cubeId: stoppedCemetery }
            : { type: 'arm_theme', themeId: 'cemetery' },
        });
      }
    }
  }

  // V3.250: gate the daily missing lines through the SAME unified
  // availability check as the monthly briefing, before guidance
  // derives its top priority — a locked building keeps its real
  // cause and lock reason, never a current build instruction.
  const gatedMissing = gateLockedAdviceLines(missing, input.playerLevel ?? 1);

  // ---- (c) Guidance — top priority + standing warnings -----------
  // Top priority: the most severe missing item that can actually
  // be acted on now, named as an action.
  const sortedMissing = [...gatedMissing].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
  );
  const topMissing = sortedMissing.find((l) => l.action.type !== 'none');
  if (topMissing && topMissing.action.type !== 'none') {
    const label = remedyLabelForAction(topMissing.action);
    if (label.length > 0) {
      guidance.push({
        severity: topMissing.severity,
        textAr: `أولويتك اليوم: ${label}`,
        action: topMissing.action,
      });
    }
  }

  const activeLoan = input.bankLoans.find((l) => l.status === 'active') ?? null;
  // V3.1509: exact arrears pool — silver-only arrears speak here
  // too, and the satisfaction deduction is gradual.
  if (arrearsPoolSilver(input.arrears, input.arrearsSilver) > 0) {
    guidance.push({
      severity: 'critical',
      textAr: `متأخرات رواتب مجمعة ${arrearsAmountAr(input.arrears, input.arrearsSilver)} لسه ما اتدفعتش\nبتخصم من الرضا بالتدريج، وبتتسوى مع الرواتب.`,
      // V3.1379: same bank remedy as the monthly line and the
      // first step (V3.1297).
      action: { type: 'open_bank' },
    });
  }
  if (activeLoan && activeLoan.missedCount >= 2) {
    guidance.push({
      severity: 'critical',
      textAr: 'قسطان متعثران — الحجز بعد شهر واحد',
      action: { type: 'open_bank' },
    });
  }
  if (input.salaryMode) {
    const projected = computeMonthlyPayroll(
      input.cubes,
      input.population,
      input.salaryMode,
      input.minimumWageGold ?? 0,
      input.wagePressure
    );
    const available = advisorPayrollAvailable(input);
    if (projected.workers > 0 && projected.due > available / 4) {
      guidance.push({
        severity: 'high',
        textAr: `رواتب قادمة ${formatGoldAmountAr(projected.due)} لـ${workersObjectCountAr(projected.workers)}؛ مواردك ${advisorAvailableAr(available)}.`,
        // V3.1381: same bank remedy as the monthly line.
        action: { type: 'open_bank' },
      });
    }
  }
  const istisna = input.constructionIstisna;
  if (istisna) {
    if (istisna.status === 'frozen') {
      guidance.push({
        severity: 'critical',
        textAr: `استصناع مجمّد: باقي ${formatGoldAmountAr(istisnaOutstanding(istisna))}،\nمؤجل ${formatGoldAmountAr(istisna.deferredDue)}.`,
        action: { type: 'open_bank' },
      });
    } else if (istisna.status === 'active' && istisna.deferredDue > 0) {
      guidance.push({
        severity: 'high',
        textAr: `أقساط مؤجلة ${formatGoldAmountAr(istisna.deferredDue)} من\n${formatGoldAmountAr(istisna.repayable)}؛ لا زيادة.`,
        action: { type: 'open_bank' },
      });
    }
  }
  if (input.inflationIndex > 130) {
    guidance.push({
      severity: 'high',
      textAr: `الغلاء ${pointsCountAr(input.inflationIndex)} — الأسعار تلتهم المرتبات — راجع البورصة`,
      action: { type: 'open_bourse' },
    });
  }
  const bankNetWorth = computePeoplesBankNetWorth(
    input.peoplesBank,
    input.cubes,
    input.prices,
    input.totalMonths
  );
  if (bankNetWorth > 2 * input.gold) {
    guidance.push({
      severity: 'medium',
      textAr: bankNetWorthLineAr(bankNetWorth, input.gold),
      action: { type: 'open_bank' },
    });
  }
  {
    const crownUpkeep = crownUpkeepDue(
      input.cubes,
      input.population,
      input.totalMonths
    );
    // V3.1623: exact wallets — raw silver invented/hid gold.
    const available = treasuryExactGold(input.gold, input.treasurySilver) +
      treasuryExactGold(input.palaceGold, input.palaceSilver);
    if (crownUpkeep > available) {
      guidance.push({
        severity: 'high',
        textAr: `صيانة قادمة ${formatGoldAmountAr(crownUpkeep)}؛ المتاح ${advisorAvailableAr(available)}.`,
        // V3.1380: same palace remedy as the monthly line.
        action: advisorPalaceAction(input.cubes),
      });
    }
  }
  if (input.gold > 3000 && !activeLoan) {
    guidance.push({
      severity: 'positive',
      textAr: `الخزينة ممتلئة (${formatGoldAmountAr(treasuryExactGold(input.gold, input.treasurySilver))}) سعر الأرض بالمسافة، مش بالوقت`,
      action: { type: 'none' },
    });
  }
  const dailySatisfactionCause = satisfactionCauseLine({
    satisfaction: input.satisfaction,
    needs: input.needs,
    cubes: input.cubes,
    citizens: input.citizens,
    totalMonths: input.totalMonths,
    arrears: input.arrears,
    arrearsSilver: input.arrearsSilver,
    population: input.population,
    hungerFlag: input.hungerFlag,
    constructionIstisna: input.constructionIstisna,
    level: input.playerLevel ?? 1,
  });
  if (dailySatisfactionCause) guidance.push(dailySatisfactionCause);
  if (input.satisfaction >= 75) {
    guidance.push({
      severity: 'positive',
      textAr: `الشعب راضٍ (${input.satisfaction} من 100) — ظروف مثالية للنمو والتوسع`,
      action: { type: 'none' },
    });
  }

  const sortLines = (lines: BriefLine[]) =>
    lines.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return {
    day,
    read: false,
    events: sortLines(gateLockedAdviceLines(events, input.playerLevel ?? 1)),
    missing: sortLines(gatedMissing),
    guidance: sortLines(gateLockedAdviceLines(guidance, input.playerLevel ?? 1)),
  };
}

/**
 * A missed day's briefing — derived at READ time from the persisted
 * records only (ledger + market story). It never invents: the
 * sections it cannot source (missing / guidance need live state from
 * that day, which no record keeps) stay empty, and a day with no
 * recorded event at all reports honestly that nothing was sourced.
 * The result is never stored — it is recomputed from the same records
 * every time, so it can never drift from them.
 */
export function deriveDailyBriefingFromRecords(input: {
  day: number;
  ledger: LedgerEntry[];
  marketStory: MarketStoryEntry[];
  // V3.257: same level the daily/monthly briefings read. Absent
  // means level 1, so a locked bourse is never advised by default.
  playerLevel?: number;
}): DailyBriefing {
  const day = Math.max(1, Math.trunc(input.day));
  const events: BriefLine[] = [];

  const dayEntries = ledgerEntriesForDay(input.ledger, day);
  const byLabel = new Map<string, { kind: LedgerKind; total: number; count: number }>();
  for (const e of dayEntries) {
    // A daily-wage label names the SETTLEMENT day (the new day the
    // rollover wrote it on), not the day being reported — printing it
    // verbatim under a missed day's report would mislead the king
    // about which day the wages belong to. Group those under the plain
    // «رواتب يومية»; every other label (including the palace valve's
    // own) is quoted verbatim.
    const label =
      e.kind === 'payroll' && parseDailyWageDayOfMonth(e.labelAr) !== null
        ? 'رواتب يومية'
        : e.labelAr;
    const slot = byLabel.get(label) ?? { kind: e.kind, total: 0, count: 0 };
    slot.total += e.amount;
    slot.count += 1;
    byLabel.set(label, slot);
  }
  const groups = [...byLabel.entries()].sort(
    (a, b) =>
      Math.abs(b[1].total) - Math.abs(a[1].total) ||
      (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)
  );
  for (const [label, g] of groups.slice(0, 3)) {
    events.push({
      severity: 'info',
      textAr:
        g.count === 1
          ? `${label}: ${formatAdvisorBriefGoldAr(g.total)}`
          : `${label}: ${formatAdvisorBriefGoldAr(g.total)} (${movementsCountAr(g.count)})`,
      action: ledgerKindAction(g.kind),
    });
  }
  if (groups.length > 3) {
    const rest = groups.slice(3);
    const restTotal = rest.reduce((s, [, g]) => s + g.total, 0);
    const restCount = rest.reduce((s, [, g]) => s + g.count, 0);
    events.push({
      severity: 'info',
      textAr: `${countedVerbAr(restCount, 'حركة أخرى', 'حركتان أخريان', 'حركات أخرى')}: ${formatAdvisorBriefGoldAr(restTotal)} (${movementsCountAr(restCount)}).`,
      action: { type: 'none' },
    });
  }

  const moves = input.marketStory.filter(
    (e) =>
      e.day === day + 1 && (e.kind === 'price_move' || e.kind === 'scarcity')
  );
  for (const e of moves.slice(0, 2)) {
    events.push({
      severity: e.kind === 'scarcity' ? 'medium' : 'info',
      textAr: `${e.textAr}\n— راجع البورصة`,
      action: { type: 'open_bourse' },
    });
  }

  const gatedEvents = gateLockedAdviceLines(events, input.playerLevel ?? 1);
  gatedEvents.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return { day, read: true, events: gatedEvents, missing: [], guidance: [] };
}

// ---- Hydrate sanitizers (pre-secretary saves have none of this) ----

function isBriefLine(raw: unknown): raw is BriefLine {
  if (typeof raw !== 'object' || raw === null) return false;
  const r = raw as Record<string, unknown>;
  if (!['critical', 'high', 'medium', 'positive', 'info'].includes(r.severity as string)) return false;
  if (typeof r.textAr !== 'string' || r.textAr.length === 0) return false;
  if (typeof r.action !== 'object' || r.action === null) return false;
  const a = r.action as Record<string, unknown>;
  if (typeof a.type !== 'string') return false;
  // The stored line keeps exactly {severity, textAr, action} — the
  // same soak-guard shape as the monthly briefing.
  const keys = Object.keys(r).sort();
  return keys.length === 3 && keys[0] === 'action' && keys[1] === 'severity' && keys[2] === 'textAr';
}

/**
 * V3.692: collapse verbatim-identical briefing lines into one.
 * V3.1893: name the repeat count on its own short line instead
 * of gluing a bare multiplier to the first word. First
 * occurrence keeps its action/severity/order.
 */
function groupBriefLines(
  lines: BriefLine[]
): Array<{ line: BriefLine; count: number }> {
  const groups: Array<{ line: BriefLine; count: number }> = [];
  const byKey = new Map<string, { line: BriefLine; count: number }>();
  for (const line of lines) {
    const key = `${line.severity}|${line.textAr}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const group = { line: { ...line }, count: 1 };
    byKey.set(key, group);
    groups.push(group);
  }
  for (const g of groups) {
    if (g.count > 1) {
      g.line = {
        ...g.line,
        textAr: `${g.line.textAr}\nتكرر ${timesObjectCountAr(g.count)}.`,
      };
    }
  }
  return groups;
}

function sanitizeBriefLines(raw: unknown): BriefLine[] {
  if (!Array.isArray(raw)) return [];
  const out: BriefLine[] = [];
  for (const l of raw) {
    if (isBriefLine(l)) out.push({ severity: l.severity, textAr: l.textAr, action: l.action });
    if (out.length >= 40) break;
  }
  // V3.692: stored briefings from before grouping repeat the same
  // warning per building — collapse them on hydrate too.
  return groupBriefLines(out).map((g) => g.line);
}

export function sanitizeDailyBriefingsOnHydrate(
  raw: DailyBriefing[] | undefined
): DailyBriefing[] {
  if (!Array.isArray(raw)) return [];
  const out: DailyBriefing[] = [];
  for (const b of raw) {
    if (typeof b !== 'object' || b === null) continue;
    const day = Math.trunc((b as DailyBriefing).day);
    if (!Number.isFinite(day) || day < 1) continue;
    out.push({
      day,
      read: (b as DailyBriefing).read === true,
      events: sanitizeBriefLines((b as DailyBriefing).events),
      missing: sanitizeBriefLines((b as DailyBriefing).missing),
      guidance: sanitizeBriefLines((b as DailyBriefing).guidance),
    });
    if (out.length >= DAILY_BRIEFING_CAP) break;
  }
  // Oldest first (the tick appends in day order and caps the same way).
  out.sort((a, b) => a.day - b.day);
  return out;
}

export function sanitizeAdvisorDaySnapshotOnHydrate(
  raw: AdvisorDaySnapshot | undefined
): AdvisorDaySnapshot | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as AdvisorDaySnapshot;
  if (!Number.isFinite(r.day) || r.day < 1) return undefined;
  if (!Number.isFinite(r.gold) || !Number.isFinite(r.population)) return undefined;
  if (typeof r.built !== 'object' || r.built === null) return undefined;
  const built: Partial<Record<ThemeId, number>> = {};
  for (const [k, v] of Object.entries(r.built)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      built[k as ThemeId] = Math.floor(v);
    }
  }
  return {
    day: Math.trunc(r.day),
    gold: Math.max(0, Math.floor(r.gold)),
    ...(typeof r.treasurySilver === 'number' &&
    Number.isFinite(r.treasurySilver)
      ? {
          treasurySilver: Math.min(
            99.5,
            Math.max(0, Math.round(r.treasurySilver * 2) / 2)
          ),
        }
      : {}),
    population: Math.max(0, Math.floor(r.population)),
    built,
  };
}
