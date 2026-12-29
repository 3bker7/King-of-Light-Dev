import { runAgingAndMilestones } from './aging';
import { newcomersCountAr } from './countNounAr';
import { computeUpkeepDue, runClassMonthlyPass, runUpkeep, CLOSURE_NO_SALE_MONTHS } from './classes';
import { sellClosedBusinessStock } from './closureSale';
import { addToPrivateBooks, snapshotPrivateBooks } from './privateBooks';
import { pickPartnerSyndicate, settleInvestmentContractsMonth, wageBillProtectionByCitizen } from './investmentFinance';
import { runMonthlyToolService, type ToolServiceStats } from './toolService';
import {
  runLivingAllowance,
  type LivingAllowanceResult,
} from './livingAllowance';
import {
  runMizanDetectors,
  MIZAN_SNAPSHOT_RING,
  type MizanDetectorReport,
} from './mizanDetectors';
import { assetBasketIndex, foodBasketIndex } from './pricing';
import { computeWaitingByTheme } from './laborOffice';
import {
  appendOrMergeFaxes,
  computeAdvisorBriefing,
} from './advisor';
import { syncArrivalCamp } from './arrivalCamp';
import { processBankMonth } from './bank';
import {
  createConstructionIstisna,
  istisnaOverdue,
  processIstisnaMonth,
} from './construction';
import {
  countHouseUnitsByCube,
  standingHomeCubeIdByCitizenId,
  reconcileCitizens,
  sumCitizenWealth,
} from './citizens';
import {
  logDecree,
  measureDecreeActuals,
  trimDecrees,
} from './decrees';
import {
  formatTransferLabelAr,
  transferGold,
  transferSilverExact,
  type GoldStateSlice,
} from './goldLedger';
import {
  DISEASE_BY_ID,
  runHealthPass,
  sanitizeHealthStateOnHydrate,
} from './health';
import { runHousingOffice } from './housingOffice';
import {
  formatSilverAmountAr,
  runInheritancePass,
  sanitizeCemeteryOnHydrate,
  sanitizeEstatesOnHydrate,
  sanitizeTrustsOnHydrate,
  sanitizeTrustsSilverOnHydrate,
} from './inheritance';
import {
  sanitizeAssetSharesOnHydrate,
  sanitizeShareOffersOnHydrate,
} from './assetShares';
import {
  appendDecisionLog,
  recordCultureEvidence,
  sanitizeCultureOnHydrate,
  sanitizeDecisionLogOnHydrate,
} from './priors';
import { MOVEMENT_EVENT_DIMS } from './localModel/cultureVocabulary';
import {
  buildWorldSnapshot,
  foldMonthlyLearning,
  generateModelMonthlyConversations,
} from './modelWiring';
import { applyMonthlyInstitutions } from './institutions';
import { runLaborMatching } from './laborOffice';
import { runMarriageOffice } from './marriageOffice';
import {
  countWorkingPrivateEmployees,
  countWorkingPrivateEmployeesAtCube,
  workingCitizenIds,
} from './workerCounts';
import {
  appendDepartureRecords,
  buildDepartureRecord,
  processDeaths,
} from './mortality';
import {
  settleArrearsPool,
  settleDailyWageDay,
  settleMonthlyAdvance,
  sweepExitedCitizenSilver,
  type WageArrearsPool,
  type WageSettlementResult,
} from './wageSettlement';
import { formatSilverAr, purseAdd, purseValueSilver, SILVER_PER_GOLD } from './silver';
import { createWorldDemandState, runWorldDemandMonth } from './worldDemand';
import { createWageIndexState, evolveWageIndex } from './wageIndex';
import { evolveKingdomPathMonth, marketHHIFromOwners, monopolyShareFromSlots, pathEffects, sanitizeKingdomPathState } from './pathMemory';
import {
  evolveWagePressure,
  genesisWagePressure,
} from './wagePressure';
import { SALARY_SWITCH_LOCK_MONTHS, THEMES } from './constants';
import { applyArrearsPenalty, computeNeedsAndSatisfaction } from './people';
import {
  addCitizenMemory,
  computeKingdomCulturePressure,
  computeOpinionDrift,
  runPeerContactsPass,
} from './personality';
import { generateMonthlyConversations } from './conversations';
import { growSkillsForMonth } from './skills';
import {
  cleanupEmigratedPrivateOwners,
  runPrivateLaborMatching,
  runPrivatePayroll,
  syncPrivateAds,
} from './privateJobs';
import {
  businessTaxPayable,
  ownerReserveGold,
  processPrivateConstruction,
  resolveLandRequest,
  runMonthlyLandRequests,
} from './privateLand';
import { snapshotStalledChainSlots } from './businessSignals';
import { computeStaffing, findPalaceCube, makeSlotKey } from './production';
import {
  computeProvinces,
  createProvinceEvent,
  diffProvincesForEvents,
  recordProvinceEvents,
} from './provinces';
import { cleanLastSpentMonth, createZeroLastMonthStats, runCitizenSpending } from './spending';
import { computeCitizenMood, moodOpinionPull } from './decisions';
import {
  recordPopulationCauses,
  sanitizePopulationLedgerOnHydrate,
} from './family';
import { computeTaxMoodDelta, DEFAULT_TAX_POLICY } from './taxPolicy';
import {
  executeReadyDefectionExits,
  runDefectionMonth,
  type DefectionBook,
} from './defection';
import { createEmptyChainState, CHAIN_RESOURCE_KEYS } from './chains';
import type {
  AdvisorBriefing,
  ArrivalCamp,
  AssetShareRecord,
  BankLoan,
  ConstructionIstisna,
  BourseHistoryMap,
  CemeteryState,
  ChainState,
  Citizen,
  Cube,
  CultureEvidenceLedger,
  CultureVector,
  DecisionRecord,
  DeceasedRecord,
  DepartureRecord,
  Decree,
  EstateRecord,
  HealthState,
  LastMonthStats,
  MizanMonthSnapshot,
  WagePressureState,
  SlotIndex,
  ThemeId,
  InvestmentContract,
  LandRequest,
  LedgerEntry,
  OfficeFax,
  PalaceOfPeople,
  PayrollRecord,
  SalarySystemMode,
  SalarySystemState,
  PeoplesBank,
  PoliceRecord,
  PopulationMonthCauses,
  PriceMap,
  PrivateAd,
  ProjectTaxStatement,
  Province,
  ProvinceEvent,
  ShareOffer,
  KingsCoinState,
  ScenarioState,
  WageIndexState,
  KingdomPathState,
  WorldDemandState,
  TaxPolicy,
  Warehouse,
} from './types';
import {
  applyWageLevy,
  creditFeesToMissionFund,
  kingsCoinMonthlyBoundary,
} from './kingsCoin';
import {
  recordFeeLine,
  recordLevyLine,
  recordPayoutLines,
  recordSurplusLine,
} from './scenarioFund';
import {
  countAbleUnemployed,
  createScenarioState,
  markMissionsPaid,
  missionIdByPaymentId,
  observeScenarioMonth,
} from './scenarioMissions';

const MAX_STORED_FAXES = 30;

export interface MonthlyProcessorInput {
  cubes: Cube[];
  warehouse: Warehouse;
  prices: PriceMap;
  inflationIndex: number;
  population: number;
  gold: number;
  arrears: number;
  // Tier 4 wage system: the king's chosen cadence. Undefined keeps
  // the legacy 100% dues for direct callers and older tests.
  salaryMode?: SalarySystemMode;
  // Board repair V1: the full wage-system state. When present it
  // governs: a pending switch resolves AT this boundary (the new
  // system settles from the boundary; the old one settled up to it),
  // its lock starts here, the first-choice card is raised, and the
  // arrears pool's silver remainder + the live daily accumulators
  // ride inside it.
  salarySystem?: SalarySystemState;
  // S1 — King's Currency state threaded through the boundary
  // (optional: absent = the boundary is bit-identical to pre-S1).
  kingsCoin?: KingsCoinState;
  // S1 — the kingdom level (rank/unlock facts for the boundary).
  level?: number;
  // Board repair V1: the treasury's silver purse (0-99).
  treasurySilver?: number;
  // Board repair V1: how the daily cadence settles in this run —
  // 'live' (the day rollover already paid day by day; this boundary
  // only retries the arrears pool) or 'compressed' (offline: the
  // coming month's 30 daily pays settle here in day order, the same
  // totals the live rollover would have produced). Defaults to
  // 'compressed' when isOffline, else 'live'.
  dailySettlement?: 'live' | 'compressed';
  // Wage floor (live from genesis at 12; 0/undefined only for
  // legacy direct callers).
  minimumWageGold?: number;
  /** Silver-price correction: neighboring demand book + wage-index
   * memory. Absent = a fresh book/index is born at this boundary. */
  worldDemand?: WorldDemandState;
  kingdomPath?: KingdomPathState;
  borderOpen?: boolean;
  wageIndex?: WageIndexState;
  citizenWealth: number;
  citizens: Citizen[];
  nextCitizenId: number;
  totalMonths: number;
  officeFaxes: OfficeFax[];
  policeRecords: PoliceRecord[];
  monthlyBusinessTax: number;
  landRequests: LandRequest[];
  /** V3.75 investment finance contracts (absent = none). */
  investmentContracts?: InvestmentContract[];
  privateAds: PrivateAd[];
  lastSpentMonth: number;
  /**
   * Chain Step 3, element 2: the PREVIOUS month's stats — the signal
   * engine reads last month's unmetFood, leisureRevenue and the stall
   * snapshot from it. Optional for direct callers (then no signal
   * fires from last month's stats); both live call sites pass it.
   */
  lastMonthStats?: LastMonthStats;
  /** Chain Step 3, element 7 (Mizan م7): the snapshot ring so far.
   * Optional for direct callers (detectors then start from empty). */
  mizanSnapshots?: MizanMonthSnapshot[];
  /** Mizan م4: the wage-pressure market state so far. Optional for
   * direct callers — absent ⇒ NO evolution and every wage prices at
   * factor 1 (the pre-م4 game, exactly); both live call sites pass
   * the threaded state, so the loop runs in real play. */
  wagePressure?: WagePressureState;
  palaceOfPeople?: PalaceOfPeople;
  bankTrust?: number;
  bankLoans?: BankLoan[];
  peoplesBank?: PeoplesBank;
  // Board queue #2: the Istisna' construction contract. Undefined
  // keeps a dormant contract for direct callers and older tests.
  constructionIstisna?: ConstructionIstisna;
  dailyBought?: Record<string, number>;
  dailySold?: Record<string, number>;
  lastBankNetWorthWarnMonth?: number;
  taxPolicy?: TaxPolicy;
  /** Politics substrate (note §0): threads GameState.politicsEnabled
   * into the private payroll (recording + collection gap) and the
   * land-request funnel (security gate). Absent/false = both run
   * their legacy behavior, exactly. */
  politicsEnabled?: boolean;
  decrees?: Decree[];
  advisorBriefing?: AdvisorBriefing | null;
  provinces?: Province[];
  camp?: ArrivalCamp;
  provinceEvents?: ProvinceEvent[];
  embassyCubeIds?: ReadonlySet<number>;
  hungerFlag?: boolean;
  skipBriefing?: boolean;
  isOffline?: boolean;
  /** V3.89 gradual defection: the book threaded through the month,
   * the kingdom satisfaction/reputation the household assessment
   * reads as small shared terms, and the absence shield (true only
   * for the player's own offline months — a caretaker shadow month
   * is present, not shielded). Absent satisfaction/reputation read
   * as neutral 55 for legacy direct callers. */
  defection?: DefectionBook;
  satisfaction?: number;
  reputation?: number;
  absenceShield?: boolean;
  eternalRecord?: DeceasedRecord[];
  /** First-session fix S3: the departure record threaded through the
   * month (absent = starts empty, the pre-fix behaviour for direct
   * callers; both live call sites pass the threaded state). */
  departureRecord?: DepartureRecord[];
  lastDeathMonth?: number;
  /** V5 Prompt 11: inheritance & cemetery state threaded through the month. */
  estates?: EstateRecord[];
  cemetery?: CemeteryState;
  inheritanceTrusts?: Record<number, number>;
  /** Chain Step 3 (B29): silver trusts, the AssetShare ledger and
   *  share offers, threaded the same way. */
  inheritanceTrustsSilver?: Record<number, number>;
  assetShares?: AssetShareRecord[];
  shareOffers?: ShareOffer[];
  /** Chain Step 3 (Step-5 hooks): decision log + culture cache,
   *  threaded the same way (culture is echoed untouched — no system
   *  in this step records or reads it). */
  decisionLog?: DecisionRecord[];
  hotelGuests?: import('./types').HotelGuestRecord[];
  /** Chain Step 5: the citizen-learning wiring switch, threaded the
   *  same way (absent = OFF = the pre-wiring month bit-for-bit). */
  citizenLearningEnabled?: boolean;
  /** NoorBrain link study S1: the movement-layer wiring switch,
   *  threaded the same way (absent = OFF). No consumer yet — S2+
   *  gate their movement reads on it. */
  movementLayerEnabled?: boolean;
  /** Scenario S2: the mission-engine wiring switch, threaded the
   *  same way (absent = OFF = the pre-S2 month bit-for-bit). */
  scenarioEnabled?: boolean;
  /** Scenario S2: the fund book + mission progress threaded in. */
  scenario?: ScenarioState;
  /** Scenario S2: market/bourse transaction fees actually
   *  collected this month, in silver. No transaction fee exists in
   *  the game yet, so callers pass nothing and the fee stream is
   *  honestly zero (the S1 fee hook's own note). */
  scenarioFeesCollectedSilver?: number;
  cultureVector?: CultureVector;
  cultureLedger?: CultureEvidenceLedger;
  /** V5 Prompt 12: clinic medicine stock threaded through the month. */
  health?: HealthState;
  /** V5 Prompt 8: chain state threaded into citizen spending (venues + clothing shops). */
  chains?: ChainState;
  /** V5 Prompt 10 (E3): population-cause ledger threaded through the month. */
  populationLedger?: PopulationMonthCauses[];
  /** Mega-audit Tier 6 (F5): the bourse's 7-day memory, read by the
   * advisor briefing's §7.4 advice rule (observer only — the memory
   * itself is pushed at day rollovers, never here). */
  priceHistory?: BourseHistoryMap;
  stockHistory?: BourseHistoryMap;
  day: number;
  now?: number;
  rng?: () => number;
}

