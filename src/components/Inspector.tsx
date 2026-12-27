import {
  AlertTriangle,
  Briefcase,
  Check,
  Clock,
  Coins,
  Crown,
  Gauge,
  Hammer,
  Gem,
  Heart,
  Home,
  Landmark,
  MapPin,
  Mountain,
  Scale,
  Shield,
  Sparkles,
  Star,
  Store,
  Trash2,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  computeMonthLedgerSummary,
  countUnreadFaxes,
} from '../game/advisor';
import { CLOCK_CONSTANTS, formatClock, minuteOfDayOf } from '../game/clock';
import {
  getStorageHeadroom,
  MATERIAL_PRODUCER_THEME,
  pastureSpecFor,
  THEMES,
  TICKS_PER_DAY,
  VILLAGE_JOIN_MIN_REPUTATION,
  VILLAGE_JOIN_REQUIRED_DAYS,
} from '../game/constants';
import { ageYears, LAND_REJECTION_REASONS } from '../game/citizens';
import { getBankCubeAskPrice, getCollateralCubeValue } from '../game/bank';
import { averageCitizenWealthGold, formatGoldAmountAr, treasuryExactGold } from '../game/silver';
import { purseExactGold } from '../game/investmentFinance';
import { citizensCountAr, clothesCountAr, countedVerbAr, shoesCountAr, daysCountAr, deceasedCountAr, decisionsCountAr, faxesCountAr, gravesCountAr, gravesObjectCountAr, monthsCountAr, patientsCountAr, pointsCountAr, tenantsCountAr, unitsCountAr, workersCountAr, yearsCountAr } from '../game/countNounAr';
import { formatExactSilverAr, goldLedgerMovementBalanceReasonView } from '../game/goldLedgerView';
import { actualShortageInput, alertsForCube, alertRoutes, buildingAlertProblemCauseFixView, deriveBuildingAlerts, type AlertRoute } from '../game/buildingAlerts';
import {
  classDistributionLinesAr,
  computeClassDistribution,
  crownUpkeepDue,
} from '../game/classes';
import { getGrossPayrollBase } from '../game/decrees';
import { formatPopulationCausesAr } from '../game/family';
import { populationLedgerMonthLabelAr } from '../game/hudDetails';
import {
  formatGraveLineAr,
  getCemeteryStats,
} from '../game/inheritance';
import {
  clinicLastMonthLinesAr,
  doctorToolLinesAr,
  getClinicPanelView,
} from '../game/health';
import { hotelTenantsView } from '../game/hotelView';
import { clinicShopMedicineDoctorShelfView } from '../game/clinicShopView';
import { mosquePrayerSatisfactionExistenceView } from '../game/mosqueView';
import { landOwnershipPricePurchaseView } from '../game/landView';
import { getHousingQueue } from '../game/housingOffice';
import { getActiveCVs } from '../game/laborOffice';
import {
  getEntertainmentBreakdown,
  getHouseCapacity,
} from '../game/people';
import {
  getCubePurchasePrice,
  getLandEquivalentPrice,
  getManhattanDistanceToPalace,
  getProductionOperatingConditions,
  getSeaFishOutput,
  cyclePaceForSlot,
  isAdjacentToOwned,
  isPurchasableNeutralCube,
  makeSlotKey,
} from '../game/production';
import { privateBooksNet } from '../game/privateBooks';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestInspectorLinesAr,
  landRequestQardBlockedLinesAr,
} from '../game/citizenInvestmentView';
import { CLOTHING_PURCHASE_RULES_AR } from '../game/wardrobe';
import { citizenClothingPurchaseWearView } from '../game/clothingView';
import { crewSkillLineAr, skillFactorForWorkers } from '../game/skills';
import {
  CHAIN_INTRO_CARDS,
  PROFESSION_TOOL_SLOTS,
  chainStoreLinesAr,
  getChainBuildingStatus,
  getClothingShopStatus,
  isChainTheme,
  operatingConditionsLinesAr,
  toolSlotLinesAr,
} from '../game/chains';
import {
  getFoodShopStatus,
  RETAIL_FOOD_AR,
  SHELF_FOOD_KEYS,
} from '../game/foodChannel';
import {
  getNextPrayer,
  getPrayerTimesForDay,
  PRAYER_NAMES_AR,
} from '../game/prayer';
import { STRINGS } from '../game/strings';
import { mainObjectiveLevelFromState, playerLevelFromState } from '../game/personalGoals';
import {
  getVariantDisplayName,
  PACKAGE_COVERED_THEMES,
} from '../game/themePackages';
import {
  computeTaxMoodDelta,
  projectTaxPolicyMonthlyImpact,
  taxCollectionView,
  TAX_POLICY_MAX_PERCENT,
  TAX_POLICY_MIN_PERCENT,
  TAX_POLICY_STEP,
} from '../game/taxPolicy';
import type {
  AdvisorAction,
  ChainResourceKey,
  Cube,
  GameState,
  InvestmentFinanceKind,
  PastureAnimalType,
  ShortageReason,
  SlotIndex,
  StaffingStatus,
  TaxPolicyMode,
  ThemeId,
  TradedResourceKey,
} from '../game/types';
import type { AdvisorTab } from './AdvisorOverlay';
import { BoursePanel } from './BoursePanel';
import { ShopHousePanel, WarehouseHousePanel } from './HousePanels';
import { RemedyText } from './RemedyText';
import { CitizenCard, type CitizenInfo } from './CitizenCard';
import { MaterialRequirementsCard } from './MaterialRequirementsCard';
import { computeWorkerCounts, countWorkingPalaceGuards, slotCrewLabelAr, workersAtSlot } from '../game/workerCounts';
import { landApplicantJobLabelAr } from '../game/workplaceNaming';
import type { PalaceOfficeTab } from './PalaceOfficesOverlay';
import { ThemeIcon } from './ResourceIcon';

interface InspectorProps {
  state: GameState;
  selectedCube: Cube | null;
  selectedCitizen: CitizenInfo | null;
  isFollowingCitizen: boolean;
  kingdomOpen: boolean;
  staffing: StaffingStatus;
  activeTab: 'info' | 'bourse';
  activeBuildTheme?: ThemeId | null;
  inspectedShortTheme?: ThemeId | null;
  onChangeTab: (tab: 'info' | 'bourse') => void;
  onClose: () => void;
  onToggleFollowCitizen: () => void;
  /** V5 Prompt 10 (E7): navigate to a relative's card by registry citizen id. */
  onSelectCitizen?: (citizenId: number) => void;
  onBuyCube: (cubeId: number) => void;
  bulkBuyMode?: boolean;
  onToggleBulkBuyMode?: (seedCubeId?: number) => void;
  onDemolishTheme: (cubeId: number, slot: SlotIndex) => void;
  onDemolishBridge?: (cubeId: number) => void;
  /** Chain Step 3, element 0: convert a pasture's herd (sheep <-> cattle). */
  onSetPastureAnimal?: (cubeId: number, animal: PastureAnimalType) => void;
  /** Chain Step 3, element 2 (M4/M5): close a private business at its
   * owner's request (the closure sale runs: stock sold at wholesale,
   * unpaid wages paid first, remainder to the owner). */
  onClosePrivateProject?: (cubeId: number) => void;
  onFixHint?: (themeId: ThemeId) => void;
  /** Actionable deep-links: execute any remedy action (placement, bourse,
   * bank, office, kingdom card) from an in-text remedy link. */
  onExecuteRemedy?: (action: AdvisorAction) => void;
  onCancelShipment?: (jobId: number) => void;
  onBuyMaterials?: (items: Partial<Record<TradedResourceKey, number>>) => void;
  onBuildProducer?: (resource: TradedResourceKey) => void;
  onOpenOffice?: (tab: PalaceOfficeTab) => void;
  onOpenBank?: () => void;
  /** V3.2434: alert «فتح البورصة» route opens the real bourse
   * modal — activeTab is read only in the kingdom summary, so
   * switching it from the selected-cube alert card changed
   * nothing visible. */
  onOpenBourse?: () => void;
  /** World-placement fix (2026-12-05): opens «صندوق الماس» — the designs
   * store's own overlay, homed in its own building beside the palace. */
  onOpenDesignsStore?: () => void;
  onOpenAdvisor?: (tab?: AdvisorTab) => void;
  /** V3.257: «خزينة المملكة» route opens the gold panel itself. */
  onOpenGold?: () => void;
  /** V3.194: "!" route boxes — go to the place, publish a real
   *  market/alliance request, or open embassies. */
  onGoToAlertCube?: (cubeId: number) => void;
  onPublishMaterialRequest?: (channel: 'market' | 'alliance', resource: TradedResourceKey, quantity: number) => void;
  onCancelMaterialRequest?: (requestId: string) => void;
  onOpenAlliance?: () => void;
  alliedCount?: number;
  onSetTaxPolicy?: (mode: TaxPolicyMode, percent: number) => void;
  onBuybackCube?: (cubeId: number) => void;
  onResolveLandRequest?: (
    requestId: string,
    approve: boolean,
    rejectReason?: string,
    financeKind?: InvestmentFinanceKind,
    partnerCitizenId?: number | null
  ) => void;
  isWorldBourse?: boolean;
  worldBourseDay?: number | null;
  worldBourseUsedToday?: Partial<Record<TradedResourceKey, number>>;
  /** Developer mode (owner ruling 2026-12-05 22:01): the level-2
      bourse tab and material-requirements panels read as unlocked
      for the developer's account at any level. */
  isDeveloper?: boolean;
  /** Developer account (both modes): market/bourse trades blocked. */
  developerMarketBlocked?: boolean;
  onTrade: (
    resource: TradedResourceKey,
    side: 'buy' | 'sell',
    quantity: number | 'max'
  ) => void;
}

function getBarColorClass(value: number): string {
  if (value >= 60) return 'bg-[#3E9B4F]';
  if (value >= 35) return 'bg-[#E8A33D]';
  return 'bg-[#C44536]';
}

function getShortageResource(
  shortage: Exclude<ShortageReason, null>,
  themeId: ThemeId,
  warehouse?: GameState['warehouse']
): TradedResourceKey | null {
  // V3.257: composite shortages (iron/wood…) follow the input
  // actually short — inputs vs stock — same helper as the "!" card.
  return actualShortageInput(themeId, shortage, warehouse)?.resource ?? null;
}

