import {
  AWAY_MODAL_MIN_SECONDS,
  BASE_BUY_PRICES,
  createEmptyTradeVolumes,
  createEmptyWarehouse,
  GRID_SIZE,
  LEVEL_1_POPULATION_FLOOR,
  ISTISNA_COLLATERAL_ID,
  MAX_OFFLINE_SECONDS,
  MONTH_DAYS,
  SAVE_KEY,
  SAVE_VERSION,
  SEEDED_ROCKY_COORDS,
  SEEDED_VILLAGE_COORDS,
  STARTING_REPUTATION,
  STARTING_SHOP_COL,
  STARTING_SHOP_ROW,
  STARTING_MOSQUE_COL,
  STARTING_MOSQUE_ROW,
  STARTING_SIGNAL_COL,
  STARTING_SIGNAL_ROW,
  THEMES,
  TOTAL_CUBES,
  TRADED_RESOURCES,
  tutorialStorageKey,
  VILLAGE_JOIN_MIN_REPUTATION,
  VILLAGE_JOIN_REQUIRED_DAYS,
  VILLAGE_NAMES,
} from './constants';
import { newcomersCountAr } from './countNounAr';
import {
  diagnoseSaveDelta,
  inspectSaveKey,
  measureSaveRaw,
  recordSaveWrite,
  type SaveWriteSource,
} from './saveWriteDiagnostics';
import {
  appendOrMergeFaxes,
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
  sanitizeBankCubesOnHydrate,
  sanitizeBankLoansOnHydrate,
  sanitizePeoplesBankOnHydrate,
} from './bank';
import {
  capPopulationForHydrate,
  cleanAbsenceShield,
  cleanAmount,
  cleanClaimInstant,
  cleanDayAndMonths,
  cleanCounter,
  cleanDiamondCredit,
  cleanPromoInstant,
  cleanSignedAmount,
  cleanVillagesJoined,
  cleanWarnMonth,
  sanitizeAppliedReceiptIdsOnHydrate,
  sanitizeClaimedGrantIdsOnHydrate,
  sanitizeHotelGuestsOnHydrate,
  sanitizePromoSkinGrantsOnHydrate,
  sanitizePricesOnHydrate,
  sanitizeReservedOnHydrate,
  sanitizeTradeVolumesOnHydrate,
  sanitizeWarehouseOnHydrate,
} from './cleanAmounts';
import { stampSaveIntegrity, verifySaveIntegrity } from './saveIntegrity';
import { LAST_SAVED_AT_KEY, writeLastSavedAtMarker } from './saveIndicator';
import {
  advanceClock,
  CLOCK_CONSTANTS,
  sanitizeClockOnHydrate,
} from './clock';
import {
  countHouseUnitsByCube,
  standingHomeCubeIdByCitizenId,
  reconcileCitizens,
  policeRecordSeqHighWater,
  reseedPoliceRecordSeq,
  sanitizeCitizensOnHydrate,
  sumCitizenWealth,
} from './citizens';
import { reseedDecreeCounter, sanitizeDecreesOnHydrate } from './decrees';
import {
  computeBourseCoverDays,
  computeInflationIndex,
  pushBourseDayHistory,
  pushBourseSoldHistory,
  rolloverBoursePrices,
  sanitizeBourseHistoryOnHydrate,
  sanitizeCoverDaysOnHydrate,
} from './economy';
import {
  appendMarketStory,
  buildPriceMoveEntries,
  buildScarcityEntries,
  sanitizeMarketStoryOnHydrate,
} from './marketStory';
import { runDailySolvencyPass } from './insolvency';
import { createSeededRngWithState, hashSeedString } from './rng';
import { goldLedgerSeqHighWater, reseedGoldLedgerCounter, transferGold, trimLedgerEntries } from './goldLedger';
import { advanceEconomyShadow, sanitizeEconomyShadow } from './economyRuntime';
import { runMonthlyProcessor } from './monthlyProcessor';
import { reconcileMaterialLedger } from './inventoryAuthority';
import { sanitizeWorldDemandState } from './worldDemand';
import { sanitizeWageIndexState } from './wageIndex';
import { createKingdomPathState, sanitizeKingdomPathState } from './pathMemory';
import { sanitizeDefectionBookOnHydrate } from './defection';
import { createPersonalGoalState, sanitizePersonalGoalState } from './personalGoals';
import { runDailyLaborMatching } from './dailyMatching';
import {
  migrateMinimumWageGold,
  sanitizeSalarySystemOnHydrate,
} from './payroll';
import { sanitizeConstructionIstisnaOnHydrate } from './construction';
import { applyWageLevy, sanitizeKingsCoinOnHydrate } from './kingsCoin';
import {
  settleDailyWageDay,
  sweepExitedCitizenSilver,
} from './wageSettlement';
import {
  absenceLimitsAr,
  resolveAbsenceWindow,
  trustedNowMs,
  type AbsenceWindow,
  type TrustedTimeSample,
} from './absenceClock';
import { advanceAbsenceProduction } from './absenceProduction';
import { computeKingdomCulturePressure } from './personality';
import {
  appendPrayerLog, getPrayerTimesForDay, getStaffedMosqueCubes,
  makePrayerTriggerKey, PRAYER_BUFF_DURATION_MINUTES,
  sanitizePrayerBonusPoolOnHydrate, sanitizePrayerLogOnHydrate,
  selectPrayerAttendees, totalGameMinutes,
} from './prayer';
import { addCitizenMemory } from './personality';
import { computeCitizenMood } from './decisions';
import { recordLevyLine } from './scenarioFund';
import { formatGoldAmountAr, purseAdd, SILVER_PER_GOLD } from './silver';
import {
  appendDepartureRecords,
  buildDepartureRecord,
  sanitizeDepartureRecordOnHydrate,
  sanitizeEternalRecordOnHydrate,
  sanitizePalaceOfPeopleOnHydrate,
} from './mortality';
import { aggregateDailyFood, appendNeedHistory7 } from './needs';
import { workingCitizenIds } from './workerCounts';
import {
  recordPopulationCauses,
  sanitizePopulationLedgerOnHydrate,
} from './family';
import { sanitizeHealthStateOnHydrate } from './health';
import {
  getCemeteryStats,
  sanitizeCemeteryOnHydrate,
  sanitizeEstatesOnHydrate,
  sanitizeTrustsOnHydrate,
  sanitizeTrustsSilverOnHydrate,
} from './inheritance';
import {
  sanitizeAssetSharesOnHydrate,
  sanitizeResidenceRight,
  sanitizeShareOffersOnHydrate,
} from './assetShares';
import {
  sanitizeCultureOnHydrate,
  sanitizeDecisionLogOnHydrate,
} from './priors';
import { sanitizeMizanSnapshotsOnHydrate } from './mizanDetectors';
import {
  countHomelessResidents,
  observeScenarioDay,
  sanitizeScenarioStateOnHydrate,
} from './scenarioMissions';
import { sanitizeWagePressureOnHydrate } from './wagePressure';
import {
  applyArrearsPenalty,
  computeNeedsAndSatisfaction,
  processDayRolloverPeople,
} from './people';
import {
  cleanupEmigratedPrivateOwners,
  runPrivatePayroll,
  privateAdSeqHighWater,
  reseedPrivateAdSeq,
  syncPrivateAds,
} from './privateJobs';
import {
  sanitizePrivateLandOnHydrate,
  sanitizeProjectTaxStatements,
} from './privateLand';
import { addToPrivateBooks } from './privateBooks';
import { sanitizeInvestmentContractsOnHydrate } from './investmentFinance';
import { sanitizeSupplyContractsOnHydrate } from './supplyContracts';
import { sanitizeMaterialRequestsOnHydrate } from './materialRequests';
import {
  findPalaceCube,
  isAdjacentToOwned,
  sanitizeCubesOnHydrate,
  seedNaturalFeatures,
} from './production';
import { sanitizeChainStateOnHydrate } from './chains';
import { sanitizeBridges } from './bridges';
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
import { cleanLastSpentMonth, createZeroLastMonthStats } from './spending';
import { STRINGS } from './strings';
import { computeTaxMoodDelta, sanitizeTaxPolicyOnHydrate } from './taxPolicy';
import type {
  AdvisorBriefing,
  AwayReportData,
  BankLoan,
  Cube,
  DeceasedRecord,
  Decree,
  GameState,
  LastMonthStats,
  LedgerEntry,
  OfficeFax,
  PalaceOfPeople,
  PayrollRecord,
  PeoplesBank,
  PersistedSaveData,
  PoliceRecord,
  PriceMoveSummary,
  PrivateAd,
  ProvinceEvent,
  SlotIndex,
  TaxPolicy,
  ThemeId,
  TradedResourceKey,
} from './types';
import { validateFreeSpaceForCandidate } from '../world3d/freeSpace';

// Anti-cheat (Mega-audit Tier 3 + V3.93 absence clock): every save
// carries an HMAC integrity stamp, and a player save written after a
// server-time sample also carries `trustedSavedAt` extrapolated only
// by monotonic time. Device-clock deltas never grant absence.

export function serializeGameState(state: GameState, now: number): PersistedSaveData {
  // V3.93: stamp external time only for a real present-tense save.
  // Internal simulations serialize at manufactured timestamps far
  // from Date.now(); they must not inherit the player's anchor.
  // V3.279: a fresh trusted stamp is extrapolated monotonically to
  // this save moment — after any forfeit — so it resolves a pending
  // forfeit mark instead of carrying it beside a live anchor.
  const freshTrustedSavedAt =
    Math.abs(now - Date.now()) <= 10 * 60_000 ? trustedNowMs() : null;
  // V3.477: only a shield inside its granted window is written back
  // out; a forged far-future shield never re-enters the save.
  const writtenAbsenceShield = cleanAbsenceShield(
    state.absenceShieldFloor,
    state.absenceShieldUntilDay,
    state.day,
    state.nextCitizenId
  );
  const save: PersistedSaveData = {
    version: SAVE_VERSION,
    cubes: state.cubes,
    warehouse: state.warehouse,
    gold: state.gold,
    population: state.population,
    satisfaction: state.satisfaction,
    reputation: state.reputation,
    hungerFlag: state.hungerFlag,
    day: state.day,
    tickInDay: state.tickInDay,
    clock: state.clock,
    prices: state.prices,
    previousPrices: state.previousPrices,
    priceHistory: state.priceHistory,
    stockHistory: state.stockHistory,
    soldHistory: state.soldHistory,
    bourseCoverDays: state.bourseCoverDays,
    marketStory: state.marketStory,
    ...(state.bourseReceipts ? { bourseReceipts: state.bourseReceipts } : {}),
    dailyBought: state.dailyBought,
    dailySold: state.dailySold,
    ...(state.livePressure ? { livePressure: state.livePressure } : {}),
    // V3.96: serialize is a reconciliation gate — the saved ledger is
    // the one authority over warehouse/stores/jobs/escrow, always.
    materialLedger: reconcileMaterialLedger(
      state, state.materialLedger, state.chains.tick),
    ...(typeof state.offlineRngState === 'number'
      ? { offlineRngState: state.offlineRngState >>> 0 } : {}),
    counterHighWater: {
      police: Math.max(state.counterHighWater?.police ?? 1, policeRecordSeqHighWater()),
      goldLedger: Math.max(state.counterHighWater?.goldLedger ?? 1, goldLedgerSeqHighWater()),
      privateAd: Math.max(state.counterHighWater?.privateAd ?? 1, privateAdSeqHighWater()),
    },
    ...(state.liveInstantToday ? { liveInstantToday: state.liveInstantToday } : {}),
    tickerMessage: state.tickerMessage,
    level: state.level,
    objectives: state.objectives,
    // Event-driven registration: the chronicle is serialized only once
    // a milestone exists — a milestone-free save stays byte-identical.
    ...(state.chronicle && state.chronicle.length > 0
      ? { chronicle: state.chronicle }
      : {}),
    // V3.53: bridges persist only once built (flag law).
    bridges: state.bridges ?? [],
    ...(state.bridges && state.bridges.length > 0
      ? { bridges: state.bridges }
      : {}),
    villagesJoined: state.villagesJoined,
    // V3.459: a pending milestone banner is the player's unpressed
    // doorway to the next level — it crosses a reload like
    // level2CompletedShown does, written only while pending.
    ...(state.level2UnlockedNotice ? { level2UnlockedNotice: true } : {}),
    ...(state.level2CompletedNotice ? { level2CompletedNotice: true } : {}),
    level2CompletedShown: state.level2CompletedShown,
    // Decision 136: serialized ONLY once credited / once a notice
    // exists — an uncredited save stays byte-identical to pre-grant.
    ...(state.level2Grant ? { level2Grant: state.level2Grant } : {}),
    systemNotices: state.systemNotices ?? [],
    ...(state.systemNotices && state.systemNotices.length > 0
      ? { systemNotices: state.systemNotices }
      : {}),
    muted: state.muted,
    lastSavedAt: now,
    ...(freshTrustedSavedAt !== null
      ? { trustedSavedAt: freshTrustedSavedAt }
      : typeof state.trustedSavedAt === 'number' &&
          Number.isFinite(state.trustedSavedAt)
        ? { trustedSavedAt: Math.trunc(state.trustedSavedAt) }
        : {}),
    // V3.279: written only while the forfeit still awaits its first
    // trusted anchor; a fresh stamp above resolves it (see header).
    ...(state.absenceForfeitPendingAnchor === true &&
    freshTrustedSavedAt === null
      ? { absenceForfeitPendingAnchor: true }
      : {}),
    ...(writtenAbsenceShield && writtenAbsenceShield.untilDay >= state.day
      ? {
          absenceShieldFloor: writtenAbsenceShield.floor,
          absenceShieldUntilDay: writtenAbsenceShield.untilDay,
        }
      : {}),
    citizenWealth: state.citizenWealth,
    arrears: state.arrears,
    lastPayroll: state.lastPayroll,
    salarySystem: state.salarySystem,
    kingsCoin: sanitizeKingsCoinOnHydrate(state.kingsCoin, state.totalMonths),
    // V3.1449: claimed tutorial gifts cross the reload — written
    // only once claimed, so an unclaimed save stays identical.
    ...(state.tutorialClaimed && state.tutorialClaimed.length > 0
      ? { tutorialClaimed: state.tutorialClaimed } : {}),
    // V3.1450: the paid advisor crosses the reload — written
    // only once touched, so an untouched save stays identical
    // and the same month's salary is never charged twice.
    ...(state.advisorHelp ? { advisorHelp: state.advisorHelp } : {}),
    minimumWageGold: state.minimumWageGold,
    worldDemand: state.worldDemand,
    wageIndex: state.wageIndex,
    kingdomPath: state.kingdomPath,
    ...(state.defection
      ? { defection: sanitizeDefectionBookOnHydrate(state.defection, state.totalMonths) }
      : {}),
    // Shadow bridge: serialized only once it exists (flag law).
    ...(state.economyShadow ? { economyShadow: state.economyShadow } : {}),
    personalGoal: state.personalGoal,
    ...(state.openGoals ? { openGoals: state.openGoals } : {}),
    // V3.281: recorded diamonds persist with the kingdom — claiming
    // raised the balance in memory only, so it vanished on reload
    // while the goal stayed claimed. Written only once positive.
    ...(cleanDiamondCredit(state.adminDiamondCredit) > 0
      ? { adminDiamondCredit: cleanDiamondCredit(state.adminDiamondCredit) }
      : {}),
    // V3.457: grant bookkeeping + hotel guests persist with the
    // kingdom — before this a claimed PRO grant vanished on reload,
    // the replay guard forgot every grant id, and the hotel panel
    // emptied. Written only once non-empty (flag law).
    ...(sanitizeClaimedGrantIdsOnHydrate(state.claimedGrantIds).length > 0
      ? { claimedGrantIds: sanitizeClaimedGrantIdsOnHydrate(state.claimedGrantIds) }
      : {}),
    ...(cleanPromoInstant(state.promoProExpiresAt) !== undefined
      ? { promoProExpiresAt: cleanPromoInstant(state.promoProExpiresAt) }
      : {}),
    ...(state.promoProPermanent === true ? { promoProPermanent: true } : {}),
    ...(cleanPromoInstant(state.promoProRevokedAppliedAt) !== undefined
      ? { promoProRevokedAppliedAt: cleanPromoInstant(state.promoProRevokedAppliedAt) }
      : {}),
    ...(sanitizePromoSkinGrantsOnHydrate(state.promoSkinGrants).length > 0
      ? { promoSkinGrants: sanitizePromoSkinGrantsOnHydrate(state.promoSkinGrants) }
      : {}),
    ...(sanitizeHotelGuestsOnHydrate(state.hotelGuests).length > 0
      ? { hotelGuests: sanitizeHotelGuestsOnHydrate(state.hotelGuests) }
      : {}),
    treasurySilver: state.treasurySilver,
    dailyShopGold: state.dailyShopGold,
    inflationIndex: state.inflationIndex,
    ledger: state.ledger,
    // V3.480: written cleaned, as hydrate reads them — forged
    // future warn stamps never write back out.
    lastInflationWarnMonth: cleanWarnMonth(state.lastInflationWarnMonth, state.totalMonths + 1),
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    totalMonths: state.totalMonths,
    officeFaxes: state.officeFaxes,
    policeRecords: state.policeRecords,
    lastMonthStats: state.lastMonthStats,
    monthlyBusinessTax: state.monthlyBusinessTax,
    landRequests: state.landRequests,
    ...(state.investmentContracts?.length
      ? { investmentContracts: state.investmentContracts }
      : {}),
    ...(state.supplyContracts?.length
      ? { supplyContracts: state.supplyContracts }
      : {}),
    ...(state.materialRequests?.length
      ? { materialRequests: state.materialRequests }
      : {}),
    privateAds: state.privateAds,
    // V3.479: written cleaned, as hydrate reads it — a forged future
    // guard never writes back out.
    lastSpentMonth: cleanLastSpentMonth(state.lastSpentMonth, state.totalMonths),
    palaceOfPeople: state.palaceOfPeople,
    bankTrust: state.bankTrust,
    bankLoans: state.bankLoans,
    peoplesBank: state.peoplesBank,
    constructionIstisna: state.constructionIstisna,
    valveConstructionMonth: state.valveConstructionMonth,
    valveConstructionReleased: state.valveConstructionReleased,
    lastBankNetWorthWarnMonth: cleanWarnMonth(state.lastBankNetWorthWarnMonth, state.totalMonths),
    advisorBriefing: state.advisorBriefing,
    // Daily secretary: serialized ONLY once a briefing exists — a
    // kingdom with no daily briefing yet stays byte-identical to a
    // pre-secretary save (the flag law, same as politicsEnabled).
    ...(state.advisorDailyBriefings && state.advisorDailyBriefings.length > 0
      ? { advisorDailyBriefings: state.advisorDailyBriefings }
      : {}),
    ...(state.advisorDailySnapshot
      ? { advisorDailySnapshot: state.advisorDailySnapshot }
      : {}),
    taxPolicy: state.taxPolicy,
    // Politics substrate: serialized ONLY when on — an OFF save is
    // byte-identical to a pre-substrate save.
    ...(state.politicsEnabled === true ? { politicsEnabled: true } : {}),
    decrees: state.decrees,
    camp: state.camp,
    pendingArrivals: state.pendingArrivals,
    provinceEvents: state.provinceEvents,
    ...(state.myWorldPos !== undefined ? { myWorldPos: state.myWorldPos } : {}),
    ...(state.kingdomNameAr !== undefined ? { kingdomNameAr: state.kingdomNameAr } : {}),
    ...(state.rulerName !== undefined ? { rulerName: state.rulerName } : {}),
    ...(state.embassyPlots.length > 0 ? { embassyPlots: state.embassyPlots } : {}),
    ...(state.borderOpen === false ? { borderOpen: false } : {}),
    ...(state.visaHistory && state.visaHistory.length > 0 ? { visaHistory: state.visaHistory } : {}),
    // V3.476: claim guards written cleaned, as hydrate reads them.
    ...(cleanClaimInstant(state.lastMarketClaimAt) !== undefined
      ? { lastMarketClaimAt: cleanClaimInstant(state.lastMarketClaimAt) } : {}),
    ...(cleanClaimInstant(state.lastEmbassyPaymentAt) !== undefined
      ? { lastEmbassyPaymentAt: cleanClaimInstant(state.lastEmbassyPaymentAt) } : {}),
    // V3.460: the pending citizen food import crosses a reload
    // with the sink that paid for it — written only while pending.
    ...(cleanCounter(state.lastImportedFoodUnits, 1_000_000) > 0
      ? { lastImportedFoodUnits: cleanCounter(state.lastImportedFoodUnits, 1_000_000) }
      : {}),
    prayerLog: state.prayerLog,
    lastPrayerTriggerKey: state.lastPrayerTriggerKey,
    prayerBonusPool: state.prayerBonusPool,
    // V3.461: the pending prayer session crosses a reload with the
    // trigger key that already fired — written only while pending.
    ...(state.activePrayer && !state.activePrayer.logged &&
    state.activePrayer.attendees.length > 0
      ? { activePrayer: state.activePrayer }
      : {}),
    eternalRecord: state.eternalRecord,
    // First-session fix S3/S8: the departure record and the food-guide
    // baseline persist with the kingdom.
    departureRecord: state.departureRecord,
    lastFoodGuideDays: state.lastFoodGuideDays,
    lastFoodGuidePopulation: state.lastFoodGuidePopulation,
    lastDeathMonth: state.lastDeathMonth,
    visualSelection: state.visualSelection,
    chains: state.chains,
    populationLedger: state.populationLedger,
    estates: state.estates,
    cemetery: state.cemetery,
    inheritanceTrusts: state.inheritanceTrusts,
    inheritanceTrustsSilver: state.inheritanceTrustsSilver,
    assetShares: state.assetShares,
    shareOffers: state.shareOffers,
    decisionLog: state.decisionLog,
    // Chain Step 5: the learning flag is persisted ONLY when on —
    // off saves stay byte-identical to pre-wiring saves (flag law).
    ...(state.citizenLearningEnabled === true
      ? { citizenLearningEnabled: true as const }
      : {}),
    // NoorBrain link study S1: same flag law for the movement layer.
    ...(state.movementLayerEnabled === true
      ? { movementLayerEnabled: true as const }
      : {}),
    // Scenario S2: same flag law — flag + book persist only when on.
    // V3.481: never write an observed-day stamp past the saved
    // day back out; it drops to never-observed (0).
    ...(state.scenarioEnabled === true
      ? {
          scenarioEnabled: true as const,
          scenario: state.scenario && state.scenario.lastObservedDay > state.day
            ? { ...state.scenario, lastObservedDay: 0 }
            : state.scenario,
        }
      : {}),
    cultureVector: state.cultureVector,
    cultureLedger: state.cultureLedger,
    mizanSnapshots: state.mizanSnapshots,
    wagePressure: state.wagePressure,
    health: state.health,
    reservedByResource: state.reservedByResource,
    ...(state.appliedMarketReceiptIds.length > 0
      ? { appliedMarketReceiptIds: state.appliedMarketReceiptIds }
      : {}),
  };
  // The stamp is computed LAST, over the finished object.
  return stampSaveIntegrity(save);
}