export interface MonthlyProcessorResult {
  totalMonths: number;
  population: number;
  cubes: Cube[];
  warehouse: Warehouse;
  gold: number;
  arrears: number;
  /** Board repair V1: wage-system state after this boundary. */
  salarySystem: SalarySystemState;
  /** S1: King's Currency state after this boundary — present only
   * when the caller threaded one in (the م4 pattern). */
  kingsCoin?: KingsCoinState;
  /** Scenario S2: the fund book + mission progress after this
   * month — present only when the caller threaded the flag on. */
  scenario?: ScenarioState;
  /** Board repair V1: the treasury's silver purse after this month. */
  treasurySilver: number;
  /** Silver-price correction: demand book, wage index, live floor. */
  worldDemand: WorldDemandState;
  wageIndex: WageIndexState;
  kingdomPath: KingdomPathState;
  minimumWageGold: number;
  citizenWealth: number;
  lastPayroll: PayrollRecord;
  citizens: Citizen[];
  nextCitizenId: number;
  officeFaxes: OfficeFax[];
  policeRecords: PoliceRecord[];
  lastMonthStats: LastMonthStats;
  monthlyBusinessTax: number;
  landRequests: LandRequest[];
  investmentContracts?: InvestmentContract[];
  privateAds: PrivateAd[];
  lastSpentMonth: number;
  palaceOfPeople: PalaceOfPeople;
  bankTrust: number;
  bankLoans: BankLoan[];
  peoplesBank: PeoplesBank;
  constructionIstisna: ConstructionIstisna;
  dailyBought: Record<string, number>;
  dailySold: Record<string, number>;
  lastBankNetWorthWarnMonth: number;
  advisorBriefing: AdvisorBriefing | null;
  /** V3.89: defection book after this month + reputation delta from
   * households that left (the caller applies it to reputation). */
  defection: DefectionBook;
  defectionReputationDelta: number;
  decrees: Decree[];
  provinces: Province[];
  camp: ArrivalCamp;
  pendingArrivals: number;
  provinceEvents: ProvinceEvent[];
  addedProvinceEvents: ProvinceEvent[];
  eternalRecord: DeceasedRecord[];
  /** First-session fix S3: the departure record after this month. */
  departureRecord: DepartureRecord[];
  lastDeathMonth: number;
  /** V5 Prompt 11: inheritance & cemetery state after this month. */
  estates: EstateRecord[];
  cemetery: CemeteryState;
  inheritanceTrusts: Record<number, number>;
  /** Chain Step 3 (B29): faraid state after this month. */
  inheritanceTrustsSilver: Record<number, number>;
  assetShares: AssetShareRecord[];
  shareOffers: ShareOffer[];
  /** Chain Step 3 (Step-5 hooks): hook state after this month. */
  decisionLog: DecisionRecord[];
  hotelGuests: import('./types').HotelGuestRecord[];
  cultureVector: CultureVector;
  cultureLedger: CultureEvidenceLedger;
  /** Chain Step 3, element 7 (Mizan م7): the snapshot ring after this
   * month (bounded, newest last) — descriptive only. */
  mizanSnapshots: MizanMonthSnapshot[];
  /** Mizan م4: the wage-pressure market state after this month
   * (evolved at this boundary when the input carried one; the
   * genesis-empty state otherwise). */
  wagePressure: WagePressureState;
  /** V5 Prompt 12: health state after this month. */
  health: HealthState;
  /** V5 Prompt 8: chain state after spending (echoes the input when absent). */
  chains: ChainState;
  /** V5 Prompt 10 (E3): the ledger including this month's named causes. */
  populationLedger: PopulationMonthCauses[];
  deaths: DeceasedRecord[];
  ledgerItems: LedgerEntry[];
  paid: number;
  /** V3.358: silver this boundary settlement itself paid (monthly
   *  advance, or the arrears retry in live-daily mode). Excludes the
   *  month's accumulated daily wages, which were already paid day by
   *  day — the absence report must not count them twice. */
  boundaryPaidSilver: number;
  unheldSlots: number;
  citizenSpentTotal: number;
  importedFoodUnits: number;
  businessTaxCollected: number;
  offlineBankStats?: {
    loanInstallmentsPaid: number;
    loanDeferredAdded: number;
    bankTradesCount: number;
  };
  summary: {
    births: number;
    cvsFiled: number;
    marriages: number;
    housingGranted: number;
    faxesSent: number;
    privateBuilt: number;
    privateReverted: number;
    landRequestsGenerated: number;
    privateWagesPaid: number;
    projectsClosed: number;
    /** V5 Prompt 10 (E3): this month's named population causes. */
    populationCauses: {
      births: number;
      arrivals: number;
      deaths: number;
      emigrated: number;
    };
    /** V3.89: this month's gradual-defection truth. */
    defection: {
      warnedHouseholds: number;
      readyHouseholds: number;
      departedHouseholds: number;
      departedCitizens: number;
      shielded: boolean;
      /** V3.898: ready households frozen by the absence shield. */
      shieldedHouseholds: Array<{ householdId: number; members: number }>;
    };
    /** V5 Prompt 11: this month's inheritance truth, named with amounts. */
    inheritance: {
      settled: number;
      toHeirs: number;
      toPalace: number;
      /** V3.1520: silver-exact beside whole gold. */
      toHeirsSilver: number;
      toPalaceSilver: number;
      newGraves: number;
      unburied: number;
      trustsReleased: number;
    };
    /** V5 Prompt 12: this month's health truth, named with counts. */
    health: {
      sick: number;
      newCases: number;
      recovered: number;
      treated: number;
      deaths: number;
    };
    /** Mega-audit Tier 6: this month's character-spine truth. */
    foundations: {
      conversations: number;
    };
    /** Chain Step 3, chain-plan element 6: this month's tool-service
     * truth — repairs demanded/served/unmet at the law's fee, and the
     * consumables drawn or missed. */
    toolService: ToolServiceStats;
    /** Chain Step 3, element 7 (Mizan م3): the living allowance —
     * measured basics support paid as a transfer at the one price. */
    livingAllowance: {
      paid: number;
      households: number;
      cap: number;
    };
    /** Chain Step 3, element 7 (B23): the food channel's month —
     * units sold from real shelves + the composite shortage causes. */
    foodChannel: {
      shelfUnitsSold: number;
      trips: number;
      causes: string[];
    };
    /** Chain Step 3, element 7 (Mizan م7): this month's balance
     * snapshot + the read-only detectors' reports (five from م7,
     * plus QW3's treasury stress alert). Display data only —
     * nothing in the engine branches on it. */
    mizan: {
      snapshot: MizanMonthSnapshot;
      detectors: MizanDetectorReport[];
    };
  };
}