function MeterBar({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="text-[#4F3F2B]">{label}</span>
        <span className="tabular-nums-latin text-[#2B2118]">{clamped}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${getBarColorClass(
            clamped
          )}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

interface SlotCardProps {
  cube: Cube;
  allCubes: Cube[];
  gameState?: GameState;
  slot: SlotIndex;
  slotTitle?: string;
  themeId: ThemeId;
  progress: number;
  shortage: ShortageReason;
  isStaffed: boolean;
  // V3.2601: full staffing, not the selected slot alone —
  // chain status reads other buildings too (a staffed
  // broker shop decides the wheat farm's seed path).
  staffedSlots: Set<string>;
  onDemolish: () => void;
  onSetPastureAnimal?: (cubeId: number, animal: PastureAnimalType) => void;
  onFixHint?: (themeId: ThemeId) => void;
  onSelectCitizen?: (citizenId: number) => void;
  onExecuteRemedy?: (action: AdvisorAction) => void;
  onCancelShipment?: (jobId: number) => void;
  isDeveloper?: boolean;
}

function SlotCard({
  cube,
  allCubes,
  gameState,
  slot,
  slotTitle,
  themeId,
  progress,
  shortage,
  isStaffed,
  staffedSlots,
  onDemolish,
  onSetPastureAnimal,
  onFixHint,
  onSelectCitizen,
  onExecuteRemedy,
  onCancelShipment,
  isDeveloper = false,
}: SlotCardProps) {
  const def = THEMES[themeId];
  const produces = def.cycleSeconds !== null;
  // Chain Step 3, element 0: a pasture's real output comes from its herd
  // kind, not the theme default — the theme default is the sheep spec.
  const pastureSpec = themeId === 'pasture' ? pastureSpecFor(cube) : null;
  const pastureAnimal: PastureAnimalType = cube.pastureAnimal ?? 'sheep';
  const [chainHelpOpen, setChainHelpOpen] = useState(false);
  const [shopHelpOpen, setShopHelpOpen] = useState(false);
  const [cemeteryHelpOpen, setCemeteryHelpOpen] = useState(false);
  const [clinicHelpOpen, setClinicHelpOpen] = useState(false);

  // V5 Prompt 8: the clothing shop reports its own shelf truthfully —
  // stock on the rail, garments on the road, and kingdom-wide sales.
  const clothingShopStatus =
    gameState && themeId === 'clothing_shop'
      ? getClothingShopStatus(gameState.chains, cube.id, slot)
      : null;
  const wardrobeCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'wardrobe');
  // V3.341: one honest purchase/wear/wear-out view over the same
  // state this panel reads, with this shop's own selling truth.
  const clothingPurchaseView =
    gameState && themeId === 'clothing_shop'
      ? citizenClothingPurchaseWearView(gameState, { cubeId: cube.id, slot })
      : null;

  // Chain Step 3, element 7 (B23): the food shop reports its shelf
  // truthfully — what physically sits on it, what is on the road to
  // it, and the food-channel advisor card ('?').
  const foodShopStatus =
    gameState && (themeId === 'shop' || themeId === 'grand_market')
      ? getFoodShopStatus(gameState.chains, cube.id, slot)
      : null;
  const foodChannelCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'food_channel');
  const [foodHelpOpen, setFoodHelpOpen] = useState(false);

  // V5 Prompt 12: the clinic reports its own truth — medicine stock,
  // doctor presence, last month's treated/waiting, and the blocker
  // sentence when it cannot treat (health.ts is the source).
  const clinicView =
    gameState && themeId === 'clinic'
      ? getClinicPanelView({
          cubes: allCubes,
          citizens: gameState.citizens,
          health: gameState.health,
          staffedSlots: new Set(isStaffed ? [makeSlotKey(cube.id, slot)] : []),
          cubeId: cube.id,
          slot,
          totalMonths: gameState.totalMonths,
          treasuryGold: gameState.gold,
          treasurySilver: gameState.treasurySilver,
        })
      : null;
  const clinicCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'clinic');
  // V3.334: one honest medicine/doctor/shelf view over the same
  // state these panels read (clinic + food/clothing shops).
  const clinicShopView =
    gameState &&
    (themeId === 'clinic' ||
      themeId === 'shop' ||
      themeId === 'grand_market' ||
      themeId === 'clothing_shop')
      ? clinicShopMedicineDoctorShelfView(gameState, cube.id, slot, isStaffed)
      : null;
  const clinicShopCard = clinicShopView && (
    <div className="p-2 rounded-lg bg-white/70 border border-[#D8C9A3] text-xs font-bold text-[#4F3F2B] space-y-1">
      <div className="font-extrabold">{clinicShopView.titleAr}</div>
      {clinicShopView.linesAr.map((line) => (
        <div key={line} className="whitespace-pre-line">{line}</div>
      ))}
    </div>
  );
  // V3.335: one honest prayer/satisfaction/existence view over the
  // same state the mosque panel reads.
  const mosqueView =
    gameState && themeId === 'mosque'
      ? mosquePrayerSatisfactionExistenceView(gameState, cube.id, slot)
      : null;
  const mosqueCard = mosqueView && (
    <div className="p-2 rounded-lg bg-white/70 border border-[#D8C9A3] text-xs font-bold text-[#4F3F2B] space-y-1">
      <div className="font-extrabold">{mosqueView.titleAr}</div>
      {mosqueView.linesAr.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );

  // V5 Prompt 7: chain buildings report from the chain engine (per-building
  // stores + physical transport) — the single truthful source for their
  // progress, stock and idle reason.
  const chainStatus =
    gameState && isChainTheme(themeId)
      ? getChainBuildingStatus(
          allCubes,
          gameState.chains,
          gameState.warehouse,
          cube.id,
          slot,
          staffedSlots,
          gameState.prices,
          {
            citizens: gameState.citizens,
            totalMonths: gameState.totalMonths,
            kingdomPath: gameState.kingdomPath,
          }
        )
      : null;
  const pct = chainStatus
    ? chainStatus.progressPct
    : def.cycleSeconds !== null
      ? Math.min(100, Math.round((progress / def.cycleSeconds) * 100))
      : 0;
  // V3.474: general-production themes (forest, mines, sea) divide by
  // the same crew pace the tick advances progress by — raw units
  // labelled «ثانية» fell at pace-rate, not clock-rate (Instinct).
  const remaining = chainStatus
    ? chainStatus.etaSeconds
    : def.cycleSeconds !== null
      ? Math.max(0, def.cycleSeconds - progress) /
        (gameState
          ? cyclePaceForSlot({
              cubes: allCubes,
              citizens: gameState.citizens,
              totalMonths: gameState.totalMonths,
              kingdomPath: gameState.kingdomPath,
              cubeId: cube.id,
              slot,
            })
          : 1)
      : 0;
  const unstaffed = def.workers > 0 && !isStaffed;
  // Production-cycle truth (owner play 2026-12-05 22:23, universal law
  // 22:25): the cycle row and the building's real state read the SAME
  // operating-conditions check the tick gate reads. While any condition
  // is unmet the cycle is honestly stopped — a frozen grey bar, no live
  // countdown — and the panel names what must be achieved.
  const operatingConditions: string[] = chainStatus
    ? chainStatus.conditionsAr
    : produces && gameState
      ? getProductionOperatingConditions(
          themeId,
          cube,
          allCubes,
          gameState.warehouse,
          isStaffed
        )
      : [];
  const cycleBlocked = operatingConditions.length > 0;
  // V5 Prompt 8: every chain family carries its own intro card (B9).
  const CHAIN_INTRO_BY_THEME: Partial<Record<ThemeId, string>> = {
    mill: 'mill',
    wheat_farm: 'bread_chain',
    bakery: 'bread_chain',
    cotton_farm: 'clothing_chain',
    // Chain-plan element 4 (flax): the blue field carries its own
    // advisor card — the weaver still shows the clothing chain.
    flax_farm: 'flax',
    weaver: 'clothing_chain',
    clothing_factory: 'clothing_chain',
    // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
    // and the shoe workshop carry the shoe-chain card.
    tannery: 'shoe_chain',
    shoe_workshop: 'shoe_chain',
    // Chain Step 3, chain-plan element 6 (iron/tools): the smith and
    // the carpenter carry the tool-craft card.
    blacksmith: 'tool_craft',
    carpenter: 'tool_craft',
    cafe: 'cafe_drinks',
    restaurant: 'restaurant_meals',
    pasture: 'pasture_meat',
  };
  const introCard = chainStatus
    ? CHAIN_INTRO_CARDS.find((c) => c.id === CHAIN_INTRO_BY_THEME[themeId])
    : undefined;
  const CHAIN_PANEL_TITLE: Partial<Record<ThemeId, string>> = {
    wheat_farm: 'سلسلة الخبز — مخزن المبنى',
    mill: 'سلسلة الخبز — مخزن المبنى',
    bakery: 'سلسلة الخبز — مخزن المبنى',
    cotton_farm: 'سلسلة الملابس — مخزن المبنى',
    flax_farm: 'سلسلة الملابس — مخزن المبنى',
    weaver: 'سلسلة الملابس — مخزن المبنى',
    clothing_factory: 'سلسلة الملابس — مخزن المبنى',
    tannery: 'سلسلة الأحذية — مخزن المبنى',
    shoe_workshop: 'سلسلة الأحذية — مخزن المبنى',
    blacksmith: 'سلسلة الأدوات — مخزن المبنى',
    carpenter: 'سلسلة الأدوات — مخزن المبنى',
    cafe: 'مطبخ الكافيه — مخزن المبنى',
    tea_farm: 'سلسلة الشاي — مخزن المبنى',
    sheep_pasture: 'سلسلة الصوف — مخزن المبنى',
    brick_kiln: 'سلسلة الطوب — مخزن المبنى',
    glass_furnace: 'سلسلة الزجاج — مخزن المبنى',
    coal_mine: 'سلسلة الفحم — مخزن المبنى',
    steel_furnace: 'سلسلة الصلب — مخزن المبنى',
    rubber_grove: 'سلسلة المطاط — مخزن المبنى',
    gear_workshop: 'سلسلة التروس — مخزن المبنى',
    restaurant: 'مطبخ المطعم — مخزن المبنى',
  };
  const chainPanelTitle = CHAIN_PANEL_TITLE[themeId] ?? 'مخزن المبنى';
  const CHAIN_GOOD_LABELS: Array<{ key: ChainResourceKey; label: string }> = [
    { key: 'wheat', label: 'قمح' },
    { key: 'flour', label: 'دقيق' },
    { key: 'bread', label: 'خبز' },
    { key: 'cotton', label: 'قطن' },
    { key: 'flax', label: 'كتان' },
    { key: 'cloth', label: 'قماش' },
    { key: 'clothes', label: 'ملابس' },
    // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
    // rides the warehouse, but a store that holds leather or shoes
    // names them by their own names.
    { key: 'hide', label: 'جلد خام' },
    { key: 'leather', label: 'جلد مدبوغ' },
    { key: 'shoes', label: 'أحذية' },
    // Chain Step 3, chain-plan element 6 (iron/tools): a store holding
    // forged tools names them by their own name.
    { key: 'tools', label: 'أدوات' },
    { key: 'meal', label: 'وجبات جاهزة' },
    { key: 'drink', label: 'مشروبات جاهزة' },
    { key: 'tea', label: 'شاي' },
    { key: 'wool', label: 'صوف' },
    { key: 'brick', label: 'طوب' },
    { key: 'glass', label: 'زجاج' },
    { key: 'coal', label: 'فحم' },
    { key: 'steel', label: 'صلب' },
    { key: 'rubber', label: 'مطاط' },
    { key: 'gears', label: 'تروس' },
    { key: 'oil', label: 'نفط/غاز' },
    { key: 'jewelry', label: 'مجوهرات' },
  ];
  const toolSlots = PROFESSION_TOOL_SLOTS[themeId];
  // Chain Step 3, chain-plan element 6: the crew's skill factor — the
  // SAME factor the chain tick multiplies this slot's pace by
  // (skills.ts; exactly 1 at zero practice). Shown only while a crew
  // actually staffs the slot, so the number always has its cause.
  const seaStats = themeId === 'sea' ? getSeaFishOutput(allCubes, cube) : null;
  // Citizen-profile fix (2026-12-05, sim finding S6c): the REAL workers
  // of this exact slot, read from the registry records the labor engine
  // writes (jobCubeId + jobSlot + jobThemeId — the same triple the
  // visual layer binds figures by). A working citizen's figure is
  // hidden while she is indoors, so she cannot be clicked in the
  // street; her name here opens her full profile at any hour.
  const slotWorkers =
    gameState && def.workers > 0
      ? workersAtSlot(
          computeWorkerCounts(
            gameState.cubes,
            gameState.citizens,
            gameState.population,
            gameState.totalMonths
          ),
          cube.id,
          slot
        )
      : [];
  // V3.632: crew skill reads the registered slot workers above,
  // never raw job records (child/wrong-theme holders are not crew).
  // V3.682: a degraded stopped building has no crew pace — the
  // skill factor is shown only while the crew actually works.
  const crewSkillFactor =
    chainStatus && !cube.degraded && slotWorkers.length > 0
      ? skillFactorForWorkers(slotWorkers, themeId)
      : null;
  const isCommercialVenue =
    themeId === 'shop' ||
    themeId === 'restaurant' ||
    themeId === 'cafe' ||
    themeId === 'hotel';

  const missingRes = shortage ? getShortageResource(shortage, themeId, gameState?.warehouse) : null;
  const producerTheme = missingRes ? MATERIAL_PRODUCER_THEME[missingRes] : undefined;

  return (
    <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#14524A]/10 text-[#14524A] flex items-center justify-center">
            <ThemeIcon themeId={themeId} className="w-4 h-4" />
          </div>
          <div>
            {slotTitle && (
              <div className="text-xs font-bold text-[#7C684C]">
                {slotTitle}
              </div>
            )}
            <div className="text-sm font-extrabold text-[#2B2118]">
              {gameState &&
              (PACKAGE_COVERED_THEMES as readonly string[]).includes(themeId)
                ? getVariantDisplayName(gameState.visualSelection, themeId)
                : STRINGS.themes[themeId].name}
            </div>
          </div>
        </div>
        <span className="text-xs font-bold text-[#6F5C43]">
          {STRINGS.footprint[def.footprint]}
        </span>
      </div>

      {/* The slot's real workers — each name opens the citizen's full
          profile (reachable even while she works indoors). */}
      {slotWorkers.length > 0 && (
        <div className="p-2 rounded-lg bg-[#14524A]/5 border border-[#14524A]/15 space-y-1">
          <div className="text-xs font-bold text-[#14524A]">{slotCrewLabelAr(cube.degraded)}</div>
          {slotWorkers.map((w) => (
            <div key={w.id} className="flex items-center justify-between gap-2 text-xs">
              {onSelectCitizen ? (
                <button
                  type="button"
                  onClick={() => onSelectCitizen(w.id)}
                  className="min-h-11 font-extrabold text-[#14524A] underline decoration-dotted underline-offset-4 hover:text-[#1B685E] transition-colors"
                >
                  {w.name}
                </button>
              ) : (
                <span className="font-extrabold text-[#2B2118]">{w.name}</span>
              )}
              <span className="text-xs font-bold text-[#6F5C43]">
                {yearsCountAr(ageYears(w, gameState!.totalMonths))}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Production summary */}
      <div className="text-xs text-[#4F3F2B] leading-relaxed">
        {themeId === 'sea' && seaStats && (
          <>
            <div>
              {STRINGS.inspector.outputPerCycle(
                seaStats.amount,
                STRINGS.resources.fish
              )}
            </div>
            <div className="text-xs font-bold text-[#14524A] mt-0.5">
              {STRINGS.inspector.seaAdjacencyBonus(
                seaStats.bonusPercent,
                seaStats.adjacentSeas
              )}
            </div>
            <div className="text-xs text-[#6F5C43] mt-0.5">
              {STRINGS.inspector.seaEntertainmentNote}
            </div>
          </>
        )}

        {themeId !== 'sea' && def.outputResource && def.outputAmount && (
          <div>
            {STRINGS.inspector.outputPerCycle(
              pastureSpec ? pastureSpec.outputAmount : def.outputAmount,
              STRINGS.resources[
                pastureSpec ? pastureSpec.outputResource : def.outputResource
              ]
            )}
          </div>
        )}

        {themeId === 'house' && def.shelters && (
          <div>{STRINGS.inspector.houseCapacityLabel(def.shelters)}</div>
        )}

        {isCommercialVenue && (
          <div className="font-bold text-[#4F3F2B]">
            الدخل من مشتريات المواطنين
          </div>
        )}

        {themeId === 'hotel' && (
          <div className="text-xs text-[#6F5C43] mt-0.5">
            الدخل من إقامات المواطنين الأثرياء ومشترياتهم
          </div>
        )}
        {/* V3.405 owner: hotel guests by count and name, each name
            opens the citizen's full profile. Real paid stays only;
            zero is said plainly, never invented names. */}
        {themeId === 'hotel' && gameState && (() => {
          // V3.472: tenants are the citizens lodged here now
          // (hotelCubeId), not the paid-stay ring — a paid record
          // only rides as a secondary line for a current tenant.
          const { count, tenants } = hotelTenantsView(gameState, cube.id);
          return (
            <div className="p-2 rounded-lg bg-[#14524A]/5 border border-[#14524A]/15 space-y-1 mt-1">
              <div className="text-xs font-bold text-[#14524A]">
                {/* V3.1948: tenant counter names its counted noun.
                    V3.2014: the header noun agrees too. */}
                {countedVerbAr(count, 'المستأجر', 'المستأجران', 'المستأجرون')} هنا: {tenantsCountAr(count)}
              </div>
              {count === 0 ? (
                <div className="text-xs font-bold text-[#6F5C43]">
                  مفيش مستأجرين ساكنين هنا دلوقتي — صفر.
                </div>
              ) : tenants.map((t) => (
                <div key={t.citizenId} className="flex items-center justify-between gap-2 text-xs">
                  {onSelectCitizen ? (
                    <button type="button" onClick={() => onSelectCitizen(t.citizenId)}
                      className="min-h-11 font-extrabold text-[#14524A] underline decoration-dotted underline-offset-4">
                      {t.name}
                    </button>
                  ) : <span className="font-extrabold">{t.name}</span>}
                  <span className="text-xs font-bold text-[#6F5C43]">
                    {t.paidSilver !== undefined
                      ? `دفع ${t.paidLabelAr} — شهر ${(t.month ?? 0) + 1}`
                      : 'ساكن مؤقتًا منتظر بيت'}
                  </span>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Chain Step 3, element 0: herd choice — the kind this pasture
          raises decides what it produces (lamb vs beef), what the
          restaurant cooks from it, and the herd the player sees. */}
      {themeId === 'pasture' && onSetPastureAnimal && (
        <div className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
          <div className="text-xs font-extrabold text-[#4F3F2B]">
            {STRINGS.inspector.pastureHerdLabel(
              pastureAnimal === 'cattle'
                ? STRINGS.inspector.pastureCattle
                : STRINGS.inspector.pastureSheep
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              onSetPastureAnimal(
                cube.id,
                pastureAnimal === 'cattle' ? 'sheep' : 'cattle'
              )
            }
            className="min-h-11 px-2.5 py-1.5 rounded-lg bg-[#14524A] text-[#FDF8EC] text-xs font-extrabold"
          >
            {pastureAnimal === 'cattle'
              ? STRINGS.inspector.pastureConvertToSheep
              : STRINGS.inspector.pastureConvertToCattle}
          </button>
          <div className="text-xs text-[#6F5C43] leading-relaxed">
            {STRINGS.inspector.pastureConvertCost}
          </div>
        </div>
      )}

      {/* V5 Prompt 2 Element 5: Mosque prayer schedule & last recorded attendance */}
      {themeId === 'mosque' && gameState && (() => {
        const prayerTimes = getPrayerTimesForDay(gameState);
        const nextPrayer = getNextPrayer(gameState);
        const lastPrayer =
          gameState.prayerLog.length > 0
            ? gameState.prayerLog[gameState.prayerLog.length - 1]
            : null;
        return (
          <div className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
            <div className="text-xs font-extrabold text-[#4F3F2B]">
              مواقيت الصلاة اليوم
            </div>
            <div className="grid grid-cols-5 gap-1 text-center">
              {prayerTimes.map((p) => {
                // V3.335: after Isha the next prayer is tomorrow's
                // Fajr — never highlight today's Fajr as upcoming.
                const isNext =
                  nextPrayer.key === p.key &&
                  nextPrayer.minute === p.minute &&
                  p.minute > minuteOfDayOf(gameState.clock);
                return (
                  <div
                    key={p.key}
                    className={`px-1 py-1 rounded-lg border text-xs leading-tight ${
                      isNext
                        ? 'bg-[#F8E7C1] border-[#C9962E] text-[#8A5F12] font-extrabold'
                        : 'bg-[#F7EED8] border-[#E7D8B4] text-[#4F3F2B] font-bold'
                    }`}
                  >
                    <div>{p.nameAr}</div>
                    <div className="tabular-nums-latin mt-0.5">
                      {formatClock(p.minute)}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* V3.969: mosque grid carries the same approximate
                declaration beside it as the palace grid (fixed
                monthly table, not precise religious times). */}
            <div className="text-xs font-bold text-[#7C684C]">
              مواقيت مملكة تقريبية، مش شرعية دقيقة
            </div>
            {mosqueView?.nextPrayerTomorrow && (
              <div className="text-xs font-bold text-[#8A5F12]">
                الصلاة الجاية {mosqueView.nextPrayerNameAr} بكرة{' '}
                {formatClock(mosqueView.nextPrayerMinute)}، مش فجر النهارده
              </div>
            )}
            <div className="text-xs font-bold text-[#14524A] pt-1">
              {lastPrayer ? (
                <span className="tabular-nums-latin">
                  آخر صلاة مسجلة في المملكة: {PRAYER_NAMES_AR[lastPrayer.key]}{' '}
                  في اليوم {lastPrayer.day} — كملها {citizensCountAr(lastPrayer.attendance)}،
                  وده رقم المملكة مش المسجد ده لوحده
                </span>
              ) : (
                <span className="text-[#7C684C]">لا صلوات مسجلة بعد</span>
              )}
            </div>
            {mosqueCard}
          </div>
        );
      })()}

      {/* V5 Prompt 11: the cemetery's own truth — graves in THIS plot,
          the queue, and the visits, all from the grave records. */}
      {themeId === 'cemetery' && gameState && (() => {
        const stats = getCemeteryStats(gameState.cemetery, gameState.cubes);
        const plotGraves = gameState.cemetery.graves.filter(
          (g) => g.cubeId === cube.id
        );
        const eternalByIdLocal = new Map(
          gameState.eternalRecord.map((r) => [r.citizenId, r] as const)
        );
        const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'cemetery');
        return (
          <div className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#4F3F2B]">
                قبور هذه القطعة
              </div>
              <span className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#6F5528] tabular-nums-latin">
                  {gravesCountAr(plotGraves.length)} من {gravesObjectCountAr(30)}
                  {stats.queued > 0 ? ` · ${deceasedCountAr(stats.queued)} بانتظار قبر` : ''}
                </span>
                {card && (
                  <button
                    type="button"
                    aria-label="ما مقبرة هذه القطعة؟"
                    aria-expanded={cemeteryHelpOpen}
                    aria-controls={`slot-cemetery-help-${cube.id}-${slot}`}
                    onClick={() => setCemeteryHelpOpen((v) => !v)}
                    className="w-11 h-11 rounded-full border border-[#8A6414] text-[#8A6414] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A6414] hover:text-white transition-colors"
                  >
                    ؟
                  </button>
                )}
              </span>
            </div>
            {plotGraves.length === 0 ? (
              <div className="text-xs font-bold text-[#7C684C]">
                لا قبور هنا بعد — أرض خالية تنتظر.
              </div>
            ) : (
              <div className="space-y-1">
                {plotGraves.map((g) => {
                  const rec = eternalByIdLocal.get(g.citizenId);
                  if (!rec) return null;
                  return (
                    <div
                      key={g.citizenId}
                      className="text-xs font-bold text-[#4F3F2B]"
                    >
                      {formatGraveLineAr(g, rec)}
                    </div>
                  );
                })}
              </div>
            )}
            {cemeteryHelpOpen && card && (
              <div id={`slot-cemetery-help-${cube.id}-${slot}`} className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-xs font-bold text-[#4F3F2B] space-y-1">
                <div className="font-extrabold text-[#8A6414]">{card.titleAr}</div>
                <div>{card.benefitAr}</div>
                <div>{card.helpAr}</div>
              </div>
            )}
          </div>
        );
      })()}

      {/* V5 Prompt 9 (A2): degraded building banner — unpaid upkeep.
          Chain buildings ALSO say it in their own chain panel. */}
      {cube.degraded && (
        <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[#FBE2DF] border border-[#E5ABA3] text-xs font-bold text-[#8E2A1F]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            هذا المبنى متدهور — صيانته الشهرية غير مدفوعة<br />
            من خزينة المملكة، فهو واقف عن العمل حتى<br />
            تُدفع الصيانة.
          </span>
        </div>
      )}

      {/* Unstaffed warning (chain buildings report via their chain panel) */}
      {unstaffed && !chainStatus && (
        <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[#F8E7C1] border border-[#E2BA64] text-xs font-bold text-[#6D4707]">
          <UserX className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{STRINGS.inspector.unstaffedDetail}</span>
        </div>
      )}

      {/* Missing input shortage diagnostic + smart producer navigation button */}
      {!unstaffed && shortage && !chainStatus && (
        <div className="p-2 rounded-lg bg-[#FBE2DF] border border-[#E5ABA3] text-xs font-bold text-[#8E2A1F] space-y-1.5">
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{STRINGS.inspector.shortages[shortage]}</span>
          </div>
          {producerTheme && onFixHint && (
            <button
              type="button"
              onClick={() => onFixHint(producerTheme)}
              className="min-h-11 w-full py-1.5 px-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold flex items-center justify-center gap-1 transition-colors"
            >
              <Hammer className="w-3 h-3" />
              <span>
                {STRINGS.buildDock.selectProducer(
                  STRINGS.themes[producerTheme].name
                )}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Live cycle progress bar — honestly stopped while any
          operating condition is unmet: the bar freezes grey, the
          countdown is replaced by «متوقف», and the unmet conditions
          are named below it. */}
      {produces && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#6F5C43]">
            <span>{STRINGS.inspector.cycleLabel}</span>
            <span className="tabular-nums-latin">
              {cycleBlocked
                ? STRINGS.inspector.cycleStopped
                : STRINGS.inspector.secondsRemaining(remaining)}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                cycleBlocked || unstaffed ? 'bg-[#A69B86]' : 'bg-[#C9962E]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {cycleBlocked && (
            <div className="text-xs font-bold text-[#8E2A1F]">
              {/* V3.813: each unmet condition on its own short line;
                  joined, a stopped restaurant reached ~28 words. */}
              {operatingConditionsLinesAr(operatingConditions).map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* V5 Prompt 7: chain panel — local stock, in-transit goods, state,
          blocker sentence, tool kit, and the advisor intro card ('?'). */}
      {chainStatus && (
        <div className="p-2 rounded-lg bg-[#EFF6F1] border border-[#B9D6C3] text-xs font-bold text-[#234434] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#14524A] font-extrabold">{chainPanelTitle}</span>
            <span
              className={
                chainStatus.state === 'working'
                  ? 'text-[#2E7D43]'
                  : 'text-[#A83629]'
              }
            >
              {chainStatus.state === 'working' ? 'يعمل' : 'واقف'}
            </span>
            {introCard && (
              <button
                type="button"
                aria-label={`ما ${introCard.titleAr}؟`}
                aria-expanded={chainHelpOpen}
                aria-controls={`slot-chain-help-${cube.id}-${slot}`}
                onClick={() => setChainHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full border border-[#14524A] text-[#14524A] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#14524A] hover:text-white transition-colors"
              >
                ؟
              </button>
            )}
          </div>
          {/* V3.831: each stored/inbound good its own short line;
              inline spans joined them into one long visual line. */}
          <div className="tabular-nums-latin">
            {chainStoreLinesAr(
              CHAIN_GOOD_LABELS,
              chainStatus.store,
              chainStatus.inbound,
            ).map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </div>
          {toolSlots && toolSlots.length > 0 && (
            <div className="text-[#4F3F2B]">
              {toolSlotLinesAr(toolSlots.map((t) => t.nameAr)).map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </div>
          )}
          {crewSkillFactor !== null && (
            <div className="text-[#4F3F2B]">
              {/* V3.801: plain line under 12 words (احمد law
                  2026-12-17). V3.1898: gain named as a percent,
                  never a raw decimal multiplier. */}
              {crewSkillLineAr(crewSkillFactor)}
            </div>
          )}
          {chainStatus.blockerAr && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              {onExecuteRemedy && chainStatus.remedies.length > 0 ? (
                <RemedyText
                  textAr={chainStatus.blockerAr}
                  remedies={chainStatus.remedies}
                  playerLevel={gameState?.level ?? 1}
                  isDeveloper={isDeveloper}
                  onExecute={onExecuteRemedy}
                />
              ) : (
                <span>{chainStatus.blockerAr}</span>
              )}
            </div>
          )}
          {chainStatus.transportWaitAr && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{chainStatus.transportWaitAr}</span>
            </div>
          )}
          {chainHelpOpen && introCard && (
            <div id={`slot-chain-help-${cube.id}-${slot}`} className="p-2 rounded-lg bg-white/70 border border-[#B9D6C3] text-[#234434] space-y-1">
              <div className="font-extrabold text-[#14524A]">{introCard.titleAr}</div>
              <div>{introCard.benefitAr}</div>
              <div className="text-[#4F3F2B] whitespace-pre-line">{introCard.helpAr}</div>
            </div>
          )}
        </div>
      )}

      {/* V3.1947: shelf/inbound/sold counters name their counted
          noun (لبس/حذاء forms), never a bare number.
          V5 Prompt 8: clothing shop panel — shelf stock, inbound garments,
          kingdom sales, and the wardrobe advisor card ('?'). */}
      {clothingShopStatus && (
        <div className="p-2 rounded-lg bg-[#F6EFF6] border border-[#D3BCD6] text-xs font-bold text-[#3E2344] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#5B2A63] font-extrabold">محل الملابس</span>
            <span
              className={
                clothingShopStatus.hasStock ? 'text-[#2E7D43]' : 'text-[#A83629]'
              }
            >
              {clothingShopStatus.hasStock ? 'فيه ملابس' : 'مفيش ملابس'}
            </span>
            {wardrobeCard && (
              <button
                type="button"
                aria-label="ما محل الملابس؟"
                aria-expanded={shopHelpOpen}
                aria-controls={`slot-shop-help-${cube.id}-${slot}`}
                onClick={() => setShopHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full border border-[#5B2A63] text-[#5B2A63] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#5B2A63] hover:text-white transition-colors"
              >
                ؟
              </button>
            )}
          </div>
          <div className="tabular-nums-latin">
            <span>ملابس في المحل: {clothesCountAr(clothingShopStatus.store.clothes)}</span>
            {clothingShopStatus.inbound.clothes > 0 && (
              <span> · ملابس في الطريق: {clothesCountAr(clothingShopStatus.inbound.clothes)}</span>
            )}
            <span> · اتباع في المملكة كلها: {clothesCountAr(clothingShopStatus.soldToCitizens)}</span>
          </div>
          {/* Chain Step 3, chain-plan element 5 (leather → shoes): the
              second shelf — shoes from the shoe workshop, sold to
              citizens at the live bourse price. */}
          <div className="tabular-nums-latin">
            <span>أحذية في المحل: {shoesCountAr(clothingShopStatus.store.shoes)}</span>
            {clothingShopStatus.inbound.shoes > 0 && (
              <span> · أحذية في الطريق: {shoesCountAr(clothingShopStatus.inbound.shoes)}</span>
            )}
            <span> · اتباع في المملكة كلها: {shoesCountAr(clothingShopStatus.shoesSoldToCitizens)}</span>
          </div>
          {/* V3.1002: inbound counts declare beside them they
              are not on the shelf, arrival not guaranteed. */}
          {(clothingShopStatus.inbound.clothes > 0 ||
            clothingShopStatus.inbound.shoes > 0) && (
            <div>
              <div>اللي في الطريق مش على الرف</div>
              <div>ومش وصول مضمون بتاريخ</div>
            </div>
          )}
          {/* V3.834: each purchase rule its own short visual line
              (احمد law 2026-12-17); raw render swallowed breaks. */}
          <div className="text-[#4F3F2B] whitespace-pre-line">{CLOTHING_PURCHASE_RULES_AR}</div>
          {clothingPurchaseView && (
            <div className="p-2 rounded-lg bg-white/70 border border-[#D3BCD6] text-xs font-bold text-[#3E2344] space-y-1">
              <div className="font-extrabold">{clothingPurchaseView.titleAr}</div>
              {clothingPurchaseView.linesAr.map((line, i) => (
                <div key={`${i}-${line}`}>{line}</div>
              ))}
            </div>
          )}
          {!clothingShopStatus.hasShoesStock && clothingShopStatus.inbound.shoes === 0 && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                المحل ده مفيهوش أحذية على الرف: مش هيبيع<br />
                أحذية لحد ما توصل، والمواطن ممكن يشتري من<br />
                محل ملابس تاني مخزّن.
              </span>
            </div>
          )}
          {!clothingShopStatus.hasStock && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                المحل ده مفيهوش ملابس على الرف: مش هيبيع<br />
                ملابس لحد ما توصل، والمواطن ممكن يشتري من<br />
                محل ملابس تاني مخزّن.
              </span>
            </div>
          )}
          {shopHelpOpen && wardrobeCard && (
            <div id={`slot-shop-help-${cube.id}-${slot}`} className="p-2 rounded-lg bg-white/70 border border-[#D3BCD6] text-[#3E2344] space-y-1">
              <div className="font-extrabold text-[#5B2A63]">{wardrobeCard.titleAr}</div>
              {/* V3.1471: wardrobe benefit carries a real break. */}
              <div className="whitespace-pre-line">{wardrobeCard.benefitAr}</div>
              <div className="text-[#4F3F2B] whitespace-pre-line">{wardrobeCard.helpAr}</div>
            </div>
          )}
        </div>
      )}

      {/* Chain Step 3, element 7 (B23): food shelf panel — the shelf's
          real stock per good, what is on the road to it, and the
          food-channel advisor card ('?'). An empty shelf says so. */}
      {foodShopStatus && (
        <div className="p-2 rounded-lg bg-[#F3F7EC] border border-[#C4D6A4] text-xs font-bold text-[#2F4420] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#46691F] font-extrabold">أكل المحل</span>
            <span className={foodShopStatus.totalOnShelf > 0 ? 'text-[#2E7D43]' : 'text-[#A83629]'}>
              {foodShopStatus.totalOnShelf > 0 ? 'فيه أكل' : 'مفيش أكل'}
            </span>
            {foodChannelCard && (
              <button
                type="button"
                aria-label="ما أكل المحل؟"
                aria-expanded={foodHelpOpen}
                aria-controls={`slot-food-help-${cube.id}-${slot}`}
                onClick={() => setFoodHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full border border-[#46691F] text-[#46691F] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#46691F] hover:text-white transition-colors"
              >
                ؟
              </button>
            )}
          </div>
          <div className="tabular-nums-latin">
            {[...SHELF_FOOD_KEYS, 'bread' as const].map((good) => (
              <span key={good} className="inline-block ml-2">
                {RETAIL_FOOD_AR[good]}: {foodShopStatus.shelf[good]}
                {foodShopStatus.inbound[good] > 0 && (
                  <span> · في الطريق: {foodShopStatus.inbound[good]}</span>
                )}
              </span>
            ))}
          </div>
          {/* V3.1002: inbound counts declare beside them they
              are not on the shelf, arrival not guaranteed. */}
          {Object.values(foodShopStatus.inbound).some((v) => v > 0) && (
            <div>
              <div>اللي في الطريق مش على الرف</div>
              <div>ومش وصول مضمون بتاريخ</div>
            </div>
          )}
          {foodShopStatus.totalOnShelf === 0 && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                مفيش أكل في المحل: المواطنون مش هيقدروا يشتروا<br />
                لحد ما يوصل نقل من مخزن صاحب المحل<br />
                أو احتياطي القصر. البيع بالجملة بس، مفيش بيع<br />
                مباشر للأسرة.
              </span>
            </div>
          )}
          {foodHelpOpen && foodChannelCard && (
            <div id={`slot-food-help-${cube.id}-${slot}`} className="p-2 rounded-lg bg-white/70 border border-[#C4D6A4] text-[#2F4420] space-y-1">
              <div className="font-extrabold text-[#46691F]">{foodChannelCard.titleAr}</div>
              <div>{foodChannelCard.benefitAr}</div>
              <div className="text-[#4F3F2B]">{foodChannelCard.helpAr}</div>
            </div>
          )}
        </div>
      )}

      {/* Houses unification: independent house slice per building —
          shop ledger/capacity/owner, warehouse batches/surplus/owner. */}
      {gameState && (themeId === 'shop' || themeId === 'grand_market' || themeId === 'clothing_shop') && (
        <ShopHousePanel state={gameState} cube={cube} slot={slot} onCancelShipment={onCancelShipment} />
      )}
      {gameState && themeId === 'warehouse_bldg' && (
        <WarehouseHousePanel state={gameState} cube={cube} slot={slot} onCancelShipment={onCancelShipment} />
      )}

      {/* V5 Prompt 12: clinic panel — medicine stock, doctor, last
          month's patients, tool kit, blocker, advisor card ('?'). */}
      {clinicView && clinicView.hasClinic && (
        <div className="p-2 rounded-lg bg-[#FDF0EF] border border-[#E3B7B2] text-xs font-bold text-[#4A2320] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8E2A1F] font-extrabold">العيادة</span>
            <span
              className={
                clinicView.blockerAr ? 'text-[#A83629]' : 'text-[#2E7D43]'
              }
            >
              {clinicView.blockerAr
                ? 'متعثرة'
                : clinicView.staffed
                  ? 'تعالج'
                  : 'مش شغالة'}
            </span>
            {clinicCard && (
              <button
                type="button"
                aria-label="ما العيادة؟"
                aria-expanded={clinicHelpOpen}
                aria-controls={`slot-clinic-help-${cube.id}-${slot}`}
                onClick={() => setClinicHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full border border-[#8E2A1F] text-[#8E2A1F] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8E2A1F] hover:text-white transition-colors"
              >
                ؟
              </button>
            )}
          </div>
          <div className="tabular-nums-latin">
            <span className="block">
              الدواء الموجود: {unitsCountAr(clinicView.stock)} من {unitsCountAr(clinicView.capacity)}
            </span>
            <span className="block">الطبيب: {clinicView.staffed ? 'يعمل' : 'غائب'}</span>
            {/* V3.2015: header noun agrees with the sick count. */}
            <span className="block">{countedVerbAr(clinicView.kingdomSick, 'المريض', 'المريضان', 'المرضى')} دلوقتي: {patientsCountAr(clinicView.kingdomSick)}</span>
          </div>
          {/* V3.1002: medicine stock declares beside it clinic
              stock, not a shelf good, and no named pharmacy. */}
          <div>مخزون عيادة، مش رف محل، ومفيش صيدلية مسماة</div>
          {/* V3.812: each clinic fact on its own short line; joined
              they reached 18 words (احمد law 2026-12-17). */}
          <div className="tabular-nums-latin">
            {clinicLastMonthLinesAr(clinicView).map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </div>
          {clinicView.restockLineAr && (
            <div className="tabular-nums-latin text-[#4F3F2B] whitespace-pre-line">
              {clinicView.restockLineAr}
            </div>
          )}
          {toolSlots && toolSlots.length > 0 && (
            <div className="text-[#4F3F2B]">
              {/* V3.812: one tool per short line; joined with the
                  kit-only note it was 17 words. */}
              {doctorToolLinesAr(toolSlots.map((t) => t.nameAr)).map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </div>
          )}
          {clinicView.blockerAr && (
            <div className="flex items-start gap-1.5 text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span className="whitespace-pre-line">{clinicView.blockerAr}</span>
            </div>
          )}
          {clinicHelpOpen && clinicCard && (
            <div id={`slot-clinic-help-${cube.id}-${slot}`} className="p-2 rounded-lg bg-white/70 border border-[#E3B7B2] text-[#4A2320] space-y-1">
              <div className="font-extrabold text-[#8E2A1F]">{clinicCard.titleAr}</div>
              <div>{clinicCard.benefitAr}</div>
              <div className="text-[#4F3F2B]">{clinicCard.helpAr}</div>
            </div>
          )}
        </div>
      )}

      {clinicShopCard}

      {/* Demolish button (hidden for non-demolishable landmarks and private property) */}
      {!def.nonDemolishable && typeof cube.privateOwnerId !== 'number' && (
        <button
          type="button"
          onClick={onDemolish}
          className="min-h-11 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-[#DFB9B3] bg-[#FBF0EE] hover:bg-[#F5DDD9] text-[#A83629] text-xs font-extrabold transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{STRINGS.inspector.demolish}</span>
        </button>
      )}
    </div>
  );
}

export function Inspector({
  state,
  selectedCube,
  selectedCitizen,
  isFollowingCitizen,
  kingdomOpen,
  staffing,
  activeTab,
  activeBuildTheme = null,
  inspectedShortTheme = null,
  onChangeTab,
  onClose,
  onToggleFollowCitizen,
  onSelectCitizen,
  onBuyCube,
  bulkBuyMode = false,
  onToggleBulkBuyMode,
  onDemolishTheme,
  onDemolishBridge,
  onSetPastureAnimal,
  onClosePrivateProject,
  onFixHint,
  onExecuteRemedy,
  onCancelShipment,
  onBuyMaterials,
  onBuildProducer,
  onOpenOffice,
  onOpenBank,
  onOpenBourse,
  onOpenDesignsStore,
  onOpenAdvisor,
  onOpenGold,
  onGoToAlertCube,
  onPublishMaterialRequest,
  onCancelMaterialRequest,
  onOpenAlliance,
  alliedCount = 0,
  onSetTaxPolicy,
  onBuybackCube,
  onResolveLandRequest,
  isWorldBourse,
  worldBourseDay,
  worldBourseUsedToday,
  isDeveloper = false,
  developerMarketBlocked = false,
  onTrade,
}: InspectorProps) {
  const [upkeepHelpOpen, setUpkeepHelpOpen] = useState(false);
  // V3.194: which cube's "!" route boxes are open + request channel picker.
  const [alertRoutesFor, setAlertRoutesFor] = useState<string | null>(null);
  const [alertRequestOpenFor, setAlertRequestOpenFor] = useState<string | null>(null);
  // Chain Step 3, element 2: the business-requests advisor card.
  const [businessReqHelpOpen, setBusinessReqHelpOpen] = useState(false);
  // Causes-UI sandbox (Chain-4 defect ع-4): which land request's
  // rejection-reason picker is open (request id), or null. The engine
  // has always recorded a reason — until now the card never asked and
  // every rejection silently recorded the default 'not_needed'.
  const [rejectReasonFor, setRejectReasonFor] = useState<string | null>(null);
  const investmentView = useMemo(
    () => citizenInvestmentFinancingProjectContractView(state),
    [state]
  );
  // Chain Step 3, element 2 (M4/M5): the private-ownership advisor card.
  const [privateBooksHelpOpen, setPrivateBooksHelpOpen] = useState(false);
  const [draftTaxMode, setDraftTaxMode] = useState<TaxPolicyMode>(
    state.taxPolicy.mode
  );
  const [draftTaxPercent, setDraftTaxPercent] = useState<number>(
    state.taxPolicy.percent
  );

  useEffect(() => {
    setDraftTaxMode(state.taxPolicy.mode);
    setDraftTaxPercent(state.taxPolicy.percent);
  }, [state.taxPolicy.mode, state.taxPolicy.percent]);

  // Memoized office chip counts (H7: skipped when palace is not open, never recomputed on unrelated ticks)
  const isPalaceSelected = selectedCube?.themeId === 'palace';
  const officeCounts = useMemo(() => {
    if (!isPalaceSelected) {
      return {
        cvs: 0,
        housingQueue: 0,
        marriagesThisMonth: 0,
        policeTotal: 0,
      };
    }
    const cvs = getActiveCVs(state.citizens, state.totalMonths, state.cubes).length;
    // V3.742: cubes always — without them queue reads raw home
    // record and stale-home applicant vanishes from chip.
    const housingQueue = getHousingQueue(
      state.citizens,
      state.totalMonths,
      state.cubes
    ).length;
    let marriagesThisMonth = 0;
    for (const r of state.policeRecords) {
      if (r.kind === 'marriage' && r.month === state.totalMonths) {
        marriagesThisMonth += 1;
      }
    }
    return {
      cvs,
      housingQueue,
      marriagesThisMonth,
      // Police count means people on guard duty, not civil-record
      // entries — and only a registered seat in a standing palace
      // is guard duty (V3.645, workingCitizenIds law V3.611).
      policeTotal: countWorkingPalaceGuards(state.cubes, state.citizens, state.totalMonths),
    };
  }, [isPalaceSelected, state.cubes, state.citizens, state.totalMonths, state.policeRecords]);

  // V3.57/V3.61: alert derivation memoized on the live state slices
  // it reads — recomputes the instant requests/cubes/citizens/gold
  // change, never stale. Gold/population/months/warehouse/staffing
  // feed the exact wanted amounts the card states inside.
  const buildingAlerts = useMemo(
    () =>
      deriveBuildingAlerts({
        cubes: state.cubes,
        citizens: state.citizens,
        landRequests: state.landRequests,
        gold: state.gold,
        treasurySilver: state.treasurySilver,
        palaceGold: state.palaceOfPeople.gold,
        palaceSilver: state.palaceOfPeople.silver,
        prices: state.prices,
        population: state.population,
        totalMonths: state.totalMonths,
        warehouse: state.warehouse,
        staffedSlots: staffing.staffedSlots,
        eternalRecord: state.eternalRecord,
        departureRecord: state.departureRecord,
      }),
    [
      state.cubes, state.citizens, state.landRequests, state.gold,
      state.treasurySilver, state.palaceOfPeople, state.prices,
      state.population, state.totalMonths, state.warehouse,
      staffing.staffedSlots, state.eternalRecord,
      state.departureRecord,
    ]
  );

  // V3.2418: identity switch while mounted (citizen->citizen from
  // family/relations, worker in a building, map tap, crown) swaps
  // the whole body inside the one scroll node below, which inherits
  // the previous body's scrollTop — new card opened mid-body.
  // Reset on identity change only, before paint (V3.2410 pattern);
  // info/bourse tab switch keeps place. Primitive identity matching
  // renderBody priority — object deps would reset while reading
  // (citizenInfo is replaced on a timer, selectedCube re-derived).
  const inspectorScrollRef = useRef<HTMLDivElement>(null);
  const inspectorIdentity = selectedCitizen
    ? `citizen:${selectedCitizen.citizenId ?? selectedCitizen.id}`
    : selectedCube
      ? `cube:${selectedCube.id}`
      : kingdomOpen
        ? 'kingdom'
        : null;
  useLayoutEffect(() => {
    if (inspectorScrollRef.current) {
      inspectorScrollRef.current.scrollTop = 0;
    }
  }, [inspectorIdentity]);

  // Element 1.3: Unmount completely when nothing is selected — the map breathes
  if (!selectedCitizen && !selectedCube && !kingdomOpen) {
    return null;
  }

  const capacity = getHouseCapacity(state.cubes);
  const ent = getEntertainmentBreakdown(
    state.cubes, state.warehouse, state.citizens, state.totalMonths);
  const secondsLeftInDay = Math.max(0, TICKS_PER_DAY - state.tickInDay);
  const ownedCount = state.cubes.filter((c) => c.owner === 'player').length;

  // V3.336: one honest ownership/price/purchase view over the
  // same cubes and funding plan the land panels and BUY_CUBE read.
  const landCard = (cube: Cube) => {
    const landView = landOwnershipPricePurchaseView(state, cube.id);
    return (
      <details className="p-2 rounded-lg bg-white/70 border border-[#D8C9A3] text-xs font-bold text-[#4F3F2B]">
        <summary className="flex min-h-11 cursor-pointer items-center font-extrabold">تفاصيل الأرض</summary>
        <div className="mt-1.5 space-y-1">
          {landView.linesAr.map((line, i) => (
            <div key={i} className="whitespace-pre-line">{line}</div>
          ))}
        </div>
      </details>
    );
  };

  const renderNeutralCube = (cube: Cube) => {
    if (cube.isVillage) {
      const adjacent = isAdjacentToOwned(state.cubes, cube);
      const repReady = state.reputation >= VILLAGE_JOIN_MIN_REPUTATION;
      const pct = Math.min(
        100,
        Math.round((cube.villageLoyaltyDays / VILLAGE_JOIN_REQUIRED_DAYS) * 100)
      );

      return (
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
          <div className="flex items-center gap-2 text-[#2B2118]">
            <div className="w-8 h-8 rounded-lg bg-[#C9962E]/20 text-[#8A5F12] flex items-center justify-center shrink-0">
              <Home className="w-4 h-4" />
            </div>
            <div className="text-sm font-extrabold">
              {STRINGS.inspector.villageTitle(cube.villageName ?? 'الواحة')}
            </div>
          </div>

          <p className="text-xs text-[#6F5C43] leading-relaxed">
            {STRINGS.inspector.villageDesc}
          </p>

          <div className="space-y-1">
            <div className="text-xs font-extrabold text-[#14524A]">
              {STRINGS.inspector.villageProgress(
                cube.villageLoyaltyDays,
                VILLAGE_JOIN_REQUIRED_DAYS
              )}
            </div>
            <div className="w-full h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3E9B4F] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {!adjacent && (
            <p className="text-xs font-bold text-[#8A5F12] bg-[#F8E7C1] border border-[#E2BA64] rounded-lg p-2">
              {STRINGS.inspector.villageNeedAdjacent}
            </p>
          )}
          {!repReady && (
            <p className="text-xs font-bold text-[#8A5F12] bg-[#F8E7C1] border border-[#E2BA64] rounded-lg p-2">
              {STRINGS.inspector.villageNeedRep}
            </p>
          )}
          {landCard(cube)}
        </div>
      );
    }

    if (cube.owner === 'bank') {
      const askPrice = getBankCubeAskPrice(state.cubes, cube, state.totalMonths, state.prices);
      const plainPrice = getCollateralCubeValue(state.cubes, cube, state.prices);
      const seizedMonth = cube.bankSeizedMonth ?? state.totalMonths;
      const held = Math.max(0, state.totalMonths - seizedMonth);

      return (
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#A0AEC0] space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2D3748]">
              <Landmark className="w-4 h-4 text-[#718096] shrink-0" />
              <span>أرض لدى بنك الشعب</span>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-[#EDF2F7] text-xs font-extrabold text-[#4A5568]">
              محجوزة ({monthsCountAr(held)})
            </span>
          </div>

          <p className="text-xs text-[#4A5568] leading-relaxed">
            أرض اشتراها بنك الشعب بعد تعثر قرض حسن<br />
            من قصر الشعب. سعر استردادها بينزل تدريجيًا.
          </p>

          <div className="p-2.5 rounded-lg bg-[#F7FAFC] border border-[#E2E8F0] space-y-1 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span className="text-[#718096]">سعر الاسترداد الحالي:</span>
              <span className="text-sm font-extrabold text-[#2B6CB0] tabular-nums-latin">
                {askPrice} ذهب
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#718096]">
              <span>قيمة الأرض والمبنى:</span>
              <span className="tabular-nums-latin">{plainPrice} ذهب</span>
            </div>
          </div>

          <button
            type="button"
            disabled={state.gold < askPrice}
            onClick={() => onBuybackCube?.(cube.id)}
            className="min-h-11 w-full py-2 px-3 rounded-xl bg-[#2B6CB0] hover:bg-[#2C5282] disabled:opacity-45 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Coins className="w-3.5 h-3.5 text-[#F6E05E]" />
            <span>استرداد الأرض ({askPrice} ذهب)</span>
          </button>
          {state.gold < askPrice && (
            <p className="text-xs font-bold text-[#A83629] text-center">
              {askPrice - treasuryExactGold(state.gold, state.treasurySilver) > 0
                ? `ناقصك ${formatGoldAmountAr(askPrice - treasuryExactGold(state.gold, state.treasurySilver))} عشان تسترد الأرض من بنك الشعب`
                : 'الاسترداد بذهب كامل، زوّد ذهبك'}
            </p>
          )}
          {landCard(cube)}
        </div>
      );
    }

    const purchasable = isPurchasableNeutralCube(state.cubes, cube);
    const cubePrice = getCubePurchasePrice(state.cubes, cube);
    const dist = getManhattanDistanceToPalace(state.cubes, cube);
    // V3.336: the buy button locks only when treasury gold+silver
    // AND the palace valve together cannot fund the price — the
    // same plan BUY_CUBE executes (istisna never finances land).
    const landFunding = landOwnershipPricePurchaseView(state, cube.id);

    return (
      <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
        <div className="text-sm font-extrabold text-[#2B2118]">
          {cube.naturalFeature === 'forest'
            ? 'غابة جاهزة — لقطع الخشب'
            : cube.naturalFeature === 'sea'
              ? 'بحر جاهز — لصيد السمك'
              : STRINGS.inspector.neutralSand}
        </div>
        {cube.naturalFeature && (
          <p className="text-xs text-[#6F5C43] leading-relaxed">
            <span className="block">سعر الاستخدام ربع سعر الأرض المكافئة</span>
            <span className="block">({getLandEquivalentPrice(state.cubes, cube)} ذهب) = {cubePrice} ذهب</span>
            {/* V3.1036: equivalent-land price declares beside it
                that land price is a distance calculation. */}
            <span className="block">سعر الأرض حساب مسافة، مش عرض وطلب</span>
            <span className="block">ويبدأ العمل بعد الشراء بعمالك.</span>
          </p>
        )}
        {/* V3.404: before paying, say plainly buildable or resource
            only, with coordinates row,column like every refusal. */}
        <p className="text-xs font-extrabold text-[#8A5F12] whitespace-pre-line">
          أرض ({cube.row + 1}،{cube.col + 1}) — {landFunding.buildableAr}
        </p>
        {cube.isRocky && (
          <div className="flex items-center gap-1.5 p-2 rounded-lg bg-[#EFE4CC] border border-[#D4C29A] text-xs font-extrabold text-[#4F3F2B]">
            <Mountain className="w-3.5 h-3.5 text-[#6F5C43] shrink-0" />
            <span>{STRINGS.inspector.rockyBadge}</span>
          </div>
        )}
        {purchasable ? (
          <>
            <p className="text-xs text-[#6F5C43] leading-relaxed">
              {STRINGS.inspector.neutralAdjacentHint}
            </p>
            <button
              type="button"
              disabled={!landFunding.fundingOk}
              onClick={() => onBuyCube(cube.id)}
              className="min-h-11 w-full py-2 px-3 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Coins className="w-3.5 h-3.5 text-[#F2CA6B]" />
              <span>{STRINGS.inspector.buyCubeAction(cubePrice)}</span>
            </button>
            {onToggleBulkBuyMode && (
              <button
                type="button"
                aria-label="تبديل الشراء المتعدد"
                aria-pressed={bulkBuyMode}
                onClick={() => onToggleBulkBuyMode(cube.id)}
                className={`min-h-11 w-full py-1.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors border ${
                  bulkBuyMode
                    ? 'bg-[#C9962E] hover:bg-[#B88625] border-[#A87A1F] text-[#2B2118]'
                    : 'bg-[#F4E7C8] hover:bg-[#EAD8AE] border-[#DFC996] text-[#2B2118]'
                }`}
              >
                <span>{bulkBuyMode ? '✓ ' : ''}{bulkBuyMode ? 'إلغاء الشراء المتعدد' : 'شراء متعدد'}</span>
              </button>
            )}
            <p className="text-xs text-[#6F5C43] leading-relaxed">
              {STRINGS.inspector.distancePriceNote(dist)}
            </p>
            {!landFunding.fundingOk && (
              <p className="text-xs font-bold text-[#A83629] text-center">
                <span className="block">خزنتك وقصر الشعب مع بعض</span>
                <span className="block">ناقصهم {formatGoldAmountAr(landFunding.shortfall)} عشان تشتري الأرض دي</span>
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-[#6F5C43] leading-relaxed">
            {STRINGS.inspector.neutralFarHint}
          </p>
        )}
        {landCard(cube)}
      </div>
    );
  };

  const renderPalacePanel = () => {
    // H4 Shared selector: exact same month window summary as AdvisorOverlay (موجز المملكة)
    const { monthStart, monthInSilver, monthOutSilver, monthNetSilver, memoDueSilver, memoTaxSilver } =
      computeMonthLedgerSummary(state.ledger, state.day);
    const goldLedgerView = goldLedgerMovementBalanceReasonView(state);
    const unreadFaxes = countUnreadFaxes(state.officeFaxes);
    const avgCitizenWealth = averageCitizenWealthGold(
      state.citizens, state.citizenWealth, state.population
    );
    const draftPolicy = {
      mode: draftTaxMode,
      percent: draftTaxMode === 'none' ? 0 : draftTaxPercent,
    };
    const grossPayrollBase = getGrossPayrollBase({
      lastPayroll: state.lastPayroll,
      cubes: state.cubes,
      population: state.population,
      privateAds: state.privateAds,
    });
    const previewTaxImpact = projectTaxPolicyMonthlyImpact(
      draftPolicy,
      grossPayrollBase
    );
    const previewMoodDelta = computeTaxMoodDelta(
      draftPolicy,
      state.citizenWealth,
      state.population
    );
    const taxDirty =
      draftPolicy.mode !== state.taxPolicy.mode ||
      draftPolicy.percent !== state.taxPolicy.percent;
    const recentLedger = goldLedgerView.recentAr.slice(0, 8);
    // V3.265 payroll statement helpers: gold values are silver/100,
    // shown as whole gold plus remaining silver, never a bare decimal.
    // V3.1548: half silver is named by its half, never rounded up.
    const fmtGoldSilver = (gold: number) =>
      formatGoldAmountAr(gold);
    const measuredIncomeGold =
      Math.max(0, state.lastMonthStats.foodRevenue) +
      Math.max(0, state.lastMonthStats.leisureRevenue) +
      Math.max(0, state.lastMonthStats.businessTax);
    const inflationTone =
      state.inflationIndex < 110
        ? 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]'
        : state.inflationIndex <= 130
          ? 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]'
          : 'bg-[#FBE2DF] border-[#E5ABA3] text-[#A83629]';

    return (
      <div className="space-y-2.5">
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-[#C9962E]/20 text-[#8A5F12] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#2B2118]">
                {STRINGS.inspector.palaceTitle}
              </div>
              <div className="text-xs font-bold text-[#6F5C43]">
                {STRINGS.themes.palace.summary}
              </div>
            </div>
          </div>

          {/* V5 Prompt 9: class distribution (computed live from the
              citizens) + next month's upkeep forecast, shown BEFORE the
              upkeep bites — with the advisor intro card on '?'. */}
          {(() => {
            const dist = computeClassDistribution(
              state.citizens,
              state.cubes,
              state.totalMonths,
              state.privateAds,
              state.investmentContracts
            );
            const upkeep = crownUpkeepDue(
              state.cubes,
              state.population,
              state.totalMonths + 1
            );
            const upkeepAvailable =
              treasuryExactGold(state.gold, state.treasurySilver) +
              treasuryExactGold(state.palaceOfPeople.gold,
                state.palaceOfPeople.silver);
            const degradedCount = state.cubes.filter(
              (c) => c.owner === 'player' && c.degraded
            ).length;
            const upkeepCard = CHAIN_INTRO_CARDS.find(
              (c) => c.id === 'kingdom_upkeep'
            );
            const classCard = CHAIN_INTRO_CARDS.find(
              (c) => c.id === 'wealth_classes'
            );
            // Chain Step 3, element 1 (B22): the price law lives in the
            // same palace help box — it is the king's money rule.
            const priceLawCard = CHAIN_INTRO_CARDS.find(
              (c) => c.id === 'price_law'
            );
            // V3.808: each class its own visual line (joined five
            // classes reached 13 words on the palace face).
            const classLines = classDistributionLinesAr(dist);
            return (
              <div className="space-y-1.5 pt-2 border-t border-[#EFE3C5] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6F5C43] font-bold flex items-center gap-1.5">
                    طبقات الشعب
                    {classCard && (
                      <button
                        type="button"
                        aria-label="ما صيانة المملكة وطبقات الشعب؟"
                        aria-expanded={upkeepHelpOpen}
                        aria-controls="upkeep-help"
                        onClick={() => setUpkeepHelpOpen((v) => !v)}
                        className="w-11 h-11 rounded-full border border-[#8A6414] text-[#8A6414] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A6414] hover:text-white transition-colors"
                      >
                        ؟
                      </button>
                    )}
                  </span>
                  <span className="font-extrabold text-[#2B2118] tabular-nums-latin text-left">
                    {classLines.length > 0
                      ? classLines.map((line) => (
                          <span key={line} className="block">{line}</span>
                        ))
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6F5C43] font-bold">
                    صيانة الشهر القادم
                  </span>
                  <span
                    className={`font-extrabold tabular-nums-latin ${
                      upkeep > upkeepAvailable
                        ? 'text-[#A83629]'
                        : 'text-[#2B2118]'
                    }`}
                  >
                    {formatGoldAmountAr(upkeep)}
                    {upkeep > upkeepAvailable ? ' — تتجاوز الخزينة والقصر!' : ''}
                  </span>
                </div>
                {degradedCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#6F5C43] font-bold">
                      مبانٍ متدهورة الآن
                    </span>
                    <span className="font-extrabold text-[#A83629] tabular-nums-latin">
                      {degradedCount}
                    </span>
                  </div>
                )}
                {upkeepHelpOpen && upkeepCard && (
                  <div id="upkeep-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1 text-xs">
                    <div className="font-extrabold text-[#8A6414]">
                      {upkeepCard.titleAr}
                    </div>
                    <div>{upkeepCard.benefitAr}</div>
                    <div>{upkeepCard.helpAr}</div>
                    {classCard && (
                      <>
                        <div className="font-extrabold text-[#8A6414] pt-1">
                          {classCard.titleAr}
                        </div>
                        <div>{classCard.benefitAr}</div>
                      </>
                    )}
                    {priceLawCard && (
                      <>
                        <div className="font-extrabold text-[#8A6414] pt-1">
                          {priceLawCard.titleAr}
                        </div>
                        <div>{priceLawCard.benefitAr}</div>
                        <div>{priceLawCard.helpAr}</div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="space-y-1.5 pt-2 border-t border-[#EFE3C5] text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#6F5C43] font-bold">
                {STRINGS.inspector.palaceTerritory}
              </span>
              <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                {ownedCount} {STRINGS.inspector.palaceCubesUnit}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6F5C43] font-bold">
                {STRINGS.populationLabel}
              </span>
              <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                {(state.citizens ?? []).length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6F5C43] font-bold">
                {STRINGS.reputationLabel}
              </span>
              <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                {Math.round(state.reputation)} من 100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6F5C43] font-bold">
                {STRINGS.inspector.palaceVillagesJoined}
              </span>
              <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                {state.villagesJoined}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EFE3C5]">
              <span className="text-[#6F5C43] font-bold shrink-0">التوقيت</span>
              <span className="font-extrabold text-[#14524A] tabular-nums-latin text-left">
                {formatClock(minuteOfDayOf(state))} — الشروق {formatClock(CLOCK_CONSTANTS.SUNRISE_MINUTE)} — الغروب {formatClock(CLOCK_CONSTANTS.SUNSET_MINUTE)}
              </span>
            </div>
          </div>

          {/* V5 Prompt 2 Element 5: Today's 5 prayer times (read-only) */}
          {(() => {
            const prayerTimes = getPrayerTimesForDay(state);
            const nextPrayer = getNextPrayer(state);
            return (
              <div className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
                <div className="text-xs font-extrabold text-[#4F3F2B]">
                  مواقيت الصلاة اليوم
                </div>
                <div className="grid grid-cols-5 gap-1 text-center">
                  {prayerTimes.map((p) => {
                    const isNext =
                      nextPrayer.key === p.key &&
                      nextPrayer.minute === p.minute &&
                      p.minute > minuteOfDayOf(state.clock);
                    return (
                      <div
                        key={p.key}
                        className={`px-1 py-1 rounded-lg border text-xs leading-tight ${
                          isNext
                            ? 'bg-[#F8E7C1] border-[#C9962E] text-[#8A5F12] font-extrabold'
                            : 'bg-[#F7EED8] border-[#E7D8B4] text-[#4F3F2B] font-bold'
                        }`}
                      >
                        <div>{p.nameAr}</div>
                        <div className="tabular-nums-latin mt-0.5">
                          {formatClock(p.minute)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* V3.942: palace grid carries the same approximate
                    declaration as the mosque card (fixed monthly
                    table, not precise religious times). */}
                <div className="text-xs font-bold text-[#7C684C]">
                  مواقيت مملكة تقريبية، مش شرعية دقيقة
                </div>
              </div>
            );
          })()}

          <p className="text-xs font-bold text-[#8A5F12] pt-1.5 border-t border-[#EFE3C5]">
            {STRINGS.inspector.palaceNonDemolishable}
          </p>

          {/* Element 7.1: دواوين المملكة — compact 4-chip office row */}
          {onOpenOffice && (
            <div aria-label="مكاتب المملكة" className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
              <div className="text-xs font-extrabold text-[#4F3F2B]">
                دواوين المملكة
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-label="افتح مكتب العمل" data-tutorial-target="panel:palace-offices:use"
                  onClick={() => onOpenOffice('labor')}
                  className="min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118] transition-colors"
                >
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Briefcase className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
                    <span>العمل</span>
                  </span>
                  <span className="text-[#14524A] tabular-nums-latin">
                    {officeCounts.cvs}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="افتح مكتب الإسكان" data-tutorial-target="panel:palace-offices:use"
                  onClick={() => onOpenOffice('housing')}
                  className="min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118] transition-colors"
                >
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Home className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
                    <span>الإسكان</span>
                  </span>
                  <span className="text-[#14524A] tabular-nums-latin">
                    {officeCounts.housingQueue}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="افتح مكتب الزواج" data-tutorial-target="panel:palace-offices:use"
                  onClick={() => onOpenOffice('marriage')}
                  className="min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118] transition-colors"
                >
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Heart className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
                    <span>الزواج</span>
                  </span>
                  <span className="text-[#8A5F12] tabular-nums-latin">
                    {officeCounts.marriagesThisMonth}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="افتح مكتب الشرطة" data-tutorial-target="panel:palace-offices:use"
                  onClick={() => onOpenOffice('police')}
                  className="min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118] transition-colors"
                >
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    <Shield className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
                    <span>الشرطة</span>
                  </span>
                  <span className="text-[#14524A] tabular-nums-latin">
                    {officeCounts.policeTotal}
                  </span>
                </button>
                {onOpenBank && (
                  <button
                    type="button"
                    onClick={onOpenBank}
                    aria-label="قصر الشعب وبنك الشعب" data-tutorial-target="panel:bank-wages"
                    className="col-span-2 min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#FAF2DC] hover:bg-[#F2E5C4] border border-[#C9962E] text-xs font-extrabold text-[#2B2118] transition-colors"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Landmark className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
                      <span>قصر الشعب وبنك الشعب</span>
                    </span>
                    <span className="text-[#8A5F12] text-xs font-extrabold">
                      {state.bankLoans.some((l) => l.status === 'active') ? 'قرض قائم' : 'جاهز'}
                    </span>
                  </button>
                )}
                {onOpenAdvisor && (
                  <button
                    type="button"
                    onClick={() => onOpenAdvisor()}
                    className="col-span-2 min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-[#F2CA6B] shrink-0" />
                      <span>المستشار الملكي وسجل القرارات</span>
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin">
                      {unreadFaxes > 0 ? `${faxesCountAr(unreadFaxes)} بلا قراءة` : decisionsCountAr(state.decrees.length)}
                    </span>
                  </button>
                )}
              </div>
              {/* World-placement fix (2026-12-05): the designs store is
                  not a palace office any more — signpost its real home
                  so nobody hunts for it inside the palace. */}
              <p className="text-xs font-bold text-[#6F5C43] leading-relaxed">
                <span className="block">صندوق الماس وحزم المظهر له مبناه المستقل بجانب القصر.</span>
                <span className="block">اضغط عليه في العالم لتفتحه.</span>
              </p>
            </div>
          )}
        </div>

        {/* Prompt 6 Element 2.5: Salary Tax & Grant Policy (السياسة المالية للمرتبات) */}
        {onSetTaxPolicy && (
          <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-[#EFE3C5] pb-1.5">
              <div className="flex items-center gap-1.5 text-[#2B2118]">
                <Scale className="w-4 h-4 text-[#14524A] shrink-0" />
                <h4 className="text-xs font-extrabold">السياسة المالية للمرتبات</h4>
              </div>
              <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                {state.taxPolicy.mode === 'take'
                  ? `ضريبة مرتبات ${state.taxPolicy.percent}%`
                  : state.taxPolicy.mode === 'grant'
                    ? `منحة مرتبات ${state.taxPolicy.percent}%`
                    : 'بلا ضريبة مرتبات أو منحة'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'none' as const, label: 'بلا ضريبة مرتبات أو منحة' },
                  { id: 'grant' as const, label: 'منحة مرتبات' },
                  { id: 'take' as const, label: 'ضريبة مرتبات' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDraftTaxMode(opt.id);
                    if (opt.id === 'none') {
                      setDraftTaxPercent(0);
                    } else if (draftTaxPercent === 0) {
                      setDraftTaxPercent(10);
                    }
                  }}
                  aria-pressed={draftTaxMode === opt.id}
                  className={`min-h-11 py-1.5 px-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                    draftTaxMode === opt.id
                      ? 'bg-[#14524A] text-white border border-[#14524A]'
                      : 'bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-[#2B2118]'
                  }`}
                >
                  {draftTaxMode === opt.id ? '✓ ' : ''}{opt.label}
                </button>
              ))}
            </div>

            {draftTaxMode !== 'none' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#4F3F2B]">
                  <span>النسبة المئوية</span>
                  <span className="font-extrabold text-[#14524A] tabular-nums-latin">
                    {draftTaxPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={`نسبة ${draftTaxMode === 'grant' ? 'منحة' : 'ضريبة'} المرتبات`}
                  aria-valuetext={`${draftTaxPercent}%`}
                  min={TAX_POLICY_MIN_PERCENT}
                  max={TAX_POLICY_MAX_PERCENT}
                  step={TAX_POLICY_STEP}
                  value={draftTaxPercent}
                  onChange={(e) => setDraftTaxPercent(Number(e.target.value))}
                  className="w-full min-h-11 accent-[#14524A]"
                />
                <div className="flex items-center justify-between text-xs font-bold text-[#7C684C] tabular-nums-latin">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                </div>
              </div>
            )}

            <div className="p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#6F5C43] font-bold">الأثر المتوقع على الخزنة</span>
                <span
                  className={`font-extrabold tabular-nums-latin ${
                    previewTaxImpact > 0
                      ? 'text-[#2D6E3B]'
                      : previewTaxImpact < 0
                        ? 'text-[#A83629]'
                        : 'text-[#4F3F2B]'
                  }`}
                >
                  {previewTaxImpact > 0
                    ? `+${previewTaxImpact}`
                    : previewTaxImpact}{' '}
                  ذهب/شهر
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6F5C43] font-bold">أثر رضا الشعب</span>
                <span
                  className={`font-extrabold tabular-nums-latin ${
                    previewMoodDelta > 0
                      ? 'text-[#2D6E3B]'
                      : previewMoodDelta < 0
                        ? 'text-[#A83629]'
                        : 'text-[#4F3F2B]'
                  }`}
                >
                  {previewMoodDelta > 0
                    ? `+${previewMoodDelta}`
                    : previewMoodDelta}
                </span>
              </div>
              {/* V3.959: preview is the full gross percent — declare
                  its limits beside the number, not only below. */}
              {draftTaxMode === 'grant' && (
                <div className="text-xs font-bold text-[#6F5C43]">
                  قبل التناقص وسقف الخزنة.
                </div>
              )}
              {draftTaxMode === 'take' && (
                <div className="text-xs font-bold text-[#6F5C43]">
                  قبل أي تهرب، المحصّل بس يوصل.
                </div>
              )}
            </div>

            {/* V3.306: honest wage-tax limits — withholding happens
                before the wage reaches the citizen; the grant is
                treasury money and tapers away for the rich. */}
            <div className="text-xs font-bold text-[#6F5C43] leading-relaxed">
              <span className="block">ضريبة المرتبات تُخصم قبل وصول المرتب.</span>
              {/* V3.928: private-owner evasion exists only with the
                  optional politics substrate; withheld is not all
                  remitted then, and the monthly report hides it. */}
              <span className="block">اللي يوصل الخزنة هو المحصّل فعلًا.</span>
              <span className="block">تهرب صاحب المشروع مش دايمًا مفعّل.</span>
              <span className="block">بيظهر بس مع نظام سياسي اختياري.</span>
              <span className="block">وتقرير الشهر مش بيبينه كاملًا.</span>
              <span className="block">المنحة من الخزنة فوق المرتب.</span>
              <span className="block">بتقل كل ما المواطن اغتنى.</span>
              <span className="block">وبتقف عند الأغنياء تمامًا.</span>
              <span className="block">خزنة ناقصة: المنحة على قدها.</span>
            </div>

            <button
              type="button"
              disabled={!taxDirty}
              onClick={() =>
                onSetTaxPolicy(draftPolicy.mode, draftPolicy.percent)
              }
              className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#C9962E] hover:bg-[#D8A73F] disabled:opacity-45 text-[#2B2118] text-xs font-extrabold transition-colors"
            >
              اعتماد سياسة المرتبات
            </button>
          </div>
        )}

        {/* Element 5.2: Private Land Purchase Requests (طلبات شراء أراضٍ) */}
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#EFE3C5] pb-1.5">
            <div className="flex items-center gap-1.5 text-[#2B2118]">
              <MapPin className="w-4 h-4 text-[#C9962E] shrink-0" />
              <h4 className="text-xs font-extrabold">طلبات شراء أراضٍ</h4>
            </div>
            <span className="flex items-center gap-1">
              {/* V3.2111: title alone left the accessible
                  name a bare «؟»; aria-label carries the
                  same words like every sibling «؟». */}
              <button
                type="button"
                aria-label="ما هذه الطلبات؟"
                aria-expanded={businessReqHelpOpen}
                aria-controls="business-requests-help"
                onClick={() => setBusinessReqHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full bg-[#F8E7C1] border border-[#E2BA64] text-xs font-extrabold text-[#8A5F12] leading-none"
                title="ما هذه الطلبات؟"
              >
                ؟
              </button>
              <span className="px-1.5 py-0.5 rounded-md bg-[#F8E7C1] border border-[#E2BA64] text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                {state.landRequests.length}
              </span>
            </span>
          </div>

          {businessReqHelpOpen &&
            (() => {
              const card = CHAIN_INTRO_CARDS.find(
                (c) => c.id === 'business_requests'
              );
              if (!card) return null;
              return (
                <div id="business-requests-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1 text-xs">
                  <div className="font-extrabold text-[#8A6414]">
                    {card.titleAr}
                  </div>
                  <div>{card.benefitAr}</div>
                  <div>{card.helpAr}</div>
                </div>
              );
            })()}

          <div className="p-2.5 rounded-lg bg-white/50 border border-[#DFC996] space-y-1 text-xs">
            <div className="font-extrabold text-[#14524A]">{investmentView.titleAr}</div>
            {investmentView.linesAr.map((line) => (
              <div key={line} className="text-[#4F3F2B] font-bold">{line}</div>
            ))}
          </div>

          {state.landRequests.length === 0 ? (
            <p className="text-xs text-[#8A7759]">
              لا توجد طلبات شراء أراضٍ معلّقة حالياً.
            </p>
          ) : (
            <div className="space-y-2">
              {state.landRequests.map((req) => {
                const applicant = state.citizens.find(
                  (c) => c.id === req.citizenId
                );
                const targetCube = state.cubes[req.cubeId];
                const dist = targetCube
                  ? getManhattanDistanceToPalace(state.cubes, targetCube)
                  : 0;
                const jobLabel = landApplicantJobLabelAr(applicant, state.cubes, state.citizens, state.totalMonths);
                const row = investmentView.requests.find(
                  (r) => r.requestId === req.id
                )!;
                const qard = row.alternatives.find(
                  (a) => a.kind === 'qard_hasan'
                );
                const approveBlocked = row.financingGold > 0
                  ? !(qard?.eligible ?? false)
                  : row.approvalBlockersAr.length > 0;
                const qardBlockedLines = landRequestQardBlockedLinesAr({
                  financingGold: row.financingGold,
                  approvalBlockersAr: row.approvalBlockersAr,
                  qard: qard ?? null,
                });
                return (
                  <div
                    key={req.id}
                    className="p-2.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#2B2118] truncate">
                        {row.founderNameAr}
                        {applicant && (
                          <span className="font-bold text-[#6F5C43] tabular-nums-latin">
                            {' '}({yearsCountAr(ageYears(applicant, state.totalMonths))})
                          </span>
                        )}
                      </span>
                      <span className="font-extrabold text-[#8A5F12] shrink-0 tabular-nums-latin">
                        {req.price} ذهب
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#4F3F2B] space-y-0.5">
                      <div>
                        العمل: {jobLabel} · الثروة:{' '}
                        <span className="tabular-nums-latin">
                          {formatGoldAmountAr(
                            applicant ? purseExactGold(applicant) : 0
                          )}
                        </span>{' '}
                        · الذكاء:{' '}
                        <span className="tabular-nums-latin">
                          {applicant?.attrs.intelligence ?? 0}
                        </span>
                      </div>
                      <div>
                        المشروع:{' '}
                        <span className="text-[#14524A]">
                          {STRINGS.themes[req.businessThemeId].name}
                        </span>{' '}
                        · البُعد عن القصر:{' '}
                        <span className="tabular-nums-latin">{dist}</span>
                      </div>
                      {/* Chain Step 3, element 2: the request carries its
                          real signal sentence + its self-finance plan, so
                          the king decides on the cause, not on a name. */}
                      <div className="text-[#14524A] font-extrabold">
                        {req.reasonAr}
                      </div>
                      {/* V3.838: each purse/plan fact its own short line. */}
                      <div className="tabular-nums-latin">
                        {investmentRequestInspectorLinesAr({
                          purseGold: row.purseGold,
                          purseSilver: row.purseSilver,
                          landPriceGold: row.landPriceGold,
                          projectCostGold: row.projectCostGold,
                          crewNeeded: req.crewNeeded,
                        }).map((line) => (
                          <div key={line}>{line}</div>
                        ))}
                      </div>
                      <div className="text-[#8A5F12] font-extrabold tabular-nums-latin">
                        {row.financingGold > 0 && (
                          <>
                            <span className="block">عجزه الحي {row.financingGold} ذهب.</span>
                            <span className="block">القبول هنا قرض حسن فقط.</span>
                            <span className="block">باقي الصيغ من المستشار.</span>
                          </>
                        )}
                        {row.fundingLinesAr.map((line) => (
                          <span key={line} className="block">{line}</span>
                        ))}
                        <span className="block">إجمالي الخطة {row.planTotalGold} ذهب</span>
                        {/* V3.1036: plan total includes reserve +
                            working capital; financing never
                            covers them (deficit only). */}
                        <span className="block">الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل</span>
                      </div>
                      <div className="text-[#4F3F2B] font-bold tabular-nums-latin">
                        {row.linesAr.map((line) => (
                          <span key={line} className="block">{line}</span>
                        ))}
                      </div>
                      <div className="text-[#7C684C]">
                        <span className="block">القبول يحاول البناء فورًا ثم شهريًا.</span>
                        <span className="block">بعد 3 فشل تعود الأرض للتاج.</span>
                      </div>
                    </div>
                    {qardBlockedLines.map((line) => (
                      <p key={line} className="text-xs font-extrabold text-[#A83629]">
                        {line}
                      </p>
                    ))}
                    {onResolveLandRequest &&
                      (rejectReasonFor === req.id ? (
                        <div className="pt-1 space-y-1.5">
                          <div className="text-xs font-extrabold text-[#A83629]">
                            سبب الرفض — يُسجَّل على المواطن كما اخترته:
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {LAND_REJECTION_REASONS.map((reason) => (
                              <button
                                key={reason.id}
                                type="button"
                                onClick={() => {
                                  onResolveLandRequest(
                                    req.id,
                                    false,
                                    reason.id
                                  );
                                  setRejectReasonFor(null);
                                }}
                                className="min-h-11 px-2 rounded-lg border border-[#DFB9B3] bg-[#FBF0EE] hover:bg-[#F5DDD9] text-[#A83629] text-xs font-extrabold transition-colors"
                              >
                                {reason.labelAr}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setRejectReasonFor(null)}
                            className="w-full min-h-11 px-2 rounded-lg text-[#8A7759] hover:text-[#5C4B32] text-xs font-extrabold transition-colors"
                          >
                            تراجع
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            disabled={approveBlocked}
                            onClick={() => onResolveLandRequest(req.id, true)}
                            className="min-h-11 px-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-extrabold transition-colors"
                          >
                            {row.financingGold > 0
                              ? 'قبول بقرض حسن من الخزينة'
                              : 'قبول بتمويل ذاتي كامل'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectReasonFor(req.id)}
                            className="min-h-11 px-2 rounded-lg border border-[#DFB9B3] bg-[#FBF0EE] hover:bg-[#F5DDD9] text-[#A83629] text-xs font-extrabold transition-colors"
                          >
                            رفض
                          </button>
                        </div>
                      ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Element 4.3: Kingdom Treasury Section (خزينة المملكة) */}
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-[#EFE3C5] pb-2">
            <div className="flex items-center gap-1.5 text-[#2B2118]">
              <Landmark className="w-4 h-4 text-[#14524A] shrink-0" />
              <h4 className="text-xs font-extrabold">خزينة المملكة</h4>
            </div>
            <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
              يوم {monthStart}–{state.day}
            </span>
          </div>

          {/* Current-month IN / OUT / NET */}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="p-1.5 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
              <div className="text-xs font-bold text-[#6F5C43]">الوارد</div>
              <div className="text-xs font-extrabold text-[#2D6E3B] tabular-nums-latin">
                +{formatExactSilverAr(monthInSilver)}
              </div>
            </div>
            <div className="p-1.5 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
              <div className="text-xs font-bold text-[#6F5C43]">المنصرف</div>
              <div className="text-xs font-extrabold text-[#A83629] tabular-nums-latin">
                −{formatExactSilverAr(monthOutSilver)}
              </div>
            </div>
            <div className="p-1.5 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
              <div className="text-xs font-bold text-[#6F5C43]">الصافي</div>
              <div
                className={`text-xs font-extrabold tabular-nums-latin ${
                  monthNetSilver >= 0 ? 'text-[#2D6E3B]' : 'text-[#A83629]'
                }`}
              >
                {monthNetSilver >= 0 ? `+${formatExactSilverAr(monthNetSilver)}` : `−${formatExactSilverAr(monthNetSilver)}`}
              </div>
            </div>
          </div>

          {(memoDueSilver > 0 || memoTaxSilver > 0) && (
            <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
              تفسيري — لا حركة نقدية: مستحق رواتب {formatExactSilverAr(memoDueSilver)}
              {memoTaxSilver > 0 ? ` · ضريبة مرتبات محتجزة ${formatExactSilverAr(memoTaxSilver)}` : ''}
            </div>
          )}

          <ul className="space-y-1">
            {goldLedgerView.linesAr.map((line) => (
              <li key={line} className="text-xs font-bold leading-snug text-[#4F3F2B]">
                {line}
              </li>
            ))}
          </ul>

          {/* Last payroll, citizen wealth, inflation index */}
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43] font-bold">آخر رواتب</span>
              {state.lastPayroll ? (
                <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                  {workersCountAr(state.lastPayroll.workers)} ·{' '}
                  {fmtGoldSilver(state.lastPayroll.paid)}/
                  {fmtGoldSilver(state.lastPayroll.due)}
                </span>
              ) : (
                <span className="font-bold text-[#8A7759]">
                  لا توجد رواتب بعد
                </span>
              )}
            </div>

            {state.lastPayroll &&
              typeof state.lastPayroll.crewDue === 'number' && (
                <div className="p-2 rounded-lg bg-[#F7EED8] border border-[#E3D3AC] space-y-1">
                  <div className="font-extrabold text-[#4F3F2B]">
                    كشف آخر رواتب
                  </div>
                  <div className="tabular-nums-latin">
                    استحق العمال {fmtGoldSilver(state.lastPayroll.crewDue)}
                    {' · '}اتقبض فعلًا{' '}
                    {fmtGoldSilver(state.lastPayroll.crewPaid ?? 0)}
                    {(state.lastPayroll.unpaidDebt ?? 0) > 0
                      ? ` · صار دينًا على المملكة ${fmtGoldSilver(state.lastPayroll.unpaidDebt ?? 0)}`
                      : ' · لا دين متبقٍّ من هذه الرواتب'}
                  </div>
                  <div className="tabular-nums-latin">
                    الخزانة قبل الصرف{' '}
                    {fmtGoldSilver(state.lastPayroll.treasuryBefore ?? 0)}
                    {' · '}تغطية قصر الشعب{' '}
                    {fmtGoldSilver(state.lastPayroll.palaceCover ?? 0)}
                  </div>
                  {(state.lastPayroll.unpaidDebt ?? 0) > 0 &&
                    state.lastPayroll.palaceExhausted && (
                      <div className="font-bold text-[#8E2A1F]">
                        سبب النقص: الخزانة لم تكفِ، وما كانش عند<br />
                        قصر الشعب تغطية متبقية، فبقي الباقي دينًا يُسدَّد<br />
                        عند توفر المال.
                      </div>
                    )}
                  <div className="tabular-nums-latin">
                    دخل الشهر الماضي المقاس {fmtGoldSilver(measuredIncomeGold)}
                    {measuredIncomeGold < state.lastPayroll.crewDue
                      ? ' — أقل من مستحق العمال'
                      : ' — يغطي مستحق العمال'}
                  </div>
                </div>
              )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43] font-bold">
                متوسط ثروة المواطن
              </span>
              <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                {formatGoldAmountAr(avgCitizenWealth)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43] font-bold">
                إيراد غذاء وترفيه المواطنين الشهر الماضي
              </span>
              <span className="font-extrabold text-[#2D6E3B] tabular-nums-latin">
                {state.lastMonthStats.foodRevenue +
                  state.lastMonthStats.leisureRevenue}{' '}
                ذهب
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43] font-bold">
                ضريبة مشاريع محصّلة الشهر الماضي
              </span>
              <span className="font-extrabold text-[#2D6E3B] tabular-nums-latin">
                {fmtGoldSilver(state.lastMonthStats.businessTax)}
              </span>
            </div>

            {(state.lastMonthStats.projectTaxStatements?.length ?? 0) > 0 && (
              <div className="rounded-lg bg-[#FFF8E8] border border-[#EFE3C5] p-2 space-y-1 text-xs text-[#4F3F2B]">
                <div className="font-extrabold">كشف ضريبة المشاريع الخاصة الشهر الماضي</div>
                <div>
                  كل مشروع: 8 ذهب + 2 ذهب عن<br />
                  كل موظف فعلي، والخصم من
                  مال المالك فوق احتياطيه فقط.
                </div>
                {/* V3.306: why part was not collected — compliance
                    shortfall vs protected reserve, from the same
                    stored statement numbers. */}
                {taxCollectionView(
                  state.lastMonthStats.projectTaxStatements
                ).linesAr.map((line) => (
                  <div key={line} className="whitespace-pre-line">{line}</div>
                ))}
                {state.lastMonthStats.projectTaxStatements!.map((row) => (
                  <div
                    key={row.cubeId}
                    className="border-t border-[#EFE3C5] pt-1 tabular-nums-latin"
                  >
                    <span className="font-bold block">
                      {STRINGS.themes[row.themeId]?.name ?? 'مشروع خاص'}
                    </span>
                    <span className="block">موظفون {row.employees}</span>
                    <span className="block">المستحق {fmtGoldSilver(row.dueGold)}</span>
                    <span className="block">الامتثال {row.compliancePercent}%</span>
                    <span className="block">اتخصم فعلًا {fmtGoldSilver(row.collectedGold)}</span>
                    <span className="block">غير محصّل {fmtGoldSilver(row.uncollectedGold)}</span>
                    <span className="block">الاحتياطي المحمي {fmtGoldSilver(row.reserveGold)}</span>
                  </div>
                ))}
              </div>
            )}

            {(state.lastMonthStats.taxWithheld > 0 ||
              state.lastMonthStats.grantsPaid > 0) && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6F5C43] font-bold">
                  {state.lastMonthStats.taxWithheld > 0
                    ? 'ضرائب المرتبات (الشهر الماضي)'
                    : 'منح المرتبات (الشهر الماضي)'}
                </span>
                <span
                  className={`font-extrabold tabular-nums-latin ${
                    state.lastMonthStats.taxWithheld > 0
                      ? 'text-[#2D6E3B]'
                      : 'text-[#A83629]'
                  }`}
                >
                  {state.lastMonthStats.taxWithheld > 0
                    ? `+${fmtGoldSilver(state.lastMonthStats.taxWithheld)}`
                    : `-${fmtGoldSilver(state.lastMonthStats.grantsPaid)}`}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43] font-bold">الغلاء</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-extrabold tabular-nums-latin ${inflationTone}`}
              >
                <Gauge className="w-3 h-3" />
                <span>{pointsCountAr(state.inflationIndex)}</span>
              </span>
            </div>
          </div>

          {/* Red arrears warning: exact pool, gold + silver remainder */}
          {(state.arrears > 0 || (state.salarySystem?.unpaidSilver ?? 0) > 0) && (
            <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[#FBE2DF] border border-[#E5ABA3] text-xs font-extrabold text-[#8E2A1F]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                متأخرات رواتب مجمعة: {formatGoldAmountAr(
                  Math.max(0, Math.floor(state.arrears)) +
                  Math.min(99.5, Math.max(0, Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)) / 100
                )}
                <br />
                بتخصم من الرضا بالتدريج، وبتتسوى مع الرواتب
                <br />
                مش دين لكل عامل لوحده
              </span>
            </div>
          )}

          {/* Last 8 ledger rows */}
          <div className="pt-2 border-t border-[#EFE3C5] space-y-1">
            <div className="text-xs font-extrabold text-[#4F3F2B]">
              سجل الخزنة (آخر الحركات)
            </div>
            {recentLedger.length === 0 ? (
              <p className="text-xs text-[#8A7759]">
                لا توجد حركات مسجلة بعد.
              </p>
            ) : (
              <div className="space-y-1">
                {recentLedger.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-[#F7EED8] text-xs"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-bold text-[#7C684C] shrink-0 tabular-nums-latin">
                        {entry.day === 0 ? 'تأسيس' : `ي${entry.day}`}
                      </span>
                      <span className="font-bold text-[#2B2118] min-w-0 leading-snug break-words whitespace-pre-line">
                        {entry.labelAr}
                      </span>
                    </div>
                    <span
                      className={`font-extrabold shrink-0 tabular-nums-latin ${
                        entry.signedSilver > 0
                          ? 'text-[#2D6E3B]'
                          : entry.signedSilver < 0
                            ? 'text-[#A83629]'
                            : 'text-[#6F5C43]'
                      }`}
                    >
                      {entry.amountAr}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderKingdomSummary = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-[#E3D3AC] panel-sticky-header -mx-3 px-3 -mt-3 pt-3">
        <div className="flex items-center gap-1.5 text-[#2B2118]">
          <Users className="w-4 h-4 text-[#14524A]" />
          <h3 className="text-sm font-extrabold">
            {STRINGS.people.summaryTitle}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={STRINGS.modals.close}
          className="w-11 h-11 rounded-lg hover:bg-[#EFE2C2] text-[#4F3F2B] flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* V3.436 Instinct: crown opened summary with no offices —
          housing/labor unreachable. Same دواوين row as palace card. */}
      {onOpenOffice && (
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold text-[#4F3F2B]">دواوين قصر الشعب</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => onOpenOffice('labor')} className="min-h-11 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118]">مكتب العمل · {officeCounts.cvs}</button>
            <button type="button" onClick={() => onOpenOffice('housing')} className="min-h-11 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118]">مكتب الإسكان · {officeCounts.housingQueue}</button>
            <button type="button" onClick={() => onOpenOffice('marriage')} className="min-h-11 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118]">مكتب الزواج · {officeCounts.marriagesThisMonth}</button>
            <button type="button" onClick={() => onOpenOffice('police')} className="min-h-11 px-2 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-xs font-extrabold text-[#2B2118]">الشرطة · {officeCounts.policeTotal}</button>
          </div>
        </div>
      )}

      {/* Bourse tab — level 2 for players, open at any level for the
          developer (developer mode: every unlock gate reads open). */}
      {(playerLevelFromState(state) >= 2 || isDeveloper) && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFE2C2] border border-[#E3D3AC]">
          <button
            type="button"
            aria-pressed={activeTab === 'info'}
            onClick={() => onChangeTab('info')}
            className={`min-h-11 py-1 text-xs font-extrabold rounded-lg transition-colors border ${
              activeTab === 'info'
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'text-[#4F3F2B] hover:text-[#2B2118] border border-[#DFC996]'
            }`}
          >
            {activeTab === 'info' ? '✓ ' : ''}{STRINGS.inspector.tabInfo}
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'bourse'}
            onClick={() => onChangeTab('bourse')}
            className={`min-h-11 py-1 text-xs font-extrabold rounded-lg transition-colors flex items-center justify-center gap-1 border ${
              activeTab === 'bourse'
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'text-[#4F3F2B] hover:text-[#2B2118] border border-[#DFC996]'
            }`}
          >
            <Store className="min-h-11 w-3.5 h-3.5" />
            <span>{activeTab === 'bourse' ? '✓ ' : ''}{STRINGS.inspector.tabBourse}</span>
          </button>
        </div>
      )}

      {(playerLevelFromState(state) >= 2 || isDeveloper) && activeTab === 'bourse' ? (
        <BoursePanel
          state={state}
          compact
          isWorldBourse={isWorldBourse}
          worldBourseDay={worldBourseDay}
          worldBourseUsedToday={worldBourseUsedToday}
          onTrade={onTrade}
          onExecuteRemedy={onExecuteRemedy}
          isDeveloper={isDeveloper}
          developerMarketBlocked={developerMarketBlocked}
        />
      ) : (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#6F5C43]">
            <span className="tabular-nums-latin">
              {STRINGS.people.housingRatio(state.population, capacity)}
            </span>
            <span>
              {(() => {
                const counts = computeWorkerCounts(
                  state.cubes,
                  state.citizens,
                  state.population,
                  state.totalMonths
                );
                return `${countedVerbAr(counts.working, 'العامل المعيّن', 'العاملان المعيّنان', 'العمال المعيّنون')} ${workersCountAr(counts.working)} / المطلوب ${workersCountAr(counts.needed)}`;
              })()}
            </span>
          </div>

          <div className="flex items-center gap-1 text-xs font-bold text-[#6F5C43]">
            <Clock className="w-3 h-3 text-[#C9962E]" />
            <span>{STRINGS.people.dayRolloverHint(secondsLeftInDay)}</span>
          </div>

          {state.hungerFlag && (
            <div className="p-2 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] text-xs font-bold text-[#8E2A1F] flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{STRINGS.people.hungerWarning}</span>
            </div>
          )}

          {/* Main Satisfaction & Needs */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
            <MeterBar
              label={STRINGS.satisfactionLabel}
              value={state.satisfaction}
            />
            <div className="pt-1.5 border-t border-[#EFE3C5] space-y-1.5">
              <MeterBar
                label={STRINGS.people.needsFood}
                value={state.needs.food}
              />
              <MeterBar
                label={STRINGS.people.needsWater}
                value={state.needs.water}
              />
              <MeterBar
                label={STRINGS.people.needsHousing}
                value={state.needs.housing}
              />
              <MeterBar
                label={STRINGS.people.needsEntertainment}
                value={state.needs.entertainment}
              />
            </div>

            <div className="pt-1.5 border-t border-[#EFE3C5] space-y-1 text-xs text-[#6F5C43]">
              {[
                { active: ent.seaAdjacent, label: STRINGS.people.entertainmentSea },
                { active: ent.shopOrMarket, label: STRINGS.people.entertainmentShop },
                { active: ent.theater, label: STRINGS.people.entertainmentTheater },
                { active: ent.mosque, label: STRINGS.people.entertainmentMosque },
                { active: ent.foodVariety, label: STRINGS.people.entertainmentVariety },
                { active: ent.cafe, label: STRINGS.people.entertainmentCafe },
                { active: ent.restaurant, label: STRINGS.people.entertainmentRestaurant },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-1.5">
                  <Check
                    className={`w-3 h-3 shrink-0 ${
                      row.active ? 'text-[#3E9B4F]' : 'text-[#CBBBA0]'
                    }`}
                  />
                  <span className={row.active ? 'text-[#2B2118] font-bold' : ''}>
                    {row.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Reputation */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118]">
                <Star className="w-3.5 h-3.5 text-[#C9962E] fill-[#C9962E]" />
                <span>{STRINGS.reputationLabel}</span>
              </div>
              <span className="text-xs font-extrabold tabular-nums-latin text-[#2B2118]">
                {Math.round(state.reputation)} من 100
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${getBarColorClass(
                  state.reputation
                )}`}
                style={{ width: `${Math.round(state.reputation)}%` }}
              />
            </div>
            <p className="text-xs text-[#6F5C43]">
              {STRINGS.people.reputationHint}
            </p>
          </div>

          {state.satisfaction >= 60 ? (
            <p className="text-xs text-[#2D6E3B] font-bold leading-relaxed">
              {STRINGS.people.growthHintHigh}
            </p>
          ) : state.satisfaction < 35 ? (
            <p className="text-xs text-[#A83629] font-bold leading-relaxed">
              {STRINGS.people.growthHintLow}{' '}
              {playerLevelFromState(state) === 1 ? STRINGS.people.growthHintLevel1Floor : ''}
            </p>
          ) : null}

          {/* V5 Prompt 10 (E3) + V3.330: latest recorded population
              movement, named by cause and by its real month — causes
              are recorded under the month in progress, so the latest
              entry is usually THIS month, not last month. */}
          {state.populationLedger.length > 0 && (
            <p className="text-xs text-[#4F3F2B] font-bold leading-relaxed whitespace-pre-line">
              {formatPopulationCausesAr(
                state.populationLedger[state.populationLedger.length - 1]
              )}
              {'\n'}
              {populationLedgerMonthLabelAr(
                state.populationLedger[state.populationLedger.length - 1]
                  .month,
                state.totalMonths
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );

  const renderBody = () => {
    if (selectedCitizen) {
      return (
        <CitizenCard
          citizen={selectedCitizen}
          state={state}
          staffedSlots={staffing.staffedSlots}
          isFollowing={isFollowingCitizen}
          onToggleFollow={onToggleFollowCitizen}
          onClose={onClose}
          onSelectCitizen={onSelectCitizen}
        />
      );
    }

    if (selectedCube) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E3D3AC] panel-sticky-header -mx-3 px-3 -mt-3 pt-3">
            <div className="flex items-center gap-1.5 text-[#2B2118]">
              <MapPin className="w-4 h-4 text-[#14524A]" />
              <h3 className="text-sm font-extrabold">
                {STRINGS.inspector.cubeTitle(selectedCube.row, selectedCube.col)}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={STRINGS.modals.close}
              className="w-11 h-11 rounded-lg hover:bg-[#EFE2C2] text-[#4F3F2B] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* V3.324: one problem/cause/fix view above the cards. */}
          {alertsForCube(buildingAlerts, selectedCube.id).length > 0 && (() => {
            const view = buildingAlertProblemCauseFixView({
              alerts: buildingAlerts,
              selectedCubeId: selectedCube.id,
              alliedCount,
            });
            return (
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1">
                <div className="text-xs font-extrabold text-[#8A6414]">التنبيهات — مشكلة وسبب وطريق</div>
                {view.linesAr.map((line) => (
                  <p key={line} className="text-xs font-bold text-[#4F3F2B]">{line}</p>
                ))}
              </div>
            );
          })()}
          {/* V3.56: yellow "!" card — exactly what is wanted inside,
              derived live from state; solved = card gone. */}
          {/* V3.292: every simultaneous alert gets its own card. */}
          {alertsForCube(buildingAlerts, selectedCube.id).map((alert) => {
            const alertKey = `${alert.cubeId}:${alert.slot}:${alert.kind}`;
            const routesOpen = alertRoutesFor === alertKey;
            const runRoute = (route: AlertRoute) => {
              switch (route.id) {
                case 'go': onGoToAlertCube?.(alert.cubeId); break;
                case 'build':
                  if (route.resource) onBuildProducer?.(route.resource);
                  else if (route.themeId) onFixHint?.(route.themeId);
                  break;
                case 'house': onFixHint?.('house'); break;
                case 'bourse':
                  if (route.resource && route.quantity) {
                    onBuyMaterials?.({ [route.resource]: route.quantity });
                  } else onOpenBourse?.();
                  break;
                case 'request': setAlertRequestOpenFor((v) => v === alertKey ? null : alertKey); break;
                case 'advisor': onOpenAdvisor?.(); break;
                case 'embassy': onOpenAlliance?.(); break;
                case 'kingdom': onOpenGold?.(); break;
              }
            };
            const requestRoute = alertRoutes(alert, playerLevelFromState(state), isDeveloper).find((r) => r.id === 'request');
            return (
              <div key={alertKey} className="p-3 rounded-xl bg-[#FFF3D6] border-2 border-[#E8A33D] space-y-1">
                <button
                  type="button"
                  aria-expanded={routesOpen}
                  aria-controls={`alert-routes-${alert.cubeId}-${alert.slot}-${alert.kind}`}
                  aria-label={`${alert.titleAr} — اختر الطريق`}
                  onClick={() => { setAlertRoutesFor(routesOpen ? null : alertKey); setAlertRequestOpenFor(null); }}
                  className="w-full min-h-[44px] flex items-center gap-2 text-right active:scale-[0.99] transition-transform"
                >
                  <span className="w-8 h-8 rounded-full bg-[#E8A33D] border-2 border-[#2B2118] text-[#2B2118] font-black flex items-center justify-center shrink-0">!</span>
                  <span className="text-xs font-extrabold text-[#2B2118] flex-1">{alert.titleAr}</span>
                  <span className="text-xs font-extrabold text-[#14524A] shrink-0">{routesOpen ? 'إخفاء الطرق' : 'اضغط للطرق ▾'}</span>
                </button>
                <p className="text-xs font-bold text-[#4F3F2B] whitespace-pre-line">{alert.detailAr}</p>
                <p className="text-xs font-extrabold text-[#14524A] whitespace-pre-line">{alert.remedyAr}</p>
                {routesOpen && (
                  <div id={`alert-routes-${alert.cubeId}-${alert.slot}-${alert.kind}`} className="grid grid-cols-2 gap-1.5 pt-1">
                    {alertRoutes(alert, playerLevelFromState(state), isDeveloper).map((route) => (
                      <button
                        key={route.id}
                        type="button"
                        disabled={Boolean(route.lockedReasonAr)}
                        aria-expanded={route.id === 'request' ? alertRequestOpenFor === alertKey : undefined}
                        aria-controls={route.id === 'request' ? `alert-request-${alert.cubeId}-${alert.slot}-${alert.kind}` : undefined}
                        onClick={() => runRoute(route)}
                        className="min-h-[52px] rounded-xl border border-[#C9962E] bg-[#FDF8EC] hover:bg-[#F7EBD0] px-2 py-1.5 text-right active:scale-95 transition-transform disabled:opacity-50 disabled:active:scale-100"
                      >
                        <span className="block text-xs font-extrabold text-[#2B2118] leading-snug">{route.labelAr}</span>
                        <span className="block text-xs font-bold text-[#6F5C43] leading-snug whitespace-pre-line">{route.hintAr}</span>
                      </button>
                    ))}
                    {alertRequestOpenFor === alertKey && requestRoute?.resource && (
                      <div id={`alert-request-${alert.cubeId}-${alert.slot}-${alert.kind}`} className="col-span-2 grid grid-cols-2 gap-1.5">
                        <button type="button"
                          disabled={getStorageHeadroom(state.cubes, state.warehouse, requestRoute.resource!) < (requestRoute.quantity ?? 1)}
                          onClick={() => onPublishMaterialRequest?.('market', requestRoute.resource!, requestRoute.quantity ?? 1)}
                          className="min-h-[44px] rounded-xl bg-[#14524A] text-white text-xs font-extrabold active:scale-95 transition-transform disabled:opacity-45">
                          {getStorageHeadroom(state.cubes, state.warehouse, requestRoute.resource!) < (requestRoute.quantity ?? 1)
                            ? 'مساحة التخزين ما تكفيش'
                            : 'نشر طلب في السوق'}
                        </button>
                        <button type="button"
                          onClick={() => alliedCount > 0
                            ? onPublishMaterialRequest?.('alliance', requestRoute.resource!, requestRoute.quantity ?? 1)
                            : onOpenAlliance?.()}
                          className="min-h-[44px] rounded-xl border border-[#14524A] text-[#14524A] text-xs font-extrabold active:scale-95 transition-transform">
                          {alliedCount > 0 ? 'طلب من حليفك' : 'السفارات الثنائية'}
                        </button>
                        {alliedCount > 0 && (
                          <p className="col-span-2 text-xs font-bold text-[#6F5C43]">
                            طلب مسجل عندك — التنفيذ على الحليف، مش تسليم مضمون
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {(state.bridges ?? []).some((b) => b.row === selectedCube.row && b.col === selectedCube.col) && (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border-2 border-[#C9962E] space-y-2">
              <div className="text-sm font-extrabold text-[#2B2118]">كوبري — صف {selectedCube.row + 1}، عمود {selectedCube.col + 1}</div>
              <p className="text-xs font-bold text-[#6F5C43]">الناس بتعبر عليه، والمجاور مدمج معاه ككوبري واحد.<br />
هدمه بيقطع العبور من هنا.</p>
              <button type="button" onClick={() => onDemolishBridge?.(selectedCube.id)}
                className="min-h-11 w-full py-2 px-3 rounded-xl border border-[#DFB9B3] bg-[#FBF0EE] text-[#A83629] text-xs font-extrabold">
                اهدم الكوبري
              </button>
            </div>
          )}

          {selectedCube.owner === 'neutral' || selectedCube.owner === 'bank' ? (
            renderNeutralCube(selectedCube)
          ) : typeof selectedCube.privateOwnerId === 'number' ? (
            (() => {
              const owner = state.citizens.find(
                (c) => c.id === selectedCube.privateOwnerId
              );
              const intendedName = selectedCube.privateIntendedTheme
                ? STRINGS.themes[selectedCube.privateIntendedTheme].name
                : 'مشروع خاص';
              // Chain Step 3, element 2 (M4/M5): the books the king
              // reads — last completed month + the running month — and
              // the unpaid wages the closure sale must pay first.
              const lastBooks = selectedCube.privateBooksLastMonth;
              const runningBooks = selectedCube.privateBooks;
              const unpaidDebts = state.privateAds
                .filter((a) => a.cubeId === selectedCube.id)
                .reduce((sum, a) => sum + (a.unpaidWage ?? 0), 0);
              const ownershipCard = CHAIN_INTRO_CARDS.find(
                (c) => c.id === 'private_ownership'
              );
              return (
                <div className="space-y-2.5">
                  {/* Element 5.2 & H5: Private property banner — shows owner name, never owner wealth */}
                  <div className="p-2.5 rounded-xl bg-[#F8E7C1] border border-[#C9962E] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#6D4707]">
                        <Landmark className="w-3.5 h-3.5 shrink-0" />
                        <span>ملكية خاصة</span>
                      </span>
                      <span className="text-xs font-extrabold text-[#2B2118] truncate">
                        المالك: {owner?.name ?? 'مواطن'}
                      </span>
                    </div>
                    {!selectedCube.themeId &&
                      (selectedCube.privateIntendedTheme ? (
                        <div className="text-xs font-bold text-[#4F3F2B]">
                          المشروع المخطط: {intendedName} — يبدأ البناء في الشهر القادم
                          {(selectedCube.privateBuildRetries ?? 0) > 0 && (
                            <span className="text-[#8A5F12] tabular-nums-latin">
                              {' '}
                              (محاولة {selectedCube.privateBuildRetries}/3)
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-[#4F3F2B]">
                          مشروع مغلق — أُغلق هذا المشروع وبقيت الأرض
                          ملكًا لصاحبها
                          {lastBooks && (
                            <span>
                              {' '}
                              — صافي شهره الأخير:{' '}
                              <span className="tabular-nums-latin">
                                {privateBooksNet(lastBooks)}
                              </span>{' '}
                              ذهب
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                  {landCard(selectedCube)}

                  {/* «السوق يعضّ» 4-ب: the business's solvency state and
                      Cash Coverage Days, measured daily from its own
                      ledger by the solvency pass — the king reads the
                      business's health inside its own building. */}
                  {selectedCube.themeId && selectedCube.privateSolvency && (
                    <div
                      className={`p-2 rounded-xl border text-xs font-bold space-y-0.5 ${
                        selectedCube.privateSolvency.state === 'illiquid'
                          ? 'bg-[#FBE2DF] border-[#E5ABA3] text-[#A83629]'
                          : 'bg-[#EFF6E4] border-[#B9D29A] text-[#2F4420]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold">
                          {selectedCube.privateSolvency.state === 'illiquid'
                            ? 'حالة العمل: الفلوس ضيقة'
                            : 'حالة العمل: سليم دفتريًا'}
                        </span>
                        <span className="tabular-nums-latin">
                          تغطية النقد:{' '}
                          {daysCountAr(selectedCube.privateSolvency.cashCoverDays)}
                        </span>
                      </div>
                      <div className="tabular-nums-latin opacity-80">
                        صافي المركز (نقد + مخزون بسعر السوق − أجور متأخرة):{' '}
                        {selectedCube.privateSolvency.lastEquity} ذهب
                      </div>
                    </div>
                  )}

                  {selectedCube.themeId && (
                    <>
                      <SlotCard
                        cube={selectedCube}
                        allCubes={state.cubes}
                        gameState={state}
                        slot={0}
                        themeId={selectedCube.themeId}
                        progress={selectedCube.progress}
                        shortage={selectedCube.shortage}
                        isStaffed={staffing.staffedSlots.has(
                          makeSlotKey(selectedCube.id, 0)
                        )}
                        staffedSlots={staffing.staffedSlots}
                        onDemolish={() => onDemolishTheme(selectedCube.id, 0)}
                        onSetPastureAnimal={onSetPastureAnimal}
                        onFixHint={onFixHint}
                        onSelectCitizen={onSelectCitizen}
                        onExecuteRemedy={onExecuteRemedy}
                        onCancelShipment={onCancelShipment}
                        isDeveloper={isDeveloper}
                      />
                      {/* Chain Step 3, element 2 (M4/M5): the business's
                          profit books — the equation, audited: net =
                          sales − purchases − wages − upkeep. Every line
                          is a real cause, recorded when the money moved. */}
                      <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#6D4707]">
                            دفتر أرباح المشروع
                          </span>
                          <button
                            type="button"
                            aria-label="ما دفتر أرباح المشروع؟"
                            aria-expanded={privateBooksHelpOpen}
                            aria-controls="private-books-help"
                            onClick={() =>
                              setPrivateBooksHelpOpen((v) => !v)
                            }
                            className="w-11 h-11 rounded-full bg-[#F8E7C1] border border-[#C9962E] text-xs font-extrabold text-[#6D4707]"
                          >
                            ؟
                          </button>
                        </div>
                        {privateBooksHelpOpen && ownershipCard && (
                          <div id="private-books-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1 text-xs">
                            <div className="font-extrabold text-[#8A6414]">
                              {ownershipCard.titleAr}
                            </div>
                            <div>{ownershipCard.benefitAr}</div>
                            <div>{ownershipCard.helpAr}</div>
                          </div>
                        )}
                        {lastBooks && (
                          <div className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                            الشهر الماضي: مبيعات{' '}
                            <span className="tabular-nums-latin">
                              {lastBooks.sales}
                            </span>{' '}
                            − مشتريات{' '}
                            <span className="tabular-nums-latin">
                              {lastBooks.purchases}
                            </span>{' '}
                            − أجور{' '}
                            <span className="tabular-nums-latin">
                              {lastBooks.wages}
                            </span>{' '}
                            − صيانة{' '}
                            <span className="tabular-nums-latin">
                              {lastBooks.upkeep}
                            </span>{' '}
                            = صافي{' '}
                            <span className="tabular-nums-latin">
                              {privateBooksNet(lastBooks)}
                            </span>{' '}
                            ذهب
                          </div>
                        )}
                        {runningBooks &&
                          (runningBooks.sales > 0 ||
                            runningBooks.purchases > 0 ||
                            runningBooks.wages > 0 ||
                            runningBooks.upkeep > 0) && (
                            <div className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                              الشهر الجاري (حتى الآن): صافي{' '}
                              <span className="tabular-nums-latin">
                                {privateBooksNet(runningBooks)}
                              </span>{' '}
                              ذهب
                            </div>
                          )}
                        {unpaidDebts > 0 && (
                          <div className="text-xs font-extrabold text-[#8A2F2F]">
                            أجور متأخرة على المشروع:{' '}
                            <span className="tabular-nums-latin">
                              {unpaidDebts}
                            </span>{' '}
                            ذهب — تُسدَّد أولاً من أي تصفية
                          </div>
                        )}
                        {onClosePrivateProject && (
                          (state.assetShares ?? []).some(
                            (r) => r.cubeId === selectedCube.id
                          ) ? (
                            <div className="min-h-11 flex items-center justify-center rounded-lg bg-[#F3E2C0] border border-[#C9962E] text-xs font-extrabold text-[#6D4707]">
                              مشروع تركة ورثة — الإغلاق ممنوع
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onClosePrivateProject(selectedCube.id)
                              }
                              className="min-h-11 w-full py-1.5 rounded-lg bg-[#F3E2C0] border border-[#C9962E] text-xs font-extrabold text-[#6D4707]"
                            >
                              إغلاق بطلب المالك — البضاعة بالجملة والأجور أولاً
                            </button>
                          )
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })()
          ) : !selectedCube.themeId ? (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
              <div className="text-sm font-extrabold text-[#2B2118]">
                {STRINGS.inspector.ownedSand}
              </div>
              {selectedCube.isRocky && (
                <div className="flex items-center gap-1.5 p-2 rounded-lg bg-[#EFE4CC] border border-[#D4C29A] text-xs font-extrabold text-[#4F3F2B]">
                  <Mountain className="w-3.5 h-3.5 text-[#6F5C43] shrink-0" />
                  <span>{STRINGS.inspector.rockyBadge}</span>
                </div>
              )}
              <p className="text-xs text-[#6F5C43] leading-relaxed">
                {STRINGS.inspector.ownedSandHint}
              </p>
              {landCard(selectedCube)}
              {/* V3.293: level 1 sees the explanatory material card too. */}
              {(activeBuildTheme || inspectedShortTheme) && (
                <div className="pt-2 border-t border-[#EFE3C5] space-y-1.5">
                  <div className="text-xs font-extrabold text-[#2B2118]">
                    متطلبات بناء{' '}
                    {
                      STRINGS.themes[
                        (activeBuildTheme ?? inspectedShortTheme) as ThemeId
                      ].name
                    }
                  </div>
                  <MaterialRequirementsCard
                    themeId={
                      (activeBuildTheme ?? inspectedShortTheme) as ThemeId
                    }
                    level={mainObjectiveLevelFromState(state)}
                    isDeveloper={isDeveloper}
                    warehouse={state.warehouse}
                    gold={treasuryExactGold(state.gold, state.treasurySilver)}
                    prices={state.prices}
                    cubes={state.cubes}
                    citizens={state.citizens}
                    showActions
                    onBuyMaterials={onBuyMaterials}
                    onBuildProducer={onBuildProducer}
                    materialRequests={state.materialRequests}
                    alliedCount={alliedCount}
                    onPublishMaterialRequest={onPublishMaterialRequest}
                    onCancelMaterialRequest={onCancelMaterialRequest}
                    onOpenAlliance={onOpenAlliance}
                  />
                </div>
              )}
            </div>
          ) : selectedCube.themeId === 'diamond_shop' ? (
            // World-placement fix (2026-12-05): the Diamond & Designs
            // Store's own card — its overlay is the system home, this
            // card is the door (also reachable by tapping the building,
            // which opens the store directly).
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
              <div className="flex items-center gap-2 text-[#2B2118]">
                <div className="w-8 h-8 rounded-lg bg-[#14524A]/15 text-[#14524A] flex items-center justify-center shrink-0">
                  <Gem className="w-4 h-4" />
                </div>
                <div className="text-sm font-extrabold">
                  {STRINGS.themes.diamond_shop.name}
                </div>
              </div>
              <p className="text-xs text-[#6F5C43] leading-relaxed">
                {STRINGS.themes.diamond_shop.summary}
              </p>
              <button
                type="button"
                disabled={!onOpenDesignsStore}
                onClick={onOpenDesignsStore}
                className="min-h-11 w-full px-2.5 py-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
              >
                فتح صندوق الماس — حزم المظهر والتصاميم
              </button>
              <p className="text-xs font-bold text-[#8A5F12]">
                {STRINGS.inspector.palaceNonDemolishable}
              </p>
            </div>
          ) : selectedCube.themeId === 'signal_tower' ? (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
              <div className="text-sm font-extrabold text-[#2B2118]">
                {STRINGS.themes.signal_tower.name}
              </div>
              <p className="text-xs text-[#6F5C43] leading-relaxed">
                {STRINGS.themes.signal_tower.summary}
              </p>
              <p className="text-xs font-bold text-[#8A5F12]">
                {STRINGS.inspector.palaceNonDemolishable}
              </p>
            </div>
          ) : selectedCube.themeId === 'palace' ? (
            renderPalacePanel()
          ) : THEMES[selectedCube.themeId].footprint === 'full' ? (
            <SlotCard
              cube={selectedCube}
              allCubes={state.cubes}
              gameState={state}
              slot={0}
              themeId={selectedCube.themeId}
              progress={selectedCube.progress}
              shortage={selectedCube.shortage}
              isStaffed={staffing.staffedSlots.has(
                makeSlotKey(selectedCube.id, 0)
              )}
              staffedSlots={staffing.staffedSlots}
              onDemolish={() => onDemolishTheme(selectedCube.id, 0)}
              onSetPastureAnimal={onSetPastureAnimal}
              onFixHint={onFixHint}
              onSelectCitizen={onSelectCitizen}
              onExecuteRemedy={onExecuteRemedy}
              onCancelShipment={onCancelShipment}
              isDeveloper={isDeveloper}
            />
          ) : (
            <div className="space-y-2.5">
              <SlotCard
                cube={selectedCube}
                allCubes={state.cubes}
                gameState={state}
                slot={0}
                slotTitle={STRINGS.inspector.slotPrimary}
                themeId={selectedCube.themeId}
                progress={selectedCube.progress}
                shortage={selectedCube.shortage}
                isStaffed={staffing.staffedSlots.has(
                  makeSlotKey(selectedCube.id, 0)
                )}
                staffedSlots={staffing.staffedSlots}
                onDemolish={() => onDemolishTheme(selectedCube.id, 0)}
                onSetPastureAnimal={onSetPastureAnimal}
                onFixHint={onFixHint}
                onSelectCitizen={onSelectCitizen}
                onExecuteRemedy={onExecuteRemedy}
                onCancelShipment={onCancelShipment}
              />
              {selectedCube.secondThemeId ? (
                <SlotCard
                  cube={selectedCube}
                  allCubes={state.cubes}
                  gameState={state}
                  slot={1}
                  slotTitle={STRINGS.inspector.slotSecondary}
                  themeId={selectedCube.secondThemeId}
                  progress={selectedCube.secondProgress}
                  shortage={selectedCube.secondShortage}
                  isStaffed={staffing.staffedSlots.has(
                    makeSlotKey(selectedCube.id, 1)
                  )}
                  staffedSlots={staffing.staffedSlots}
                  onDemolish={() => onDemolishTheme(selectedCube.id, 1)}
                  onSetPastureAnimal={onSetPastureAnimal}
                  onFixHint={onFixHint}
                  onSelectCitizen={onSelectCitizen}
                  onExecuteRemedy={onExecuteRemedy}
                  onCancelShipment={onCancelShipment}
                />
              ) : (
                <div className="p-2.5 rounded-xl bg-[#F5EAD0] border border-dashed border-[#D3BE8F] space-y-2 text-xs font-bold text-[#6F5C43]">
                  <div>{STRINGS.inspector.emptyHalf}</div>
                  {(activeBuildTheme || inspectedShortTheme) && (
                      <MaterialRequirementsCard
                        themeId={
                          (activeBuildTheme ?? inspectedShortTheme) as ThemeId
                        }
                        level={mainObjectiveLevelFromState(state)}
                        isDeveloper={isDeveloper}
                        warehouse={state.warehouse}
                        gold={treasuryExactGold(state.gold, state.treasurySilver)}
                        prices={state.prices}
                        cubes={state.cubes}
                        citizens={state.citizens}
                        showActions
                        onBuyMaterials={onBuyMaterials}
                        onBuildProducer={onBuildProducer}
                        materialRequests={state.materialRequests}
                        alliedCount={alliedCount}
                        onPublishMaterialRequest={onPublishMaterialRequest}
                        onCancelMaterialRequest={onCancelMaterialRequest}
                        onOpenAlliance={onOpenAlliance}
                      />
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return renderKingdomSummary();
  };

  return (
    <aside
      id="palace-panel"
      data-palace-panel="true"
      aria-label={STRINGS.mobile.inspectorButton}
      className="panel-rise game-panel fixed bottom-[70px] inset-x-2 lg:inset-x-auto lg:bottom-3 lg:left-3 lg:w-[320px] max-h-[62dvh] max-sm:portrait:max-h-[min(62dvh,calc(100dvh-var(--scene-top,158px)-122px-70px))] lg:max-h-[calc(100dvh-140px)] z-30 flex flex-col overflow-hidden"
    >
      <div ref={inspectorScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-3">
        {renderBody()}
      </div>
    </aside>
  );
}