/**
 * Milliseconds until the next periodic save is due. A throttled
 * attempt must be rescheduled after this delay, never dropped:
 * dropping it left the latest change memory-only until some later
 * state change happened to re-run the save effect.
 */
export function nextSaveDelayMs(
  lastSavedAtMs: number,
  nowMs: number,
  throttleMs: number
): number {
  if (!Number.isFinite(lastSavedAtMs) || lastSavedAtMs <= 0) return 0;
  return Math.max(0, throttleMs - (nowMs - lastSavedAtMs));
}

/**
 * Persist the rolling save. Returns true only when the save bytes
 * actually reached localStorage; a quota/serialization failure
 * returns false so callers never advance their last-saved clock —
 * or reload for a new build — on a write that never happened.
 */
export function saveGameToStorage(
  state: GameState,
  source: SaveWriteSource
): boolean {
  const writeStart = performance.now();
  const before = (() => {
    try { return measureSaveRaw(localStorage.getItem(SAVE_KEY)); }
    catch { return { bytes: null, chars: null }; }
  })();
  let raw: string | null = null;
  try {
    const payload = serializeGameState(state, Date.now());
    raw = JSON.stringify(payload);
    localStorage.setItem(SAVE_KEY, raw);
    writeLastSavedAtMarker(payload.lastSavedAt);
    const writeMs = performance.now() - writeStart;
    // V3.2726: read-back is diagnostic only — a silent drop is named
    // in the row, never turned into a new return-value behaviour.
    const inspection = inspectSaveKey(raw);
    const delta = (() => {
      try { return diagnoseSaveDelta(raw, true); }
      catch { return { changedTopLevelFields: 'unavailable' as const, topFieldDeltas: [], deltaMs: null }; }
    })();
    recordSaveWrite({
      source,
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      changedTopLevelFields: delta.changedTopLevelFields,
      topFieldDeltas: delta.topFieldDeltas,
      deltaMs: delta.deltaMs,
      ok: true,
      readBack: inspection.readBack,
      writeMs,
      readBackMs: inspection.readBackMs,
      day: state.day,
      totalMonths: state.totalMonths,
      population: state.population,
    });
    return true;
  } catch {
    const writeMs = performance.now() - writeStart;
    const inspection = inspectSaveKey(raw);
    recordSaveWrite({
      source,
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      ok: false,
      readBack: inspection.readBack,
      writeMs,
      readBackMs: inspection.readBackMs,
      day: state.day,
      totalMonths: state.totalMonths,
      population: state.population,
    });
    return false;
  }
}

/**
 * V3.2742 Import Persistence: persist an imported save BEFORE any
 * success is announced or dispatch happens (golden-restore law:
 * never announce a restore a reload would silently undo). Success
 * only on exact read-back match; the last-saved marker advances
 * only after that match. Any throw or silent drop refuses.
 */
export function persistImportedSave(
  save: PersistedSaveData,
  now: number
): { ok: true; save: PersistedSaveData } | { ok: false } {
  const writeStart = performance.now();
  const before = (() => {
    try { return measureSaveRaw(localStorage.getItem(SAVE_KEY)); }
    catch { return { bytes: null, chars: null }; }
  })();
  let raw: string | null = null;
  try {
    const prepared = stampSaveIntegrity(
      JSON.parse(JSON.stringify({ ...save, lastSavedAt: now })) as PersistedSaveData);
    raw = JSON.stringify(prepared);
    localStorage.setItem(SAVE_KEY, raw);
    const matched = localStorage.getItem(SAVE_KEY) === raw;
    const inspection = inspectSaveKey(raw);
    recordSaveWrite({
      source: 'import',
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      ok: matched,
      readBack: matched ? 'match' : inspection.readBack,
      writeMs: performance.now() - writeStart,
      readBackMs: inspection.readBackMs,
      day: prepared.day,
      totalMonths: prepared.totalMonths,
      population: prepared.population,
    });
    if (!matched) return { ok: false };
    writeLastSavedAtMarker(now);
    return { ok: true, save: prepared };
  } catch {
    const inspection = inspectSaveKey(raw);
    recordSaveWrite({
      source: 'import',
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      ok: false,
      readBack: inspection.readBack,
      writeMs: performance.now() - writeStart,
      readBackMs: inspection.readBackMs,
    });
    return { ok: false };
  }
}

/**
 * Remove the rolling save for a new kingdom. Returns true only when
 * the old save is verifiably gone; a storage failure returns false so
 * the caller keeps the current kingdom and tells the player, instead
 * of starting over a save that will resurrect on reload (V3.269).
 * The golden slot is deliberately left in place.
 */
export function clearSavedGame(tutorialIdentity?: string | null): boolean {
  const writeStart = performance.now();
  const before = (() => {
    try { return measureSaveRaw(localStorage.getItem(SAVE_KEY)); }
    catch { return { bytes: null, chars: null }; }
  })();
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LAST_SAVED_AT_KEY);
    // V3.1430: a new kingdom is a new reign — its tutorial
    // rewards are fresh, so the old reign's finished progress
    // must not keep the program from opening or places silent.
    // V3.2538: only this identity's bucket — the reducer call
    // passes no identity and touches no bucket (App cleared).
    if (tutorialIdentity) {
      localStorage.removeItem(tutorialStorageKey(tutorialIdentity));
    }
    const verified = localStorage.getItem(SAVE_KEY) === null;
    const writeMs = performance.now() - writeStart;
    const inspection = inspectSaveKey(null);
    recordSaveWrite({
      source: 'clear',
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      ok: verified,
      readBack: inspection.readBack,
      writeMs,
      readBackMs: inspection.readBackMs,
    });
    return verified;
  } catch {
    const writeMs = performance.now() - writeStart;
    const inspection = inspectSaveKey(null);
    recordSaveWrite({
      source: 'clear',
      beforeBytes: before.bytes,
      afterBytes: inspection.afterBytes,
      beforeChars: before.chars,
      afterChars: inspection.afterChars,
      ok: false,
      readBack: inspection.readBack,
      writeMs,
      readBackMs: inspection.readBackMs,
    });
    return false;
  }
}

