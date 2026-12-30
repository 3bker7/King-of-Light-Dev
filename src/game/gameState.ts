import { tutorialStepById } from './tutorial';
import { landDisplayNameAr } from './landName'; // owner 12:16: land named by use/owner, never land+number
import { citizensHiredCountAr, familiesHousedCountAr, landsObjectCountAr, monthsCountAr, otherLandsObjectCountAr, pointsCountAr, pointsObjectCountAr, travelersCountAr, unitsCountAr, unitsObjectCountAr, workersPaidCountAr } from './countNounAr';
import {
  createEmptyTradeVolumes,
  createInitialPrices,
  createInitialWarehouse,
  GRID_SIZE,
  FOOD_PER_PERSON_PER_DAY,
  getStorageHeadroom,
  LEVEL_1_FOOD_TARGET,
  LEVEL_1_SATISFACTION_TARGET,
  LEVEL_2_CUBES_TARGET,
  LEVEL_2_GOLD_TARGET,
  LEVEL_2_POPULATION_TARGET,
  MAX_CLOUD_CLAIM_PER_COLLECT,
  MAX_PLAUSIBLE_TOTAL_MONTHS,
  VALVE_CONSTRUCTION_MONTHLY_CAP,
  MAX_VISA_ARRIVALS_PER_ACTION,
  MAX_WAREHOUSE_STOCK,
  MONTH_DAYS,
  OBJECTIVE_REWARDS,
  SEEDED_ROCKY_COORDS,
  SEEDED_VILLAGE_COORDS,
  START_OWNED_MIN_COL,
  START_OWNED_MIN_ROW,
  STARTING_CROPS,
  STARTING_DAY,
  STARTING_GOLD,
  STARTING_HOUSES_COL,
  STARTING_HOUSES_ROW,
  STARTING_PALACE_COL,
  STARTING_PALACE_ROW,
  STARTING_POPULATION,
  STARTING_REPUTATION,
  STARTING_SHOP_COL,
  STARTING_SHOP_ROW,
  STARTING_MOSQUE_COL,
  STARTING_MOSQUE_ROW,
  STARTING_SIGNAL_COL,
  STARTING_SIGNAL_ROW,
  STARTING_FARM_COL,
  STARTING_FARM_ROW,
  STARTING_FOOD_SHOP_COL,
  STARTING_FOOD_SHOP_ROW,
  STARTING_FOUNDING_HOUSES2_COL,
  STARTING_FOUNDING_HOUSES2_ROW,
  STARTING_WELL_COL,
  STARTING_WELL_ROW,
  STARTING_WHEAT_FARM_COL,
  STARTING_WHEAT_FARM_ROW,
  STARTING_MILL_COL,
  STARTING_MILL_ROW,
  GENESIS_MINIMUM_WAGE_GOLD,
  ISTISNA_COLLATERAL_ID,
  MINIMUM_WAGE_DECREE_MAX,
  MINIMUM_WAGE_DECREE_MIN,
  SALARY_SWITCH_LOCK_MONTHS,
  STARTING_WATER,
  THEMES,
  TOTAL_CUBES,
  VILLAGE_JOIN_MIN_REPUTATION,
  VILLAGE_JOIN_REQUIRED_DAYS,
  VILLAGE_NAMES,
} from './constants';
import { sanitizeInvestmentContractsOnHydrate } from './investmentFinance';
import { BRIDGE_DEFS, bridgeAtCell, bridgeCells, bridgeStructures, sanitizeBridges, validateBridge, type BridgeKind } from './bridges';
import {
  advisorFoodDaysLeft,
  appendOrMergeFaxes,
  computeDailyBriefing,
  sanitizeAdvisorDaySnapshotOnHydrate,
  sanitizeDailyBriefingsOnHydrate,
  sanitizeOfficeFaxesOnHydrate,
  takeAdvisorDaySnapshot,
} from './advisor';
import {
  sanitizeArrivalCampOnHydrate,
  syncArrivalCamp,
} from './arrivalCamp';
import {
  BANK_START_GOLD,
  PALACE_START_GOLD,
  TRUST_START,
  bankLoanMigrationRefundDue,
  executeBuybackCube,
  executeRepayLoanFull,
  executeTakeLoan,
  sanitizeBankCubesOnHydrate,
  sanitizeBankLoansOnHydrate,
  sanitizePeoplesBankOnHydrate,
} from './bank';
import {
  applyConstructionFunding,
  createConstructionIstisna,
  describeFundingSourcesAr,
  executeActivateIstisna,
  executeRepayIstisnaFull,
  istisnaOverdue,
  planConstructionFunding,
  sanitizeConstructionIstisnaOnHydrate,
} from './construction';
import { derivedBuildCost } from './pricing';
import {
  capPopulationForHydrate,
  cleanAbsenceShield,
  cleanAmount,
  cleanClaimInstant,
  CLAIM_CLOCK_SKEW_MS,
  cleanCounter,
  cleanDayAndMonths,
  cleanDiamondCredit,
  cleanPromoInstant,
  cleanStock,
  cleanWarnMonth,
  cleanSignedAmount,
  cleanVillagesJoined,
  sanitizePricesOnHydrate,
  sanitizeAppliedReceiptIdsOnHydrate,
  sanitizeClaimedGrantIdsOnHydrate,
  sanitizeHotelGuestsOnHydrate,
  sanitizePromoSkinGrantsOnHydrate,
  sanitizeReservedOnHydrate,
  sanitizeTradeVolumesOnHydrate,
  sanitizeWarehouseOnHydrate,
} from './cleanAmounts';
import { verifySaveIntegrity } from './saveIntegrity';
import {
  advanceClock,
  CLOCK_CONSTANTS,
  createInitialClock,
  sanitizeClockOnHydrate,
} from './clock';
import {
  ageYears,
  buildSeededFoundingSpecs,
  countHouseUnitsByCube,
  standingHomeCubeIdByCitizenId,
  generateInitialCitizens,
  reconcileCitizens,
  reseedPoliceRecordSeq,
  sanitizeCitizensOnHydrate,
  sumCitizenWealth,
} from './citizens';
import { recordRoyalAct } from './royalMemory';
import {
  addCitizenMemory,
  computeKingdomCulturePressure,
} from './personality';
import {
  getGrossPayrollBase,
  logDecree,
  sanitizeDecreesOnHydrate,
} from './decrees';
import {
  computeBourseCoverDays,
  computeInflationIndex,
  executeTrade,
  getEffectiveBuyPrice,
  pushBourseDayHistory,
  pushBourseSoldHistory,
  rolloverBoursePrices,
  sanitizeBourseHistoryOnHydrate,
  sanitizeCoverDaysOnHydrate,
} from './economy';
import { applyInstantTrades, netInstantTrades } from './liveBourse';
import { sanitizeMaterialLedgerOnHydrate } from './materialChains';
import { reconcileMaterialLedger } from './inventoryAuthority';
import { recordBourseReceipts } from './houses';
import {
  appendMarketStory,
  buildPriceMoveEntries,
  buildScarcityEntries,
  sanitizeMarketStoryOnHydrate,
} from './marketStory';
import { runDailySolvencyPass } from './insolvency';
import {
  appendGoldLedgerEntry,
  createOpeningEndowmentLedger,
  syncGoldLedgerCounter,
  reseedGoldLedgerCounter,
  transferGold,
  transferSilverExact,
  trimLedgerEntries,
} from './goldLedger';
import { runMonthlyProcessor } from './monthlyProcessor';
import { createWorldDemandState, sanitizeWorldDemandState } from './worldDemand';
import { createWageIndexState, sanitizeWageIndexState } from './wageIndex';
import { createKingdomPathState, recordKingdomPathDecision, sanitizeKingdomPathState } from './pathMemory';
import { sanitizeDefectionBookOnHydrate } from './defection';
import { advanceEconomyShadow, sanitizeEconomyShadow } from './economyRuntime';
import { LEVEL_1_PREREQS } from './objectiveDisplay';
import {
  createPersonalGoalState,
  grantGoalXp,
  landExpansionXp,
  mainObjectiveLevelFromState,
  personalGoalChoices,
  personalGoalMetric,
  personalGoalProgressAr,
  personalGoalXp,
  sanitizePersonalGoalState,
} from './personalGoals';
import { runDailyLaborMatching } from './dailyMatching';
import { countWorkingCitizens, workingCitizenIds } from './workerCounts';
import { computeCitizenMood } from './decisions';
import { runHousingOffice } from './housingOffice';
import {
  creditLevel2Grant,
  ensureLevel2Grant,
  LEVEL2_GRANT_AMOUNT,
  sanitizeLevel2GrantOnHydrate,
  sanitizeSystemNoticesOnHydrate,
} from './level2Grant';
import {
  migrateMinimumWageGold,
  sanitizeSalarySystemOnHydrate,
} from './payroll';
import {
  settleDailyWageDay,
  sweepExitedCitizenSilver,
} from './wageSettlement';
import { creditCitizenSilver, formatGoldAmountAr, formatSilverAr, purseAdd, roundToCopperStep, SILVER_PER_GOLD } from './silver';
import {
  accruePlayTick,
  applyWageLevy,
  createKingsCoinState,
  formatCoinsAr,
  sanitizeKingsCoinOnHydrate,
  signPlayAction,
  spendCoins,
} from './kingsCoin';
import { recordLevyLine } from './scenarioFund';
import { ALLIANCE_GOAL_XP, claimOpenGoalReward, createOpenGoalsState, openGoalPeriodKeys, recordOpenGoalEvent, sanitizeOpenGoalsOnHydrate, xpForClaimedGoal, type OpenGoalEvent } from './openGoals';
import {
  createScenarioState,
  countHomelessResidents,
  observeScenarioDay,
  sanitizeScenarioStateOnHydrate,
} from './scenarioMissions';
import {
  acceptShareOffer,
  cancelShareOffer,
  createShareOffer,
  cubeHasResidenceRight,
  sanitizeAssetSharesOnHydrate,
  sanitizeResidenceRight,
  sanitizeShareOffersOnHydrate,
  type ShareTradingSlice,
} from './assetShares';
import {
  sanitizeCultureOnHydrate,
  sanitizeDecisionLogOnHydrate,
} from './priors';
import { sanitizeMizanSnapshotsOnHydrate } from './mizanDetectors';
import {
  genesisWagePressure,
  sanitizeWagePressureOnHydrate,
} from './wagePressure';
import {
  appendDepartureRecords,
  buildDepartureRecord,
  sanitizeDepartureRecordOnHydrate,
  sanitizeEternalRecordOnHydrate,
  sanitizePalaceOfPeopleOnHydrate,
} from './mortality';
import { aggregateDailyFood, appendNeedHistory7, reachableFoodTotal } from './needs';
import {
  recordPopulationCauses,
  repairHouseholdLinksOnHydrate,
  sanitizePopulationLedgerOnHydrate,
} from './family';
import {
  createEmptyHealthState,
  healthAfterBuildingDemolish,
  sanitizeHealthStateOnHydrate,
} from './health';
import {
  sanitizeCemeteryOnHydrate,
  sanitizeEstatesOnHydrate,
  sanitizeTrustsOnHydrate,
  sanitizeTrustsSilverOnHydrate,
  shareManagerScore,
} from './inheritance';
import {
  applyArrearsPenalty,
  computeNeedsAndSatisfaction,
  computeWaterDaysOfSupply,
  getPantryFoodTotal,
  getTotalFood,
  hasRealWaterSource,
  processDayRolloverPeople,
} from './people';
import {
  appendPrayerLog,
  detectPrayerCrossing,
  getStaffedMosqueCubes,
  PRAYER_BUFF_DURATION_MINUTES,
  PRAYER_SESSION_MAX_MINUTES,
  sanitizeActivePrayerOnHydrate,
  sanitizeLastPrayerTriggerKeyOnHydrate,
  sanitizePrayerBonusPoolOnHydrate,
  sanitizePrayerLogOnHydrate,
  selectPrayerAttendees,
  totalGameMinutes,
} from './prayer';
import {
  cleanupEmigratedPrivateOwners,
  runPrivatePayroll,
  reseedPrivateAdSeq,
  syncPrivateAds,
} from './privateJobs';
import {
  processPrivateConstruction,
  resolveLandRequest,
  sanitizePrivateLandOnHydrate,
  sanitizeProjectTaxStatements,
} from './privateLand';
import {
  acceptSupplyOffer, deliverSupplyContract, sanitizeSupplyContractsOnHydrate,
  settleSupplyContract,
} from './supplyContracts';
import {
  cancelMaterialRequest, publishMaterialRequest,
  rematchOpenMaterialRequests, sanitizeMaterialRequestsOnHydrate,
} from './materialRequests';
import {
  activateNaturalFeatureOnPurchase,
  advanceProductionTick,
  BULK_BUY_MAX_CUBES,
  checkMaterialCosts,
  computeStaffing,
  getCubePurchasePrice,
  getLandEquivalentPrice,
  seedNaturalFeatures,
  isAdjacentToOwned,
  isPurchasableNeutralCube,
  makeSlotKey,
  sanitizeCubesOnHydrate,
  validateBulkCubePurchase,
} from './production';
import {
  evaluatePlacement,
  placementRefusalMessage,
  type PlacementContext,
} from './placementValidity';
import {
  advanceChainTick,
  cancelReplenishmentJob,
  chainsAfterBuildingDemolish,
  capHideToDocumentedCycles,
  createEmptyChainState,
  sanitizeChainStateOnHydrate,
} from './chains';
import { sellClosedBusinessStock } from './closureSale';
import { capacityForTheme } from './storageDistribution';
import { addToPrivateBooks } from './privateBooks';
import {
  computeProvinces,
  createProvinceEvent,
  diffProvincesForEvents,
  findProvinceForCube,
  formatProvinceTitle,
  PALACE_PROVINCE_NAME,
  recordProvinceEvents,
  sanitizeProvinceEventsOnHydrate,
} from './provinces';
import { clearSavedGame } from './save';
import {
  cleanLastSpentMonth,
  createZeroLastMonthStats,
  settleOnlineCitizenImport,
} from './spending';
import { STRINGS, nameOrFallbackAr } from './strings';
import {
  canActivatePackage,
  canSetBuildingVariant,
  claimPackage,
  DEFAULT_VISUAL_SELECTION,
  isPackageId,
  isPackageOwned,
  THEME_PACKAGES,
  sanitizeVisualSelectionOnHydrate,
  type PackageId,
  type VisualSelection,
} from './themePackages';
import {
  applyRecordedGrant,
  type AdminGrant,
} from './adminConsole';
import {
  computeTaxMoodDelta,
  DEFAULT_TAX_POLICY,
  normalizeTaxPolicy,
  projectTaxPolicyMonthlyImpact,
  sanitizeTaxPolicyOnHydrate,
} from './taxPolicy';
import type {
  AudioCue,
  ConstructionIstisna,
  Cube,
  EmbassyPlotMarker,
  GameState,
  InvestmentFinanceKind,
  LastMonthStats,
  LedgerEntry,
  LedgerKind,
  ObjectiveState,
  OfficeFaxStatus,
  PastureAnimalType,
  PersistedSaveData,
  PriceMap,
  PrivateAd,
  Province,
  ProvinceEvent,
  SalarySystemMode,
  SalarySystemState,
  SlotIndex,
  TaxPolicy,
  TaxPolicyMode,
  ThemeId,
  ToastItem,
  ToastTone,
  TradedResourceKey,
  VisaGrantRecord,
} from './types';
import {
  applyVisaArrivalsLocally,
  applyVisaDepartureLocally,
} from './visas';
import { sanitizeEmbassyPlotsOnHydrate } from '../net/worldEmbassies';
import type { CitizenSnapshot } from '../net/worldTypes';
import { isVerdictToastKind } from './types';

let toastCounter = 1;
let audioCounter = 1;
let prayerSessionCounter = 1;
let ledgerCounter = 1;

function createToast(
  message: string,
  tone: ToastTone,
  focusCubeId?: number,
  kind?: ToastItem['kind']
): ToastItem {
  toastCounter += 1;
  return { id: `toast-${toastCounter}`, message, tone, focusCubeId, kind };
}

/** V3.365: a successful build clears any placement-refusal toast
 *  still on screen — Instinct built (55 gold deducted) while the
 *  previous refusal line showed in the same moment. */
function withoutPlacementRefusals(toasts: ToastItem[]): ToastItem[] {
  return toasts.filter((t) => t.kind !== 'placement-refusal');
}

/** V3.936: material refusal names each missing material with
 *  have/needed — the check already computes the list, the old
 *  generic toast hid which material blocked the build. */
function materialRefusalMessage(
  missing: Array<{ resource: TradedResourceKey; needed: number; have: number }>
): string {
  const lines = missing.map(
    (m) => `${STRINGS.resources[m.resource] ?? 'خامة'}: عندك ${unitsCountAr(m.have)} والمطلوب ${unitsCountAr(m.needed)}`
  );
  return ['ما اتبناش — خامات ناقصة بالمخزن المركزي', ...lines].join('\n');
}

export function appendToasts(existing: ToastItem[], additions: ToastItem[]): ToastItem[] {
  if (additions.length === 0) return existing;
  // Dynamic land+build (owner play 2026-12-05 22:18): the same refusal
  // tapped three times stacked three identical toasts. An identical
  // CONSECUTIVE toast (same message + tone) never stacks — the new
  // one replaces it, one toast, refreshed (its fresh id restarts the
  // auto-dismiss timer). A different toast in between breaks the run.
  let next = existing;
  for (const addition of additions) {
    const last = next[next.length - 1];
    // V3.372: a placement refusal is never deduped away — Instinct
    // placed a house on owned plots (11,10)/(12,10) and read
    // silence while unowned land answered, because the identical
    // standing refusal was silently replaced by itself. Every
    // attempt must visibly answer again.
    if (
      !isVerdictToastKind(addition.kind) &&
      last && last.message === addition.message && last.tone === addition.tone
    ) {
      next = [...next.slice(0, -1), addition];
    } else {
      next = [...next, addition];
    }
  }
  // V3.444: the 3-cap must never silently evict the newest verdict
  // on the player's own press. Action verdicts stay until dismissed
  // (V3.442), but three ambient notices arriving after a demolition
  // pushed its verdict out of slice(-3) before it could be read —
  // the same silence Instinct reported. Keep the newest verdict
  // plus the two latest others, chronological order preserved.
  const capped = next.slice(-3);
  const newestVerdict = [...next].reverse().find((t) =>
    isVerdictToastKind(t.kind));
  if (newestVerdict && !capped.some((t) => t.id === newestVerdict.id)) {
    return [newestVerdict, ...capped.slice(-2)];
  }
  return capped;
}

// (First-session S7's appendRefusalToast is superseded by the
// dynamic land+build dedupe inside appendToasts itself: identical
// consecutive toasts replace instead of stacking, for every toast,
// while a different toast in between breaks the run.)

function appendLedger(
  existing: LedgerEntry[],
  day: number,
  kind: LedgerKind,
  amount: number,
  labelAr: string,
  amountSilver?: number,
  memoSilver?: number
): LedgerEntry[] {
  return appendGoldLedgerEntry(existing, day, kind, amount, labelAr, amountSilver, memoSilver);
}

// Mega-audit Tier 2 (S3): arrears cost a proportional satisfaction
// penalty (people.ts) instead of the old binary cap at 50 that pinned
// every indebted kingdom to the same number.
function applyArrearsCap(
  satisfaction: number,
  arrears: number,
  population: number
): number {
  return applyArrearsPenalty(satisfaction, arrears, population);
}

// Board queue #2: overdue Istisna installments are real unpaid
// obligations of the crown, so they ride the SAME proportional
// arrears channel as unpaid wages wherever satisfaction is
// recomputed — but they are never stored INTO state.arrears (that
// pool is wages owed to citizens and is paid out to them; the
// Istisna is owed to the bank and settles there).
function arrearsWithIstisna(
  arrears: number,
  istisna: ConstructionIstisna | undefined,
  arrearsSilverRemainder = 0
): number {
  // V3.1511: exact wage-arrears pool — whole gold plus silver.
  // V3.1536: arrears silver settles in half steps to 99.5 — keep
  // the half here too, or live satisfaction deducts less than
  // the satisfaction face for the same pool.
  const silver = Math.min(
    99.5, Math.max(0, Math.round(arrearsSilverRemainder * 2) / 2 || 0));
  return Math.max(0, Math.floor(arrears) || 0) + silver / 100 +
    istisnaOverdue(istisna);
}

function numArraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function provincesEqual(a: Province[], b: Province[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const pa = a[i];
    const pb = b[i];
    if (
      pa.id !== pb.id ||
      pa.centerCubeId !== pb.centerCubeId ||
      pa.nameAr !== pb.nameAr ||
      pa.color !== pb.color ||
      pa.houseCount !== pb.houseCount ||
      pa.population !== pb.population ||
      pa.staffedWorkplaces !== pb.staffedWorkplaces ||
      pa.privatePlots !== pb.privatePlots ||
      pa.homelessCount !== pb.homelessCount ||
      pa.waitingHouseholds !== pb.waitingHouseholds ||
      pa.employedCitizens !== pb.employedCitizens ||
      pa.vacantSeats !== pb.vacantSeats ||
      !numArraysEqual(pa.cubeIds, pb.cubeIds) ||
      !numArraysEqual(pa.landCubeIds, pb.landCubeIds) ||
      !numArraysEqual(pa.seaCubeIds, pb.seaCubeIds)
    ) {
      return false;
    }
  }
  return true;
}

function createInitialObjectives(): ObjectiveState[] {
  return [
    {
      id: 'build_sea',
      level: 1,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.build_sea,
    },
    {
      id: 'build_farm',
      level: 1,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.build_farm,
    },
    {
      id: 'hold_30_food',
      level: 1,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.hold_30_food,
    },
    {
      id: 'reach_60_satisfaction',
      level: 1,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.reach_60_satisfaction,
    },
    {
      id: 'reach_25_pop',
      level: 2,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.reach_25_pop,
    },
    {
      id: 'own_15_cubes',
      level: 2,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.own_15_cubes,
    },
    {
      id: 'hold_200_gold',
      level: 2,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.hold_200_gold,
    },
    {
      // Mega-audit Tier 4 (D6): the dead deserve a cemetery — a
      // level-2 duty next to the other growth objectives.
      id: 'build_cemetery',
      level: 2,
      completed: false,
      rewardGold: OBJECTIVE_REWARDS.build_cemetery,
    },
  ];
}

export function createInitialCubes(now: number): Cube[] {
  const rockySet = new Set(SEEDED_ROCKY_COORDS.map(([r, c]) => `${r},${c}`));
  const villageMap = new Map<string, string>();
  SEEDED_VILLAGE_COORDS.forEach(([r, c], idx) => {
    villageMap.set(`${r},${c}`, VILLAGE_NAMES[idx % VILLAGE_NAMES.length]);
  });

  const cubes: Cube[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const id = row * GRID_SIZE + col;
      const key = `${row},${col}`;
      const isOwned =
        (row >= START_OWNED_MIN_ROW && col >= START_OWNED_MIN_COL) ||
        (row === STARTING_MOSQUE_ROW && col === STARTING_MOSQUE_COL) ||
        // AUD-21 founding employment plots (wheat farm + mill west
        // of the owned block, like the mosque's own founding plot).
        (row === STARTING_WHEAT_FARM_ROW && col === STARTING_WHEAT_FARM_COL) ||
        (row === STARTING_MILL_ROW && col === STARTING_MILL_COL);
      const isPalace =
        row === STARTING_PALACE_ROW && col === STARTING_PALACE_COL;
      const isStartingHouses =
        row === STARTING_HOUSES_ROW && col === STARTING_HOUSES_COL;
      // World-placement fix (2026-12-05): the Diamond & Designs Store
      // stands at genesis on its own cube beside the palace, so the
      // designs/diamond system has an independent home from day one
      // instead of living inside the palace's offices.
      const isDiamondShop =
        row === STARTING_SHOP_ROW && col === STARTING_SHOP_COL;
      // V1.2 (owner 2026-12-10): signal tower ready at genesis beside
      // the palace — save migration alone left new kingdoms without it.
      const isSignalTower =
        row === STARTING_SIGNAL_ROW && col === STARTING_SIGNAL_COL;
      const isMosque =
        row === STARTING_MOSQUE_ROW && col === STARTING_MOSQUE_COL;
      // AUD-21: founding viability buildings (see constants.ts).
      const isStartingFarm =
        row === STARTING_FARM_ROW && col === STARTING_FARM_COL;
      const isStartingFoodShop =
        row === STARTING_FOOD_SHOP_ROW && col === STARTING_FOOD_SHOP_COL;
      const isStartingHouses2 =
        row === STARTING_FOUNDING_HOUSES2_ROW &&
        col === STARTING_FOUNDING_HOUSES2_COL;
      const isStartingWell =
        row === STARTING_WELL_ROW && col === STARTING_WELL_COL;
      // AUD-21 founding employment: bread chain + second shop, so
      // every work-eligible founder holds a real seat (10 seats
      // for the measured eligible maximum of 10).
      const isStartingWheatFarm =
        row === STARTING_WHEAT_FARM_ROW && col === STARTING_WHEAT_FARM_COL;
      const isStartingMill =
        row === STARTING_MILL_ROW && col === STARTING_MILL_COL;
      const villageName = !isOwned ? villageMap.get(key) ?? null : null;

      cubes.push({
        id,
        row,
        col,
        owner: isOwned ? 'player' : 'neutral',
        themeId: isPalace
          ? 'palace'
          : isStartingHouses || isStartingHouses2
            ? 'house'
            : isDiamondShop
              ? 'diamond_shop'
              : isSignalTower
                ? 'signal_tower'
                : isMosque
                  ? 'mosque'
                  : isStartingFarm
                    ? 'farm'
                    : isStartingFoodShop
                      ? 'shop'
                      : isStartingWell
                        ? 'well'
                        : isStartingWheatFarm
                          ? 'wheat_farm'
                          : isStartingMill
                            ? 'mill'
                            : null,
        // Half-footprint founding workplaces share a cube: the
        // bakery beside the well (its water), the second broker
        // shop beside the signal tower.
        secondThemeId:
          isStartingHouses || isStartingHouses2
            ? 'house'
            : isStartingWell
              ? 'bakery'
              : isSignalTower
                ? 'shop'
                : null,
        builtAt: isPalace || isStartingHouses || isStartingHouses2 || isDiamondShop || isSignalTower || isMosque || isStartingFarm || isStartingFoodShop || isStartingWell || isStartingWheatFarm || isStartingMill ? now : null,
        secondBuiltAt: isStartingHouses || isStartingHouses2 || isStartingWell || isSignalTower ? now : null,
        progress: 0,
        secondProgress: 0,
        shortage: null,
        secondShortage: null,
        isRocky: rockySet.has(key),
        isVillage: villageName !== null,
        villageName,
        villageLoyaltyDays: 0,
        privateOwnerId: null,
        privateIntendedTheme: null,
        privateBuildRetries: 0,
      });
    }
  }
  return seedNaturalFeatures(cubes);
}

// ── Mega-audit Tier 2 (S7): genesis endowment variance ──────────────────
// The owner's design: kingdoms should begin under DIFFERENT circumstances
// («زي حظ كده» — luck in circumstances, never rigged outcomes). Every
// other kingdom in the audit started from the identical endowment, so
// five opposite kings were also fighting identical luck. A seeded new
// game now rolls its opening endowment inside honest bands around the
// classic values. The bands are anchor-safe BY CONSTRUCTION: food never
// drops below the 1.2 coverage cap the fresh satisfaction score already
// saturates at (crops >= 12 for 10 citizens), and water never drops
// below 1 unit per citizen — so a FRESH kingdom's satisfaction is
// exactly 85 for every seed, while its treasury, stores and reputation
// genuinely differ. Gold stays conserved: the rolled amounts are what
// the opening endowment ledger records, nothing is minted later.
// With NO seed the classic endowment is returned untouched, so every
// existing test and tool that builds a fresh state keeps its numbers.
export interface GenesisEndowment {
  treasuryGold: number;
  palaceGold: number;
  bankGold: number;
  crops: number;
  water: number;
  fish: number;
  reputation: number;
  citizenWealth: number;
}

export function classicGenesisEndowment(): GenesisEndowment {
  return {
    treasuryGold: STARTING_GOLD,
    palaceGold: PALACE_START_GOLD,
    bankGold: BANK_START_GOLD,
    crops: STARTING_CROPS,
    water: STARTING_WATER,
    fish: 0,
    reputation: STARTING_REPUTATION,
    citizenWealth: 0,
  };
}

export function rollGenesisEndowment(seed: number): GenesisEndowment {
  let a = (Math.floor(Math.abs(seed)) ^ 0x9e3779b9) >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const band = (min: number, max: number): number =>
    min + Math.floor(next() * (max - min + 1));
  return {
    // Tier 4: bands re-centred on the raised endowment (owner:
    // starting gold 1,500) — variance kept, centre moved.
    treasuryGold: band(1200, 1800),
    palaceGold: band(800, 1400),
    bankGold: band(4000, 6000),
    // Tier 4 (D1): seeded kingdoms get 9–12 days of food and 8–13
    // days of water, like the classic 10/10 — luck varies the
    // buffer, never removes it.
    crops: band(90, 120),
    water: band(40, 64),
    // No second food type at genesis: a stocked fish store would trip
    // the entertainment variety bonus (+15) and move the fresh anchor
    // off exactly 85 (measured: fish > 0 -> satisfaction 87). Variety
    // is something a reign EARNS by building, not a birth circumstance.
    fish: 0,
    reputation: band(42, 60),
    citizenWealth: band(0, 80),
  };
}

export function createFreshGameState(
  now = Date.now(),
  genesisSeed?: number,
  rng?: () => number,
  citizenLearningEnabled?: boolean,
  movementLayerEnabled?: boolean,
  // Adoption reconciliation (2026-12-07): main's politics substrate
  // and the scenario branch both claimed this sixth slot — politics
  // as an options object, scenario as a bare boolean. The union
  // preserves both call forms exactly; neither flag is set by any
  // production caller (both absent = OFF).
  options?: { politicsEnabled?: boolean } | boolean
): GameState {
  const scenarioEnabled = options === true;
  // A fresh kingdom's ledger ids must not depend on how many entries
  // a previous kingdom in this process minted (same-seed rerun proof).
  reseedGoldLedgerCounter(undefined);
  reseedPoliceRecordSeq(undefined);
  reseedPrivateAdSeq(undefined);
  const politicsOptions = typeof options === 'object' ? options : undefined;
  const endowment =
    typeof genesisSeed === 'number' && Number.isFinite(genesisSeed)
      ? rollGenesisEndowment(genesisSeed)
      : classicGenesisEndowment();
  const cubes = createInitialCubes(now);
  const warehouse = createInitialWarehouse();
  warehouse.crops = endowment.crops;
  warehouse.water = endowment.water;
  warehouse.fish = endowment.fish;
  const prices = createInitialPrices();
  // Gold-meter fix (diagnosis 2026-12-01, spec C): the founders'
  // traits were the one unpinned draw at genesis — generateInitial-
  // Citizens defaulted to Math.random, so two processes building the
  // "same" fresh kingdom got different people and therefore different
  // years (the offline seed covers ids + wealth, never traits). An
  // optional seeded rng now threads through for TEST FIXTURES that
  // need a reproducible kingdom; production callers pass nothing and
  // keep the Math.random default, unchanged.
  // Citizen-life fix (owner, 2026-12-05): a SEEDED kingdom also rolls
  // its founding households from the seed (buildSeededFoundingSpecs) —
  // 2-4 households of 1-6, total 6-10, never the same two families of
  // five twice. The total stays <= the genesis housing capacity (10),
  // so the fresh satisfaction anchor remains exactly 85 for every
  // seed, and the state's population IS the rolled citizen count.
  // Unseeded genesis keeps the classic template and population 10.
  const foundingSpecs =
    typeof genesisSeed === 'number' && Number.isFinite(genesisSeed)
      ? buildSeededFoundingSpecs(genesisSeed)
      : undefined;
  const initialPop = generateInitialCitizens(
    cubes,
    // A seeded founding IS the population: the rolled household total
    // (6-10) is authoritative, not topped up to the classic 10.
    foundingSpecs ? foundingSpecs.length : STARTING_POPULATION,
    0,
    endowment.citizenWealth,
    rng,
    foundingSpecs
  );
  const foundingPopulation = initialPop.citizens.length;
  // AUD-21: founders start employed in real founding seats (palace
  // guard, farm crew, food shop) from day one — the same daily
  // matching rules, run at genesis instead of after the first
  // day-rollover emigration decision.
  const foundingMatch = runDailyLaborMatching({
    citizens: initialPop.citizens,
    cubes,
    population: foundingPopulation,
    totalMonths: 0,
    privateAds: [],
    minimumWageGold: GENESIS_MINIMUM_WAGE_GOLD,
  });
  const foundingCitizens = foundingMatch.citizens;
  const evalNeeds = computeNeedsAndSatisfaction(
    cubes,
    warehouse,
    foundingPopulation,
    false,
    0,
    foundingCitizens,
    0
  );

  const freshState: GameState = {
    cubes,
    warehouse,
    gold: endowment.treasuryGold,
    population: foundingPopulation,
    satisfaction: evalNeeds.satisfaction,
    reputation: endowment.reputation,
    hungerFlag: false,
    needs: evalNeeds.needs,
    day: STARTING_DAY,
    tickInDay: Math.floor(
      CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY /
        CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
    ),
    clock: createInitialClock(),
    prices,
    previousPrices: { ...prices },
    priceHistory: {},
    stockHistory: {},
    soldHistory: {},
    bourseCoverDays: {},
    marketStory: [],
    dailyBought: createEmptyTradeVolumes(),
    dailySold: createEmptyTradeVolumes(),
    tickerMessage: STRINGS.bourse.defaultTicker,
    level: 1,
    objectives: createInitialObjectives(),
    villagesJoined: 0,
    lastJoinedVillageCubeId: null,
    lastJoinedVillageSeq: 0,
    level2UnlockedNotice: false,
    level2CompletedNotice: false,
    level2CompletedShown: false,
    muted: false,
    lastSavedAt: now,
    // Mega-audit Tier 4 (D1) + amendment B8: the founding toast IS
    // the first lesson — it names the food buffer the player can see
    // in his stores, how many days it lasts, and food production as
    // mission one. The advisor repeats the guidance monthly (with a
    // deep-link to the farm) until a food building stands.
    // First-session fix S1: the toast names WATER too — the playtest
    // kingdom hit water 0 on day 2 with no warning anywhere, and the
    // recommended wheat farm itself drinks from the water stock. Both
    // buffers are computed from the real endowment, and the well is a
    // founding mission beside the food source.
    toasts: [
      createToast(
        STRINGS.toasts.foundingMissionWithWater(
          // V3.373: a non-finite buffer is covered by production —
          // pass null so the toast says so instead of «Infinity».
          Number.isFinite(
            endowment.crops /
              (foundingPopulation * FOOD_PER_PERSON_PER_DAY)
          )
            ? Math.floor(
                endowment.crops /
                  (foundingPopulation * FOOD_PER_PERSON_PER_DAY)
              )
            : null,
          Number.isFinite(
            computeWaterDaysOfSupply(warehouse, cubes, foundingPopulation)
          )
            ? Math.floor(
                computeWaterDaysOfSupply(warehouse, cubes, foundingPopulation)
              )
            : null
        ),
        'info'
      ),
    ],
    // First-session fix S8: the food-guide baseline the founding toast
    // printed. The day rollover re-issues the guidance when population
    // growth halves the real figure (see the rollover block).
    lastFoodGuideDays: Math.floor(
      endowment.crops / (foundingPopulation * FOOD_PER_PERSON_PER_DAY)
    ),
    lastFoodGuidePopulation: foundingPopulation,
    pendingAudioCue: null,
    citizenWealth: sumCitizenWealth(foundingCitizens),
    arrears: 0,
    lastPayroll: null,
    // Wage system (board repair V1): a new reign starts on the
    // DAILY system — the cheaper pre-choice default — with no lock
    // and no choice made. At the first month boundary the advisor
    // presents the real choice with the player's own crew numbers;
    // the 3-month lock runs from that choice.
    salarySystem: {
      mode: 'daily',
      lockedUntilMonth: 0,
      pendingMode: null,
      pendingEffectiveMonth: 0,
      choiceMade: false,
      choicePending: false,
      unpaidSilver: 0,
      monthDueSilver: 0,
      monthPaidSilver: 0,
      monthTaxWithheldSilver: 0,
      monthGrantsPaidSilver: 0,
      palaceWageSilver: 0,
    },
    // S1 — King's Currency: locked and zeroed at genesis; the
    // village founding (level 2) unlocks it at the next boundary.
    kingsCoin: createKingsCoinState(),
    openGoals: createOpenGoalsState(),
    // Wage floor (board repair V1): LIVE from genesis at 12 gold —
    // the owner's 1,000 at the current economy's measured scale
    // (see constants.ts for the redenomination condition).
    minimumWageGold: GENESIS_MINIMUM_WAGE_GOLD,
    worldDemand: createWorldDemandState(),
    wageIndex: createWageIndexState(),
    kingdomPath: createKingdomPathState(),
    personalGoal: createPersonalGoalState(),
    // The treasury's silver purse starts empty.
    treasurySilver: 0,
    dailyShopGold: 0,
    inflationIndex: 100,
    ledger: createOpeningEndowmentLedger({
      treasuryGold: endowment.treasuryGold,
      palaceGold: endowment.palaceGold,
      bankGold: endowment.bankGold,
      citizenGold: sumCitizenWealth(foundingCitizens),
    }),
    lastInflationWarnMonth: 0,
    citizens: foundingCitizens,
    nextCitizenId: initialPop.nextCitizenId,
    totalMonths: 0,
    officeFaxes: [],
    policeRecords: [],
    lastMonthStats: createZeroLastMonthStats(),
    monthlyBusinessTax: 0,
    landRequests: [],
    privateAds: [],
    lastSpentMonth: 0,
    palaceOfPeople: { gold: endowment.palaceGold, heldEstates: 0 },
    bankTrust: TRUST_START,
    bankLoans: [],
    peoplesBank: { gold: endowment.bankGold, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    // Board queue #2: no Istisna facility until the king activates
    // it at the People's Bank; the valve's monthly construction
    // release starts unspent.
    constructionIstisna: createConstructionIstisna(),
    valveConstructionMonth: 0,
    valveConstructionReleased: 0,
    lastBankNetWorthWarnMonth: 0,
    advisorBriefing: null,
    taxPolicy: { ...DEFAULT_TAX_POLICY },
    // Politics substrate: present ONLY when the caller opted in —
    // absent keeps genesis (and every save of it) byte-identical.
    ...(politicsOptions?.politicsEnabled === true ? { politicsEnabled: true as const } : {}),
    decrees: [],
    provinces: [],
    camp: { cubeId: null, residentIds: [] },
    pendingArrivals: 0,
    provinceEvents: [],
    lastDefectedCubeId: null,
    lastDefectedSeq: 0,
    embassyPlots: [],
    borderOpen: true,
    visaHistory: [],
    lastImportedFoodUnits: 0,
    prayerLog: [],
    lastPrayerTriggerKey: null,
    prayerBonusPool: {},
    activePrayer: null,
    prayerBanner: null,
    eternalRecord: [],
    // First-session fix S3: emigrants get a permanent record of their
    // own (a sibling of eternalRecord — never inside it; see mortality.ts).
    departureRecord: [],
    lastDeathMonth: -1,
    visualSelection: {
      packageId: DEFAULT_VISUAL_SELECTION.packageId,
      overrides: {},
      ownedPackages: [...DEFAULT_VISUAL_SELECTION.ownedPackages],
    },
    chains: createEmptyChainState(),
    populationLedger: [],
    estates: [],
    cemetery: { graves: [] },
    inheritanceTrusts: {},
    inheritanceTrustsSilver: {},
    assetShares: [],
    shareOffers: [],
    decisionLog: [],
    hotelGuests: [],
    cultureVector: {},
    cultureLedger: { checkpoint: {}, entries: [] },
    // Chain Step 5: the learning wiring starts OFF (absent) unless
    // the creator opts in — the flag law (absent = off, never false).
    ...(citizenLearningEnabled === true ? { citizenLearningEnabled: true } : {}),
    ...(movementLayerEnabled === true ? { movementLayerEnabled: true } : {}),
    // Scenario S2: the mission engine starts OFF (absent) unless
    // the creator opts in — the flag law (absent = off, never false).
    ...(scenarioEnabled === true
      ? { scenarioEnabled: true, scenario: createScenarioState() }
      : {}),
    mizanSnapshots: [],
    wagePressure: genesisWagePressure(),
    health: createEmptyHealthState(),
    reservedByResource: {},
    appliedMarketReceiptIds: [],
  };
  // V3.96 one inventory authority from genesis.
  return {
    ...freshState,
    materialLedger: reconcileMaterialLedger(freshState, undefined, 0),
  };
}

export function hydrateGameState(saved: PersistedSaveData): GameState {
  // Mega-audit Tier 3 (E8, RED-13): TOTALITY first. Hydrate used to
  // throw on structurally broken input (warehouse: null, cubes: "x")
  // and crash the callers that lacked the storage layer's pre-checks
  // (notably APPLY_CLOUD_SAVE). A save that is not even shaped like a
  // save hydrates to a fresh kingdom instead of throwing.
  if (
    !saved ||
    typeof saved !== 'object' ||
    !Array.isArray(saved.cubes) ||
    saved.cubes.length !== TOTAL_CUBES ||
    !saved.warehouse ||
    typeof saved.warehouse !== 'object' ||
    Array.isArray(saved.warehouse)
  ) {
    return createFreshGameState(undefined, undefined, undefined, undefined, undefined, true);
  }
  // Mega-audit Tier 3 anti-cheat (owner requirement): a save carrying
  // an integrity stamp that does not match its contents was edited by
  // hand — it is never silently trusted. (Unstamped legacy saves pass
  // as 'legacy' and are restamped on the next write; the storage layer
  // quarantines tampered LOCAL saves and shows the player the notice.)
  if (verifySaveIntegrity(saved) === 'tampered') {
    return createFreshGameState(undefined, undefined, undefined, undefined, undefined, true);
  }
  // Tier 3 (E2/E8): every scalar crosses the shared cleaning pass —
  // gold accounts capped, day/months cross-checked and bounded.
  const arrears = cleanAmount(saved.arrears);
  // Board queue #2: the Istisna contract is rebuilt by its own
  // sanitizer (repayable recomputed from the contract identity,
  // never trusted), and the valve's monthly construction counters
  // are bounded to their only honest ranges.
  const hydratedIstisna = sanitizeConstructionIstisnaOnHydrate(
    saved.constructionIstisna
  );
  const hydratedValveMonth =
    typeof saved.valveConstructionMonth === 'number' &&
    Number.isFinite(saved.valveConstructionMonth)
      ? Math.max(0, Math.min(MAX_PLAUSIBLE_TOTAL_MONTHS, Math.trunc(saved.valveConstructionMonth)))
      : 0;
  const hydratedValveReleased =
    typeof saved.valveConstructionReleased === 'number' &&
    Number.isFinite(saved.valveConstructionReleased)
      ? Math.max(0, Math.min(VALVE_CONSTRUCTION_MONTHLY_CAP, Math.trunc(saved.valveConstructionReleased)))
      : 0;
  const { day: safeDay, totalMonths } = cleanDayAndMonths(
    saved.day,
    saved.totalMonths
  );
  // Tier 3 (E3): the board is sanitized BEFORE anything reads it —
  // citizens, private land, health and provinces all validate against
  // the cleaned board, never the raw claim.
  const sanitizedCubes = sanitizeCubesOnHydrate(
    saved.cubes,
    typeof saved.lastSavedAt === 'number' && Number.isFinite(saved.lastSavedAt)
      ? saved.lastSavedAt : 0
  );
  const safePop = capPopulationForHydrate(
    saved.population,
    sanitizedCubes,
    Array.isArray(saved.citizens) ? saved.citizens.length : 0
  );
  const savedCitizenWealth = cleanAmount(saved.citizenWealth);
  const savedPoliceRecords = Array.isArray(saved.policeRecords)
    ? saved.policeRecords
    : [];
  const savedOfficeFaxes = sanitizeOfficeFaxesOnHydrate(saved.officeFaxes);
  const taxPolicy = sanitizeTaxPolicyOnHydrate(saved.taxPolicy);
  const decrees = sanitizeDecreesOnHydrate(saved.decrees);
  const advisorBriefing = saved.advisorBriefing ?? null;
  // Daily secretary: sanitized, kept only when the save actually
  // carries briefings / a snapshot — a pre-secretary save hydrates
  // with both absent, exactly as a fresh kingdom has them.
  const advisorDailyBriefings = sanitizeDailyBriefingsOnHydrate(
    saved.advisorDailyBriefings
  );
  const advisorDailySnapshot = sanitizeAdvisorDaySnapshotOnHydrate(
    saved.advisorDailySnapshot
  );

  const sanitizedRaw = sanitizeCitizensOnHydrate(
    saved.citizens,
    totalMonths,
    sanitizedCubes,
    safePop,
    savedCitizenWealth,
    savedPoliceRecords
  );
  // V5 Prompt 10 (E1): repair household links on load — minors follow a
  // living resident parent, provable orphans are re-homed to an adult
  // sibling, parentIds self-references are cleaned. Nobody is invented
  // or deleted; the count and identities are exactly the sanitizer's.
  const sanitized = {
    ...sanitizedRaw,
    citizens: repairHouseholdLinksOnHydrate(sanitizedRaw.citizens, totalMonths, sanitizedCubes), // V3.717 standing shelter
  };

  // Element 6.2 & H3: Sanitize private plots, land requests & private ads on hydrate
  const cleanPrivate = sanitizePrivateLandOnHydrate(
    sanitizedCubes,
    sanitized.citizens,
    saved.landRequests
  );
  // Tier 3 (E3): bank-cube fields (ask price band, seizure month) are
  // clamped on the cleaned board; the result is the board every later
  // system — and the returned state — actually uses.
  const finalCubes = sanitizeBankCubesOnHydrate(
    cleanPrivate.cubes,
    totalMonths
  );
  const rawPrivateAds: PrivateAd[] = Array.isArray(saved.privateAds)
    ? saved.privateAds
    : [];
  const syncedAds = syncPrivateAds({
    cubes: cleanPrivate.cubes,
    citizens: sanitized.citizens,
    privateAds: rawPrivateAds,
    totalMonths,
    minimumWageGold: migrateMinimumWageGold(saved.minimumWageGold),
  });

  // V5 Prompt 11: inheritance state hydrates against the SANITIZED
  // eternal record and living registry — an estate or grave that cannot
  // join to a real death, and a trust that cannot join to a living heir
  // inside the palace's held custody, are dropped, never invented.
  const hydratedEternalRecord = sanitizeEternalRecordOnHydrate(
    saved.eternalRecord
  );
  // First-session fix S3: the departure record hydrates with the same
  // entry-by-entry discipline (pre-fix saves simply have none).
  const hydratedDepartureRecord = sanitizeDepartureRecordOnHydrate(
    saved.departureRecord
  );
  // First-session fix S8: the food-guide baseline hydrates from the
  // save; a pre-fix save has none, so it starts from TODAY's real
  // figure — the player is never re-warned about a drop that happened
  // before the tracker existed.
  const hydratedFoodGuideDays =
    typeof saved.lastFoodGuideDays === 'number' &&
    Number.isFinite(saved.lastFoodGuideDays) &&
    saved.lastFoodGuideDays >= 0
      ? Math.floor(saved.lastFoodGuideDays)
      : Math.floor(
          (getTotalFood(saved.warehouse) +
            getPantryFoodTotal(saved.citizens ?? [])) /
            Math.max(1, safePop * FOOD_PER_PERSON_PER_DAY)
        );
  const hydratedFoodGuidePopulation =
    typeof saved.lastFoodGuidePopulation === 'number' &&
    Number.isFinite(saved.lastFoodGuidePopulation) &&
    saved.lastFoodGuidePopulation >= 0
      ? Math.floor(saved.lastFoodGuidePopulation)
      : safePop;
  const hydratedPalaceForTrusts = sanitizePalaceOfPeopleOnHydrate(
    saved.palaceOfPeople,
    PALACE_START_GOLD
  );
  const hydratedEstates = sanitizeEstatesOnHydrate(
    saved.estates,
    hydratedEternalRecord
  );
  const hydratedCemetery = sanitizeCemeteryOnHydrate(
    saved.cemetery,
    hydratedEternalRecord
  );
  const hydratedTrusts = sanitizeTrustsOnHydrate(
    saved.inheritanceTrusts,
    sanitized.citizens,
    hydratedPalaceForTrusts.heldEstates,
    hydratedEstates
  );
  // Chain Step 3 (B29): silver trusts are canonical. A save WITH the
  // silver field sanitizes it directly (custody = heldEstates x 100
  // + the palace silver purse, backed by in-trust estate shares);
  // a pre-B29 save folds its gold trusts in at exactly x100. The
  // gold field hydrates as the whole-gold MIRROR of the silver store.
  const hydratedCitizensById = new Map(
    sanitized.citizens.map((c) => [c.id, c])
  );
  const hydratedTrustsSilver: Record<number, number> =
    saved.inheritanceTrustsSilver !== undefined
      ? sanitizeTrustsSilverOnHydrate(
          saved.inheritanceTrustsSilver,
          sanitized.citizens,
          hydratedPalaceForTrusts.heldEstates * SILVER_PER_GOLD +
            (hydratedPalaceForTrusts.silver ?? 0),
          hydratedEstates
        )
      : Object.fromEntries(
          Object.entries(hydratedTrusts).map(([k, v]) => [
            k,
            v * SILVER_PER_GOLD,
          ])
        );
  const hydratedTrustsMirror: Record<number, number> = {};
  for (const [k, v] of Object.entries(hydratedTrustsSilver)) {
    const g = Math.floor(v / SILVER_PER_GOLD);
    if (g > 0) hydratedTrustsMirror[Number(k)] = g;
  }
  const hydratedCubeIds = new Set(finalCubes.map((c) => c.id));
  const hydratedAssetShares = sanitizeAssetSharesOnHydrate(
    saved.assetShares,
    hydratedCubeIds,
    hydratedCitizensById,
    totalMonths,
    hydratedEternalRecord,
    hydratedDepartureRecord
  );
  const hydratedShareOffers = sanitizeShareOffersOnHydrate(
    saved.shareOffers,
    hydratedCubeIds,
    hydratedCitizensById,
    hydratedAssetShares
  );
  // Chain Step 3 (Step-5 hooks): the decision log and the culture
  // cache hydrate through their cleaners — the culture vector is
  // rebuilt from its evidence ledger when a ledger exists.
  const hydratedDecisionLog = sanitizeDecisionLogOnHydrate(saved.decisionLog);
  const hydratedCulture = sanitizeCultureOnHydrate(
    saved.cultureVector,
    saved.cultureLedger
  );
  // Residence rights ride on the cubes (spread-preserved by the cube
  // sanitizer) — validate them now that citizens are known.
  for (const cube of finalCubes) {
    if (cube.residenceRight) {
      cube.residenceRight = sanitizeResidenceRight(
        cube.residenceRight,
        hydratedCitizensById,
        totalMonths
      );
    }
  }
  // V5 Prompt 12: clinic medicine stock hydrates against the saved
  // map — stock on a slot that no longer holds a clinic is dropped.
  const hydratedHealth = sanitizeHealthStateOnHydrate(
    saved.health,
    finalCubes
  );

  // V3.467: per-good human-need maps revive with only real positive
  // whole entries under plain good keys, mirroring save.ts.
  const cleanNeedMap = (v: unknown): Record<string, number> | undefined => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const out: Record<string, number> = {};
    for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
      if (Object.keys(out).length >= 64) break;
      if (!/^[a-z][a-z_]{0,31}$/.test(k)) continue;
      if (typeof n !== 'number' || !Number.isFinite(n)) continue;
      const whole = Math.floor(n);
      if (whole > 0) out[k] = whole;
    }
    return out;
  };
  const rawStats = saved.lastMonthStats as Partial<LastMonthStats> | undefined;
  const lastMonthStats: LastMonthStats =
    rawStats && typeof rawStats === 'object'
      ? {
          // V3.469: gold-equivalent revenue/sinks revive on the
          // copper step, mirroring save.ts.
          foodRevenue: Math.max(0, cleanSignedAmount(rawStats.foodRevenue)),
          leisureRevenue: Math.max(0, cleanSignedAmount(rawStats.leisureRevenue)),
          businessTax:
            typeof rawStats.businessTax === 'number' && Number.isFinite(rawStats.businessTax)
              ? Math.max(0, Math.floor(rawStats.businessTax))
              : 0,
          importSink: Math.max(0, cleanSignedAmount(rawStats.importSink)),
          leisureSink: Math.max(0, cleanSignedAmount(rawStats.leisureSink)),
          unmetFood:
            typeof rawStats.unmetFood === 'number' && Number.isFinite(rawStats.unmetFood)
              ? Math.max(0, Math.floor(rawStats.unmetFood))
              : 0,
          taxWithheld: Math.max(0, cleanSignedAmount(rawStats.taxWithheld)),
          grantsPaid: Math.max(0, cleanSignedAmount(rawStats.grantsPaid)),
          // V5 Prompt 9 optional stats — preserved when present and valid.
          // V3.465: upkeep gold on the copper step, mirroring save.ts.
          ...(typeof rawStats.upkeepDue === 'number' && Number.isFinite(rawStats.upkeepDue)
            ? { upkeepDue: Math.max(0, cleanSignedAmount(rawStats.upkeepDue)) }
            : {}),
          ...(typeof rawStats.upkeepPaid === 'number' && Number.isFinite(rawStats.upkeepPaid)
            ? { upkeepPaid: Math.max(0, cleanSignedAmount(rawStats.upkeepPaid)) }
            : {}),
          // V3.466: tool-service month truth, mirroring save.ts.
          ...(typeof rawStats.toolRepairsServed === 'number' && Number.isFinite(rawStats.toolRepairsServed)
            ? { toolRepairsServed: Math.max(0, Math.floor(rawStats.toolRepairsServed)) }
            : {}),
          ...(typeof rawStats.toolRepairsUnmet === 'number' && Number.isFinite(rawStats.toolRepairsUnmet)
            ? { toolRepairsUnmet: Math.max(0, Math.floor(rawStats.toolRepairsUnmet)) }
            : {}),
          ...(typeof rawStats.toolConsumablesDrawn === 'number' && Number.isFinite(rawStats.toolConsumablesDrawn)
            ? { toolConsumablesDrawn: Math.max(0, Math.floor(rawStats.toolConsumablesDrawn)) }
            : {}),
          ...(typeof rawStats.toolConsumablesUnmet === 'number' && Number.isFinite(rawStats.toolConsumablesUnmet)
            ? { toolConsumablesUnmet: Math.max(0, Math.floor(rawStats.toolConsumablesUnmet)) }
            : {}),
          ...(typeof rawStats.toolRepairCollected === 'number' && Number.isFinite(rawStats.toolRepairCollected)
            ? { toolRepairCollected: Math.max(0, cleanSignedAmount(rawStats.toolRepairCollected)) }
            : {}),
          // V3.467: human-need month truth, mirroring save.ts.
          ...(cleanNeedMap(rawStats.humanNeedUnmet) !== undefined
            ? { humanNeedUnmet: cleanNeedMap(rawStats.humanNeedUnmet) }
            : {}),
          ...(cleanNeedMap(rawStats.humanNeedBought) !== undefined
            ? { humanNeedBought: cleanNeedMap(rawStats.humanNeedBought) }
            : {}),
          ...(typeof rawStats.humanNeedGroupBuys === 'number' && Number.isFinite(rawStats.humanNeedGroupBuys)
            ? { humanNeedGroupBuys: Math.max(0, Math.floor(rawStats.humanNeedGroupBuys)) }
            : {}),
          ...(typeof rawStats.humanNeedObserved === 'number' && Number.isFinite(rawStats.humanNeedObserved)
            ? { humanNeedObserved: Math.max(0, Math.floor(rawStats.humanNeedObserved)) }
            : {}),
          ...(typeof rawStats.humanNeedSubstituteBought === 'number' && Number.isFinite(rawStats.humanNeedSubstituteBought)
            ? { humanNeedSubstituteBought: Math.max(0, Math.floor(rawStats.humanNeedSubstituteBought)) }
            : {}),
          ...(typeof rawStats.humanNeedDelivered === 'number' && Number.isFinite(rawStats.humanNeedDelivered)
            ? { humanNeedDelivered: Math.max(0, Math.floor(rawStats.humanNeedDelivered)) }
            : {}),
          ...(typeof rawStats.humanNeedCompostSeeds === 'number' && Number.isFinite(rawStats.humanNeedCompostSeeds)
            ? { humanNeedCompostSeeds: Math.max(0, Math.floor(rawStats.humanNeedCompostSeeds)) }
            : {}),
          ...(cleanNeedMap(rawStats.humanNeedLoopReturns) !== undefined
            ? { humanNeedLoopReturns: cleanNeedMap(rawStats.humanNeedLoopReturns) }
            : {}),
          ...(typeof rawStats.humanNeedWheelShare === 'number' && Number.isFinite(rawStats.humanNeedWheelShare)
            ? { humanNeedWheelShare: Math.min(1, Math.max(0, rawStats.humanNeedWheelShare)) }
            : {}),
          // V3.468: shelf/oil/istisna month truth, mirroring save.ts.
          ...(typeof rawStats.shelfFoodUnitsSold === 'number' && Number.isFinite(rawStats.shelfFoodUnitsSold)
            ? { shelfFoodUnitsSold: Math.max(0, Math.floor(rawStats.shelfFoodUnitsSold)) }
            : {}),
          ...(typeof rawStats.oilOvenFuelUnits === 'number' && Number.isFinite(rawStats.oilOvenFuelUnits)
            ? { oilOvenFuelUnits: Math.max(0, Math.floor(rawStats.oilOvenFuelUnits)) }
            : {}),
          ...(typeof rawStats.oilForgeFuelUnits === 'number' && Number.isFinite(rawStats.oilForgeFuelUnits)
            ? { oilForgeFuelUnits: Math.max(0, Math.floor(rawStats.oilForgeFuelUnits)) }
            : {}),
          ...(typeof rawStats.istisnaInstallmentsPaid === 'number' && Number.isFinite(rawStats.istisnaInstallmentsPaid)
            ? { istisnaInstallmentsPaid: Math.max(0, cleanSignedAmount(rawStats.istisnaInstallmentsPaid)) }
            : {}),
          ...(typeof rawStats.istisnaDeferredAdded === 'number' && Number.isFinite(rawStats.istisnaDeferredAdded)
            ? { istisnaDeferredAdded: Math.max(0, cleanSignedAmount(rawStats.istisnaDeferredAdded)) }
            : {}),
          ...(typeof rawStats.istisnaMissed === 'number' && Number.isFinite(rawStats.istisnaMissed)
            ? { istisnaMissed: Math.max(0, Math.floor(rawStats.istisnaMissed)) }
            : {}),
          ...(typeof rawStats.istisnaCollateralSold === 'number' && Number.isFinite(rawStats.istisnaCollateralSold)
            ? { istisnaCollateralSold: Math.max(0, cleanSignedAmount(rawStats.istisnaCollateralSold)) }
            : {}),
          ...(typeof rawStats.theftsAttempted === 'number' && Number.isFinite(rawStats.theftsAttempted)
            ? { theftsAttempted: Math.max(0, Math.floor(rawStats.theftsAttempted)) }
            : {}),
          ...(typeof rawStats.theftsCaught === 'number' && Number.isFinite(rawStats.theftsCaught)
            ? { theftsCaught: Math.max(0, Math.floor(rawStats.theftsCaught)) }
            : {}),
          ...(typeof rawStats.generosityGiven === 'number' && Number.isFinite(rawStats.generosityGiven)
            ? { generosityGiven: Math.max(0, Math.floor(rawStats.generosityGiven)) }
            : {}),
          ...(typeof rawStats.projectsClosed === 'number' && Number.isFinite(rawStats.projectsClosed)
            ? { projectsClosed: Math.max(0, Math.floor(rawStats.projectsClosed)) }
            : {}),
          // Mega-audit Tier 4 (D5): the Prompt 11/12 optional stats
          // were silently DROPPED by this reconstruction while the
          // save sanitizer preserved them — so a stat the UI shows
          // (new illness cases) read as permanently absent after any
          // load/offline restore. Preserved now, mirroring save.ts.
          ...(typeof rawStats.estatesSettled === 'number' && Number.isFinite(rawStats.estatesSettled)
            ? { estatesSettled: Math.max(0, Math.floor(rawStats.estatesSettled)) }
            : {}),
          ...(typeof rawStats.inheritanceToHeirs === 'number' && Number.isFinite(rawStats.inheritanceToHeirs)
            ? { inheritanceToHeirs: Math.max(0, Math.floor(rawStats.inheritanceToHeirs)) }
            : {}),
          ...(typeof rawStats.inheritanceToPalace === 'number' && Number.isFinite(rawStats.inheritanceToPalace)
            ? { inheritanceToPalace: Math.max(0, Math.floor(rawStats.inheritanceToPalace)) }
            : {}),
          ...(typeof rawStats.trustsReleased === 'number' && Number.isFinite(rawStats.trustsReleased)
            ? { trustsReleased: Math.max(0, Math.floor(rawStats.trustsReleased)) }
            : {}),
          ...(typeof rawStats.unburiedGraves === 'number' && Number.isFinite(rawStats.unburiedGraves)
            ? { unburiedGraves: Math.max(0, Math.floor(rawStats.unburiedGraves)) }
            : {}),
          ...(typeof rawStats.sickCitizens === 'number' && Number.isFinite(rawStats.sickCitizens)
            ? { sickCitizens: Math.max(0, Math.floor(rawStats.sickCitizens)) }
            : {}),
          ...(typeof rawStats.newIllnessCases === 'number' && Number.isFinite(rawStats.newIllnessCases)
            ? { newIllnessCases: Math.max(0, Math.floor(rawStats.newIllnessCases)) }
            : {}),
          ...(typeof rawStats.recoveredCitizens === 'number' && Number.isFinite(rawStats.recoveredCitizens)
            ? { recoveredCitizens: Math.max(0, Math.floor(rawStats.recoveredCitizens)) }
            : {}),
          ...(typeof rawStats.diseaseDeaths === 'number' && Number.isFinite(rawStats.diseaseDeaths)
            ? { diseaseDeaths: Math.max(0, Math.floor(rawStats.diseaseDeaths)) }
            : {}),
          ...(typeof rawStats.clinicFeesCollected === 'number' && Number.isFinite(rawStats.clinicFeesCollected)
            ? { clinicFeesCollected: Math.max(0, Math.floor(rawStats.clinicFeesCollected)) }
            : {}),
          ...(typeof rawStats.clinicFeesWaived === 'number' && Number.isFinite(rawStats.clinicFeesWaived)
            ? { clinicFeesWaived: Math.max(0, Math.floor(rawStats.clinicFeesWaived)) }
            : {}),
          ...(typeof rawStats.medicineUsed === 'number' && Number.isFinite(rawStats.medicineUsed)
            ? { medicineUsed: Math.max(0, Math.floor(rawStats.medicineUsed)) }
            : {}),
          ...(typeof rawStats.medicineStockTotal === 'number' && Number.isFinite(rawStats.medicineStockTotal)
            ? { medicineStockTotal: Math.max(0, Math.floor(rawStats.medicineStockTotal)) }
            : {}),
          // Chain Step 3, element 2: the stall snapshot — preserved
          // here too, mirroring save.ts. Without it the "stalled a
          // full month" signal could never fire after a load, because
          // the previous month's snapshot would always read absent.
          // Silver-price correction stats — preserved on hydrate.
          ...(typeof rawStats.exportRevenue === 'number' && Number.isFinite(rawStats.exportRevenue) ? { exportRevenue: Math.max(0, rawStats.exportRevenue) } : {}),
          ...(typeof rawStats.exportUnits === 'number' && Number.isFinite(rawStats.exportUnits) ? { exportUnits: Math.max(0, Math.floor(rawStats.exportUnits)) } : {}),
          ...(typeof rawStats.importCost === 'number' && Number.isFinite(rawStats.importCost) ? { importCost: Math.max(0, rawStats.importCost) } : {}),
          ...(typeof rawStats.importUnits === 'number' && Number.isFinite(rawStats.importUnits) ? { importUnits: Math.max(0, Math.floor(rawStats.importUnits)) } : {}),
          ...(typeof rawStats.livingBasketIndex === 'number' && Number.isFinite(rawStats.livingBasketIndex) ? { livingBasketIndex: Math.max(0, Math.floor(rawStats.livingBasketIndex)) } : {}),
          ...(typeof rawStats.wageFloorGold === 'number' && Number.isFinite(rawStats.wageFloorGold) ? { wageFloorGold: Math.max(0, rawStats.wageFloorGold) } : {}),
          ...(typeof rawStats.projectLandTaxCollected === 'number' && Number.isFinite(rawStats.projectLandTaxCollected) ? { projectLandTaxCollected: Math.max(0, Math.floor(rawStats.projectLandTaxCollected)) } : {}),
          ...(typeof rawStats.projectLandsTaxed === 'number' && Number.isFinite(rawStats.projectLandsTaxed) ? { projectLandsTaxed: Math.max(0, Math.floor(rawStats.projectLandsTaxed)) } : {}),
          ...(typeof rawStats.projectTaxUncollected === 'number' && Number.isFinite(rawStats.projectTaxUncollected) ? { projectTaxUncollected: Math.max(0, Math.floor(rawStats.projectTaxUncollected)) } : {}),
          ...(sanitizeProjectTaxStatements(rawStats.projectTaxStatements) !== undefined
            ? { projectTaxStatements: sanitizeProjectTaxStatements(rawStats.projectTaxStatements) }
            : {}),
          // V3.76: allowance lines preserved on hydrate, mirroring save.ts.
          ...(typeof rawStats.livingAllowancePaid === 'number' && Number.isFinite(rawStats.livingAllowancePaid) ? { livingAllowancePaid: Math.max(0, Math.floor(rawStats.livingAllowancePaid)) } : {}),
          ...(typeof rawStats.livingAllowanceHouseholds === 'number' && Number.isFinite(rawStats.livingAllowanceHouseholds) ? { livingAllowanceHouseholds: Math.max(0, Math.floor(rawStats.livingAllowanceHouseholds)) } : {}),
          ...(typeof rawStats.livingAllowanceDue === 'number' && Number.isFinite(rawStats.livingAllowanceDue) ? { livingAllowanceDue: Math.max(0, Math.floor(rawStats.livingAllowanceDue)) } : {}),
          ...(Array.isArray(rawStats.stalledChainSlots)
            ? {
                stalledChainSlots: rawStats.stalledChainSlots.filter(
                  (k): k is string =>
                    typeof k === 'string' && /^\d+:[01]$/.test(k)
                ),
              }
            : {}),
          // Food-shortage causes + roots — preserved here too,
          // mirroring save.ts; without it the advisor's recorded
          // reason and deep-link root vanished after any load.
          ...(Array.isArray(rawStats.foodShortageCauses)
            ? (() => {
                const kept = rawStats.foodShortageCauses
                  .map((c, i) => ({ c, i }))
                  .filter(
                    (e): e is { c: string; i: number } =>
                      typeof e.c === 'string' && e.c.length > 0
                  )
                  .slice(0, 6);
                return {
                  foodShortageCauses: kept.map((e) => e.c.slice(0, 300)),
                  foodShortageCauseRoots: kept.map(({ i }) => {
                    const root = Array.isArray(rawStats.foodShortageCauseRoots)
                      ? rawStats.foodShortageCauseRoots[i]
                      : null;
                    return typeof root === 'string' && root in THEMES
                      ? (root as ThemeId)
                      : null;
                  }),
                };
              })()
            : {}),
        }
      : createZeroLastMonthStats();

  // Tier 3 (E2/E8): warehouse, prices and trade volumes are cleaned
  // BEFORE the needs evaluation reads them — forged stock or prices
  // can no longer inflate satisfaction, and the inflation index is
  // recomputed from the cleaned prices, never trusted from the save.
  const cleanedWarehouse = sanitizeWarehouseOnHydrate(saved.warehouse);
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
  // bound — a save carrying more hide stock than its documented
  // slaughter cycles produced (minus tannery consumption) is cut here,
  // after BOTH the warehouse and the chain state are cleaned (the cap
  // needs the stores and the in-flight legs too, so an honest kingdom
  // never loses a hide it earned).
  const hydratedChains = sanitizeChainStateOnHydrate(
    saved.chains, cleanPrivate.cubes, sanitized.citizens, totalMonths);
  // Decision 136: the level-2 grant record hydrates by its own strict
  // sanitizer; a credited grant is a documented hide source for the
  // slaughter-cycle cap below (its 500 hides are never confiscated).
  const hydratedLevel2Grant = sanitizeLevel2GrantOnHydrate(saved.level2Grant);
  const hydratedSystemNotices = sanitizeSystemNoticesOnHydrate(saved.systemNotices);
  const cappedHide = capHideToDocumentedCycles(
    cleanedWarehouse,
    hydratedChains.totals,
    hydratedChains.stores,
    hydratedChains.jobs,
    hydratedLevel2Grant ? LEVEL2_GRANT_AMOUNT : 0
  );
  const cappedWarehouse = cappedHide.warehouse;
  hydratedChains.stores = cappedHide.stores;
  hydratedChains.jobs = cappedHide.jobs;
  const savedPgLevel = sanitizePersonalGoalState(saved.personalGoal)?.level ?? 1;
  const safeLevel: 1 | 2 = saved.level === 2 || savedPgLevel >= 2 ? 2 : 1;
  const cleanedPrices = sanitizePricesOnHydrate(saved.prices, safeLevel);
  const cleanedPreviousPrices = sanitizePricesOnHydrate(
    saved.previousPrices,
    safeLevel
  );
  const cleanedInflationIndex = computeInflationIndex(cleanedPrices);

  const hydratedCitizenWealth = sumCitizenWealth(syncedAds.citizens);
  const taxMoodDelta = computeTaxMoodDelta(
    taxPolicy,
    hydratedCitizenWealth,
    safePop
  );
  const evalNeeds = computeNeedsAndSatisfaction(
    finalCubes,
    cappedWarehouse,
    safePop,
    saved.hungerFlag,
    taxMoodDelta,
    syncedAds.citizens,
    totalMonths
  );

  const defaultObjectives = createInitialObjectives();
  const mergedObjectives = defaultObjectives.map((def) => {
    const found = saved.objectives?.find((o) => o.id === def.id);
    if (!found) return def;
    const completed = Boolean(found.completed);
    // V3.241: a ready-but-unpressed reward («استلم الجائزة») must
    // survive reload — dropping rewardReady here silently ate the
    // player's unclaimed gold. Only an explicit true on a completed
    // objective with a real reward revives; an OLD save with no
    // rewardReady field was auto-paid in its day and stays paid.
    const rewardReady =
      completed && found.rewardReady === true && def.rewardGold > 0;
    return { ...def, completed, ...(rewardReady ? { rewardReady: true } : {}) };
  });

  const rawSavedLedger = Array.isArray(saved.ledger)
    ? trimLedgerEntries(saved.ledger)
    : [];
  for (const entry of rawSavedLedger) {
    if (entry && typeof entry.id === 'string') {
      const match = /^led-\d+-(\d+)/.exec(entry.id);
      if (match) {
        const seq = Number(match[1]);
        if (Number.isFinite(seq) && seq > ledgerCounter) {
          ledgerCounter = seq;
        }
      }
    }
  }
  const seenLedgerIds = new Set<string>();
  const savedLedger = rawSavedLedger.map((entry) => {
    let id =
      typeof entry.id === 'string' && entry.id.length > 0
        ? entry.id
        : `led-${entry.day}-${++ledgerCounter}`;
    if (seenLedgerIds.has(id)) {
      ledgerCounter += 1;
      id = `led-${entry.day}-${ledgerCounter}`;
    }
    seenLedgerIds.add(id);
    // Tier 3 (E8, RED-14): ledger amounts are display truth — a forged
    // 1e12 entry would lie in the gold audit forever. Cleaned signed.
    const amount = cleanSignedAmount(entry.amount);
    const amountSilver = typeof entry.amountSilver === 'number' && Number.isFinite(entry.amountSilver)
      ? cleanSignedAmount(entry.amountSilver / 100) * 100
      : undefined;
    const memoSilver = typeof entry.memoSilver === 'number' && Number.isFinite(entry.memoSilver)
      ? Math.max(0, cleanSignedAmount(entry.memoSilver / 100) * 100)
      : undefined;
    const cp = entry.monthCheckpoint;
    const monthCheckpoint = cp && typeof cp === 'object'
      ? {
          monthStart: typeof cp.monthStart === 'number' && Number.isFinite(cp.monthStart)
            ? Math.max(0, Math.floor(cp.monthStart)) : 0,
          inSilver: Math.max(0, cleanSignedAmount((cp.inSilver || 0) / 100) * 100),
          outSilver: Math.max(0, cleanSignedAmount((cp.outSilver || 0) / 100) * 100),
          treasuryInSilver: Math.max(0, cleanSignedAmount((cp.treasuryInSilver || 0) / 100) * 100),
          treasuryOutSilver: Math.max(0, cleanSignedAmount((cp.treasuryOutSilver || 0) / 100) * 100),
          memoDueSilver: Math.max(0, cleanSignedAmount((cp.memoDueSilver || 0) / 100) * 100),
          memoTaxSilver: Math.max(0, cleanSignedAmount((cp.memoTaxSilver || 0) / 100) * 100),
        }
      : undefined;
    return {
      ...entry,
      id,
      amount,
      ...(amountSilver !== undefined ? { amountSilver } : {}),
      ...(memoSilver !== undefined ? { memoSilver } : {}),
      ...(monthCheckpoint ? { monthCheckpoint } : {}),
    };
  });

  syncGoldLedgerCounter(savedLedger);

  // Tier 3 (E8, RED-14): the saved next-id may exceed the sanitized
  // registry by at most a bounded headroom — a forged 1e12 can no
  // longer shove every future citizen id into absurdity.
  const nextCitizenId = Math.max(
    sanitized.nextCitizenId,
    Math.min(
      sanitized.nextCitizenId + 1_000_000,
      typeof saved.nextCitizenId === 'number' && Number.isFinite(saved.nextCitizenId)
        ? Math.floor(saved.nextCitizenId)
        : 1
    )
  );

  // V3.477: return shield bounded to its granted window (see
  // cleanAbsenceShield) — a forged far-future day loaded as a
  // permanent defection shield.
  const hydratedAbsenceShield = cleanAbsenceShield(
    saved.absenceShieldFloor,
    saved.absenceShieldUntilDay,
    safeDay,
    nextCitizenId
  );

  const hydratedEmbassyPlots = sanitizeEmbassyPlotsOnHydrate(
    saved.embassyPlots,
    cleanPrivate.cubes,
    saved.camp?.cubeId ?? null
  );
  const embassyCubeIds =
    hydratedEmbassyPlots.length > 0
      ? new Set(hydratedEmbassyPlots.map((p) => p.cubeId))
      : undefined;

  const hydratedCamp = sanitizeArrivalCampOnHydrate(
    syncedAds.citizens,
    cleanPrivate.cubes,
    totalMonths,
    saved.camp,
    embassyCubeIds
  );
  const hydratedProvinces = computeProvinces({
    cubes: finalCubes,
    citizens: hydratedCamp.citizens,
    population: safePop,
    totalMonths,
  });
  const hydratedProvinceEvents = sanitizeProvinceEventsOnHydrate(
    saved.provinceEvents,
    cleanPrivate.cubes.length
  );

  // Sheikh fix (audit item 3) — bank-loan migration at hydrate. The
  // sanitizer converts every stored contract to the qard-hasan form
  // (obligation recomputed as exactly the principal — the increase
  // is cancelled on everything not yet paid; a contract already paid
  // up to its principal settles as repaid). The increase an old
  // contract had already collected above its principal is refunded
  // palace → treasury here, capped by the palace's real gold (any
  // unreturnable part is simply never collected). And a land pledge
  // marker survives only while it names a live pledge — an active
  // qard hasan or the Istisna' facility's own marker; a marker left
  // behind by a settled or migrated contract is released.
  const hydratedBankLoans = sanitizeBankLoansOnHydrate(saved.bankLoans);
  const hydratedPalaceBase = sanitizePalaceOfPeopleOnHydrate(
    saved.palaceOfPeople,
    PALACE_START_GOLD
  );
  const bankMigrationRefund = Math.min(
    bankLoanMigrationRefundDue(saved.bankLoans),
    hydratedPalaceBase.gold
  );
  const hydratedPalace =
    bankMigrationRefund > 0
      ? {
          ...hydratedPalaceBase,
          gold: hydratedPalaceBase.gold - bankMigrationRefund,
        }
      : hydratedPalaceBase;
  const livePledgeLoanIds = new Set(
    hydratedBankLoans.filter((l) => l.status === 'active').map((l) => l.id)
  );
  const reconciledCubes = finalCubes.map((c) =>
    c.collateralLoanId != null &&
    c.collateralLoanId !== ISTISNA_COLLATERAL_ID &&
    !livePledgeLoanIds.has(c.collateralLoanId)
      ? { ...c, collateralLoanId: null }
      : c
  );

  const hydratedState: GameState = {
    cubes: reconciledCubes,
    warehouse: cappedWarehouse,
    gold: cleanAmount(saved.gold) + bankMigrationRefund,
    population: safePop,
    satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(arrears, hydratedIstisna, saved.salarySystem?.unpaidSilver), safePop),
    reputation:
      typeof saved.reputation === 'number' && Number.isFinite(saved.reputation)
        ? Math.max(0, Math.min(100, saved.reputation))
        : STARTING_REPUTATION,
    hungerFlag: Boolean(saved.hungerFlag),
    needs: evalNeeds.needs,
    day: safeDay,
    tickInDay: Math.floor(
      sanitizeClockOnHydrate(saved.clock).secondsOfDay /
        CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
    ),
    clock: sanitizeClockOnHydrate(saved.clock),
    prices: cleanedPrices,
    previousPrices: cleanedPreviousPrices,
    // Mega-audit Tier 6 (F5): the bourse's memory survives save/load
    // through its whitelist — a forged trend is dropped, and a legacy
    // save simply starts remembering from its next rollover.
    priceHistory: sanitizeBourseHistoryOnHydrate(saved.priceHistory, 1, true),
    stockHistory: sanitizeBourseHistoryOnHydrate(saved.stockHistory, 0),
    soldHistory: sanitizeBourseHistoryOnHydrate(saved.soldHistory, 0),
    bourseCoverDays: sanitizeCoverDaysOnHydrate(saved.bourseCoverDays),
    marketStory: sanitizeMarketStoryOnHydrate(saved.marketStory),
    dailyBought: sanitizeTradeVolumesOnHydrate(saved.dailyBought),
    dailySold: sanitizeTradeVolumesOnHydrate(saved.dailySold),
    livePressure: saved.livePressure && typeof saved.livePressure === 'object' ? saved.livePressure : undefined,
    bourseReceipts:
      saved.bourseReceipts && typeof saved.bourseReceipts === 'object'
      && Number.isInteger(saved.bourseReceipts.seq) && saved.bourseReceipts.seq >= 0
      && typeof saved.bourseReceipts.headHash === 'string'
      && saved.bourseReceipts.lastByResource && typeof saved.bourseReceipts.lastByResource === 'object'
      && saved.bourseReceipts.volumeToday && typeof saved.bourseReceipts.volumeToday === 'object'
        ? saved.bourseReceipts
        : undefined,
    materialLedger: sanitizeMaterialLedgerOnHydrate(saved.materialLedger),
    offlineRngState: typeof saved.offlineRngState === 'number'
      && Number.isFinite(saved.offlineRngState)
      ? saved.offlineRngState >>> 0 : undefined,
    counterHighWater: saved.counterHighWater
      && typeof saved.counterHighWater === 'object'
      ? {
          police: Math.max(1, Math.floor(saved.counterHighWater.police) || 1),
          goldLedger: Math.max(1, Math.floor(saved.counterHighWater.goldLedger) || 1),
          privateAd: Math.max(1, Math.floor(saved.counterHighWater.privateAd) || 1),
        }
      : undefined,
    liveInstantToday: saved.liveInstantToday && typeof saved.liveInstantToday === 'object'
      ? { bought: sanitizeTradeVolumesOnHydrate(saved.liveInstantToday.bought), sold: sanitizeTradeVolumesOnHydrate(saved.liveInstantToday.sold) }
      : undefined,
    tickerMessage: saved.tickerMessage || STRINGS.bourse.defaultTicker,
    level: safeLevel,
    objectives: mergedObjectives,
    // Event-driven registration: the chronicle revives only when the
    // save truly carries valid milestone entries (absent stays absent).
    ...(sanitizeChronicleOnHydrate(saved.chronicle)
      ? { chronicle: sanitizeChronicleOnHydrate(saved.chronicle) }
      : {}),
    ...(sanitizeBridges(saved.bridges).length > 0
      ? { bridges: sanitizeBridges(saved.bridges) }
      : {}),
    villagesJoined: cleanVillagesJoined(saved.villagesJoined),
    lastJoinedVillageCubeId: null,
    lastJoinedVillageSeq: 0,
    // V3.459: pending milestone banners revive across a reload —
    // the unlock banner only at level 2, the completion banner only
    // with its own shown record, so a forged banner invents nothing.
    level2UnlockedNotice: safeLevel === 2 && saved.level2UnlockedNotice === true,
    level2CompletedNotice:
      Boolean(saved.level2CompletedShown) && saved.level2CompletedNotice === true,
    level2CompletedShown: Boolean(saved.level2CompletedShown),
    // Decision 136: present ONLY when the save truly carries them —
    // an uncredited kingdom stays byte-identical to a pre-grant save.
    ...(hydratedLevel2Grant ? { level2Grant: hydratedLevel2Grant } : {}),
    ...(hydratedSystemNotices ? { systemNotices: hydratedSystemNotices } : {}),
    muted: Boolean(saved.muted),
    lastSavedAt: saved.lastSavedAt,
    trustedSavedAt:
      typeof saved.trustedSavedAt === 'number' &&
      Number.isFinite(saved.trustedSavedAt)
        ? Math.trunc(saved.trustedSavedAt)
        : undefined,
    // V3.279: exact boolean only — a forged truthy value must not
    // suppress a legitimate trusted absence.
    absenceForfeitPendingAnchor:
      saved.absenceForfeitPendingAnchor === true ? true : undefined,
    absenceShieldFloor: hydratedAbsenceShield?.floor,
    absenceShieldUntilDay: hydratedAbsenceShield?.untilDay,
    toasts: [],
    pendingAudioCue: null,
    citizenWealth: hydratedCitizenWealth,
    arrears,
    // V3.463: settlement money is recorded in gold as silver/100,
    // so it revives on the copper step — flooring hid sub-gold
    // unpaid debt and rewrote the statement on every re-entry.
    lastPayroll:
      saved.lastPayroll && typeof saved.lastPayroll === 'object'
        ? {
            day: cleanAmount(saved.lastPayroll.day),
            workers: cleanAmount(saved.lastPayroll.workers),
            due: Math.max(0, cleanSignedAmount(saved.lastPayroll.due)),
            paid: Math.max(0, cleanSignedAmount(saved.lastPayroll.paid)),
            crewDue: Math.max(0, cleanSignedAmount(saved.lastPayroll.crewDue)),
            crewPaid: Math.max(0, cleanSignedAmount(saved.lastPayroll.crewPaid)),
            unpaidDebt: Math.max(0, cleanSignedAmount(saved.lastPayroll.unpaidDebt)),
            treasuryBefore: Math.max(0, cleanSignedAmount(saved.lastPayroll.treasuryBefore)),
            palaceCover: Math.max(0, cleanSignedAmount(saved.lastPayroll.palaceCover)),
            palaceExhausted: Boolean(saved.lastPayroll.palaceExhausted),
          }
        : null,
    // Wage system, hydrate-sanitized under Tier 3's rules by the one
    // shared sanitizer (payroll.ts): an unknown mode falls back to
    // the pre-choice default 'daily', a lock forged into the far
    // future is clamped to at most one lock period from now, a
    // pending switch survives only as a valid mode with a bounded
    // effective month, and the arrears remainder/accumulators are
    // bounded — a tampered save can neither invent a system nor
    // jail the king out of his own choice forever.
    salarySystem: sanitizeSalarySystemOnHydrate(saved.salarySystem, totalMonths),
    // S1 — King's Currency: sanitized on hydrate (bounded, clamped,
    // coverage-repaired); absent on pre-S1 saves = locked genesis.
    kingsCoin: sanitizeKingsCoinOnHydrate(saved.kingsCoin, totalMonths),
    // V3.1449: claimed tutorial gifts restored, cleaned at the
    // trust boundary — real step ids only, each once, so a
    // reload or forged save never pays a gift twice.
    tutorialClaimed: Array.isArray(saved.tutorialClaimed)
      ? [...new Set(saved.tutorialClaimed.filter(
          (id): id is string => typeof id === 'string' &&
            !!tutorialStepById(id)))]
      : [],
    // V3.1450: paid advisor restored, cleaned at the trust
    // boundary — a real boolean and a paid month never in the
    // future, so a reload keeps the help already paid for and
    // a forged save invents no free months.
    advisorHelp:
      saved.advisorHelp &&
      typeof saved.advisorHelp.enabled === 'boolean' &&
      Number.isFinite(saved.advisorHelp.paidMonth)
        ? {
            enabled: saved.advisorHelp.enabled,
            paidMonth: Math.max(-1, Math.min(totalMonths,
              Math.floor(saved.advisorHelp.paidMonth))),
          }
        : undefined,
    openGoals: sanitizeOpenGoalsOnHydrate(saved.openGoals),
    // V3.281: recorded diamond balance, cleaned at the trust
    // boundary — absent on legacy saves = zero, forged = zero/capped.
    adminDiamondCredit: cleanDiamondCredit(saved.adminDiamondCredit),
    // V3.457: grant bookkeeping + hotel guests, cleaned at the
    // trust boundary — absent on legacy saves = none claimed yet,
    // forged values grant nothing and record nobody.
    claimedGrantIds: sanitizeClaimedGrantIdsOnHydrate(saved.claimedGrantIds),
    promoProExpiresAt: cleanPromoInstant(saved.promoProExpiresAt),
    promoProPermanent: saved.promoProPermanent === true ? true : undefined,
    promoProRevokedAppliedAt: cleanPromoInstant(saved.promoProRevokedAppliedAt),
    promoSkinGrants: sanitizePromoSkinGrantsOnHydrate(saved.promoSkinGrants),
    hotelGuests: sanitizeHotelGuestsOnHydrate(saved.hotelGuests),
    // Wage floor, hydrate-migrated (board repair V1): the floor is
    // LIVE at the current scale, so a legacy stored 0 (the Tier 4
    // un-issued decree) migrates to the genesis default 12, a real
    // decree inside [12, MINIMUM_WAGE_DECREE_MAX] is kept, and a
    // forged absurdity collapses to 12 — never to a wage bill the
    // kingdom cannot owe.
    minimumWageGold: migrateMinimumWageGold(saved.minimumWageGold),
    worldDemand: sanitizeWorldDemandState(saved.worldDemand),
    wageIndex: sanitizeWageIndexState(saved.wageIndex),
    kingdomPath: sanitizeKingdomPathState(saved.kingdomPath),
    defection: saved.defection ? sanitizeDefectionBookOnHydrate(saved.defection, totalMonths) : undefined,
    economyShadow: sanitizeEconomyShadow(saved.economyShadow),
    personalGoal: (() => {
      const pg = sanitizePersonalGoalState(saved.personalGoal) ?? createPersonalGoalState();
      // One level: a kingdom already at level 2 keeps level 2 in the
      // XP track too (never reset to 1 by the newer system).
      return { ...pg, level: Math.max(pg.level, safeLevel) };
    })(),
    // The treasury's silver purse: a bounded fraction (0-99);
    // anything else is not a purse.
    treasurySilver:
      typeof saved.treasurySilver === 'number' &&
      Number.isFinite(saved.treasurySilver)
        ? Math.min(99.5, Math.max(0, Math.round(saved.treasurySilver * 2) / 2))
        : 0,
    dailyShopGold: cleanAmount(saved.dailyShopGold),
    inflationIndex: cleanedInflationIndex,
    ledger: savedLedger,
    // V3.480: bounded to totalMonths + 1 (rollover warns before
    // the monthly processor lifts the total) — a forged future
    // stamp silenced the inflation warning forever.
    lastInflationWarnMonth: cleanWarnMonth(saved.lastInflationWarnMonth, totalMonths + 1),
    citizens: hydratedCamp.citizens,
    nextCitizenId,
    totalMonths,
    officeFaxes: savedOfficeFaxes,
    policeRecords: sanitized.policeRecords,
    lastMonthStats,
    monthlyBusinessTax:
      typeof saved.monthlyBusinessTax === 'number' &&
      Number.isFinite(saved.monthlyBusinessTax)
        ? Math.max(0, Math.floor(saved.monthlyBusinessTax))
        : 0,
    landRequests: cleanPrivate.landRequests,
    // V3.98: financing contracts survive hydrate — dropping them turned
    // musharaka/qard advances into free money and erased founder debt.
    investmentContracts: sanitizeInvestmentContractsOnHydrate(
      saved.investmentContracts,
      new Set(sanitized.citizens.map((c) => c.id))
    ),
    supplyContracts: sanitizeSupplyContractsOnHydrate(
      saved.supplyContracts,
      new Set(sanitized.citizens.map((c) => c.id))
    ),
    materialRequests: sanitizeMaterialRequestsOnHydrate(saved.materialRequests),
    privateAds: syncedAds.privateAds,
    // V3.479: bounded to the saved totalMonths — a future stamp is
    // impossible honestly and drops to never-ran, never a freeze.
    lastSpentMonth: cleanLastSpentMonth(saved.lastSpentMonth, totalMonths),
    palaceOfPeople: hydratedPalace,
    bankTrust:
      typeof saved.bankTrust === 'number'
        ? Math.max(0, Math.min(100, Math.floor(saved.bankTrust)))
        : TRUST_START,
    bankLoans: hydratedBankLoans,
    constructionIstisna: hydratedIstisna,
    valveConstructionMonth: hydratedValveMonth,
    valveConstructionReleased: hydratedValveReleased,
    peoplesBank: saved.peoplesBank
      ? sanitizePeoplesBankOnHydrate(saved.peoplesBank)
      : {
          gold: BANK_START_GOLD,
          portfolio: {},
          totalTrades: 0,
          lastTradeMonth: null,
          lastTradeAr: null,
        },
    // V3.480: bounded to totalMonths — a forged future stamp
    // silenced the bank net-worth fax forever.
    lastBankNetWorthWarnMonth: cleanWarnMonth(saved.lastBankNetWorthWarnMonth, totalMonths),
    advisorBriefing,
    // Daily secretary: serialized only when present (see save.ts) —
    // an empty list hydrates back to absent, never to a stored [].
    ...(advisorDailyBriefings.length > 0
      ? { advisorDailyBriefings }
      : {}),
    ...(advisorDailySnapshot ? { advisorDailySnapshot } : {}),
    taxPolicy,
    // Politics substrate: only a literal true in the save revives it.
    ...(saved.politicsEnabled === true ? { politicsEnabled: true as const } : {}),
    decrees,
    provinces: hydratedProvinces,
    camp: hydratedCamp.camp,
    pendingArrivals: hydratedCamp.pendingArrivals,
    provinceEvents: hydratedProvinceEvents,
    lastDefectedCubeId: null,
    lastDefectedSeq: 0,
    myWorldPos: saved.myWorldPos ?? null,
    kingdomNameAr: saved.kingdomNameAr,
    rulerName: saved.rulerName,
    embassyPlots: hydratedEmbassyPlots,
    borderOpen: saved.borderOpen !== false,
    visaHistory: Array.isArray(saved.visaHistory)
      ? saved.visaHistory.slice(-40)
      : [],
    // V3.476: claim replay guards bounded — a forged far-future
    // guard locked every later collection out forever.
    lastMarketClaimAt: cleanClaimInstant(saved.lastMarketClaimAt),
    lastEmbassyPaymentAt: cleanClaimInstant(saved.lastEmbassyPaymentAt),
    // V3.460: pending import units revive only with the paid sink
    // beside them — forged units with no sink invent no purchase.
    lastImportedFoodUnits:
      lastMonthStats.importSink > 0
        ? cleanCounter(saved.lastImportedFoodUnits, 1_000_000)
        : 0,
    prayerLog: sanitizePrayerLogOnHydrate(saved.prayerLog),
    lastPrayerTriggerKey: sanitizeLastPrayerTriggerKeyOnHydrate(
      saved.lastPrayerTriggerKey
    ),
    prayerBonusPool: sanitizePrayerBonusPoolOnHydrate(saved.prayerBonusPool),
    // V3.461: the pending session revives only against real
    // citizens, a real player mosque and its fired trigger key —
    // before this a reload cancelled it while the key stayed saved.
    activePrayer: sanitizeActivePrayerOnHydrate(
      saved.activePrayer,
      hydratedCamp.citizens,
      reconciledCubes,
      sanitizeLastPrayerTriggerKeyOnHydrate(saved.lastPrayerTriggerKey)
    ),
    prayerBanner: null,
    eternalRecord: hydratedEternalRecord,
    departureRecord: hydratedDepartureRecord,
    lastFoodGuideDays: hydratedFoodGuideDays,
    lastFoodGuidePopulation: hydratedFoodGuidePopulation,
    visualSelection: sanitizeVisualSelectionOnHydrate(saved.visualSelection),
    lastDeathMonth:
      typeof saved.lastDeathMonth === 'number' &&
      Number.isFinite(saved.lastDeathMonth)
        ? Math.trunc(saved.lastDeathMonth)
        : -1,
    chains: hydratedChains,
    populationLedger: sanitizePopulationLedgerOnHydrate(saved.populationLedger),
    estates: hydratedEstates,
    cemetery: hydratedCemetery,
    inheritanceTrusts: hydratedTrustsMirror,
    inheritanceTrustsSilver: hydratedTrustsSilver,
    assetShares: hydratedAssetShares,
    shareOffers: hydratedShareOffers,
    decisionLog: hydratedDecisionLog,
    // Chain Step 5: the learning flag restores only when the save
    // truly carries it on (absent stays absent — the flag law).
    citizenLearningEnabled: saved.citizenLearningEnabled === true ? true : undefined,
    movementLayerEnabled: saved.movementLayerEnabled === true ? true : undefined,
    // V3.275 migration: story missions are live for every kingdom.
    // An already-on save keeps its sanitized book; an old save
    // without the flag starts from a clean baseline observed at
    // its current day — no retroactive mission, queued reward or
    // invented fund money, and a flagless book is never trusted.
    scenarioEnabled: true,
    scenario:
      saved.scenarioEnabled === true
        ? sanitizeScenarioStateOnHydrate(saved.scenario, safeDay)
        : { ...createScenarioState(), lastObservedDay: safeDay },
    cultureVector: hydratedCulture.vector,
    cultureLedger: hydratedCulture.ledger,
    mizanSnapshots: sanitizeMizanSnapshotsOnHydrate(saved.mizanSnapshots),
    wagePressure: sanitizeWagePressureOnHydrate(saved.wagePressure),
    health: hydratedHealth,
    reservedByResource: sanitizeReservedOnHydrate(saved.reservedByResource),
    appliedMarketReceiptIds: sanitizeAppliedReceiptIdsOnHydrate(
      saved.appliedMarketReceiptIds
    ),
  };
  // Decision 136 — RETROACTIVE migration on load: a kingdom already
  // at level 2 whose real record lacks the grant is credited here,
  // silently and exactly once (the record the credit writes is what
  // every later load reads). Level-1 kingdoms are untouched.
  const grantedState = ensureLevel2Grant(hydratedState);
  // Event-driven registration at the session boundary (owner defect
  // 2026-12-05 21:05): a save whose world already satisfies an
  // objective — built last session, grown offline, or arrived from the
  // cloud — registers it AT LOAD, in this same step: completion, the
  // achievement toast and the ledger record are written before the
  // first frame, not whenever a later action happens to evaluate.
  // Emergent milestones the world already shows are recorded too.
  // When nothing is newly satisfied, evaluation completes nothing and
  // the hydrated values pass through unchanged.
  // V3.461: a revived session keeps its id — the counter never
  // reissues it to the next prayer.
  if (hydratedState.activePrayer) {
    prayerSessionCounter = Math.max(
      prayerSessionCounter, hydratedState.activePrayer.id
    );
  }
  reseedPoliceRecordSeq(hydratedState.policeRecords, hydratedState.counterHighWater?.police);
  reseedGoldLedgerCounter(hydratedState.ledger, hydratedState.counterHighWater?.goldLedger);
  reseedPrivateAdSeq(hydratedState.privateAds, hydratedState.counterHighWater?.privateAd);
  const evaluated = recordEmergentMilestones(
    evaluateObjectivesAndProgression(grantedState)
  );
  // V3.96: hydrate is a reconciliation gate — a forged/divergent ledger
  // is rebuilt from operational positions, never trusted as extra stock.
  return {
    ...evaluated,
    materialLedger: reconcileMaterialLedger(
      evaluated, evaluated.materialLedger, evaluated.chains.tick),
  };
}

function isObjectiveSatisfied(state: GameState, objectiveId: string): boolean {
  switch (objectiveId) {
    // V3.573: both slots — a farm/sea built in a cube's second
    // slot is built, exactly as the pair-trap guard and the
    // cemetery objective already read it.
    case 'build_sea':
      return state.cubes.some(
        (c) =>
          c.owner === 'player' &&
          (c.themeId === 'sea' || c.secondThemeId === 'sea')
      );
    case 'build_farm':
      return state.cubes.some(
        (c) =>
          c.owner === 'player' &&
          (c.themeId === 'farm' || c.themeId === 'wheat_farm' ||
            c.secondThemeId === 'farm' || c.secondThemeId === 'wheat_farm')
      );
    case 'hold_30_food':
      // V3.1353: reachable food only — a locked warehouse feeds
      // nobody and completes nothing; a staffed shelf really held
      // counts. Water never counts.
      return reachableFoodTotal(state) >= LEVEL_1_FOOD_TARGET;
    case 'reach_60_satisfaction':
      return state.satisfaction >= LEVEL_1_SATISFACTION_TARGET;
    case 'reach_25_pop':
      return state.population >= LEVEL_2_POPULATION_TARGET;
    case 'own_15_cubes':
      return (
        state.cubes.filter((c) => c.owner === 'player').length >=
        LEVEL_2_CUBES_TARGET
      );
    case 'hold_200_gold':
      return state.gold >= LEVEL_2_GOLD_TARGET;
    case 'build_cemetery':
      return state.cubes.some(
        (c) =>
          c.owner === 'player' &&
          (c.themeId === 'cemetery' || c.secondThemeId === 'cemetery')
      );
    default:
      return false;
  }
}

/**
 * Mega-audit Tier 3 anti-cheat: attach the tamper notice to a fresh
 * state after a rejected save, so the player learns — in plain words —
 * why their kingdom restarted. Used by the storage entry point.
 */
export function appendSaveTamperNotice(state: GameState): GameState {
  return {
    ...state,
    toasts: appendToasts(state.toasts, [
      createToast(STRINGS.toasts.saveTamperedNotice, 'warning'),
    ]),
  };
}

/** V3.410 owner: tents and unemployment must react when a house,
 * hotel or workplace is built — not at month-end. Same housing and
 * labor rules, run immediately, then the camp is re-synced so tents
 * visibly decrease in the same press. */
function settleHousingAndJobsNow(state: GameState): GameState {
  const housing = runHousingOffice(state.citizens, state.cubes, state.totalMonths, state.policeRecords, state.officeFaxes);
  const labor = runDailyLaborMatching({
    citizens: housing.citizens, cubes: state.cubes, population: state.population,
    totalMonths: state.totalMonths, privateAds: state.privateAds,
    minimumWageGold: state.minimumWageGold, wagePressure: state.wagePressure.factors,
  });
  const campSync = syncArrivalCamp(labor.citizens, state.cubes, state.totalMonths, state.camp?.cubeId ?? null);
  const moved = housing.housingGranted + housing.hotelGranted;
  const hired = labor.crownAssigned + labor.privateFilled;
  const notes: string[] = [];
  if (housing.housingGranted > 0) notes.push(`${familiesHousedCountAr(housing.housingGranted)} بيت دائم`);
  if (housing.hotelGranted > 0) notes.push(`${familiesHousedCountAr(housing.hotelGranted)} الفندق مؤقتًا`);
  if (hired > 0) notes.push(citizensHiredCountAr(hired));
  return {
    ...state,
    citizens: campSync.citizens,
    policeRecords: housing.policeRecords,
    officeFaxes: housing.officeFaxes,
    privateAds: labor.privateAds,
    camp: campSync.camp,
    pendingArrivals: campSync.pendingArrivals,
    // Merge into the build-success toast: a separate toast pushed
    // the named build success out of the 3-toast cap (V3.398 law).
    // V3.863: each note on its own visual line — gluing them with
    // ' · ' reached 16 words in one line (احمد law 2026-12-17).
    toasts: notes.length ? state.toasts.map((t, i) => i === state.toasts.length - 1 && t.kind === 'action-success'
      ? { ...t, message: `${t.message}\n${notes.join('\n')}` } : t) : state.toasts,
  };
}

function evaluateObjectivesAndProgression(state: GameState): GameState {
  let workingState = state;
  let warehouse = state.warehouse;
  let level = state.level;
  let level2UnlockedNotice = state.level2UnlockedNotice;
  let level2CompletedNotice = state.level2CompletedNotice;
  let level2CompletedShown = state.level2CompletedShown;
  let pendingAudioCue = state.pendingAudioCue;
  const newToasts: ToastItem[] = [];

  // First-session fix S2: the objective chain lied exactly ONCE, and
  // the fix is exactly that wide. The founding guidance offers a free
  // choice — "build a food source (farm OR sea)" — but the old code
  // chained level-1 objectives in list order, so a beginner who built
  // the farm first earned ZERO objectives for doing what he was told.
  // The two BUILD objectives are now independent of each other (the
  // free choice the guidance promises), and either one alone unlocks
  // hold_30_food — farm OR sea, exactly as the guidance says.
  // reach_60_satisfaction still follows hold_30_food. (A full ungate
  // was tried first: it also paid reach_60_satisfaction's reward at
  // the very first evaluation — genesis satisfaction is already 85 —
  // changing reward timing the guidance never promised.)
  // LEVEL_1_PREREQS (shared with objective display): each inner
  // list is an OR group: one completed id satisfies it.
  const completedIds = new Set(
    state.objectives.filter((o) => o.completed).map((o) => o.id)
  );
  const newlyCompletedIds: string[] = [];
  const nextObjectives = state.objectives.map((obj) => {
    if (obj.completed) {
      return obj;
    }
    if (obj.level > level) return obj;
    if (obj.level === 1) {
      const prereqs = LEVEL_1_PREREQS[obj.id] ?? [];
      if (prereqs.some((group) => !group.some((id) => completedIds.has(id)))) {
        return obj;
      }
    }
    if (!isObjectiveSatisfied(workingState, obj.id)) {
      return obj;
    }
    completedIds.add(obj.id);

    const label = nameOrFallbackAr(STRINGS.objectives.items[obj.id], 'objective');
    // Ahmed 2026-12-15: completion pays nothing by itself — the
    // gold waits for the player's «استلم الجائزة» press, once.
    newToasts.push(
      createToast(obj.rewardGold > 0
        ? `اكتمل الهدف: ${label} — اضغط «استلم الجائزة» من الأهداف`
        : STRINGS.toasts.objectiveCompleted(label, 0), 'success')
    );
    audioCounter += 1;
    pendingAudioCue = { id: audioCounter, cue: 'reward' };
    newlyCompletedIds.push(obj.id);
    return { ...obj, completed: true, rewardReady: obj.rewardGold > 0 };
  });

  // Never auto-open modals on state changes! Set clickable notice + toast instead.
  if (level === 1) {
    const level1AllDone = nextObjectives
      .filter((o) => o.level === 1)
      .every((o) => o.completed);
    if (level1AllDone) {
      level = 2;
      level2UnlockedNotice = true;
      // Element 2.2: One-time Level 2 materials gift (+8 wood, +4 stone; no ledger entry)
      warehouse = {
        ...warehouse,
        wood: (warehouse.wood ?? 0) + 8,
        stone: (warehouse.stone ?? 0) + 4,
      };
      newToasts.push(createToast(STRINGS.toasts.level2Unlocked, 'success'));
      newToasts.push(
        createToast('هدية المستوى الثاني: +8 خشب، +4 حجر', 'success')
      );
      audioCounter += 1;
      pendingAudioCue = { id: audioCounter, cue: 'levelUp' };
    }
  }

  if (level === 2 && !level2CompletedShown) {
    const level2AllDone = nextObjectives
      .filter((o) => o.level === 2)
      .every((o) => o.completed);
    if (level2AllDone) {
      level2CompletedNotice = true;
      level2CompletedShown = true;
      newToasts.push(createToast(STRINGS.toasts.level2Completed, 'success'));
      audioCounter += 1;
      pendingAudioCue = { id: audioCounter, cue: 'levelUp' };
    }
  }

  // The record (السجل): EVERY completion is written to the chronicle in
  // this same evaluation — including the zero-reward level-2
  // objectives, which pay no gold and so leave no ledger trace. The
  // field is only set when a completion actually lands (soak law).
  const chronicleAfterCompletion =
    newlyCompletedIds.length > 0
      ? [
          ...(workingState.chronicle ?? []),
          ...newlyCompletedIds
            .filter(
              (id) =>
                !(workingState.chronicle ?? []).some(
                  (e) => e.id === `obj_${id}`
                )
            )
            .map((id) => ({
              id: `obj_${id}`,
              day: workingState.day,
              month: workingState.totalMonths,
              labelAr: objectiveChronicleLabel(id),
            })),
        ].slice(-MAX_CHRONICLE_ENTRIES)
      : workingState.chronicle;

  const progressed: GameState = {
    ...workingState,
    warehouse,
    level,
    objectives: nextObjectives,
    ...(chronicleAfterCompletion
      ? { chronicle: chronicleAfterCompletion }
      : {}),
    level2UnlockedNotice,
    level2CompletedNotice,
    level2CompletedShown,
    toasts: appendToasts(workingState.toasts, newToasts),
    pendingAudioCue,
  };
  // Decision 136: reaching level 2 fires the grant in the same step
  // — ONLY on the actual 1 -> 2 transition in this call. The
  // retroactive path for kingdoms already at level 2 is the hydrate
  // migration (every load), and the «فحص» claim-check covers any
  // in-session miss; firing on every evaluation of a pre-existing
  // level-2 state would surprise systems that craft such states.
  if (state.level === 1 && progressed.level === 2) {
    // Second pass in the SAME step: level-2 objectives the world
    // already satisfies (e.g. hold_200_gold) register now, not on
    // whichever later hydrate happens to re-evaluate — save/load
    // must never change when an achievement was earned.
    return evaluateObjectivesAndProgression(ensureLevel2Grant(progressed));
  }
  return progressed;
}

// ---------------------------------------------------------------------------
// Event-driven registration (owner defect, 2026-12-05 21:05): «نظام
// الاهداف بيسمع الانجاز متاخر… ومش بيسمع تلقائي في الاهداف والانجازات
// والسجل». TRACE of the pre-fix tree: evaluateObjectivesAndProgression
// was wired by hand into only SOME reducer cases (TICK, PLACE_THEME,
// BUY_CUBE, trades, loans…). Every other path that changed an objective
// input — APPLY_VISA_ARRIVALS (population), CLOSE_PRIVATE_PROJECT
// (gold), RETURN_MARKET_STOCK (food), share offers — and EVERY session
// boundary (hydrateGameState, simulateOfflineProgress, APPLY_CLOUD_SAVE,
// APPLY_GOLDEN_SAVE, none of which evaluated at all) left a satisfied
// objective unregistered until some later evaluating action or TICK
// happened to run; at pause speed no TICK ever runs, so the player
// "heard it the next day". The fix makes registration a property of the
// reducer itself, not of individual cases:
//
//   withEventRegistration(prev, next) runs after EVERY action. If the
//   objective inputs changed, objectives are evaluated in the same
//   tick — completion, achievement toast and the ledger record
//   (kind 'objective', stamped with the current day) are all written
//   by that same action. If evaluation completes nothing, the original
//   state reference is returned untouched (no-op actions stay no-ops).
//
// Emergent accomplishments: real milestones that are NOT listed
// objectives are written to the chronicle (السجل) by the same pass,
// derived only from the real state the action produced — each exactly
// once per kingdom (dedup by milestone id). Every milestone is false
// at genesis (classic gold 1500 / seeded band ≤1800 < 2000, founding
// population ≤10 < 50, 9 owned cubes < 25, no shop/mosque/school/well
// or private business standing), so a fresh kingdom records nothing.
// ---------------------------------------------------------------------------

/** Everything isObjectiveSatisfied reads, as one comparable signature. */
function objectiveInputsSignature(state: GameState): string {
  let owned = 0;
  let sea = 0;
  let farm = 0;
  let cemetery = 0;
  for (const c of state.cubes) {
    if (c.owner !== 'player') continue;
    owned += 1;
    if (c.themeId === 'sea') sea = 1;
    if (c.themeId === 'farm' || c.themeId === 'wheat_farm') farm = 1;
    if (c.themeId === 'cemetery' || c.secondThemeId === 'cemetery') cemetery = 1;
  }
  return [
    owned,
    sea,
    farm,
    cemetery,
    getTotalFood(state.warehouse),
    state.satisfaction,
    state.population,
    state.gold,
    state.level,
  ].join('|');
}

interface EmergentMilestone {
  id: string;
  labelAr: string;
  reached: (state: GameState) => boolean;
}

/** V3.1358: «افتُتح» means actually working — a crewless or
 * maintenance-stopped shop/school serves nobody (staff-truth
 * V3.1309/V3.1310), so the chronicle must not record it as opened
 * until its crew is seated in a standing building. */
function openedTheme(state: GameState, themeId: string): boolean {
  const standing = state.cubes.filter((c) =>
    c.owner === 'player' && !c.degraded &&
    (c.themeId === themeId || c.secondThemeId === themeId));
  if (standing.length === 0) return false;
  const { staffedSlots } = computeStaffing(
    state.cubes, state.population, state.citizens
  );
  return standing.some((c) =>
    (c.themeId === themeId && staffedSlots.has(makeSlotKey(c.id, 0))) ||
    (c.secondThemeId === themeId && staffedSlots.has(makeSlotKey(c.id, 1))));
}

const EMERGENT_MILESTONES: readonly EmergentMilestone[] = [
  {
    id: 'first_well',
    labelAr: 'حُفر أول بئر في المملكة',
    reached: (s) =>
      s.cubes.some(
        (c) => c.owner === 'player' && (c.themeId === 'well' || c.secondThemeId === 'well')
      ),
  },
  {
    id: 'first_shop',
    labelAr: 'افتُتح أول متجر في المملكة',
    reached: (s) => openedTheme(s, 'shop'),
  },
  {
    id: 'first_mosque',
    labelAr: 'بُني أول مسجد في المملكة',
    reached: (s) =>
      s.cubes.some(
        (c) => c.owner === 'player' && (c.themeId === 'mosque' || c.secondThemeId === 'mosque')
      ),
  },
  {
    id: 'first_school',
    labelAr: 'افتُتحت أول مدرسة في المملكة',
    reached: (s) => openedTheme(s, 'school'),
  },
  {
    id: 'first_private_business',
    labelAr: 'أسّس مواطن أول مشروع خاص في المملكة',
    reached: (s) => s.cubes.some((c) => typeof c.privateOwnerId === 'number'),
  },
  {
    id: 'cubes_25',
    labelAr: 'اتسعت المملكة إلى 25 أرضًا',
    reached: (s) => s.cubes.filter((c) => c.owner === 'player').length >= 25,
  },
  {
    id: 'pop_50',
    labelAr: 'بلغ عدد سكان المملكة 50 نسمة',
    reached: (s) => s.population >= 50,
  },
  {
    id: 'pop_100',
    labelAr: 'بلغ عدد سكان المملكة 100 نسمة',
    reached: (s) => s.population >= 100,
  },
  {
    id: 'gold_2000',
    labelAr: 'تجاوزت خزينة المملكة 2000 ذهب',
    reached: (s) => s.gold >= 2000,
  },
];

const MAX_CHRONICLE_ENTRIES = 50;

/** Canonical chronicle text for a listed objective's completion. */
function objectiveChronicleLabel(objectiveId: string): string {
  const label = nameOrFallbackAr(
    STRINGS.objectives.items[objectiveId as keyof typeof STRINGS.objectives.items],
    'objective'
  );
  return `إنجاز هدف: ${label}`;
}

/** Records every reached-but-unrecorded emergent milestone into the
 * chronicle, stamped with the state's own day/month. Returns the SAME
 * reference when nothing new was reached (the common case). */
function recordEmergentMilestones(state: GameState): GameState {
  const existing = state.chronicle ?? [];
  const seen = new Set(existing.map((e) => e.id));
  const additions: GameState['chronicle'] = [];
  for (const m of EMERGENT_MILESTONES) {
    if (seen.has(m.id)) continue;
    if (!m.reached(state)) continue;
    additions!.push({
      id: m.id,
      day: state.day,
      month: state.totalMonths,
      labelAr: m.labelAr,
    });
  }
  if (additions!.length === 0) return state;
  return {
    ...state,
    chronicle: [...existing, ...additions!].slice(-MAX_CHRONICLE_ENTRIES),
  };
}

/** The event-driven registration pass: objectives + emergent record,
 * applied to the result of an action (or a load) in the same step. */
function withEventRegistration(prev: GameState, next: GameState): GameState {
  if (next === prev) return next;
  let out = next;
  if (objectiveInputsSignature(prev) !== objectiveInputsSignature(next)) {
    const evaluated = evaluateObjectivesAndProgression(next);
    const completedSomething =
      evaluated.level !== next.level ||
      evaluated.objectives.some(
        (o, i) => o.completed !== next.objectives[i]?.completed
      );
    if (completedSomething) out = evaluated;
  }
  // Personal goal (Ahmed 2026-12-15): completion NEVER pays by
  // itself — it only becomes ready for «استلم الجائزة». XP lands
  // on the press (CLAIM_PERSONAL_GOAL_REWARD), once. Personal
  // goals never expire unpressed.
  const pg = out.personalGoal;
  if (pg?.chosen && !pg.readyClaim && personalGoalMetric(out, pg.chosen.category) >= pg.chosen.target) {
    out = {
      ...out,
      personalGoal: { ...pg, readyClaim: true },
      toasts: appendToasts(out.toasts, [
        createToast(`اكتمل هدفك الشخصي: ${pg.chosen.labelAr} — اضغط «استلم الجائزة» من الأهداف`, 'success'),
      ]),
    };
  }
    // Kingdom expansion XP (Ahmed 2026-12-14): +100 XP per 10 NEW
  // lands beyond the paid watermark. First sight sets the baseline
  // at the current kingdom (no retroactive/genesis flood); the
  // watermark only rises, so resale can never farm it.
  {
    const ownedLands = out.cubes.filter((c) => c.owner === 'player').length;
    const pgNow = out.personalGoal ?? createPersonalGoalState();
    if (pgNow.landsXpWatermark === undefined) {
      out = { ...out, personalGoal: { ...pgNow, landsXpWatermark: ownedLands } };
    } else {
      const land = landExpansionXp(ownedLands, pgNow.landsXpWatermark);
      if (land.xp > 0) {
        const granted = grantGoalXp(pgNow, land.xp, out.level);
        out = {
          ...out,
          level: granted.pg.level >= 2 ? 2 : out.level,
          personalGoal: { ...granted.pg, landsXpWatermark: land.watermark },
          toasts: appendToasts(out.toasts, [
            createToast(
              granted.levelsGained > 0
                ? `توسعت مملكتك — +${land.xp} خبرة وفتح المستوى ${granted.pg.level}`
                : `توسعت مملكتك — +${land.xp} خبرة نحو المستوى ${granted.pg.level + 1}`,
              'success'
            ),
          ]),
        };
      }
    }
  }
  return recordEmergentMilestones(out);
}

/** Hydrate sanitizer for the chronicle: only well-formed entries whose
 * id names a real milestone survive, deduped, capped — a forged save
 * cannot invent accomplishments. Absent/empty stays absent. */
function sanitizeChronicleOnHydrate(
  raw: unknown
): GameState['chronicle'] {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const known = new Set(EMERGENT_MILESTONES.map((m) => m.id));
  const labels = new Map(EMERGENT_MILESTONES.map((m) => [m.id, m.labelAr]));
  const objectiveIds = new Set(createInitialObjectives().map((o) => o.id));
  const seen = new Set<string>();
  const out: NonNullable<GameState['chronicle']> = [];
  for (const e of raw as Array<Record<string, unknown>>) {
    if (!e || typeof e !== 'object') continue;
    if (typeof e.id !== 'string' || seen.has(e.id)) continue;
    // Two entry families: emergent milestones, and `obj_<id>` records
    // of listed-objective completions. Anything else is forged.
    let canonicalLabel: string | undefined;
    if (known.has(e.id)) {
      canonicalLabel = labels.get(e.id);
    } else if (
      e.id.startsWith('obj_') &&
      objectiveIds.has(e.id.slice(4))
    ) {
      canonicalLabel = objectiveChronicleLabel(e.id.slice(4));
    }
    if (!canonicalLabel) continue;
    seen.add(e.id);
    out.push({
      id: e.id,
      day:
        typeof e.day === 'number' && Number.isFinite(e.day)
          ? Math.max(0, Math.trunc(e.day))
          : 0,
      month:
        typeof e.month === 'number' && Number.isFinite(e.month)
          ? Math.max(0, Math.trunc(e.month))
          : 0,
      // The label is the entry's own canonical text, never the save's.
      labelAr: canonicalLabel,
    });
  }
  return out.length > 0 ? out.slice(-MAX_CHRONICLE_ENTRIES) : undefined;
}

type GameActionBase =
  | { type: 'TICK'; skipLocalBourseRoll?: boolean; now?: number }
  | {
      type: 'PLACE_THEME';
      cubeId: number;
      themeId: ThemeId;
      // Chain Step 3 wiring (element 6 round): a pasture's herd kind
      // may be chosen AT BUILD TIME. Absent = the legacy sheep default;
      // ignored for every other theme. The picker UI rides element 9's
      // UX pass; the mechanism lands here so the choice is real the
      // moment the herd is placed, not a later conversion.
      pastureAnimal?: PastureAnimalType;
      // S1 — King's Currency: pay part of this build from the king's
      // coin balance (capped share, construction category). Absent =
      // the classic gold-only funding plan, bit-identical.
      payWithCoins?: boolean;
      now?: number;
    }
  | {
      type: 'PLACE_THEME_WITH_LAND';
      cubeId: number;
      themeId: ThemeId;
      // Dynamic land+build (owner play 2026-12-05 22:18): the same
      // build-time options as PLACE_THEME (herd choice, coin
      // payment); the land leg is implied — buy this plot, then build
      // on it, atomically, in one confirm.
      pastureAnimal?: PastureAnimalType;
      payWithCoins?: boolean;
      now?: number;
    }
  | { type: 'DEMOLISH_THEME'; cubeId: number; slot: SlotIndex }
  | { type: 'BUILD_BRIDGE'; cubeId: number; kind: BridgeKind }
  | { type: 'DEMOLISH_BRIDGE'; cubeId: number }
  | { type: 'BUY_CUBE'; cubeId: number }
  | { type: 'BUY_CUBES_BULK'; cubeIds: number[] }
  | { type: 'BUY_CUBES_MULTI'; cubeIds: number[] }
  | {
      type: 'TRADE_RESOURCE';
      resource: TradedResourceKey;
      side: 'buy' | 'sell';
      quantity: number | 'max';
      maxQuantityCap?: number;
    }
  | {
      type: 'BUY_MATERIALS';
      items: Partial<Record<TradedResourceKey, number>>;
    }
  | {
      type: 'PUBLISH_MATERIAL_REQUEST';
      channel: 'market' | 'alliance';
      resource: TradedResourceKey;
      quantity: number;
      alliedCount: number;
    }
  | { type: 'CANCEL_MATERIAL_REQUEST'; requestId: string }
  | { type: 'CANCEL_SHIPMENT'; jobId: number }
  | {
      type: 'RESOLVE_LAND_REQUEST';
      requestId: string;
      approve: boolean;
      /** Chain Step 3, element 2: the king's ready-made rejection reason. */
      rejectReason?: string;
      /** V3.75: financing form for the founder's deficit. */
      financeKind?: InvestmentFinanceKind;
      partnerCitizenId?: number | null;
    }
  // Chain Step 3 (B29): heir share trading under shuf'a — the king
  // brokers the act; the engine (assetShares.ts) enforces adulthood,
  // real holdings, the co-heir window and the protected home.
  | { type: 'ACCEPT_SUPPLY_OFFER'; offerId: string }
  | { type: 'DELIVER_SUPPLY_CONTRACT'; contractId: string }
  | { type: 'SETTLE_SUPPLY_CONTRACT'; contractId: string }
  | {
      type: 'CREATE_SHARE_OFFER';
      sellerId: number;
      cubeId: number;
      num: number;
      den: number;
      priceSilver: number;
    }
  | { type: 'ACCEPT_SHARE_OFFER'; offerId: number; buyerId: number }
  | { type: 'CANCEL_SHARE_OFFER'; offerId: number; byCitizenId: number }
  | {
      type: 'TAKE_LOAN';
      principal: number;
      termMonths: 3 | 6 | 12;
      collateralCubeIds: number[];
    }
  | { type: 'REPAY_LOAN_FULL' }
  | { type: 'BUYBACK_CUBE'; cubeId: number }
  | { type: 'ACTIVATE_ISTISNA' }
  | { type: 'REPAY_ISTISNA_FULL' }
  | { type: 'SET_TAX_POLICY'; mode: TaxPolicyMode; percent: number }
  // Tier 4 wage system: the king's cadence choice (3-month lock).
  | { type: 'SET_SALARY_SYSTEM'; mode: SalarySystemMode }
  | { type: 'SET_ADVISOR_HELP'; enabled: boolean }
  | { type: 'CLAIM_TUTORIAL_REWARD'; stepId: string }
  // Tier 4 wage floor: the royal minimum-wage decree (raise-only,
  // never below MINIMUM_WAGE_DECREE_MIN once issued).
  | { type: 'SET_MINIMUM_WAGE'; amount: number }
  | { type: 'SET_FAX_STATUS'; faxId: string; status: OfficeFaxStatus }
  | { type: 'MARK_ALL_FAXES_READ' }
  // Daily secretary: opening the daily report marks its briefings
  // read (drives the header badge). No sim number moves.
  | { type: 'MARK_DAILY_BRIEFINGS_READ' }
  | {
      type: 'LOG_ADVISOR_ACTION';
      labelAr: string;
      projectedAr: string;
      faxId?: string;
    }
  | {
      type: 'SET_WORLD_PROFILE';
      myWorldPos?: { wx: number; wy: number } | null;
      kingdomNameAr?: string;
      rulerName?: string;
    }
  | {
      type: 'APPLY_CLOUD_SAVE';
      save: PersistedSaveData;
      toastMessage: string;
    }
  | {
      type: 'APPLY_GOLDEN_SAVE';
      save: PersistedSaveData;
      toastMessage: string;
    }
  | {
      type: 'SYNC_WORLD_BOURSE';
      prices: PriceMap;
      previousPrices?: PriceMap;
      inflationIndex: number;
      tickerMessage?: string;
    }
  | { type: 'SET_BORDER_OPEN'; open: boolean }
  // Graphics Round 2: theme-package selection (presentation only)
  | { type: 'SET_VISUAL_PACKAGE'; packageId: PackageId }
  | { type: 'SET_BUILDING_VARIANT'; themeId: ThemeId; packageId: PackageId }
  // Chain Step 3, chain-plan element 0 (meat split): a pasture's herd is
  // the player's choice — sheep (lamb, the legacy default) or cattle
  // (beef). Conversion is a real act with a real cost: the in-flight
  // cycle restarts from zero because the old herd leaves.
  | { type: 'SET_PASTURE_ANIMAL'; cubeId: number; animal: PastureAnimalType }
  // Chain Step 3, element 2 (M4/M5): the owner asks to close his
  // business (plan element 3, closure (c)). The king closes it — the
  // stock is sold at wholesale, the unpaid wages are paid first, the
  // remainder stays with the owner. The button lives on the private
  // business card in the Inspector.
  | { type: 'CLOSE_PRIVATE_PROJECT'; cubeId: number }
  // Graphics Round 3: Skins Store claim — records ownership (free in testing)
  | { type: 'CLAIM_THEME_PACKAGE'; packageId: PackageId }
  | {
      type: 'RESERVE_MARKET_LISTING';
      resource: TradedResourceKey;
      qty: number;
      /** V3.93 depositStock receipt id — reserve applies once. */
      receiptId?: string;
    }
  | {
      type: 'RETURN_MARKET_STOCK';
      resource: TradedResourceKey;
      qty: number;
      toastMessage?: string;
      /** V3.93 withdrawStock/cancel receipt id — return applies once. */
      receiptId?: string;
    }
  | {
      type: 'APPLY_MARKET_PURCHASE';
      resource: TradedResourceKey;
      qty: number;
      // Silver is the market denomination (v2); buyerPays is the
      // legacy gold payload, converted x100 exactly once.
      buyerPaysSilver?: number;
      buyerPays?: number;
      sellerNameAr: string;
      /** V3.348: stable seller account id from the buy receipt.
       *  The trade goal counts this, never the display name:
       *  two sellers can share a name and one seller can rename. */
      sellerUid?: string;
      /** V3.93 buy receipt id — goods credit applies once. With a
       *  receipt, payment already left the proven market wallet, so
       *  the treasury is NOT debited again here. */
      receiptId?: string;
    }
  | {
      type: 'APPLY_MARKET_WALLET_DEPOSIT';
      amountSilver: number;
      /** V3.93 depositSilver receipt id — treasury debit applies once. */
      receiptId: string;
    }
  | {
      type: 'COLLECT_MARKET_CLAIMS';
      collectedSilver?: number;
      collectedGold?: number;
      claimUpdatedAt: number;
      /** V3.93 withdrawSilver receipt id — credit applies once. */
      receiptId?: string;
    }
  | {
      type: 'SETTLE_CITIZEN_MARKET_IMPORT';
      buyerPaysSilver?: number;
      buyerPays?: number;
      boughtQty: number;
    }
  | {
      type: 'SET_EMBASSY_PLOTS';
      plots: EmbassyPlotMarker[];
    }
  | {
      type: 'APPLY_EMBASSY_FEE_PAYMENT';
      amount: number;
      toastMessage?: string;
    }
  | {
      type: 'APPLY_EMBASSY_PRICE_SETTLEMENT';
      amount: number;
      toastMessage?: string;
    }
  | {
      type: 'COLLECT_EMBASSY_PAYMENTS';
      collectedGold: number;
      claimUpdatedAt: number;
    }
  | {
      type: 'APPLY_VISA_DEPARTURE';
      citizenId: number;
      toUid: string;
      toKingdomNameAr: string;
      visaId: string;
    }
  | {
      type: 'APPLY_VISA_ARRIVALS';
      arrivals: Array<{
        visaId: string;
        fromUid: string;
        fromKingdomNameAr: string;
        month: number;
        snapshot: CitizenSnapshot;
      }>;
    }
  | { type: 'DISMISS_TOAST'; id: string }
  | { type: 'PRAYER_CITIZEN_COMPLETED'; sessionId: number; citizenId: number }
  | { type: 'CLEAR_PRAYER_BANNER' }
  | { type: 'CLEAR_LEVEL2_NOTICE' }
  | { type: 'CHECK_LEVEL2_GRANT' }
  | { type: 'APPLY_RECORDED_GRANT'; grant: AdminGrant; now: number }
  | { type: 'EXPIRE_TEMP_GRANTS'; now: number }
  | { type: 'REVOKE_PROMO_PRO'; revokedAt: number }
  | { type: 'CLEAR_LEVEL2_COMPLETED_NOTICE' }
  | { type: 'CHOOSE_PERSONAL_GOAL'; category: string }
  | { type: 'DEFER_PERSONAL_GOAL' }
  | { type: 'CLAIM_GOAL_REWARD'; claimId: string }
  | { type: 'CLAIM_PERSONAL_GOAL_REWARD' }
  | { type: 'CLAIM_OBJECTIVE_REWARD'; objectiveId: string }
  | { type: 'RECORD_OPEN_GOAL_EVENT'; event: OpenGoalEvent }
  // V3.279: player forfeits the pending untrusted absence. With a
  // trusted timestamp the anchor moves to it at once; without one
  // the pending-anchor mark waits for the first trusted sample.
  | { type: 'FORFEIT_PENDING_ABSENCE'; trustedNowMs?: number | null }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'NEW_GAME' };

/** Every action may carry the caller's real clock. The reducer never
 * reads wall time itself: live UI stamps `now`, deterministic
 * harnesses omit it (or pin it) and replay byte-identically. */
export type GameAction = GameActionBase & {
  now?: number;
  /** V3.504: App stamps this from developer identity+mode only.
   *  Engine level gates read it; economy math never does. */
  developerActive?: boolean;
};

/** V3.504: the level every engine gate reads. Developer mode opens
 *  locks (level 2 surfaces) without rewriting kingdom level. */
function effectiveGateLevel(state: GameState, developerActive?: boolean): 1 | 2 {
  return developerActive ? 2 : mainObjectiveLevelFromState(state);
}

function makeCue(cue: AudioCue) {
  audioCounter += 1;
  return { id: audioCounter, cue };
}

/** The one placement-validity context (placementValidity.ts):
 *  preview, highlight, offer and execution all judge by it. */
function placementContext(state: GameState, developerActive?: boolean): PlacementContext {
  return {
    cubes: state.cubes,
    // V3.287: the ONE effective player level (kingdom vs goal-XP,
    // capped to the implemented build levels) — the same read the
    // build dock, hover ghost and land offer use, so a building the
    // menu shows open can never refuse here as level-locked.
    level: effectiveGateLevel(state, developerActive),
    embassyPlotCubeIds: state.embassyPlots.map((plot) => plot.cubeId),
    shareCubeIds: new Set(
      (state.assetShares ?? []).map((r) => r.cubeId)),
    farmObjectiveDone: state.objectives.some(
      (o) => o.id === 'build_farm' && o.completed
    ),
    seaObjectiveDone: state.objectives.some(
      (o) => o.id === 'build_sea' && o.completed
    ),
  };
}

/**
 * S1 — King's Currency play-evidence wrapper: the LIVE path signs
 * every state-changing player action into the current real play day
 * and accrues real elapsed time on TICKs (kingsCoin.ts). Offline
 * processing never passes through here, so it can never accrue play.
 * A rejected/no-op action (same state reference back) signs nothing.
 */
/** V3.93 exactly-once local market apply: a receipt id already in
 *  the ring means this buy/collect/deposit/reserve/return already
 *  landed locally — replaying it (retry, reload recovery, double
 *  dispatch) is a no-op. No receipt id = legacy path, unchanged. */
function marketReceiptAlreadyApplied(
  state: GameState,
  receiptId: string | undefined
): boolean {
  return (
    typeof receiptId === 'string' &&
    receiptId.length > 0 &&
    state.appliedMarketReceiptIds.includes(receiptId)
  );
}

function withMarketReceiptApplied(
  state: GameState,
  receiptId: string | undefined
): string[] {
  if (typeof receiptId !== 'string' || receiptId.length === 0) {
    return state.appliedMarketReceiptIds;
  }
  return [...state.appliedMarketReceiptIds, receiptId].slice(-300);
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  // Event-driven registration (owner, 2026-12-05 21:05): EVERY action
  // passes through the registration pass — the completing action
  // itself registers its objective completions, achievement toast,
  // ledger record and emergent chronicle entries in the same tick,
  // whichever case handled it. Cases that already evaluate keep their
  // behaviour (the pass then completes nothing new and returns the
  // state untouched).
  // V3.268: open market material requests rematch at the start of
  // every TICK, so private stock arriving after publish settles
  // the escrowed request through the same mechanism before the
  // tick's transport/production reallocates that stock elsewhere.
  let start = state;
  if (action.type === 'TICK') {
    const rematch = rematchOpenMaterialRequests(state);
    if (rematch.fulfilled.length > 0) {
      start = {
        ...rematch.state,
        toasts: appendToasts(
          rematch.state.toasts,
          rematch.messagesAr.map((m) => createToast(m, 'success'))
        ),
      };
    }
  }
  let next = withEventRegistration(state, gameReducerInner(start, action));
  if (action.type === 'TICK' && next.advisorHelp?.enabled && next.advisorHelp.paidMonth < next.totalMonths) {
    next = next.gold >= 5
      ? { ...next, gold: next.gold - 5, advisorHelp: { enabled: true, paidMonth: next.totalMonths },
          toasts: appendToasts(next.toasts, [createToast('اتخصم مرتب المستشار 5 ذهب.', 'success')]) }
      : { ...next, advisorHelp: { enabled: false, paidMonth: next.advisorHelp.paidMonth },
          toasts: appendToasts(next.toasts, [createToast('المستشار وقف — الخزينة مش مكفية مرتبه.', 'warning')]) };
  }
  if (next !== state) {
    const month = state.totalMonths;
    const burden = (p: TaxPolicy) => p.mode === 'take' ? p.percent : p.mode === 'grant' ? -p.percent : 0;
    if (action.type === 'SET_TAX_POLICY' && (next.taxPolicy.mode !== state.taxPolicy.mode || next.taxPolicy.percent !== state.taxPolicy.percent)) {
      const delta = burden(next.taxPolicy) - burden(state.taxPolicy);
      next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
        month,
        kind: next.taxPolicy.mode === 'grant' ? 'grant_policy' : delta > 0 ? 'tax_raised' : 'tax_eased',
        labelAr: next.taxPolicy.mode === 'take' ? `ضريبة مرتبات ${next.taxPolicy.percent}%` : next.taxPolicy.mode === 'grant' ? `منحة مرتبات ${next.taxPolicy.percent}%` : 'إلغاء ضريبة ومنحة المرتبات',
        magnitude: Math.abs(delta),
      }) };
    } else if (action.type === 'RESOLVE_LAND_REQUEST' && next.decrees.length > state.decrees.length) {
      const req = state.landRequests.find((r) => r.id === action.requestId);
      next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
        month,
        kind: action.approve ? 'land_approved' : 'land_rejected',
        labelAr: `${action.approve ? 'الموافقة على' : 'رفض'} مشروع ${req ? (STRINGS.themes[req.businessThemeId]?.name ?? req.businessThemeId) : 'خاص'}`,
        magnitude: req?.price ?? 1,
      }) };
    } else if (action.type === 'SET_BORDER_OPEN' && next.borderOpen !== state.borderOpen) {
      next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
        month, kind: action.open ? 'border_opened' : 'border_closed',
        labelAr: action.open ? 'فتح حدود المملكة' : 'إغلاق حدود المملكة', magnitude: 20,
      }) };
    } else if (action.type === 'SET_MINIMUM_WAGE' && next.minimumWageGold > state.minimumWageGold) {
      next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
        month, kind: 'wage_floor_raised',
        labelAr: `رفع الحد الأدنى للأجر إلى ${next.minimumWageGold} ذهب`,
        magnitude: next.minimumWageGold - state.minimumWageGold,
      }) };
    } else if ((action.type === 'PLACE_THEME' || action.type === 'PLACE_THEME_WITH_LAND')) {
      const count = (st: GameState) => st.cubes.filter((c) => c.themeId === action.themeId || c.secondThemeId === action.themeId).length;
      if (count(next) > count(state)) {
        const welfare = ['clinic','school','mosque','garden','theater','house'].includes(action.themeId);
        next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
          month, kind: welfare ? 'welfare_building' : 'investment_building',
          labelAr: `بناء ${STRINGS.themes[action.themeId]?.name ?? action.themeId}`, magnitude: 1,
        }) };
      }
    } else if (action.type === 'TRADE_RESOURCE') {
      const moved = Math.abs((next.warehouse[action.resource] ?? 0) - (state.warehouse[action.resource] ?? 0));
      if (moved > 0) {
        next = { ...next, kingdomPath: recordKingdomPathDecision(next.kingdomPath, {
          month, kind: 'trade',
          labelAr: `${action.side === 'buy' ? 'شراء' : 'بيع'} ${moved} ${STRINGS.resources[action.resource] ?? action.resource}`,
          magnitude: moved,
        }) };
      }
    }
  }
  // V3.167 Ahmed open goals: real-clock events only (deterministic
  // harnesses without `now` stay byte-identical). Diffs are observed
  // facts: warehouse inflow on ticks, new buildings, successful
  // world-market buy/sell, approved citizen project cost.
  {
    const goalNow = typeof action.now === 'number' && Number.isFinite(action.now) ? action.now : null;
    // Session gate (anti-cheat): goals start only from a live tick
    // or an explicit world-layer event; actions timestamped by a
    // harness/offline path before any session claim nothing.
    const sessionActive = goalNow !== null && (action.type === 'TICK' || action.type === 'RECORD_OPEN_GOAL_EVENT' || action.type === 'CLAIM_GOAL_REWARD' || (next.openGoals?.loginDaysMonth ?? []).includes(openGoalPeriodKeys(goalNow).dayKey));
    if (goalNow !== null && next !== state && sessionActive) {
      const employed = countWorkingCitizens(next.cubes, next.citizens, next.totalMonths); // V3.611 standing seats only
      // Anti-cheat (Ahmed): goals count only OBSERVED success diffs,
      // never the mere dispatch of an action. A failed trade/contract/
      // market action (toast-only state change) earns nothing.
      const localTradeMoved = action.type === 'TRADE_RESOURCE' && (next.warehouse[action.resource] ?? 0) !== (state.warehouse[action.resource] ?? 0);
      const contractMoved = ['ACCEPT_SUPPLY_OFFER','DELIVER_SUPPLY_CONTRACT','SETTLE_SUPPLY_CONTRACT'].includes(action.type)
        && JSON.stringify(next.supplyContracts ?? []) !== JSON.stringify(state.supplyContracts ?? []);
      const ev: OpenGoalEvent = { employed, actionKind: action.type === 'TICK' ? undefined : action.type, localTrade: localTradeMoved, contractAction: contractMoved };
      if (action.type === 'RECORD_OPEN_GOAL_EVENT') {
        // World-layer events are whitelisted: only receipt-backed
        // player-trade / alliance / neighbor-help facts may enter.
        // Internal facts (collected, playedMs, buildings, invest,
        // world buy/sell, employed, actionKind) are derived from
        // state diffs above/below and can never be injected.
        const e = action.event;
        if (typeof e.tradePlayerId === 'string' && e.tradePlayerId) ev.tradePlayerId = e.tradePlayerId;
        if (typeof e.allianceMembers === 'number' && Number.isFinite(e.allianceMembers)) ev.allianceMembers = e.allianceMembers;
        if (e.helpNeighbor === true) ev.helpNeighbor = true;
        if (typeof e.inviteCode === 'string' && e.inviteCode) ev.inviteCode = e.inviteCode.slice(0, 80);
        if (typeof e.ownPlayerId === 'string' && e.ownPlayerId) ev.ownPlayerId = e.ownPlayerId.slice(0, 80);
        if (typeof e.inviteFriendId === 'string' && e.inviteFriendId) ev.inviteFriendId = e.inviteFriendId.slice(0, 80);
        if (typeof e.inviteFriendLoginDay === 'string') ev.inviteFriendLoginDay = e.inviteFriendLoginDay;
        if (e.inviteFriendHourDone === true) ev.inviteFriendHourDone = true;
        if (typeof e.receiptId === 'string' && e.receiptId) ev.receiptId = e.receiptId;
      }
      if (action.type === 'TICK') {
        let inflow = 0;
        for (const k of Object.keys(next.warehouse)) inflow += Math.max(0, (next.warehouse[k as keyof typeof next.warehouse] ?? 0) - (state.warehouse[k as keyof typeof state.warehouse] ?? 0));
        ev.collected = inflow;
        // V3.907: read this tick's accrued play time, not the
        // pre-accrual value — the completing tick readies the hour.
        ev.playedMsToday = accruePlayTick(next.kingsCoin, goalNow).play.playedMs;
      }
      const themeCount = (st: GameState) => st.cubes.reduce((n, c) => n + (c.themeId ? 1 : 0) + (c.secondThemeId ? 1 : 0), 0);
      if (action.type === 'PLACE_THEME' || action.type === 'PLACE_THEME_WITH_LAND') ev.buildingsBuilt = Math.max(0, themeCount(next) - themeCount(state));
      const receiptApplied = typeof (action as { receiptId?: unknown }).receiptId === 'string'
        && (next.appliedMarketReceiptIds ?? []).includes((action as { receiptId: string }).receiptId)
        && !(state.appliedMarketReceiptIds ?? []).includes((action as { receiptId: string }).receiptId);
      if (action.type === 'RESERVE_MARKET_LISTING' && receiptApplied) ev.worldSell = true;
      if (action.type === 'APPLY_MARKET_PURCHASE' && receiptApplied) { ev.worldBuy = true; ev.tradePlayerId = action.sellerUid ? `uid:${action.sellerUid}` : undefined; ev.receiptId = action.receiptId; }
      if (action.type === 'RESOLVE_LAND_REQUEST' && action.approve && next.decrees.length > state.decrees.length) {
        const req = state.landRequests.find((r) => r.id === action.requestId);
        if (req) ev.investGold = req.totalCost;
      }
      const prevClaimed = new Set((next.openGoals?.claimed ?? []));
      const prevReady = [...(next.openGoals?.ready ?? [])];
      const prevAlliance = next.openGoals?.allianceClaimed === true;
      // The press pays one ready goal; every other action only
      // records progress/completion (ready), never a reward.
      const recorded = action.type === 'CLAIM_GOAL_REWARD'
        ? claimOpenGoalReward(next.openGoals, action.claimId, goalNow)
        : recordOpenGoalEvent(next.openGoals, ev, goalNow);
      // V3.393: a claim press that pays nothing was silent — the
      // status (not-ready / already / expired) was computed and
      // dropped, so a stale or double press read as nothing
      // happening. Every press answers by name; nothing granted.
      const claimRefusalAr =
        action.type === 'CLAIM_GOAL_REWARD' && 'status' in recorded && recorded.status !== 'paid'
          ? recorded.status === 'already'
            ? 'المسجلة مستلمة في حفظك — مفيش صرف تاني منها،\nومفيش حاجة اتغيرت.'
            : recorded.status === 'expired'
              ? 'جائزة الهدف ده انتهت فترتها قبل الاستلام — مفيش\nجائزة تستلمها منه دلوقتي.'
              : 'الهدف ده لسه مكملش أو مش جاهز للاستلام دلوقتي\n— كمّله الأول وبعدين اضغط «استلم الجائزة».'
          : null;
      let goals = recorded.goals; let reward = recorded.reward;
      let claimDeferred = false;
      const perCitizenGold = reward.goldPerCitizen + reward.silverPerCitizen / SILVER_PER_GOLD;
      const coinCents = Math.round(reward.coins * 100);
      const coinReserveSilver = coinCents > 0 ? Math.ceil(coinCents * next.kingsCoin.priceSilver / 100) : 0;
      // V3.409 owner law («دي مفروض منحة من اللعبة بتديها
      // للمواطنين»): goal rewards are a grant from the game /
      // People's Palace. The treasury is never charged and an
      // uncovered treasury never defers the claim; the grant is
      // declared in the toast and, for flat gold landing in the
      // treasury, in the gold ledger. Manual claim and one-time
      // payment are unchanged.
      const paidFlatGold = Math.max(0, Math.floor(reward.goldFlat));
      const paidPerCitizenSilver = Math.round(perCitizenGold * SILVER_PER_GOLD);
      const paidCoinCents = coinCents;
      // V3.1543: the treasury purse settles in half-silver steps
      // to 99.5; flooring here destroyed its half silver on every
      // live tick. Keep the exact half, forged clamped at 99.5.
      const silverOnHand = Math.min(99.5,
        Math.max(0, roundToCopperStep(next.treasurySilver ?? 0)));
      // V3.276: grants roll through creditCitizenSilver — whole
      // gold lands in wealth and only the fraction stays in
      // wageSilver. Stuffing the whole reward into the fraction
      // purse (45 gold = 4500 silver) was capped to 99.5 on
      // hydrate, so a paid monthly reward vanished on reload.
      const citizens = paidPerCitizenSilver > 0 ? next.citizens.map((c) => {
        const credited = creditCitizenSilver(c.wageSilver ?? 0, paidPerCitizenSilver);
        return { ...c, wealth: c.wealth + credited.gold, wageSilver: credited.fraction };
      }) : next.citizens;
      // XP linked to goals by size/strength (Ahmed 2026-12-14):
      // only PAID claims earn XP; a deferred claim earns nothing
      // until it actually pays. XP is level progress, never money.
      const newClaimIds = reward === recorded.reward
        ? goals.claimed.filter((id) => !prevClaimed.has(id)) : [];
      const allianceXp = reward === recorded.reward && goals.allianceClaimed && !prevAlliance
        ? ALLIANCE_GOAL_XP : 0;
      const goalXp = newClaimIds.reduce((sum, id) => sum + xpForClaimedGoal(id), 0) + allianceXp;
      const xpGranted = goalXp > 0
        ? grantGoalXp(next.personalGoal ?? createPersonalGoalState(), goalXp, next.level) : null;
      next = {
        ...next, openGoals: goals, citizens,
        ledger: paidFlatGold > 0
          ? appendLedger(next.ledger, next.day, 'objective',
            paidFlatGold,
            `خزينة المملكة ← منحة جائزة هدف من اللعبة:\n+${paidFlatGold} ذهب، من غير خصم من الخزينة`,
            paidFlatGold * SILVER_PER_GOLD)
          : next.ledger,
        ...(xpGranted ? { personalGoal: xpGranted.pg, level: (xpGranted.pg.level >= 2 ? 2 : next.level) as 1 | 2 } : {}),
        gold: next.gold + paidFlatGold,
        treasurySilver: silverOnHand,
        // Declared total is hydrate's anti-forgery ceiling: it
        // must move with the gold that just landed in wealth, or
        // the honest reward is scaled back down on reload.
        citizenWealth: paidPerCitizenSilver > 0 ? sumCitizenWealth(citizens) : next.citizenWealth,
        adminDiamondCredit: (next.adminDiamondCredit ?? 0) + reward.diamonds,
        // No forced unlock: the wage levy starts only when the
        // village stands (monthly boundary rank), not on a goal.
        kingsCoin: paidCoinCents > 0 ? { ...next.kingsCoin, coinCents: next.kingsCoin.coinCents + paidCoinCents, reserveSilver: next.kingsCoin.reserveSilver + coinReserveSilver, lifetimeIssuedCents: next.kingsCoin.lifetimeIssuedCents + paidCoinCents } : next.kingsCoin,
        toasts: reward.labelsAr.length || goalXp > 0 || claimRefusalAr || goals.ready.some((id) => !prevReady.includes(id)) ? appendToasts(next.toasts, [
          ...(action.type !== 'CLAIM_GOAL_REWARD' && goals.ready.some((id) => !prevReady.includes(id))
            ? [createToast('اكتمل هدف — اضغط «استلم الجائزة» من الأهداف عشان توصلك الجائزة', 'success')] : []),
          // V3.393: a funding-deferred press is a refusal, not a
          // success — warning tone and never deduped, so pressing
          // again while still uncovered answers again.
          ...reward.labelsAr.map((t) => claimDeferred
            ? createToast(t, 'warning', undefined, 'action-refusal')
            : createToast(t, 'success')),
          ...(claimRefusalAr
            ? [createToast(claimRefusalAr, 'warning', undefined, 'action-refusal')] : []),
          ...(paidFlatGold > 0
            ? [createToast(`منحة من اللعبة: +${paidFlatGold} ذهب لخزينة المملكة، من غير خصم منها`, 'info')] : []),
          ...(paidPerCitizenSilver > 0
            ? [createToast(`منحة من اللعبة للمواطنين: +${formatSilverAr(paidPerCitizenSilver)} لكل مواطن،\nمن غير خصم من الخزينة`, 'info')] : []),
          ...(goalXp > 0 ? [createToast(xpGranted && xpGranted.levelsGained > 0
            ? `+${goalXp} خبرة من أهدافك — فتح المستوى ${xpGranted.pg.level}`
            : `+${goalXp} خبرة من أهدافك نحو المستوى ${(xpGranted?.pg.level ?? 1) + 1}`, 'success')] : []),
        ]) : next.toasts,
      };
    }
  }
  // V3.344 (ChatGPT review, proven by execution): reaching level 2
  // by XP — personal-goal claim, open-goal claim, or land-expansion
  // XP — raised state.level to 2 without firing the level-2 grant,
  // which only the objectives path paid in-step; the grant then
  // waited for a reload (hydrate migration) or the «فحص» button.
  // The grant now fires on the actual 1 -> 2 transition in this
  // same step, whichever path caused it. Idempotent by the grant
  // record, so the objectives path, hydrate and «فحص» can never
  // double-pay; a pre-existing level-2 state is untouched here
  // (hydrate/«فحص» remain its retroactive paths).
  if (state.level === 1 && next.level === 2) {
    next = ensureLevel2Grant(next);
  }
  // V3.96 transaction bridge: EVERY action (production tick, sale,
  // transport, monthly settlement inside TICK) reconciles the one
  // inventory authority before the state is observable again.
  if (next !== state) {
    const materialLedger = reconcileMaterialLedger(
      next, next.materialLedger, next.chains.tick);
    if (materialLedger !== next.materialLedger) {
      next = { ...next, materialLedger };
    }
  }
  const now = typeof action.now === 'number' && Number.isFinite(action.now)
    ? action.now : null;
  if (action.type === 'TICK') {
    if (now === null) return next;
    const accrued = accruePlayTick(next.kingsCoin, now);
    return accrued === next.kingsCoin ? next : { ...next, kingsCoin: accrued };
  }
  if (next === state || now === null) return next;
  const signed = signPlayAction(next.kingsCoin, action.type, now);
  return signed === next.kingsCoin ? next : { ...next, kingsCoin: signed };
}

function gameReducerInner(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'TICK': {
      const prod = advanceProductionTick(
        state.cubes,
        state.warehouse,
        state.gold,
        state.population,
        state.citizens,
        state.prayerBonusPool,
        totalGameMinutes(state.clock),
        state.totalMonths,
        state.kingdomPath
      );

      // V5 Prompt 7: chain buildings produce into per-building stores and
      // goods travel physically — runs on the production tick's output so
      // needs/satisfaction below already see delivered warehouse stock.
      const chainRes = advanceChainTick({
        cubes: prod.cubes,
        warehouse: prod.warehouse,
        chains: state.chains,
        population: state.population,
        citizens: state.citizens,
        prayerBonusPool: prod.prayerBonusPool,
        nowTotalGameMinutes: totalGameMinutes(state.clock),
        totalMonths: state.totalMonths,
        prices: state.prices,
        kingdomPath: state.kingdomPath,
        bridges: state.bridges,
        privateAds: state.privateAds,
        // Chain Step 3 (element 2 M4/M5): purchase-order settlements
        // move through the gold slice — the live game always threads
        // it, so no cross-owner leg is ever free in play.
        gold: {
          gold: state.gold,
          treasurySilver: state.treasurySilver ?? 0,
          citizenWealth: state.citizenWealth,
          palaceOfPeople: state.palaceOfPeople,
          peoplesBank: state.peoplesBank,
          ledger: state.ledger,
          day: state.day,
          citizens: state.citizens,
        },
      });
      let nextChains = chainRes.chains;

      // Chain Step 3, chain-plan element 5 (leather → shoes): the
      // production tick completed pasture cycles on this tick — count
      // them into the chain ledger's slaughter-cycle counters, the sole
      // source for creating hide. The hide itself already landed in
      // the warehouse beside the meat (production.ts); only the
      // COUNTER rides here, so the bound stays exact.
      if (prod.pastureCycles.sheep > 0 || prod.pastureCycles.cattle > 0) {
        nextChains = {
          ...nextChains,
          totals: {
            ...nextChains.totals,
            pastureCyclesSheep:
              nextChains.totals.pastureCyclesSheep + prod.pastureCycles.sheep,
            pastureCyclesCattle:
              nextChains.totals.pastureCyclesCattle + prod.pastureCycles.cattle,
          },
        };
      }

      let nextCubes = chainRes.cubes;
      let nextWarehouse = chainRes.warehouse;
      let nextGold = state.gold;
      let nextDailyShopGold = 0;
      let nextMonthlyBusinessTax = state.monthlyBusinessTax;
      let nextPopulation = state.population;
      let nextReputation = state.reputation;
      let nextHungerFlag = state.hungerFlag;
      let nextDay = state.day;
      const prevTotalGameMin = totalGameMinutes(state.clock);
      const clockStep = advanceClock(state.clock, 1);
      const nextClock = clockStep.clock;
      const nextTotalGameMin = totalGameMinutes(nextClock);
      const dayWrapped = clockStep.daysWrapped > 0;
      let nextTickInDay = Math.floor(
        nextClock.secondsOfDay / CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
      );
      // V3.76 live bourse: chain trades move prices in the SAME second.
      const instantRes = applyInstantTrades(state.prices, state.livePressure ?? {}, netInstantTrades(chainRes.tradeEvents));
      // Houses unification: every real chain deal mints its instant
      // receipt in this same second (gross qty = real volume; the
      // price impact above nets matched legs, the receipt book does
      // not hide either side).
      const nextBourseReceipts = chainRes.tradeEvents.length > 0
        ? recordBourseReceipts(state.bourseReceipts, chainRes.tradeEvents.map((t) => ({
            resource: t.resource,
            qty: t.qty,
            side: t.side,
            priceSilver: state.prices[t.resource] ?? 0,
            day: state.day,
            sourceAr: t.side === 'demand' ? 'طلب شراء سلسلة/محل' : 'عرض بيع سلسلة/محل',
          })))
        : state.bourseReceipts;
      let nextPrices = instantRes.prices;
      let nextLivePressure = instantRes.pressure;
      let nextLiveInstantToday = state.liveInstantToday;
      let nextPreviousPrices = state.previousPrices;
      let nextPriceHistory = state.priceHistory;
      let nextStockHistory = state.stockHistory;
      let nextSoldHistory = state.soldHistory ?? {};
      let nextBourseCoverDays = state.bourseCoverDays ?? {};
      let nextMarketStory = state.marketStory ?? [];
      let nextDailyBought = state.dailyBought;
      let nextDailySold = state.dailySold;
      let nextTicker = state.tickerMessage;
      let nextVillagesJoined = state.villagesJoined;
      let lastJoinedVillageCubeId = state.lastJoinedVillageCubeId;
      let lastJoinedVillageSeq = state.lastJoinedVillageSeq;
      let nextCitizenWealth = state.citizenWealth;
      let nextArrears = state.arrears;
      // Board repair V1: the wage-system state and the treasury's
      // silver purse ride the tick (daily settlement + boundaries).
      let nextSalarySystem = state.salarySystem;
      let nextKingsCoin = state.kingsCoin;
      let nextMinimumWageGold = state.minimumWageGold;
      let nextWorldDemand = state.worldDemand ?? createWorldDemandState();
      let nextWageIndex = state.wageIndex ?? createWageIndexState();
      let nextKingdomPath = state.kingdomPath ?? createKingdomPathState();
      let nextDefection = state.defection;
      let nextEconomyShadow = state.economyShadow;
      // Scenario S2: the fund book + mission progress ride the tick
      // only when the flag is on (absent = the pre-S2 tick exactly).
      let nextScenario = state.scenarioEnabled === true ? state.scenario : undefined;
      let nextTreasurySilver = state.treasurySilver ?? 0;
      let nextLastPayroll = state.lastPayroll;
      // V3.471: instant chain trades already moved nextPrices this
      // tick — the index must read those live prices, not yesterday's
      // rollover value, or it lags all day and jumps on re-entry.
      let nextInflationIndex = computeInflationIndex(nextPrices);
      let nextLedger = state.ledger;
      let nextLastInflationWarnMonth = state.lastInflationWarnMonth;
      let nextCitizens = state.citizens;
      let nextCitizenId = state.nextCitizenId;
      let nextTotalMonths = state.totalMonths;
      let nextOfficeFaxes = state.officeFaxes;
      let nextPoliceRecords = state.policeRecords;
      let nextLastMonthStats = state.lastMonthStats;
      let nextLandRequests = state.landRequests;
      let nextInvestmentContracts = state.investmentContracts;
      let nextPrivateAds = state.privateAds;
      let nextLastSpentMonth = state.lastSpentMonth;
      let nextPalaceOfPeople = state.palaceOfPeople;
      let nextBankTrust = state.bankTrust;
      let nextBankLoans = state.bankLoans;
      let nextPeoplesBank = state.peoplesBank;
      // Chain Step 3 (element 2 M4/M5): adopt the purchase-order
      // settlements the chain tick made (treasury, citizen wealth and
      // the ledger ride the same variables the monthly processor below
      // receives, so a settlement is never overwritten by a later step).
      if (chainRes.gold) {
        nextGold = chainRes.gold.gold;
        nextTreasurySilver = chainRes.gold.treasurySilver ?? nextTreasurySilver;
        nextCitizenWealth = chainRes.gold.citizenWealth;
        nextLedger = chainRes.gold.ledger;
        if (chainRes.gold.citizens) nextCitizens = chainRes.gold.citizens;
        nextPalaceOfPeople = chainRes.gold.palaceOfPeople;
        nextPeoplesBank = chainRes.gold.peoplesBank;
      }
      // Board queue #2: the Istisna contract rides the tick (its
      // installments settle inside the monthly processor).
      let nextConstructionIstisna = state.constructionIstisna;
      let nextLastBankNetWorthWarnMonth = state.lastBankNetWorthWarnMonth;
      let nextAdvisorBriefing = state.advisorBriefing;
      // Daily secretary: the day's briefing list + the start-of-day
      // baseline ride the tick like the monthly briefing (optional
      // fields — absent on fresh state, so the OFF soak's serialized
      // hash never sees them until a briefing exists).
      let nextAdvisorDailyBriefings = state.advisorDailyBriefings;
      let nextAdvisorDaySnapshot = state.advisorDailySnapshot;
      // Daily secretary: rollover outputs captured for the briefing —
      // rec / dailyRes / mp each live in an inner block, so their
      // counts ride out here (all zero when the block never runs).
      let dayRolloverBirths = 0;
      let dayRolloverArrivals = 0;
      let dayRolloverEmigrated = 0;
      let dayWagePaidGold = 0;
      let dayWageDueGold = 0;
      let dayWageWorkers = 0;
      let dayMonthPayrollPaid = 0;
      let dayMonthPayrollWorkers = 0;
      let nextDecrees = state.decrees;
      let nextProvinces = state.provinces;
      let nextCamp = state.camp;
      let nextPendingArrivals = state.pendingArrivals;
      let nextProvinceEvents = state.provinceEvents;
      let nextLastImportedFoodUnits = state.lastImportedFoodUnits ?? 0;
      let nextPrayerLog = state.prayerLog;
      let nextLastPrayerTriggerKey = state.lastPrayerTriggerKey;
      const nextPrayerBonusPool = chainRes.prayerBonusPool;
      let nextActivePrayer = state.activePrayer;
      let nextPrayerBanner = state.prayerBanner;
      let nextEternalRecord = state.eternalRecord;
      // First-session fix S3/S8: departure record + food-guide baseline,
      // threaded through the tick exactly like the eternal record.
      let nextDepartureRecord = state.departureRecord;
      let nextLastFoodGuideDays = state.lastFoodGuideDays;
      let nextLastFoodGuidePopulation = state.lastFoodGuidePopulation;
      let nextLastDeathMonth = state.lastDeathMonth ?? -1;
      // V5 Prompt 10 (E3): named population causes accumulate here.
      let nextPopulationLedger = state.populationLedger;
      // V5 Prompt 11: inheritance & cemetery state.
      let nextEstates = state.estates;
      let nextCemetery = state.cemetery;
      let nextInheritanceTrusts = state.inheritanceTrusts;
      // Chain Step 3 (B29): faraid state threaded the same way.
      let nextInheritanceTrustsSilver = state.inheritanceTrustsSilver;
      let nextAssetShares = state.assetShares;
      let nextShareOffers = state.shareOffers;
      // Chain Step 3 (Step-5 hooks): hook state threaded the same way.
      let nextDecisionLog = state.decisionLog;
      let nextHotelGuests = state.hotelGuests ?? [];
      let nextCultureVector = state.cultureVector;
      let nextCultureLedger = state.cultureLedger;
      let nextMizanSnapshots = state.mizanSnapshots;
      // Mizan م4: the wage-pressure market state, threaded the same way.
      let nextWagePressure = state.wagePressure;
      // V5 Prompt 12: clinic medicine stock.
      let nextHealth = state.health;
      const tickEmbassyCubeIds =
        state.embassyPlots.length > 0
          ? new Set(state.embassyPlots.map((p) => p.cubeId))
          : undefined;
      const joinedVillagesThisTick: Array<{ id: number; name: string }> = [];
      const newToasts: ToastItem[] = [];
      let pendingAudioCue = state.pendingAudioCue;

      // V5 Prompt 2 Element 2 (Single prayer trigger site): clock advance -> prayer trigger -> day/month rollover
      const dayForPrayer = dayWrapped ? state.day + 1 : state.day;
      const prayerCross = detectPrayerCrossing(
        prevTotalGameMin,
        nextTotalGameMin,
        dayForPrayer,
        nextClock,
        nextLastPrayerTriggerKey
      );
      if (prayerCross) {
        // Finalize any prior unlogged prayer session before starting a new one
        if (nextActivePrayer && !nextActivePrayer.logged) {
          nextPrayerLog = appendPrayerLog(nextPrayerLog, {
            day: nextActivePrayer.day,
            key: nextActivePrayer.key,
            attendance: nextActivePrayer.completedCitizenIds.length,
          });
          nextActivePrayer = null;
        }

        nextLastPrayerTriggerKey = prayerCross.triggerKey;
        const staffedMosques = getStaffedMosqueCubes(
          nextCubes,
          nextPopulation,
          nextCitizens
        );
        const hasStaffedMosque = staffedMosques.length > 0;
        const attendees = hasStaffedMosque
          ? selectPrayerAttendees(
              {
                clock: nextClock,
                cubes: nextCubes,
                totalMonths: nextTotalMonths,
                population: nextPopulation,
                citizens: nextCitizens,
              },
              staffedMosques,
              undefined,
              prayerCross.entry.key,
              prayerCross.entry.minute
            )
          : [];

        prayerSessionCounter += 1;
        nextPrayerBanner = {
          id: prayerSessionCounter,
          day: dayForPrayer,
          key: prayerCross.entry.key,
          nameAr: prayerCross.entry.nameAr,
          selectedCount: attendees.length,
          hasStaffedMosque,
        };
        pendingAudioCue = makeCue('prayer');

        if (hasStaffedMosque) {
          if (attendees.length > 0) {
            nextActivePrayer = {
              id: prayerSessionCounter,
              day: dayForPrayer,
              key: prayerCross.entry.key,
              nameAr: prayerCross.entry.nameAr,
              triggerAbsMinute: nextTotalGameMin,
              deadlineAbsMinute: nextTotalGameMin + PRAYER_SESSION_MAX_MINUTES,
              attendees,
              completedCitizenIds: [],
              logged: false,
            };
          } else {
            nextPrayerLog = appendPrayerLog(nextPrayerLog, {
              day: dayForPrayer,
              key: prayerCross.entry.key,
              attendance: 0,
            });
          }
        }
      } else if (
        nextActivePrayer &&
        !nextActivePrayer.logged &&
        nextTotalGameMin >= nextActivePrayer.deadlineAbsMinute
      ) {
        // 5 game-minutes after trigger: log actual completions and close the session
        nextPrayerLog = appendPrayerLog(nextPrayerLog, {
          day: nextActivePrayer.day,
          key: nextActivePrayer.key,
          attendance: nextActivePrayer.completedCitizenIds.length,
        });
        nextActivePrayer = null;
      }

      // Daily secretary: a state with no baseline yet (fresh genesis,
      // or a pre-secretary save) seeds it from the state at the first
      // tick it is seen in — the diff then covers everything built
      // after that tick, and nothing before it is claimed. (A session
      // that starts exactly on a rollover tick still skips that one
      // day's diff rather than inventing it: the seed below lands
      // after the briefing for the day just ended is computed.)
      if (!nextAdvisorDaySnapshot) {
        nextAdvisorDaySnapshot = takeAdvisorDaySnapshot(
          state.day,
          state.gold,
          state.population,
          state.cubes,
          state.treasurySilver
        );
      }

      if (dayWrapped) {
        nextDailyShopGold = 0;
        nextDay += 1;

        const dayTaxMoodDelta = computeTaxMoodDelta(
          state.taxPolicy,
          nextCitizenWealth,
          nextPopulation
        );
        // AUD-21: real job distribution BEFORE the day-rollover
        // population decision — a workplace built or a worker who
        // arrived during the day is seated before satisfaction is
        // judged and anyone decides to emigrate. The post-reconcile
        // matching below still seats same-day arrivals; re-running
        // matching on an unchanged world is a no-op.
        const preRolloverMatch = runDailyLaborMatching({
          citizens: nextCitizens,
          cubes: nextCubes,
          population: nextPopulation,
          totalMonths: nextTotalMonths,
          privateAds: nextPrivateAds,
          minimumWageGold: nextMinimumWageGold,
          wagePressure: state.wagePressure.factors,
        });
        nextCitizens = preRolloverMatch.citizens;
        nextPrivateAds = preRolloverMatch.privateAds;
        const peopleRes = processDayRolloverPeople(
          nextCubes,
          nextWarehouse,
          nextPopulation,
          nextReputation,
          state.level,
          dayTaxMoodDelta,
          nextCitizens,
          nextTotalMonths,
          {
            defectionShieldFloor:
              (state.absenceShieldUntilDay ?? 0) >= nextDay
                ? state.absenceShieldFloor
                : undefined,
          }
        );
        nextWarehouse = peopleRes.warehouse;
        if (peopleRes.citizens) nextCitizens = peopleRes.citizens;
        nextPopulation = peopleRes.population;
        nextReputation = peopleRes.reputation;
        nextHungerFlag = peopleRes.hungerFlag;

        // Element 1.5 & 7.2: Restore citizens.length === population & clean up emigrated private owners
        const citizensBeforeRollover = nextCitizens;
        if (nextCitizens.length !== nextPopulation) {
          const prevBeforeRec = nextCitizens;
          const rec = reconcileCitizens({
            citizens: nextCitizens,
            nextCitizenId,
            population: nextPopulation,
            totalMonths: nextTotalMonths,
            citizenWealth: nextCitizenWealth,
            policeRecords: nextPoliceRecords,
            // Board repair V1: today's arrivals are stamped with
            // their entry day (pro-rated first advance).
            currentDay: nextDay,
            // Tier 2-C: day-rollover births get the same culture drift
            // as monthly-processor births — one rule for every child
            // born in this kingdom.
            culturePressure: computeKingdomCulturePressure(
              nextCitizens,
              nextCubes
            ),
            houseUnitsByCube: countHouseUnitsByCube(nextCubes),
            standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId(nextCubes, nextCitizens),
            workingIds: workingCitizenIds(nextCubes, nextCitizens, nextTotalMonths),
          });
          nextCitizens = rec.citizens;
          nextCitizenId = rec.nextCitizenId;
          nextCitizenWealth = rec.citizenWealth;
          nextPoliceRecords = rec.policeRecords;
          // V5 Prompt 10 (E3): the daily growth/shrink that the people
          // rollover just decided is materialized HERE, by reconcile —
          // so its causes (births into households / arrivals /
          // emigration) are recorded under the month in progress. The
          // satisfaction-driven target itself is unchanged; only its
          // explanation is new. Zero unexplained deltas.
          nextPopulationLedger = recordPopulationCauses(
            nextPopulationLedger,
            nextTotalMonths,
            {
              births: rec.birthsCount,
              arrivals: rec.arrivalsCount,
              emigrated: rec.emigratedCount,
            }
          );
          // Daily secretary: the rollover's own population counts ride
          // out to the briefing computed at the end of this tick (rec
          // lives in this inner block; the briefing does not).
          dayRolloverBirths = rec.birthsCount;
          dayRolloverArrivals = rec.arrivalsCount;
          dayRolloverEmigrated = rec.emigratedCount;
          if (rec.localEmigratedWealth > 0) {
            const emigTx = transferGold(
              {
                gold: nextGold,
                citizenWealth: nextCitizenWealth + rec.localEmigratedWealth,
                palaceOfPeople: nextPalaceOfPeople,
                peoplesBank: nextPeoplesBank,
                ledger: nextLedger,
                day: nextDay,
              },
              {
                from: 'citizens',
                to: 'palace',
                amount: rec.localEmigratedWealth,
                kind: 'gift',
                labelAr: 'تصفية تركة مهاجر',
                exact: true,
              }
            );
            if (emigTx.ok) {
              nextPalaceOfPeople = emigTx.state.palaceOfPeople;
            }
          }

          const emig = cleanupEmigratedPrivateOwners({
            cubes: nextCubes,
            previousCitizens: prevBeforeRec,
            citizens: nextCitizens,
            privateAds: nextPrivateAds,
            policeRecords: nextPoliceRecords,
            totalMonths: nextTotalMonths,
            shareOffers: nextShareOffers,
            assetShares: nextAssetShares,
          });
          nextCubes = emig.cubes;
          nextCitizens = emig.citizens;
          nextPrivateAds = emig.privateAds;
          nextPoliceRecords = emig.policeRecords;
          nextShareOffers = emig.shareOffers;
          nextAssetShares = emig.assetShares;
        }

        // Complaints FIX 5: event-driven daily matching — a workplace
        // built, a worker arrived, a job lost, or a 14th birthday
        // during the day is matched TODAY, not at month-end. Same
        // rules as the monthly processor; payroll/wages stay monthly.
        // Runs whether or not the reconcile above fired: the normal
        // day has citizens.length === population.
        const dailyMatch = runDailyLaborMatching({
          citizens: nextCitizens,
          cubes: nextCubes,
          population: nextPopulation,
          totalMonths: nextTotalMonths,
          privateAds: nextPrivateAds,
          minimumWageGold: nextMinimumWageGold,
          wagePressure: state.wagePressure.factors,
        });
        nextCitizens = dailyMatch.citizens;
        nextPrivateAds = dailyMatch.privateAds;
        // V3.410: housing allocation is daily too — a free house or
        // hotel place empties tents today, not at month-end.
        {
          const housingDay = runHousingOffice(nextCitizens, nextCubes, nextTotalMonths, nextPoliceRecords, nextOfficeFaxes);
          nextCitizens = housingDay.citizens;
          nextPoliceRecords = housingDay.policeRecords;
          nextOfficeFaxes = housingDay.officeFaxes;
          const campDay = syncArrivalCamp(nextCitizens, nextCubes, nextTotalMonths, nextCamp?.cubeId ?? null);
          nextCitizens = campDay.citizens;
          nextCamp = campDay.camp;
          nextPendingArrivals = campDay.pendingArrivals;
        }

        // Board repair V1 (mint rule): citizens who left at this
        // rollover settle their held silver fractions back into the
        // treasury purse — value moved, never destroyed.
        const exitedSilverToday = sweepExitedCitizenSilver(
          citizensBeforeRollover,
          nextCitizens
        );
        if (exitedSilverToday > 0) {
          const swept = purseAdd(
            { gold: nextGold, silver: nextTreasurySilver },
            exitedSilverToday
          );
          nextGold = swept.gold;
          nextTreasurySilver = swept.silver;
        }

        // First-session fix S3: every citizen who left at this
        // rollover is frozen into the permanent departure record —
        // the diff against the pre-rollover list is the complete set
        // of exits (reconcile is the only removal funnel; deaths are
        // a monthly-processor event and never happen on this path).
        {
          const presentIds = new Set(nextCitizens.map((c) => c.id));
          const exitedToday = citizensBeforeRollover.filter(
            (c) => !presentIds.has(c.id)
          );
          if (exitedToday.length > 0) {
            nextDepartureRecord = appendDepartureRecords(
              nextDepartureRecord,
              exitedToday.map((c) =>
                buildDepartureRecord(
                  c,
                  citizensBeforeRollover,
                  nextTotalMonths,
                  'conditions'
                )
              )
            );
          }
        }

        if (peopleRes.hungerFlag) {
          newToasts.push(createToast(STRINGS.toasts.hungerOccurred, 'warning'));
        }

        // First-session fix S1: the water-shortage warning — the
        // mirror of the hunger warning above. It fires whenever the
        // stored water falls below ~2 days of REAL consumption
        // (drinking + the farms' own draw, net of well production),
        // computed fresh at every rollover, so it re-fires while the
        // kingdom stays in the zone and never fires on a script.
        {
          const waterDays = computeWaterDaysOfSupply(
            nextWarehouse,
            nextCubes,
            nextPopulation
          );
          // V3.1354: no standing well = locked water, thirst
          // scores zero however full the storehouse is — name
          // it, never let stored days read as plenty.
          if (nextPopulation > 0 && !hasRealWaterSource(nextCubes)) {
            newToasts.push(
              createToast(STRINGS.toasts.lockedWaterWarning, 'warning')
            );
          } else if (waterDays < 2) {
            newToasts.push(
              createToast(
                STRINGS.toasts.waterShortageWarning(Math.floor(waterDays)),
                'warning'
              )
            );
          }
        }

        // First-session fix S8: the founding toast promised "food for
        // ~10 days" — computed for the founding mouths. When growth
        // halves the real figure, the guidance is re-issued with the
        // NEW figure and the baseline moves with it (a recovery
        // silently ratchets the baseline up; no toast spam).
        {
          // V3.1345: the guide counts the staffed shelf too —
          // warehouse + pantry only collapsed it to 0 beside a
          // full shelf (same law as advisorFoodDaysLeft).
          const foodDaysNow = advisorFoodDaysLeft(
            nextWarehouse,
            nextPopulation,
            nextCitizens,
            nextChains.stores,
            nextCubes
          );
          if (foodDaysNow >= nextLastFoodGuideDays) {
            nextLastFoodGuideDays = foodDaysNow;
            nextLastFoodGuidePopulation = nextPopulation;
          } else if (foodDaysNow * 2 <= nextLastFoodGuideDays) {
            newToasts.push(
              createToast(
                STRINGS.toasts.foodGuideUpdate(foodDaysNow),
                'warning'
              )
            );
            nextLastFoodGuideDays = foodDaysNow;
            nextLastFoodGuidePopulation = nextPopulation;
          }
        }
        if (peopleRes.popEvent === 'grow') {
          newToasts.push(createToast(STRINGS.toasts.newFamilies, 'success'));
        } else if (peopleRes.popEvent === 'shrink') {
          newToasts.push(createToast(STRINGS.toasts.familiesLeft, 'warning'));
        }

        // Element 3.1: When online in Shared World, disable local daily bourse roll (worldBourse/current owns prices).
        // In local mode (skipLocalBourseRoll falsy), run exact Prompt 2 daily roll.
        if (!action.skipLocalBourseRoll) {
          // «السوق يعضّ» 12-أ: measure Days of Cover from the real
          // stock + population + recorded sales BEFORE the roll, and
          // let the scarcity band widen the ceiling for this close.
          const prevCoverDays = nextBourseCoverDays;
          const coverDays = computeBourseCoverDays({
            warehouse: nextWarehouse,
            population: nextPopulation,
            soldHistory: nextSoldHistory,
          });
          const rollBought = { ...nextDailyBought };
          const rollSold = { ...nextDailySold };
          if (nextLiveInstantToday) {
            for (const k of Object.keys(rollBought) as TradedResourceKey[]) {
              rollBought[k] = Math.max(0, (rollBought[k] ?? 0) - (nextLiveInstantToday.bought[k] ?? 0));
              rollSold[k] = Math.max(0, (rollSold[k] ?? 0) - (nextLiveInstantToday.sold[k] ?? 0));
            }
          }
          const bourseRes = rolloverBoursePrices(
            nextPrices,
            rollBought,
            rollSold,
            state.level,
            Math.random,
            coverDays
          );
          nextPrices = bourseRes.prices;
          nextPreviousPrices = bourseRes.previousPrices;
          nextTicker = bourseRes.tickerMessage;
          nextInflationIndex = bourseRes.inflationIndex;
          // Mega-audit Tier 6 (F5): the day's close enters the
          // bourse's 7-day memory (prices + warehouse snapshot).
          const histRes = pushBourseDayHistory(
            nextPriceHistory,
            nextStockHistory,
            nextPrices,
            nextWarehouse
          );
          nextPriceHistory = histRes.priceHistory;
          nextStockHistory = histRes.stockHistory;
          nextSoldHistory = pushBourseSoldHistory(
            nextSoldHistory,
            nextDailySold
          );
          nextBourseCoverDays = coverDays;
          // «السوق يعضّ» 4-ج: the day's significant moves and any
          // good entering extreme scarcity enter the forensic log
          // with their measured cause chains.
          const storyCtx = {
            day: nextDay,
            month: nextTotalMonths,
            stockOf: (resource: TradedResourceKey) =>
              Math.max(0, Math.floor(nextWarehouse[resource] ?? 0)),
          };
          nextMarketStory = appendMarketStory(nextMarketStory, [
            ...buildPriceMoveEntries(bourseRes.moves, storyCtx),
            ...buildScarcityEntries(
              prevCoverDays,
              coverDays,
              state.level,
              storyCtx
            ),
          ]);
          nextDailyBought = createEmptyTradeVolumes();
          nextDailySold = createEmptyTradeVolumes();
          nextLiveInstantToday = undefined;
        } else {
          nextDailyBought = createEmptyTradeVolumes();
          nextDailySold = createEmptyTradeVolumes();
          nextLiveInstantToday = undefined;
        }

        // «السوق يعضّ» 4-أ: the daily solvency pass — every private
        // business is measured once per day against its own ledger
        // (cash vs obligations, net equity), transitions are written
        // to the market-story log, and an insolvent business is
        // liquidated through the closure sale before the monthly
        // heartbeat sees this day. Idempotent per day by design.
        {
          const solvency = runDailySolvencyPass({
            citizens: nextCitizens,
            cubes: nextCubes,
            privateAds: nextPrivateAds,
            chains: nextChains,
            warehouse: nextWarehouse,
            prices: nextPrices,
            gold: {
              gold: nextGold,
              treasurySilver: nextTreasurySilver,
              citizenWealth: nextCitizenWealth,
              palaceOfPeople: nextPalaceOfPeople,
              peoplesBank: nextPeoplesBank,
              ledger: nextLedger,
              day: nextDay,
              citizens: nextCitizens,
            },
            day: nextDay,
            totalMonths: nextTotalMonths,
            assetShares: nextAssetShares,
          });
          nextCitizens = solvency.citizens;
          nextCitizenWealth = solvency.gold.citizenWealth;
          nextCubes = solvency.cubes;
          nextPrivateAds = solvency.privateAds;
          nextChains = solvency.chains;
          nextWarehouse = solvency.warehouse;
          nextGold = solvency.gold.gold;
          nextTreasurySilver = solvency.gold.treasurySilver ?? nextTreasurySilver;
          nextPalaceOfPeople = solvency.gold.palaceOfPeople;
          nextPeoplesBank = solvency.gold.peoplesBank;
          nextLedger = solvency.gold.ledger;
          if (solvency.faxes.length > 0) {
            nextOfficeFaxes = appendOrMergeFaxes(
              nextOfficeFaxes,
              solvency.faxes,
              false
            );
          }
          if (solvency.story.length > 0) {
            nextMarketStory = appendMarketStory(
              nextMarketStory,
              solvency.story
            );
          }
        }

        // Element 5.3: Once per month, warn if inflation index > 130 at rollover
        const currentMonth = Math.floor((nextDay - 1) / MONTH_DAYS) + 1;
        if (
          nextInflationIndex > 130 &&
          // V3.480: a stamp ahead of the calendar month is
          // impossible honestly (cleanWarnMonth); it must not
          // silence the warning — only this month's own stamp
          // blocks a repeat.
          nextLastInflationWarnMonth !== currentMonth
        ) {
          nextLastInflationWarnMonth = currentMonth;
          newToasts.push(
            createToast(
              `تحذير الخزنة: الغلاء مرتفع (${pointsCountAr(nextInflationIndex)}) — راجع نشرة البورصة`,
              'warning'
            )
          );
        }

        // Unified monthly heartbeat on days 31, 61, 91...
        if ((nextDay - 1) % MONTH_DAYS === 0 && nextDay > 1) {
          const mp = runMonthlyProcessor({
            cubes: nextCubes,
            warehouse: nextWarehouse,
            prices: nextPrices,
            priceHistory: nextPriceHistory,
            stockHistory: nextStockHistory,
            inflationIndex: nextInflationIndex,
            population: nextPopulation,
            gold: nextGold,
            arrears: nextArrears,
            salaryMode: nextSalarySystem?.mode,
            salarySystem: nextSalarySystem,
            kingsCoin: nextKingsCoin,
            level: state.level,
            treasurySilver: nextTreasurySilver,
            minimumWageGold: nextMinimumWageGold,
            worldDemand: nextWorldDemand,
            wageIndex: nextWageIndex,
            kingdomPath: nextKingdomPath,
            defection: nextDefection,
            satisfaction: state.satisfaction,
            reputation: nextReputation,
            absenceShield: false,
            borderOpen: state.borderOpen,
            citizenWealth: nextCitizenWealth,
            citizens: nextCitizens,
            nextCitizenId,
            totalMonths: nextTotalMonths,
            officeFaxes: nextOfficeFaxes,
            policeRecords: nextPoliceRecords,
            monthlyBusinessTax: nextMonthlyBusinessTax,
            landRequests: nextLandRequests,
            investmentContracts: nextInvestmentContracts,
            privateAds: nextPrivateAds,
            lastSpentMonth: nextLastSpentMonth,
            lastMonthStats: nextLastMonthStats,
          graves: nextCemetery.graves,
            palaceOfPeople: nextPalaceOfPeople,
            bankTrust: nextBankTrust,
            bankLoans: nextBankLoans,
            peoplesBank: nextPeoplesBank,
            constructionIstisna: nextConstructionIstisna,
            dailyBought: nextDailyBought,
            dailySold: nextDailySold,
            lastBankNetWorthWarnMonth: nextLastBankNetWorthWarnMonth,
            taxPolicy: state.taxPolicy,
            politicsEnabled: state.politicsEnabled === true,
            decrees: nextDecrees,
            advisorBriefing: nextAdvisorBriefing,
            provinces: nextProvinces,
            camp: nextCamp,
            provinceEvents: nextProvinceEvents,
            embassyCubeIds: tickEmbassyCubeIds,
            hungerFlag: nextHungerFlag,
            isOffline: false,
            eternalRecord: nextEternalRecord,
            departureRecord: nextDepartureRecord,
            lastDeathMonth: nextLastDeathMonth,
            estates: nextEstates,
            cemetery: nextCemetery,
            inheritanceTrusts: nextInheritanceTrusts,
            inheritanceTrustsSilver: nextInheritanceTrustsSilver,
            assetShares: nextAssetShares,
            shareOffers: nextShareOffers,
            decisionLog: nextDecisionLog,
            hotelGuests: nextHotelGuests,
            citizenLearningEnabled: state.citizenLearningEnabled,
            movementLayerEnabled: state.movementLayerEnabled,
            scenarioEnabled: state.scenarioEnabled,
            scenario: nextScenario,
            cultureVector: nextCultureVector,
            cultureLedger: nextCultureLedger,
            mizanSnapshots: nextMizanSnapshots,
            wagePressure: nextWagePressure,
            health: nextHealth,
            chains: nextChains,
            populationLedger: nextPopulationLedger,
            day: nextDay,
          });
          nextChains = mp.chains;
          nextTotalMonths = mp.totalMonths;
          nextPopulation = mp.population;
          nextCubes = mp.cubes;
          nextWarehouse = mp.warehouse;
          nextGold = mp.gold;
          nextArrears = mp.arrears;
          nextSalarySystem = mp.salarySystem;
          if (mp.kingsCoin) nextKingsCoin = mp.kingsCoin;
          if (mp.scenario) nextScenario = mp.scenario;
          nextTreasurySilver = mp.treasurySilver;
          nextCitizenWealth = mp.citizenWealth;
          nextLastPayroll = mp.lastPayroll;
          // Daily secretary: the month's payroll total rides out to
          // the briefing (mp lives in this inner block).
          dayMonthPayrollPaid = mp.paid;
          dayMonthPayrollWorkers = mp.lastPayroll.workers;
          nextCitizens = mp.citizens;
          nextCitizenId = mp.nextCitizenId;
          nextOfficeFaxes = mp.officeFaxes;
          nextPoliceRecords = mp.policeRecords;
          nextLastMonthStats = mp.lastMonthStats;
          nextMonthlyBusinessTax = mp.monthlyBusinessTax;
          nextLandRequests = mp.landRequests;
          nextInvestmentContracts =
            mp.investmentContracts ?? nextInvestmentContracts;
          nextPrivateAds = mp.privateAds;
          nextLastSpentMonth = mp.lastSpentMonth;
          nextPalaceOfPeople = mp.palaceOfPeople;
          nextBankTrust = mp.bankTrust;
          nextBankLoans = mp.bankLoans;
          nextPeoplesBank = mp.peoplesBank;
          nextConstructionIstisna = mp.constructionIstisna;
          nextDailyBought = mp.dailyBought as any;
          nextDailySold = mp.dailySold as any;
          nextLastBankNetWorthWarnMonth = mp.lastBankNetWorthWarnMonth;
          nextAdvisorBriefing = mp.advisorBriefing;
          nextDecrees = mp.decrees;
          nextProvinces = mp.provinces;
          nextCamp = mp.camp;
          nextPendingArrivals = mp.pendingArrivals;
          nextProvinceEvents = mp.provinceEvents;
          nextEternalRecord = mp.eternalRecord;
          nextDepartureRecord = mp.departureRecord;
          nextLastDeathMonth = mp.lastDeathMonth;
          nextPopulationLedger = mp.populationLedger;
          nextEstates = mp.estates;
          nextCemetery = mp.cemetery;
          nextInheritanceTrusts = mp.inheritanceTrusts;
          nextInheritanceTrustsSilver = mp.inheritanceTrustsSilver;
          nextAssetShares = mp.assetShares;
          nextShareOffers = mp.shareOffers;
          nextDecisionLog = mp.decisionLog;
          nextHotelGuests = mp.hotelGuests;
          nextCultureVector = mp.cultureVector;
          nextCultureLedger = mp.cultureLedger;
          nextMizanSnapshots = mp.mizanSnapshots;
          nextWagePressure = mp.wagePressure;
          nextWorldDemand = mp.worldDemand;
          nextWageIndex = mp.wageIndex;
          nextKingdomPath = mp.kingdomPath;
          nextDefection = mp.defection;
          if (mp.defectionReputationDelta !== 0) {
            nextReputation = Math.max(0, Math.min(100, nextReputation + mp.defectionReputationDelta));
          }
          nextMinimumWageGold = mp.minimumWageGold;
          nextHealth = mp.health;
          nextLastImportedFoodUnits = mp.importedFoodUnits;
          // Shadow runtime: annual advance after the month, once at
          // each multiple of 12; never touches game balances/population.
          nextEconomyShadow = advanceEconomyShadow(
            nextEconomyShadow,
            nextTotalMonths,
            `${state.nextCitizenId}|${state.citizens.map((c) => c.id).join(',')}`
          );

          for (const item of mp.ledgerItems) {
            nextLedger = appendLedger(
              nextLedger,
              item.day,
              item.kind,
              item.amount,
              item.labelAr,
              item.amountSilver,
              item.memoSilver
            );
          }

          // V3.1601: paid settles in silver / 100 and arrears carry a
          // silver remainder — name gold/silver, and silver-only
          // arrears must not announce full payment.
          if (nextArrears === 0 && (nextSalarySystem?.unpaidSilver ?? 0) === 0) {
            newToasts.push(
              createToast(
                `تم صرف رواتب الشهر: ${formatGoldAmountAr(mp.paid)} لـ${workersPaidCountAr(mp.lastPayroll.workers)}`,
                'info'
              )
            );
          } else {
            newToasts.push(
              createToast(
                `تحذير: الخزنة لم تكفِ الرواتب — متأخرات مجمعة ${formatGoldAmountAr(nextArrears + (nextSalarySystem?.unpaidSilver ?? 0) / SILVER_PER_GOLD)}`,
                'warning'
              )
            );
          }

          if (mp.summary.landRequestsGenerated > 0) {
            newToasts.push(
              createToast('وصل طلب استثمار جديد — عند المستشار وفي قصر الشعب', 'info')
            );
          }
        }

        // Board repair V1 — REAL daily settlement: on the daily
        // system, today's wages are paid TODAY, at the day rollover,
        // in exact silver (wageSettlement.ts). On a boundary day the
        // monthly heartbeat above has already run (a pending switch
        // resolved there governs from this day; the arrears retry
        // and the accumulator reset happened there), so this payment
        // is the new month's day 1. Totals accumulate into the
        // salary state for the boundary's payroll record.
        if (nextSalarySystem?.mode === 'daily') {
          const dayOfMonth = ((nextDay - 1) % MONTH_DAYS) + 1;
          const citizensBeforeDaily = nextCitizens;
          const dailyRes = settleDailyWageDay({
            citizens: nextCitizens,
            cubes: nextCubes,
            population: nextPopulation,
            minimumWageGold: nextMinimumWageGold,
            taxPolicy: state.taxPolicy,
            // Mizan م4: on a boundary day the heartbeat above already
            // evolved this month's factors (nextWagePressure); on
            // ordinary days it is the standing market state.
            wagePressure: nextWagePressure.factors,
            treasury: { gold: nextGold, silver: nextTreasurySilver },
            palaceGold: nextPalaceOfPeople.gold,
            arrears: {
              gold: nextArrears,
              silver: nextSalarySystem.unpaidSilver ?? 0,
              palaceSilver: nextSalarySystem.palaceWageSilver ?? 0,
            },
            dayOfMonth,
            totalMonths: nextTotalMonths,
          });
          nextCitizens = dailyRes.citizens;
          nextGold = dailyRes.treasury.gold;
          nextTreasurySilver = dailyRes.treasury.silver;
          nextPalaceOfPeople = {
            ...nextPalaceOfPeople,
            gold: dailyRes.palaceGold,
          };
          nextArrears = dailyRes.arrears.gold;
          nextCitizenWealth = sumCitizenWealth(nextCitizens);
          nextSalarySystem = {
            ...nextSalarySystem,
            unpaidSilver: dailyRes.arrears.silver,
            monthDueSilver:
              (nextSalarySystem.monthDueSilver ?? 0) + dailyRes.dueSilver,
            monthPaidSilver:
              (nextSalarySystem.monthPaidSilver ?? 0) + dailyRes.paidSilver,
            monthTaxWithheldSilver:
              (nextSalarySystem.monthTaxWithheldSilver ?? 0) + dailyRes.taxWithheldSilver,
            monthGrantsPaidSilver:
              (nextSalarySystem.monthGrantsPaidSilver ?? 0) + dailyRes.grantsPaidSilver,
            monthCrewDueSilver:
              (nextSalarySystem.monthCrewDueSilver ?? 0) + dailyRes.crewDueSilver,
            monthCrewPaidSilver:
              (nextSalarySystem.monthCrewPaidSilver ?? 0) + dailyRes.crewPaidSilver,
            monthPalaceCoverSilver:
              (nextSalarySystem.monthPalaceCoverSilver ?? 0) + dailyRes.palaceCoverSilver,
            monthPalaceExhausted:
              Boolean(nextSalarySystem.monthPalaceExhausted) || dailyRes.palaceExhausted,
            monthTreasuryBeforeSilver:
              typeof nextSalarySystem.monthTreasuryBeforeSilver === 'number'
                ? nextSalarySystem.monthTreasuryBeforeSilver
                : dailyRes.treasuryBeforeSilver,
            palaceWageSilver: dailyRes.arrears.palaceSilver ?? 0,
          };
          // Daily secretary: today's settled wages ride out to the
          // briefing (dailyRes lives in this inner block; V3.1600
          // silver-exact — flooring to whole gold hid the silver
          // part from the advisor's wage line).
          dayWagePaidGold = dailyRes.paidSilver / SILVER_PER_GOLD;
          dayWageDueGold = dailyRes.dueSilver / SILVER_PER_GOLD;
          dayWageWorkers = dailyRes.workers;
          // S1 — the King's Currency levy rides on the wages
          // ACTUALLY PAID today (post-settlement before/after diff,
          // exact silver; pre-unlock this is the identity).
          if (nextKingsCoin.unlocked) {
            const lev = applyWageLevy(
              citizensBeforeDaily,
              nextCitizens,
              nextKingsCoin,
              nextKingsCoin.deductionRatePct
            );
            if (lev.leviedSilver > 0) {
              nextCitizens = lev.citizens;
              nextKingsCoin = lev.coin;
              nextCitizenWealth = sumCitizenWealth(nextCitizens);
              // Scenario S2: today's levy gets its book line.
              if (nextScenario) {
                nextScenario = recordLevyLine(
                  nextScenario,
                  nextTotalMonths,
                  nextDay,
                  lev.leviedSilver
                );
              }
            }
          }
          for (const item of dailyRes.ledgerItems) {
            nextLedger = appendLedger(
              nextLedger,
              nextDay,
              item.kind,
              item.amount,
              item.labelAr,
              item.amountSilver,
              item.memoSilver
            );
          }

      // V3.205: private workers are paid today too, exact silver.
      {
        const privDaily = runPrivatePayroll({
          citizens: nextCitizens, privateAds: nextPrivateAds,
          totalMonths: nextTotalMonths, taxPolicy: state.taxPolicy,
          availableGrantSilver: nextGold * 100 + nextTreasurySilver,
          cadence: 'daily', dayOfMonth,
        });
        nextCitizens = privDaily.citizens; nextPrivateAds = privDaily.privateAds;
        const purse = purseAdd({ gold: nextGold, silver: nextTreasurySilver }, privDaily.taxWithheldSilver - privDaily.grantsPaidSilver);
        nextGold = purse.gold; nextTreasurySilver = purse.silver;
        if (Object.keys(privDaily.wagesByCube).length > 0) nextCubes = nextCubes.map((c) => privDaily.wagesByCube[c.id] ? addToPrivateBooks(c, { wages: privDaily.wagesByCube[c.id] }) : c);
        nextCitizenWealth = sumCitizenWealth(nextCitizens);
        nextSalarySystem = {
          ...nextSalarySystem,
          monthTaxWithheldSilver:
            (nextSalarySystem.monthTaxWithheldSilver ?? 0) + privDaily.taxWithheldSilver,
          monthGrantsPaidSilver:
            (nextSalarySystem.monthGrantsPaidSilver ?? 0) + privDaily.grantsPaidSilver,
        };
      }
        }

        // Scenario S2 — the nightly mission observation, from
        // tonight's real facts: the residence count over the final
        // citizens and the first licensed business's solvency
        // record over the final cubes (the daily solvency pass ran
        // earlier in this same tick). Idempotent per day inside
        // the engine; skipped entirely when the flag is off.
        if (nextScenario) {
          const homelessResidents = countHomelessResidents(nextCitizens, nextCubes);
          let business: { cubeId: number; solvent: boolean } | null = null;
          for (const cube of nextCubes) {
            if (
              cube.owner === 'player' &&
              typeof cube.privateOwnerId === 'number' &&
              cube.themeId &&
              cube.themeId !== 'house'
            ) {
              business = {
                cubeId: cube.id,
                solvent: cube.privateSolvency?.state !== 'illiquid' &&
                  cube.privateSolvency?.state !== 'insolvent',
              };
              break;
            }
          }
          const obs = observeScenarioDay(nextScenario, nextKingsCoin, {
            day: nextDay,
            totalMonths: nextTotalMonths,
            level: state.level,
            homelessResidents,
            business,
            // No per-business crown-transfer record exists in the
            // game yet, so this fact is honestly 0 in live play;
            // the engine's guard is armed and suite-proven.
            kingTransferToBusinessSilver: 0,
          });
          nextScenario = obs.scenario;
          nextKingsCoin = obs.coin;
        }

        // WP3 Independent Village Loyalty Check at Day Rollover
        const now = action.now ?? 0;
        let villageJoinedThisDay = false;
        nextCubes = nextCubes.map((cube) => {
          if (!cube.isVillage || cube.owner === 'player') return cube;
          if (
            isAdjacentToOwned(nextCubes, cube) &&
            nextReputation >= VILLAGE_JOIN_MIN_REPUTATION
          ) {
            const nextDays = cube.villageLoyaltyDays + 1;
            if (nextDays >= VILLAGE_JOIN_REQUIRED_DAYS) {
              villageJoinedThisDay = true;
              nextVillagesJoined += 1;
              lastJoinedVillageCubeId = cube.id;
              lastJoinedVillageSeq += 1;
              const vName = cube.villageName ?? 'الواحة';
              joinedVillagesThisTick.push({ id: cube.id, name: vName });
              nextTicker = STRINGS.bourse.tickerVillageJoined(vName);
              newToasts.push(
                createToast(STRINGS.toasts.villageJoined(vName), 'success', cube.id)
              );
              return {
                ...cube,
                owner: 'player' as const,
                isVillage: false,
                villageLoyaltyDays: 0,
                themeId: 'house' as const,
                secondThemeId: 'house' as const,
                builtAt: now,
                secondBuiltAt: now,
                progress: 0,
                secondProgress: 0,
              };
            }
            return { ...cube, villageLoyaltyDays: nextDays };
          }
          if (cube.villageLoyaltyDays !== 0) {
            return { ...cube, villageLoyaltyDays: 0 };
          }
          return cube;
        });

        pendingAudioCue = makeCue(villageJoinedThisDay ? 'levelUp' : 'day');
      }

      // Recompute provinces at end of TICK; keep existing references if unchanged
      const recomputedProvinces = computeProvinces({
        cubes: nextCubes,
        citizens: nextCitizens,
        population: nextPopulation,
        totalMonths: nextTotalMonths,
      });
      if (
        !provincesEqual(nextProvinces, recomputedProvinces) ||
        joinedVillagesThisTick.length > 0
      ) {
        const eventMonth =
          Math.floor((Math.max(1, nextDay) - 1) / MONTH_DAYS) + 1;
        const additions: ProvinceEvent[] = [];
        for (let i = 0; i < joinedVillagesThisTick.length; i++) {
          const jv = joinedVillagesThisTick[i];
          const joinedProv = findProvinceForCube(recomputedProvinces, jv.id);
          const provTitle = formatProvinceTitle(
            joinedProv ? joinedProv.nameAr : PALACE_PROVINCE_NAME
          );
          additions.push(
            createProvinceEvent(
              'village_joined',
              eventMonth,
              jv.id,
              `انضمت قرية ${jv.name} إلى ${provTitle}`
            )
          );
        }
        additions.push(
          ...diffProvincesForEvents(nextProvinces, recomputedProvinces, eventMonth)
        );
        if (additions.length > 0) {
          nextProvinceEvents = recordProvinceEvents(
            nextProvinceEvents,
            additions
          ).events;
        }
        nextProvinces = recomputedProvinces;
        const campSync = syncArrivalCamp(
          nextCitizens,
          nextCubes,
          nextTotalMonths,
          nextCamp.cubeId,
          tickEmbassyCubeIds
        );
        nextCitizens = campSync.citizens;
        if (
          campSync.camp.cubeId !== nextCamp.cubeId ||
          !numArraysEqual(campSync.camp.residentIds, nextCamp.residentIds)
        ) {
          nextCamp = campSync.camp;
        }
        nextPendingArrivals = campSync.pendingArrivals;
      }

      // Daily secretary (owner ruling 2026-12-06 15:25): the day just
      // ended (state.day) gets its briefing, built ONLY from real
      // records — the day's ledger, the market story, the rollover's
      // own counts, the start-of-day snapshot diff, and live-state
      // checks. Pure observer: it writes nothing back into the
      // simulation except its own list + the next snapshot, and the
      // monthly processor is untouched. A briefing for a day that
      // already has one is replaced, never duplicated.
      if (dayWrapped) {
        const dayBriefing = computeDailyBriefing({
          day: state.day,
          snapshot: nextAdvisorDaySnapshot ?? null,
          cubes: nextCubes,
          citizens: nextCitizens,
          warehouse: nextWarehouse,
          prices: nextPrices,
          gold: nextGold,
          population: nextPopulation,
          // The satisfaction as last evaluated (one tick ago) — the
          // tick recomputes it from this same state just below.
          satisfaction: state.satisfaction,
          needs: state.needs,
          hungerFlag: nextHungerFlag,
          taxPolicy: state.taxPolicy,
          citizenWealth: nextCitizenWealth,
          ledger: nextLedger,
          marketStory: nextMarketStory,
          births: dayRolloverBirths,
          arrivals: dayRolloverArrivals,
          emigrated: dayRolloverEmigrated,
          villagesJoined: joinedVillagesThisTick,
          wagePaidGold: dayWagePaidGold,
          wageDueGold: dayWageDueGold,
          wageWorkers: dayWageWorkers,
          monthPayrollPaid: dayMonthPayrollPaid,
          monthPayrollWorkers: dayMonthPayrollWorkers,
          arrears: nextArrears,
          arrearsSilver: nextSalarySystem?.unpaidSilver,
          bankLoans: nextBankLoans,
          inflationIndex: nextInflationIndex,
          pendingArrivals: nextPendingArrivals,
          totalMonths: nextTotalMonths,
          chains: nextChains,
          peoplesBank: nextPeoplesBank,
          palaceGold: nextPalaceOfPeople.gold,
          treasurySilver: nextTreasurySilver,
          palaceSilver: nextPalaceOfPeople.silver,
          lastMonthStats: nextLastMonthStats,
          salaryMode: nextSalarySystem?.mode,
          minimumWageGold: nextMinimumWageGold,
          wagePressure: nextWagePressure.factors,
          constructionIstisna: nextConstructionIstisna,
          playerLevel: state.level,
        });
        const prevBriefings = (nextAdvisorDailyBriefings ?? []).filter(
          (b) => b.day !== dayBriefing.day
        );
        nextAdvisorDailyBriefings = [...prevBriefings, dayBriefing].slice(-7);
        nextAdvisorDaySnapshot = takeAdvisorDaySnapshot(
          nextDay,
          nextGold,
          nextPopulation,
          nextCubes,
          nextTreasurySilver
        );
        newToasts.push(
          createToast('وصل تقرير المستشار اليومي — افتح المستشار لقراءته', 'info')
        );
      }

      if (dayWrapped) {
        // V5 Prompt 6 Element 3: Append each living citizen's daily food score into needHistory7 (cap 7)
        const dayFoodAgg = aggregateDailyFood({
          warehouse: nextWarehouse,
          population: nextPopulation,
          citizens: nextCitizens,
          totalMonths: nextTotalMonths,
          cubes: nextCubes,
        });
        nextCitizens = nextCitizens.map((c) => {
          const score = dayFoodAgg.scores.get(c.id);
          if (score === undefined) return c;
          return {
            ...c,
            needHistory7: appendNeedHistory7(c.needHistory7, score),
          };
        });
      }

      const tickTaxMoodDelta = computeTaxMoodDelta(
        state.taxPolicy,
        nextCitizenWealth,
        nextPopulation
      );
      const evalNeeds = computeNeedsAndSatisfaction(
        nextCubes,
        nextWarehouse,
        nextPopulation,
        nextHungerFlag,
        tickTaxMoodDelta,
        nextCitizens,
        nextTotalMonths
      );

      const updated: GameState = {
        ...state,
        cubes: nextCubes,
        warehouse: nextWarehouse,
        gold: Math.max(0, nextGold),
        population: Math.max(0, nextPopulation),
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(nextArrears, nextConstructionIstisna, nextSalarySystem?.unpaidSilver), nextPopulation),
        reputation: nextReputation,
        hungerFlag: nextHungerFlag,
        needs: evalNeeds.needs,
        day: nextDay,
        tickInDay: nextTickInDay,
        clock: nextClock,
        prices: nextPrices,
        previousPrices: nextPreviousPrices,
        priceHistory: nextPriceHistory,
        stockHistory: nextStockHistory,
        soldHistory: nextSoldHistory,
        bourseCoverDays: nextBourseCoverDays,
        marketStory: nextMarketStory,
        dailyBought: nextDailyBought,
        dailySold: nextDailySold,
        livePressure: nextLivePressure,
        liveInstantToday: nextLiveInstantToday,
        bourseReceipts: nextBourseReceipts,
        tickerMessage: nextTicker,
        villagesJoined: nextVillagesJoined,
        lastJoinedVillageCubeId,
        lastJoinedVillageSeq,
        citizenWealth: nextCitizenWealth,
        arrears: nextArrears,
        salarySystem: nextSalarySystem,
        kingsCoin: nextKingsCoin,
        minimumWageGold: nextMinimumWageGold,
        worldDemand: nextWorldDemand,
        wageIndex: nextWageIndex,
        kingdomPath: nextKingdomPath,
        defection: nextDefection,
        economyShadow: nextEconomyShadow,
        treasurySilver: nextTreasurySilver,
        lastPayroll: nextLastPayroll,
        dailyShopGold: nextDailyShopGold,
        inflationIndex: nextInflationIndex,
        ledger: nextLedger,
        lastInflationWarnMonth: nextLastInflationWarnMonth,
        citizens: nextCitizens,
        nextCitizenId,
        totalMonths: nextTotalMonths,
        officeFaxes: nextOfficeFaxes,
        policeRecords: nextPoliceRecords,
        lastMonthStats: nextLastMonthStats,
        monthlyBusinessTax: nextMonthlyBusinessTax,
        landRequests: nextLandRequests,
        ...(nextInvestmentContracts?.length
          ? { investmentContracts: nextInvestmentContracts }
          : {}),
        privateAds: nextPrivateAds,
        lastSpentMonth: nextLastSpentMonth,
        palaceOfPeople: nextPalaceOfPeople,
        bankTrust: nextBankTrust,
        bankLoans: nextBankLoans,
        peoplesBank: nextPeoplesBank,
        constructionIstisna: nextConstructionIstisna,
        lastBankNetWorthWarnMonth: nextLastBankNetWorthWarnMonth,
        advisorBriefing: nextAdvisorBriefing,
        advisorDailyBriefings: nextAdvisorDailyBriefings,
        advisorDailySnapshot: nextAdvisorDaySnapshot,
        decrees: nextDecrees,
        provinces: nextProvinces,
        camp: nextCamp,
        pendingArrivals: nextPendingArrivals,
        provinceEvents: nextProvinceEvents,
        lastImportedFoodUnits: nextLastImportedFoodUnits,
        prayerLog: nextPrayerLog,
        lastPrayerTriggerKey: nextLastPrayerTriggerKey,
        prayerBonusPool: nextPrayerBonusPool,
        activePrayer: nextActivePrayer,
        prayerBanner: nextPrayerBanner,
        eternalRecord: nextEternalRecord,
        departureRecord: nextDepartureRecord,
        lastFoodGuideDays: nextLastFoodGuideDays,
        lastFoodGuidePopulation: nextLastFoodGuidePopulation,
        lastDeathMonth: nextLastDeathMonth,
        chains: nextChains,
        populationLedger: nextPopulationLedger,
        estates: nextEstates,
        cemetery: nextCemetery,
        inheritanceTrusts: nextInheritanceTrusts,
        inheritanceTrustsSilver: nextInheritanceTrustsSilver,
        assetShares: nextAssetShares,
        shareOffers: nextShareOffers,
        decisionLog: nextDecisionLog,
        hotelGuests: nextHotelGuests,
        citizenLearningEnabled: state.citizenLearningEnabled,
        movementLayerEnabled: state.movementLayerEnabled,
        scenarioEnabled: state.scenarioEnabled,
        scenario: nextScenario,
        cultureVector: nextCultureVector,
        cultureLedger: nextCultureLedger,
        mizanSnapshots: nextMizanSnapshots,
        wagePressure: nextWagePressure,
        health: nextHealth,
        toasts: appendToasts(state.toasts, newToasts),
        pendingAudioCue,
      };

      return evaluateObjectivesAndProgression(updated);
    }

    case 'BUILD_BRIDGE': {
      // V3.53/V3.394: bridge on any terrain, merging with an
      // adjacent bridge as one structure — same verdict
      // the preview judged by (bridges.ts), gold charged once.
      const cube = state.cubes[action.cubeId];
      if (!cube) {
        // V3.387: bridge tap off the land answers by name.
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast('ما اتبناش كوبري — ضغطتك ما وقعتش على قطعة\nأرض. الكوبري يتعمل في أي مكان فاضي،\nيابس أو بحر.', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const shareCubeIds = new Set(
        (state.assetShares ?? []).map((r) => r.cubeId));
      const verdict = bridgeAtCell(
        state.cubes, state.bridges ?? [], action.kind, cube.row, cube.col,
        shareCubeIds);
      const def = BRIDGE_DEFS[action.kind];
      if (!verdict.ok || !verdict.bridge) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(verdict.messageAr, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      // Re-validate the exact span (defence in depth, same law).
      const exact = validateBridge(state.cubes, state.bridges ?? [],
        action.kind, verdict.bridge.row, verdict.bridge.col, verdict.bridge.dir,
        shareCubeIds);
      if (!exact.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(exact.messageAr, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      if (state.gold < def.cost) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(`ذهبك لا يكفي — ${def.nameAr} يحتاج ${def.cost} ذهب`, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const bridges = [...(state.bridges ?? []), {
        ...verdict.bridge,
        id: Math.max(0, ...(state.bridges ?? []).map((b) => b.id)) + 1,
      }];
      return {
        ...state,
        gold: state.gold - def.cost,
        bridges,
        toasts: appendToasts(state.toasts, [
          // V3.397: success names plot and exact cost, never merges.
          createToast((verdict.joinsBridgeIds?.length ?? 0) > 0
            ? `اتبنى ${def.nameAr} في ${landDisplayNameAr(cube)} بـ${def.cost} ذهب، هيكل واحد — هتعبر الناس`
            : `اتبنى ${def.nameAr} في ${landDisplayNameAr(cube)} بـ${def.cost} ذهب — الناس هتعبر عليه`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('build'),
      };
    }
    case 'DEMOLISH_BRIDGE': {
      // V3.416 Instinct: pressing a bridge opened the land under
      // it and no demolition existed. Remove the segment on this
      // plot; neighbours stay and the structure splits naturally.
      const cube = state.cubes[action.cubeId];
      // V3.438 Instinct: middle-segment demolition worked and left two
      // bridges, but this panel path never named the split (only the
      // DEMOLISH_THEME path did). Match any cell of a multi-cell segment
      // and report the real structure count change.
      const seg = cube ? (state.bridges ?? []).find((b) =>
        bridgeCells(b).some((c) => c.r === cube.row && c.c === cube.col)) : undefined;
      if (!cube || !seg) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('مفيش كوبري على الأرض دي عشان يتهد', 'warning', undefined, 'action-refusal')]),
          pendingAudioCue: makeCue('error') };
      }
      const bridges = (state.bridges ?? []).filter((b) => b.id !== seg.id);
      const split = bridgeStructures(bridges).length >
        bridgeStructures(state.bridges ?? []).length;
      return { ...state,
        bridges,
        toasts: appendToasts(state.toasts, [
          createToast(split
            ? 'اتهدت قطعة الكوبري دي — الكوبري انفصل لجزئين،\nوكل جزء واقف لوحده'
            : `اتهد الكوبري في ${landDisplayNameAr(cube)} — مفيش خصم`,
          'success', undefined, 'action-success')]),
        pendingAudioCue: makeCue('build') };
    }
    case 'PLACE_THEME': {
      const cube = state.cubes[action.cubeId];
      if (!cube) {
        // V3.368: no plot under the tap — named refusal, no silence,
        // no deduction.
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              'ما اتبناش حاجة — ضغطتك ما وقعتش على قطعة\nأرض. انقر قطعة من أرضك لوضع المبنى.',
              'warning',
              undefined,
              'placement-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const theme = THEMES[action.themeId];
      // Board queue #2: the gold gate is no longer the treasury
      // alone — the funding plan (treasury → palace valve →
      // Istisna) is computed after placement validity below, so an
      // empty treasury no longer freezes construction while the
      // palace and the bank hold real gold.

      const matCheck = checkMaterialCosts(
        state.warehouse,
        action.themeId,
        effectiveGateLevel(state, action.developerActive)
      );
      if (!matCheck.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(materialRefusalMessage(matCheck.missing), 'warning', undefined, 'placement-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      // ONE placement verdict (placementValidity.ts) — the same
      // law the hover ghost, valid-plot highlight and land+build
      // offer judged by, so a plot that glowed valid cannot
      // refuse here, and a refusal names the identical reason.
      const check = evaluatePlacement(
        placementContext(state, action.developerActive),
        cube,
        action.themeId
      );
      if (!check.valid || check.targetSlot === null) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              `${check.messageAr ?? STRINGS.toasts.occupiedPlacement} (${landDisplayNameAr(cube)})`,
              'warning',
              undefined,
              'placement-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const nextWarehouse = { ...state.warehouse };
      // Element 2.1: Material costs apply ONLY in Level 2+; waived completely in Level 1
      if (effectiveGateLevel(state, action.developerActive) >= 2 && theme.materialCosts) {
        for (const [res, amt] of Object.entries(theme.materialCosts) as Array<
          [TradedResourceKey, number]
        >) {
          if (amt > 0) {
            nextWarehouse[res] = Math.max(0, (nextWarehouse[res] ?? 0) - amt);
          }
        }
      }

      // Board queue #2: fund the build through the construction
      // funding order (treasury → palace valve → Istisna, the last
      // through the eligibility gate). Funding runs BEFORE the cube
      // is written, and the cube write starts from the funded state
      // so a pledge recorded by the draw (condition 6) survives.
      // The materials gate above is untouched — funding covers gold
      // only, never materials, and never twice for one build.
      let baseState: GameState = state;
      let fundingNote: string | null = null;
      // B22: the build is charged its DERIVED cost (anchor moved by its
      // own material index), never the raw THEMES[].cost anchor.
      const buildCost = derivedBuildCost(action.themeId, state.prices);
      if (buildCost > 0) {
        // S1 — King's Currency coin leg: when the king chooses to pay
        // with coins, the coins burn against the reserve and their
        // gold value is credited to the treasury purse FIRST; the
        // classic funding plan then charges the full build cost from
        // the enlarged purse. Coins never create gold — the credit is
        // the reserve's own silver moving funds (kingsCoin.ts).
        let fundingBase: GameState = state;
        let coinNote: string | null = null;
        if (action.payWithCoins && state.kingsCoin.unlocked) {
          const spend = spendCoins(state.kingsCoin, 'construction', buildCost * 100);
          if (spend.coinsUsedCents > 0) {
            const purse = purseAdd(
              { gold: state.gold, silver: state.treasurySilver },
              spend.goldOutSilver
            );
            fundingBase = {
              ...state,
              gold: purse.gold,
              treasurySilver: purse.silver,
              kingsCoin: spend.coin,
            };
            coinNote = `دُفع ${formatCoinsAr(spend.coinsUsedCents)} (${formatSilverAr(spend.goldOutSilver)} من الاحتياطي)`;
          }
        }
        const plan = planConstructionFunding(fundingBase, buildCost, action.themeId);
        if (!plan.ok) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(
                plan.istisnaBlock
                  ? `تعذّر البناء — ${plan.istisnaBlock.detailAr}`
                  : STRINGS.toasts.notEnoughGold,
                'warning',
              undefined,
              'placement-refusal'
              ),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        const applied = applyConstructionFunding(
          fundingBase,
          plan,
          'build',
          `بناء ${STRINGS.themes[action.themeId].name}`
        );
        if (!applied) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'placement-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        baseState = applied.state;
        fundingNote = describeFundingSourcesAr(plan, applied.marginRate);
        if (coinNote) {
          fundingNote = fundingNote ? `${coinNote}\n${fundingNote}` : coinNote;
        }
      }

      const now = action.now ?? 0;
      const nextCubes = baseState.cubes.map((c) => {
        if (c.id !== action.cubeId) return c;
        // Build-time herd choice: stamped only on a pasture placement,
        // validated against the two real kinds — anything else keeps
        // the sheep default rather than inventing a third herd.
        const herdStamp =
          action.themeId === 'pasture' &&
          (action.pastureAnimal === 'cattle' || action.pastureAnimal === 'sheep')
            ? { pastureAnimal: action.pastureAnimal }
            : {};
        if (check.targetSlot === 0) {
          return {
            ...c,
            themeId: action.themeId,
            builtAt: now,
            progress: 0,
            shortage: null,
            ...herdStamp,
          };
        }
        return {
          ...c,
          secondThemeId: action.themeId,
          secondBuiltAt: now,
          secondProgress: 0,
          secondShortage: null,
          ...herdStamp,
        };
      });

      const evalNeeds = computeNeedsAndSatisfaction(
        nextCubes,
        nextWarehouse,
        state.population,
        state.hungerFlag,
        computeTaxMoodDelta(state.taxPolicy, state.citizenWealth, state.population),
        state.citizens,
        state.totalMonths
      );

      const updated: GameState = {
        ...baseState,
        cubes: nextCubes,
        warehouse: nextWarehouse,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, baseState.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        // V3.370: acceptance is always announced by name and cost —
        // a build that only moved gold read as silence (Instinct).
        // V3.398: it also names the plot and never merges — the
        // tool stays in hand for repeats, and an identical repeat
        // success merged into the standing toast, reading as
        // silence about the second build.
        toasts: appendToasts(withoutPlacementRefusals(baseState.toasts), [
          createToast(
            `اتبنّى ${STRINGS.themes[action.themeId].name} في ${landDisplayNameAr({ ...cube, themeId: action.themeId })} — اتخصم ${buildCost} ذهب`,
            'success', undefined, 'action-success'
          ),
          ...(fundingNote ? [createToast(fundingNote, 'info' as const)] : []),
        ]),
        pendingAudioCue: makeCue('build'),
      };

      return evaluateObjectivesAndProgression(settleHousingAndJobsNow(updated));
    }

    case 'PLACE_THEME_WITH_LAND': {
      const cube = state.cubes[action.cubeId];
      if (!cube) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              'ما اتبناش حاجة — ضغطتك ما وقعتش على قطعة\nأرض. انقر قطعة من أرضك لوضع المبنى.',
              'warning',
              undefined,
              'placement-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const theme = THEMES[action.themeId];

      // Dynamic land+build (owner play 2026-12-05 22:18): «لما بضغط ع
      // ارض مش بيظهر زر شراء» — one confirm buys the land AND builds
      // on it. The two legs run through the SAME machinery as the
      // single-buy land path and the plain build path
      // (planConstructionFunding / applyConstructionFunding, land never
      // istisna'-financed), planned in order on working copies.
      // ATOMICITY: every failure below returns the ORIGINAL state —
      // the land payment lives only on the discarded working copy, so
      // a failed build leg leaves the treasury (and the land) exactly
      // as it was. Validity is checked BEFORE any money moves, so a
      // locked/rocky/occupied plot refuses with its real reason even
      // when the king is also broke.

      // Same material gate as PLACE_THEME.
      const matCheck = checkMaterialCosts(
        state.warehouse,
        action.themeId,
        effectiveGateLevel(state, action.developerActive)
      );
      if (!matCheck.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(materialRefusalMessage(matCheck.missing), 'warning', undefined, 'placement-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      // ── Land leg: the plot must be purchasable neutral land, or
      // already the king's (landPrice 0 — a plain build, kept for
      // stale dispatches). Anything else names its real reason.
      let landPrice = 0;
      if (cube.owner !== 'player') {
        if (!isPurchasableNeutralCube(state.cubes, cube)) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(
                placementRefusalMessage('not_owned', cube, action.themeId, state.cubes),
                'warning'
              ),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        landPrice = cube.naturalFeature && action.themeId !== cube.naturalFeature
          ? getLandEquivalentPrice(state.cubes, cube)
          : getCubePurchasePrice(state.cubes, cube);
      }

      // Validity BEFORE money, by the ONE verdict with the plot
      // judged as already bought (assumeOwned) — identical to the
      // offer/highlight judgement, clearance and pair-trap included.
      const check = evaluatePlacement(
        placementContext(state, action.developerActive),
        cube,
        action.themeId,
        { assumeOwned: true }
      );
      if (!check.valid || check.targetSlot === null) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              `${check.messageAr ?? STRINGS.toasts.occupiedPlacement} (${landDisplayNameAr(cube)})`,
              'warning',
              undefined,
              'placement-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      // S1 coin leg (same as PLACE_THEME, capped at the COMBINED
      // total): coins burn against the reserve and credit the purse
      // FIRST, so both funding plans below draw from the enlarged
      // purse. Applied on the working copy only — unspent on failure.
      // Ready forest/sea: quarter price is the whole use price —
      // no extra build cost on top of it.
      const buildCost = cube.naturalFeature && action.themeId === cube.naturalFeature && cube.owner !== 'player'
        ? 0
        : derivedBuildCost(action.themeId, state.prices);
      let fundingBase: GameState = state;
      let coinNote: string | null = null;
      if (action.payWithCoins && state.kingsCoin.unlocked) {
        const spend = spendCoins(
          state.kingsCoin,
          'construction',
          (landPrice + buildCost) * 100
        );
        if (spend.coinsUsedCents > 0) {
          const purse = purseAdd(
            { gold: state.gold, silver: state.treasurySilver },
            spend.goldOutSilver
          );
          fundingBase = {
            ...state,
            gold: purse.gold,
            treasurySilver: purse.silver,
            kingsCoin: spend.coin,
          };
          coinNote = `دُفع ${formatCoinsAr(spend.coinsUsedCents)} (${formatSilverAr(spend.goldOutSilver)} من الاحتياطي)`;
        }
      }

      // Land funding (themeId null: land is NEVER istisna'-financed).
      // Planned and applied on the working copy only.
      let workState: GameState = fundingBase;
      let landNote: string | null = null;
      if (landPrice > 0) {
        const landPlan = planConstructionFunding(fundingBase, landPrice, null);
        if (!landPlan.ok) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'placement-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        const landApplied = applyConstructionFunding(
          fundingBase,
          landPlan,
          'land',
          'شراء أرض'
        );
        if (!landApplied) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'placement-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        workState = {
          ...landApplied.state,
          cubes: landApplied.state.cubes.map((c) =>
            c.id === action.cubeId ? { ...c, owner: 'player' as const } : c
          ),
        };
        landNote = describeFundingSourcesAr(landPlan, landApplied.marginRate);
      }

      // Build funding on the LAND-FUNDED state: the valve room and
      // the treasury the build sees are AFTER the land payment, so
      // the two legs can never double-spend the same gold. A failure
      // here returns the original state — the land payment above is
      // discarded with the working copy.
      let baseState: GameState = workState;
      let buildNote: string | null = null;
      if (buildCost > 0) {
        const plan = planConstructionFunding(workState, buildCost, action.themeId);
        if (!plan.ok) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(
                plan.istisnaBlock
                  ? `تعذّر البناء — ${plan.istisnaBlock.detailAr}`
                  : STRINGS.toasts.notEnoughGold,
                'warning',
              undefined,
              'placement-refusal'
              ),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        const applied = applyConstructionFunding(
          workState,
          plan,
          'build',
          `بناء ${STRINGS.themes[action.themeId].name}`
        );
        if (!applied) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'placement-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        baseState = applied.state;
        buildNote = describeFundingSourcesAr(plan, applied.marginRate);
      }

      const nextWarehouse = { ...workState.warehouse };
      // Element 2.1: Material costs apply ONLY in Level 2+; waived completely in Level 1
      if (effectiveGateLevel(workState, action.developerActive) >= 2 && theme.materialCosts) {
        for (const [res, amt] of Object.entries(theme.materialCosts) as Array<
          [TradedResourceKey, number]
        >) {
          if (amt > 0) {
            nextWarehouse[res] = Math.max(0, (nextWarehouse[res] ?? 0) - amt);
          }
        }
      }

      const now = action.now ?? 0;
      const nextCubes = baseState.cubes.map((c) => {
        if (c.id !== action.cubeId) return c;
        // Build-time herd choice: stamped only on a pasture placement,
        // validated against the two real kinds — anything else keeps
        // the sheep default rather than inventing a third herd.
        const herdStamp =
          action.themeId === 'pasture' &&
          (action.pastureAnimal === 'cattle' || action.pastureAnimal === 'sheep')
            ? { pastureAnimal: action.pastureAnimal }
            : {};
        if (check.targetSlot === 0) {
          return {
            ...c,
            themeId: action.themeId,
            builtAt: now,
            progress: 0,
            shortage: null,
            ...herdStamp,
          };
        }
        return {
          ...c,
          secondThemeId: action.themeId,
          secondBuiltAt: now,
          secondProgress: 0,
          secondShortage: null,
          ...herdStamp,
        };
      });

      const evalNeeds = computeNeedsAndSatisfaction(
        nextCubes,
        nextWarehouse,
        state.population,
        state.hungerFlag,
        computeTaxMoodDelta(state.taxPolicy, state.citizenWealth, state.population),
        state.citizens,
        state.totalMonths
      );

      // One honest total in the success toast; funding sources named
      // (coin / valve / istisna') exactly as the plain paths do.
      const fundingParts = [coinNote, landNote, buildNote].filter(
        (p): p is string => p !== null
      );
      const fundingNote =
        fundingParts.length > 0 ? fundingParts.join('\n') : null;
      const successToasts: ToastItem[] = [];
      successToasts.push(
        createToast(
          // V3.398: name the plot, never merge (same law as plain
          // build success above).
          `${STRINGS.toasts.landAndBuildPurchased(
            STRINGS.themes[action.themeId].name,
            landPrice + buildCost
          )} في ${landDisplayNameAr(cube)}` +
            // Funding source rides the success toast itself: as a
            // separate info toast the cap evicted it behind the
            // objective toasts, hiding who paid (silent source).
            (fundingNote ? `\n${fundingNote}` : ''),
          'success', undefined, 'action-success'
        )
      );

      const updated: GameState = {
        ...baseState,
        cubes: nextCubes,
        warehouse: nextWarehouse,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, baseState.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        toasts:
          successToasts.length > 0
            ? appendToasts(withoutPlacementRefusals(baseState.toasts), successToasts)
            : withoutPlacementRefusals(baseState.toasts),
        pendingAudioCue: makeCue('build'),
      };

      return evaluateObjectivesAndProgression(settleHousingAndJobsNow(updated));
    }

    case 'DEMOLISH_THEME': {
      // V3.369: demolition never refuses silently — every refusal
      // names its real reason (same law as V3.368 placement).
      const refuseDemolish = (message: string): GameState => ({
        ...state,
        toasts: appendToasts(state.toasts, [
          createToast(message, 'warning', undefined, 'placement-refusal'),
        ]),
        pendingAudioCue: makeCue('error'),
      });
      const cube = state.cubes[action.cubeId];
      if (!cube) {
        return refuseDemolish(
          'ما اتهدش حاجة — ضغطتك ما وقعتش على قطعة أرض.'
        );
      }
      // V3.394: demolishing a bridge segment — the king's own
      // infrastructure wherever it stands. Removing a middle
      // segment splits the merged structure cleanly; the rest
      // keep standing with their free-end abutments.
      const bridgeHere = (state.bridges ?? []).find((b) =>
        bridgeCells(b).some((c) => c.r === cube.row && c.c === cube.col));
      const themeHere = action.slot === 0 ? cube.themeId : cube.secondThemeId;
      if (bridgeHere && (!themeHere || themeHere === 'sea' || themeHere === 'forest')) {
        const before = bridgeStructures(state.bridges ?? []).length;
        const bridges = (state.bridges ?? []).filter((b) => b.id !== bridgeHere.id);
        const after = bridgeStructures(bridges).length;
        return {
          ...state,
          bridges,
          toasts: appendToasts(state.toasts, [
            createToast(after > before
              ? 'اتهدت قطعة الكوبري دي — الكوبري انفصل لجزئين،\nوكل جزء واقف لوحده'
              : 'اتهدت قطعة الكوبري دي', 'success', undefined, 'action-success'),
          ]),
          pendingAudioCue: makeCue('build'),
        };
      }
      if (cube.owner !== 'player') {
        return refuseDemolish(
          'ما اتهدش حاجة — الأرض دي مش ملكك،\nوالهدم على أرضك بس.'
        );
      }
      // Element 5.2 & H5: Crown cannot demolish or confiscate private property or collateral
      if (typeof cube.privateOwnerId === 'number') {
        return refuseDemolish(
          'ما اتهدش حاجة — دي ملكية خاصة لمواطن،\nوالتاج ما بيهدش ملك الناس.'
        );
      }
      // V3.2275: an estate-record plot is the heirs'
      // private property even while its operator seat
      // stands empty (family home, sole minor paused)
      // — demolishing it left a zombie share record on
      // an empty plot the crown then sold to another.
      if ((state.assetShares ?? []).some(
        (r) => r.cubeId === cube.id)) {
        return refuseDemolish(
          'ما اتهدش حاجة — دي تركة ورثة بأنصبة،\nوالتاج ما بيهدش ملك الناس.'
        );
      }
      if (cube.collateralLoanId != null) {
        return refuseDemolish(
          'ما اتهدش حاجة — الأرض دي مرهونة لقرض، سدّد القرض الأول.'
        );
      }
      if (action.slot === 0 && cube.themeId && THEMES[cube.themeId].nonDemolishable) {
        return refuseDemolish(
          'ما اتهدش حاجة — المبنى ده من مباني التاج\nاللي ما بتتهدش.'
        );
      }
      // V5 Prompt 11: a cemetery plot holding graves can never be
      // demolished — the dead are not evicted. An empty plot can.
      const demolishedTheme =
        action.slot === 0 ? cube.themeId : cube.secondThemeId;
      if (!demolishedTheme) {
        return refuseDemolish(
          'ما اتهدش حاجة — مفيش مبنى هنا أصلًا عشان يتهد.'
        );
      }
      if (
        demolishedTheme === 'cemetery' &&
        state.cemetery.graves.some((g) => g.cubeId === action.cubeId)
      ) {
        return refuseDemolish(
          'ما اتهدش حاجة — المقبرة فيها قبور، والموتى ما بيترحلوش.'
        );
      }
      // V3.699: the last house unit under a protected residence
      // right (widow/minors) cannot be demolished — the right's
      // law is that its residents may not be evicted. One of two
      // house units, or a non-house beside it, still demolishes.
      const otherTheme =
        action.slot === 0 ? cube.secondThemeId : cube.themeId;
      if (
        demolishedTheme === 'house' &&
        otherTheme !== 'house' &&
        cubeHasResidenceRight(cube)
      ) {
        return refuseDemolish(
          'ما اتهدش حاجة — البيت عليه حق سكن محمي،\nوسكانه ما بيترحلوش.'
        );
      }

      let nextCubes = state.cubes.map((c) => {
        if (c.id !== action.cubeId) return c;
        if (action.slot === 0) {
          if (c.secondThemeId) {
            return {
              ...c,
              themeId: c.secondThemeId,
              builtAt: c.secondBuiltAt,
              progress: c.secondProgress,
              shortage: c.secondShortage,
              secondThemeId: null,
              secondBuiltAt: null,
              secondProgress: 0,
              secondShortage: null,
            };
          }
          // V3.697: degraded follows the standing building —
          // demolishing the last one clears the flag, so the
          // next building here is not born stopped for
          // maintenance it never owed.
          return {
            ...c,
            themeId: null,
            builtAt: null,
            progress: 0,
            shortage: null,
            degraded: false,
          };
        }
        return {
          ...c,
          secondThemeId: null,
          secondBuiltAt: null,
          secondProgress: 0,
          secondShortage: null,
          // V3.697: same law when slot 1 was the last building.
          degraded: c.themeId ? c.degraded : false,
        };
      });

      // V3.698: herd kind follows the standing pasture —
      // demolishing the last pasture clears pastureAnimal, so
      // the next pasture here starts at the sheep default
      // instead of inheriting the demolished herd's kind.
      const cubeAfterDemolish = nextCubes[action.cubeId];
      if (demolishedTheme === 'pasture' && cubeAfterDemolish
        && cubeAfterDemolish.themeId !== 'pasture'
        && cubeAfterDemolish.secondThemeId !== 'pasture'
        && cubeAfterDemolish.pastureAnimal !== undefined) {
        nextCubes = nextCubes.map((c) => c.id === action.cubeId
          ? { ...c, pastureAnimal: undefined } : c);
      }

      // V3.701: a lapsed residence right (no holders — a standing
      // one refused demolition above) must not linger on the plot
      // once no house remains, blocking pledge by name.
      const cubeAfterPasture = nextCubes[action.cubeId];
      if (cubeAfterPasture && cubeAfterPasture.residenceRight != null
        && !cubeHasResidenceRight(cubeAfterPasture)
        && cubeAfterPasture.themeId !== 'house'
        && cubeAfterPasture.secondThemeId !== 'house') {
        nextCubes = nextCubes.map((c) => c.id === action.cubeId
          ? { ...c, residenceRight: null } : c);
      }

      // V3.690: demolishing the last house unit evicts its
      // residents immediately — homeCubeId must not point at a
      // cube with no house until the monthly aging pass while
      // registry/dashboard/advisor read them housed. One housing
      // request per couple (lower id), age 15+, as aging files.
      const nextCube = nextCubes[action.cubeId];
      const houseGone = demolishedTheme === 'house' && nextCube
        && nextCube.themeId !== 'house' && nextCube.secondThemeId !== 'house';
      // V3.691: same law for the last hotel unit — lodged
      // families' hotelCubeId must not point at a cube with no
      // hotel until the monthly housing-office pass while
      // personal satisfaction reads them roofed. Their housing
      // request is kept as filed.
      const hotelGone = demolishedTheme === 'hotel' && nextCube
        && nextCube.themeId !== 'hotel' && nextCube.secondThemeId !== 'hotel';
      const citizensById = new Map(state.citizens.map((c) => [c.id, c]));
      const nextCitizens = houseGone || hotelGone
        ? state.citizens.map((c) => {
            if (hotelGone && c.hotelCubeId === action.cubeId) {
              c = { ...c, hotelCubeId: null };
              if (!houseGone || c.homeCubeId !== action.cubeId) return c;
            }
            if (!houseGone || c.homeCubeId !== action.cubeId) return c;
            const age = Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth);
            let housingRequestMonth = c.housingRequestMonth;
            if (age >= 15 && housingRequestMonth === null) {
              const spouse = c.spouseId !== null
                ? citizensById.get(c.spouseId) : undefined;
              const spouseFiles = spouse && spouse.spouseId === c.id
                && spouse.homeCubeId === action.cubeId
                && Math.trunc(state.totalMonths) - Math.trunc(spouse.birthMonth) >= 15
                && c.id > spouse.id;
              if (!spouseFiles) housingRequestMonth = state.totalMonths;
            }
            return { ...c, homeCubeId: null, housingRequestMonth };
          })
        : state.citizens;

      // V3.694/V3.696: shelf store + cycle progress follow the
      // standing building, and the demolished building's goods
      // return to the central warehouse (never destroyed).
      const demolishChains = chainsAfterBuildingDemolish(
        state.chains, state.warehouse, action.cubeId, action.slot, nextCube
      );
      const evalNeeds = computeNeedsAndSatisfaction(
        nextCubes,
        demolishChains.warehouse,
        state.population,
        state.hungerFlag,
        computeTaxMoodDelta(state.taxPolicy, state.citizenWealth, state.population),
        nextCitizens,
        state.totalMonths
      );

      // V3.395: a successful building demolish answers by name —
      // proven by execution, demolishing the founding farm removed
      // it with no demolish toast at all (bridge demolish already
      // announced). Nothing is charged or refunded.
      const demolishedName =
        STRINGS.themes[demolishedTheme]?.name ?? 'المبنى';
      const remainingTheme =
        action.slot === 0 ? cube.secondThemeId : cube.themeId;
      const remainingName = remainingTheme
        ? STRINGS.themes[remainingTheme]?.name
        : null;
      return {
        ...state,
        cubes: nextCubes,
        citizens: nextCitizens,
        // V3.693: clinic medicine follows the standing clinic —
        // a demolished clinic's stock clears now, a promoted
        // second-slot clinic keeps its own under the new key.
        health: healthAfterBuildingDemolish(
          state.health, action.cubeId, action.slot, nextCube
        ),
        chains: demolishChains.chains,
        warehouse: demolishChains.warehouse,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, state.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        toasts: appendToasts(state.toasts, [
          createToast(
            remainingName
              // V3.862: joined names reached 13 words with real
              // three-word themes — each fact its own short line.
              ? `اتهد ${demolishedName}\nفي ${landDisplayNameAr(cube)}\nوبقي ${remainingName}\nمفيش خصم`
              : `اتهد ${demolishedName} في ${landDisplayNameAr(cube)} — مفيش خصم`,
            'success', undefined, 'action-success'
          ),
        ]),
        pendingAudioCue: makeCue('build'),
      };
    }

    case 'BUY_CUBE': {
      const cube = state.cubes[action.cubeId];
      // V3.369: land purchase never refuses silently — the reason
      // is named per plot (same law as V3.368 placement).
      if (!cube || !isPurchasableNeutralCube(state.cubes, cube)) {
        const reason = !cube
          ? 'ما اتشرتش أرض — ضغطتك ما وقعتش على قطعة أرض.'
          : cube.owner === 'player'
            ? 'ما اتشرتش أرض — الأرض دي ملكك أصلًا.'
            : cube.owner === 'bank'
              ? 'ما اتشرتش أرض — الأرض دي عند بنك الشعب،\nاستردها من البنك مش بالشراء.'
              : cube.isVillage
                ? 'ما اتشرتش أرض — دي أرض قرية،\nالقرى بتنضم بالسمعة والمجاورة مش بالشراء.'
                : 'ما اتشرتش أرض — الشراء للأرض المحايدة المجاورة لأرضك\nبس، قرّب حدودك الأول.';
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(reason, 'warning', undefined, 'placement-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const price = getCubePurchasePrice(state.cubes, cube);
      // Board queue #2: land is the first link of construction —
      // the same funding order applies (treasury → valve → Istisna),
      // except the bank never commissions land (eligibility
      // condition 4: istisna' is for buildings only).
      const plan = planConstructionFunding(state, price, null);
      if (!plan.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              plan.istisnaBlock
                ? `تعذّر الشراء — ${plan.istisnaBlock.detailAr}`
                : STRINGS.toasts.notEnoughGold,
              'warning', undefined, 'action-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const applied = applyConstructionFunding(state, plan, 'land', 'شراء أرض');
      if (!applied) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const nextCubes = applied.state.cubes.map((c) =>
        c.id === action.cubeId
          ? activateNaturalFeatureOnPurchase(c, action.now ?? 0)
          : c
      );

      const fundingNote = describeFundingSourcesAr(plan, applied.marginRate);
      const updated: GameState = {
        ...applied.state,
        cubes: nextCubes,
        toasts: appendToasts(state.toasts, [
          createToast(`اتشرت ${landDisplayNameAr({ ...cube, owner: 'player' as const })} بـ${price} ذهب — حدود المملكة وسعت`, 'success', undefined, 'action-success'),
          ...(fundingNote ? [createToast(fundingNote, 'info' as const)] : []),
        ]),
        pendingAudioCue: makeCue('build'),
      };

      return evaluateObjectivesAndProgression(updated);
    }

    case 'BUY_CUBES_BULK': {
      const check = validateBulkCubePurchase(state.cubes, action.cubeIds);
      if (check.empty) return state;

      if (!check.valid) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              check.reasonAr ?? 'تعذّر تنفيذ الشراء المتعدد.',
              'warning'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      // Board queue #2: one funding plan for the whole bulk price —
      // the batch is funded once, in the same order, never per-cube
      // (no double-funding, no partial silent sources). Land is
      // never istisna'-financed (eligibility condition 4).
      const plan = planConstructionFunding(state, check.totalPrice, null);
      if (!plan.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              plan.istisnaBlock
                ? `تعذّر الشراء — ${plan.istisnaBlock.detailAr}`
                : STRINGS.toasts.notEnoughGold,
              'warning', undefined, 'action-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const count = check.uniqueIds.length;
      const labelAr = count === 1 ? 'شراء أرض' : `شراء ${landsObjectCountAr(count)}`;
      const applied = applyConstructionFunding(state, plan, 'land', labelAr);
      if (!applied) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const successMsg =
        count === 1
          ? `تم شراء أرض واحدة بمبلغ ${formatGoldAmountAr(check.totalPrice)}`
          : `تم شراء ${landsObjectCountAr(count)} بمبلغ ${formatGoldAmountAr(check.totalPrice)}`;
      const fundingNote = describeFundingSourcesAr(plan, applied.marginRate);

      const updated: GameState = {
        ...applied.state,
        // Purchased cubes come from the validator's working set;
        // every other cube keeps the funding-applied state.
        cubes: applied.state.cubes.map((c) =>
          check.uniqueIds.includes(c.id) ? check.workingCubes[c.id] : c
        ),
        toasts: appendToasts(state.toasts, [
          createToast(successMsg, 'success', undefined, 'action-success'),
          ...(fundingNote ? [createToast(fundingNote, 'info' as const)] : []),
        ]),
        pendingAudioCue: makeCue('build'),
      };

      return evaluateObjectivesAndProgression(updated);
    }

    case 'BUY_CUBES_MULTI': {
      // Multi-buy (owner directive 2026-12-05 20:44): the player's
      // sequential batch. Unlike BUY_CUBES_BULK (the shadow personas'
      // all-or-nothing path, untouched), each plot is bought through
      // the EXACT single-buy machinery at its own turn — re-validated
      // against the evolving map (chaining applies), priced by
      // getCubePurchasePrice, funded by its own planConstructionFunding
      // + applyConstructionFunding (land is never istisna'-financed).
      // A plot that is no longer purchasable or no longer fundable at
      // its turn is SKIPPED and reported by name with its reason —
      // never a silent partial, never minted gold; every applied
      // funding is a real ledgered transfer, so world gold is
      // conserved exactly.
      if (!Array.isArray(action.cubeIds) || action.cubeIds.length === 0) {
        // V3.388: confirming with nothing selected answers by name.
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('ما اخترتش أرض للشراء المتعدد — اختر أرض واحدة\nعلى الأقل وبعدين أكّد', 'warning', undefined, 'action-refusal'),
        ]), pendingAudioCue: makeCue('error') };
      }

      const seen = new Set<number>();
      const uniqueIds: number[] = [];
      const skipped: { cubeId: number; reasonAr: string }[] = [];
      for (const rawId of action.cubeIds) {
        if (
          typeof rawId !== 'number' ||
          !Number.isInteger(rawId) ||
          rawId < 0 ||
          rawId >= state.cubes.length
        ) {
          skipped.push({ cubeId: typeof rawId === 'number' ? rawId : -1, reasonAr: 'رقم أرض غير صالح' });
          continue;
        }
        if (!seen.has(rawId)) {
          seen.add(rawId);
          uniqueIds.push(rawId);
        }
      }

      // Structural cap (mirrors validateBulkCubePurchase): a malformed
      // over-cap batch is refused whole — it is not a partial case.
      if (uniqueIds.length > BULK_BUY_MAX_CUBES) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              `الحد الأقصى للشراء المتعدد هو ${landsObjectCountAr(BULK_BUY_MAX_CUBES)} في المرة الواحدة.`,
              'warning', undefined, 'action-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      let current: GameState = state;
      const bought: { cubeId: number; price: number }[] = [];
      const fundingNotes: string[] = [];

      for (const cubeId of uniqueIds) {
        const cube = current.cubes[cubeId];
        const hasSea = cube
          ? cube.themeId === 'sea' || cube.secondThemeId === 'sea'
          : false;
        if (!cube || hasSea || !isPurchasableNeutralCube(current.cubes, cube)) {
          skipped.push({ cubeId, reasonAr: 'غير متاحة أو لم تعد مجاورة لأرضك' });
          continue;
        }
        const price = getCubePurchasePrice(current.cubes, cube);
        const plan = planConstructionFunding(current, price, null);
        if (!plan.ok) {
          skipped.push({ cubeId, reasonAr: 'ذهبك لا يكفي لشرائها' });
          continue;
        }
        const applied = applyConstructionFunding(current, plan, 'land', 'شراء أرض');
        if (!applied) {
          skipped.push({ cubeId, reasonAr: 'ذهبك لا يكفي لشرائها' });
          continue;
        }
        current = {
          ...applied.state,
          cubes: applied.state.cubes.map((c) =>
            c.id === cubeId ? activateNaturalFeatureOnPurchase(c, action.now ?? 0) : c
          ),
        };
        bought.push({ cubeId, price });
        const note = describeFundingSourcesAr(plan, applied.marginRate);
        if (note && !fundingNotes.includes(note)) fundingNotes.push(note);
      }

      if (bought.length === 0 && skipped.length === 0) {
        return { ...current, toasts: appendToasts(current.toasts, [
          createToast('ما فيش أرض جديدة في اختيارك للشراء المتعدد —\nمفيش حاجة اتخصمت', 'warning', undefined, 'action-refusal'),
        ]), pendingAudioCue: makeCue('error') };
      }

      const toasts: ToastItem[] = [];
      if (bought.length > 0) {
        const totalSpent = bought.reduce((a, b) => a + b.price, 0);
        toasts.push(
          createToast(
            bought.length === 1
              ? `تم شراء أرض واحدة بمبلغ ${formatGoldAmountAr(totalSpent)}`
              : `تم شراء ${landsObjectCountAr(bought.length)} بمبلغ ${formatGoldAmountAr(totalSpent)}`,
            'success', undefined, 'action-success'
          )
        );
        if (fundingNotes.length > 0) {
          toasts.push(createToast(fundingNotes.join('\n'), 'info'));
        }
      }
      if (skipped.length > 0) {
        const named = skipped.slice(0, 3).map((sk) => {
          const c = state.cubes[sk.cubeId];
          const where = c ? landDisplayNameAr(c) : 'أرض غير محددة'; // owner 12:16 deeper8: land named by use/owner, never land+number
          return `${where} — ${sk.reasonAr}`;
        });
        const rest = skipped.length - named.length;
        // V3.822: header, each named land, and the rest count each
        // own visual line — joining three named lands with reasons
        // reached 38 words (احمد law 2026-12-17).
        toasts.push(
          createToast(
            [
              `تعذّر شراء ${landsObjectCountAr(skipped.length)} من الأراضي المحددة:`,
              ...named,
              ...(rest > 0 ? [`و${otherLandsObjectCountAr(rest)}`] : []),
            ].join('\n'),
            'warning', undefined, 'action-refusal'
          )
        );
      }

      const updated: GameState = {
        ...current,
        toasts: appendToasts(current.toasts, toasts),
        pendingAudioCue: makeCue(bought.length > 0 ? 'build' : 'error'),
      };
      return bought.length > 0
        ? evaluateObjectivesAndProgression(updated)
        : updated;
    }

    case 'TRADE_RESOURCE': {
      // V3.333: the engine gate reads the same effective level the
      // panel opens on (kingdom or XP, whichever is higher) — an
      // XP-level-2 king saw an open bourse whose buttons silently
      // did nothing while state.level was still 1.
      // V3.376: the gate itself was silent — a level-1 attempt
      // returned the same state with no word. Refuse by name,
      // deduct nothing (same wording BUY_MATERIALS already uses).
      if (effectiveGateLevel(state, action.developerActive) < 2) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              'البورصة تفتح في المستوى 2 — البيع والشراء مش\nمتاحين لسه، ومفيش حاجة اتخصمت.',
              'warning', undefined, 'trade-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const result = executeTrade(
        state.cubes,
        state.gold + (state.treasurySilver ?? 0) / 100,
        state.warehouse,
        state.prices,
        state.dailyBought,
        state.dailySold,
        action.resource,
        action.side,
        action.quantity,
        action.maxQuantityCap,
        state.palaceOfPeople.gold + (state.palaceOfPeople.silver ?? 0) / 100,
        state.citizens
      );

      // V3.392: the partial-fill notice named no resource and
      // carried no kind, so a second identical partial fill (proven:
      // sell wheat 14/50 then flour 14/50) merged into the standing
      // toast — count unchanged, player read silence for the second
      // trade. Name the resource; kind below never dedupes.
      const partialResName = nameOrFallbackAr(STRINGS.resources[action.resource], 'resource');
      const partialNotice = result.palaceLimited
        ? `باع ${unitsObjectCountAr(result.tradedQty)} من ${unitsObjectCountAr(result.requestedQty)} ${partialResName} — صندوق قصر الشعب\nلا يملك أكثر من ذلك`
        : result.storageLimited
          ? `اشترى ${unitsObjectCountAr(result.tradedQty)} من ${unitsObjectCountAr(result.requestedQty)} ${partialResName} — مكان تخزين السلعة\nفي المخزن المركزي لا يكفي أكثر من ذلك`
          : null;

      if (result.tradedQty <= 0) {
        // V3.376: a zero trade without a partial-fill notice was
        // silent — quantity zero, empty stock, or a treasury that
        // cannot afford one unit all returned the same toasts.
        // Name the binding reason; nothing was deducted or moved.
        const resName0 = nameOrFallbackAr(STRINGS.resources[action.resource], 'resource');
        const qtyValid =
          action.quantity === 'max' ||
          (typeof action.quantity === 'number' &&
            Number.isFinite(action.quantity) &&
            Math.floor(action.quantity) > 0);
        const capZero =
          typeof action.maxQuantityCap === 'number' &&
          Number.isFinite(action.maxQuantityCap) &&
          Math.floor(action.maxQuantityCap) <= 0;
        let zeroReason: string;
        if (!qtyValid) {
          zeroReason = `ما تمتش الصفقة — الكمية صفر،\nاختر كمية أكبر من صفر من ${resName0} ،\nومفيش حاجة اتخصمت.`;
        } else if (capZero) {
          zeroReason = `ما تمتش الصفقة — الحد المسموح لصفقة ${resName0} دي\nصفر، ومفيش حاجة اتخصمت.`;
        } else if (action.side === 'sell' && Math.floor(state.warehouse[action.resource] ?? 0) <= 0) {
          zeroReason = `ما اتباعش حاجة — مخزنك المركزي مفيهوش ${resName0} أصلًا،\nومفيش حاجة اتخصمت.`;
        } else if (action.side === 'buy' && getStorageHeadroom(state.cubes, state.warehouse, action.resource) <= 0) {
          zeroReason = `ما اتشراش حاجة — مكان تخزين ${resName0} في المخزن\nالمركزي مليان، ومفيش حاجة اتخصمت.`;
        } else if (action.side === 'buy') {
          const unitPrice = getEffectiveBuyPrice(state.prices[action.resource], state.cubes, state.citizens);
          // V3.1583: name the unit price in gold and silver — a
          // jewelry unit starts at 220 silver, so the raw count
          // hid the gold part from the player.
          zeroReason = `ما اتشراش حاجة — خزينتك ما تكفيش تمن وحدة\nواحدة من ${resName0} (${formatSilverAr(unitPrice)})،\nومفيش حاجة اتخصمت.`;
        } else {
          zeroReason = `ما تمتش صفقة ${resName0} — ومفيش حاجة اتخصمت ولا اتنقلت.`;
        }
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(partialNotice ?? zeroReason, 'warning', undefined, 'trade-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      let afterTransfer: GameState = state;
      if (result.totalSilverMoved > 0) {
        const resName = nameOrFallbackAr(STRINGS.resources[action.resource], 'resource');
        const tx = transferSilverExact(state, {
          from: action.side === 'buy' ? 'treasury' : 'palace',
          to: action.side === 'buy' ? 'palace' : 'treasury',
          amountSilver: result.totalSilverMoved,
          kind: 'trade',
          labelAr:
            action.side === 'buy'
              ? `بورصة: شراء ${unitsObjectCountAr(result.tradedQty)} ${resName}`
              : `بورصة: بيع ${unitsObjectCountAr(result.tradedQty)} ${resName}`,
          exact: true,
        });
        if (!tx.ok) {
          // V3.376: a failed silver transfer was silent too — the
          // whole trade is refused, stock and money stay put.
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(
                'ما تمتش الصفقة — تحويل الفضة ما اكتملش،\nومفيش حاجة اتخصمت ولا اتنقلت.',
                'warning', undefined, 'trade-refusal'
              ),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        afterTransfer = tx.state;
      }

      const evalNeeds = computeNeedsAndSatisfaction(
        state.cubes,
        result.warehouse,
        state.population,
        state.hungerFlag,
        computeTaxMoodDelta(state.taxPolicy, state.citizenWealth, state.population),
        state.citizens,
        state.totalMonths
      );

      // V3.76: the king's trade moves the price in the same second;
      // its units are recorded so the daily rollover does not recount.
      const kingInstant = applyInstantTrades(state.prices, state.livePressure ?? {}, [{
        resource: action.resource,
        qty: result.tradedQty,
        side: action.side === 'buy' ? 'demand' : 'supply',
        stock: Math.max(0, Math.floor(result.warehouse[action.resource] ?? 0)),
      }]);
      const instantToday = {
        bought: { ...(state.liveInstantToday?.bought ?? createEmptyTradeVolumes()) },
        sold: { ...(state.liveInstantToday?.sold ?? createEmptyTradeVolumes()) },
      };
      if (action.side === 'buy') instantToday.bought[action.resource] = (instantToday.bought[action.resource] ?? 0) + result.tradedQty;
      else instantToday.sold[action.resource] = (instantToday.sold[action.resource] ?? 0) + result.tradedQty;
      const updated: GameState = {
        ...afterTransfer,
        warehouse: result.warehouse,
        prices: kingInstant.prices,
        // V3.471: the king's trade moved the price this second; the
        // index follows it in the same second.
        inflationIndex: computeInflationIndex(kingInstant.prices),
        livePressure: kingInstant.pressure,
        liveInstantToday: instantToday,
        bourseReceipts: recordBourseReceipts(state.bourseReceipts, [{
          resource: action.resource,
          qty: result.tradedQty,
          side: action.side === 'buy' ? 'demand' : 'supply',
          priceSilver: result.tradedQty > 0 ? result.totalSilverMoved / result.tradedQty : 0,
          day: state.day,
          sourceAr: action.side === 'buy' ? 'الملك اشترى من البورصة' : 'الملك باع في البورصة',
        }]),
        dailyBought: result.dailyBought,
        dailySold: result.dailySold,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, state.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        toasts: afterTransfer.toasts,
        pendingAudioCue: makeCue('trade'),
      };

      // V3.333: the partial-fill notice is appended AFTER objective
      // evaluation, whose own toasts (kept to the last 3) used to
      // push the trade's explanation off the player's face.
      const evaluated = evaluateObjectivesAndProgression(updated);
      return partialNotice
        ? {
            ...evaluated,
            toasts: appendToasts(evaluated.toasts, [
              createToast(partialNotice, 'warning', undefined, 'trade-refusal'),
            ]),
          }
        : evaluated;
    }

    case 'PUBLISH_MATERIAL_REQUEST': {
      const res = publishMaterialRequest(
        state, action.channel, action.resource, action.quantity, action.alliedCount
      );
      return {
        ...res.state,
        toasts: appendToasts(res.state.toasts, [
          createToast(res.messageAr, res.ok ? 'success' : 'warning', undefined,
            res.ok ? undefined : 'action-refusal'),
        ]),
        pendingAudioCue: makeCue(res.ok ? 'trade' : 'error'),
      };
    }
    case 'CANCEL_MATERIAL_REQUEST': {
      const res = cancelMaterialRequest(state, action.requestId);
      return {
        ...res.state,
        toasts: appendToasts(res.state.toasts, [
          createToast(res.messageAr, res.ok ? 'success' : 'warning', undefined,
            res.ok ? undefined : 'action-refusal'),
        ]),
      };
    }
    case 'CANCEL_SHIPMENT': {
      // V3.299: the engine cancel finally reaches the player. Goods
      // never vanish: before loading the reservation releases, after
      // loading the carrier returns (or waits for return room).
      const job = state.chains.jobs.find((j) => j.id === action.jobId);
      const srcCube = job ? state.cubes.find((c) => c.id === job.fromCubeId) : undefined;
      const srcSlot = job?.fromKey.endsWith(':1') ? 1 : 0;
      const returnCapacity = capacityForTheme(
        srcCube ? (srcSlot === 1 ? srcCube.secondThemeId : srcCube.themeId) : null
      ) ?? undefined;
      const res = cancelReplenishmentJob(state.chains, action.jobId, { returnCapacity });
      return {
        ...state,
        chains: res.chains,
        toasts: appendToasts(state.toasts, [
          createToast(res.reasonAr, res.ok ? 'success' : 'warning', undefined,
            res.ok ? undefined : 'action-refusal'),
        ]),
      };
    }
    case 'BUY_MATERIALS': {
      // V3.359: instant material buying is a bourse purchase — the
      // same level-2 gate TRADE_RESOURCE reads. An alert route at
      // level 1 bought around the lock every other surface names;
      // refuse with the reason, deduct nothing.
      if (effectiveGateLevel(state, action.developerActive) < 2) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              'البورصة تفتح في المستوى 2 — الشراء الفوري مش\nمتاح لسه، ومفيش حاجة اتخصمت.',
              'warning', undefined, 'trade-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      // Mega-audit Tier 3 (E8, RED-12): quantities are cleaned BEFORE
      // pricing — the old filter kept fractional (0.5 wood bought for
      // fractional gold) and Infinity quantities (a NaN charge that
      // silently no-oped the exact transfer while stock was added).
      // Cleaned: finite, floored, at least 1, and never above the
      // warehouse stock ceiling.
      // Tier 4 (D3): the binding headroom is now the gameplay storage
      // capacity (the Tier 3 ceiling remains as the outer bound via
      // the capacity itself being far below it).
      const requested = (
        Object.entries(action.items) as Array<[TradedResourceKey, number | undefined]>
      ).map(([res, qty]) => {
        const cleaned =
          typeof qty === 'number' && Number.isFinite(qty)
            ? Math.floor(qty)
            : 0;
        const headroom = Math.min(
          Math.max(0, MAX_WAREHOUSE_STOCK - (state.warehouse[res] ?? 0)),
          getStorageHeadroom(state.cubes, state.warehouse, res)
        );
        return { res, cleaned, headroom, qty: Math.min(cleaned, headroom) };
      });
      const entries = requested
        .filter((entry) => entry.qty > 0)
        .map((entry): [TradedResourceKey, number] => [entry.res, entry.qty]);
      if (entries.length === 0) {
        // V3.377: an empty/zero list (or a full store) returned the
        // identical state — the player pressed «اشترِ الناقص» and
        // heard nothing, same silence V3.376 fixed for trades.
        // Name the binding reason; nothing was deducted.
        const wanted = requested.filter((entry) => entry.cleaned > 0);
        const reason =
          wanted.length === 0
            ? 'ما اتشراش حاجة — قائمة الخامات فاضية أو كمياتها\nصفر، اختر خامة وكمية أكبر من صفر،\nومفيش حاجة اتخصمت.'
            : `ما اتشراش حاجة — مكان تخزين ${wanted
                .map((entry) => nameOrFallbackAr(STRINGS.resources[entry.res], 'resource'))
                .join(' و')} في المخزن\nالمركزي مليان، ومفيش حاجة اتخصمت.`;
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(reason, 'warning', undefined, 'trade-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      // A requested material whose storage is full is dropped from a
      // partial buy — say so instead of silently buying less.
      const droppedFull = requested.filter(
        (entry) => entry.cleaned > 0 && entry.qty <= 0
      );

      let total = 0;
      for (const [res, qty] of entries) {
        const unitPrice = getEffectiveBuyPrice(state.prices[res], state.cubes, state.citizens);
        total += unitPrice * qty;
      }

      if (total <= 0) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              'ما اتشراش حاجة — سعر الخامات دي صفر دلوقتي،\nومفيش حاجة اتخصمت ولا اتنقلت.',
              'warning', undefined, 'trade-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const tx = transferSilverExact(state, {
        from: 'treasury',
        to: 'palace',
        amountSilver: total,
        kind: 'materials',
        labelAr: 'شراء خامات',
        exact: true,
      });
      if (!tx.ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'trade-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const nextWarehouse = { ...state.warehouse };
      const nextBought = { ...state.dailyBought };
      for (const [res, qty] of entries) {
        nextWarehouse[res] = (nextWarehouse[res] ?? 0) + qty;
        nextBought[res] = (nextBought[res] ?? 0) + qty;
      }

      const evalNeeds = computeNeedsAndSatisfaction(
        state.cubes,
        nextWarehouse,
        state.population,
        state.hungerFlag,
        computeTaxMoodDelta(state.taxPolicy, state.citizenWealth, state.population),
        state.citizens,
        state.totalMonths
      );

      const updated: GameState = {
        ...tx.state,
        warehouse: nextWarehouse,
        dailyBought: nextBought,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, state.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        pendingAudioCue: makeCue('trade'),
      };

      const evaluated = evaluateObjectivesAndProgression(updated);
      return droppedFull.length > 0
        ? {
            ...evaluated,
            toasts: appendToasts(evaluated.toasts, [
              createToast(
                `اتشرى الباقي، لكن ${droppedFull
                  .map((entry) => nameOrFallbackAr(STRINGS.resources[entry.res], 'resource'))
                  .join(' و')} ما اتشراش — مكان تخزينه\nفي المخزن المركزي مليان.`,
                'warning', undefined, 'trade-refusal'
              ),
            ]),
          }
        : evaluated;
    }

    case 'RESOLVE_LAND_REQUEST': {
      const targetRequest = state.landRequests.find(
        (r) => r.id === action.requestId
      );
      const res = resolveLandRequest({
        cubes: state.cubes,
        citizens: state.citizens,
        landRequests: state.landRequests,
        gold: state.gold,
        policeRecords: state.policeRecords,
        totalMonths: state.totalMonths,
        requestId: action.requestId,
        approve: action.approve,
        rejectReason: action.rejectReason,
        financeKind: action.financeKind,
        partnerCitizenId: action.partnerCitizenId,
        prices: state.prices,
        payrollDueGold: state.lastPayroll?.due ?? 0,
        privateAds: state.privateAds,
        politicsEnabled: state.politicsEnabled === true,
        shareCubeIds: new Set(
          (state.assetShares ?? []).map((r) => r.cubeId)),
      });

      if (!res.resolved) {
        // V3.55: honest block (treasury cannot cover the grant) —
        // request stays pending, king reads the real reason.
        if (res.blockedReasonAr) {
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast(res.blockedReasonAr, 'warning', undefined, 'action-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        if (res.landRequests === state.landRequests) {
          // V3.387: stale/double land-request tap answers by name.
          return {
            ...state,
            toasts: appendToasts(state.toasts, [
              createToast('طلب الأرض ده مش قائم دلوقتي — يمكن اتحسم\nقبل كده أو اتشال. مفيش حاجة اتغيرت.', 'warning', undefined, 'action-refusal'),
            ]),
            pendingAudioCue: makeCue('error'),
          };
        }
        return {
          ...state,
          landRequests: res.landRequests,
          toasts: appendToasts(state.toasts, [
            createToast('تعذّر تنفيذ طلب الأرض لانتفاء الشروط', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      // V3.111: build at approval, before a month of personal
      // spending can eat the construction advance + reserve.
      const immediateConstructRes = res.approved && targetRequest
        ? processPrivateConstruction({
            cubes: res.cubes,
            citizens: res.citizens,
            warehouse: state.warehouse,
            prices: state.prices,
            gold: res.gold,
            treasurySilver: state.treasurySilver,
            palaceOfPeople: state.palaceOfPeople,
            now: action.now,
            onlyCubeIds: new Set([targetRequest.cubeId]),
          })
        : null;
      let nextLedger = state.ledger;
      for (const item of res.ledgerItems.length > 0
        ? res.ledgerItems
        : res.ledgerItem
          ? [res.ledgerItem]
          : []) {
        nextLedger = appendLedger(
          nextLedger,
          state.day,
          item.kind,
          item.amount,
          item.labelAr
        );
      }

      const saleAmount = targetRequest?.price ?? res.ledgerItem?.amount ?? 0;
      const nextDecrees = res.approved
        ? logDecree(state.decrees, {
            month: state.totalMonths,
            kind: 'land_sale',
            labelAr: 'الموافقة على بيع أرض لمواطن',
            projectedAr:
              res.grantPaid > 0
                ? `تمويل استثمار ${res.grantPaid} ذهب\n(${res.contract?.kind === 'rich_musharaka' ? 'من شريك غني، الخزينة صفر' : 'يُسدد للخزينة'})\nإيراد أرض +${saleAmount} ذهب\nضريبة مشروع شهريًا: 8 ذهب + 2 ذهب عن كل موظف`
                : `إيراد فوري +${saleAmount} ذهب\nضريبة مشروع شهريًا: 8 ذهب + 2 ذهب عن كل موظف`,
            projectedValue: saleAmount - res.grantPaid,
          })
        : logDecree(state.decrees, {
            month: state.totalMonths,
            kind: 'land_reject',
            labelAr: 'رفض طلب شراء أرض',
            projectedAr: 'الاحتفاظ بالأرض لخزينة التاج',
            projectedValue: null,
          });

      const toastMsg = res.approved
        ? res.grantPaid > 0
          ? `مُوّل الاستثمار (${res.grantPaid} ذهب،\n${res.contract?.kind === 'qard_hasan' ? 'قرض حسن يُسدد أصله' : res.contract?.kind === 'istisna' ? 'استصناع بثمن مؤجل معلن' : 'شراكة في الربح الحقيقي'}\n) وبيعت الأرض (+${res.ledgerItem?.amount ?? 0} ذهب) — مشروعه\nيبدأ`
          : `تم بيع الأرض بنجاح (+${res.ledgerItem?.amount ?? 0} ذهب)`
        : 'تم رفض طلب شراء الأرض';

      if (immediateConstructRes) {
        for (const item of immediateConstructRes.ledgerItems) {
          nextLedger = appendLedger(
            nextLedger, state.day, item.kind, item.amount, item.labelAr
          );
        }
      }
      const updated: GameState = {
        ...state,
        cubes: immediateConstructRes?.cubes ?? res.cubes,
        citizens: immediateConstructRes?.citizens ?? res.citizens,
        warehouse: immediateConstructRes?.warehouse ?? state.warehouse,
        gold: immediateConstructRes?.gold ?? res.gold,
        treasurySilver:
          immediateConstructRes?.treasurySilver ?? state.treasurySilver,
        palaceOfPeople:
          immediateConstructRes?.palaceOfPeople ?? state.palaceOfPeople,
        citizenWealth: immediateConstructRes?.citizenWealth ?? res.citizenWealth,
        landRequests: res.landRequests,
        ...(res.contract
          ? {
              investmentContracts: [
                ...(state.investmentContracts ?? []),
                res.contract,
              ],
            }
          : {}),
        policeRecords: res.policeRecords,
        ledger: nextLedger,
        decrees: nextDecrees,
        toasts: appendToasts(state.toasts, [
          createToast(toastMsg, res.approved ? 'success' : 'info'),
        ]),
        pendingAudioCue: makeCue(res.approved ? 'trade' : 'day'),
      };

      return evaluateObjectivesAndProgression(updated);
    }

    case 'ACCEPT_SUPPLY_OFFER':
    case 'DELIVER_SUPPLY_CONTRACT':
    case 'SETTLE_SUPPLY_CONTRACT': {
      const res = action.type === 'ACCEPT_SUPPLY_OFFER'
        ? acceptSupplyOffer(state, action.offerId)
        : action.type === 'DELIVER_SUPPLY_CONTRACT'
          ? deliverSupplyContract(state, action.contractId)
          : settleSupplyContract(state, action.contractId);
      return evaluateObjectivesAndProgression({
        ...res.state,
        ledger: appendLedger(state.ledger, state.day, 'trade', 0, res.toastAr),
        toasts: appendToasts(state.toasts, [
          createToast(res.toastAr, res.ok ? 'success' : 'warning', undefined,
            res.ok ? undefined : 'action-refusal'),
        ]),
        pendingAudioCue: makeCue(res.ok ? 'trade' : 'error'),
      });
    }

    // Chain Step 3 (B29): share trading. The engine mutates a working
    // slice; the reducer hands it deep copies and adopts them only
    // on success — a refused trade leaves the state untouched and
    // the refusal reason reaches the king as a toast.
    case 'CREATE_SHARE_OFFER':
    case 'ACCEPT_SHARE_OFFER':
    case 'CANCEL_SHARE_OFFER': {
      const slice: ShareTradingSlice = {
        citizens: state.citizens.map((c) => ({ ...c })),
        cubes: state.cubes.map((c) => ({ ...c })),
        assetShares: state.assetShares.map((r) => ({
          ...r,
          shares: r.shares.map((s) => ({ ...s })),
        })),
        shareOffers: state.shareOffers.map((o) => ({ ...o })),
        privateAds: state.privateAds.map((a) => ({ ...a })),
      };
      let ok = false;
      let reasonAr = '';
      let ledgerItem: Omit<LedgerEntry, 'id' | 'day'> | null = null;
      let toastAr = '';
      // V3.401: share successes name the parties, fraction, land and
      // price and carry kind 'action-success' — proven by execution,
      // a second identical offer/cancel changed shareOffers but its
      // generic success merged into the standing identical toast and
      // read as silence. No share rule or price changed.
      const citizenName = (id: number) =>
        state.citizens.find((c) => c.id === id)?.name ?? 'مواطن';
      // V3.864: each fact its own visual line — joining buyer,
      // seller, fraction, land and price reached 15 words with
      // two-word names (احمد law 2026-12-17, under 12).
      const offerLines = (offer: { cubeId: number; num: number; den: number; priceSilver: number }) => {
        const cube = state.cubes.find((c) => c.id === offer.cubeId);
        return [
          `نصيب ${offer.num}/${offer.den}`,
          ...(cube ? [`في ${landDisplayNameAr(cube)}`] : []),
          `بـ${formatSilverAr(offer.priceSilver)}`,
        ].join('\n');
      };
      const standingOffer = action.type === 'CREATE_SHARE_OFFER'
        ? undefined
        : state.shareOffers.find((o) => o.id === action.offerId);
      if (action.type === 'CREATE_SHARE_OFFER') {
        const nextOfferId =
          slice.shareOffers.reduce((mx, o) => Math.max(mx, o.id), 0) + 1;
        const res = createShareOffer(slice, {
          sellerId: action.sellerId,
          cubeId: action.cubeId,
          num: action.num,
          den: action.den,
          priceSilver: action.priceSilver,
          month: state.totalMonths,
          nextOfferId,
        });
        ok = res.ok;
        if (res.ok && res.offer) {
          // V3.2273: mirror the accept law — a home
          // under a residence right trades between
          // co-heirs only while the right stands, so
          // the toast must not imply the sale opens
          // to outsiders when the shuf'a month ends.
          const offerCube = state.cubes.find(
            (c) => c.id === res.offer!.cubeId);
          const protectedHome = offerCube !== undefined &&
            cubeHasResidenceRight(offerCube);
          toastAr = protectedHome
            ? `سُجّل عرض ${citizenName(res.offer.sellerId)}\nلبيع ${offerLines(res.offer)}\nبيت محمي بحق سكنى\nالبيع للشركاء فقط ما دام الحق قائمًا`
            : `سُجّل عرض ${citizenName(res.offer.sellerId)}\nلبيع ${offerLines(res.offer)}\nللورثة الشركاء\nحق الشفعة حتى نهاية الشهر`;
        }
        else if (!res.ok) reasonAr = res.reasonAr;
      } else if (action.type === 'ACCEPT_SHARE_OFFER') {
        const res = acceptShareOffer(
          slice,
          { offerId: action.offerId, buyerId: action.buyerId, month: state.totalMonths },
          (c) =>
            shareManagerScore(
              c,
              state.totalMonths,
              workingCitizenIds(state.cubes, state.citizens, state.totalMonths)
            )
        );
        ok = res.ok;
        if (res.ok) {
          ledgerItem = res.ledgerItem;
          toastAr = standingOffer
            ? res.collapsedToCitizenId !== undefined
              ? `اشترى ${citizenName(action.buyerId)}\n${offerLines(standingOffer)}\nمن ${citizenName(standingOffer.sellerId)}\nبعقد فوري\nاكتمل النصيب وعاد الأصل ملكًا كاملًا ل${citizenName(res.collapsedToCitizenId)}`
              : `اشترى ${citizenName(action.buyerId)}\n${offerLines(standingOffer)}\nمن ${citizenName(standingOffer.sellerId)}\nبعقد فوري`
            : 'تم شراء النصيب بعقد فوري';
        } else reasonAr = res.reasonAr;
      } else {
        ok = cancelShareOffer(slice, action.offerId, action.byCitizenId);
        if (ok) toastAr = standingOffer
          ? `أُلغي عرض ${citizenName(standingOffer.sellerId)}\nلبيع ${offerLines(standingOffer)}`
          : 'أُلغي عرض بيع النصيب';
        else reasonAr = 'لا يوجد عرض بهذا الرقم لهذا البائع';
      }
      if (!ok) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(`تعذّر إتمام عملية النصيب: ${reasonAr}`, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      let nextLedger = state.ledger;
      if (ledgerItem) {
        nextLedger = appendLedger(
          nextLedger,
          state.day,
          ledgerItem.kind,
          ledgerItem.amount,
          ledgerItem.labelAr
        );
      }
      const updated: GameState = {
        ...state,
        citizens: slice.citizens,
        cubes: slice.cubes,
        citizenWealth: sumCitizenWealth(slice.citizens),
        assetShares: slice.assetShares,
        shareOffers: slice.shareOffers,
        privateAds: slice.privateAds ?? state.privateAds,
        ledger: nextLedger,
        toasts: appendToasts(state.toasts, [
          createToast(toastAr, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('trade'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'TAKE_LOAN': {
      const res = executeTakeLoan(state, action);
      if (!res.success) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(res.errorAr ?? 'تعذر طلب القرض الحسن', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const newLoan = res.state.bankLoans[res.state.bankLoans.length - 1];
      const nextDecrees = newLoan
        ? logDecree(res.state.decrees, {
            month: state.totalMonths,
            kind: 'loan_taken',
            labelAr: `قرض حسن من قصر الشعب (${newLoan.principal} ذهب)`,
            projectedAr: `فلوس في الإيد +${newLoan.principal} ذهب، يُردّ أصله فقط ${newLoan.repayable} ذهب على\n${monthsCountAr(newLoan.termMonths)} بلا أي زيادة`,
            projectedValue: newLoan.principal,
          })
        : res.state.decrees;
      const updated = {
        ...res.state,
        decrees: nextDecrees,
        toasts: appendToasts(res.state.toasts, [
          // V3.399: bank successes name amount/plot, never merge.
          createToast(newLoan
            ? `تم استلام القرض الحسن ${newLoan.principal} ذهب من قصر الشعب\n— يُردّ أصله على ${monthsCountAr(newLoan.termMonths)} بلا زيادة`
            : 'تم استلام القرض الحسن من قصر الشعب بنجاح', 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('trade'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'REPAY_LOAN_FULL': {
      const res = executeRepayLoanFull(state);
      if (!res.success) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(res.errorAr ?? 'تعذر سداد القرض الحسن', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const nextDecrees = logDecree(res.state.decrees, {
        month: state.totalMonths,
        kind: 'loan_repaid',
        labelAr: 'سداد مبكر كامل للقرض الحسن',
        projectedAr: 'ثقة قصر الشعب +10 وتحرير الأراضي المرهونة',
        projectedValue: 10,
      });
      const updated = {
        ...res.state,
        decrees: nextDecrees,
        toasts: appendToasts(res.state.toasts, [
          createToast(`تم السداد الكامل للقرض الحسن (${Math.max(0, state.gold - res.state.gold)} ذهب) وارتفعت ثقة قصر الشعب`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('reward'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'BUYBACK_CUBE': {
      const res = executeBuybackCube(state, action.cubeId);
      if (!res.success) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(res.errorAr ?? 'تعذر استرداد الأرض', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const updated = {
        ...res.state,
        toasts: appendToasts(res.state.toasts, [
          createToast(`تم استرداد ${landDisplayNameAr(state.cubes[action.cubeId])} من بنك الشعب بـ${Math.max(0, state.gold - res.state.gold)} ذهب`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('trade'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'ACTIVATE_ISTISNA': {
      // Board queue #2: activating the facility IS the king's
      // choice to let the People's Bank finance construction
      // (Istisna) when the treasury and the palace valve fall
      // short. Every financed build then announces its sources and
      // its fixed margin in a toast — no silent draw ever.
      const res = executeActivateIstisna(state);
      if (!res.success) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(res.errorAr ?? 'تعذّر تفعيل استصناع البناء', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const updated = {
        ...res.state,
        toasts: appendToasts(res.state.toasts, [
          createToast('تم تفعيل استصناع البناء — بنك الشعب سيستصنع المباني\nعند نقص الخزينة وقصر الشعب ويبيعها للملك بثمن مؤجل معلن', 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('trade'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'REPAY_ISTISNA_FULL': {
      const res = executeRepayIstisnaFull(state);
      if (!res.success) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(res.errorAr ?? 'تعذّر سداد استصناع البناء', 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const updated = {
        ...res.state,
        toasts: appendToasts(res.state.toasts, [
          createToast(`تم السداد الكامل لاستصناع البناء (${Math.max(0, state.gold - res.state.gold)} ذهب) وارتفعت ثقة بنك الشعب`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('reward'),
      };
      return evaluateObjectivesAndProgression(updated);
    }

    case 'CLAIM_TUTORIAL_REWARD': {
      // V3.1415 tutorial: light gold grant from the game (never
      // deducted from anywhere), by the player's press only, once
      // per step forever — restart replays teaching, not rewards.
      const step = tutorialStepById(action.stepId);
      if (!step) return state;
      const claimed = state.tutorialClaimed ?? [];
      if (claimed.includes(step.id)) return state;
      return {
        ...state,
        gold: state.gold + step.rewardGold,
        tutorialClaimed: [...claimed, step.id],
        // V3.1424: a zero-reward step toasts no zero gift.
        toasts: step.rewardGold > 0 ? appendToasts(state.toasts, [createToast(`أحسنت — هدية تعليم ${step.rewardGold} ذهب من اللعبة.`, 'success')]) : state.toasts,
      };
    }
    case 'SET_ADVISOR_HELP': {
      // V3.1247 (احمد): paid smart advisor — 5 gold/month from the
      // treasury, declared, stoppable, no hidden spend. Auto-help
      // only surfaces the real first step; never builds/spends/claims.
      if (!action.enabled) {
        return { ...state, advisorHelp: { enabled: false, paidMonth: state.advisorHelp?.paidMonth ?? -1 } };
      }
      if (state.advisorHelp?.enabled) return state;
      // V3.1452: the first month's guidance already shows free
      // (isFirstMonthKingdom pill), so enabling inside it charges
      // nothing — the salary starts when month 1 begins.
      if (Math.trunc(state.totalMonths ?? 0) < 1) {
        return {
          ...state,
          advisorHelp: { enabled: true, paidMonth: state.totalMonths },
          toasts: appendToasts(state.toasts, [createToast('المستشار اشتغل — أول شهر بلا مرتب.', 'success')]),
        };
      }
      // V3.1451: a month already paid stays paid — toggling off
      // and back on inside it re-enables free, and a treasury
      // under 5 gold cannot refuse a month already bought.
      if (state.advisorHelp?.paidMonth === state.totalMonths) {
        return {
          ...state,
          advisorHelp: { enabled: true, paidMonth: state.totalMonths },
          toasts: appendToasts(state.toasts, [createToast('المستشار اشتغل — مرتب الشهر مدفوع.', 'success')]),
        };
      }
      if (state.gold < 5) {
        return { ...state, toasts: appendToasts(state.toasts, [createToast('الخزينة مش مكفية مرتب المستشار — 5 ذهب.', 'warning')]) };
      }
      return {
        ...state, gold: state.gold - 5,
        advisorHelp: { enabled: true, paidMonth: state.totalMonths },
        toasts: appendToasts(state.toasts, [createToast('المستشار اشتغل — اتخصم مرتبه 5 ذهب.', 'success')]),
      };
    }
    case 'SET_SALARY_SYSTEM': {
      // Wage system (board repair V1): the king picks the cadence.
      // - The FIRST choice (from the advisor's card at the first
      //   month boundary): picking the running default ('daily')
      //   confirms it and locks from now; picking 'monthly' queues
      //   it for the next boundary like any switch.
      // - A SWITCH never applies mid-month (hacker amendment): it is
      //   recorded as pending and the monthly processor applies it
      //   at the next month boundary, where the 3-month lock starts.
      //   Picking the running mode again cancels a pending switch.
      // A locked request changes nothing — the lock lives in state,
      // so neither the UI nor a replayed action can bypass it.
      // V3.379: every decree attempt answers — refusals name the
      // binding reason and successes are announced; before this the
      // whole case (refusal AND success) returned silent toasts.
      const current = state.salarySystem ?? {
        mode: 'daily' as SalarySystemMode,
        lockedUntilMonth: 0,
      };
      const modeAr = (m: SalarySystemMode) =>
        m === 'monthly' ? 'الشهري' : 'اليومي';
      const decreeRefusal = (message: string): GameState => ({
        ...state,
        toasts: appendToasts(state.toasts, [
          createToast(message, 'warning', undefined, 'decree-refusal'),
        ]),
        pendingAudioCue: makeCue('error'),
      });
      if (action.mode !== 'daily' && action.mode !== 'monthly') {
        return decreeRefusal(
          'ما اتغيرش نظام الرواتب — الاختيار ده مش نظام\nرواتب معروف، اختر اليومي أو الشهري.'
        );
      }
      if (!current.choiceMade) {
        if (action.mode === current.mode) {
          const lockedUntilMonth =
            state.totalMonths + SALARY_SWITCH_LOCK_MONTHS;
          return {
            ...state,
            salarySystem: {
              ...current,
              choiceMade: true,
              choicePending: false,
              lockedUntilMonth,
            },
            toasts: appendToasts(state.toasts, [
              createToast(
                `اتثبت نظام الرواتب ${modeAr(action.mode)} — الاختيار مقفل حتى شهر ${lockedUntilMonth + 1}.`,
                'success', undefined, 'action-success'
              ),
            ]),
            pendingAudioCue: makeCue('day'),
          };
        }
        return {
          ...state,
          salarySystem: {
            ...current,
            choiceMade: true,
            choicePending: false,
            pendingMode: action.mode,
            pendingEffectiveMonth: state.totalMonths + 1,
          },
          toasts: appendToasts(state.toasts, [
            createToast(
              `اتسجل اختيار نظام الرواتب ${modeAr(action.mode)} — يبدأ من أول\nالشهر القادم، وحتى يبدأ يعمل النظام ${modeAr(current.mode)} .`,
              'success', undefined, 'action-success'
            ),
          ]),
          pendingAudioCue: makeCue('day'),
        };
      }
      if (state.totalMonths < current.lockedUntilMonth) {
        return decreeRefusal(
          `ما اتبدلش نظام الرواتب — الاختيار مقفل حتى شهر\n${current.lockedUntilMonth + 1} ، والنظام ${modeAr(current.mode)} شغال زي ما هو.`
        );
      }
      if (action.mode === current.mode) {
        // Re-picking the running system cancels a pending switch.
        if (!current.pendingMode) {
          return decreeRefusal(
            `نظام الرواتب ${modeAr(current.mode)} شغال أصلًا — مفيش تغيير.`
          );
        }
        return {
          ...state,
          salarySystem: { ...current, pendingMode: null, pendingEffectiveMonth: 0 },
          toasts: appendToasts(state.toasts, [
            createToast(
              `اتلغى التبديل المسجل — نظام الرواتب ${modeAr(current.mode)} مكمل زي ما هو.`,
              'success', undefined, 'action-success'
            ),
          ]),
          pendingAudioCue: makeCue('day'),
        };
      }
      if (current.pendingMode === action.mode) {
        return decreeRefusal(
          `التبديل إلى نظام الرواتب ${modeAr(action.mode)} مسجل أصلًا ويبدأ من\nأول الشهر القادم — مفيش تغيير جديد.`
        );
      }
      return {
        ...state,
        salarySystem: {
          ...current,
          pendingMode: action.mode,
          pendingEffectiveMonth: state.totalMonths + 1,
        },
        toasts: appendToasts(state.toasts, [
          createToast(
            `اتسجل التبديل إلى نظام الرواتب ${modeAr(action.mode)} — يبدأ من\nأول الشهر القادم ويقفل لثلاثة شهور من بدء سريانه.`,
            'success', undefined, 'action-success'
          ),
        ]),
        pendingAudioCue: makeCue('day'),
      };
    }

    case 'SET_MINIMUM_WAGE': {
      // Wage floor decree (board repair V1): the floor is live from
      // genesis at 12; a decree is valid only at or above that
      // minimum and only ever UPWARD from the current floor — a king
      // may raise his people's floor, never lower it. (Reaching
      // 1,000 is conditional on the atomic redenomination — see
      // constants.ts; the decree's presentation states it.)
      // V3.379: invalid or lowering requests refuse by name and a
      // raise is announced — before this every attempt was silent.
      const amount =
        typeof action.amount === 'number' && Number.isFinite(action.amount)
          ? Math.floor(action.amount)
          : 0;
      const currentFloor = state.minimumWageGold ?? 0;
      const wageRefusal = (message: string): GameState => ({
        ...state,
        toasts: appendToasts(state.toasts, [
          createToast(message, 'warning', undefined, 'decree-refusal'),
        ]),
        pendingAudioCue: makeCue('error'),
      });
      if (amount < MINIMUM_WAGE_DECREE_MIN) {
        return wageRefusal(
          `ما اتغيرش الحد الأدنى للأجور — أقل حد مسموح\n${MINIMUM_WAGE_DECREE_MIN} ذهب، والحد الحالي ${currentFloor} ذهب زي ما هو.`
        );
      }
      if (amount > MINIMUM_WAGE_DECREE_MAX) {
        return wageRefusal(
          `ما اتغيرش الحد الأدنى للأجور — أكبر حد مسموح\n${MINIMUM_WAGE_DECREE_MAX} ذهب، والحد الحالي ${currentFloor} ذهب زي ما هو.`
        );
      }
      if (amount === currentFloor) {
        return wageRefusal(
          `الحد الأدنى للأجور ${currentFloor} ذهب أصلًا — مفيش تغيير.`
        );
      }
      if (amount < currentFloor) {
        return wageRefusal(
          `ما اتخفضش الحد الأدنى للأجور — المرسوم يرفعه بس،\nوالحد الحالي ${currentFloor} ذهب زي ما هو.`
        );
      }
      return {
        ...state,
        minimumWageGold: amount,
        toasts: appendToasts(state.toasts, [
          createToast(
            `اترفع الحد الأدنى للأجور من ${currentFloor} ذهب إلى ${amount} ذهب شهريًا.`,
            'success', undefined, 'action-success'
          ),
        ]),
        pendingAudioCue: makeCue('day'),
      };
    }

    case 'SET_TAX_POLICY': {
      const nextPolicy = normalizeTaxPolicy(action.mode, action.percent);
      if (
        nextPolicy.mode === state.taxPolicy.mode &&
        nextPolicy.percent === state.taxPolicy.percent
      ) {
        // V3.379: re-pressing the running policy answers instead of
        // silence — nothing changed and the player hears why.
        const runningAr =
          nextPolicy.mode === 'take'
            ? `ضريبة مرتبات ${nextPolicy.percent}%`
            : nextPolicy.mode === 'grant'
              ? `منحة ملكية على المرتبات ${nextPolicy.percent}%`
              : 'إلغاء ضريبة ومنحة المرتبات';
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              `السياسة المالية دي مطبقة أصلًا (${runningAr}) — مفيش تغيير.`,
              'warning',
              undefined,
              'decree-refusal'
            ),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }

      const grossBase = getGrossPayrollBase({
        lastPayroll: state.lastPayroll,
        cubes: state.cubes,
        population: state.population,
        privateAds: state.privateAds,
      });
      const projectedImpact = projectTaxPolicyMonthlyImpact(
        nextPolicy,
        grossBase
      );
      const moodDelta = computeTaxMoodDelta(
        nextPolicy,
        state.citizenWealth,
        state.population
      );

      const labelAr =
        nextPolicy.mode === 'take'
          ? `ضريبة مرتبات ${nextPolicy.percent}%`
          : nextPolicy.mode === 'grant'
            ? `منحة ملكية على المرتبات ${nextPolicy.percent}%`
            : 'إلغاء ضريبة ومنحة المرتبات';

      // V3.975: the projection is the full gross percent — the
      // decree record declares its limits beside the number,
      // same as the Inspector preview (V3.959).
      const projectedAr =
        nextPolicy.mode === 'take'
          ? `وارد متوقع +${projectedImpact} ذهب/شهر قبل التهرب، المحصّل بس يوصل\nوالمزاج ${pointsObjectCountAr(moodDelta)}`
          : nextPolicy.mode === 'grant'
            ? `كلفة متوقعة ${projectedImpact} ذهب/شهر قبل التناقص وسقف الخزنة\nوالمزاج +${pointsObjectCountAr(moodDelta)}`
            : 'أثر الخزنة 0 ذهب/شهر، وأثر المزاج 0 نقطة';

      const nextDecrees = logDecree(state.decrees, {
        month: state.totalMonths,
        kind: 'tax_policy',
        labelAr,
        projectedAr,
        projectedValue: projectedImpact,
        taxMode: nextPolicy.mode,
      });

      // Politics substrate (§0): a change in the fiscal burden is a
      // royal act every working-age citizen experiences the day it is
      // decreed. The burden is signed (take +%, grant -%): a positive
      // delta is remembered as a raise, a negative one as an easing —
      // with the real delta as the amount. Only under the flag; the
      // decree itself (and its mood math) is untouched either way.
      const burdenOf = (p: TaxPolicy): number =>
        p.mode === 'take' ? p.percent : p.mode === 'grant' ? -p.percent : 0;
      const burdenDelta = burdenOf(nextPolicy) - burdenOf(state.taxPolicy);
      const nextCitizens =
        state.politicsEnabled === true && burdenDelta !== 0
          ? state.citizens.map((c) =>
              ageYears(c, state.totalMonths) >= 14
                ? {
                    ...c,
                    royalMemory: recordRoyalAct(
                      c.royalMemory,
                      state.totalMonths,
                      burdenDelta > 0 ? 'rate_raised' : 'rate_eased',
                      Math.abs(burdenDelta)
                    ),
                  }
                : c
            )
          : state.citizens;

      const evalNeeds = computeNeedsAndSatisfaction(
        state.cubes,
        state.warehouse,
        state.population,
        state.hungerFlag,
        moodDelta,
        state.citizens,
        state.totalMonths
      );

      const updated: GameState = {
        ...state,
        citizens: nextCitizens,
        taxPolicy: nextPolicy,
        decrees: nextDecrees,
        satisfaction: applyArrearsCap(evalNeeds.satisfaction, arrearsWithIstisna(state.arrears, state.constructionIstisna, state.salarySystem?.unpaidSilver), state.population),
        needs: evalNeeds.needs,
        toasts: appendToasts(state.toasts, [
          createToast(`تم اعتماد السياسة المالية: ${labelAr}`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('day'),
      };

      return evaluateObjectivesAndProgression(updated);
    }

    case 'SET_FAX_STATUS': {
      const validStatuses: ReadonlySet<OfficeFaxStatus> = new Set([
        'unread',
        'read',
        'acted',
        'dismissed',
      ]);
      if (!validStatuses.has(action.status)) return state;
      let changed = false;
      const nextFaxes = state.officeFaxes.map((f) => {
        if (f.id !== action.faxId) return f;
        // Acted faxes never regress to unread
        if (f.status === 'acted' && action.status === 'unread') return f;
        if (f.status === action.status) return f;
        changed = true;
        return { ...f, status: action.status };
      });
      return changed ? { ...state, officeFaxes: nextFaxes } : state;
    }

    case 'MARK_ALL_FAXES_READ': {
      let changed = false;
      const nextFaxes = state.officeFaxes.map((f) => {
        if (f.status !== 'unread') return f;
        changed = true;
        return { ...f, status: 'read' as const };
      });
      return changed ? { ...state, officeFaxes: nextFaxes } : state;
    }

    case 'MARK_DAILY_BRIEFINGS_READ': {
      const briefings = state.advisorDailyBriefings;
      if (!briefings || briefings.every((b) => b.read)) return state;
      return {
        ...state,
        advisorDailyBriefings: briefings.map((b) => ({ ...b, read: true })),
      };
    }

    case 'LOG_ADVISOR_ACTION': {
      const nextFaxes = action.faxId
        ? state.officeFaxes.map((f) =>
            f.id === action.faxId ? { ...f, status: 'acted' as const } : f
          )
        : state.officeFaxes;
      const nextDecrees = logDecree(state.decrees, {
        month: state.totalMonths,
        kind: 'advisor_action',
        labelAr: action.labelAr,
        projectedAr: action.projectedAr,
        projectedValue: null,
      });
      return {
        ...state,
        officeFaxes: nextFaxes,
        decrees: nextDecrees,
      };
    }

    case 'SET_WORLD_PROFILE': {
      return {
        ...state,
        ...(action.myWorldPos !== undefined ? { myWorldPos: action.myWorldPos } : {}),
        ...(action.kingdomNameAr !== undefined ? { kingdomNameAr: action.kingdomNameAr } : {}),
        ...(action.rulerName !== undefined ? { rulerName: action.rulerName } : {}),
      };
    }

    case 'APPLY_CLOUD_SAVE': {
      const hydrated = hydrateGameState(action.save);
      return {
        ...hydrated,
        toasts: appendToasts(hydrated.toasts, [
          createToast(action.toastMessage, 'success'),
        ]),
      };
    }

    case 'APPLY_GOLDEN_SAVE': {
      // QW4: golden restore — the verified golden payload (goldenSave.ts
      // checked both integrity stamps before dispatch) is hydrated
      // exactly like any other save; the whole state is replaced
      // atomically, so a rewind can never half-apply.
      const hydrated = hydrateGameState(action.save);
      return {
        ...hydrated,
        toasts: appendToasts(hydrated.toasts, [
          createToast(action.toastMessage, 'success'),
        ]),
      };
    }

    case 'SYNC_WORLD_BOURSE': {
      // Mega-audit Tier 3 (E5/E8, RED-10): a world-bourse payload is
      // network input, not truth — prices pass the same PRICE_BANDS
      // clamp as hydrate and the inflation index is recomputed from
      // the cleaned prices, never taken from the payload.
      const cleanedBoursePrices = sanitizePricesOnHydrate(action.prices, 2);
      return {
        ...state,
        prices: cleanedBoursePrices,
        previousPrices: action.previousPrices
          ? sanitizePricesOnHydrate(action.previousPrices, 2)
          : state.previousPrices,
        inflationIndex: computeInflationIndex(cleanedBoursePrices),
        ...(action.tickerMessage ? { tickerMessage: action.tickerMessage } : {}),
      };
    }

    case 'CLAIM_THEME_PACKAGE': {
      // Graphics Round 3: the Skins Store claim. Records ownership only —
      // never activates anything. While TESTING_FREE the charge is 0 (the
      // store labels the receipt «مجاني — فترة التجربة»); the post-testing
      // payment hook belongs here, before claimPackage runs.
      // V3.380: never silent — proven by execution, claim success,
      // already-owned and unknown package all returned identical
      // toasts. Refusals name the binding reason and are never
      // deduped away; success is announced. Nothing is charged or
      // changed on a refusal.
      if (!isPackageId(action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('الحزمة دي مش معروفة — مفيش حاجة اتغيرت ولا اتخصم حاجة', 'warning', undefined, 'package-refusal'),
        ]) };
      }
      const pkgName = THEME_PACKAGES[action.packageId].nameAr;
      if (isPackageOwned(state.visualSelection, action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`${pkgName} عندك أصلًا — مفيش خصم جديد`, 'info', undefined, 'package-refusal'),
        ]) };
      }
      const next = claimPackage(state.visualSelection, action.packageId);
      return {
        ...state,
        visualSelection: next,
        toasts: appendToasts(state.toasts, [
          createToast(`استلمت ${pkgName} وبقت عندك — فعّلها وقت ما تحب`, 'success', undefined, 'action-success'),
        ]),
      };
    }

    case 'SET_VISUAL_PACKAGE': {
      // Presentation only: swaps the kingdom's theme package. Applying a
      // whole package clears per-building overrides (a clean full apply).
      // Round 3 guard: only OWNED packages can be activated (base always is).
      // V3.380: never silent — unknown, unowned, already-active and
      // success all answered nothing before this fix.
      if (!isPackageId(action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('الحزمة دي مش معروفة — مفيش حاجة اتغيرت ولا اتخصم حاجة', 'warning', undefined, 'package-refusal'),
        ]) };
      }
      const pkgName = THEME_PACKAGES[action.packageId].nameAr;
      const fullLimit = action.packageId === 'pharaonic' ? ' — خمسة مباني بس' : '';
      if (!canActivatePackage(state.visualSelection, action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`${pkgName} لسه مش عندك — استلمها الأول وبعدين فعّلها`, 'warning', undefined, 'package-refusal'),
        ]) };
      }
      const hadOverrides = Object.keys(state.visualSelection.overrides).length > 0;
      if (state.visualSelection.packageId === action.packageId && !hadOverrides) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`${pkgName} شغالة أصلًا كاملة${fullLimit}`, 'info', undefined, 'package-refusal'),
        ]) };
      }
      const next: VisualSelection = {
        packageId: action.packageId,
        overrides: {},
        ownedPackages: state.visualSelection.ownedPackages,
      };
      return {
        ...state,
        visualSelection: next,
        toasts: appendToasts(state.toasts, [
          createToast(
            hadOverrides
              ? `اتفعّلت ${pkgName} كاملة${fullLimit} واتشالت تبديلات المباني المنفردة`
              : `اتفعّلت ${pkgName} كاملة${fullLimit}`,
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'SET_BUILDING_VARIANT': {
      // Presentation only: per-building variant override.
      // Round 3 guard: only variants from OWNED packages can be swapped in.
      // V3.380: never silent — unknown, unowned, already-showing and
      // success all answered nothing before this fix.
      if (!isPackageId(action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('الحزمة دي مش معروفة — مفيش حاجة اتغيرت ولا اتخصم حاجة', 'warning', undefined, 'package-refusal'),
        ]) };
      }
      const pkgName = THEME_PACKAGES[action.packageId].nameAr;
      const themeName = STRINGS.themes[action.themeId]?.name ?? 'المبنى';
      if (!canSetBuildingVariant(state.visualSelection, action.packageId)) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`${pkgName} لسه مش عندك — استلمها الأول وبعدين بدّل شكل ${themeName}`, 'warning', undefined, 'package-refusal'),
        ]) };
      }
      const currentOverride = state.visualSelection.overrides[action.themeId];
      const alreadyShowing =
        currentOverride === action.packageId ||
        (currentOverride === undefined &&
          action.packageId === state.visualSelection.packageId);
      if (alreadyShowing) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`شكل ${themeName} من ${pkgName} شغال أصلًا`, 'info', undefined, 'package-refusal'),
        ]) };
      }
      const overrides = { ...state.visualSelection.overrides };
      if (action.packageId === state.visualSelection.packageId) {
        delete overrides[action.themeId];
      } else {
        overrides[action.themeId] = action.packageId;
      }
      return {
        ...state,
        visualSelection: {
          packageId: state.visualSelection.packageId,
          overrides,
          ownedPackages: state.visualSelection.ownedPackages,
        },
        toasts: appendToasts(state.toasts, [
          createToast(
            action.packageId === state.visualSelection.packageId
              ? `رجع شكل ${themeName} لحزمة المملكة الشغالة (${pkgName})`
              : `بقى شكل ${themeName} من ${pkgName}`,
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'SET_PASTURE_ANIMAL': {
      // Chain Step 3, element 0: herd conversion. V3.382: never
      // silent — proven by execution, 5 attempts (invalid animal,
      // wrong cube, not owned, not a pasture, same herd, and the
      // successful conversion itself) all returned identical
      // toasts. Every refusal names its binding reason and is
      // never deduped away; success is announced. Refusals change
      // nothing and charge nothing.
      const refusePasture = (message: string) => ({
        ...state,
        toasts: appendToasts(state.toasts, [
          createToast(message, 'warning', undefined, 'project-refusal'),
        ]),
      });
      if (action.animal !== 'sheep' && action.animal !== 'cattle') {
        return refusePasture('المرعى بيتربى فيه غنم أو بقر بس — اختر واحد منهم');
      }
      const idx = state.cubes.findIndex((c) => c.id === action.cubeId);
      if (idx < 0) return refusePasture('الأرض دي مش موجودة في مملكتك — اختر مرعى من أرضك');
      const cube = state.cubes[idx];
      if (cube.owner !== 'player') {
        return refusePasture('الأرض دي مش بتاعتك — تحويل القطيع بيحصل في\nمراعي مملكتك بس');
      }
      if (cube.themeId !== 'pasture' && cube.secondThemeId !== 'pasture') {
        return refusePasture('المبنى ده مش مرعى — تحويل القطيع بيحصل في المرعى بس');
      }
      if ((cube.pastureAnimal ?? 'sheep') === action.animal) {
        return refusePasture(
          action.animal === 'sheep'
            ? 'المرعى ده بيربي غنم أصلًا — مفيش تحويل مطلوب'
            : 'المرعى ده بيربي بقر أصلًا — مفيش تحويل مطلوب'
        );
      }
      // The old herd leaves: both slots' in-flight progress restarts from
      // zero. That lost progress IS the conversion's cost — no gold price
      // is invented for a herd swap.
      const nextCubes = state.cubes.slice();
      nextCubes[idx] = {
        ...cube,
        pastureAnimal: action.animal,
        progress: 0,
        secondProgress: 0,
      };
      return {
        ...state,
        cubes: nextCubes,
        toasts: appendToasts(state.toasts, [
          createToast(
            action.animal === 'sheep'
              ? 'اتحوّل المرعى لتربية الغنم — القطيع الجديد بيبدأ من الأول'
              : 'اتحوّل المرعى لتربية البقر — القطيع الجديد بيبدأ من الأول',
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'CLOSE_PRIVATE_PROJECT': {
      // Chain Step 3, element 2 (M4/M5): the owner asks to close his
      // business (plan element 3, closure (c)). The king closes it —
      // the same effects as the wage rule (theme gone, ads gone, fax,
      // owner memory) plus the closure sale: the stock is sold at
      // wholesale, the unpaid wages are paid first, the remainder
      // stays with the owner. V3.382: never silent — proven by
      // execution, 4 guard attempts (wrong cube, not owned, no
      // private owner, house theme) all returned identical
      // toasts. Every refusal names its binding reason and is
      // never deduped away; refusals change and charge nothing.
      const refuseClose = (message: string) => ({
        ...state,
        toasts: appendToasts(state.toasts, [
          createToast(message, 'warning', undefined, 'project-refusal'),
        ]),
      });
      const idx = state.cubes.findIndex((c) => c.id === action.cubeId);
      if (idx < 0) return refuseClose('الأرض دي مش موجودة في مملكتك — اختر مشروع من أرضك');
      const cube = state.cubes[idx];
      if (cube.owner !== 'player') {
        return refuseClose('الأرض دي مش بتاعتك — إغلاق المشروع بيحصل في مملكتك بس');
      }
      if (typeof cube.privateOwnerId !== 'number') {
        return refuseClose('المبنى ده مش مشروع خاص لمواطن — مفيش مشروع يتقفل هنا');
      }
      if (!cube.themeId || cube.themeId === 'house') {
        return refuseClose('ده بيت سكني مش مشروع — البيوت مبتتقفلش كمشاريع');
      }
      // V3.2278: the seat is the وكيل, not the sole
      // owner — a live share record means co-heirs own
      // this business, so a manual close would erase
      // their project and pay the stock remainder to
      // the manager alone. Refused by name, like
      // demolish/pledge/build over an estate plot.
      if ((state.assetShares ?? []).some(
        (r) => r.cubeId === cube.id)) {
        return refuseClose(
          'ما اتقفلش — ده مشروع تركة ورثة بأنصبة،\nوالوكيل ما بيتصرفش لوحده.'
        );
      }
      const ownerId = cube.privateOwnerId;
      const owner = state.citizens.find((c) => c.id === ownerId);
      const debts = state.privateAds
        .filter(
          (a) =>
            a.cubeId === cube.id &&
            (a.unpaidWage ?? 0) > 0 &&
            typeof a.unpaidWorkerId === 'number'
        )
        .map((a) => ({
          workerId: a.unpaidWorkerId as number,
          amount: a.unpaidWage as number,
        }));
      const sale = sellClosedBusinessStock({
        cubeId: cube.id,
        ownerId,
        chains: state.chains,
        warehouse: state.warehouse,
        cubes: state.cubes,
        prices: state.prices,
        gold: {
          gold: state.gold,
          treasurySilver: state.treasurySilver,
          citizenWealth: state.citizenWealth,
          palaceOfPeople: state.palaceOfPeople,
          peoplesBank: state.peoplesBank,
          ledger: state.ledger,
          day: state.day,
          citizens: state.citizens,
        },
        debts,
      });
      const nextCubes = state.cubes.slice();
      nextCubes[idx] = addToPrivateBooks(
        {
          ...cube,
          themeId: null,
          secondThemeId: null,
          progress: 0,
          secondProgress: 0,
          shortage: null,
          secondShortage: null,
          privateIntendedTheme: null,
          privateNoSaleMonths: 0,
          degraded: false,
        },
        sale.saleTotal > 0 ? { sales: sale.saleTotal } : {}
      );
      const nextCitizens = sale.gold.citizens ?? state.citizens;
      const ownerAfterSale =
        nextCitizens.find((c) => c.id === ownerId) ?? owner;
      const citizensAfter = ownerAfterSale
        ? nextCitizens.map((c) =>
            c.id === ownerId
              ? addCitizenMemory(ownerAfterSale, {
                  month: state.totalMonths,
                  kind: 'job_lost',
                  cubeId: cube.id,
                  amount: null,
                })
              : c
          )
        : nextCitizens;
      return {
        ...state,
        cubes: nextCubes,
        chains: sale.chains,
        warehouse: sale.warehouse,
        gold: sale.gold.gold,
        treasurySilver: sale.gold.treasurySilver ?? state.treasurySilver,
        citizenWealth: sale.gold.citizenWealth,
        palaceOfPeople: sale.gold.palaceOfPeople,
        peoplesBank: sale.gold.peoplesBank,
        ledger: sale.gold.ledger,
        citizens: citizensAfter,
        privateAds: state.privateAds.filter((a) => a.cubeId !== cube.id),
        officeFaxes: appendOrMergeFaxes(
          state.officeFaxes,
          [
            {
              id: `closure-owner-${state.totalMonths}-${cube.id}`,
              month: state.totalMonths,
              office: 'labor',
              textAr: `أُغلق مشروع ${owner?.name ?? 'مواطن'} بطلب المالك — بيعت بضاعته\nبسعر الجملة (${sale.saleTotal} ذهب) وسُددت أجوره المتأخرة أولاً (${sale.debtsPaid}\nذهب)`,
              status: 'unread',
            },
          ],
          false
        ),
        toasts: appendToasts(state.toasts, [
          createToast(
            `أُغلق مشروع ${owner?.name ?? 'مواطن'} بطلب المالك`,
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'SET_BORDER_OPEN': {
      if (state.borderOpen === action.open) {
        // V3.387: same-state border tap answers by name.
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(
              action.open
                ? 'الحدود مفتوحة أصلًا لتأشيرات السفر — مفيش تغيير.'
                : 'الحدود مقفولة أصلًا أمام تأشيرات السفر الجديدة — مفيش تغيير.',
              'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      return {
        ...state,
        borderOpen: action.open,
        toasts: appendToasts(state.toasts, [
          createToast(
            action.open
              ? 'تم فتح حدود المملكة لتأشيرات السفر'
              : 'تم إغلاق حدود المملكة أمام تأشيرات السفر الجديدة',
            'info'
          ),
        ]),
      };
    }

    case 'RESERVE_MARKET_LISTING': {
      if (marketReceiptAlreadyApplied(state, action.receiptId)) return state;
      const qty = cleanStock(action.qty);
      if (qty <= 0) return state;
      const cur = Math.max(0, state.warehouse[action.resource] ?? 0);
      const deducted = Math.min(cur, qty);
      if (deducted <= 0) return state;
      return {
        ...state,
        warehouse: {
          ...state.warehouse,
          [action.resource]: cur - deducted,
        },
        // Tier 3 (E5): the deduction is recorded as ESCROW — the only
        // balance RETURN_MARKET_STOCK may ever pay back from.
        reservedByResource: {
          ...state.reservedByResource,
          [action.resource]:
            (state.reservedByResource[action.resource] ?? 0) + deducted,
        },
        appliedMarketReceiptIds: withMarketReceiptApplied(state, action.receiptId),
        toasts: appendToasts(state.toasts, [
          createToast(
            `تم عرض ${unitsObjectCountAr(deducted)} ${STRINGS.resources[action.resource]} في السوق العالمي`,
            'success'
          ),
        ]),
        pendingAudioCue: makeCue('trade'),
      };
    }

    case 'RETURN_MARKET_STOCK': {
      // Mega-audit Tier 3 (E5, RED-03 Critical): the return used to
      // credit the payload quantity with NO local proof — the audit
      // conjured 100,000 fish from nothing. A return may now release
      // at most what this kingdom's own escrow actually holds for
      // that resource (recorded by RESERVE_MARKET_LISTING).
      if (marketReceiptAlreadyApplied(state, action.receiptId)) return state;
      const qty = cleanStock(action.qty);
      if (qty <= 0) return state;
      const escrow = state.reservedByResource[action.resource] ?? 0;
      const returned = Math.min(qty, escrow);
      if (returned <= 0) return state;
      return {
        ...state,
        warehouse: {
          ...state.warehouse,
          [action.resource]:
            (state.warehouse[action.resource] ?? 0) + returned,
        },
        reservedByResource: {
          ...state.reservedByResource,
          [action.resource]: escrow - returned,
        },
        appliedMarketReceiptIds: withMarketReceiptApplied(state, action.receiptId),
        ...(action.toastMessage
          ? {
              toasts: appendToasts(state.toasts, [
                createToast(action.toastMessage, 'info'),
              ]),
            }
          : {}),
      };
    }

    case 'APPLY_MARKET_PURCHASE': {
      if (marketReceiptAlreadyApplied(state, action.receiptId)) return state;
      const qty = cleanStock(action.qty);
      const costSilver = cleanAmount(
        action.buyerPaysSilver ?? (action.buyerPays ?? 0) * SILVER_PER_GOLD
      );
      if (qty <= 0) return state;
      // Mega-audit Tier 3 (E5, RED-03): a purchase payload must pay
      // real gold. buyerPays = 0 used to grant the full quantity free,
      // and a cost above the treasury was silently forgiven down to 0
      // by Math.max(0, gold - cost) while the goods still arrived.
      // Now: no payment or an unpayable price rejects the purchase.
      const walletPaid =
        typeof action.receiptId === 'string' && action.receiptId.length > 0;
      if (
        costSilver <= 0 ||
        (!walletPaid &&
          costSilver > state.gold * SILVER_PER_GOLD + (state.treasurySilver ?? 0))
      ) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const purse = walletPaid
        ? { gold: state.gold, silver: state.treasurySilver ?? 0 }
        : purseAdd(
            { gold: state.gold, silver: state.treasurySilver ?? 0 },
            -costSilver
          );
      const nextLedger = appendLedger(
        state.ledger,
        state.day,
        'trade',
        -costSilver / SILVER_PER_GOLD,
        `شراء ${STRINGS.resources[action.resource]} من ${action.sellerNameAr}`
      );
      return evaluateObjectivesAndProgression({
        ...state,
        gold: purse.gold,
        treasurySilver: purse.silver,
        warehouse: {
          ...state.warehouse,
          [action.resource]: Math.min(
            MAX_WAREHOUSE_STOCK,
            (state.warehouse[action.resource] ?? 0) + qty
          ),
        },
        ledger: nextLedger,
        appliedMarketReceiptIds: withMarketReceiptApplied(state, action.receiptId),
        toasts: appendToasts(state.toasts, [
          createToast(
            `تم شراء ${unitsObjectCountAr(qty)} ${STRINGS.resources[action.resource]} مقابل ${formatSilverAr(costSilver)}`,
            'success'
          ),
        ]),
        pendingAudioCue: makeCue('trade'),
      });
    }

    case 'APPLY_MARKET_WALLET_DEPOSIT': {
      if (marketReceiptAlreadyApplied(state, action.receiptId)) return state;
      const amountSilver = cleanAmount(action.amountSilver);
      if (amountSilver <= 0) return state;
      if (
        amountSilver >
        state.gold * SILVER_PER_GOLD + (state.treasurySilver ?? 0)
      ) {
        return {
          ...state,
          toasts: appendToasts(state.toasts, [
            createToast(STRINGS.toasts.notEnoughGold, 'warning', undefined, 'action-refusal'),
          ]),
          pendingAudioCue: makeCue('error'),
        };
      }
      const purse = purseAdd(
        { gold: state.gold, silver: state.treasurySilver ?? 0 },
        -amountSilver
      );
      return {
        ...state,
        gold: purse.gold,
        treasurySilver: purse.silver,
        appliedMarketReceiptIds: withMarketReceiptApplied(state, action.receiptId),
      };
    }

    // V3.400: collect successes are action-success — proven by
    // execution, a second identical market/embassy collect moved
    // the gold but merged into the standing identical toast and
    // read as silence. Amounts already named; kind stops merging.
    case 'COLLECT_MARKET_CLAIMS': {
      if (marketReceiptAlreadyApplied(state, action.receiptId)) return state;
      // Tier 3 (E5, RED-03): the amount is cleaned (NaN used to sail
      // past `amount <= 0` and poison the treasury) and capped at the
      // same per-write bound the Firestore rules enforce; the claim
      // timestamp must be finite — a NaN timestamp defeated the
      // monotonic replay guard and then poisoned it for every later
      // legitimate claim.
      const amountSilver = Math.min(
        MAX_CLOUD_CLAIM_PER_COLLECT * SILVER_PER_GOLD,
        cleanAmount(
          action.collectedSilver ??
            (action.collectedGold ?? 0) * SILVER_PER_GOLD
        )
      );
      if (amountSilver <= 0) return state;
      if (
        typeof action.claimUpdatedAt !== 'number' ||
        !Number.isFinite(action.claimUpdatedAt) ||
        // V3.476: a forged future stamp must not poison the guard.
        action.claimUpdatedAt > Date.now() + CLAIM_CLOCK_SKEW_MS
      ) {
        return state;
      }
      if (
        !action.receiptId &&
        state.lastMarketClaimAt !== undefined &&
        action.claimUpdatedAt <= state.lastMarketClaimAt
      ) {
        return state;
      }
      const purse = purseAdd(
        { gold: state.gold, silver: state.treasurySilver ?? 0 },
        amountSilver
      );
      const nextLedger = appendLedger(
        state.ledger,
        state.day,
        'trade',
        amountSilver / SILVER_PER_GOLD,
        'مبيعات السوق العالمي'
      );
      return evaluateObjectivesAndProgression({
        ...state,
        gold: purse.gold,
        treasurySilver: purse.silver,
        ledger: nextLedger,
        appliedMarketReceiptIds: withMarketReceiptApplied(state, action.receiptId),
        lastMarketClaimAt: Math.max(
          state.lastMarketClaimAt ?? 0,
          action.claimUpdatedAt
        ),
        toasts: appendToasts(state.toasts, [
          createToast(`تم تحصيل ${formatSilverAr(amountSilver)} من مبيعات السوق العالمي`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('reward'),
      });
    }

    case 'SETTLE_CITIZEN_MARKET_IMPORT': {
      const pays = Math.max(0, Math.floor(action.buyerPaysSilver ?? action.buyerPays ?? 0));
      if (pays <= 0) return state;
      const settledPalace = settleOnlineCitizenImport(state.palaceOfPeople, pays);
      return {
        ...state,
        palaceOfPeople: settledPalace,
        lastImportedFoodUnits: Math.max(
          0,
          (state.lastImportedFoodUnits ?? 0) - Math.max(0, Math.floor(action.boughtQty))
        ),
      };
    }

    case 'SET_EMBASSY_PLOTS': {
      // Tier 3 (E5): embassy plots are network-origin state — they go
      // through the same sanitizer hydrate uses (real cubes only, no
      // palace/camp collisions, deduped) instead of being installed
      // verbatim.
      return {
        ...state,
        embassyPlots: sanitizeEmbassyPlotsOnHydrate(
          action.plots,
          state.cubes,
          state.camp?.cubeId ?? null
        ),
      };
    }

    case 'APPLY_EMBASSY_FEE_PAYMENT': {
      const amount = Math.max(0, Math.floor(action.amount));
      if (amount <= 0) return state;
      const paid = Math.min(state.gold, amount);
      const nextLedger =
        paid > 0
          ? appendLedger(state.ledger, state.day, 'trade', -paid, 'رسوم السفارات الشهرية')
          : state.ledger;
      return {
        ...state,
        gold: Math.max(0, state.gold - paid),
        ledger: nextLedger,
        ...(action.toastMessage
          ? {
              toasts: appendToasts(state.toasts, [
                createToast(action.toastMessage, 'info'),
              ]),
            }
          : {}),
      };
    }

    case 'APPLY_EMBASSY_PRICE_SETTLEMENT': {
      const amount = Math.max(0, Math.floor(action.amount));
      if (amount <= 0) return state;
      const paid = Math.min(state.gold, amount);
      const nextLedger =
        paid > 0
          ? appendLedger(state.ledger, state.day, 'trade', -paid, 'مقابل تخصيص واستضافة سفارة')
          : state.ledger;
      return {
        ...state,
        gold: Math.max(0, state.gold - paid),
        ledger: nextLedger,
        ...(action.toastMessage
          ? {
              toasts: appendToasts(state.toasts, [
                createToast(action.toastMessage, 'info'),
              ]),
            }
          : {}),
      };
    }

    case 'COLLECT_EMBASSY_PAYMENTS': {
      // Tier 3 (E5, RED-03): same cleaning as market claims — finite
      // capped amount, finite monotonic timestamp.
      const amount = Math.min(
        MAX_CLOUD_CLAIM_PER_COLLECT,
        cleanAmount(action.collectedGold)
      );
      if (amount <= 0) return state;
      if (
        typeof action.claimUpdatedAt !== 'number' ||
        !Number.isFinite(action.claimUpdatedAt) ||
        // V3.476: a forged future stamp must not poison the guard.
        action.claimUpdatedAt > Date.now() + CLAIM_CLOCK_SKEW_MS
      ) {
        return state;
      }
      if (
        state.lastEmbassyPaymentAt !== undefined &&
        action.claimUpdatedAt <= state.lastEmbassyPaymentAt
      ) {
        return state;
      }
      const nextLedger = appendLedger(
        state.ledger,
        state.day,
        'trade',
        amount,
        'عائد استضافة سفارة'
      );
      return evaluateObjectivesAndProgression({
        ...state,
        gold: state.gold + amount,
        ledger: nextLedger,
        lastEmbassyPaymentAt: action.claimUpdatedAt,
        toasts: appendToasts(state.toasts, [
          createToast(`تم تحصيل ${amount} ذهب من عائد استضافة السفارات`, 'success', undefined, 'action-success'),
        ]),
        pendingAudioCue: makeCue('reward'),
      });
    }

    case 'APPLY_VISA_DEPARTURE': {
      const dep = applyVisaDepartureLocally(
        state,
        action.citizenId,
        state.totalMonths
      );
      if (!dep) return state;
      const rec: VisaGrantRecord = {
        id: action.visaId,
        month: state.totalMonths,
        direction: 'out',
        citizenName: dep.citizenName,
        toUid: action.toUid,
        toKingdomNameAr: action.toKingdomNameAr,
      };
      const prevHist = state.visaHistory ?? [];
      const nextHist = [...prevHist, rec].slice(-40);
      return {
        ...dep.nextState,
        visaHistory: nextHist,
      };
    }

    case 'APPLY_VISA_ARRIVALS': {
      if (action.arrivals.length === 0) return state;
      const prevHist = state.visaHistory ?? [];
      const seenIds = new Set(prevHist.map((h) => h.id));
      // Tier 3 (E1): one action admits at most a bounded batch (the
      // net layer fetches at most 25 grants per delivery) — a flood
      // payload cannot stampede the camp in a single dispatch.
      const fresh = action.arrivals
        .filter((a) => !seenIds.has(a.visaId))
        .slice(0, MAX_VISA_ARRIVALS_PER_ACTION);
      if (fresh.length === 0) return state;

      const arr = applyVisaArrivalsLocally(
        state,
        fresh.map((f) => f.snapshot),
        state.totalMonths
      );
      const newRecs: VisaGrantRecord[] = fresh.map((f) => ({
        id: f.visaId,
        month: state.totalMonths,
        direction: 'in',
        citizenName: f.snapshot.name,
        toUid: f.fromUid,
        toKingdomNameAr: f.fromKingdomNameAr,
      }));
      return {
        ...arr.nextState,
        visaHistory: [...prevHist, ...newRecs].slice(-40),
        toasts: appendToasts(arr.nextState.toasts, [
          createToast(
            `وصل ${travelersCountAr(arr.addedCount)} بتأشيرة إلى مملكتك`,
            'success'
          ),
        ]),
      };
    }

    case 'PRAYER_CITIZEN_COMPLETED': {
      const session = state.activePrayer;
      if (!session || session.logged || session.id !== action.sessionId) {
        return state;
      }
      const attendee = session.attendees.find(
        (a) => a.citizenId === action.citizenId
      );
      if (!attendee || session.completedCitizenIds.includes(action.citizenId)) {
        return state;
      }

      const completionMin = totalGameMinutes(state.clock);
      const targetUntil = completionMin + PRAYER_BUFF_DURATION_MINUTES;
      const nextCitizens = state.citizens.map((c) => {
        if (c.id !== action.citizenId) return c;
        const withMemory = addCitizenMemory(
          {
            ...c,
            prayerBuffUntil: Math.max(c.prayerBuffUntil ?? 0, targetUntil),
          },
          {
            month: state.totalMonths,
            kind: 'prayer_attended',
            cubeId: attendee.mosqueCubeId,
            amount: null,
          }
        );
        // V3.508: stored mood cache refreshes at once (was monthly
        // only — Instinct saw memory +1, mood literally unchanged).
        return {
          ...withMemory,
          mood: computeCitizenMood(withMemory, state.totalMonths),
        };
      });

      const nextCompleted = [...session.completedCitizenIds, action.citizenId];
      if (nextCompleted.length >= session.attendees.length) {
        return {
          ...state,
          citizens: nextCitizens,
          prayerLog: appendPrayerLog(state.prayerLog, {
            day: session.day,
            key: session.key,
            attendance: nextCompleted.length,
          }),
          activePrayer: null,
        };
      }

      return {
        ...state,
        citizens: nextCitizens,
        activePrayer: {
          ...session,
          completedCitizenIds: nextCompleted,
        },
      };
    }

    case 'CLEAR_PRAYER_BANNER': {
      if (!state.prayerBanner) return state;
      return { ...state, prayerBanner: null };
    }

    case 'DISMISS_TOAST': {
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.id),
      };
    }

    case 'CLEAR_LEVEL2_NOTICE': {
      return { ...state, level2UnlockedNotice: false };
    }

    // Decision 136 «فحص»: the claim-check beside the «إشعارات» grant
    // notice. Verifies entitlement against the REAL record: grants
    // immediately if the automatic path missed the player, reports
    // 'already_received' («تم الاستلام») if credited, 'not_entitled'
    // at level 1. The outcome rides the transient check-result field
    // for the panel to display; balances move only on 'granted'.
    case 'CHECK_LEVEL2_GRANT': {
      const { state: next, result } = creditLevel2Grant(state, 'check');
      return { ...next, level2GrantCheckResult: result };
    }

    // Admin console / promo (2026-12-06, katib 9b): a RECORDED grant
    // claimed from its Firestore doc. Replay-guarded by claimedGrantIds:
    // the same grant id can never apply twice. Gold/resources/skin land
    // through applyRecordedGrant (explicit 'gift' ledger entry); a PRO
    // reward records its lapse instant in promoProExpiresAt (the App
    // layer folds it into the isProTier seam's proActive flag).
    case 'APPLY_RECORDED_GRANT': {
      const grant = action.grant;
      if (!grant || typeof grant.id !== 'string' || !grant.id) return state;
      if ((state.claimedGrantIds ?? []).includes(grant.id)) return state;
      const now =
        typeof action.now === 'number' && Number.isFinite(action.now)
          ? action.now
          : 0;
      const applied = applyRecordedGrant(
        {
          gold: state.gold,
          warehouse: state.warehouse,
          ledger: state.ledger,
          day: state.day,
          ownedPackages: state.visualSelection.ownedPackages,
          citizens: state.citizens.length,
          diamondCredit: state.adminDiamondCredit ?? 0,
        },
        grant,
        now
      );
      const nextSkinGrants = [...(state.promoSkinGrants ?? [])];
      if (
        (grant.reward.kind === 'skin' || grant.reward.kind === 'skin_bundle') &&
        grant.reward.packageId
      ) {
        nextSkinGrants.push({
          packageId: grant.reward.packageId,
          expiresAt: applied.expiresAt,
        });
      }
      return {
        ...state,
        gold: applied.slice.gold,
        warehouse: applied.slice.warehouse as typeof state.warehouse,
        ledger: applied.slice.ledger,
        visualSelection: {
          ...state.visualSelection,
          ownedPackages: applied.slice.ownedPackages,
        },
        claimedGrantIds: [...(state.claimedGrantIds ?? []), grant.id],
        adminDiamondCredit: applied.slice.diamondCredit,
        promoProExpiresAt:
          grant.reward.kind === 'pro'
            ? applied.expiresAt === null
              ? state.promoProExpiresAt
              : Math.max(applied.expiresAt, state.promoProExpiresAt ?? 0)
            : state.promoProExpiresAt,
        // Permanent PRO is its own flag: expiresAt=null alone read as
        // "no PRO" on the player side (false-activation defect).
        promoProPermanent:
          grant.reward.kind === 'pro'
            ? applied.expiresAt === null
              ? true
              : state.promoProPermanent
            : state.promoProPermanent,
        promoSkinGrants: nextSkinGrants,
        toasts: appendToasts(state.toasts, [
          createToast(applied.labelAr, 'success'),
        ]),
      };
    }

    // Developer revocation of grant/code-delivered PRO (permanent
    // included), driven by adminSubscriptions.promoProRevokedAt via
    // the own-subscription listener. Each revocation timestamp applies
    // ONCE: a grant claimed after it re-activates PRO and the same
    // stale timestamp must never revoke that later grant.
    case 'REVOKE_PROMO_PRO': {
      const revokedAt = action.revokedAt;
      if (typeof revokedAt !== 'number' || !Number.isFinite(revokedAt) || revokedAt <= 0) return state;
      if (revokedAt <= (state.promoProRevokedAppliedAt ?? 0)) return state;
      return {
        ...state,
        promoProPermanent: false,
        promoProExpiresAt: null,
        promoProRevokedAppliedAt: revokedAt,
      };
    }

    // Temporary promo grants lapse honestly: an expired temp skin loses
    // ownership (falling back to base if it was the applied package) and
    // an expired promo PRO clears its lapse field. Permanent grants
    // (expiresAt null) never lapse.
    case 'EXPIRE_TEMP_GRANTS': {
      const now = action.now;
      if (typeof now !== 'number' || !Number.isFinite(now)) return state;
      const grants = state.promoSkinGrants ?? [];
      const expired = grants.filter(
        (g) => g.expiresAt !== null && now >= g.expiresAt
      );
      const proExpired =
        state.promoProExpiresAt !== undefined &&
        state.promoProExpiresAt !== null &&
        now >= state.promoProExpiresAt;
      if (expired.length === 0 && !proExpired) return state;
      const expiredIds = new Set(expired.map((g) => g.packageId));
      const kept = grants.filter(
        (g) => g.expiresAt === null || now < g.expiresAt
      );
      // A package stays owned if any non-expired grant (or a permanent
      // record) still covers it.
      const stillOwned = new Set(kept.map((g) => g.packageId));
      const ownedPackages = state.visualSelection.ownedPackages.filter(
        (p) => p === 'base' || !expiredIds.has(p) || stillOwned.has(p)
      );
      return {
        ...state,
        visualSelection: {
          ...state.visualSelection,
          ownedPackages,
          packageId: ownedPackages.includes(state.visualSelection.packageId)
            ? state.visualSelection.packageId
            : 'base',
        },
        promoSkinGrants: kept,
        promoProExpiresAt: proExpired ? null : state.promoProExpiresAt,
      };
    }

    case 'CLEAR_LEVEL2_COMPLETED_NOTICE': {
      return { ...state, level2CompletedNotice: false };
    }

    case 'CHOOSE_PERSONAL_GOAL': {
      const pg = state.personalGoal ?? createPersonalGoalState();
      // V3.381: never silent — a ready reward blocks choosing by name.
      if (pg.readyClaim) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`جائزة هدفك الشخصي جاهزة (${pg.chosen?.labelAr ?? 'هدفك الحالي'}) —\nاستلمها الأول وبعدين اختر هدفك التالي`, 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      const choice = personalGoalChoices(state).find(
        (c) => c.category === action.category
      );
      if (!choice) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('الهدف ده مش من اختيارات مستواك الحالي — اختر\nمن الأهداف المعروضة قدامك', 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      return {
        ...state,
        personalGoal: {
          ...pg,
          chosen: choice,
          deferred: false,
          chosenMonth: state.totalMonths,
          interests: {
            ...pg.interests,
            [choice.category]: Math.min(10, (pg.interests?.[choice.category] ?? 0) + 2),
          },
        },
        toasts: appendToasts(state.toasts, [
          createToast(`هدفك الشخصي للمستوى ${pg.level} :\n${choice.labelAr} — اختياري، ويمكنك تغييره أو تأجيله في أي\nوقت`, 'success', undefined, 'action-success'),
        ]),
      };
    }

    case 'DEFER_PERSONAL_GOAL': {
      const pg = state.personalGoal ?? createPersonalGoalState();
      // V3.381: never silent — a ready reward is never lost by
      // deferring, and the refusal says so; deferring itself is
      // announced; deferring twice answers instead of silence.
      if (pg.readyClaim) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`جائزة هدفك الشخصي جاهزة (${pg.chosen?.labelAr ?? 'هدفك الحالي'}) —\nاستلمها الأول، التأجيل مش هيضيّعها`, 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      if (!pg.chosen && pg.deferred) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('هدفك الشخصي مؤجل أصلًا — العب بحرية واختر هدف\nوقت ما تحب', 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      return {
        ...state,
        personalGoal: {
          ...pg,
          chosen: null,
          deferred: true,
          interests: pg.chosen
            ? {
                ...pg.interests,
                [pg.chosen.category]: Math.max(-10, (pg.interests?.[pg.chosen.category] ?? 0) - 1),
              }
            : pg.interests,
        },
        toasts: appendToasts(state.toasts, [
          createToast(
            pg.chosen
              ? `أجّلت هدفك الشخصي (${pg.chosen.labelAr}) — العب بحرية واختر هدف\nتاني وقت ما تحب`
              : 'أجّلت اختيار هدف شخصي — العب بحرية واختر هدف\nوقت ما تحب',
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'CLAIM_GOAL_REWARD':
      // Payment itself runs in the open-goals post-pass below
      // as a game grant with no treasury deduction; this only
      // marks the press.
      return { ...state, openGoals: sanitizeOpenGoalsOnHydrate(state.openGoals) };

    case 'CLAIM_PERSONAL_GOAL_REWARD': {
      const pg = state.personalGoal ?? createPersonalGoalState();
      // V3.381: never silent — no goal / not-yet-ready refuse by name
      // with the real current progress; nothing is granted or lost.
      if (!pg.chosen) {
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast('مفيش هدف شخصي مختار دلوقتي — اختر هدف الأول\nوبعدين استلم جائزته لما يكمل', 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      if (!pg.readyClaim) {
        const current = personalGoalMetric(state, pg.chosen.category);
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(`هدفك الشخصي لسه مكملش (${pg.chosen.labelAr}) —\n${personalGoalProgressAr(pg.chosen.category, current, pg.chosen.target)} ،\nكمّل وبعدين استلم الجائزة`, 'warning', undefined, 'personal-goal-refusal'),
        ]) };
      }
      const xpGain = pg.chosen.xp ?? personalGoalXp(pg.chosen);
      const granted = grantGoalXp(pg, xpGain, state.level);
      return {
        ...state,
        level: granted.pg.level >= 2 ? 2 : state.level,
        personalGoal: {
          ...granted.pg,
          chosen: null,
          deferred: false,
          readyClaim: false,
          history: [...pg.history, pg.chosen.category].slice(-24),
          completed: pg.completed + 1,
          interests: {
            ...pg.interests,
            [pg.chosen.category]: Math.min(10, (pg.interests?.[pg.chosen.category] ?? 0) + 3),
          },
        },
        toasts: appendToasts(state.toasts, [
          createToast(
            granted.levelsGained > 0
              ? `استلمت جائزة هدفك الشخصي: ${pg.chosen.labelAr} — +${xpGain} خبرة وفتح\nالمستوى ${granted.pg.level} ، اختر هدفك التالي أو العب بحرية`
              : `استلمت جائزة هدفك الشخصي: ${pg.chosen.labelAr} — +${xpGain} خبرة نحو\nالمستوى ${granted.pg.level + 1} ، اختر هدفك التالي أو العب بحرية`,
            'success', undefined, 'action-success'
          ),
        ]),
      };
    }

    case 'CLAIM_OBJECTIVE_REWARD': {
      const obj = state.objectives.find((o) => o.id === action.objectiveId);
      if (!obj?.completed || !obj.rewardReady || obj.rewardGold <= 0) {
        // V3.388: a claim press before readiness / after claiming
        // answers by name; nothing is granted or lost.
        const why = !obj
          ? 'الهدف ده مش موجود دلوقتي — مفيش جائزة تستلمها منه'
          : !obj.completed
            ? 'هدفك لسه مكملش — كمّله الأول وبعدين استلم الجائزة'
            : 'المسجلة مستلمة في حفظك — مفيش صرف تاني منها';
        return { ...state, toasts: appendToasts(state.toasts, [
          createToast(why, 'warning', undefined, 'action-refusal'),
        ]), pendingAudioCue: makeCue('error') };
      }
      const label = nameOrFallbackAr(STRINGS.objectives.items[obj.id], 'objective');
      // V3.2812 owner grant law (same as open goals V3.409):
      // level-objective reward is a game grant to citizens —
      // never deducted from palace or treasury, claimable even
      // at zero balances, manual press only, once.
      return {
        ...state,
        gold: state.gold + obj.rewardGold,
        ledger: appendLedger(state.ledger, state.day, 'objective',
          obj.rewardGold,
          `خزينة المملكة ← منحة جائزة هدف من اللعبة:\n+${obj.rewardGold} ذهب، من غير خصم من الخزينة`,
          obj.rewardGold * SILVER_PER_GOLD),
        objectives: state.objectives.map((o) => o.id === obj.id ? { ...o, rewardReady: false } : o),
        toasts: appendToasts(state.toasts, [
          createToast(`استلمت جائزة الهدف: ${label} (+${obj.rewardGold} ذهب)\nمنحة من اللعبة، من غير خصم`, 'success'),
        ]),
      };
    }

    case 'RECORD_OPEN_GOAL_EVENT':
      return { ...state, openGoals: sanitizeOpenGoalsOnHydrate(state.openGoals) };
    case 'FORFEIT_PENDING_ABSENCE': {
      // Progress is untouched; only the absence anchor decision is
      // recorded. No invented time: offline, the mark waits for the
      // first real trusted sample instead of stamping device time.
      const trustedNowMs =
        typeof action.trustedNowMs === 'number' &&
        Number.isFinite(action.trustedNowMs) &&
        action.trustedNowMs > 0
          ? Math.trunc(action.trustedNowMs)
          : null;
      return trustedNowMs !== null
        ? {
            ...state,
            trustedSavedAt: trustedNowMs,
            absenceForfeitPendingAnchor: undefined,
          }
        : { ...state, absenceForfeitPendingAnchor: true };
    }
    case 'TOGGLE_MUTE': {
      return { ...state, muted: !state.muted };
    }

    case 'NEW_GAME': {
      clearSavedGame();
      // S7: a real new game rolls its genesis endowment from the moment
      // it starts — every reign begins under different circumstances.
      const newGameNow = action.now ?? Date.now();
      return createFreshGameState(
        newGameNow, newGameNow, undefined, undefined, undefined, true
      );
    }

    default:
      return state;
  }
}