// Unified monthly heartbeat used by BOTH live TICK and offline simulation.
// Exact Prompt 6 Element 6.2 final order:
//   totalMonths++
//   -> (a) aging/milestones
//   -> (b) Crown Labor matching (never poaches private workers)
//   -> (c) Housing grants & fax
//   -> (d) Marriages
//   -> (e) School/Clinic/Elder modifiers
//   -> (f) reconcileCitizens + cleanupEmigratedPrivateOwners
//   -> (g) Crown Payroll + Private Payroll (both through tax/grant transform)
//   -> (h) Flush monthlyBusinessTax to ledger
//   -> (i) Citizen Spending (food -> leisure, idempotent on lastSpentMonth)
//   -> (j) Private Construction + Land Requests (expiry & up to 1 new request)
//   -> (k) Private Job Ads sync & Private Labor Matching
//   -> (l) Bank installments & Bank trades (processBankMonth)
//   -> (m) Advisor briefing (observer at end; skipped for non-final offline months)
//   -> (n) Decree actuals -> trim
export function runMonthlyProcessor(
  input: MonthlyProcessorInput
): MonthlyProcessorResult {
  const nextTotalMonths = Math.max(0, Math.trunc(input.totalMonths)) + 1;
  // V3.479: the spending/allowance guard enters bounded to the months
  // actually lived before this boundary — a forged future stamp
  // drops to never-ran instead of freezing both passes forever.
  const effectiveLastSpentMonth = cleanLastSpentMonth(
    input.lastSpentMonth,
    input.totalMonths
  );
  const isOffline = Boolean(input.isOffline);
  const taxPolicy: TaxPolicy = input.taxPolicy ?? DEFAULT_TAX_POLICY;
  const kingdomPathAtStart = sanitizeKingdomPathState(input.kingdomPath);
  const pathFx = pathEffects(kingdomPathAtStart);

  // Board repair V1 — the wage system at this boundary. A pending
  // switch resolves HERE: the old system settled everything up to
  // this boundary, the new system settles from it, and the 3-month
  // lock counts from this boundary (hacker amendment — no mid-month
  // switch, no double-pay window). An unmade first choice raises
  // the advisor's choice card from this boundary on. Legacy callers
  // without the state keep the plain salaryMode behavior.
  let salarySystem: SalarySystemState = input.salarySystem
    ? { ...input.salarySystem }
    : {
        mode: input.salaryMode ?? 'daily',
        lockedUntilMonth: 0,
        choiceMade: true,
      };
  // S1 — King's Currency: threaded state (undefined = pre-S1 caller,
  // the boundary below is skipped whole).
  let kingsCoinState: KingsCoinState | undefined = input.kingsCoin;
  if (
    salarySystem.pendingMode &&
    salarySystem.pendingMode !== salarySystem.mode &&
    (salarySystem.pendingEffectiveMonth ?? 0) <= nextTotalMonths
  ) {
    salarySystem = {
      ...salarySystem,
      mode: salarySystem.pendingMode,
      lockedUntilMonth: nextTotalMonths + SALARY_SWITCH_LOCK_MONTHS,
      pendingMode: null,
      pendingEffectiveMonth: 0,
    };
  } else if (salarySystem.pendingMode === salarySystem.mode) {
    salarySystem = { ...salarySystem, pendingMode: null, pendingEffectiveMonth: 0 };
  }
  if (!salarySystem.choiceMade && !salarySystem.choicePending) {
    salarySystem = { ...salarySystem, choicePending: true };
  }
  const salaryMode: SalarySystemMode = salarySystem.mode;
  // Wage-floor indexation (احمد, 2026-12-08): the floor tracks the
  // living basket at a balanced quarterly pace, prospectively for
  // the month about to begin. Legacy callers with no floor (0) keep
  // their exact pre-indexation behavior.
  const wageIndexRes =
    (input.minimumWageGold ?? 0) > 0
      ? evolveWageIndex(
          input.wageIndex,
          Math.max(0, input.minimumWageGold ?? 0),
          input.prices,
          nextTotalMonths
        )
      : null;
  const wageIndexState: WageIndexState =
    wageIndexRes?.state ?? input.wageIndex ?? createWageIndexState();
  const minimumWageGold = wageIndexRes
    ? wageIndexRes.minimumWageGold
    : Math.max(0, Math.floor(input.minimumWageGold ?? 0));
  let treasurySilver = Math.min(
    99.5,
    Math.max(0, Math.round((input.treasurySilver ?? 0) * 2) / 2)
  );
  // Default settlement shape: callers carrying the wage-system
  // state get the truthful split (live rollover paid already /
  // offline compresses); legacy direct callers without the state
  // keep the processor's historical contract — the boundary settles.
  const dailySettlement: 'live' | 'compressed' =
    input.dailySettlement ??
    (input.salarySystem ? (isOffline ? 'compressed' : 'live') : 'compressed');
  const citizensAtStart = input.citizens;
  const ledgerItems: LedgerEntry[] = [];
  let ledgerSeq = 0;
  const pushLedger = (
    kind: LedgerEntry['kind'],
    amount: number,
    labelAr: string,
    amountSilver?: number,
    memoSilver?: number
  ) => {
    ledgerSeq += 1;
    ledgerItems.push({
      id: `m-${nextTotalMonths}-${input.day}-${ledgerSeq}`,
      day: input.day,
      kind,
      amount,
      ...(amountSilver !== undefined ? { amountSilver } : {}),
      ...(memoSilver !== undefined ? { memoSilver } : {}),
      labelAr,
    });
  };

  let cubes = input.cubes.map((c) => ({ ...c }));
  let warehouse: Warehouse = { ...input.warehouse };
  // V5 Prompt 8: chain state flows through the month (spending consumes
  // venue stock and sells clothing); defaults to an empty state so old
  // callers keep working unchanged.
  let chains: ChainState = input.chains ?? createEmptyChainState();
  let gold = Math.max(0, Math.floor(input.gold));
  let palaceOfPeople: PalaceOfPeople = {
    ...(input.palaceOfPeople ?? { gold: 0, heldEstates: 0 }),
    gold: Math.max(0, Math.floor(input.palaceOfPeople?.gold ?? 0)),
    heldEstates: Math.max(0, Math.floor(input.palaceOfPeople?.heldEstates ?? 0)),
  };
  const zeroBank: PeoplesBank = {
    gold: 0,
    portfolio: {},
    totalTrades: 0,
    lastTradeMonth: null,
    lastTradeAr: null,
  };
  let policeRecords = input.policeRecords;
  let officeFaxes = input.officeFaxes;
  let nextCitizenId = input.nextCitizenId;
  let citizenWealth = Math.max(0, Math.floor(input.citizenWealth));
  let privateAds = input.privateAds;
  let decrees: Decree[] = Array.isArray(input.decrees) ? [...input.decrees] : [];

  let population = Math.max(0, Math.floor(input.population));
  // V5 Prompt 10 (E3): the cause ledger enters sanitized (a hand-built
  // caller can never inject a fabricated cause) and leaves with this
  // month's causes recorded under nextTotalMonths.
  let populationLedger: PopulationMonthCauses[] =
    sanitizePopulationLedgerOnHydrate(input.populationLedger);
  let eternalRecord: DeceasedRecord[] = Array.isArray(input.eternalRecord)
    ? input.eternalRecord
    : [];
  let departureRecord: DepartureRecord[] = Array.isArray(
    input.departureRecord
  )
    ? input.departureRecord
    : [];
  let lastDeathMonth =
    typeof input.lastDeathMonth === 'number' &&
    Number.isFinite(input.lastDeathMonth)
      ? Math.trunc(input.lastDeathMonth)
      : -1;
  // V5 Prompt 11: inheritance state enters sanitized against the
  // pre-month eternal record and living registry — a hand-built caller
  // can never inject a fabricated estate, grave or trust.
  let estates: EstateRecord[] = sanitizeEstatesOnHydrate(
    input.estates,
    eternalRecord
  );
  let cemetery: CemeteryState = sanitizeCemeteryOnHydrate(
    input.cemetery,
    eternalRecord
  );
  let inheritanceTrusts: Record<number, number> = sanitizeTrustsOnHydrate(
    input.inheritanceTrusts,
    input.citizens,
    palaceOfPeople.heldEstates
  );
  // Chain Step 3 (B29): silver trusts (canonical) + the AssetShare
  // ledger + offers enter sanitized the same way — silver folds from
  // the gold trusts only when the caller carries no silver store.
  let inheritanceTrustsSilver: Record<number, number> =
    input.inheritanceTrustsSilver !== undefined
      ? sanitizeTrustsSilverOnHydrate(
          input.inheritanceTrustsSilver,
          input.citizens,
          palaceOfPeople.heldEstates * SILVER_PER_GOLD +
            (palaceOfPeople.silver ?? 0)
        )
      : Object.fromEntries(
          Object.entries(inheritanceTrusts).map(([k, v]) => [
            k,
            v * SILVER_PER_GOLD,
          ])
        );
  const mpCitizensById = new Map(input.citizens.map((c) => [c.id, c]));
  const mpCubeIds = new Set(input.cubes.map((c) => c.id));
  let assetShares: AssetShareRecord[] = sanitizeAssetSharesOnHydrate(
    input.assetShares,
    mpCubeIds,
    mpCitizensById,
    nextTotalMonths,
    eternalRecord,
    departureRecord
  );
  let shareOffers: ShareOffer[] = sanitizeShareOffersOnHydrate(
    input.shareOffers,
    mpCubeIds,
    mpCitizensById,
    assetShares
  );
  // Chain Step 3 (Step-5 hooks): the decision log enters sanitized;
  // the culture cache enters rebuilt from its ledger. The culture
  // vector is descriptive only — nothing in this processor READS
  // it; since Chain Step 5 E22 it is WRITTEN at exactly one point
  // (the movement-evidence recording at the monthCauses site
  // below), from real movement events only (hook 3 law).
  let decisionLog: DecisionRecord[] = sanitizeDecisionLogOnHydrate(
    input.decisionLog
  );
  let hotelGuests: import('./types').HotelGuestRecord[] =
    Array.isArray(input.hotelGuests) ? [...input.hotelGuests] : [];
  const mpCulture = sanitizeCultureOnHydrate(
    input.cultureVector,
    input.cultureLedger
  );
  let cultureVector: CultureVector = mpCulture.vector;
  let cultureLedger: CultureEvidenceLedger = mpCulture.ledger;
  // V5 Prompt 12: health state enters sanitized against the real map —
  // medicine stock exists only on slots that truly hold a clinic.
  let health: HealthState = sanitizeHealthStateOnHydrate(
    input.health,
    input.cubes
  );

  // (a) Aging & milestones scan
  const agingRes = runAgingAndMilestones(
    input.citizens,
    cubes,
    nextTotalMonths
  );
  let citizens = agingRes.citizens;
  const citizensBeforeDeaths = citizens;

  // V3.89 gradual defection — exit execution FIRST, before health,
  // deaths, labor and payroll, so a departed household is paid no wage
  // and eats no food this month. Only households that became ready in
  // an earlier month (the visa path to the nearest better king had its
  // chance) and are still suffering leave, whole, at most two a month.
  // The absence shield blocks execution entirely.
  const defectionCtx = {
    totalMonths: nextTotalMonths,
    satisfaction: input.satisfaction ?? 55,
    reputation: input.reputation ?? 55,
    taxPolicy,
    arrears: Math.max(0, Math.floor(input.arrears)),
    arrearsSilver: Math.min(99.5, Math.max(0, Math.round((input.salarySystem?.unpaidSilver ?? 0) * 2) / 2)),
    cubes, // V3.612 standing workplaces only
  };
  const defectionShield = input.absenceShield === true;
  const defectionExit = executeReadyDefectionExits(
    input.defection,
    citizens,
    defectionCtx,
    defectionShield
  );
  let defectionBook: DefectionBook = defectionExit.book;
  if (defectionExit.departed.length > 0) {
    departureRecord = appendDepartureRecords(
      departureRecord,
      defectionExit.departed.map((c) =>
        buildDepartureRecord(c, citizens, nextTotalMonths, 'defection')
      )
    );
    population = Math.max(0, population - defectionExit.departed.length);
    citizenWealth = Math.max(
      0,
      citizenWealth -
        defectionExit.departed.reduce((a, c) => a + Math.max(0, Math.floor(c.wealth)), 0)
    );
    citizens = defectionExit.remaining;
  }

  // (a1.5) HEALTH & DISEASE (V5 Prompt 12): after aging, BEFORE deaths.
  // Clinics restock and treat, diseases progress/recover/spread from
  // real causes — and the citizens a severe disease kills this month
  // are NOMINATED here and executed by mortality below (one death
  // path, cause 'disease', the disease named in the eternal record).
  // Offline months run the identical pass (survival, not growth).
  const healthStaffing = computeStaffing(cubes, population, citizens);
  const healthRes = runHealthPass(
    {
      citizens,
      cubes,
      population,
      gold,
      citizenWealth,
      palaceOfPeople,
      peoplesBank: zeroBank,
      ledger: [],
      day: input.day,
      health,
      prices: input.prices,
      level: input.level ?? 1,
    },
    nextTotalMonths,
    healthStaffing.staffedSlots,
    input.rng
  );
  citizens = healthRes.state.citizens;
  gold = healthRes.state.gold;
  citizenWealth = healthRes.state.citizenWealth;
  palaceOfPeople = healthRes.state.palaceOfPeople;
  health = healthRes.state.health;
  for (const item of healthRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }
  const forcedDiseaseDeaths = new Map<number, string>();
  for (const [citizenId, diseaseId] of healthRes.deathsNominated) {
    const def = DISEASE_BY_ID.get(diseaseId);
    forcedDiseaseDeaths.set(citizenId, def ? def.nameAr : 'مرض');
  }

  // (a2) DEATHS (V5 Prompt 4): immediately after aging and before labor/housing/marriages/payroll
  const deathRes = processDeaths(
    {
      citizens,
      population,
      totalMonths: nextTotalMonths,
      day: input.day,
      gold,
      citizenWealth,
      palaceOfPeople,
      peoplesBank: zeroBank,
      ledger: [],
      policeRecords,
      officeFaxes: [],
      eternalRecord,
      lastDeathMonth,
      cubes, // V3.716 guardian shelter reads standing buildings
    },
    input.rng,
    forcedDiseaseDeaths
  );
  const diseaseDeathsThisMonth = deathRes.deaths.filter(
    (d) => d.cause === 'disease'
  ).length;
  citizens = deathRes.state.citizens;
  population = deathRes.state.population;
  citizenWealth = deathRes.state.citizenWealth;
  palaceOfPeople = deathRes.state.palaceOfPeople;
  policeRecords = deathRes.state.policeRecords;
  eternalRecord = deathRes.state.eternalRecord;
  lastDeathMonth = deathRes.state.lastDeathMonth ?? nextTotalMonths;
  if (deathRes.newFaxes.length > 0) {
    officeFaxes = appendOrMergeFaxes(officeFaxes, deathRes.newFaxes, isOffline);
  }
  const bereavedSpouseSet =
    deathRes.bereavedSpouseIds.length > 0
      ? new Set<number>(deathRes.bereavedSpouseIds)
      : undefined;

  // V5 Prompt 5 Element 2: Bereaved spouse & living children record 'death_in_family'
  if (deathRes.deaths.length > 0) {
    for (const rec of deathRes.deaths) {
      const affectedIds = new Set<number>();
      if (rec.spouseId !== null) {
        affectedIds.add(rec.spouseId);
      }
      for (const c of citizens) {
        if (
          c.parentIds &&
          (c.parentIds[0] === rec.citizenId || c.parentIds[1] === rec.citizenId)
        ) {
          affectedIds.add(c.id);
        }
      }
      if (affectedIds.size > 0) {
        citizens = citizens.map((c) =>
          affectedIds.has(c.id)
            ? addCitizenMemory(c, {
                month: nextTotalMonths,
                kind: 'death_in_family',
                cubeId: null,
                amount: null,
              })
            : c
        );
      }
    }
  }

  // (a3) INHERITANCE & CEMETERY (V5 Prompt 11): settle this month's
  // estates while the deceased's plots still carry his privateOwnerId —
  // BEFORE labor matching (an inherited business keeps its staff) and
  // BEFORE the emigrated-owner cleanup at (f) (an inherited plot is not
  // an abandoned one). Minor trusts release here too, graves are dug
  // and visited here. Offline months run the identical pass: absence
  // settles estates by the same rules, it does not grow anything.
  const inheritanceRes = runInheritancePass(
    {
      citizens,
      cubes,
      privateAds,
      gold,
      citizenWealth,
      palaceOfPeople,
      peoplesBank: zeroBank,
      ledger: [],
      day: input.day,
      eternalRecord,
      estates,
      cemetery,
      inheritanceTrusts,
      inheritanceTrustsSilver,
      assetShares,
      shareOffers,
    },
    deathRes.deaths,
    nextTotalMonths,
    input.rng
  );
  citizens = inheritanceRes.state.citizens;
  cubes = inheritanceRes.state.cubes;
  privateAds = inheritanceRes.state.privateAds;
  citizenWealth = inheritanceRes.state.citizenWealth;
  palaceOfPeople = inheritanceRes.state.palaceOfPeople;
  estates = inheritanceRes.state.estates;
  cemetery = inheritanceRes.state.cemetery;
  inheritanceTrusts = inheritanceRes.state.inheritanceTrusts;
  inheritanceTrustsSilver = inheritanceRes.state.inheritanceTrustsSilver ?? {};
  assetShares = inheritanceRes.state.assetShares ?? [];
  shareOffers = inheritanceRes.state.shareOffers ?? [];
  if (inheritanceRes.newFaxes.length > 0) {
    officeFaxes = appendOrMergeFaxes(
      officeFaxes,
      inheritanceRes.newFaxes,
      isOffline
    );
  }
  for (const item of inheritanceRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }
  if (inheritanceRes.totalToHeirsSilver > 0) {
    pushLedger(
      'gift',
      0,
      `توزيع تركات: ${formatSilverAmountAr(inheritanceRes.totalToHeirsSilver)} للورثة والأمانات`
    );
  }
  if (inheritanceRes.releasedTrusts.length > 0) {
    const releasedTotal = inheritanceRes.releasedTrusts.reduce(
      (s, r) => s + r.amount,
      0
    );
    pushLedger('gift', 0, `صرف أمانات ميراث بلغ أصحابها الرشد: ${releasedTotal} ذهب`);
  }

  // (b) Crown Labor matching (skips private cubes & private workers)
  const prevCrownJobById = new Map<number, number | null>();
  for (const c of citizens) {
    prevCrownJobById.set(c.id, c.jobCubeId);
  }
  const laborRes = runLaborMatching(
    citizens,
    cubes,
    population,
    nextTotalMonths
  );
  citizens = laborRes.citizens.map((c) => {
    const prevJob = prevCrownJobById.get(c.id) ?? null;
    if (prevJob === null && c.jobCubeId !== null) {
      return addCitizenMemory(c, {
        month: nextTotalMonths,
        kind: 'job_gained',
        cubeId: c.jobCubeId,
        amount: null,
      });
    }
    if (prevJob !== null && c.jobCubeId === null) {
      return addCitizenMemory(c, {
        month: nextTotalMonths,
        kind: 'job_lost',
        cubeId: prevJob,
        amount: null,
      });
    }
    return c;
  });

  // (c) Housing grants & fax (with offline flood-control merge for unread faxes)
  const prevFaxIds = new Set(officeFaxes.map((f) => f.id));
  const housingRes = runHousingOffice(
    citizens,
    cubes,
    nextTotalMonths,
    policeRecords,
    officeFaxes
  );
  citizens = housingRes.citizens;
  policeRecords = housingRes.policeRecords;
  const addedHousingFaxes = housingRes.officeFaxes.filter(
    (f) => !prevFaxIds.has(f.id)
  );
  officeFaxes = appendOrMergeFaxes(officeFaxes, addedHousingFaxes, isOffline);

  // (d) Marriages (bereaved spouses from this month excluded until next month)
  const marriageRes = runMarriageOffice(
    citizens,
    nextTotalMonths,
    policeRecords,
    bereavedSpouseSet,
    cubes
  );
  citizens = marriageRes.citizens;
  policeRecords = marriageRes.policeRecords;

  // (e) School / Clinic / Elder modifiers
  citizens = applyMonthlyInstitutions(citizens, cubes, nextTotalMonths);

  // (f) Reconcile citizens + emigrated/deceased private owner cleanup
  // Tier 2-C: this month's newborns are formed by their parents AND by
  // the kingdom they are born into (institutions + lived sentiment,
  // computed from the citizens/cubes as they stand this month).
  const culturePressure = computeKingdomCulturePressure(citizens, cubes);
  const citizensBeforeReconcile = citizens;
  const recRes = reconcileCitizens({
    citizens,
    nextCitizenId,
    population,
    totalMonths: nextTotalMonths,
    citizenWealth,
    policeRecords,
    rng: input.rng,
    culturePressure,
    houseUnitsByCube: countHouseUnitsByCube(cubes),
    standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId(cubes, citizens),
    workingIds: workingCitizenIds(cubes, citizens, nextTotalMonths),
  });
  citizens = recRes.citizens;
  nextCitizenId = recRes.nextCitizenId;
  citizenWealth = recRes.citizenWealth;
  policeRecords = recRes.policeRecords;
  // First-session fix S3: this month's emigrants are frozen into the
  // permanent departure record before their living objects are gone —
  // who, when, and the why-band ('conditions': the reconcile shrink
  // path; visa departures record themselves in visas.ts).
  if (recRes.departedCitizens.length > 0) {
    departureRecord = appendDepartureRecords(
      departureRecord,
      recRes.departedCitizens.map((c) =>
        buildDepartureRecord(
          c,
          citizensBeforeReconcile,
          nextTotalMonths,
          'conditions'
        )
      )
    );
  }
  if (recRes.localEmigratedWealth > 0) {
    const emigTx = transferGold(
      {
        gold,
        citizenWealth: citizenWealth + recRes.localEmigratedWealth,
        palaceOfPeople,
        peoplesBank: zeroBank,
        ledger: [],
        day: input.day,
      },
      {
        from: 'citizens',
        to: 'palace',
        amount: recRes.localEmigratedWealth,
        kind: 'gift',
        labelAr: 'تصفية تركة مهاجر',
        exact: true,
      }
    );
    if (emigTx.ok) {
      palaceOfPeople = emigTx.state.palaceOfPeople;
    }
  }

  // V3.156 seat integration: crown matching at (b) runs BEFORE
  // reconcile, so this month's arrivals (wealth 0, CV filed) could
  // never take an open crown seat until next month — a full month
  // of zero income beside empty seats, spiking wallet poverty on
  // every arrival wave. Private matching already runs after
  // reconcile; crown seats now get the same second pass, only when
  // the population actually changed hands (arrivals/emigration),
  // under the identical competence/crew-cap law. Payroll at (g)
  // then covers whoever is seated at this boundary.
  if (recRes.arrivalsCount > 0 || recRes.emigratedCount > 0) {
    const prevSeatById = new Map<number, number | null>();
    for (const c of citizens) prevSeatById.set(c.id, c.jobCubeId);
    const seatRes = runLaborMatching(
      citizens,
      cubes,
      population,
      nextTotalMonths
    );
    citizens = seatRes.citizens.map((c) => {
      const prevJob = prevSeatById.get(c.id) ?? null;
      if (prevJob === null && c.jobCubeId !== null) {
        return addCitizenMemory(c, {
          month: nextTotalMonths,
          kind: 'job_gained',
          cubeId: c.jobCubeId,
          amount: null,
        });
      }
      if (prevJob !== null && c.jobCubeId === null) {
        return addCitizenMemory(c, {
          month: nextTotalMonths,
          kind: 'job_lost',
          cubeId: prevJob,
          amount: null,
        });
      }
      return c;
    });
  }

  // V5 Prompt 10 (E3): this month's population change is now fully
  // determined — deaths happened at (a2), births/arrivals/emigration at
  // (f) — so name every cause and record it in the ledger. Nothing else
  // in the processor adds or removes citizens after this point (later
  // steps only mutate fields), which is what makes the identity
  // births + arrivals - deaths - emigrated === population delta hold.
  const monthCauses = {
    births: recRes.birthsCount,
    arrivals: recRes.arrivalsCount,
    deaths: deathRes.deaths.length,
    emigrated: recRes.emigratedCount + defectionExit.departed.length,
  };
  populationLedger = recordPopulationCauses(
    populationLedger,
    nextTotalMonths,
    monthCauses
  );

  // Chain Step 5 (E22, §0.4.3 second half): culture evidence is
  // recorded ONLY here — from this month's REAL movement events
  // (the counts just named above, at the site where they become
  // final), never from a timer: a month with no movement records
  // nothing. Two descriptive currents, one evidence unit per
  // event: renewal (a birth +1 / a death −1 — the kingdom renews
  // or loses its own) and attraction (an arrival +1 / an
  // emigration −1 — the kingdom draws a stranger in or loses one
  // of its own to elsewhere). Descriptive only: no decision in
  // this processor or anywhere else reads the vector (hook 3,
  // fs-gated in priors-test). Gated by the same learning flag as
  // the fold and the conversation adapter, so a flag-OFF month is
  // the pre-wiring month bit-for-bit; the hook itself also
  // no-ops under calibration (hook 5).
  if (input.citizenLearningEnabled === true) {
    const recordMovement = (dim: string, delta: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const out = recordCultureEvidence(
          cultureVector,
          cultureLedger,
          dim,
          delta,
          nextTotalMonths
        );
        cultureVector = out.vector;
        cultureLedger = out.ledger;
      }
    };
    recordMovement('renewal', 1, monthCauses.births);
    recordMovement('renewal', -1, monthCauses.deaths);
    recordMovement('attraction', 1, monthCauses.arrivals);
    recordMovement('attraction', -1, monthCauses.emigrated);
    // S12: his 13-dim vocabulary enters the ledger ONLY
    // through the two dims a real movement event maps to
    // directly (cultureVocabulary.ts) — same site, same law.
    for (const m of MOVEMENT_EVENT_DIMS) {
      recordMovement(m.dim, m.delta, monthCauses[m.event]);
    }
  }

  const emigCleanup = cleanupEmigratedPrivateOwners({
    cubes,
    previousCitizens: citizensBeforeDeaths,
    citizens,
    privateAds,
    policeRecords,
    totalMonths: nextTotalMonths,
    shareOffers,
    assetShares,
  });
  cubes = emigCleanup.cubes;
  citizens = emigCleanup.citizens;
  privateAds = emigCleanup.privateAds;
  policeRecords = emigCleanup.policeRecords;
  shareOffers = emigCleanup.shareOffers;
  assetShares = emigCleanup.assetShares;

  // Mizan م4 — the wage-pressure evolution for the month that is
  // about to begin. It reads the labour market exactly as this
  // boundary left it (crown matching + housing + reconciliation +
  // emigration cleanup all done above) and runs BEFORE the first
  // settlement of the new month, so every wage priced below — the
  // ad sync, the crown advance, the compressed daily days, the
  // allowance's income measurement — sees the same fresh factor
  // map. The factor is prospective only: nothing already accrued
  // is touched (board conditions C1/C2 live in the settlers). When
  // the caller threaded no market state (direct callers), nothing
  // evolves and every price below is the pre-م4 table price.
  const wagePressureState =
    input.wagePressure !== undefined
      ? evolveWagePressure(input.wagePressure, citizens, cubes, nextTotalMonths)
      : genesisWagePressure();
  const wagePressureFactors = wagePressureState.factors;

  // Sync private ads against live buildings before payroll
  const prePaySync = syncPrivateAds({
    cubes,
    citizens,
    privateAds,
    totalMonths: nextTotalMonths,
    minimumWageGold,
    wagePressure: wagePressureFactors,
  });
  privateAds = prePaySync.privateAds;
  citizens = prePaySync.citizens;

  // Mega-audit Tier 2 (S4): the Palace-of-the-People release valve.
  // The audit found every mature kingdom dead in the same place: the
  // treasury empty, wages unpaid, citizens holding ~0 gold — while
  // thousands sat sequestered in the palace fund (the sink for upkeep,
  // leisure fees, unheld-slot wages and imports). A palace that hoards
  // while its own workers go unpaid is a fiction; the palace fund now
  // covers a TREASURY SHORTFALL on obligations, as a pure ledgered
  // transfer (gold is moved, never minted — conservation untouched).
  // It fires only when the treasury genuinely cannot pay, only up to
  // the shortfall, and only from what the palace actually holds.
  const palaceCoverShortfall = (
    need: number,
    kind: LedgerEntry['kind'],
    labelAr: string
  ): void => {
    const treasuryValue = gold + treasurySilver / 100;
    const palaceValue = palaceOfPeople.gold + (palaceOfPeople.silver ?? 0) / 100;
    const shortfall = Math.max(0, need) - treasuryValue;
    if (shortfall <= 0 || palaceValue <= 0) return;
    const amount = Math.min(shortfall, palaceValue);
    if (amount <= 0) return;
    const txValve = transferSilverExact(
      {
        gold,
        treasurySilver,
        citizenWealth,
        palaceOfPeople,
        peoplesBank: zeroBank,
        ledger: [],
        day: input.day,
        citizens,
      },
      {
        from: 'palace',
        to: 'treasury',
        amountSilver: Math.ceil(amount * 200) / 2,
        kind,
        labelAr,
        exact: true,
      }
    );
    if (txValve.ok) {
      gold = txValve.state.gold;
      treasurySilver = txValve.state.treasurySilver ?? treasurySilver;
      palaceOfPeople = txValve.state.palaceOfPeople;
      pushLedger(kind, txValve.movedSilver / 100, labelAr);
    }
  };

  // (g1) Crown Payroll — board repair V1: settled in EXACT SILVER by
  // wageSettlement.ts (the Prompt 6 tax/grant transform applies per
  // citizen in silver inside the settlement). Under 'monthly' the
  // payroll settled at this boundary is the ADVANCE for the month
  // that is about to begin — the full wage + the 25% monthly-system
  // premium (علاوة النظام الشهري) on the crew total, in citizens'
  // hands from day one so the month's spending below runs on it.
  // Whoever is seated at this boundary is covered; a newcomer's
  // first advance is pro-rated by whole days present since arrival;
  // a citizen who dies or leaves mid-month keeps what was advanced
  // (no clawback — Prompt 11 estates settle what remains of it).
  // Under 'daily' the wages were either paid day by day by the live
  // rollover (this boundary only retries the arrears pool) or settle
  // here compressed in day order on the offline path — the same 30
  // daily amounts, the same totals. The palace release valve tops
  // the treasury purse up inside the settlement; what cannot be
  // paid becomes the arrears pool { gold, silver }.
  // First, the mint rule: citizens who left this month (deaths,
  // emigration) settle their held silver fractions back into the
  // treasury purse — value moved, never destroyed.
  const exitedSilver = sweepExitedCitizenSilver(citizensAtStart, citizens);
  if (exitedSilver > 0) {
    const swept = purseAdd({ gold, silver: treasurySilver }, exitedSilver);
    gold = swept.gold;
    treasurySilver = swept.silver;
  }
  const wageBaseInput = {
    citizens,
    cubes,
    population,
    totalMonths: nextTotalMonths,
    minimumWageGold,
    taxPolicy,
    wagePressure: wagePressureFactors,
    palaceGold: palaceOfPeople.gold,
    arrears: {
      gold: Math.max(0, Math.floor(input.arrears)),
      // V3.1538: arrears silver keeps its half into settlement.
      silver: Math.min(99.5, Math.max(0, Math.round((salarySystem.unpaidSilver ?? 0) * 2) / 2)),
      palaceSilver: Math.max(0, Math.floor(salarySystem.palaceWageSilver ?? 0)),
    },
  };
  // S1 — the levy diffs citizens across THIS settlement only.
  const citizensBeforeWages = citizens;
  const levyApplies =
    salaryMode === 'monthly' || dailySettlement === 'compressed';
  // Scenario S2 — the fund book + mission progress for this month.
  // Present only when the caller threaded the flag on; when absent
  // every S2 step below is skipped and the month is bit-for-bit
  // the pre-S2 month.
  let scenarioState: ScenarioState | undefined =
    input.scenarioEnabled === true
      ? (input.scenario ?? createScenarioState())
      : undefined;
  let wageRes: WageSettlementResult;
  if (salaryMode === 'monthly') {
    wageRes = settleMonthlyAdvance({
      ...wageBaseInput,
      treasury: { gold, silver: treasurySilver },
      boundaryDay: input.day,
    });
  } else if (dailySettlement === 'compressed') {
    // Offline daily: the coming month's thirty daily pays, in day
    // order, against the crew seated at this boundary — identical
    // amounts and totals to the live rollover's month.
    let acc: WageSettlementResult | null = null;
    let runCitizens = citizens;
    let runTreasury = { gold, silver: treasurySilver };
    let runPalace = palaceOfPeople.gold;
    let runArrears: WageArrearsPool = wageBaseInput.arrears;
    const allItems: WageSettlementResult['ledgerItems'] = [];
    let dueSum = 0;
    let paidSum = 0;
    let taxSum = 0;
    let grantSum = 0;
    let crewDueSum = 0;
    let crewPaidSum = 0;
    let shortfallSum = 0;
    let coverSum = 0;
    let firstTreasuryBefore = 0;
    let anyPalaceExhausted = false;
    for (let d = 1; d <= 30; d++) {
      const dayRes = settleDailyWageDay({
        citizens: runCitizens,
        cubes,
        population,
        minimumWageGold,
        taxPolicy,
        wagePressure: wagePressureFactors,
        treasury: runTreasury,
        palaceGold: runPalace,
        arrears: runArrears,
        dayOfMonth: d,
        totalMonths: nextTotalMonths,
      });
      runCitizens = dayRes.citizens;
      runTreasury = dayRes.treasury;
      runPalace = dayRes.palaceGold;
      runArrears = dayRes.arrears;
      dueSum += dayRes.dueSilver;
      paidSum += dayRes.paidSilver;
      taxSum += dayRes.taxWithheldSilver;
      grantSum += dayRes.grantsPaidSilver;
      crewDueSum += dayRes.crewDueSilver;
      crewPaidSum += dayRes.crewPaidSilver;
      shortfallSum += dayRes.shortfallAddedSilver;
      coverSum += dayRes.palaceCoverSilver;
      if (d === 1) firstTreasuryBefore = dayRes.treasuryBeforeSilver;
      anyPalaceExhausted = anyPalaceExhausted || dayRes.palaceExhausted;
      allItems.push(...dayRes.ledgerItems);
      acc = dayRes;
    }
    wageRes = {
      citizens: runCitizens,
      treasury: runTreasury,
      palaceGold: runPalace,
      arrears: runArrears,
      workers: acc?.workers ?? 0,
      dueSilver: dueSum,
      paidSilver: paidSum,
      taxWithheldSilver: taxSum,
      grantsPaidSilver: grantSum,
      taxWithheldGold: taxSum / 100,
      grantsPaidGold: grantSum / 100,
      ledgerItems: allItems,
      unheldSlots: acc?.unheldSlots ?? 0,
      crewDueSilver: crewDueSum,
      crewPaidSilver: crewPaidSum,
      shortfallAddedSilver: shortfallSum,
      treasuryBeforeSilver: firstTreasuryBefore,
      palaceCoverSilver: coverSum,
      palaceExhausted: anyPalaceExhausted,
    };
  } else {
    wageRes = settleArrearsPool({
      ...wageBaseInput,
      treasury: { gold, silver: treasurySilver },
    });
  }
  citizens = wageRes.citizens;
  // S1 — King's Currency levy: on the wages this settlement ACTUALLY
  // PAID (before/after purse diff, exact silver), for the advance
  // and compressed-daily branches only. The arrears-only branch is
  // NEVER levied — arrears are old wages already due (م4-C1). A
  // locked coin makes this the identity.
  if (kingsCoinState && levyApplies) {
    const lev = applyWageLevy(
      citizensBeforeWages,
      citizens,
      kingsCoinState,
      kingsCoinState.deductionRatePct
    );
    if (lev.leviedSilver > 0) {
      citizens = lev.citizens;
      kingsCoinState = lev.coin;
      // Scenario S2: the levy that just moved real silver into the
      // mission purse gets its book line (the 25% share, derived by
      // splitLevy inside the recorder).
      if (scenarioState) {
        scenarioState = recordLevyLine(scenarioState, nextTotalMonths, input.day, lev.leviedSilver);
      }
    }
  }
  gold = wageRes.treasury.gold;
  treasurySilver = wageRes.treasury.silver;
  palaceOfPeople = { ...palaceOfPeople, gold: wageRes.palaceGold };
  const nextArrears = wageRes.arrears.gold;
  citizenWealth = sumCitizenWealth(citizens);
  for (const item of wageRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr, item.amountSilver, item.memoSilver);
  }
  // The payroll record: monthly and compressed-daily report this
  // settlement itself; live-daily reports the month the rollover
  // accumulated (plus whatever the arrears retry just paid).
  const accTaxSilver = salaryMode === 'daily' && dailySettlement === 'live'
    ? Math.max(0, Math.floor(salarySystem.monthTaxWithheldSilver ?? 0)) : 0;
  const accGrantSilver = salaryMode === 'daily' && dailySettlement === 'live'
    ? Math.max(0, Math.floor(salarySystem.monthGrantsPaidSilver ?? 0)) : 0;
  const accDueSilver = Math.max(0, Math.floor(salarySystem.monthDueSilver ?? 0));
  // V3.1548: paid / crew accumulators settle in half-silver steps
  // when arrears carry half silver — keep the half into the
  // statement, forged clipped to the half step.
  const accHalfSilver = (v: number | undefined): number =>
    Math.max(0, Math.round((v ?? 0) * 2) / 2);
  const accPaidSilver = accHalfSilver(salarySystem.monthPaidSilver);
  const payroll =
    salaryMode === 'daily' && dailySettlement === 'live'
      ? {
          workers: wageRes.workers,
          due: accDueSilver / 100,
        }
      : { workers: wageRes.workers, due: wageRes.dueSilver / 100 };
  const paid =
    salaryMode === 'daily' && dailySettlement === 'live'
      ? (accPaidSilver + wageRes.paidSilver) / 100
      : wageRes.paidSilver / 100;
  // V3.265 settlement statement for the record: live-daily sums the
  // month's daily settlements plus this arrears retry; monthly and
  // compressed report their own settlement. Debt left is the arrears
  // pool after this boundary, exact in silver.
  const liveDaily = salaryMode === 'daily' && dailySettlement === 'live';
  const payrollStatement = {
    crewDue:
      ((liveDaily
        ? accHalfSilver(salarySystem.monthCrewDueSilver)
        : 0) + wageRes.crewDueSilver) / 100,
    crewPaid:
      ((liveDaily
        ? accHalfSilver(salarySystem.monthCrewPaidSilver)
        : 0) + wageRes.crewPaidSilver) / 100,
    unpaidDebt:
      (wageRes.arrears.gold * 100 + wageRes.arrears.silver) / 100,
    treasuryBefore:
      (liveDaily &&
      typeof salarySystem.monthTreasuryBeforeSilver === 'number'
        ? salarySystem.monthTreasuryBeforeSilver
        : wageRes.treasuryBeforeSilver) / 100,
    palaceCover:
      ((liveDaily
        ? Math.max(0, Math.floor(salarySystem.monthPalaceCoverSilver ?? 0))
        : 0) + wageRes.palaceCoverSilver) / 100,
    palaceExhausted:
      wageRes.palaceExhausted ||
      (liveDaily && Boolean(salarySystem.monthPalaceExhausted)),
  };
  salarySystem = {
    ...salarySystem,
    unpaidSilver: wageRes.arrears.silver,
    palaceWageSilver: wageRes.arrears.palaceSilver ?? 0,
    monthDueSilver: 0,
    monthPaidSilver: 0,
    monthTaxWithheldSilver: 0,
    monthGrantsPaidSilver: 0,
    monthCrewDueSilver: 0,
    monthCrewPaidSilver: 0,
    monthPalaceCoverSilver: 0,
    monthPalaceExhausted: false,
    monthTreasuryBeforeSilver: undefined,
  };

  // (g2) Private Payroll (owners pay exact gross w; tax/grant transform settled via transferGold)
  // V3.111: advance payroll stays (worker spends this month), but
  // the owner's wage float is now protected before he finances
  // others and held at founding — see investmentFinance/privateLand.
  // V3.205 (Ahmed): private citizens follow the same cadence.
  // Monthly = full advance at month start. Daily = paid by each day rollover / absence day loop (not here,
  // avoiding double-pay). Legacy compressed = 30 exact
  // daily installments in order, same monthly total.
  let privPayRes = runPrivatePayroll({
    citizens, privateAds, totalMonths: nextTotalMonths, taxPolicy,
    availableGrantGold: gold,
    availableGrantSilver: gold * 100 + treasurySilver,
    politicsEnabled: input.politicsEnabled === true,
    cadence: salaryMode === 'daily' ? 'daily' : 'monthlyAdvance',
    dayOfMonth: 1,
  });
  if (salaryMode === 'daily' && input.salarySystem) {
    privPayRes = { ...privPayRes, citizens, privateAds, privateWagesPaid: 0, releasedWorkers: 0, taxWithheld: 0, taxEvaded: 0, grantsPaid: 0, taxWithheldSilver: 0, taxEvadedSilver: 0, grantsPaidSilver: 0, wagesByCube: {} };
  } else if (salaryMode === 'daily') {
    let agg = privPayRes;
    for (let day = 2; day <= 30; day++) {
      const r = runPrivatePayroll({
        citizens: agg.citizens, privateAds: agg.privateAds, totalMonths: nextTotalMonths, taxPolicy,
        availableGrantSilver: gold * 100 + treasurySilver + agg.taxWithheldSilver - agg.grantsPaidSilver,
        politicsEnabled: input.politicsEnabled === true, cadence: 'daily', dayOfMonth: day,
      });
      const wagesByCube = { ...agg.wagesByCube };
      for (const [k, v] of Object.entries(r.wagesByCube)) wagesByCube[Number(k)] = (wagesByCube[Number(k)] ?? 0) + v;
      agg = { ...r, privateWagesPaid: agg.privateWagesPaid + r.privateWagesPaid, releasedWorkers: agg.releasedWorkers + r.releasedWorkers, taxWithheld: agg.taxWithheld + r.taxWithheld, taxEvaded: agg.taxEvaded + r.taxEvaded, grantsPaid: agg.grantsPaid + r.grantsPaid, taxWithheldSilver: agg.taxWithheldSilver + r.taxWithheldSilver, taxEvadedSilver: agg.taxEvadedSilver + r.taxEvadedSilver, grantsPaidSilver: agg.grantsPaidSilver + r.grantsPaidSilver, wagesByCube };
    }
    privPayRes = agg;
  }
  citizens = privPayRes.citizens;
  privateAds = privPayRes.privateAds;
  // Chain Step 3 (element 2 M4/M5): the payroll's wages land on the
  // businesses' books (the wages line), and the wage movement itself
  // is ledgered — owner → worker, treasury-neutral, amount in the
  // label (the logNonTreasury pattern: the treasury never touched it).
  if (Object.keys(privPayRes.wagesByCube).length > 0) {
    cubes = cubes.map((c) => {
      const wages = privPayRes.wagesByCube[c.id];
      return wages ? addToPrivateBooks(c, { wages }) : c;
    });
  }
  if (privPayRes.privateWagesPaid > 0) {
    pushLedger(
      'private_wage',
      0,
      `مرتبات خاصة مدفوعة (${privPayRes.privateWagesPaid} ذهب)`
    );
  }
  // V3.244: private tax/grant settles in exact silver on every
  // cadence (the monthly transferGold path floored fractions).
  // Grants were capped by availableGrantSilver upstream.
  {
    const purse = purseAdd(
      { gold, silver: treasurySilver },
      privPayRes.taxWithheldSilver - privPayRes.grantsPaidSilver);
    gold = purse.gold; treasurySilver = purse.silver;
  }
  citizenWealth = sumCitizenWealth(citizens);

  // Crown tax/grant lines already ride wageRes.ledgerItems
  // (payroll_tax memo / payroll_grant split) — only the PRIVATE
  // movement is ledgered here, in exact silver, never double-counted.
  // V3.1569: labels name gold and silver, not raw silver.
  if (privPayRes.taxWithheldSilver > 0) {
    pushLedger(
      'payroll_tax',
      privPayRes.taxWithheldSilver / 100,
      formatTransferLabelAr('citizens', 'treasury',
        `ضرائب مرتبات خاصة محتجزة (${formatSilverAr(privPayRes.taxWithheldSilver)})`),
      privPayRes.taxWithheldSilver
    );
  }
  if (privPayRes.grantsPaidSilver > 0) {
    pushLedger(
      'payroll_grant',
      -privPayRes.grantsPaidSilver / 100,
      formatTransferLabelAr('treasury', 'citizens',
        `منح ملكية على المرتبات الخاصة (${formatSilverAr(privPayRes.grantsPaidSilver)})`),
      -privPayRes.grantsPaidSilver
    );
  }
  // Live daily: the month's daily tax/grant fractions accumulated
  // in exact silver at each rollover (crown + private); the
  // arrears retry above adds its own. Compressed/monthly report
  // this settlement's exact silver directly.
  const totalTaxWithheld =
    (accTaxSilver + wageRes.taxWithheldSilver + privPayRes.taxWithheldSilver) / 100;
  const totalGrantsPaid =
    (accGrantSilver + wageRes.grantsPaidSilver + privPayRes.grantsPaidSilver) / 100;

  // (h) Business tax: legacy accumulated field (zero after V5 P3)
  // PLUS the private-sector project tax — 8 gold per built
  // private business plus 2 gold per actual employee, paid by its owner from real wealth into the
  // treasury (only above the owner's protected reserve and scaled by
  // tax compliance; the shortfall is reported, never minted). This
  // is the private sector paying tax from its activity, beside wage
  // withholding above. V3.266: every project also leaves a statement
  // (due / compliance / collected / uncollected / reserve) measured
  // here, so the player sees more than the total.
  let businessTaxCollected = Math.max(
    0,
    Math.floor(input.monthlyBusinessTax)
  );
  let projectLandTaxCollected = 0;
  let projectLandsTaxed = 0;
  let projectTaxUncollected = 0;
  const projectTaxStatements: ProjectTaxStatement[] = [];
  {
    const projectCubes = cubes.filter(
      (c) =>
        typeof c.privateOwnerId === 'number' &&
        c.themeId !== null &&
        c.themeId !== 'house'
    );
    if (projectCubes.length > 0) {
      let taxSlice: GoldStateSlice = {
        gold,
        citizenWealth: sumCitizenWealth(citizens),
        palaceOfPeople,
        peoplesBank: zeroBank,
        ledger: [],
        day: input.day,
        citizens,
      };
      for (const cube of projectCubes) {
        const owner = (taxSlice.citizens ?? citizens).find(
          (c) => c.id === cube.privateOwnerId
        );
        // Land tax plus a modest per-employee activity tax: a real
        // operating business contributes in proportion to the jobs it
        // actually carries, instead of every project paying the same
        // token amount regardless of activity.
        // V3.656: taxed activity = registered seats actually
        // working here, never raw employer records (degraded
        // project, child, repurposed/second-slot, owner-as-own-
        // employee carry no activity).
        const employees = countWorkingPrivateEmployeesAtCube(cubes, citizens, cube.id, nextTotalMonths);
        const dueTax = 8 + employees * 2;
        const reserveGold = ownerReserveGold(cubes, cube);
        // V3.66: payable only from wealth above the owner's reserve
        // (half-plot operating reserve); the shortfall stays reported
        // uncollected below, never forced out of the reserve.
        const pay = businessTaxPayable({
          dueTax,
          ownerWealth: owner?.wealth ?? 0,
          reserveGold,
          compliance: pathFx.taxCompliance,
        });
        let collected = 0;
        if (pay > 0 && owner) {
          const tx = transferGold(taxSlice, {
            from: 'citizens',
            to: 'treasury',
            amount: pay,
            kind: 'shop',
            labelAr: 'ضريبة مشروع خاص ونشاط',
            citizenId: owner.id,
            exact: true,
          });
          if (tx.ok) {
            taxSlice = tx.state;
            collected = pay;
            projectLandTaxCollected += pay;
            projectLandsTaxed += 1;
            // V3.68 unified ledger: the tax lands in the project's own
            // book at settlement, beside sales/purchases/wages/upkeep.
            cubes = cubes.map((c) =>
              c.id === cube.id ? addToPrivateBooks(c, { tax: pay }) : c
            );
          }
        }
        projectTaxUncollected += dueTax - collected;
        projectTaxStatements.push({
          cubeId: cube.id,
          themeId: cube.themeId as ThemeId,
          ownerId: cube.privateOwnerId as number,
          employees,
          dueGold: dueTax,
          compliancePercent: Math.round(
            Math.max(0, Math.min(1, pathFx.taxCompliance)) * 100
          ),
          compliantDueGold: Math.floor(
            dueTax * Math.max(0, Math.min(1, pathFx.taxCompliance))
          ),
          collectedGold: collected,
          uncollectedGold: dueTax - collected,
          reserveGold,
        });
      }
      gold = taxSlice.gold;
      if (taxSlice.citizens) citizens = taxSlice.citizens;
      citizenWealth = sumCitizenWealth(citizens);
      businessTaxCollected += projectLandTaxCollected;
    }
  }
  if (businessTaxCollected > 0) {
    pushLedger('shop', businessTaxCollected, 'المواطنون ← خزينة المملكة — ضرائب أعمال خاصة');
  }

  // (i0) Chain Step 3, element 7 (Mizan م3): the living allowance —
  // measured basics support paid BEFORE the food pass so the money
  // can actually buy this month's food at the one live price. Runs
  // under the same once-per-month idempotence as spending itself.
  let allowanceRes: LivingAllowanceResult | null = null;
  if (effectiveLastSpentMonth < nextTotalMonths) {
    const prevStats = input.lastMonthStats;
    // Cap base = ALL recorded operating revenue incl. exports and
    // withheld tax; excluding exports starved the allowance while
    // the treasury grew on exported food (certification 2026-12-09).
    const capBase =
      (prevStats?.foodRevenue ?? 0) +
      (prevStats?.leisureRevenue ?? 0) +
      (prevStats?.businessTax ?? 0) +
      (prevStats?.exportRevenue ?? 0) +
      (prevStats?.taxWithheld ?? 0);
    allowanceRes = runLivingAllowance({
      citizens,
      cubes,
      gold,
      palaceOfPeople,
      inflationIndex: input.inflationIndex,
      minimumWageGold,
      totalMonths: nextTotalMonths,
      lastMonthRevenueGold: capBase,
      wagePressure: wagePressureFactors,
      privateAds,
      taxPolicy,
      prices: input.prices,
    });
    gold = allowanceRes.gold;
    citizens = allowanceRes.citizens;
    citizenWealth = allowanceRes.citizenWealth;
    palaceOfPeople = allowanceRes.palaceOfPeople;
    for (const item of allowanceRes.ledgerItems) {
      pushLedger(item.kind, -item.amount, item.labelAr);
    }
  }

  // (i) Citizen Spending (food -> leisure, idempotent on lastSpentMonth)
  const staffingForSpending = computeStaffing(cubes, population, citizens);
  const spendRes = runCitizenSpending({
    cubes,
    warehouse,
    gold,
    population,
    inflationIndex: input.inflationIndex,
    prices: input.prices,
    citizens,
    totalMonths: nextTotalMonths,
    lastSpentMonth: effectiveLastSpentMonth,
    palaceOfPeople,
    treasurySilver,
    staffedSlots: staffingForSpending.staffedSlots,
    rng: input.rng,
    chains,
    citizenLearningEnabled: input.citizenLearningEnabled,
    movementLayerEnabled: input.movementLayerEnabled,
    privateAds,
  });
  if (spendRes.chains) chains = spendRes.chains;
  // Houses unification: retail citizen deals enter the private
  // shop's books in the same month they were paid (real sales only).
  if (spendRes.shopSalesByCube) {
    cubes = cubes.map((c) => {
      const sales = spendRes.shopSalesByCube?.[c.id];
      return sales && typeof c.privateOwnerId === 'number'
        ? addToPrivateBooks(c, { sales })
        : c;
    });
  }
  warehouse = spendRes.warehouse;
  gold = spendRes.gold;
  treasurySilver = spendRes.treasurySilver;
  citizens = spendRes.citizens;
  // Step-5 hook 1: spending's mood-gated leisure decisions join the
  // log through the same single write point.
  if (spendRes.decisionRecords && spendRes.decisionRecords.length > 0) {
    decisionLog = appendDecisionLog(decisionLog, spendRes.decisionRecords);
  }
  if (spendRes.hotelGuests && spendRes.hotelGuests.length > 0) {
    hotelGuests = [...hotelGuests, ...spendRes.hotelGuests].slice(-200);
  }
  citizenWealth = spendRes.citizenWealth;
  palaceOfPeople = spendRes.palaceOfPeople;
  const nextLastSpentMonth = spendRes.lastSpentMonth;
  for (const item of spendRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }

  // (i1b) Silver-price correction: world-demand trade. After citizen
  // spending (the people's shelves are served first), genuine surplus
  // above reserve is exported to neighboring shadow kingdoms at the
  // shared silver world price, and named deficits are imported from
  // their surplus. Finite counterparty purses; goods and silver move
  // in opposite directions; volumes feed price formation below.
  let worldDemandState: WorldDemandState =
    input.worldDemand ?? createWorldDemandState();
  let exportRevenueGold = 0;
  let importCostGold = 0;
  let exportUnits = 0;
  let importUnits = 0;
  let tradeSoldVolumes: Partial<Record<string, number>> = {};
  let tradeBoughtVolumes: Partial<Record<string, number>> = {};
  if (input.worldDemand !== undefined) {
    const tradeRes = runWorldDemandMonth({
      demand: input.worldDemand,
      warehouse,
      prices: input.prices,
      population,
      month: nextTotalMonths,
      treasurySilver: purseValueSilver({ gold, silver: treasurySilver }),
      minimumWageGold,
      tradeDemandMultiplier: pathFx.tradeDemandMultiplier,
    });
    worldDemandState = tradeRes.demand;
    warehouse = tradeRes.warehouse;
    const purse = purseAdd(
      { gold: 0, silver: 0 },
      tradeRes.treasurySilver
    );
    gold = purse.gold;
    treasurySilver = purse.silver;
    exportRevenueGold = tradeRes.exportSilver / SILVER_PER_GOLD;
    importCostGold = tradeRes.importSilver / SILVER_PER_GOLD;
    exportUnits = tradeRes.exportUnits;
    importUnits = tradeRes.importUnits;
    tradeSoldVolumes = tradeRes.soldVolumes;
    tradeBoughtVolumes = tradeRes.boughtVolumes;
    if (tradeRes.exportSilver > 0 || tradeRes.importSilver > 0) {
      // V3.375: one NET row naming the treasury. The old export-only
      // row hid the import cost and, lacking the treasury name, was
      // excluded from the recorded net entirely.
      pushLedger(
        'trade',
        exportRevenueGold - importCostGold,
        'الممالك المجاورة ⇄ خزينة المملكة — صافي تجارة الشهر.'
      );
    }
  }

  // (i2) V5 Prompt 9 (A2): Kingdom upkeep — a real treasury sink that
  // scales with buildings, population and land. Buildings the treasury
  // cannot maintain are honestly degraded until a paid month restores
  // them. Following the house convention for sinks (food imports,
  // leisure fees), the payment settles treasury -> palace through
  // transferGold: the palace fund is the world-market proxy for the
  // imported maintenance materials, so world gold is conserved while
  // the king's spendable treasury honestly shrinks as the kingdom grows.
  // S4: the same palace valve covers an upkeep shortfall BEFORE
  // runUpkeep decides what degrades, so buildings are only degraded
  // when treasury AND palace together truly cannot maintain them.
  // Chain Step 3 (element 2 M4/M5): the valve covers the CROWN's
  // upkeep only — a private owner's share is his own wallet's
  // business, decided by runUpkeep and settled below through the
  // audited transfer, never by the palace bailing the owners out.
  const upkeepDue = computeUpkeepDue(cubes, population, nextTotalMonths);
  const privateUpkeepDue = cubes.reduce(
    (sum, c) =>
      typeof c.privateOwnerId === 'number'
        ? sum + (upkeepDue.perCube.get(c.id) ?? 0)
        : sum,
    0
  );
  palaceCoverShortfall(
    upkeepDue.total - privateUpkeepDue,
    'materials',
    'تغطية قصر الشعب لعجز الخزينة (صيانة)'
  );
  // Tier 4 (D4): upkeep scales in with kingdom age (see classes.ts).
  // The decision (who pays what) is runUpkeep's; the money moves
  // here, through transferGold, so every upkeep dinar is ledgered.
  const upkeepRes = runUpkeep(cubes, population, gold + treasurySilver / 100, nextTotalMonths, citizens);
  cubes = upkeepRes.cubes;
  if (upkeepRes.treasuryPaid > 0) {
    const txUpkeep = transferSilverExact(
      {
        gold,
        treasurySilver,
        citizenWealth,
        palaceOfPeople,
        peoplesBank: zeroBank,
        ledger: [],
        day: input.day,
        citizens,
      },
      {
        from: 'treasury',
        to: 'palace',
        amountSilver: upkeepRes.treasuryPaid * 100,
        kind: 'materials',
        labelAr: 'صيانة المباني والمرافق',
        exact: true,
      }
    );
    if (txUpkeep.ok) {
      gold = txUpkeep.state.gold;
      treasurySilver = txUpkeep.state.treasurySilver ?? treasurySilver;
      palaceOfPeople = txUpkeep.state.palaceOfPeople;
    }
    pushLedger('materials', -upkeepRes.treasuryPaid, 'صيانة المباني والمرافق');
  }
  // Each owner's upkeep is settled citizen → palace through the
  // audited transfer (exact: the decision already proved the wallet
  // against his remaining wealth). The books' upkeep line follows
  // the money that ACTUALLY moved — a payment that failed would not
  // be booked (unreachable by the decision, recorded defensively).
  const paidUpkeepByCube: Record<number, number> = {};
  let ownerUpkeepPaid = 0;
  if (upkeepRes.ownerPayments.length > 0) {
    let upkeepSlice = {
      gold,
      treasurySilver,
      citizenWealth,
      palaceOfPeople,
      peoplesBank: zeroBank,
      ledger: [] as LedgerEntry[],
      day: input.day,
      citizens,
    };
    for (const payment of upkeepRes.ownerPayments) {
      const txOwner = transferSilverExact(upkeepSlice, {
        from: 'citizens',
        to: 'palace',
        amountSilver: payment.amount * 100,
        kind: 'materials',
        labelAr: `صيانة مشروع خاص (${payment.amount} ذهب)`,
        citizenId: payment.ownerId,
        exact: true,
      });
      if (!txOwner.ok) continue;
      upkeepSlice = txOwner.state;
      paidUpkeepByCube[payment.cubeId] =
        (paidUpkeepByCube[payment.cubeId] ?? 0) + payment.amount;
      ownerUpkeepPaid += payment.amount;
    }
    gold = upkeepSlice.gold;
    treasurySilver = upkeepSlice.treasurySilver ?? treasurySilver;
    citizenWealth = upkeepSlice.citizenWealth;
    palaceOfPeople = upkeepSlice.palaceOfPeople;
    if (upkeepSlice.citizens) citizens = upkeepSlice.citizens;
    if (ownerUpkeepPaid > 0) {
      pushLedger('materials', 0, `صيانة خاصة دفعها الملاك (${ownerUpkeepPaid} ذهب)`);
    }
  }
  if (Object.keys(paidUpkeepByCube).length > 0) {
    cubes = cubes.map((c) => {
      const upkeep = paidUpkeepByCube[c.id];
      return upkeep ? addToPrivateBooks(c, { upkeep }) : c;
    });
  }

  // (j0) Chain Step 3, chain-plan element 6 (iron/tools): the monthly
  // tool service — staffed workplaces' kits are repaired by the
  // kingdom's smiths and carpenters at the B22 law's fee, and their
  // consumables are drawn from the warehouse's tools stock (private
  // owners buy theirs at wholesale). All money moves inside
  // toolService through transferGold; the stats ride the summary so
  // the advisor can name an unmet month honestly.
  const toolServiceRes = runMonthlyToolService({
    cubes,
    citizens,
    staffedSlots: staffingForSpending.staffedSlots,
    prices: input.prices,
    warehouse,
    gold,
    treasurySilver,
    citizenWealth,
    palaceOfPeople,
    peoplesBank: zeroBank,
    day: input.day,
    totalMonths: nextTotalMonths,
  });
  cubes = toolServiceRes.cubes;
  citizens = toolServiceRes.citizens;
  warehouse = toolServiceRes.warehouse;
  gold = toolServiceRes.gold;
  treasurySilver = toolServiceRes.treasurySilver;
  citizenWealth = toolServiceRes.citizenWealth;
  for (const item of toolServiceRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }

  // (j1) Private Construction on approved empty plots
  const constructRes = processPrivateConstruction({
    cubes,
    citizens,
    warehouse,
    prices: input.prices,
    gold,
    treasurySilver,
    palaceOfPeople,
    now: input.now,
  });
  cubes = constructRes.cubes;
  citizens = constructRes.citizens;
  warehouse = constructRes.warehouse;
  gold = constructRes.gold;
  treasurySilver = constructRes.treasurySilver;
  citizenWealth = constructRes.citizenWealth;
  palaceOfPeople = constructRes.palaceOfPeople;
  for (const item of constructRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }

  const lastMonthStats: LastMonthStats = {
    ...spendRes.lastMonthStats,
    businessTax: businessTaxCollected,
    exportRevenue: exportRevenueGold,
    exportUnits,
    importCost: importCostGold,
    importUnits,
    livingBasketIndex: wageIndexState.lastBasket,
    wageFloorGold: minimumWageGold,
    projectLandTaxCollected,
    projectLandsTaxed,
    projectTaxUncollected,
    projectTaxStatements,
    importSink: spendRes.lastMonthStats.importSink + constructRes.importSink,
    taxWithheld: totalTaxWithheld,
    grantsPaid: totalGrantsPaid,
    // Chain Step 3, element 7 (Mizan م3): the allowance's own lines —
    // the م3 % line of the Mizan panel reads these, never a guess.
    toolRepairsServed: toolServiceRes.stats.repairsServed,
    toolRepairsUnmet: toolServiceRes.stats.repairsUnmet,
    toolConsumablesDrawn: toolServiceRes.stats.consumablesUsed,
    toolConsumablesUnmet: toolServiceRes.stats.consumablesUnmet,
    toolRepairCollected: toolServiceRes.stats.repairCollected,
    livingAllowancePaid: allowanceRes?.totalPaid ?? 0,
    livingAllowanceDue: allowanceRes?.totalDue ?? 0,
    livingAllowanceHouseholds:
      allowanceRes?.recipients.filter((r) => r.paidGold > 0).length ?? 0,
    // V5 Prompt 9: upkeep truth for the advisor briefing & panels.
    upkeepDue: upkeepRes.due,
    upkeepPaid: upkeepRes.paid,
    // V5 Prompt 11: inheritance truth for the briefing & panels.
    estatesSettled: inheritanceRes.settled.length,
    inheritanceToHeirs: inheritanceRes.totalToHeirs,
    inheritanceToPalace: inheritanceRes.totalToPalace,
    trustsReleased: inheritanceRes.releasedTrusts.length,
    unburiedGraves: inheritanceRes.unburied,
    // V5 Prompt 12: health truth for the briefing & panels.
    sickCitizens: healthRes.stats.sickAtEnd,
    newIllnessCases: healthRes.stats.newCases,
    recoveredCitizens: healthRes.stats.recovered,
    diseaseDeaths: diseaseDeathsThisMonth,
    clinicFeesCollected: healthRes.stats.feesCollected,
    clinicFeesWaived: healthRes.stats.feesWaived,
    medicineUsed: healthRes.stats.medicineUsed,
    medicineStockTotal: Object.values(health.clinicStock).reduce(
      (s, v) => s + Math.max(0, Math.floor(v)),
      0
    ),
  };

  // (j2) Land Requests: expire old unanswered (LAND_REQUEST_EXPIRY_MONTHS, V3.108) & generate
  // new ones — one per live shortage SIGNAL (element 2), never from a
  // generic motive. The stall snapshot for THIS month's end is
  // recorded first: next month's engine reads it, so a slot stalled
  // at two consecutive month ends has stood still a full month.
  const staffingForLandRequests = computeStaffing(cubes, population, citizens);
  lastMonthStats.stalledChainSlots = snapshotStalledChainSlots(
    cubes,
    chains,
    warehouse,
    staffingForLandRequests.staffedSlots
  );
  const emptyPrivateBeforeApprovals = new Set(
    cubes
      .filter((c) => typeof c.privateOwnerId === 'number' && c.themeId === null)
      .map((c) => c.id)
  );
  const landReqRes = runMonthlyLandRequests({
    cubes,
    citizens,
    landRequests: input.landRequests,
    totalMonths: nextTotalMonths,
    population,
    campCubeId: input.camp?.cubeId ?? null,
    embassyCubeIds: input.embassyCubeIds,
    prices: input.prices,
    chains,
    warehouse,
    // V3.148: land requests read last month's stall snapshot (a
    // full month stalled) but THIS month's recorded human-need
    // demand — an extra month of lag lost the seasonal window and
    // the specialist was never founded from the need that named it.
    lastMonthStats: {
      ...(input.lastMonthStats ?? createZeroLastMonthStats()),
      humanNeedUnmet: lastMonthStats.humanNeedUnmet,
      humanNeedBought: lastMonthStats.humanNeedBought,
      humanNeedGroupBuys: lastMonthStats.humanNeedGroupBuys,
      humanNeedObserved: lastMonthStats.humanNeedObserved,
      humanNeedSubstituteBought: lastMonthStats.humanNeedSubstituteBought,
      humanNeedDelivered: lastMonthStats.humanNeedDelivered,
      humanNeedCompostSeeds: lastMonthStats.humanNeedCompostSeeds,
    },
    staffedSlots: staffingForLandRequests.staffedSlots,
    politicsEnabled: input.politicsEnabled === true,
    founderThresholdMultiplier: pathFx.founderThresholdMultiplier,
    kingdomPath: kingdomPathAtStart,
    kingdomLevel: input.level ?? 1,
    // V3.64 grant rhythm: cap sized by live treasury surplus.
    treasuryGold: gold,
    payrollDueGold: wageRes.dueSilver / 100,
    privateAds,
    shareCubeIds: new Set(assetShares.map((r) => r.cubeId)),
  });
  let nextLandRequests = landReqRes.landRequests;
  let absenceInvestmentContracts: InvestmentContract[] = [
    ...(input.investmentContracts ?? []),
  ];
  // V3.98 absence decision loop: while the king is away, pending
  // citizen projects are decided by the kingdom's OWN declared tax
  // policy through the same resolveLandRequest path the king uses —
  // never a parallel approval. Grant kingdoms finance from treasury
  // musharaka; moderate-take kingdoms use a rich partner first, then
  // qard; no-tax kingdoms approve only self-funded or rich-partner
  // projects (no treasury finance); extractive kingdoms approve only
  // strongly self-funded projects and reject finance-dependent ones
  // with a recorded reason/cooldown. Live play is untouched: there
  // the king himself decides.
  if (isOffline) {
    for (const req of [...nextLandRequests]) {
      const grantAsk = Math.max(0, Math.floor(req.grantAsk ?? 0));
      const reserveGold = Math.max(0, Math.floor(req.partnerReserveGold ?? Math.ceil((req.reserveGold ?? 0) / 2)));
      const partner =
        grantAsk > 0
          ? pickPartnerSyndicate({
              citizens,
              founderId: req.citizenId,
              amountGold: grantAsk,
              reserveGold,
              protectedByCitizen: wageBillProtectionByCitizen(privateAds),
            })
          : null;
      let approve = false;
      let financeKind: 'qard_hasan' | 'musharaka' | 'rich_musharaka' =
        'qard_hasan';
      let reject = false;
      if (taxPolicy.mode === 'grant') {
        approve = true;
        financeKind = 'musharaka';
      } else if (taxPolicy.mode === 'take' && taxPolicy.percent <= 20) {
        approve = true;
        financeKind = partner ? 'rich_musharaka' : 'qard_hasan';
      } else if (taxPolicy.mode === 'none') {
        approve = grantAsk <= 0 || partner !== null;
        financeKind = 'rich_musharaka';
      } else {
        const planTotal = Math.max(1, Math.floor(req.planTotal ?? req.totalCost ?? 1));
        approve = grantAsk <= 0 && req.selfContribution >= planTotal * 0.8;
        reject = !approve;
      }
      if (!approve && !reject) continue;
      const res = resolveLandRequest({
        cubes,
        citizens,
        landRequests: nextLandRequests,
        policeRecords,
        gold,
        totalMonths: nextTotalMonths,
        requestId: req.id,
        approve,
        rejectReason: 'cost_too_high',
        financeKind,
        partnerCitizenId: null, // V3.104 resolve pools the syndicate itself
        prices: input.prices,
        payrollDueGold: wageRes.dueSilver / 100,
        privateAds,
        shareCubeIds: new Set(assetShares.map((r) => r.cubeId)),
      });
      if (!res.resolved) continue;
      cubes = res.cubes;
      citizens = res.citizens;
      nextLandRequests = res.landRequests;
      policeRecords = res.policeRecords;
      gold = res.gold;
      citizenWealth = res.citizenWealth;
      if (res.contract) absenceInvestmentContracts.push(res.contract);
      for (const item of res.ledgerItems) {
        pushLedger(item.kind, item.amount, item.labelAr);
      }
    }
  }

  // (j3) V3.111 build newly approved projects in the SAME boundary.
  // Measured seed11: weaver founder held reserve + construction
  // advance for a month, personal spending ate the advance, then
  // construction left him 0 gold + 14 silver and illiquid at birth.
  // Financing is for the asset: it is spent on the asset at once,
  // leaving the founder's reserve as real wage float. Only plots
  // approved in this boundary run here, so old plots never retry
  // twice in one month.
  const newlyApprovedCubeIds = new Set(
    cubes
      .filter(
        (c) =>
          typeof c.privateOwnerId === 'number' &&
          c.themeId === null &&
          c.privateIntendedTheme != null &&
          !emptyPrivateBeforeApprovals.has(c.id)
      )
      .map((c) => c.id)
  );
  if (newlyApprovedCubeIds.size > 0) {
    const immediateConstructRes = processPrivateConstruction({
      cubes,
      citizens,
      warehouse,
      prices: input.prices,
      gold,
      treasurySilver,
      palaceOfPeople,
      now: input.now,
      onlyCubeIds: newlyApprovedCubeIds,
    });
    cubes = immediateConstructRes.cubes;
    citizens = immediateConstructRes.citizens;
    warehouse = immediateConstructRes.warehouse;
    gold = immediateConstructRes.gold;
    treasurySilver = immediateConstructRes.treasurySilver;
    citizenWealth = immediateConstructRes.citizenWealth;
    palaceOfPeople = immediateConstructRes.palaceOfPeople;
    lastMonthStats.importSink += immediateConstructRes.importSink;
    for (const item of immediateConstructRes.ledgerItems) {
      pushLedger(item.kind, item.amount, item.labelAr);
    }
  }

  // (k) Private Job Ads sync & Private Labor Matching (after crown matching & construction)
  const prevPrivJobById = new Map<number, number | null>();
  for (const c of citizens) {
    prevPrivJobById.set(c.id, c.jobCubeId);
  }
  const privMatchRes = runPrivateLaborMatching({
    cubes,
    citizens,
    privateAds,
    totalMonths: nextTotalMonths,
    minimumWageGold,
    wagePressure: wagePressureFactors,
  });
  privateAds = privMatchRes.privateAds;
  citizens = privMatchRes.citizens.map((c) => {
    const prevJob = prevPrivJobById.get(c.id) ?? null;
    if (prevJob === null && c.jobCubeId !== null) {
      return addCitizenMemory(c, {
        month: nextTotalMonths,
        kind: 'job_gained',
        cubeId: c.jobCubeId,
        amount: null,
      });
    }
    if (prevJob !== null && c.jobCubeId === null) {
      return addCitizenMemory(c, {
        month: nextTotalMonths,
        kind: 'job_lost',
        cubeId: prevJob,
        amount: null,
      });
    }
    return c;
  });
  citizenWealth = sumCitizenWealth(citizens);

  // (k2) V5 Prompt 9: Class economy pass — classes re-derived from final
  // monthly state (mobility + history), generosity transfers between kin,
  // conditional theft by the desperate, and closure of private projects
  // whose owners cannot pay their own wage bill. Fines are the only gold
  // that moves here (citizens -> treasury); everything else is conserved
  // inside the citizenry or returned whole.
  // Chain Step 3 (element 2 M4/M5): the class pass DELETES the ads of
  // the businesses it closes — so the unpaid wages (which live on the
  // ads) are snapshotted here, before it runs, for the closure sale
  // below. The theme snapshot is the diff the sale uses to find every
  // business that closed this month.
  const debtsByCube = new Map<number, Array<{ workerId: number; amount: number }>>();
  for (const ad of privateAds) {
    const debt = ad.unpaidWage ?? 0;
    if (debt <= 0) continue;
    const workerId = ad.unpaidWorkerId;
    if (typeof workerId !== 'number') continue;
    const arr = debtsByCube.get(ad.cubeId) ?? [];
    arr.push({ workerId, amount: debt });
    debtsByCube.set(ad.cubeId, arr);
  }
  const cubesBeforeClassPass = cubes.map((c) => ({ ...c }));
  const classRes = runClassMonthlyPass({
    citizens,
    cubes,
    warehouse,
    privateAds,
    totalMonths: nextTotalMonths,
  });
  citizens = classRes.citizens;
  cubes = classRes.cubes;
  warehouse = classRes.warehouse;
  privateAds = classRes.privateAds;
  if (classRes.newFaxes.length > 0) {
    officeFaxes = appendOrMergeFaxes(officeFaxes, classRes.newFaxes, isOffline);
  }
  if (classRes.treasuryGain > 0) {
    gold += classRes.treasuryGain;
    pushLedger('fine', classRes.treasuryGain, 'المواطنون ← خزينة المملكة — غرامات سرقة مضبوطة');
  }
  citizenWealth = sumCitizenWealth(citizens);
  lastMonthStats.theftsAttempted = classRes.theftsAttempted;
  lastMonthStats.theftsCaught = classRes.theftsCaught;
  lastMonthStats.generosityGiven = classRes.generosityGiven;
  lastMonthStats.projectsClosed = classRes.projectsClosed;

  // Chain Step 3 (element 2 M4/M5): the no-sales closure rule and the
  // closure sale (plan element 3, closures (b) + the stock sale).
  //
  // The businesses the class pass closed are found by diffing the
  // theme snapshot above. The no-sales rule closes a business that
  // sold nothing for CLOSURE_NO_SALE_MONTHS completed months running
  // while holding no stock at all; its counter rides the cube, and a
  // month with any sale or any stock resets it. Its effects mirror
  // the wage rule exactly (theme gone, ads gone, fax, owner memory).
  // The sale then sells every closed business's remaining stock at
  // wholesale, pays its unpaid wages first, and leaves the remainder
  // with the owner — and the sale's `sales` line is booked on the
  // closing cube BEFORE the month-end snapshot below, so the
  // liquidation lands in the final month's books: the closure record,
  // not the next month's.
  const closedThisMonth = new Set<number>();
  for (const before of cubesBeforeClassPass) {
    if (typeof before.privateOwnerId !== 'number' || !before.themeId) continue;
    const after = cubes.find((c) => c.id === before.id);
    if (after && !after.themeId) closedThisMonth.add(before.id);
  }
  const noSaleFaxes: OfficeFax[] = [];
  let noSaleClosed = 0;
  for (const cube of [...cubes]) {
    if (cube.owner !== 'player') continue;
    if (typeof cube.privateOwnerId !== 'number') continue;
    if (!cube.themeId || cube.themeId === 'house') continue;
    if (closedThisMonth.has(cube.id)) continue;
    const monthSales = cube.privateBooks?.sales ?? 0;
    let stock = 0;
    for (const slot of [0, 1] as const) {
      const store = chains.stores[makeSlotKey(cube.id, slot)];
      if (!store) continue;
      for (const resource of CHAIN_RESOURCE_KEYS) stock += store[resource] ?? 0;
    }
    const idle =
      monthSales === 0 && stock === 0 ? (cube.privateNoSaleMonths ?? 0) + 1 : 0;
    if (idle < CLOSURE_NO_SALE_MONTHS) {
      if (idle !== (cube.privateNoSaleMonths ?? 0)) {
        cubes = cubes.map((c) =>
          c.id === cube.id ? { ...c, privateNoSaleMonths: idle } : c
        );
      }
      continue;
    }
    closedThisMonth.add(cube.id);
    noSaleClosed += 1;
    const owner = citizens.find((c) => c.id === cube.privateOwnerId);
    noSaleFaxes.push({
      id: `closure-nosales-${nextTotalMonths}-${cube.id}`,
      month: nextTotalMonths,
      office: 'labor',
      textAr: `أُغلق مشروع ${owner?.name ?? 'مواطن'} — لا مبيعات ولا مخزون ${CLOSURE_NO_SALE_MONTHS} أشهر متتالية`,
      status: 'unread',
    });
    cubes = cubes.map((c) =>
      c.id === cube.id
        ? {
            ...c,
            themeId: null,
            secondThemeId: null,
            progress: 0,
            secondProgress: 0,
            shortage: null,
            secondShortage: null,
            privateIntendedTheme: null,
            privateNoSaleMonths: 0,
            degraded: false,
          }
        : c
    );
    privateAds = privateAds.filter((a) => a.cubeId !== cube.id);
    if (owner) {
      citizens = citizens.map((c) =>
        c.id === owner.id
          ? addCitizenMemory(c, {
              month: nextTotalMonths,
              kind: 'job_lost',
              cubeId: cube.id,
              amount: null,
            })
          : c
      );
    }
  }
  if (noSaleFaxes.length > 0) {
    officeFaxes = appendOrMergeFaxes(officeFaxes, noSaleFaxes, isOffline);
  }
  if (noSaleClosed > 0) {
    lastMonthStats.projectsClosed += noSaleClosed;
  }
  if (closedThisMonth.size > 0) {
    for (const cubeId of [...closedThisMonth].sort((a, b) => a - b)) {
      const cube = cubes.find((c) => c.id === cubeId);
      if (!cube || typeof cube.privateOwnerId !== 'number') continue;
      const sale = sellClosedBusinessStock({
        cubeId,
        ownerId: cube.privateOwnerId,
        chains,
        warehouse,
        cubes,
        prices: input.prices,
        gold: {
          gold,
          treasurySilver,
          citizenWealth,
          palaceOfPeople,
          // The bank step declares `peoplesBank` later; the sale never
          // touches the bank, so the input value rides through.
          peoplesBank: input.peoplesBank ?? {
            gold: 5000,
            portfolio: {},
            totalTrades: 0,
            lastTradeMonth: null,
            lastTradeAr: null,
          },
          ledger: [],
          day: input.day,
          citizens,
        },
        debts: debtsByCube.get(cubeId) ?? [],
        shareRecord: assetShares.find((r) => r.cubeId === cubeId) ?? null,
      });
      chains = sale.chains;
      warehouse = sale.warehouse;
      gold = sale.gold.gold;
      treasurySilver = sale.gold.treasurySilver ?? treasurySilver;
      citizenWealth = sale.gold.citizenWealth;
      palaceOfPeople = sale.gold.palaceOfPeople;
      if (sale.gold.citizens) citizens = sale.gold.citizens;
      for (const item of sale.gold.ledger) {
        pushLedger(item.kind, item.amount, item.labelAr);
      }
      if (sale.saleTotal > 0) {
        cubes = cubes.map((c) =>
          c.id === cubeId ? addToPrivateBooks(c, { sales: sale.saleTotal }) : c
        );
      }
    }
  }

  // (l) Bank installments & People's Bank trades (processBankMonth)
  const activeLoanIdBefore =
    (input.bankLoans ?? []).find((l) => l.status === 'active')?.id ?? null;
  const bankRes = processBankMonth({
    cubes,
    gold,
    treasurySilver,
    palaceOfPeople,
    bankTrust: input.bankTrust ?? 70,
    bankLoans: input.bankLoans ?? [],
    peoplesBank: input.peoplesBank ?? {
      gold: 5000,
      portfolio: {},
      totalTrades: 0,
      lastTradeMonth: null,
      lastTradeAr: null,
    },
    prices: input.prices,
    dailyBought: input.dailyBought ?? {},
    dailySold: input.dailySold ?? {},
    totalMonths: nextTotalMonths,
    day: input.day,
    lastBankNetWorthWarnMonth: input.lastBankNetWorthWarnMonth ?? 0,
    isOffline,
  });
  cubes = bankRes.cubes;
  gold = bankRes.gold;
  treasurySilver = bankRes.treasurySilver;
  palaceOfPeople = bankRes.palaceOfPeople;
  let bankTrust = bankRes.bankTrust;
  const bankLoans = bankRes.bankLoans;
  let peoplesBank = bankRes.peoplesBank;
  const nextDailyBought = bankRes.dailyBought;
  const nextDailySold = bankRes.dailySold;
  // Citizen retail requests/supply feed tomorrow's price rollover as
  // daily averages (monthly units / 30). Net unmet demand raises the
  // price; surplus shelf supply lowers it. Zero net demand is flat.
  for (const [good, units] of Object.entries(spendRes.demandVolumes ?? {})) {
    nextDailyBought[good] = (nextDailyBought[good] ?? 0) + Math.round(units / 30);
  }
  for (const [good, units] of Object.entries(spendRes.supplyVolumes ?? {})) {
    nextDailySold[good] = (nextDailySold[good] ?? 0) + Math.round(units / 30);
  }
  // Matched world-demand trade is price-NEUTRAL: an export is neighbor
  // demand already met by our surplus supply, an import is neighbor
  // supply already met by our deficit demand. Injecting matched export
  // volume as net bought pressure ratcheted crops to 25 silver (anchor
  // 9) by month 36 despite 538-828 units in stock (measured 4x6x36,
  // 2026-12-09/10) and inflated the basket to 133-142. Counting it as
  // unmatched supply crashed prices to the floor in earlier measurement.
  // Only UNMATCHED pressure (citizen net demand/supply above) moves the
  // silver price — supply/demand balance per owner ruling 2026-12-08.
  void tradeSoldVolumes;
  void tradeBoughtVolumes;
  const nextBankNetWorthWarnMonth = bankRes.lastBankNetWorthWarnMonth;
  for (const item of bankRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }
  officeFaxes = appendOrMergeFaxes(officeFaxes, bankRes.officeFaxes, isOffline);
  if (officeFaxes.length > MAX_STORED_FAXES) {
    officeFaxes = officeFaxes.slice(officeFaxes.length - MAX_STORED_FAXES);
  }

  // (l1b) Board queue #2: Istisna' construction installments —
  // settled after payroll (always senior, earlier in this processor)
  // and after the bank-loan installments, from what the treasury
  // actually holds. A miss at hardship defers the scheduled amount
  // (إنظار المعسر): the contracted sale price never grows.
  const istisnaRes = processIstisnaMonth({
    constructionIstisna:
      input.constructionIstisna ?? createConstructionIstisna(),
    peoplesBank,
    gold,
    bankTrust,
    totalMonths: nextTotalMonths,
    day: input.day,
    isOffline,
    cubes,
    inflationIndex: input.inflationIndex,
    prices: input.prices,
  });
  gold = istisnaRes.gold;
  peoplesBank = istisnaRes.peoplesBank;
  bankTrust = istisnaRes.bankTrust;
  cubes = istisnaRes.cubes;
  const constructionIstisna = istisnaRes.constructionIstisna;
  for (const item of istisnaRes.ledgerItems) {
    pushLedger(item.kind, item.amount, item.labelAr);
  }
  officeFaxes = appendOrMergeFaxes(officeFaxes, istisnaRes.officeFaxes, isOffline);
  if (officeFaxes.length > MAX_STORED_FAXES) {
    officeFaxes = officeFaxes.slice(officeFaxes.length - MAX_STORED_FAXES);
  }
  lastMonthStats.istisnaInstallmentsPaid = istisnaRes.stats.installmentsPaid;
  lastMonthStats.istisnaDeferredAdded = istisnaRes.stats.deferredAdded;
  lastMonthStats.istisnaMissed = istisnaRes.stats.missed;
  lastMonthStats.istisnaCollateralSold = istisnaRes.stats.collateralSold;

  // Log decree when active-play scheduled installment completes the loan (never offline)
  if (!isOffline && activeLoanIdBefore !== null) {
    const finishedLoan = bankLoans.find((l) => l.id === activeLoanIdBefore);
    if (finishedLoan && finishedLoan.status === 'repaid') {
      decrees = logDecree(decrees, {
        month: nextTotalMonths,
        kind: 'loan_repaid',
        labelAr: 'اكتمال سداد القرض الحسن',
        projectedAr: 'ثقة قصر الشعب +10 وتحرير الأراضي المرهونة',
        projectedValue: 10,
      });
    }
  }

  // Compute observed stored satisfaction at this boundary (same formula + mood + caps as reducer)
  const taxMoodDelta = computeTaxMoodDelta(
    taxPolicy,
    citizenWealth,
    population
  );
  const boundaryNeeds = computeNeedsAndSatisfaction(
    cubes,
    warehouse,
    population,
    Boolean(input.hungerFlag),
    taxMoodDelta,
    citizens,
    nextTotalMonths
  );
  // Mega-audit Tier 2 (S3): proportional arrears penalty, not the old
  // binary cap — see people.ts arrearsSatisfactionPenalty.
  // Board queue #2: overdue Istisna' installments are real unpaid
  // obligations of the crown, so the boundary satisfaction carries
  // them through the same proportional channel — computed here
  // only; state.arrears itself stays wages-only (see gameState).
  const observedSatisfaction = Math.max(0, Math.min(100, applyArrearsPenalty(
    boundaryNeeds.satisfaction,
    nextArrears + wageRes.arrears.silver / 100 + istisnaOverdue(constructionIstisna),
    population
  ) + Math.round(pathFx.satisfactionPull)));

  // (l2) Recompute provinces, sync arrival camp & record province events BEFORE Advisor briefing
  const prevProvinces: Province[] = input.provinces ?? [];
  const prevCamp: ArrivalCamp = input.camp ?? { cubeId: null, residentIds: [] };
  const prevProvinceEvents: ProvinceEvent[] = input.provinceEvents ?? [];

  const nextProvinces = computeProvinces({
    cubes,
    citizens,
    population,
    totalMonths: nextTotalMonths,
  });
  const campResult = syncArrivalCamp(
    citizens,
    cubes,
    nextTotalMonths,
    prevCamp.cubeId,
    input.embassyCubeIds
  );
  citizens = campResult.citizens;
  const nextCamp = campResult.camp;
  const nextPendingArrivals = campResult.pendingArrivals;

  const provinceAdditions: ProvinceEvent[] = diffProvincesForEvents(
    prevProvinces,
    nextProvinces,
    nextTotalMonths
  );
  if (nextPendingArrivals > 0) {
    const palaceCube = findPalaceCube(cubes);
    const campRefCubeId = nextCamp.cubeId ?? palaceCube?.id ?? 0;
    provinceAdditions.push(
      createProvinceEvent(
        'camp_full',
        nextTotalMonths,
        campRefCubeId,
        `مخيم الوصول ممتلئ — ${newcomersCountAr(nextPendingArrivals)} في الطريق، ومفيش معاد مضمون`
      )
    );
  }
  const recProvEvents = recordProvinceEvents(
    prevProvinceEvents,
    provinceAdditions
  );
  const nextProvinceEvents = recProvEvents.events;
  const addedProvinceEvents = recProvEvents.added;

  // (l3) V5 Prompt 5 Element 3: Opinion of the king drift — LAST citizen step before trims
  // Monthly-only kinds match month === nextTotalMonths; live-play-only kinds match month === monthJustEnded
  // (plus child_born from live daily growth / offline pre-reconcile at monthJustEnded when step (f) did not birth).
  const monthJustEndedForOpinion = nextTotalMonths - 1;
  // Step-5 hook 1: the mood->opinion pull is a consequential citizen
  // decision — its records are collected here and written through
  // the SINGLE write point (priors.appendDecisionLog) after the map.
  const moodDecisionRecords: DecisionRecord[] = [];
  citizens = citizens.map((c) => {
    const thisMonthMemories = c.memories.filter((m) => {
      if (
        m.kind === 'prayer_attended' ||
        m.kind === 'land_bought' ||
        m.kind === 'land_denied'
      ) {
        return m.month === monthJustEndedForOpinion;
      }
      if (m.kind === 'child_born') {
        return (
          m.month === nextTotalMonths ||
          (recRes.birthsCount === 0 && m.month === monthJustEndedForOpinion)
        );
      }
      return m.month === nextTotalMonths;
    });
    const driftedOpinion = computeOpinionDrift(c, thisMonthMemories);
    // V5 Prompt 10 (E5, B12 foundation): refresh the mood cache from the
    // citizen's real memories and let mood colour his opinion of the
    // king with a SMALL bounded pull (±4 max) applied AFTER the Prompt 5
    // drift — the drift function itself is untouched, and a neutral mood
    // (no recent memories) changes nothing at all.
    const mood = computeCitizenMood(c, nextTotalMonths);
    const pull = moodOpinionPull(mood);
    if (pull !== 0) {
      moodDecisionRecords.push({
        citizenId: c.id,
        month: nextTotalMonths,
        action: 'mood_opinion',
        factors: [{ key: 'mood', weight: mood }],
        outcome: pull,
      });
    }
    const nextOpinion = Math.max(
      -100,
      Math.min(100, driftedOpinion + pull)
    );
    return nextOpinion === c.opinionOfKing && mood === c.mood
      ? c
      : { ...c, opinionOfKing: nextOpinion, mood };
  });
  if (moodDecisionRecords.length > 0) {
    decisionLog = appendDecisionLog(decisionLog, moodDecisionRecords);
  }

  // (l4) Mega-audit Tier 6 (FOUNDATIONS): the character spine grows
  // here, once per month, from work actually done in the month that
  // just ended — V3.283 gates practice on jobSinceMonth, so a citizen
  // seated by this processor's own matching (stamped nextTotalMonths)
  // earns nothing until he has worked a month. The
  // crew/venue he shared is the contact that moved his bonds, and the
  // conversations he held are composed from the world as it now
  // stands (post-drift opinions included). Skills first (a
  // conversation can truthfully cite the level just earned), then
  // peer contacts, then conversations (which move bonds through the
  // same write path). Offline months run the identical pass with the
  // seeded rng threaded in — survival, not growth, is about gold and
  // goods; a people's inner life does not pause for the king's
  // absence, and it must replay identically for identical saves.
  citizens = growSkillsForMonth(citizens, nextTotalMonths - 1, cubes);
  citizens = runPeerContactsPass(citizens, cubes, nextTotalMonths - 1);
  // Chain Step 5 (E5): with the learning flag on, the conversation
  // book is composed by the model adapter (live citizens -> model
  // snapshots -> generateConversation) over the same co-location
  // pairs, consuming the E4 world view built from the pre-month
  // state; with the flag off the seed generator runs exactly as
  // before — this branch is the only difference, and it is never
  // entered on an OFF month.
  const conversationsRes =
    input.citizenLearningEnabled === true
      ? generateModelMonthlyConversations({
          citizens,
          cubes,
          warehouse,
          prices: input.prices,
          totalMonths: nextTotalMonths,
          rng: input.rng,
          eternalRecord,
          world: buildWorldSnapshot({
            totalMonths: input.totalMonths,
            citizens,
            mizanSnapshots: input.mizanSnapshots ?? [],
          }),
        })
      : generateMonthlyConversations({
          citizens,
          cubes,
          warehouse,
          prices: input.prices,
          totalMonths: nextTotalMonths,
          rng: input.rng,
        });
  citizens = conversationsRes.citizens;

  // Kingdom path memory: this month's real evidence moves slow stocks.
  // No poverty/class statistic is read here; divergence comes from
  // decisions, buildings, trade, taxes/grants and private activity.
  const pathEvidence = (() => {
    const themeCounts = new Map<string, number>();
    let welfareBuildings = 0;
    let coerciveBuildings = 0;
    let crownMarketSlots = 0;
    let privateMarketSlots = 0;
    const marketSlotOwners: (string | number)[] = [];
    const resourceSlots = new Map<string, number>();
    let resourceSlotTotal = 0;
    for (const cube of cubes) {
      // V3.601: a degraded (stopped) building serves nobody — it is
      // no welfare/coercive/market/resource evidence for the path.
      if (cube.degraded) continue;
      for (const themeId of [cube.themeId, cube.secondThemeId]) {
        if (!themeId) continue;
        themeCounts.set(themeId, (themeCounts.get(themeId) ?? 0) + 1);
        // Houses are shelter, not welfare capacity: counting them
        // saturated the welfare stock for every ruler alike.
        if (['clinic','school','mosque','garden','theater'].includes(themeId)) welfareBuildings += 1;
        if (['police','prison','guard'].includes(themeId)) coerciveBuildings += 1;
        if (['shop','grand_market','market'].includes(themeId)) {
          if (typeof cube.privateOwnerId === 'number') {
            privateMarketSlots += 1;
            marketSlotOwners.push(cube.privateOwnerId);
          } else {
            crownMarketSlots += 1;
            marketSlotOwners.push('crown');
          }
        }
        const resource = THEMES[themeId]?.outputResource;
        if (resource) {
          resourceSlots.set(resource, (resourceSlots.get(resource) ?? 0) + 1);
          resourceSlotTotal += 1;
        }
      }
    }
    const specialization: Partial<Record<string, number>> = {};
    if (resourceSlotTotal > 0) {
      for (const [resource, count] of resourceSlots) specialization[resource] = count / resourceSlotTotal;
    }
    return {
      taxMode: taxPolicy.mode,
      taxPercent: taxPolicy.percent,
      grantsPaidGold: totalGrantsPaid,
      taxWithheldGold: totalTaxWithheld,
      exportUnits,
      importUnits,
      privateBusinesses: cubes.filter((c) => !c.degraded && typeof c.privateOwnerId === 'number' && c.themeId && c.themeId !== 'house').length,
      // V3.641: standing registered private seats only — raw
      // employerId counted degraded/demolished/child records.
      privateEmployees: countWorkingPrivateEmployees(cubes, citizens, nextTotalMonths),
      landApprovals: constructRes.builtCount,
      landRejections: citizens.filter((c) => c.deniedLandMonth === nextTotalMonths - 1).length,
      monopolyShare: monopolyShareFromSlots(crownMarketSlots, privateMarketSlots),
      marketHHI: marketHHIFromOwners(marketSlotOwners),
      specialization: specialization as never,
      welfareBuildings,
      coerciveBuildings,
      arrearsGold: nextArrears,
      satisfaction: observedSatisfaction,
      borderOpen: input.borderOpen !== false,
    };
  })();
  const kingdomPathState = evolveKingdomPathMonth(kingdomPathAtStart, pathEvidence, nextTotalMonths);
  // (m) Advisor briefing (pure observer at end; runs once per month boundary; skipped on non-final offline months)
  const shouldComputeBriefing =
    !input.skipBriefing && input.advisorBriefing?.month !== nextTotalMonths;
  // V3.89 gradual defection — the stage step on the month's final
  // citizens (post opinion drift), BEFORE the briefing so the graded
  // Arabic warnings ride this month's advisor lines. Observed
  // satisfaction is the shared term; each household's own life decides.
  const defectionMonth = runDefectionMonth(
    defectionBook,
    citizens,
    { ...defectionCtx, satisfaction: observedSatisfaction, arrears: nextArrears, arrearsSilver: wageRes.arrears.silver, cubes },
    defectionShield
  );
  defectionBook = defectionMonth.book;
  const advisorBriefingBase: AdvisorBriefing | null = shouldComputeBriefing
    ? computeAdvisorBriefing({
        month: nextTotalMonths,
        arrears: nextArrears,
        arrearsSilver: wageRes.arrears.silver,
        bankLoans,
        inflationIndex: input.inflationIndex,
        lastMonthStats,
        citizens,
        totalMonths: nextTotalMonths,
        peoplesBank,
        constructionIstisna,
        cubes,
        prices: input.prices,
        gold,
        citizenWealth,
        population,
        satisfaction: observedSatisfaction,
        needs: boundaryNeeds.needs,
        hungerFlag: Boolean(input.hungerFlag),
        provinces: nextProvinces,
        provinceEvents: nextProvinceEvents,
        pendingArrivals: nextPendingArrivals,
        warehouse,
        stores: chains.stores,
        chains,
        priceHistory: input.priceHistory,
        stockHistory: input.stockHistory,
        palaceGold: palaceOfPeople.gold,
        salaryMode,
        minimumWageGold,
        wagePressure: wagePressureFactors,
        kingdomPath: kingdomPathState,
        playerLevel: input.level ?? 1,
      })
    : (input.advisorBriefing ?? null);
  const advisorBriefing: AdvisorBriefing | null =
    advisorBriefingBase && defectionMonth.lines.length > 0
      ? {
          ...advisorBriefingBase,
          lines: [...defectionMonth.lines, ...advisorBriefingBase.lines],
        }
      : advisorBriefingBase;

  // (n) Decree actuals -> trim (measure FIRST, trim AFTER so unmeasured decrees are never dropped)
  const monthJustEnded = nextTotalMonths - 1;
  decrees = measureDecreeActuals(
    decrees,
    monthJustEnded,
    lastMonthStats,
    observedSatisfaction
  );
  decrees = trimDecrees(decrees);

  const lastPayroll: PayrollRecord = {
    day: input.day,
    workers: payroll.workers,
    due: payroll.due,
    paid,
    ...payrollStatement,
  };

  // Chain Step 3 (element 2 M4/M5): the month's books close here — the
  // running month (settlements during the month plus this boundary's
  // payroll and upkeep) becomes last month, and a fresh empty book
  // opens for the new month. Every privately-owned cube snapshots,
  // including one that closed this month: its final month's books are
  // the closure record, not a number that quietly disappears.
  cubes = cubes.map((c) =>
    typeof c.privateOwnerId === 'number' ? snapshotPrivateBooks(c) : c
  );

  // V3.75: investment finance settlement on the just-closed books —
  // qard/istisna installments and musharaka profit shares, only from
  // founder cash above his owner reserve; deferral adds nothing.
  let nextInvestmentContracts =
    absenceInvestmentContracts.length > 0
      ? absenceInvestmentContracts
      : input.investmentContracts;
  if (nextInvestmentContracts && nextInvestmentContracts.length > 0) {
    const reserveByCitizen = new Map<number, number>();
    for (const cube of cubes) {
      if (typeof cube.privateOwnerId === 'number') {
        reserveByCitizen.set(cube.privateOwnerId, ownerReserveGold(cubes, cube));
      }
    }
    const finRes = settleInvestmentContractsMonth({
      contracts: nextInvestmentContracts,
      citizens,
      cubes,
      gold,
      totalMonths: nextTotalMonths,
      reserveByCitizen,
    });
    nextInvestmentContracts = finRes.contracts;
    citizens = finRes.citizens;
    gold = finRes.gold;
    citizenWealth = sumCitizenWealth(citizens);
    for (const item of finRes.ledgerItems) {
      pushLedger(item.kind, item.amount, item.labelAr);
    }
  }

  // Chain Step 3, element 7 (Mizan م7): the month-boundary balance
  // snapshot + the read-only detectors. Every number is measured
  // from the state this boundary actually produced; the detectors'
  // reports ride the summary as DISPLAY data — no line below or above
  // this block branches on them, and the food-channel suite proves
  // the whole boundary is number-identical with the block's outputs
  // stripped. Entity availability follows each seat's own rules:
  // the palace above its 500 reserve through its 600/month valve,
  // the bank above its 1,000 floor, the treasury in full.
  const mizanSnapshot: MizanMonthSnapshot = (() => {
    // The queue's one definition now lives in laborOffice
    // (computeWaitingByTheme) — the م4 wage-pressure signal reads
    // the same computation, so the snapshot and the market can
    // never fork into two queue truths.
    const waitingByTheme: Record<string, number> =
      computeWaitingByTheme(citizens, nextTotalMonths, cubes);
    const vacantThemes: string[] = [];
    for (const cube of cubes) {
      if (cube.owner !== 'player') continue;
      const slotThemes: Array<ThemeId | null> = [cube.themeId, cube.secondThemeId];
      slotThemes.forEach((themeId, slot) => {
        if (!themeId) return;
        if ((THEMES[themeId].workers ?? 0) <= 0) return;
        if (!staffingForSpending.staffedSlots.has(makeSlotKey(cube.id, slot as SlotIndex))) {
          if (!vacantThemes.includes(themeId)) vacantThemes.push(themeId);
        }
      });
    }
    const palaceGoldNow = Math.max(0, Math.floor(palaceOfPeople.gold));
    const bankGoldNow = Math.max(0, Math.floor(peoplesBank.gold));
    // م5 descriptive gauges (element 8), derived from THIS month's
    // audited settlements — display only, nothing reads them back:
    // silver's share = the wage value that settled through the silver
    // purse (paidSilver, in gold terms) ÷ the month's total measured
    // transaction value (wages + citizen spending + repair fees +
    // private wages). Value dwell = citizen wealth ÷ citizen
    // spending (stock ÷ flow, in months).
    const silverSettledGold = Math.max(0, wageRes.paidSilver) / 100;
    const transactionValue =
      silverSettledGold +
      Math.max(0, spendRes.totalCitizenSpent) +
      Math.max(0, toolServiceRes.stats.repairCollected) +
      Math.max(0, privPayRes.privateWagesPaid);
    const silverRatioPct =
      transactionValue > 0
        ? Math.round((silverSettledGold / transactionValue) * 1000) / 10
        : null;
    // QW3 (treasury stress alert): the month's treasury cover,
    // measured with the §3-2 gauge's own formula at this boundary —
    // (treasury + palace-reachable through its valve) ÷ the month's
    // measured outflow (payroll paid + upkeep paid + living
    // allowance paid, the gauge's three channels) — plus the
    // outflow's decomposition and the month's income on the gauge's
    // revenue trio, so the read-only alert detector can name the
    // number, its direction and its top real cause. Display only:
    // nothing anywhere branches on these fields.
    const outflowPayrollGold = Math.max(0, lastPayroll.paid);
    const outflowUpkeepGold = Math.max(0, lastMonthStats.upkeepPaid ?? 0);
    const outflowAllowanceGold = Math.max(0, lastMonthStats.livingAllowancePaid ?? 0);
    const coverOutflowGold =
      outflowPayrollGold + outflowUpkeepGold + outflowAllowanceGold;
    const treasuryCoverMonths =
      coverOutflowGold > 0
        ? Math.round(
            ((Math.max(0, gold) + Math.min(Math.max(0, palaceGoldNow - 500), 600)) /
              coverOutflowGold) *
              10
          ) / 10
        : null;
    const treasuryIncomeGold =
      Math.max(0, lastMonthStats.foodRevenue) +
      Math.max(0, lastMonthStats.leisureRevenue) +
      Math.max(0, lastMonthStats.businessTax);
    const valueDwellMonths =
      spendRes.totalCitizenSpent > 0
        ? Math.round((Math.max(0, citizenWealth) / spendRes.totalCitizenSpent) * 10) / 10
        : null;
    // Scenario S2 — the month's mission observation runs BEFORE
    // the coin boundary: a mission completed this month enqueues
    // its reward into the queue the boundary is about to convert,
    // and a fee credit lands in the purse the boundary is about
    // to read. Facts are this month's own records: the food
    // channel's stats, the labor-office count over the final
    // citizens, and the payroll record (paid, never paper-due).
    if (scenarioState && kingsCoinState) {
      let coin = kingsCoinState;
      const fees = Math.max(0, Math.floor(input.scenarioFeesCollectedSilver ?? 0));
      if (fees > 0) {
        const feeRes = creditFeesToMissionFund(coin, fees);
        coin = feeRes.coin;
        scenarioState = recordFeeLine(
          scenarioState,
          nextTotalMonths,
          input.day,
          feeRes.creditedSilver
        );
      }
      const foodClean =
        (spendRes.lastMonthStats.unmetFood ?? 0) === 0 &&
        (spendRes.lastMonthStats.foodShortageCauses ?? []).length === 0;
      // V3.635: shared count by the game's age law — the inline
      // copy divided age by 12, so nobody was ever able-unemployed.
      // V3.668: cubes supplied so a raw/fake job record or a
      // degraded seat no longer hides a CV holder (V3.611 law).
      const ableUnemployed = countAbleUnemployed(citizens, nextTotalMonths, cubes);
      const wagesFullyPaid =
        paid + 1e-9 >= payroll.due &&
        wageRes.arrears.gold === 0 &&
        wageRes.arrears.silver === 0;
      const obs = observeScenarioMonth(scenarioState, coin, {
        totalMonths: nextTotalMonths,
        level: input.level ?? 1,
        foodClean,
        ableUnemployed,
        wagesFullyPaid,
      });
      scenarioState = obs.scenario;
      kingsCoinState = obs.coin;
    }
    // S1 — King's Currency boundary step (design §1.3/§1.4): rank
    // and rate recompute, the conditional treasury-surplus transfer
    // (coverage > 9 months only, 2% of the excess — debited from
    // the treasury purse locals here so both sides of the transfer
    // land in this same return), the milestone earmark, and the
    // conversion of everything owed in salary → bonus → mission
    // FIFO order under the hard B >= 1.0 rule. The cover gauge
    // above was measured before this debit — it describes the
    // month that was; the debit opens the new month.
    if (kingsCoinState) {
      const meanWageGold =
        payroll.workers > 0 ? payroll.due / payroll.workers : minimumWageGold;
      const reachablePalaceSilver =
        Math.min(Math.max(0, palaceGoldNow - 500), 600) * 100;
      const kb = kingsCoinMonthlyBoundary(kingsCoinState, {
        level: input.level ?? 1,
        provinceCount: input.provinces?.length ?? 0,
        meanWageGold,
        treasuryValueSilver:
          Math.max(0, gold) * 100 + Math.max(0, treasurySilver) + reachablePalaceSilver,
        // V3.263: the transfer debits this purse alone, so it is
        // capped at what the purse really holds — the palace valve
        // counts toward cover, never toward cash drawn.
        treasuryPurseSilver: purseValueSilver({ gold, silver: treasurySilver }),
        monthlyOutflowSilver: Math.max(0, Math.round(coverOutflowGold * 100)),
        totalMonths: nextTotalMonths,
      });
      kingsCoinState = kb.coin;
      if (kb.surplusTransferSilver > 0) {
        const purse = purseAdd(
          { gold, silver: treasurySilver },
          -kb.surplusTransferSilver
        );
        gold = purse.gold;
        treasurySilver = purse.silver;
      }
      // Scenario S2: book the boundary's own flows — the surplus
      // transfer in, every mission payout out (from the
      // conversion's per-payment records), then mark paid.
      if (scenarioState) {
        scenarioState = recordSurplusLine(
          scenarioState,
          nextTotalMonths,
          input.day,
          kb.surplusTransferSilver
        );
        scenarioState = recordPayoutLines(
          scenarioState,
          nextTotalMonths,
          input.day,
          kb.summary.missionPayments,
          missionIdByPaymentId(scenarioState)
        );
        scenarioState = markMissionsPaid(scenarioState, kingsCoinState);
      }
    }
    return {
      totalMonths: nextTotalMonths,
      basketIndex: Math.round(input.inflationIndex),
      foodBasketIndex: foodBasketIndex(input.prices),
      assetIndex: assetBasketIndex(input.prices),
      silverRatioPct,
      valueDwellMonths,
      treasuryCoverMonths,
      treasuryOutflow: {
        payrollGold: outflowPayrollGold,
        upkeepGold: outflowUpkeepGold,
        livingAllowanceGold: outflowAllowanceGold,
      },
      treasuryIncomeGold,
      arrearsSilver:
        Math.max(0, Math.floor(wageRes.arrears.gold)) * 100 +
        Math.min(99.5, Math.max(0, Math.round(wageRes.arrears.silver * 2) / 2)),
      entities: [
        { id: 'treasury', recorded: Math.max(0, Math.floor(gold)), available: Math.max(0, Math.floor(gold)) },
        {
          id: 'palace',
          recorded: palaceGoldNow,
          available: Math.min(Math.max(0, palaceGoldNow - 500), 600),
        },
        {
          id: 'bank',
          recorded: bankGoldNow,
          available: Math.max(0, bankGoldNow - 1000),
        },
      ],
      waitingByTheme,
      vacantThemes,
    };
  })();
  const mizanSnapshots = [
    ...(input.mizanSnapshots ?? []),
    mizanSnapshot,
  ].slice(-MIZAN_SNAPSHOT_RING);
  const mizanDetectors = runMizanDetectors(mizanSnapshots);

  // Chain Step 5 (D2): the monthly learning fold — the dormant loop
  // closes here, AFTER every decision record of this month has been
  // written through the single write point and the citizens array
  // is final. It folds exactly the records this call appended
  // (spending's + the opinion step's), each to its own citizen,
  // through the planted hooks; with the flag off nothing here runs
  // and the month is the pre-wiring month bit-for-bit.
  if (input.citizenLearningEnabled === true) {
    citizens = foldMonthlyLearning(
      citizens,
      [...(spendRes.decisionRecords ?? []), ...moodDecisionRecords],
      nextTotalMonths
    );
  }

  return {
    totalMonths: nextTotalMonths,
    population,
    cubes,
    warehouse,
    gold,
    arrears: nextArrears,
    citizenWealth,
    lastPayroll,
    citizens,
    nextCitizenId,
    officeFaxes,
    policeRecords,
    lastMonthStats,
    monthlyBusinessTax: 0,
    landRequests: nextLandRequests,
    ...(nextInvestmentContracts
      ? { investmentContracts: nextInvestmentContracts }
      : {}),
    privateAds,
    lastSpentMonth: nextLastSpentMonth,
    palaceOfPeople,
    bankTrust,
    bankLoans,
    peoplesBank,
    constructionIstisna,
    dailyBought: nextDailyBought,
    dailySold: nextDailySold,
    lastBankNetWorthWarnMonth: nextBankNetWorthWarnMonth,
    advisorBriefing,
    defection: defectionBook,
    defectionReputationDelta: defectionExit.reputationDelta,
    decrees,
    provinces: nextProvinces,
    camp: nextCamp,
    pendingArrivals: nextPendingArrivals,
    provinceEvents: nextProvinceEvents,
    addedProvinceEvents,
    eternalRecord,
    departureRecord,
    lastDeathMonth,
    estates,
    cemetery,
    inheritanceTrusts,
    inheritanceTrustsSilver,
    assetShares,
    shareOffers,
    decisionLog,
    hotelGuests,
    cultureVector,
    cultureLedger,
    mizanSnapshots,
    wagePressure: wagePressureState,
    worldDemand: worldDemandState,
    wageIndex: wageIndexState,
    kingdomPath: kingdomPathState,
    minimumWageGold,
    health,
    chains,
    populationLedger,
    deaths: deathRes.deaths,
    ledgerItems,
    paid,
    boundaryPaidSilver: wageRes.paidSilver,
    salarySystem,
    kingsCoin: kingsCoinState,
    scenario: scenarioState,
    treasurySilver,
    unheldSlots: wageRes.unheldSlots,
    citizenSpentTotal: spendRes.totalCitizenSpent,
    importedFoodUnits: spendRes.importedFoodUnits ?? 0,
    businessTaxCollected,
    offlineBankStats: bankRes.offlineStats,
    summary: {
      births: recRes.birthsCount,
      cvsFiled: agingRes.cvsFiled + recRes.cvsFiledCount,
      marriages: marriageRes.marriagesCount,
      housingGranted: housingRes.housingGranted,
      faxesSent: housingRes.faxesSent + deathRes.newFaxes.length,
      privateBuilt: constructRes.builtCount,
      privateReverted: constructRes.revertedCount + emigCleanup.revertedPlots,
      landRequestsGenerated: landReqRes.generated.length,
      privateWagesPaid: privPayRes.privateWagesPaid,
      projectsClosed: classRes.projectsClosed,
      populationCauses: monthCauses,
      defection: {
        warnedHouseholds: defectionMonth.warnedHouseholds,
        readyHouseholds: defectionMonth.readyHouseholds,
        departedHouseholds: defectionExit.departedHouseholds.length,
        departedCitizens: defectionExit.departed.length,
        shielded: defectionMonth.shielded,
        shieldedHouseholds: defectionExit.shieldedHouseholds,
      },
      inheritance: {
        settled: inheritanceRes.settled.length,
        toHeirs: inheritanceRes.totalToHeirs,
        toPalace: inheritanceRes.totalToPalace,
        toHeirsSilver: inheritanceRes.totalToHeirsSilver,
        toPalaceSilver: inheritanceRes.totalToPalaceSilver,
        newGraves: inheritanceRes.newGraves,
        unburied: inheritanceRes.unburied,
        trustsReleased: inheritanceRes.releasedTrusts.length,
      },
      health: {
        sick: healthRes.stats.sickAtEnd,
        newCases: healthRes.stats.newCases,
        recovered: healthRes.stats.recovered,
        treated: healthRes.stats.treated,
        deaths: diseaseDeathsThisMonth,
      },
      foundations: {
        conversations: conversationsRes.conversations.length,
      },
      toolService: toolServiceRes.stats,
      livingAllowance: {
        paid: allowanceRes?.totalPaid ?? 0,
        households:
          allowanceRes?.recipients.filter((r) => r.paidGold > 0).length ?? 0,
        cap: allowanceRes?.capGold ?? 0,
      },
      foodChannel: {
        shelfUnitsSold: spendRes.lastMonthStats.shelfFoodUnitsSold ?? 0,
        trips: spendRes.foodTrips?.length ?? 0,
        causes: spendRes.lastMonthStats.foodShortageCauses ?? [],
      },
      mizan: {
        snapshot: mizanSnapshot,
        detectors: mizanDetectors,
      },
    },
  };
}