// Migrates v1 saves seamlessly into v2: fills new resources/prices, seeds rocky cells & villages,
// and places the Ruler's Palace on the empty owned cell nearest the centroid (or centroid with full refund).
function migrateSaveToV2(raw: PersistedSaveData): PersistedSaveData {
  const rockySet = new Set(SEEDED_ROCKY_COORDS.map(([r, c]) => `${r},${c}`));
  const villageMap = new Map<string, string>();
  SEEDED_VILLAGE_COORDS.forEach(([r, c], idx) => {
    villageMap.set(`${r},${c}`, VILLAGE_NAMES[idx % VILLAGE_NAMES.length]);
  });

  // Tier 3 (E2): migration no longer trusts the raw gold figure —
  // Infinity (JSON 1e999) and string values are cleaned like hydrate.
  let gold = cleanAmount(raw.gold);

  const cubes: Cube[] = raw.cubes.map((c) => {
    const key = `${c.row},${c.col}`;
    const vName = villageMap.get(key) ?? null;
    const canBeVillage = c.owner === 'neutral' && vName !== null && !c.themeId;

    return {
      ...c,
      isRocky: typeof c.isRocky === 'boolean' ? c.isRocky : rockySet.has(key),
      isVillage: typeof c.isVillage === 'boolean' ? c.isVillage : canBeVillage,
      villageName:
        typeof c.villageName === 'string'
          ? c.villageName
          : canBeVillage
            ? vName
            : null,
      villageLoyaltyDays:
        typeof c.villageLoyaltyDays === 'number' ? c.villageLoyaltyDays : 0,
      privateOwnerId:
        typeof c.privateOwnerId === 'number' ? c.privateOwnerId : null,
      privateIntendedTheme: c.privateIntendedTheme ?? null,
      privateBuildRetries:
        typeof c.privateBuildRetries === 'number' ? c.privateBuildRetries : 0,
    };
  });

  // V2.2: existing kingdoms gain the ready forest/sea on load
  // (never converting owned/built/village land).
  const seededCubes = seedNaturalFeatures(cubes);
  cubes.splice(0, cubes.length, ...seededCubes);

  // Ensure the Palace exists on an owned cell
  const hasPalace = cubes.some((c) => c.owner === 'player' && c.themeId === 'palace');
  if (!hasPalace) {
    const owned = cubes.filter((c) => c.owner === 'player');
    if (owned.length > 0) {
      const avgRow = owned.reduce((s, c) => s + c.row, 0) / owned.length;
      const avgCol = owned.reduce((s, c) => s + c.col, 0) / owned.length;

      const distSq = (c: Cube) =>
        (c.row - avgRow) * (c.row - avgRow) + (c.col - avgCol) * (c.col - avgCol);

      const emptyOwned = owned
        .filter((c) => c.themeId === null && c.secondThemeId === null)
        .sort((a, b) => distSq(a) - distSq(b));

      // Free-space law (owner, 2026-12-05): prefer the nearest empty
      // owned cube where the restored palace keeps a two-abreast
      // corridor. Fallback is the old choice (a palace-less save is
      // worse than a tight palace — this path repairs corrupt saves,
      // it does not govern a player's choice).
      const lawfulEmpty = emptyOwned.filter((c) =>
        validateFreeSpaceForCandidate(cubes, c, 'palace', 0).ok
      );
      const target =
        lawfulEmpty.length > 0
          ? lawfulEmpty[0]
          : emptyOwned.length > 0
            ? emptyOwned[0]
            : [...owned].sort((a, b) => distSq(a) - distSq(b))[0];

      // Refund any themes at full gold cost if we had to occupy the centroid cell
      if (target.themeId && THEMES[target.themeId]) {
        gold += THEMES[target.themeId].cost;
      }
      if (target.secondThemeId && THEMES[target.secondThemeId]) {
        gold += THEMES[target.secondThemeId].cost;
      }

      const idx = target.row * GRID_SIZE + target.col;
      cubes[idx] = {
        ...target,
        themeId: 'palace',
        secondThemeId: null,
        builtAt: Date.now(),
        secondBuiltAt: null,
        progress: 0,
        secondProgress: 0,
        shortage: null,
        secondShortage: null,
        isVillage: false,
        villageName: null,
        villageLoyaltyDays: 0,
        privateOwnerId: null,
        privateIntendedTheme: null,
        privateBuildRetries: 0,
      };
    }
  }

  // World-placement fix (2026-12-05): guarantee the Diamond & Designs
  // Store exists in kingdoms founded before the designs system got its
  // own building. Prefer its genesis cube beside the palace; if that
  // cube is taken, use the empty owned cube nearest the palace.
  // Nothing is ever evicted or refunded here: a kingdom with no empty
  // owned cube keeps its exact layout (the store simply has no plot
  // yet), and private/collateral/embassy cubes are never touched.
  const hasShop = cubes.some(
    (c) => c.owner === 'player' && c.themeId === 'diamond_shop'
  );
  if (!hasShop) {
    const embassyCubeIds = new Set(
      (Array.isArray(raw.embassyPlots) ? raw.embassyPlots : []).map(
        (p) => p?.cubeId
      )
    );
    const isEmptyOwned = (c: Cube) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      c.privateOwnerId == null &&
      c.collateralLoanId == null &&
      !embassyCubeIds.has(c.id);
    const genesisIdx = STARTING_SHOP_ROW * GRID_SIZE + STARTING_SHOP_COL;
    const genesisCube = cubes[genesisIdx];
    let target: Cube | undefined;
    if (genesisCube && isEmptyOwned(genesisCube)) {
      target = genesisCube;
    } else {
      const palaceCube = cubes.find(
        (c) => c.owner === 'player' && c.themeId === 'palace'
      );
      if (palaceCube) {
        const distSq = (c: Cube) =>
          (c.row - palaceCube.row) * (c.row - palaceCube.row) +
          (c.col - palaceCube.col) * (c.col - palaceCube.col);
        // Widened spacing: a ready building restored by the system
        // prefers the nearest plot that keeps the walking corridor
        // law; only when none does does it take the nearest empty
        // plot (a missing store is worse than a tight one).
        const candidates = cubes
          .filter(isEmptyOwned)
          .sort((a, b) => distSq(a) - distSq(b));
        target =
          candidates.find(
            (c) => validateFreeSpaceForCandidate(cubes, c, 'diamond_shop', 0).ok
          ) ?? candidates[0];
      }
    }
    if (target) {
      const idx = target.row * GRID_SIZE + target.col;
      cubes[idx] = {
        ...target,
        themeId: 'diamond_shop',
        secondThemeId: null,
        builtAt: Date.now(),
        secondBuiltAt: null,
        progress: 0,
        secondProgress: 0,
        shortage: null,
        secondShortage: null,
        isVillage: false,
        villageName: null,
        villageLoyaltyDays: 0,
      };
    }
  }

  // Signal tower (2026-12-09): guarantee the free ready tower beside
  // the palace in kingdoms founded before it existed. Same safety law
  // as the shop above: prefer its genesis cube, else the empty owned
  // cube nearest the palace that keeps the walking corridor; nothing
  // is evicted/refunded, and private/collateral/embassy cubes are
  // never touched. No empty owned cube => layout untouched.
  const hasSignal = cubes.some(
    (c) => c.owner === 'player' && c.themeId === 'signal_tower'
  );
  if (!hasSignal) {
    const embassyCubeIds = new Set(
      (Array.isArray(raw.embassyPlots) ? raw.embassyPlots : []).map(
        (p) => p?.cubeId
      )
    );
    const isEmptyOwned = (c: Cube) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      c.privateOwnerId == null &&
      c.collateralLoanId == null &&
      !embassyCubeIds.has(c.id);
    const genesisIdx = STARTING_SIGNAL_ROW * GRID_SIZE + STARTING_SIGNAL_COL;
    const genesisCube = cubes[genesisIdx];
    let target: Cube | undefined;
    if (genesisCube && isEmptyOwned(genesisCube)) {
      target = genesisCube;
    } else {
      const palaceCube = cubes.find(
        (c) => c.owner === 'player' && c.themeId === 'palace'
      );
      if (palaceCube) {
        const distSq = (c: Cube) =>
          (c.row - palaceCube.row) * (c.row - palaceCube.row) +
          (c.col - palaceCube.col) * (c.col - palaceCube.col);
        const candidates = cubes
          .filter(isEmptyOwned)
          .sort((a, b) => distSq(a) - distSq(b));
        target =
          candidates.find(
            (c) => validateFreeSpaceForCandidate(cubes, c, 'signal_tower', 0).ok
          ) ?? candidates[0];
      }
    }
    if (target) {
      const idx = target.row * GRID_SIZE + target.col;
      cubes[idx] = {
        ...target,
        themeId: 'signal_tower',
        secondThemeId: null,
        builtAt: Date.now(),
        secondBuiltAt: null,
        progress: 0,
        secondProgress: 0,
        shortage: null,
        secondShortage: null,
        isVillage: false,
        villageName: null,
        villageLoyaltyDays: 0,
      };
    }
  }

  // Mosque V3.60 (owner: ready founding building): guarantee the free
  // ready mosque beside the palace in kingdoms founded before it. Same safety law
  // as the shop above: prefer its genesis cube, else the empty owned
  // cube nearest the palace that keeps the walking corridor; nothing
  // is evicted/refunded, and private/collateral/embassy cubes are
  // never touched. No empty owned cube => layout untouched.
  const hasMosque = cubes.some(
    (c) => c.owner === 'player' && c.themeId === 'mosque'
  );
  if (!hasMosque) {
    const embassyCubeIds = new Set(
      (Array.isArray(raw.embassyPlots) ? raw.embassyPlots : []).map(
        (p) => p?.cubeId
      )
    );
    const isEmptyOwned = (c: Cube) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      c.privateOwnerId == null &&
      c.collateralLoanId == null &&
      !embassyCubeIds.has(c.id);
    const genesisIdx = STARTING_MOSQUE_ROW * GRID_SIZE + STARTING_MOSQUE_COL;
    const genesisCube = cubes[genesisIdx];
    let target: Cube | undefined;
    // Its founding plot sits just outside the old 3x3 block: grant
    // that one neutral empty plot with the mosque, evicting nothing.
    if (genesisCube && genesisCube.themeId === null &&
        genesisCube.secondThemeId === null &&
        genesisCube.privateOwnerId == null &&
        !embassyCubeIds.has(genesisCube.id) &&
        (genesisCube.owner === 'player' || genesisCube.owner === 'neutral')) {
      target = genesisCube;
    } else {
      const palaceCube = cubes.find(
        (c) => c.owner === 'player' && c.themeId === 'palace'
      );
      if (palaceCube) {
        const distSq = (c: Cube) =>
          (c.row - palaceCube.row) * (c.row - palaceCube.row) +
          (c.col - palaceCube.col) * (c.col - palaceCube.col);
        const candidates = cubes
          .filter(isEmptyOwned)
          .sort((a, b) => distSq(a) - distSq(b));
        target =
          candidates.find(
            (c) => validateFreeSpaceForCandidate(cubes, c, 'mosque', 0).ok
          ) ?? candidates[0];
      }
    }
    if (target) {
      const idx = target.row * GRID_SIZE + target.col;
      cubes[idx] = {
        ...target,
        owner: 'player',
        themeId: 'mosque',
        secondThemeId: null,
        builtAt: Date.now(),
        secondBuiltAt: null,
        progress: 0,
        secondProgress: 0,
        shortage: null,
        secondShortage: null,
        isVillage: false,
        villageName: null,
        villageLoyaltyDays: 0,
      };
    }
  }

  return {
    ...raw,
    version: SAVE_VERSION,
    cubes,
    gold: cleanAmount(gold),
    warehouse: { ...createEmptyWarehouse(), ...raw.warehouse },
    prices: { ...BASE_BUY_PRICES, ...raw.prices },
    previousPrices: { ...BASE_BUY_PRICES, ...raw.previousPrices },
    dailyBought: { ...createEmptyTradeVolumes(), ...raw.dailyBought },
    dailySold: { ...createEmptyTradeVolumes(), ...raw.dailySold },
    villagesJoined: typeof raw.villagesJoined === 'number' ? raw.villagesJoined : 0,
    bridges: Array.isArray(raw.bridges) ? raw.bridges : [],
    systemNotices: Array.isArray(raw.systemNotices) ? raw.systemNotices : [],
  };
}

export interface LoadedSaveResult {
  save: PersistedSaveData | null;
  /** True only when a stamped save failed its integrity check. */
  tampered: boolean;
}

/**
 * Mega-audit Tier 3 anti-cheat: the load path verifies the integrity
 * stamp BEFORE migration (migration rewrites content, so it must run
 * on verified bytes). A tampered save is quarantined under a separate
 * key for later inspection, the live key is cleared, and the caller
 * starts a fresh kingdom with the player-facing notice — the edited
 * values are never applied. Legacy (unstamped) saves are accepted and
 * restamped after migration, so no existing player is bricked.
 */
export function loadPersistedSaveWithStatus(): LoadedSaveResult {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { save: null, tampered: false };
    const parsed = JSON.parse(raw) as Partial<PersistedSaveData>;
    if (
      !parsed ||
      (parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3) ||
      (parsed.version === 3 && (!Array.isArray((parsed as {bridges?: unknown}).bridges) || !Array.isArray((parsed as {systemNotices?: unknown}).systemNotices))) ||
      !Array.isArray(parsed.cubes) ||
      parsed.cubes.length !== TOTAL_CUBES ||
      !parsed.warehouse ||
      typeof parsed.gold !== 'number'
    ) {
      return { save: null, tampered: false };
    }
    if (verifySaveIntegrity(parsed) === 'tampered') {
      const writeStart = performance.now();
      const before = measureSaveRaw(raw);
      try {
        localStorage.setItem(`${SAVE_KEY}:quarantined`, raw);
        localStorage.removeItem(SAVE_KEY);
        const verified =
          localStorage.getItem(SAVE_KEY) === null &&
          localStorage.getItem(`${SAVE_KEY}:quarantined`) === raw;
        const writeMs = performance.now() - writeStart;
        const inspection = inspectSaveKey(null);
        recordSaveWrite({
          source: 'quarantine',
          beforeBytes: before.bytes,
          afterBytes: inspection.afterBytes,
          beforeChars: before.chars,
          afterChars: inspection.afterChars,
          ok: verified,
          readBack: inspection.readBack,
          writeMs,
          readBackMs: inspection.readBackMs,
        });
      } catch {
        const writeMs = performance.now() - writeStart;
        const inspection = inspectSaveKey(null);
        recordSaveWrite({
          source: 'quarantine',
          beforeBytes: before.bytes,
          afterBytes: inspection.afterBytes,
          beforeChars: before.chars,
          afterChars: inspection.afterChars,
          ok: false,
          readBack: inspection.readBack,
          writeMs,
          readBackMs: inspection.readBackMs,
        });
        // Quarantine is best-effort; rejection is the guarantee.
      }
      console.warn('[save] integrity check failed — save quarantined');
      return { save: null, tampered: true };
    }
    const migrated = migrateSaveToV2(parsed as PersistedSaveData);
    // Migration rewrote the content (and legacy saves carried no
    // stamp): restamp so the stored lineage stays verifiable.
    stampSaveIntegrity(migrated);
    return { save: migrated, tampered: false };
  } catch {
    return { save: null, tampered: false };
  }
}

export function loadPersistedSave(): PersistedSaveData | null {
  return loadPersistedSaveWithStatus().save;
}

function sanitizeLastMonthStats(raw: Partial<LastMonthStats> | undefined): LastMonthStats {
  const zero = createZeroLastMonthStats();
  if (!raw || typeof raw !== 'object') return zero;
  const opt = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.floor(v))
      : undefined;
  // V3.467: per-good human-need maps revive with only real positive
  // whole entries under plain good keys; junk invents nothing.
  const optMap = (v: unknown): Record<string, number> | undefined => {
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
  return {
    // V3.469: revenue/sinks are GOLD-equivalent (spending.ts divides
    // the silver flows by 100), so they revive on the copper step
    // like tax/grants — cleanSilverAmount rounded gold to the
    // nearest 0.5 and erased sub-quarter revenue on re-entry.
    foodRevenue: Math.max(0, cleanSignedAmount(raw.foodRevenue)),
    leisureRevenue: Math.max(0, cleanSignedAmount(raw.leisureRevenue)),
    businessTax: typeof raw.businessTax === 'number' && Number.isFinite(raw.businessTax) ? Math.max(0, Math.floor(raw.businessTax)) : 0,
    importSink: Math.max(0, cleanSignedAmount(raw.importSink)),
    leisureSink: Math.max(0, cleanSignedAmount(raw.leisureSink)),
    unmetFood: typeof raw.unmetFood === 'number' && Number.isFinite(raw.unmetFood) ? Math.max(0, Math.floor(raw.unmetFood)) : 0,
    taxWithheld: Math.max(0, cleanSignedAmount(raw.taxWithheld)),
    grantsPaid: Math.max(0, cleanSignedAmount(raw.grantsPaid)),
    // V5 Prompt 9 optional stats — preserved when present and valid.
    // V3.465: upkeep is gold on the copper step (0.5/slot x founding
    // ramp) — flooring hid sub-gold upkeep and the paid<due gap.
    ...(typeof raw.upkeepDue === 'number' && Number.isFinite(raw.upkeepDue)
      ? { upkeepDue: Math.max(0, cleanSignedAmount(raw.upkeepDue)) } : {}),
    ...(typeof raw.upkeepPaid === 'number' && Number.isFinite(raw.upkeepPaid)
      ? { upkeepPaid: Math.max(0, cleanSignedAmount(raw.upkeepPaid)) } : {}),
    // V3.466: tool-service month truth — dropping it erased the
    // advisor's unmet-repair warning on reload. Counts whole, fees
    // gold-equivalent on the copper step.
    ...(opt(raw.toolRepairsServed) !== undefined ? { toolRepairsServed: opt(raw.toolRepairsServed) } : {}),
    ...(opt(raw.toolRepairsUnmet) !== undefined ? { toolRepairsUnmet: opt(raw.toolRepairsUnmet) } : {}),
    ...(opt(raw.toolConsumablesDrawn) !== undefined ? { toolConsumablesDrawn: opt(raw.toolConsumablesDrawn) } : {}),
    ...(opt(raw.toolConsumablesUnmet) !== undefined ? { toolConsumablesUnmet: opt(raw.toolConsumablesUnmet) } : {}),
    ...(typeof raw.toolRepairCollected === 'number' && Number.isFinite(raw.toolRepairCollected)
      ? { toolRepairCollected: Math.max(0, cleanSignedAmount(raw.toolRepairCollected)) } : {}),
    // V3.467: human-need month truth — dropping it erased the
    // advisor's unmet-need warning and real-demand lines on reload.
    // Counts whole, per-good maps cleaned, wheel share inside 0..1.
    ...(optMap(raw.humanNeedUnmet) !== undefined ? { humanNeedUnmet: optMap(raw.humanNeedUnmet) } : {}),
    ...(optMap(raw.humanNeedBought) !== undefined ? { humanNeedBought: optMap(raw.humanNeedBought) } : {}),
    ...(opt(raw.humanNeedGroupBuys) !== undefined ? { humanNeedGroupBuys: opt(raw.humanNeedGroupBuys) } : {}),
    ...(opt(raw.humanNeedObserved) !== undefined ? { humanNeedObserved: opt(raw.humanNeedObserved) } : {}),
    ...(opt(raw.humanNeedSubstituteBought) !== undefined ? { humanNeedSubstituteBought: opt(raw.humanNeedSubstituteBought) } : {}),
    ...(opt(raw.humanNeedDelivered) !== undefined ? { humanNeedDelivered: opt(raw.humanNeedDelivered) } : {}),
    ...(opt(raw.humanNeedCompostSeeds) !== undefined ? { humanNeedCompostSeeds: opt(raw.humanNeedCompostSeeds) } : {}),
    ...(optMap(raw.humanNeedLoopReturns) !== undefined ? { humanNeedLoopReturns: optMap(raw.humanNeedLoopReturns) } : {}),
    ...(typeof raw.humanNeedWheelShare === 'number' && Number.isFinite(raw.humanNeedWheelShare)
      ? { humanNeedWheelShare: Math.min(1, Math.max(0, raw.humanNeedWheelShare)) } : {}),
    // V3.468: shelf/oil/istisna month truth — dropping it erased the
    // mizan coverage denominator and the istisna month on reload.
    // Counts whole, istisna gold on the copper step.
    ...(opt(raw.shelfFoodUnitsSold) !== undefined ? { shelfFoodUnitsSold: opt(raw.shelfFoodUnitsSold) } : {}),
    ...(opt(raw.oilOvenFuelUnits) !== undefined ? { oilOvenFuelUnits: opt(raw.oilOvenFuelUnits) } : {}),
    ...(opt(raw.oilForgeFuelUnits) !== undefined ? { oilForgeFuelUnits: opt(raw.oilForgeFuelUnits) } : {}),
    ...(typeof raw.istisnaInstallmentsPaid === 'number' && Number.isFinite(raw.istisnaInstallmentsPaid)
      ? { istisnaInstallmentsPaid: Math.max(0, cleanSignedAmount(raw.istisnaInstallmentsPaid)) } : {}),
    ...(typeof raw.istisnaDeferredAdded === 'number' && Number.isFinite(raw.istisnaDeferredAdded)
      ? { istisnaDeferredAdded: Math.max(0, cleanSignedAmount(raw.istisnaDeferredAdded)) } : {}),
    ...(opt(raw.istisnaMissed) !== undefined ? { istisnaMissed: opt(raw.istisnaMissed) } : {}),
    ...(typeof raw.istisnaCollateralSold === 'number' && Number.isFinite(raw.istisnaCollateralSold)
      ? { istisnaCollateralSold: Math.max(0, cleanSignedAmount(raw.istisnaCollateralSold)) } : {}),
    ...(opt(raw.theftsAttempted) !== undefined ? { theftsAttempted: opt(raw.theftsAttempted) } : {}),
    ...(opt(raw.theftsCaught) !== undefined ? { theftsCaught: opt(raw.theftsCaught) } : {}),
    ...(opt(raw.generosityGiven) !== undefined ? { generosityGiven: opt(raw.generosityGiven) } : {}),
    ...(opt(raw.projectsClosed) !== undefined ? { projectsClosed: opt(raw.projectsClosed) } : {}),
    // V5 Prompt 11 optional stats — preserved when present and valid.
    ...(opt(raw.estatesSettled) !== undefined ? { estatesSettled: opt(raw.estatesSettled) } : {}),
    ...(opt(raw.inheritanceToHeirs) !== undefined ? { inheritanceToHeirs: opt(raw.inheritanceToHeirs) } : {}),
    ...(opt(raw.inheritanceToPalace) !== undefined ? { inheritanceToPalace: opt(raw.inheritanceToPalace) } : {}),
    ...(opt(raw.trustsReleased) !== undefined ? { trustsReleased: opt(raw.trustsReleased) } : {}),
    ...(opt(raw.unburiedGraves) !== undefined ? { unburiedGraves: opt(raw.unburiedGraves) } : {}),
    // V5 Prompt 12 optional stats — preserved when present and valid.
    ...(opt(raw.sickCitizens) !== undefined ? { sickCitizens: opt(raw.sickCitizens) } : {}),
    ...(opt(raw.newIllnessCases) !== undefined ? { newIllnessCases: opt(raw.newIllnessCases) } : {}),
    ...(opt(raw.recoveredCitizens) !== undefined ? { recoveredCitizens: opt(raw.recoveredCitizens) } : {}),
    ...(opt(raw.diseaseDeaths) !== undefined ? { diseaseDeaths: opt(raw.diseaseDeaths) } : {}),
    ...(opt(raw.clinicFeesCollected) !== undefined ? { clinicFeesCollected: opt(raw.clinicFeesCollected) } : {}),
    // V3.76: the allowance's own lines — dropping them made the panel
    // and every probe read a permanent zero while the money moved.
    ...(opt(raw.livingAllowancePaid) !== undefined ? { livingAllowancePaid: opt(raw.livingAllowancePaid) } : {}),
    ...(opt(raw.livingAllowanceHouseholds) !== undefined ? { livingAllowanceHouseholds: opt(raw.livingAllowanceHouseholds) } : {}),
    ...(opt(raw.livingAllowanceDue) !== undefined ? { livingAllowanceDue: opt(raw.livingAllowanceDue) } : {}),
    ...(opt(raw.clinicFeesWaived) !== undefined ? { clinicFeesWaived: opt(raw.clinicFeesWaived) } : {}),
    ...(opt(raw.medicineUsed) !== undefined ? { medicineUsed: opt(raw.medicineUsed) } : {}),
    ...(opt(raw.medicineStockTotal) !== undefined ? { medicineStockTotal: opt(raw.medicineStockTotal) } : {}),
    // Chain Step 3, element 2: stalled chain slot keys ("cubeId:slot")
    // from last month's end — a forged or malformed entry is dropped.
    // Silver-price correction stats — preserved (export/import are
    // gold-equivalents and may carry silver fractions).
    ...(typeof raw.exportRevenue === 'number' && Number.isFinite(raw.exportRevenue) ? { exportRevenue: Math.max(0, raw.exportRevenue) } : {}),
    ...(opt(raw.exportUnits) !== undefined ? { exportUnits: opt(raw.exportUnits) } : {}),
    ...(typeof raw.importCost === 'number' && Number.isFinite(raw.importCost) ? { importCost: Math.max(0, raw.importCost) } : {}),
    ...(opt(raw.importUnits) !== undefined ? { importUnits: opt(raw.importUnits) } : {}),
    ...(opt(raw.livingBasketIndex) !== undefined ? { livingBasketIndex: opt(raw.livingBasketIndex) } : {}),
    ...(typeof raw.wageFloorGold === 'number' && Number.isFinite(raw.wageFloorGold) ? { wageFloorGold: Math.max(0, raw.wageFloorGold) } : {}),
    ...(opt(raw.projectLandTaxCollected) !== undefined ? { projectLandTaxCollected: opt(raw.projectLandTaxCollected) } : {}),
    ...(opt(raw.projectLandsTaxed) !== undefined ? { projectLandsTaxed: opt(raw.projectLandsTaxed) } : {}),
    ...(opt(raw.projectTaxUncollected) !== undefined ? { projectTaxUncollected: opt(raw.projectTaxUncollected) } : {}),
    ...(sanitizeProjectTaxStatements(raw.projectTaxStatements) !== undefined
      ? { projectTaxStatements: sanitizeProjectTaxStatements(raw.projectTaxStatements) }
      : {}),
    ...(Array.isArray(raw.stalledChainSlots)
      ? {
          stalledChainSlots: raw.stalledChainSlots.filter(
            (k): k is string => typeof k === 'string' && /^\d+:[01]$/.test(k)
          ),
        }
      : {}),
    // Food-shortage causes + roots (index-aligned, cap 6 as recorded):
    // the advisor renders these verbatim with each root's deep link,
    // so dropping them here erased the recorded reason on reload.
    ...(Array.isArray(raw.foodShortageCauses)
      ? (() => {
          const kept = raw.foodShortageCauses
            .map((c, i) => ({ c, i }))
            .filter(
              (e): e is { c: string; i: number } =>
                typeof e.c === 'string' && e.c.length > 0
            )
            .slice(0, 6);
          return {
            foodShortageCauses: kept.map((e) => e.c.slice(0, 300)),
            foodShortageCauseRoots: kept.map(({ i }) => {
              const root = Array.isArray(raw.foodShortageCauseRoots)
                ? raw.foodShortageCauseRoots[i]
                : null;
              return typeof root === 'string' && root in THEMES
                ? (root as ThemeId)
                : null;
            }),
          };
        })()
      : {}),
  };
}

export interface SimulateOfflineOptions {
  /** Fresh external-time sample at return; null = disconnected. */
  trustedSample?: TrustedTimeSample | null;
  /** Device wall clock at return (diagnosis / lastSavedAt only). */
  deviceNowMs?: number;
  /**
   * Internal deterministic simulations only. The player boot path
   * must pass false explicitly; omitting options keeps the historic
   * simulation harness contract and is never used by App.
   */
  legacySimulation?: boolean;
  /** V3.89 defection absence shield: true (default) for the
   * player's own away months; a caretaker shadow passes false. */
  absenceShield?: boolean;
}

function zeroAwayReport(window: AbsenceWindow): AwayReportData {
  return {
    elapsedSeconds: 0,
    daysElapsed: 0,
    wasCapped: false,
    goldEarnedByShops: 0,
    resourcesProduced: {},
    populationDelta: 0,
    biggestPriceMove: null,
    payrollPaid: 0,
    arrearsAdded: 0,
    births: 0,
    cvsFiled: 0,
    marriages: 0,
    housingGranted: 0,
    faxesSent: 0,
    absence: {
      clockTrust: window.trust,
      trusted: window.trusted,
      declarationAr: window.declarationAr,
      limitsAr: absenceLimitsAr(),
      rawElapsedSeconds: window.rawElapsedSeconds,
      productionSeconds: 0,
      dailySettlements: 0,
      monthlySettlements: 0,
      dailyWagePaidSilver: 0,
      chainTradeQty: 0,
      shieldedDefections: 0,
      shieldFloor: 0,
      shieldUntilDay: 0,
      goldDelta: 0,
      reputationDelta: 0,
    },
  };
}

export function simulateOfflineProgress(
  saved: PersistedSaveData,
  now: number,
  options?: SimulateOfflineOptions
): {
  restored: PersistedSaveData;
  awayReport: AwayReportData | null;
  absenceWindow: AbsenceWindow;
} {
  const deviceNowMs = Math.trunc(options?.deviceNowMs ?? now);
  const legacySimulation = options?.legacySimulation ?? options === undefined;
  // V3.279: only the exact persisted mark counts, and only on the
  // player path — internal simulations manufacture their own window.
  const forfeitedPendingAnchor =
    !legacySimulation && saved.absenceForfeitPendingAnchor === true;
  const absenceWindow = resolveAbsenceWindow({
    lastSavedAtMs: saved.lastSavedAt,
    trustedSavedAtMs: saved.trustedSavedAt,
    deviceNowMs,
    trustedSample: options?.trustedSample ?? null,
    legacySimulation,
    forfeitedPendingAnchor,
  });
  const rawElapsedSeconds = absenceWindow.rawElapsedSeconds;
  const wasCapped = absenceWindow.wasCapped;
  const elapsedSeconds = absenceWindow.elapsedSeconds;
  const settlementNowMs = absenceWindow.trusted
    ? (options?.trustedSample?.serverNowMs ?? deviceNowMs)
    : deviceNowMs;

  if (elapsedSeconds <= 0) {
    if (absenceWindow.pending) {
      // Untrusted/disconnected: grant nothing and, crucially, do not
      // advance either anchor. The same window can still be settled
      // honestly when connectivity returns; advancing lastSavedAt
      // here would erase it or reward a moved device clock.
      return {
        restored: stampSaveIntegrity({ ...saved }),
        awayReport: zeroAwayReport(absenceWindow),
        absenceWindow,
      };
    }
    const restored: PersistedSaveData = {
      ...saved,
      lastSavedAt: deviceNowMs,
    };
    if (forfeitedPendingAnchor && options?.trustedSample) {
      // V3.279: first trusted sample after the waiver is the new
      // anchor; everything before it stays waived forever.
      restored.trustedSavedAt = options.trustedSample.serverNowMs;
      delete restored.absenceForfeitPendingAnchor;
    } else if (absenceWindow.trusted && options?.trustedSample) {
      restored.trustedSavedAt = options.trustedSample.serverNowMs;
    } else if (
      absenceWindow.trust === 'untrusted-no-anchor' &&
      options?.trustedSample
    ) {
      // Migration anchor: prove future absences from now on, grant
      // nothing for the unprovable past window.
      restored.trustedSavedAt = options.trustedSample.serverNowMs;
    } else if (legacySimulation) {
      delete restored.trustedSavedAt;
      delete restored.absenceForfeitPendingAnchor;
    }
    // Forfeited + still offline: restored keeps the mark (spread
    // above) and the inert old anchor; entry is not gated again.
    return {
      restored: stampSaveIntegrity(restored),
      awayReport:
        (absenceWindow.trust === 'untrusted-no-anchor' &&
          absenceWindow.deviceElapsedSeconds >= AWAY_MODAL_MIN_SECONDS) ||
        (forfeitedPendingAnchor && options?.trustedSample)
          ? zeroAwayReport(absenceWindow)
          : null,
      absenceWindow,
    };
  }

  // Mega-audit Tier 6 (F4): ONE seeded rng stream for the whole
  // offline simulation. The seed derives only from the save's own
  // identity and the away window's length, so the same save restored
  // after the same elapsed time replays bit-for-bit — the audit's
  // failed determinism gate (§3.8) is now a testable invariant
  // (tests/offline-determinism-test.ts). The stream is threaded into
  // every randomized decision below: citizen reconciliation, the
  // monthly processor (health, mortality, inheritance, spending,
  // conversations) and the bourse rollover. Live play never builds
  // this stream; its defaults stay Math.random.
  const offlineSeed = hashSeedString(
    [
      saved.trustedSavedAt ?? saved.lastSavedAt,
      saved.day,
      saved.totalMonths ?? 0,
      saved.nextCitizenId ?? 0,
      saved.gold,
      saved.population,
      Array.isArray(saved.citizens) ? saved.citizens.length : 0,
      Array.isArray(saved.citizens)
        ? saved.citizens.reduce(
            (sum, c) => sum + (c.id ?? 0) * 31 + (c.wealth ?? 0),
            0
          )
        : 0,
    ].join('|')
  );
  const offlineStream = createSeededRngWithState(
    typeof saved.offlineRngState === 'number' && Number.isFinite(saved.offlineRngState)
      ? saved.offlineRngState >>> 0
      : offlineSeed);
  const offlineRng = offlineStream.next;

  // Mega-audit Tier 6 (F4, second half): the engine's id counters are
  // module-level (police records, ledger entries, decrees, private
  // ads) — a second restore in the same process would keep counting
  // from wherever the first restore stopped and mint different ids
  // for identical events. Reseed each counter to EXACTLY the highest
  // suffix in the save being restored, before anything below mints.
  reseedPoliceRecordSeq(saved.policeRecords, saved.counterHighWater?.police);
  reseedGoldLedgerCounter(saved.ledger, saved.counterHighWater?.goldLedger);
  reseedDecreeCounter(saved.decrees);
  reseedPrivateAdSeq(saved.privateAds, saved.counterHighWater?.privateAd);

  // Mega-audit Tier 3 (E2/E3/E4/E8): the offline restore used to spread
  // the raw save's warehouse/prices/volumes verbatim and trust its
  // gold, population, day and months — the same forged values hydrate
  // now rejects sailed through the "while you were away" path instead.
  // Every input crosses the shared cleaning pass first, exactly as in
  // hydrateGameState.
  const cleanedDayMonths = cleanDayAndMonths(saved.day, saved.totalMonths);
  const startDay = cleanedDayMonths.day;
  let nextCubes: Cube[] = sanitizeCubesOnHydrate(saved.cubes, settlementNowMs);
  let nextWarehouse = sanitizeWarehouseOnHydrate(saved.warehouse);
  let nextGold = cleanAmount(saved.gold);
  const startPopulation = capPopulationForHydrate(
    saved.population,
    nextCubes,
    Array.isArray(saved.citizens) ? saved.citizens.length : 0
  );
  let nextPopulation = startPopulation;
  let nextReputation =
    typeof saved.reputation === 'number' && Number.isFinite(saved.reputation)
      ? Math.max(0, Math.min(100, saved.reputation))
      : STARTING_REPUTATION;
  let nextHungerFlag = saved.hungerFlag;
  const offlineLevel: 1 | 2 = saved.level === 2 ? 2 : 1;
  let nextPrices = sanitizePricesOnHydrate(saved.prices, offlineLevel);
  let nextPreviousPrices = sanitizePricesOnHydrate(
    saved.previousPrices,
    offlineLevel
  );
  // Mega-audit Tier 6 (F5): the bourse's memory rides the offline
  // days too — every offline rollover below appends its close.
  let nextPriceHistory = sanitizeBourseHistoryOnHydrate(saved.priceHistory, 1, true);
  let nextStockHistory = sanitizeBourseHistoryOnHydrate(saved.stockHistory, 0);
  let nextSoldHistory = sanitizeBourseHistoryOnHydrate(saved.soldHistory, 0);
  let nextBourseCoverDays = sanitizeCoverDaysOnHydrate(saved.bourseCoverDays);
  let nextMarketStory = sanitizeMarketStoryOnHydrate(saved.marketStory);
  let nextDailyBought = sanitizeTradeVolumesOnHydrate(saved.dailyBought);
  let nextDailySold = sanitizeTradeVolumesOnHydrate(saved.dailySold);
  let nextTicker = saved.tickerMessage;
  let nextVillagesJoined = cleanVillagesJoined(saved.villagesJoined);
  let nextCitizenWealth = cleanAmount(saved.citizenWealth);
  const startArrears = cleanAmount(saved.arrears);
  let nextArrears = startArrears;
  let nextLastPayroll: PayrollRecord | null = saved.lastPayroll ?? null;
  let nextInflationIndex = computeInflationIndex(nextPrices);
  // «السوق يعضّ» 4-أ: `let`, not `const` — an offline liquidation's
  // closure sale appends real treasury entries, and the دفتر must
  // carry them exactly like a live day's.
  let nextLedger: LedgerEntry[] = Array.isArray(saved.ledger)
    ? [...saved.ledger]
    : [];

  // Element 6.2 & H6: Monotonic totalMonths + sanitize citizens, private plots & ads BEFORE offline production
  // Tier 3: startTotalMonths comes from the cleaned day/months pair.
  const startTotalMonths = cleanedDayMonths.totalMonths;
  let nextTotalMonths = startTotalMonths;

  const savedPoliceRecords: PoliceRecord[] = Array.isArray(saved.policeRecords)
    ? saved.policeRecords
    : [];
  const savedOfficeFaxes: OfficeFax[] = sanitizeOfficeFaxesOnHydrate(
    saved.officeFaxes
  );

  const hydratedCitizens = sanitizeCitizensOnHydrate(
    saved.citizens,
    startTotalMonths,
    nextCubes,
    startPopulation,
    nextCitizenWealth,
    savedPoliceRecords,
    offlineRng
  );
  let nextCitizens = hydratedCitizens.citizens;
  let nextCitizenId = Math.max(
    hydratedCitizens.nextCitizenId,
    Math.min(
      hydratedCitizens.nextCitizenId + 1_000_000,
      typeof saved.nextCitizenId === 'number' && Number.isFinite(saved.nextCitizenId)
        ? Math.floor(saved.nextCitizenId)
        : 1
    )
  );
  nextCitizenWealth = hydratedCitizens.citizenWealth;
  let nextPoliceRecords = hydratedCitizens.policeRecords;
  let nextOfficeFaxes: OfficeFax[] = [...savedOfficeFaxes];

  // Sanitize private plots, land requests & ads before offline staffing/production
  const cleanPrivate = sanitizePrivateLandOnHydrate(
    nextCubes,
    nextCitizens,
    saved.landRequests
  );
  nextCubes = sanitizeBankCubesOnHydrate(cleanPrivate.cubes, startTotalMonths);
  let nextLandRequests = cleanPrivate.landRequests;
  let nextInvestmentContracts = sanitizeInvestmentContractsOnHydrate(
    saved.investmentContracts,
    new Set(nextCitizens.map((c) => c.id))
  );

  const initialPrivateAds: PrivateAd[] = Array.isArray(saved.privateAds)
    ? saved.privateAds
    : [];
  const syncedAds = syncPrivateAds({
    cubes: nextCubes,
    citizens: nextCitizens,
    privateAds: initialPrivateAds,
    totalMonths: startTotalMonths,
    minimumWageGold: migrateMinimumWageGold(saved.minimumWageGold),
  });
  let nextPrivateAds = syncedAds.privateAds;
  nextCitizens = syncedAds.citizens;

  let nextLastMonthStats = sanitizeLastMonthStats(saved.lastMonthStats);
  // V3.460: a pending import from before the absence carries
  // through it (only with its paid sink); a month settled inside
  // the window replaces it with that month's own pending units.
  let nextLastImportedFoodUnits =
    nextLastMonthStats.importSink > 0
      ? cleanCounter(saved.lastImportedFoodUnits, 1_000_000)
      : 0;
  let nextMonthlyBusinessTax =
    typeof saved.monthlyBusinessTax === 'number' &&
    Number.isFinite(saved.monthlyBusinessTax)
      ? Math.max(0, Math.floor(saved.monthlyBusinessTax))
      : 0;
  // V3.479: bounded to the months lived before the absence — a
  // forged future guard drops to never-ran, so the offline months
  // spend and pay the allowance instead of freezing.
  let nextLastSpentMonth = cleanLastSpentMonth(
    saved.lastSpentMonth,
    startTotalMonths
  );

  let nextPalaceOfPeople: PalaceOfPeople = sanitizePalaceOfPeopleOnHydrate(
    saved.palaceOfPeople,
    PALACE_START_GOLD
  );
  let nextEternalRecord = sanitizeEternalRecordOnHydrate(saved.eternalRecord);
  // First-session fix S3: the departure record enters the offline
  // window sanitized; the window's own departures are collected for
  // the away report (S3b) by diffing against this starting book.
  let nextDepartureRecord = sanitizeDepartureRecordOnHydrate(
    saved.departureRecord
  );
  const departureIdsAtWindowStart = new Set(
    nextDepartureRecord.map((r) => r.citizenId)
  );
  let nextLastDeathMonth =
    typeof saved.lastDeathMonth === 'number' &&
    Number.isFinite(saved.lastDeathMonth)
      ? Math.trunc(saved.lastDeathMonth)
      : -1;
  let nextBankTrust =
    typeof saved.bankTrust === 'number'
      ? Math.max(0, Math.min(100, Math.floor(saved.bankTrust)))
      : TRUST_START;
  let nextBankLoans: BankLoan[] = sanitizeBankLoansOnHydrate(saved.bankLoans);
  // Sheikh fix (audit item 3): the same qard-hasan migration as the
  // live hydrate, applied before the offline months run — the
  // increase an old contract already collected above its principal
  // is refunded palace → treasury (capped by the palace's real
  // gold), and land pledge markers naming no live contract are
  // released (the Istisna' facility's own marker is preserved).
  const bankMigrationRefund = Math.min(
    bankLoanMigrationRefundDue(saved.bankLoans),
    nextPalaceOfPeople.gold
  );
  if (bankMigrationRefund > 0) {
    nextPalaceOfPeople = {
      ...nextPalaceOfPeople,
      gold: nextPalaceOfPeople.gold - bankMigrationRefund,
    };
    nextGold += bankMigrationRefund;
  }
  const livePledgeLoanIds = new Set(
    nextBankLoans.filter((l) => l.status === 'active').map((l) => l.id)
  );
  nextCubes = nextCubes.map((c) =>
    c.collateralLoanId != null &&
    c.collateralLoanId !== ISTISNA_COLLATERAL_ID &&
    !livePledgeLoanIds.has(c.collateralLoanId)
      ? { ...c, collateralLoanId: null }
      : c
  );
  // Board queue #2: the Istisna' contract + the valve's monthly
  // construction counters thread the offline months, sanitized once
  // here (the contract's repayable is recomputed from its identity,
  // never trusted from the file).
  let nextConstructionIstisna = sanitizeConstructionIstisnaOnHydrate(
    saved.constructionIstisna
  );
  const nextValveConstructionMonth =
    typeof saved.valveConstructionMonth === 'number' &&
    Number.isFinite(saved.valveConstructionMonth)
      ? Math.max(0, Math.trunc(saved.valveConstructionMonth))
      : 0;
  const nextValveConstructionReleased =
    typeof saved.valveConstructionReleased === 'number' &&
    Number.isFinite(saved.valveConstructionReleased)
      ? Math.max(0, Math.trunc(saved.valveConstructionReleased))
      : 0;
  let nextPeoplesBank: PeoplesBank = saved.peoplesBank
    ? sanitizePeoplesBankOnHydrate(saved.peoplesBank)
    : {
        gold: BANK_START_GOLD,
        portfolio: {},
        totalTrades: 0,
        lastTradeMonth: null,
        lastTradeAr: null,
      };
  // V3.480: bounded to the months lived before the absence — a
  // forged future stamp drops to never-warned, so the offline
  // months can warn instead of staying silent forever.
  let nextLastBankNetWorthWarnMonth = cleanWarnMonth(
    saved.lastBankNetWorthWarnMonth,
    startTotalMonths
  );
  const nextTaxPolicy: TaxPolicy = sanitizeTaxPolicyOnHydrate(saved.taxPolicy);
  // Politics substrate: the offline months run under the same flag
  // the save carries (absent = off, exactly as the live rollover).
  const nextPoliticsEnabled = saved.politicsEnabled === true;
  // Board repair V1: the wage system threads the offline months —
  // sanitized once here (a pending switch resolves inside the
  // processor at its boundary), the floor at its migrated live
  // value, and the treasury's silver purse beside the gold.
  let nextSalarySystem = sanitizeSalarySystemOnHydrate(
    saved.salarySystem,
    startTotalMonths
  );
  // S1 — King's Currency, sanitized once here; offline boundaries
  // levy and convert through the processor, but NEVER accrue play
  // (offline is survival, not growth — DECISIONS.md).
  let nextKingsCoin = sanitizeKingsCoinOnHydrate(saved.kingsCoin, startTotalMonths);
  // Scenario S2 — the fund book + mission progress, sanitized once
  // here when the save carries the flag on; offline days and
  // months observe through the same engine as live play.
  let nextScenario =
    saved.scenarioEnabled === true
      ? sanitizeScenarioStateOnHydrate(saved.scenario, startDay)
      : undefined;
  let nextTreasurySilver =
    typeof saved.treasurySilver === 'number' &&
    Number.isFinite(saved.treasurySilver)
      ? Math.min(99.5, Math.max(0, Math.round(saved.treasurySilver * 2) / 2))
      : 0;
  let nextMinimumWageGold = migrateMinimumWageGold(saved.minimumWageGold);
  let nextWorldDemand = sanitizeWorldDemandState(saved.worldDemand);
  let nextWageIndex = sanitizeWageIndexState(saved.wageIndex);
  let nextKingdomPath = sanitizeKingdomPathState(saved.kingdomPath);
  let nextDefection = saved.defection ? sanitizeDefectionBookOnHydrate(saved.defection, startTotalMonths) : undefined;
  let nextEconomyShadow = sanitizeEconomyShadow(saved.economyShadow);
  let nextDecrees: Decree[] = sanitizeDecreesOnHydrate(saved.decrees);
  let nextAdvisorBriefing: AdvisorBriefing | null = saved.advisorBriefing ?? null;

  // Prompt 7 Element 5: Sanitize provinceEvents & arrival camp before offline loops (provinces always derived fresh)
  let nextProvinceEvents: ProvinceEvent[] = sanitizeProvinceEventsOnHydrate(
    saved.provinceEvents,
    nextCubes.length
  );
  let currentProvinces = computeProvinces({
    cubes: nextCubes,
    citizens: nextCitizens,
    population: nextPopulation,
    totalMonths: nextTotalMonths,
  });
  const savedEmbassyCubeIds = new Set<number>(
    Array.isArray(saved.embassyPlots)
      ? saved.embassyPlots
          .filter((p) => p && typeof p.cubeId === 'number')
          .map((p) => p.cubeId)
      : []
  );
  const hydratedCamp = sanitizeArrivalCampOnHydrate(
    nextCitizens,
    nextCubes,
    startTotalMonths,
    saved.camp,
    savedEmbassyCubeIds.size > 0 ? savedEmbassyCubeIds : undefined
  );
  nextCitizens = hydratedCamp.citizens;
  let nextCamp = hydratedCamp.camp;
  let nextPendingArrivals = hydratedCamp.pendingArrivals;
  const offlineProvinceEvents: ProvinceEvent[] = [];

  const pricesBeforeAway = { ...nextPrices };
  const resourcesProduced: Partial<Record<TradedResourceKey, number>> = {};
  const startGold = nextGold;
  const startTreasurySilver = nextTreasurySilver;
  const startArrearsSilver =
    startArrears * 100 + (nextSalarySystem.unpaidSilver ?? 0);
  // V3.449: owners' unpaid private-wage debt, exact silver, so the
  // return report can name its net change beside the crown arrears.
  const privateArrearsSilverOf = (ads: typeof nextPrivateAds) =>
    ads.reduce((a, ad) =>
      a + Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 +
      Math.min(99.5, Math.max(0, Math.round((ad.unpaidWageSilver ?? 0) * 2) / 2)), 0);
  const startPrivateArrearsSilver = privateArrearsSilverOf(nextPrivateAds);
  const startReputation = nextReputation;
  let nextLivePressure: Partial<Record<TradedResourceKey, number>> = {};
  if (saved.livePressure && typeof saved.livePressure === 'object') {
    for (const key of TRADED_RESOURCES) {
      const value = saved.livePressure[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        nextLivePressure[key] = Math.max(-10, Math.min(10, value));
      }
    }
  }
  let nextBourseReceipts = saved.bourseReceipts;
  let nextPrayerBonusPool = sanitizePrayerBonusPoolOnHydrate(
    saved.prayerBonusPool
  );
  // V3.93 defection shield: satisfaction-driven shrink during the
  // whole absence may take at most max(1, 10% of the starting
  // population). Deaths are not defections and are never shielded;
  // growth is not clamped. A still-active shield from a previous
  // return can only raise the floor.
  const absenceShieldAllowance = Math.max(
    1,
    Math.floor(startPopulation * 0.1)
  );
  // V3.477: a previous shield raises this floor only inside its
  // granted window — a forged far-future shield raises nothing.
  const previousAbsenceShield = cleanAbsenceShield(
    saved.absenceShieldFloor,
    saved.absenceShieldUntilDay,
    startDay,
    Math.max(startPopulation, Array.isArray(saved.citizens) ? saved.citizens.length : 0)
  );
  const absenceShieldFloor = Math.max(
    saved.level === 1 ? LEVEL_1_POPULATION_FLOOR : 0,
    startPopulation - absenceShieldAllowance,
    previousAbsenceShield && previousAbsenceShield.untilDay >= startDay
      ? previousAbsenceShield.floor
      : 0
  );
  let shieldedDefections = 0;
  // V3.934: the shield count is distinct people prevented, never a
  // daily sum — summing each day's gap re-counted the same people
  // (36 citizens reported 177 prevented). Track a no-shield
  // counterfactual population mirroring every non-shield change;
  // prevented = actual − counterfactual, kept at its peak.
  let counterfactualPopulation = startPopulation;
  const shieldPopFloor =
    saved.level === 1 ? LEVEL_1_POPULATION_FLOOR : 0;
  // V3.898: monthly frozen ready households count once per absence —
  // the same family frozen two months is one prevented departure.
  const countedShieldedHouseholds = new Set<number>();
  let dailySettlements = 0;
  let monthlySettlements = 0;
  let dailyWagePaidSilver = 0;
  // V3.449: private wages settled in the window (daily loop +
  // monthly boundary), exact silver — reported once, owner-funded.
  let privateWagePaidSilver = 0;
  let chainTradeQty = 0;

  nextCitizenWealth = sumCitizenWealth(nextCitizens);

  // V3.93: chain + non-chain production run the same live tick
  // sequence for the whole bounded absence, interleaved with daily
  // and monthly settlement below. No 12-hour stop, no batch path.
  let nextChains = sanitizeChainStateOnHydrate(saved.chains, nextCubes, nextCitizens, nextTotalMonths);
  const nextBridges = sanitizeBridges(saved.bridges);
  // V5 Prompt 10 (E3): the population-cause ledger + the away window's
  // own cause totals. Offline uses the SAME rules as live play (the
  // daily people rollover, the clamped materializing reconcile, and the
  // unified monthly processor), so every offline delta is named too.
  let nextPopulationLedger = sanitizePopulationLedgerOnHydrate(
    saved.populationLedger
  );
  // V5 Prompt 11: inheritance state rides the same offline months — the
  // processor settles estates by the identical rules (survival, not
  // growth: settlement moves existing gold, it creates none).
  let nextEstates = sanitizeEstatesOnHydrate(saved.estates, nextEternalRecord);
  let nextCemetery = sanitizeCemeteryOnHydrate(saved.cemetery, nextEternalRecord);
  let nextInheritanceTrusts = sanitizeTrustsOnHydrate(
    saved.inheritanceTrusts,
    nextCitizens,
    nextPalaceOfPeople.heldEstates,
    nextEstates
  );
  // Chain Step 3 (B29): the faraid state rides the offline months by
  // the identical rules — silver trusts canonical (folded x100 from
  // gold only for pre-B29 saves), AssetShare ledger and offers
  // sanitized against the living registry and the real map.
  const offlineCitizensById = new Map(nextCitizens.map((c) => [c.id, c]));
  const offlineCubeIds = new Set(nextCubes.map((c) => c.id));
  let nextInheritanceTrustsSilver: Record<number, number> =
    saved.inheritanceTrustsSilver !== undefined
      ? sanitizeTrustsSilverOnHydrate(
          saved.inheritanceTrustsSilver,
          nextCitizens,
          nextPalaceOfPeople.heldEstates * SILVER_PER_GOLD +
            (nextPalaceOfPeople.silver ?? 0),
          nextEstates
        )
      : Object.fromEntries(
          Object.entries(nextInheritanceTrusts).map(([k, v]) => [
            k,
            v * SILVER_PER_GOLD,
          ])
        );
  let nextAssetShares = sanitizeAssetSharesOnHydrate(
    saved.assetShares,
    offlineCubeIds,
    offlineCitizensById,
    nextTotalMonths,
    nextEternalRecord,
    nextDepartureRecord
  );
  let nextShareOffers = sanitizeShareOffersOnHydrate(
    saved.shareOffers,
    offlineCubeIds,
    offlineCitizensById,
    nextAssetShares
  );
  // Chain Step 3 (Step-5 hooks): decision log + culture cache ride
  // the offline months the same way (culture echoed untouched).
  let nextDecisionLog = sanitizeDecisionLogOnHydrate(saved.decisionLog);
  const offlineCulture = sanitizeCultureOnHydrate(
    saved.cultureVector,
    saved.cultureLedger
  );
  let nextCultureVector = offlineCulture.vector;
  let nextCultureLedger = offlineCulture.ledger;
  // Chain Step 3, element 7 (Mizan م7): the snapshot ring rides the
  // offline months the same way (measured fresh at each boundary).
  let nextMizanSnapshots = sanitizeMizanSnapshotsOnHydrate(saved.mizanSnapshots);
  // Mizan م4: the wage-pressure market state rides the offline
  // months the same way (evolved fresh at each boundary).
  let nextWagePressure = sanitizeWagePressureOnHydrate(saved.wagePressure);
  for (const cube of nextCubes) {
    if (cube.residenceRight) {
      cube.residenceRight = sanitizeResidenceRight(
        cube.residenceRight,
        offlineCitizensById,
        nextTotalMonths
      );
    }
  }
  const offlineInheritance = {
    settled: 0,
    toHeirs: 0,
    toPalace: 0,
    toHeirsSilver: 0,
    toPalaceSilver: 0,
    newGraves: 0,
  };
  // V5 Prompt 12: health state rides the same offline months — the
  // processor treats and buries by the identical rules (survival, not
  // growth: treatment moves existing gold, it creates none).
  let nextHealth = sanitizeHealthStateOnHydrate(saved.health, nextCubes);
  const offlineHealth = { newCases: 0, recovered: 0, treated: 0, deaths: 0 };
  const offlineCauses = { births: 0, arrivals: 0, deaths: 0, emigrated: 0 };
  // ── V3.93 chronological absence equation ─────────────────────────
  // Segment by segment to each midnight: live production/chain/
  // instant-bourse ticks for that segment, then the live day
  // rollover in live order, then the monthly processor exactly at
  // its boundary, then that day's daily wage. Nothing is produced
  // for the whole window first and settled afterwards.
  let births = 0;
  let cvsFiled = 0;
  let marriages = 0;
  let housingGranted = 0;
  let faxesSent = 0;
  let citizenSpentTotal = 0;
  let businessTaxTotal = 0;
  let loanInstallmentsPaid = 0;
  let loanDeferredAdded = 0;
  let bankTradesCount = 0;
  let payrollPaid = 0;
  const offlineDeaths: DeceasedRecord[] = [];
  const startClock = sanitizeClockOnHydrate(saved.clock);
  const offlineClockStep = advanceClock(startClock, elapsedSeconds);
  let nextClock = startClock;
  const daysElapsed = offlineClockStep.daysWrapped;
  let nextDay = startDay;
  const startWholesaleToTreasuryGold =
    nextChains.totals.wholesaleToTreasuryGold ?? 0;

  const runAbsenceMonth = (
    monthBoundaryDay: number,
    skipBriefing: boolean
  ) => {
    monthlySettlements += 1;
    const mp = runMonthlyProcessor({
      cubes: nextCubes,
      warehouse: nextWarehouse,
      prices: nextPrices,
      inflationIndex: nextInflationIndex,
      population: nextPopulation,
      gold: nextGold,
      arrears: nextArrears,
      salaryMode: nextSalarySystem.mode,
      salarySystem: nextSalarySystem,
      kingsCoin: nextKingsCoin,
      level: saved.level,
      treasurySilver: nextTreasurySilver,
      minimumWageGold: nextMinimumWageGold,
      worldDemand: nextWorldDemand,
      wageIndex: nextWageIndex,
      kingdomPath: nextKingdomPath,
      defection: nextDefection,
      satisfaction: saved.satisfaction,
      reputation: nextReputation,
      absenceShield: options?.absenceShield !== false,
      borderOpen: saved.borderOpen !== false,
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
      palaceOfPeople: nextPalaceOfPeople,
      bankTrust: nextBankTrust,
      bankLoans: nextBankLoans,
      peoplesBank: nextPeoplesBank,
      constructionIstisna: nextConstructionIstisna,
      dailyBought: nextDailyBought,
      dailySold: nextDailySold,
      lastBankNetWorthWarnMonth: nextLastBankNetWorthWarnMonth,
      taxPolicy: nextTaxPolicy,
      politicsEnabled: nextPoliticsEnabled,
      decrees: nextDecrees,
      advisorBriefing: nextAdvisorBriefing,
    ...(saved.advisorDailySnapshot
      ? {
          advisorDailySnapshot: takeAdvisorDaySnapshot(
            nextDay,
            cleanAmount(nextGold),
            nextPopulation,
            nextCubes,
            nextTreasurySilver
          ),
        }
      : {}),
      provinces: currentProvinces,
      camp: nextCamp,
      provinceEvents: nextProvinceEvents,
      embassyCubeIds: savedEmbassyCubeIds.size > 0 ? savedEmbassyCubeIds : undefined,
      hungerFlag: nextHungerFlag,
      skipBriefing,
      isOffline: true,
      dailySettlement: 'live',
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
      citizenLearningEnabled: saved.citizenLearningEnabled === true,
      movementLayerEnabled: saved.movementLayerEnabled === true,
      scenarioEnabled: saved.scenarioEnabled === true,
      scenario: nextScenario,
      cultureVector: nextCultureVector,
      cultureLedger: nextCultureLedger,
      mizanSnapshots: nextMizanSnapshots,
      wagePressure: nextWagePressure,
      health: nextHealth,
      chains: nextChains,
      populationLedger: nextPopulationLedger,
      day: monthBoundaryDay,
      now: settlementNowMs,
      rng: offlineRng,
      priceHistory: nextPriceHistory,
      stockHistory: nextStockHistory,
    });
    nextChains = mp.chains;
    nextPopulationLedger = mp.populationLedger;
    nextEstates = mp.estates;
    nextCemetery = mp.cemetery;
    nextInheritanceTrusts = mp.inheritanceTrusts;
    nextInheritanceTrustsSilver = mp.inheritanceTrustsSilver;
    nextAssetShares = mp.assetShares;
    nextShareOffers = mp.shareOffers;
    nextDecisionLog = mp.decisionLog;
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
    offlineHealth.newCases += mp.summary.health.newCases;
    offlineHealth.recovered += mp.summary.health.recovered;
    offlineHealth.treated += mp.summary.health.treated;
    offlineHealth.deaths += mp.summary.health.deaths;
    offlineInheritance.settled += mp.summary.inheritance.settled;
    offlineInheritance.toHeirs += mp.summary.inheritance.toHeirs;
    offlineInheritance.toPalace += mp.summary.inheritance.toPalace;
    offlineInheritance.toHeirsSilver += mp.summary.inheritance.toHeirsSilver;
    offlineInheritance.toPalaceSilver += mp.summary.inheritance.toPalaceSilver;
    offlineInheritance.newGraves += mp.summary.inheritance.newGraves;
    offlineCauses.births += mp.summary.populationCauses.births;
    offlineCauses.arrivals += mp.summary.populationCauses.arrivals;
    offlineCauses.deaths += mp.summary.populationCauses.deaths;
    offlineCauses.emigrated += mp.summary.populationCauses.emigrated;
    // V3.934: mirror the month's non-shield population change into
    // the counterfactual; frozen households leave only there.
    counterfactualPopulation += mp.population - nextPopulation;
    for (const h of mp.summary.defection.shieldedHouseholds) {
      if (countedShieldedHouseholds.has(h.householdId)) continue;
      countedShieldedHouseholds.add(h.householdId);
      counterfactualPopulation = Math.max(
        shieldPopFloor, counterfactualPopulation - h.members
      );
    }
    shieldedDefections = Math.max(
      shieldedDefections,
      Math.max(0, mp.population - counterfactualPopulation)
    );
    nextTotalMonths = mp.totalMonths;
    // Shadow runtime: annual advance after the month, once at each
    // multiple of 12; never touches game balances/population.
    nextEconomyShadow = advanceEconomyShadow(
      nextEconomyShadow,
      nextTotalMonths,
      `${saved.trustedSavedAt ?? saved.lastSavedAt}|${saved.nextCitizenId ?? 0}|${Array.isArray(saved.citizens) ? saved.citizens.map((c) => c.id ?? 0).join(',') : ''}`
    );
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
    nextCitizens = mp.citizens;
    nextCitizenId = mp.nextCitizenId;
    nextOfficeFaxes = mp.officeFaxes;
    nextPoliceRecords = mp.policeRecords;
    nextLastMonthStats = mp.lastMonthStats;
    nextLastImportedFoodUnits = cleanCounter(mp.importedFoodUnits, 1_000_000);
    nextMonthlyBusinessTax = mp.monthlyBusinessTax;
    nextLandRequests = mp.landRequests;
    nextInvestmentContracts = mp.investmentContracts ?? nextInvestmentContracts;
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
    currentProvinces = mp.provinces;
    nextCamp = mp.camp;
    nextPendingArrivals = mp.pendingArrivals;
    nextProvinceEvents = mp.provinceEvents;
    nextEternalRecord = mp.eternalRecord;
    nextDepartureRecord = mp.departureRecord;
    nextLastDeathMonth = mp.lastDeathMonth;
    if (mp.deaths.length > 0) {
      offlineDeaths.push(...mp.deaths);
    }
    if (mp.addedProvinceEvents.length > 0) {
      offlineProvinceEvents.push(...mp.addedProvinceEvents);
    }
    if (mp.offlineBankStats) {
      loanInstallmentsPaid += mp.offlineBankStats.loanInstallmentsPaid;
      loanDeferredAdded += mp.offlineBankStats.loanDeferredAdded;
      bankTradesCount += mp.offlineBankStats.bankTradesCount;
    }

    // Mega-audit Tier 4 (D2): the level-1 population floor binds the
    // offline path too. The clamp above only floors the population
    // the processor STARTS from — deaths inside the month (mortality
    // and disease) could still carry a level-1 kingdom to zero while
    // the king was away, where live play floors at 5 (people.ts).
    // The floor is restored after every processor month; restored
    // citizens are arrivals/births, named in the causes and the
    // population ledger like every other offline movement.
    if (saved.level === 1 && nextPopulation < LEVEL_1_POPULATION_FLOOR) {
      const recFloor = reconcileCitizens({
        citizens: nextCitizens,
        nextCitizenId,
        population: LEVEL_1_POPULATION_FLOOR,
        totalMonths: nextTotalMonths,
        citizenWealth: nextCitizenWealth,
        policeRecords: nextPoliceRecords,
        rng: offlineRng,
        currentDay: monthBoundaryDay,
        houseUnitsByCube: countHouseUnitsByCube(nextCubes),
        standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId(nextCubes, nextCitizens),
        workingIds: workingCitizenIds(nextCubes, nextCitizens, nextTotalMonths),
      });
      nextCitizens = recFloor.citizens;
      nextCitizenId = recFloor.nextCitizenId;
      nextCitizenWealth = recFloor.citizenWealth;
      nextPoliceRecords = recFloor.policeRecords;
      nextPopulation = LEVEL_1_POPULATION_FLOOR;
      births += recFloor.birthsCount;
      offlineCauses.births += recFloor.birthsCount;
      offlineCauses.arrivals += recFloor.arrivalsCount;
      nextPopulationLedger = recordPopulationCauses(
        nextPopulationLedger,
        nextTotalMonths,
        {
          births: recFloor.birthsCount,
          arrivals: recFloor.arrivalsCount,
          deaths: 0,
          emigrated: 0,
        }
      );
    }

    // V3.358: boundary settlement only. mp.paid in live-daily mode
    // also carries the month's accumulated daily wages, which this
    // report already names in dailyWagePaidSilver — counting both
    // showed the same wages twice as «رواتب حدود الشهور».
    payrollPaid += mp.boundaryPaidSilver / 100;
    privateWagePaidSilver += Math.round(mp.summary.privateWagesPaid * 100);
    births += mp.summary.births;
    cvsFiled += mp.summary.cvsFiled;
    marriages += mp.summary.marriages;
    housingGranted += mp.summary.housingGranted;
    faxesSent += mp.summary.faxesSent;
    citizenSpentTotal += mp.citizenSpentTotal;
    businessTaxTotal += mp.businessTaxCollected;

    nextLedger.push(...mp.ledgerItems);
  };

  // V3.599: absence settles prayers like the live tick — the world
  // lived (wages/production/daily) but prayerLog got no lines at
  // all for prayers during the absence (Instinct 44min closed:
  // dhuhr/asr/maghrib/isha + fajr missing). Each crossed prayer
  // selects attendees at its own minute and applies completion.
  let nextPrayerLog = sanitizePrayerLogOnHydrate(saved.prayerLog);
  let nextLastPrayerTriggerKey =
    typeof saved.lastPrayerTriggerKey === 'string'
      ? saved.lastPrayerTriggerKey
      : null;
  if (saved.activePrayer && !saved.activePrayer.logged) {
    nextPrayerLog = appendPrayerLog(nextPrayerLog, {
      day: saved.activePrayer.day,
      key: saved.activePrayer.key,
      attendance: saved.activePrayer.completedCitizenIds?.length ?? 0,
    });
  }
  let absenceElapsed = 0;
  let firstDayRollover = true;
  while (absenceElapsed < elapsedSeconds) {
    const secondsToMidnight = Math.max(
      1,
      Math.ceil(
        (CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY - nextClock.secondsOfDay) /
          CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
      )
    );
    const segmentSeconds = Math.min(
      elapsedSeconds - absenceElapsed,
      secondsToMidnight
    );
    const segment = advanceAbsenceProduction({
      cubes: nextCubes,
      warehouse: nextWarehouse,
      chains: nextChains,
      population: nextPopulation,
      citizens: nextCitizens,
      prices: nextPrices,
      livePressure: nextLivePressure,
      bourseReceipts: nextBourseReceipts,
      prayerBonusPool: nextPrayerBonusPool,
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
      kingdomPath: nextKingdomPath,
      bridges: nextBridges,
      privateAds: nextPrivateAds,
      day: nextDay,
      totalMonths: nextTotalMonths,
      startTotalGameMinutes:
        (startClock.totalGameSeconds +
          absenceElapsed * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK) /
        60,
      seconds: segmentSeconds,
    });
    nextCubes = segment.cubes;
    nextWarehouse = segment.warehouse;
    nextChains = segment.chains;
    nextCitizens = segment.citizens;
    nextPrices = segment.prices;
    // V3.471: absence instant trades moved prices inside the
    // segment — the index reads the segment's closing prices.
    nextInflationIndex = computeInflationIndex(nextPrices);
    nextLivePressure = segment.livePressure;
    nextBourseReceipts = segment.bourseReceipts;
    nextPrayerBonusPool = segment.prayerBonusPool;
    nextGold = segment.gold.gold;
    nextTreasurySilver = segment.gold.treasurySilver ?? nextTreasurySilver;
    nextCitizenWealth = segment.gold.citizenWealth;
    nextPalaceOfPeople = segment.gold.palaceOfPeople;
    nextPeoplesBank = segment.gold.peoplesBank;
    nextLedger = segment.gold.ledger;
    chainTradeQty += segment.chainTradeQty;
    for (const key of TRADED_RESOURCES) {
      const amount = segment.producedByResource[key] ?? 0;
      if (amount > 0) {
        resourcesProduced[key] = (resourcesProduced[key] ?? 0) + amount;
      }
    }
    absenceElapsed += segmentSeconds;
    const segmentStartMinuteOfDay = nextClock.secondsOfDay / 60;
    const segmentStartTotalMinutes = totalGameMinutes(nextClock);
    nextClock = advanceClock(nextClock, segmentSeconds).clock;
    {
      const segmentEndMinuteOfDay =
        segmentStartMinuteOfDay +
        (segmentSeconds * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK) / 60;
      const staffedMosques = getStaffedMosqueCubes(
        nextCubes, nextPopulation, nextCitizens
      );
      if (staffedMosques.length > 0) {
        for (const entry of getPrayerTimesForDay(nextDay)) {
          if (
            entry.minute <= segmentStartMinuteOfDay ||
            entry.minute > segmentEndMinuteOfDay
          ) continue;
          const triggerKey = makePrayerTriggerKey(nextDay, entry.key);
          if (nextLastPrayerTriggerKey === triggerKey) continue;
          nextLastPrayerTriggerKey = triggerKey;
          const attendees = selectPrayerAttendees(
            {
              clock: nextClock, cubes: nextCubes,
              totalMonths: nextTotalMonths, population: nextPopulation,
              citizens: nextCitizens,
            },
            staffedMosques, undefined, entry.key, entry.minute
          );
          const prayerAbsMinute =
            segmentStartTotalMinutes +
            (entry.minute - segmentStartMinuteOfDay);
          const attendeeByCitizen = new Map(
            attendees.map((a) => [a.citizenId, a])
          );
          if (attendees.length > 0) {
            nextCitizens = nextCitizens.map((c) => {
              const attendee = attendeeByCitizen.get(c.id);
              if (!attendee) return c;
              const withMemory = addCitizenMemory(
                {
                  ...c,
                  prayerBuffUntil: Math.max(
                    c.prayerBuffUntil ?? 0,
                    prayerAbsMinute + PRAYER_BUFF_DURATION_MINUTES
                  ),
                },
                {
                  month: nextTotalMonths, kind: 'prayer_attended',
                  cubeId: attendee.mosqueCubeId, amount: null,
                }
              );
              return {
                ...withMemory,
                mood: computeCitizenMood(withMemory, nextTotalMonths),
              };
            });
          }
          nextPrayerLog = appendPrayerLog(nextPrayerLog, {
            day: nextDay, key: entry.key,
            attendance: attendees.length,
          });
        }
      }
    }
    if (segmentSeconds < secondsToMidnight) break;

    // Midnight crossed: the live day rollover, in live order.
    nextDay += 1;
    dailySettlements += 1;
    const dayTaxMoodDelta = computeTaxMoodDelta(
      nextTaxPolicy,
      nextCitizenWealth,
      nextPopulation
    );
    const populationBeforeDay = nextPopulation;
    const peopleRes = processDayRolloverPeople(
      nextCubes,
      nextWarehouse,
      nextPopulation,
      nextReputation,
      saved.level,
      dayTaxMoodDelta,
      nextCitizens,
      nextTotalMonths,
      { defectionShieldFloor: absenceShieldFloor }
    );
    nextWarehouse = peopleRes.warehouse;
    if (peopleRes.citizens) nextCitizens = peopleRes.citizens;
    nextPopulation = peopleRes.population;
    nextReputation = peopleRes.reputation;
    nextHungerFlag = peopleRes.hungerFlag;
    // V3.934: distinct prevented people via the counterfactual —
    // growth mirrors, unshielded shrink loss applies there in full.
    {
      const growth = Math.max(0, peopleRes.population - populationBeforeDay);
      const unshieldedCandidate =
        peopleRes.population - peopleRes.shieldedDefections;
      const loss = Math.max(0, populationBeforeDay - unshieldedCandidate);
      counterfactualPopulation = Math.max(
        shieldPopFloor, counterfactualPopulation + growth - loss
      );
      shieldedDefections = Math.max(
        shieldedDefections,
        Math.max(0, peopleRes.population - counterfactualPopulation)
      );
    }

    // Materialise today's population change today (live order), so
    // tomorrow's staffing, food, wages and prices read real people.
    if (nextCitizens.length !== nextPopulation) {
      const prevBeforeRec = nextCitizens;
      const rec = reconcileCitizens({
        citizens: nextCitizens,
        nextCitizenId,
        population: nextPopulation,
        totalMonths: nextTotalMonths,
        citizenWealth: nextCitizenWealth,
        policeRecords: nextPoliceRecords,
        rng: offlineRng,
        currentDay: nextDay,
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
      if (rec.departedCitizens.length > 0) {
        nextDepartureRecord = appendDepartureRecords(
          nextDepartureRecord,
          rec.departedCitizens.map((c) =>
            buildDepartureRecord(c, prevBeforeRec, nextTotalMonths, 'conditions')
          )
        );
      }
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
        if (emigTx.ok) nextPalaceOfPeople = emigTx.state.palaceOfPeople;
      }
      births += rec.birthsCount;
      cvsFiled += rec.cvsFiledCount;
      offlineCauses.births += rec.birthsCount;
      offlineCauses.arrivals += rec.arrivalsCount;
      offlineCauses.emigrated += rec.emigratedCount;
      nextPopulationLedger = recordPopulationCauses(
        nextPopulationLedger,
        nextTotalMonths,
        {
          births: rec.birthsCount,
          arrivals: rec.arrivalsCount,
          emigrated: rec.emigratedCount,
        }
      );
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
      const exitedSilver = sweepExitedCitizenSilver(
        prevBeforeRec,
        nextCitizens
      );
      if (exitedSilver > 0) {
        const swept = purseAdd(
          { gold: nextGold, silver: nextTreasurySilver },
          exitedSilver
        );
        nextGold = swept.gold;
        nextTreasurySilver = swept.silver;
      }
    }

    const dailyMatch = runDailyLaborMatching({
      citizens: nextCitizens,
      cubes: nextCubes,
      population: nextPopulation,
      totalMonths: nextTotalMonths,
      privateAds: nextPrivateAds,
      minimumWageGold: nextMinimumWageGold,
      wagePressure: nextWagePressure.factors,
    });
    nextCitizens = dailyMatch.citizens;
    nextPrivateAds = dailyMatch.privateAds;

    // Daily bourse close. Instant chain trades already moved prices
    // in their own seconds and are not fed into daily volumes again.
    const prevCoverDaysOffline = nextBourseCoverDays;
    const coverDaysOffline = computeBourseCoverDays({
      warehouse: nextWarehouse,
      population: nextPopulation,
      soldHistory: nextSoldHistory,
    });
    const rollBoughtOff = { ...nextDailyBought };
    const rollSoldOff = { ...nextDailySold };
    if (firstDayRollover && saved.liveInstantToday) {
      for (const k of Object.keys(rollBoughtOff) as TradedResourceKey[]) {
        rollBoughtOff[k] = Math.max(
          0,
          (rollBoughtOff[k] ?? 0) - (saved.liveInstantToday.bought?.[k] ?? 0)
        );
        rollSoldOff[k] = Math.max(
          0,
          (rollSoldOff[k] ?? 0) - (saved.liveInstantToday.sold?.[k] ?? 0)
        );
      }
    }
    firstDayRollover = false;
    const bourseRes = rolloverBoursePrices(
      nextPrices,
      rollBoughtOff,
      rollSoldOff,
      saved.level,
      offlineRng,
      coverDaysOffline
    );
    nextPrices = bourseRes.prices;
    nextPreviousPrices = bourseRes.previousPrices;
    nextTicker = bourseRes.tickerMessage;
    nextInflationIndex = bourseRes.inflationIndex;
    const histRes = pushBourseDayHistory(
      nextPriceHistory,
      nextStockHistory,
      nextPrices,
      nextWarehouse
    );
    nextPriceHistory = histRes.priceHistory;
    nextStockHistory = histRes.stockHistory;
    nextSoldHistory = pushBourseSoldHistory(nextSoldHistory, nextDailySold);
    nextBourseCoverDays = coverDaysOffline;
    const storyCtxOffline = {
      day: nextDay,
      month: nextTotalMonths,
      stockOf: (resource: TradedResourceKey) =>
        Math.max(0, Math.floor(nextWarehouse[resource] ?? 0)),
    };
    nextMarketStory = appendMarketStory(nextMarketStory, [
      ...buildPriceMoveEntries(bourseRes.moves, storyCtxOffline),
      ...buildScarcityEntries(
        prevCoverDaysOffline,
        coverDaysOffline,
        saved.level,
        storyCtxOffline
      ),
    ]);
    nextDailyBought = createEmptyTradeVolumes();
    nextDailySold = createEmptyTradeVolumes();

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
        true
      );
    }
    if (solvency.story.length > 0) {
      nextMarketStory = appendMarketStory(nextMarketStory, solvency.story);
    }

    // Monthly heartbeat exactly at its boundary, before the new
    // month's first daily wage — the live order.
    if ((nextDay - 1) % MONTH_DAYS === 0 && nextDay > 1) {
      const finalDay = startDay + daysElapsed;
      const laterBoundary =
        Math.floor((finalDay - 1) / MONTH_DAYS) >
        Math.floor((nextDay - 1) / MONTH_DAYS);
      runAbsenceMonth(nextDay, laterBoundary);
    }

    // Daily wages settle on their own day, never compressed into a
    // future month at the boundary.
    if (nextSalarySystem.mode === 'daily') {
      const dayOfMonth = ((nextDay - 1) % MONTH_DAYS) + 1;
      const citizensBeforeDaily = nextCitizens;
      const dailyRes = settleDailyWageDay({
        citizens: nextCitizens,
        cubes: nextCubes,
        population: nextPopulation,
        minimumWageGold: nextMinimumWageGold,
        taxPolicy: nextTaxPolicy,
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
      dailyWagePaidSilver += dailyRes.paidSilver;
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
        nextLedger = [
          ...nextLedger,
          {
            id: `absence-wage-${nextDay}-${nextLedger.length + 1}`,
            day: nextDay,
            kind: item.kind,
            amount: item.amount,
            amountSilver: item.amountSilver,
            ...(item.memoSilver !== undefined ? { memoSilver: item.memoSilver } : {}),
            labelAr: item.labelAr,
          },
        ];
      }
      // V3.205: private workers are paid today too, exact silver.
      {
        const privDaily = runPrivatePayroll({
          citizens: nextCitizens, privateAds: nextPrivateAds,
          totalMonths: nextTotalMonths, taxPolicy: nextTaxPolicy,
          availableGrantSilver: nextGold * 100 + nextTreasurySilver,
          cadence: 'daily', dayOfMonth,
        });
        nextCitizens = privDaily.citizens; nextPrivateAds = privDaily.privateAds;
        privateWagePaidSilver += Math.round(privDaily.privateWagesPaid * 100);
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
            solvent:
              cube.privateSolvency?.state !== 'illiquid' &&
              cube.privateSolvency?.state !== 'insolvent',
          };
          break;
        }
      }
      const obs = observeScenarioDay(nextScenario, nextKingsCoin, {
        day: nextDay,
        totalMonths: nextTotalMonths,
        level: saved.level,
        homelessResidents,
        business,
        kingTransferToBusinessSilver: 0,
      });
      nextScenario = obs.scenario;
      nextKingsCoin = obs.coin;
    }

    // Independent-village loyalty, after the day's real reputation.
    for (let i = 0; i < nextCubes.length; i++) {
      const c = nextCubes[i];
      if (!c.isVillage || c.owner === 'player') continue;
      if (
        isAdjacentToOwned(nextCubes, c) &&
        nextReputation >= VILLAGE_JOIN_MIN_REPUTATION
      ) {
        c.villageLoyaltyDays += 1;
        if (c.villageLoyaltyDays >= VILLAGE_JOIN_REQUIRED_DAYS) {
          c.owner = 'player';
          c.isVillage = false;
          c.themeId = 'house';
          c.secondThemeId = 'house';
          c.builtAt = settlementNowMs;
          c.secondBuiltAt = settlementNowMs;
          nextVillagesJoined += 1;
          if (c.villageName) {
            nextTicker = STRINGS.bourse.tickerVillageJoined(c.villageName);
          }
          const curEventMonth =
            Math.floor((Math.max(1, nextDay) - 1) / MONTH_DAYS) + 1;
          const prevProvs = currentProvinces;
          currentProvinces = computeProvinces({
            cubes: nextCubes,
            citizens: nextCitizens,
            population: nextPopulation,
            totalMonths: nextTotalMonths,
          });
          const joinedProv = findProvinceForCube(currentProvinces, c.id);
          const provTitle = formatProvinceTitle(
            joinedProv ? joinedProv.nameAr : PALACE_PROVINCE_NAME
          );
          const joinLabel = c.villageName
            ? `انضمت قرية ${c.villageName} إلى ${provTitle}`
            : `انضمت قرية جديدة إلى ${provTitle}`;
          const joinAdditions: ProvinceEvent[] = [
            createProvinceEvent(
              'village_joined',
              curEventMonth,
              c.id,
              joinLabel
            ),
            ...diffProvincesForEvents(
              prevProvs,
              currentProvinces,
              curEventMonth
            ),
          ];
          const recEv = recordProvinceEvents(
            nextProvinceEvents,
            joinAdditions
          );
          nextProvinceEvents = recEv.events;
          if (recEv.added.length > 0) {
            offlineProvinceEvents.push(...recEv.added);
          }
        }
      } else {
        c.villageLoyaltyDays = 0;
      }
    }

    // Daily food-need history, one real entry per settled day.
    const dayFoodAgg = aggregateDailyFood({
      warehouse: nextWarehouse,
      population: nextPopulation,
      citizens: nextCitizens,
      totalMonths: nextTotalMonths,
      // V3.622: a stopped heavy seat does no heavy labor in absence
      // either — same working law as the live day rollover.
      workingIds: workingCitizenIds(nextCubes, nextCitizens, nextTotalMonths),
    });
    nextCitizens = nextCitizens.map((c) => {
      const score = dayFoodAgg.scores.get(c.id);
      return score === undefined
        ? c
        : { ...c, needHistory7: appendNeedHistory7(c.needHistory7, score) };
    });
  }
  const nextTickInDay = Math.floor(
    nextClock.secondsOfDay / CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
  );
  const goldEarnedByShops = Math.max(
    0,
    (nextChains.totals.wholesaleToTreasuryGold ?? 0) -
      startWholesaleToTreasuryGold
  );

  const arrearsAdded = Math.max(0, nextArrears - startArrears);
  nextCitizenWealth = sumCitizenWealth(nextCitizens);

  // Prompt 7 Element 5.3: Final camp & province event reconciliation after offline loops (covers sub-month away periods)
  const finalProvinces = computeProvinces({
    cubes: nextCubes,
    citizens: nextCitizens,
    population: nextPopulation,
    totalMonths: nextTotalMonths,
  });
  const finalCampSync = syncArrivalCamp(
    nextCitizens,
    nextCubes,
    nextTotalMonths,
    nextCamp.cubeId,
    savedEmbassyCubeIds.size > 0 ? savedEmbassyCubeIds : undefined
  );
  nextCitizens = finalCampSync.citizens;
  nextCamp = finalCampSync.camp;
  nextPendingArrivals = finalCampSync.pendingArrivals;

  const finalEventMonth = Math.max(
    1,
    Math.floor((Math.max(1, nextDay) - 1) / MONTH_DAYS) + 1
  );
  const finalDiffEvs: ProvinceEvent[] = diffProvincesForEvents(
    currentProvinces,
    finalProvinces,
    finalEventMonth
  );
  if (nextPendingArrivals > 0) {
    const palaceCube = findPalaceCube(nextCubes);
    const campRefCubeId = nextCamp.cubeId ?? palaceCube?.id ?? 0;
    finalDiffEvs.push(
      createProvinceEvent(
        'camp_full',
        finalEventMonth,
        campRefCubeId,
        `مخيم الوصول ممتلئ — ${newcomersCountAr(nextPendingArrivals)} في الطريق، ومفيش معاد مضمون`
      )
    );
  }
  if (finalDiffEvs.length > 0) {
    const recFinal = recordProvinceEvents(nextProvinceEvents, finalDiffEvs);
    nextProvinceEvents = recFinal.events;
    if (recFinal.added.length > 0) {
      offlineProvinceEvents.push(...recFinal.added);
    }
  }

  // Element 6.1 & H5: On return, if deferredDue > 0 after offline months, warn king (merged via offline flood control)
  const activeLoanOnReturn = nextBankLoans.find((l) => l.status === 'active');
  if (activeLoanOnReturn && activeLoanOnReturn.deferredDue > 0 && monthlySettlements > 0) {
    nextOfficeFaxes = appendOrMergeFaxes(
      nextOfficeFaxes,
      [
        {
          id: `fax-bank-offline-${nextTotalMonths}`,
          month: nextTotalMonths,
          office: 'bank',
          textAr: `تراكمت أقساط بقيمة ${formatGoldAmountAr(activeLoanOnReturn.deferredDue)} أثناء غيابك — تُدفع\nمع قسط الشهر القادم`,
          status: 'unread',
        },
      ],
      true
    );
    if (nextOfficeFaxes.length > 30) {
      nextOfficeFaxes = nextOfficeFaxes.slice(nextOfficeFaxes.length - 30);
    }
  }

  const trimmedLedger = trimLedgerEntries(nextLedger);

  const finalTaxMoodDelta = computeTaxMoodDelta(
    nextTaxPolicy,
    nextCitizenWealth,
    nextPopulation
  );
  const finalEval = computeNeedsAndSatisfaction(
    nextCubes,
    nextWarehouse,
    nextPopulation,
    nextHungerFlag,
    finalTaxMoodDelta,
    nextCitizens,
    nextTotalMonths
  );
  // Mega-audit Tier 2 (S3): proportional arrears penalty (people.ts),
  // identical to the live and monthly paths.
  // V3.1535: arrears silver settles in half steps to 99.5 — keep
  // the half here too, or returning from absence deducts less
  // than the live face for the same pool.
  const finalSatisfaction = applyArrearsPenalty(
    finalEval.satisfaction,
    nextArrears +
      Math.min(99.5, Math.max(0, Math.round((nextSalarySystem.unpaidSilver ?? 0) * 2) / 2)) / 100,
    nextPopulation
  );

  let biggestPriceMove: PriceMoveSummary | null = null;
  if (daysElapsed > 0) {
    for (const res of TRADED_RESOURCES) {
      const before = pricesBeforeAway[res];
      const after = nextPrices[res];
      const pct = before > 0 ? ((after - before) / before) * 100 : 0;
      if (
        !biggestPriceMove ||
        Math.abs(pct) > Math.abs(biggestPriceMove.percentChange)
      ) {
        biggestPriceMove = {
          resource: res,
          previousPrice: before,
          newPrice: after,
          percentChange: pct,
        };
      }
    }
  }

  const returnShieldAllowance = Math.max(
    1,
    Math.floor(nextPopulation * 0.1)
  );
  const returnShieldFloor = Math.max(
    saved.level === 1 ? LEVEL_1_POPULATION_FLOOR : 0,
    nextPopulation - returnShieldAllowance
  );
  const returnShieldUntilDay = nextDay + (daysElapsed >= 1 ? 7 : 2);
  const restored: PersistedSaveData = {
    ...saved,
    version: SAVE_VERSION,
    cubes: nextCubes,
    warehouse: nextWarehouse,
    gold: cleanAmount(nextGold),
    population: nextPopulation,
    satisfaction: finalSatisfaction,
    reputation: nextReputation,
    hungerFlag: nextHungerFlag,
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
    ...(nextBourseReceipts ? { bourseReceipts: nextBourseReceipts } : {}),
    prayerBonusPool: nextPrayerBonusPool,
    prayerLog: nextPrayerLog,
    lastPrayerTriggerKey: nextLastPrayerTriggerKey,
    activePrayer: null,
    prayerBanner: null,
    bridges: nextBridges,
    liveInstantToday: undefined,
    tickerMessage: nextTicker,
    villagesJoined: nextVillagesJoined,
    citizenWealth: nextCitizenWealth,
    arrears: nextArrears,
    salarySystem: nextSalarySystem,
    kingsCoin: nextKingsCoin,
    minimumWageGold: nextMinimumWageGold,
    worldDemand: nextWorldDemand,
    wageIndex: nextWageIndex,
    kingdomPath: nextKingdomPath,
    ...(nextDefection ? { defection: nextDefection } : {}),
    ...(nextEconomyShadow ? { economyShadow: nextEconomyShadow } : {}),
    personalGoal: sanitizePersonalGoalState(saved.personalGoal) ?? createPersonalGoalState(),
    // V3.281: absence never mints or burns recorded diamonds; the
    // balance crosses the window cleaned, exactly as hydrate reads it.
    adminDiamondCredit: cleanDiamondCredit(saved.adminDiamondCredit),
    // V3.457: absence neither grants nor revokes — grant bookkeeping
    // and hotel guests cross the window cleaned, as hydrate reads.
    ...(sanitizeClaimedGrantIdsOnHydrate(saved.claimedGrantIds).length > 0
      ? { claimedGrantIds: sanitizeClaimedGrantIdsOnHydrate(saved.claimedGrantIds) }
      : {}),
    ...(cleanPromoInstant(saved.promoProExpiresAt) !== undefined
      ? { promoProExpiresAt: cleanPromoInstant(saved.promoProExpiresAt) }
      : {}),
    ...(saved.promoProPermanent === true ? { promoProPermanent: true } : {}),
    ...(cleanPromoInstant(saved.promoProRevokedAppliedAt) !== undefined
      ? { promoProRevokedAppliedAt: cleanPromoInstant(saved.promoProRevokedAppliedAt) }
      : {}),
    ...(sanitizePromoSkinGrantsOnHydrate(saved.promoSkinGrants).length > 0
      ? { promoSkinGrants: sanitizePromoSkinGrantsOnHydrate(saved.promoSkinGrants) }
      : {}),
    ...(sanitizeHotelGuestsOnHydrate(saved.hotelGuests).length > 0
      ? { hotelGuests: sanitizeHotelGuestsOnHydrate(saved.hotelGuests) }
      : {}),
    // V3.476: claim guards cross absence cleaned, never as a lock.
    lastMarketClaimAt: cleanClaimInstant(saved.lastMarketClaimAt),
    lastEmbassyPaymentAt: cleanClaimInstant(saved.lastEmbassyPaymentAt),
    treasurySilver: nextTreasurySilver,
    lastPayroll: nextLastPayroll,
    dailyShopGold: 0,
    inflationIndex: nextInflationIndex,
    // V3.480: the inflation warn stamp crosses absence cleaned
    // (the ...saved spread above would carry a forged future
    // stamp straight through).
    lastInflationWarnMonth: cleanWarnMonth(saved.lastInflationWarnMonth, startTotalMonths + 1),
    ledger: trimmedLedger,
    citizens: nextCitizens,
    nextCitizenId,
    totalMonths: nextTotalMonths,
    officeFaxes: nextOfficeFaxes,
    policeRecords: nextPoliceRecords,
    lastMonthStats: nextLastMonthStats,
    ...(nextLastImportedFoodUnits > 0 && nextLastMonthStats.importSink > 0
      ? { lastImportedFoodUnits: nextLastImportedFoodUnits }
      : {}),
    monthlyBusinessTax: nextMonthlyBusinessTax,
    landRequests: nextLandRequests,
    ...(nextInvestmentContracts.length
      ? { investmentContracts: nextInvestmentContracts }
      : {}),
    ...(saved.supplyContracts?.length
      ? { supplyContracts: sanitizeSupplyContractsOnHydrate(saved.supplyContracts, new Set(nextCitizens.map((c) => c.id))) }
      : {}),
    ...(saved.materialRequests?.length
      ? { materialRequests: sanitizeMaterialRequestsOnHydrate(saved.materialRequests) }
      : {}),
    privateAds: nextPrivateAds,
    lastSpentMonth: nextLastSpentMonth,
    palaceOfPeople: nextPalaceOfPeople,
    bankTrust: nextBankTrust,
    bankLoans: nextBankLoans,
    peoplesBank: nextPeoplesBank,
    constructionIstisna: nextConstructionIstisna,
    valveConstructionMonth: nextValveConstructionMonth,
    valveConstructionReleased: nextValveConstructionReleased,
    lastBankNetWorthWarnMonth: nextLastBankNetWorthWarnMonth,
    advisorBriefing: nextAdvisorBriefing,
    taxPolicy: nextTaxPolicy,
    decrees: nextDecrees,
    camp: nextCamp,
    pendingArrivals: nextPendingArrivals,
    provinceEvents: nextProvinceEvents,
    eternalRecord: nextEternalRecord,
    departureRecord: nextDepartureRecord,
    lastDeathMonth: nextLastDeathMonth,
    chains: nextChains,
    // V3.96: absence production/transport/sale reconciles into the one
    // authority before the restored save exists — no bypass.
    materialLedger: reconcileMaterialLedger(
      {
        cubes: nextCubes, warehouse: nextWarehouse, chains: nextChains,
        reservedByResource: sanitizeReservedOnHydrate(saved.reservedByResource),
      },
      saved.materialLedger, nextChains.tick),
    offlineRngState: offlineStream.state(),
    counterHighWater: {
      police: Math.max(saved.counterHighWater?.police ?? 1, policeRecordSeqHighWater()),
      goldLedger: Math.max(saved.counterHighWater?.goldLedger ?? 1, goldLedgerSeqHighWater()),
      privateAd: Math.max(saved.counterHighWater?.privateAd ?? 1, privateAdSeqHighWater()),
    },
    populationLedger: nextPopulationLedger,
    estates: nextEstates,
    cemetery: nextCemetery,
    inheritanceTrusts: nextInheritanceTrusts,
    inheritanceTrustsSilver: nextInheritanceTrustsSilver,
    assetShares: nextAssetShares,
    shareOffers: nextShareOffers,
    decisionLog: nextDecisionLog,
    citizenLearningEnabled: saved.citizenLearningEnabled === true ? true : undefined,
    movementLayerEnabled: saved.movementLayerEnabled === true ? true : undefined,
    scenarioEnabled: saved.scenarioEnabled === true ? true : undefined,
    scenario: nextScenario,
    cultureVector: nextCultureVector,
    cultureLedger: nextCultureLedger,
    mizanSnapshots: nextMizanSnapshots,
    wagePressure: nextWagePressure,
    health: nextHealth,
    reservedByResource: sanitizeReservedOnHydrate(saved.reservedByResource),
    ...(saved.appliedMarketReceiptIds && saved.appliedMarketReceiptIds.length > 0
      ? {
          appliedMarketReceiptIds: sanitizeAppliedReceiptIdsOnHydrate(
            saved.appliedMarketReceiptIds
          ),
        }
      : {}),
    lastSavedAt: deviceNowMs,
    absenceShieldFloor: returnShieldFloor,
    absenceShieldUntilDay: returnShieldUntilDay,
  };
  if (absenceWindow.trusted && options?.trustedSample) {
    restored.trustedSavedAt = options.trustedSample.serverNowMs;
  } else if (legacySimulation) {
    delete restored.trustedSavedAt;
    delete restored.absenceForfeitPendingAnchor;
  }
  if (!nextEconomyShadow) delete restored.economyShadow;
  // H5: Ensure derived `provinces` is NEVER carried through into persisted save data
  delete (restored as unknown as Record<string, unknown>).provinces;
  // Tier 3: the restore rewrote the save — restamp it so the next load
  // verifies the system-produced content, not the pre-away original.
  stampSaveIntegrity(restored);

  // First-session fix S3b: the departures written during this window —
  // the final departure book minus the book the window started with.
  const offlineDepartures = nextDepartureRecord.filter(
    (r) => !departureIdsAtWindowStart.has(r.citizenId)
  );

  const awayReport: AwayReportData | null =
    rawElapsedSeconds >= AWAY_MODAL_MIN_SECONDS
      ? {
          elapsedSeconds,
          daysElapsed,
          wasCapped,
          goldEarnedByShops,
          resourcesProduced,
          populationDelta: nextPopulation - startPopulation,
          biggestPriceMove,
          payrollPaid,
          arrearsAdded,
          births,
          cvsFiled,
          marriages,
          housingGranted,
          faxesSent,
          citizenSpentTotal,
          businessTaxTotal,
          loanInstallmentsPaid,
          loanDeferredAdded,
          bankTradesCount,
          provinceEvents: offlineProvinceEvents,
          ...(offlineDeaths.length > 0 ? { deaths: offlineDeaths } : {}),
          // First-session fix S3b: the away window's emigrants, NAMED
          // with their why-band — every departure record written since
          // the window opened, at the same standard as deaths above.
          ...(offlineDepartures.length > 0
            ? { emigrated: offlineDepartures }
            : {}),
          // V5 Prompt 10 (E3): the away window's population movement,
          // fully named — net of these causes === populationDelta above.
          populationCauses: { ...offlineCauses },
          // V5 Prompt 11: estates settled while away, named with amounts.
          ...(offlineInheritance.settled > 0
            ? {
                inheritance: {
                  ...offlineInheritance,
                  unburied: getCemeteryStats(nextCemetery, nextCubes).queued,
                },
              }
            : {}),
          // V5 Prompt 12: the away window's health, named with counts.
          ...(offlineHealth.newCases > 0 ||
          offlineHealth.recovered > 0 ||
          offlineHealth.deaths > 0
            ? {
                health: {
                  ...offlineHealth,
                  sickNow: nextCitizens.filter((c) => c.illness).length,
                },
              }
            : {}),
          absence: {
            clockTrust: absenceWindow.trust,
            trusted: absenceWindow.trusted,
            declarationAr: absenceWindow.declarationAr,
            limitsAr: absenceLimitsAr(),
            rawElapsedSeconds,
            productionSeconds: elapsedSeconds,
            dailySettlements,
            monthlySettlements,
            dailyWagePaidSilver,
            chainTradeQty,
            shieldedDefections,
            shieldFloor: returnShieldFloor,
            shieldUntilDay: returnShieldUntilDay,
            goldDelta: cleanAmount(nextGold) - startGold,
            silverDelta: nextTreasurySilver - startTreasurySilver,
            arrearsDeltaSilver:
              nextArrears * 100 +
              (nextSalarySystem.unpaidSilver ?? 0) -
              startArrearsSilver,
            privateWagePaidSilver,
            privateArrearsDeltaSilver:
              privateArrearsSilverOf(nextPrivateAds) -
              startPrivateArrearsSilver,
            reputationDelta: Math.round(nextReputation - startReputation),
          },
        }
      : null;

  return { restored, awayReport, absenceWindow };
}
