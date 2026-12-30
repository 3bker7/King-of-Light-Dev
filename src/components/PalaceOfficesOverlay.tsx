import {
  adsCountAr, citizensCountAr, contractsCountAr, countedVerbAr,
  deceasedCountAr, gravesCountAr, gravesObjectCountAr, guardsCountAr,
  monthsCountAr,
  plotsCountAr,
  othersCountAr, pagesObjectCountAr, recordsCountAr, requestsCountAr,
  seekersCountAr,
  seatsCountAr, singlesCountAr,
  sonsCountAr, timesObjectCountAr, vacantSeatsCountAr, visitsCountAr,
  waitersCountAr, workersCountAr, yearsCountAr,
} from '../game/countNounAr';
import {
  Backpack,
  BookOpen,
  Briefcase,
  FileText,
  Hammer,
  Heart,
  HelpCircle,
  Home,
  Plane,
  Scale,
  ScrollText,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SharesPanel } from './SharesPanel';
import {
  PEOPLE_FILTERS_AR, citizenHousingLabelAr, peopleHouseView, type PeopleFilter,
} from '../game/houses';
import { ADULT_AGE_YEARS, ageYears } from '../game/citizens';
import { CHAIN_INTRO_CARDS } from '../game/chains';
import { kingsCoinFundingView, kingsCoinLines } from '../game/kingsCoin';
import { ministerStatusView } from '../game/minister';
import {
  formatEstateDistributionAr,
  formatSilverAmountAr,
  getCemeteryStats,
} from '../game/inheritance';
import { housingCapacityView } from '../game/housingOffice';
import { jobsSkillUnemploymentView } from '../game/laborOffice';
import { flooredWage } from '../game/payroll';
import { wageMarketLines } from '../game/wagePressure';
import { formatGoldAmountAr, treasuryExactGold } from '../game/silver';
import { marriageFormationView } from '../game/marriageOffice';
import {
  DEATH_CAUSE_LABELS_AR,
  DEPARTURE_REASON_LABELS_AR,
  ETERNAL_RECORD_EMPTY_AR,
  formatEstateHeldLineAr,
  formatGameMonthAr,
  getVisibleDepartureRecord,
  getVisibleEternalRecord,
  MAX_ETERNAL_DISPLAY_ROWS,
  resolveDeceasedFamilyForCitizen,
} from '../game/mortality';
import { CLASS_LABELS_AR, classJourneyLinesAr } from '../game/classes';
import { recordedOriginLineAr } from '../game/citizenOrigin';
import { opinionBandAr, TRAIT_LABELS_AR } from '../game/personality';
import { STRINGS } from '../game/strings';
import {
  getPackagePriceLabelAr,
  getVariantDisplayName,
  GROUND_SKIN_NAMES_AR,
  isPackageOwned,
  PACKAGE_COVERED_THEMES,
  PACKAGE_IDS,
  POSSESSIONS_INTRO_CARD,
  resolveBuildingPackage,
  THEME_PACKAGES,
  type AdvisorIntroCard,
  type PackageId,
} from '../game/themePackages';
import type {
  CitizenAttrKey,
  DeceasedRecord,
  GameState,
  PalaceOfficeTab,
  PoliceRecordKind,
  ThemeId,
} from '../game/types';
import { pickVisaApplicants, visaApplicantFaceAr, VISA_FEE_GOLD } from '../game/visas';
import { countWorkingPalaceGuards } from '../game/workerCounts';
import type { WorldKingdom, WorldPos } from '../net/worldTypes';

// The tab union lives in ../game/types (the game layer names office tabs
// in AdvisorAction); re-exported here so existing import sites keep working.
export type { PalaceOfficeTab } from '../game/types';

interface PalaceOfficesOverlayProps {
  state: GameState;
  activeTab: PalaceOfficeTab;
  onChangeTab: (tab: PalaceOfficeTab) => void;
  onBuildHouseFromFax: () => void;
  onClose: () => void;
  isOnlineWorld?: boolean;
  myUid?: string | null;
  myWorldPos?: WorldPos | null;
  worldKingdoms?: WorldKingdom[];
  onToggleBorderOpen?: (open: boolean) => void;
  // Graphics Round 2/3: theme-package selection + store (presentation only)
  onApplyPackage?: (packageId: PackageId) => void;
  onSetBuildingVariant?: (themeId: ThemeId, packageId: PackageId) => void;
  onClaimPackage?: (packageId: PackageId) => void;
  // Chain Step 3, element 9: share-trading panel actions (B29 ledger).
  onCreateShareOffer?: (
    sellerId: number,
    cubeId: number,
    num: number,
    den: number,
    priceSilver: number
  ) => void;
  onAcceptShareOffer?: (offerId: number, buyerId: number) => void;
  onCancelShareOffer?: (offerId: number, byCitizenId: number) => void;
  /**
   * World-placement fix (2026-12-05): «ممتلكاتي» still points at the
   * store for unowned packages — but the store now opens as its own
   * overlay from its own building, so this callback leaves the palace
   * offices and opens DesignsStoreOverlay instead of switching tabs.
   */
  onOpenDesignsStore?: () => void;
}

const ATTR_LABELS_AR: Record<CitizenAttrKey, string> = {
  physical: 'القوة البدنية',
  professional: 'المهارة المهنية',
  social: 'الاجتماعية',
  health: 'الصحة',
  intelligence: 'الذكاء',
};

const POLICE_KIND_LABELS: Record<PoliceRecordKind, { label: string; cls: string }> = {
  birth: {
    label: 'ولادة',
    cls: 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]',
  },
  marriage: {
    label: 'زواج',
    cls: 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]',
  },
  housing: {
    label: 'إسكان',
    cls: 'bg-[#E0EFEF] border-[#8EC5C0] text-[#14524A]',
  },
  dissolution: {
    label: 'انفصال',
    cls: 'bg-[#FBE2DF] border-[#E5ABA3] text-[#A83629]',
  },
  land_sale: {
    label: 'بيع أرض لمواطن',
    cls: 'bg-[#FBF0D2] border-[#C9962E] text-[#7D530D]',
  },
  death: {
    label: 'وفاة',
    cls: 'bg-[#ECE7DD] border-[#B9AE9A] text-[#4F4336]',
  },
};

// Houses unification: no silent citizen cut — search/filter/pagination.
const PEOPLE_PAGE_SIZE = 20;

const POSSESSIONS_INTRO_SEEN_KEY = 'noor-possessions-intro-seen-v1';

/**
 * B9 advisor intro block (Round 2 pattern): opens on first visit, «فهمت»
 * records it in localStorage, and the ؟ button replays it on demand.
 */
export function IntroCardBlock({
  card,
  seenKey,
  replayLabel,
  cardEndClass = 'end-0',
  cardLandscapeClass = 'max-lg:landscape:max-h-[min(78dvh,calc(100dvh-236px))] max-lg:landscape:overflow-y-auto max-lg:landscape:overscroll-contain',
}: {
  card: AdvisorIntroCard;
  seenKey: string;
  replayLabel: string;
  /** V3.2407: landscape placement classes. Default is the
   * V3.2406 cap+scroll, right for the diamond card in the
   * store hero (card top 76 rel panel). «ممتلكاتي» sits inside
   * the scroll body (card top 203 rel panel, panel cap 238):
   * the cap box showed a 35px sliver, so it passes a landscape
   * bottom sheet instead. Literal strings only. */
  cardLandscapeClass?: string;
  /** V3.2405: card inline-end anchor class. Default end-0 suits
   * anchors at the panel's inline-end edge (possessions). The
   * diamond box passes end-[-50px]: its ؟ anchor sits 50px
   * (close X 44 + gap 6) from that edge, so end-0 clipped the
   * card 32px at 360 / 26px at 390 portrait. Literal class
   * strings only, so Tailwind generates them. */
  cardEndClass?: string;
}) {
  const [introOpen, setIntroOpen] = useState(false);
  const helpId = `intro-help-${seenKey}`;

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(seenKey)) {
        setIntroOpen(true);
      }
    } catch {
      setIntroOpen(true);
    }
  }, [seenKey]);

  const dismissIntro = () => {
    setIntroOpen(false);
    try {
      window.localStorage.setItem(seenKey, '1');
    } catch {
      // Storage unavailable — the card simply replays next visit.
    }
  };

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={() => setIntroOpen(true)}
        aria-label={replayLabel}
        aria-expanded={introOpen}
        aria-controls={helpId}
        className="w-11 h-11 rounded-full bg-[#EFE2C2] hover:bg-[#E5D3A8] border border-[#DFC996] text-[#8A5F12] flex items-center justify-center transition-colors shrink-0"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {/* V3.2406: landscape cap+scroll — panel cap is
          100dvh-152, card top sits 76px into it, so the
          box gets 100dvh-236 (154 at 844x390) and فهمت
          is reached by scrolling inside the card instead
          of being clipped 175px below the panel.
          V3.2407: in-body anchors override via
          cardLandscapeClass (bottom sheet). */}
      {introOpen && (
        <div id={helpId} className={`absolute top-[calc(100%+6px)] ${cardEndClass} z-20 w-[min(320px,80vw)] p-3 rounded-xl bg-[#14524A] text-white space-y-1.5 shadow-2xl ${cardLandscapeClass}`}>
          <div className="text-[12px] font-extrabold">
            المستشار: {card.titleAr}
          </div>
          <p className="leading-relaxed whitespace-pre-line">{card.benefitAr}</p>
          <p className="leading-relaxed text-white/85 whitespace-pre-line">{card.helpAr}</p>
          <button
            type="button"
            onClick={dismissIntro}
            className="min-h-11 px-3 py-1.5 rounded-lg bg-[#C9962E] hover:bg-[#B5851F] text-white text-xs font-extrabold transition-colors"
          >
            فهمت
          </button>
        </div>
      )}
    </span>
  );
}

/**
 * World-placement fix (2026-12-05): the Skins Store no longer lives
 * here. «صندوق الماس» — the designs system — moved to its own building
 * beside the palace and its own overlay (DesignsStoreOverlay.tsx),
 * opened by tapping that building. The palace offices keep the royal
 * diwans and «ممتلكاتي»; the store is not a palace office any more.
 */

/**
 * Graphics Round 3 — «ممتلكاتي» (My Possessions). The player's categorized
 * inventory: the kingdom's REAL resources (read from state, display only)
 * and the skins he owns. Activation lives here: apply an owned package to
 * the whole kingdom, swap a building among owned packages, or revert to
 * the free base package. Unowned pieces cannot be activated from here.
 */
function PossessionsPanel({
  state,
  onApplyPackage,
  onSetBuildingVariant,
  onGoToStore,
}: {
  state: GameState;
  onApplyPackage?: (packageId: PackageId) => void;
  onSetBuildingVariant?: (themeId: ThemeId, packageId: PackageId) => void;
  onGoToStore?: () => void;
}) {
  const selection = state.visualSelection;
  const ownedIds = PACKAGE_IDS.filter((pid) => isPackageOwned(selection, pid));
  const unownedIds = PACKAGE_IDS.filter((pid) => !isPackageOwned(selection, pid));
  const isBaseClean =
    selection.packageId === 'base' &&
    Object.keys(selection.overrides).length === 0;

  const resourceRows = useMemo(() => {
    const names = STRINGS.resources as Record<string, string>;
    return Object.entries(state.warehouse)
      .filter(([, amount]) => typeof amount === 'number' && amount > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([key, amount]) => ({
        key,
        name: names[key] ?? key,
        amount: Math.floor(amount),
      }));
  }, [state.warehouse]);

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="font-extrabold text-[#2B2118]">ممتلكاتي</span>
        <IntroCardBlock
          card={POSSESSIONS_INTRO_CARD}
          seenKey={POSSESSIONS_INTRO_SEEN_KEY}
          replayLabel="ما هي ممتلكاتي؟"
          cardLandscapeClass="max-lg:landscape:!fixed max-lg:landscape:!top-auto max-lg:landscape:!bottom-3 max-lg:landscape:!end-3 max-lg:landscape:max-h-[min(78dvh,calc(100dvh-24px))] max-lg:landscape:overflow-y-auto max-lg:landscape:overscroll-contain"
        />
      </div>

      {/* الموارد — the kingdom's real resources, display only */}
      <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
        <div className="font-extrabold text-[#2B2118]">الموارد</div>
        <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-[#F8EED6] border border-[#E3D3AC]">
          <span className="text-xs font-bold text-[#2B2118]">الذهب</span>
          <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
            {formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))}
          </span>
        </div>
        {resourceRows.length === 0 ? (
          <p className="text-xs font-bold text-[#6F5C43]">
            مخزن المملكة فارغ حاليًا.
          </p>
        ) : (
          resourceRows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between px-2 py-1 rounded-lg bg-[#F8EED6] border border-[#E3D3AC]"
            >
              <span className="text-xs font-bold text-[#2B2118]">
                {row.name}
              </span>
              <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                {row.amount}
              </span>
            </div>
          ))
        )}
      </div>

      {/* حزم المظهر — owned packages: activate / swap / revert */}
      <div className="space-y-1.5">
        <div className="font-extrabold text-[#2B2118]">حزم المظهر التي أملكها</div>
        {ownedIds.map((pkgId) => {
          const pkg = THEME_PACKAGES[pkgId];
          const isKingdomPackage = selection.packageId === pkgId;
          const fullyApplied =
            isKingdomPackage && Object.keys(selection.overrides).length === 0;
          return (
            <div
              key={pkgId}
              className={`p-2.5 rounded-xl border space-y-1.5 ${
                isKingdomPackage
                  ? 'bg-[#FDF8EC] border-[#C9962E]'
                  : 'bg-[#FDF8EC] border-[#E3D3AC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#2B2118]">{pkg.nameAr}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#E0EFEF] border border-[#8EC5C0] text-[#14524A] text-xs font-extrabold">
                  {fullyApplied
                    ? 'مفعّلة كاملة'
                    : isKingdomPackage
                      ? 'مفعّلة مع تبديلات'
                      : 'مملوكة'}
                </span>
              </div>
              <p className="text-xs font-bold text-[#6F5C43]">
                أرضية: {GROUND_SKIN_NAMES_AR[pkg.groundSkinId]}
              </p>
              {pkgId === 'pharaonic' && (
                <p className="text-xs font-bold text-[#6F5C43] leading-relaxed">
                  <span className="block">بتغيّر خمسة مباني بس.</span>
                  <span className="block">باقي المباني على تصميمها الأساسي.</span>
                </p>
              )}
              <button
                type="button"
                disabled={fullyApplied || !onApplyPackage}
                onClick={() => onApplyPackage?.(pkgId)}
                className={`min-h-11 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                  fullyApplied
                    ? 'bg-[#EFE2C2] text-[#8A5F12] cursor-default'
                    : 'bg-[#14524A] hover:bg-[#1B685E] text-white'
                }`}
              >
                {fullyApplied
                  ? 'مُطبّقة كاملة الآن'
                  : isKingdomPackage
                    ? 'إعادة تطبيق الحزمة كاملة'
                    : 'تفعيل الحزمة كاملة'}
              </button>
            </div>
          );
        })}

        {/* Per-building swaps — owned packages only */}
        <div className="font-extrabold text-[#2B2118]">تبديل مبنى واحد</div>
        {PACKAGE_COVERED_THEMES.map((themeId) => {
          const current = resolveBuildingPackage(selection, themeId);
          const swappable = ownedIds.filter(
            (pid) => THEME_PACKAGES[pid].variants[themeId]
          );
          return (
            <div
              key={themeId}
              className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5"
            >
              <div className="font-extrabold text-[#2B2118]">
                {getVariantDisplayName(selection, themeId)}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {swappable.map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    disabled={pid === current || !onSetBuildingVariant}
                    onClick={() => onSetBuildingVariant?.(themeId, pid)}
                    className={`min-h-11 px-2 py-1 rounded-lg text-xs font-extrabold transition-colors ${
                      pid === current
                        ? 'bg-[#EFE2C2] text-[#8A5F12] cursor-default'
                        : 'bg-[#14524A] hover:bg-[#1B685E] text-white'
                    }`}
                  >
                    {pid === current ? 'الحالية: ' : 'تبديل إلى: '}
                    {THEME_PACKAGES[pid].nameAr}
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        {/* Revert to the free base package */}
        <button
          type="button"
          disabled={isBaseClean || !onApplyPackage}
          onClick={() => onApplyPackage?.('base')}
          className={`min-h-11 w-full px-2.5 py-2 rounded-lg text-xs font-extrabold transition-colors ${
            isBaseClean
              ? 'bg-[#EFE2C2] text-[#8A5F12] cursor-default'
              : 'bg-[#14524A] hover:bg-[#1B685E] text-white'
          }`}
        >
          {isBaseClean
            ? 'أنت على الحزمة الأساسية المجانية الآن'
            : 'الرجوع للحزمة الأساسية المجانية'}
        </button>

        {/* Unowned — not activatable here; the store is their home */}
        {unownedIds.map((pkgId) => (
          <div
            key={pkgId}
            className="p-2.5 rounded-xl bg-[#F5EFE0] border border-[#D8CBA8] space-y-1.5 opacity-80"
          >
            <div className="font-extrabold text-[#6F5C43]">
              {THEME_PACKAGES[pkgId].nameAr} — لا تملكها بعد
            </div>
            <button
              type="button"
              disabled={!onGoToStore}
              onClick={onGoToStore}
              className="min-h-11 px-2.5 py-1.5 rounded-lg bg-[#C9962E] hover:bg-[#B5851F] text-white text-xs font-extrabold transition-colors"
            >
              الحصول عليها من صندوق الماس بجانب القصر —{' '}
              {getPackagePriceLabelAr(THEME_PACKAGES[pkgId])}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

export function PalaceOfficesOverlay({
  state,
  activeTab,
  onChangeTab,
  onBuildHouseFromFax,
  onClose,
  isOnlineWorld = false,
  myUid = null,
  myWorldPos = null,
  worldKingdoms = [],
  onToggleBorderOpen,
  onApplyPackage,
  onSetBuildingVariant,
  onClaimPackage,
  onCreateShareOffer,
  onAcceptShareOffer,
  onCancelShareOffer,
  onOpenDesignsStore,
}: PalaceOfficesOverlayProps) {
  // V3.2413: all nine tabs share one scroll body; a direct tab switch
  // kept the previous tab's scrollTop, so the new tab opened mid-list
  // with its head scrolled away (V3.2410/V3.2411 family). Reset before
  // paint on tab change; scrolling inside a tab is untouched.
  const palaceScrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (palaceScrollRef.current) {
      palaceScrollRef.current.scrollTop = 0;
    }
  }, [activeTab]);
  // V3.2423: search presses land directly on late tabs
  // (citizens/eternal/shares/possessions); the nine-tab strip is
  // overflow-x-auto and started at its head, so the active tab
  // sat off-strip (390 panel 366, late starts >=378) and the
  // player saw a body whose tab was invisible. Reveal the active
  // tab before paint on every tab change; nearest-inline leaves
  // already-visible tabs unmoved.
  const palaceTabStripRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    palaceTabStripRef.current
      ?.querySelector(`[data-palace-tab="${activeTab}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab]);
  const {
    citizens,
    totalMonths,
    policeRecords,
    officeFaxes,
    eternalRecord,
    departureRecord,
  } = state;

  const citizenById = useMemo(() => {
    const map = new Map<number, (typeof citizens)[number]>();
    for (const c of citizens) map.set(c.id, c);
    return map;
  }, [citizens]);

  const eternalById = useMemo(() => {
    const map = new Map<number, DeceasedRecord>();
    for (const rec of eternalRecord) map.set(rec.citizenId, rec);
    return map;
  }, [eternalRecord]);

  // V5 Prompt 11: settled estates + cemetery truth for the eternal tab.
  const [inheritanceHelpOpen, setInheritanceHelpOpen] = useState(false);
  const [cemeteryHelpOpen, setCemeteryHelpOpen] = useState(false);
  const [wageHelpOpen, setWageHelpOpen] = useState(false);
  // Mega-audit Tier 1 (V6): which eternal record's «life book» is open.
  const [lifeBookFor, setLifeBookFor] = useState<number | null>(null);
  const [kingsCoinHelpOpen, setKingsCoinHelpOpen] = useState(false);
  const kingsCoinCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'kings_coin');
  const inheritanceCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'inheritance');
  const cemeteryCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'cemetery');
  const wageMarketCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'wage_market');
  const estatesByCitizen = useMemo(() => {
    const map = new Map<number, (typeof state.estates)[number]>();
    for (const e of state.estates) map.set(e.citizenId, e);
    return map;
  }, [state.estates]);
  const gravesByCitizen = useMemo(() => {
    const map = new Map<number, (typeof state.cemetery.graves)[number]>();
    for (const g of state.cemetery.graves) map.set(g.citizenId, g);
    return map;
  }, [state.cemetery]);
  const cemeteryStats = useMemo(
    () => getCemeteryStats(state.cemetery, state.cubes),
    [state.cemetery, state.cubes]
  );
  const heirNameOf = (id: number): string | null =>
    citizenById.get(id)?.name ?? eternalById.get(id)?.name ?? null;

  const visibleEternal = useMemo(
    () => getVisibleEternalRecord(eternalRecord, MAX_ETERNAL_DISPLAY_ROWS),
    [eternalRecord]
  );
  const remainingEternalCount = Math.max(
    0,
    eternalRecord.length - MAX_ETERNAL_DISPLAY_ROWS
  );
  // First-session fix S3: the departed get their visible book too —
  // same display discipline as the eternal record above.
  const visibleDepartures = useMemo(
    () => getVisibleDepartureRecord(departureRecord, MAX_ETERNAL_DISPLAY_ROWS),
    [departureRecord]
  );
  const remainingDepartureCount = Math.max(
    0,
    departureRecord.length - MAX_ETERNAL_DISPLAY_ROWS
  );


  // Mizan م4: the labour market's wage lines — one per profession
  // with a standing building, priced through the same flooredWage
  // the settlement pays, with the real counts that moved it.
  const wageLines = useMemo(
    () =>
      wageMarketLines(
        citizens,
        state.cubes,
        totalMonths,
        state.wagePressure.factors
      ),
    [citizens, state.cubes, totalMonths, state.wagePressure]
  );

  // V3.315: one honest jobs view — seat, skill and unemployment
  // from the same counts matching grants; the CV list and the
  // by-workplace roster below read it too.
  const jobsView = useMemo(
    () =>
      jobsSkillUnemploymentView(
        citizens,
        state.cubes,
        state.population,
        totalMonths
      ),
    [citizens, state.cubes, state.population, totalMonths]
  );
  const activeCvs = jobsView.cvs;
  const workerCounts = jobsView.counts;
  const holdersByTheme = workerCounts.workingByTheme;

  const housingView = useMemo(
    () => housingCapacityView(citizens, state.cubes, totalMonths),
    [citizens, totalMonths, state.cubes]
  );
  const housingQueue = housingView.queue;

  const latestHousingFax = useMemo(() => {
    for (let i = officeFaxes.length - 1; i >= 0; i--) {
      if (officeFaxes[i].office === 'housing') return officeFaxes[i];
    }
    return null;
  }, [officeFaxes]);

  const thisMonthMarriages = useMemo(
    () =>
      policeRecords
        .filter((r) => r.kind === 'marriage' && r.month === totalMonths)
        .reverse(),
    [policeRecords, totalMonths]
  );

  const marriageView = useMemo(
    () => marriageFormationView(citizens, totalMonths, state.cubes),
    [citizens, totalMonths, state.cubes]
  );

  const latestPoliceRecords = useMemo(
    () => policeRecords.slice(-20).reverse(),
    [policeRecords]
  );

  const [peopleQuery, setPeopleQuery] = useState('');
  const [peopleFilter, setPeopleFilter] = useState<PeopleFilter>('all');
  const [peoplePage, setPeoplePage] = useState(0);
  const peopleHouse = useMemo(
    () => peopleHouseView(citizens, state.cubes, {
      query: peopleQuery, filter: peopleFilter, page: peoplePage,
      pageSize: PEOPLE_PAGE_SIZE, totalMonths,
    }),
    [citizens, state.cubes, peopleQuery, peopleFilter, peoplePage, totalMonths]
  );
  // V3.2420: prev/next sit at the bottom of a 20-row page in the
  // shared scroll body; the V3.2413 tab reset never fired on page
  // change, so the new page inherited the bottom offset and its
  // first rows opened scrolled away. Reset before paint on page
  // change (search/filter reset page to 0, so they top too).
  useLayoutEffect(() => {
    if (palaceScrollRef.current) {
      palaceScrollRef.current.scrollTop = 0;
    }
  }, [peoplePage]);

  const visaApplicants = useMemo(() => {
    if (!isOnlineWorld) return [];
    return pickVisaApplicants(
      state,
      worldKingdoms,
      myWorldPos ?? { wx: 0, wy: 0 },
      myUid
    );
  }, [isOnlineWorld, myUid, myWorldPos, state, worldKingdoms]);

  const visaHistory = useMemo(
    () => (state.visaHistory ?? []).slice(-20).reverse(),
    [state.visaHistory]
  );

  const tabs: Array<{
    id: PalaceOfficeTab;
    label: string;
    icon: typeof Briefcase;
  }> = [
    { id: 'labor', label: 'العمل', icon: Briefcase },
    { id: 'housing', label: 'الإسكان', icon: Home },
    { id: 'marriage', label: 'الزواج', icon: Heart },
    { id: 'police', label: 'الشرطة', icon: Shield },
    { id: 'travel', label: 'مكتب السفر', icon: Plane },
    { id: 'citizens', label: 'سجل المواطنين', icon: Users },
    { id: 'eternal', label: 'السجل الأبدي', icon: BookOpen },
    { id: 'shares', label: 'سجل الأنصبة', icon: Scale },
    { id: 'possessions', label: 'ممتلكاتي', icon: Backpack },
  ];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 bg-black/50"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="دواوين المملكة"
        onClick={(e) => e.stopPropagation()}
        data-ui="palace-panel"
        className="game-panel w-full max-w-[520px] max-h-[min(78dvh,calc(100dvh-152px))] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div data-ui="palace-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-4 py-3 shrink-0 panel-pinned-header">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0"><ScrollText className="w-6 h-6" /></div>
            <div>
              <h2 className="text-base font-black">دواوين المملكة</h2>
              <p className="text-xs font-bold text-[#F2CA6B] tabular-nums-latin">
                الشهر {totalMonths + 1} · {citizensCountAr(citizens.length)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Five Office Tabs */}
        <div ref={palaceTabStripRef} data-palace-tabs className="px-3 pt-2.5 pb-2 bg-[#F8EED6] border-b border-[#E3D3AC] flex items-center gap-1 overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-palace-tab={tab.id}
                aria-pressed={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`flex min-h-11 items-center gap-1 px-3 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#14524A] text-white shadow-sm border border-[#14524A]'
                    : 'bg-[#EFE2C2] text-[#4F3F2B] hover:bg-[#E5D3A8] border border-[#DFC996]'
                }`}
              >
                <Icon className="min-h-11 w-3.5 h-3.5 shrink-0" />
                <span>{isActive ? '✓ ' : ''}{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Body (Read-only state display) */}
        <div ref={palaceScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs">
          {activeTab === 'labor' && (
            <>
              {/* V3.437 Instinct: seekers/vacant must be first seen,
                  with the repair route when no seat is vacant. */}
              <div className="p-2.5 rounded-xl bg-[#14524A] text-[#FBF3DF] text-xs font-extrabold">
                {/* V3.1964: both counters name their counted noun.
                    V3.2013: the seekers header noun agrees too. */}
                <span className="block">{countedVerbAr(activeCvs.length, 'الباحث', 'الباحثان', 'الباحثون')}: {seekersCountAr(activeCvs.length)}</span>
                <span className="block">{countedVerbAr(workerCounts.vacant, 'المقعد الشاغر', 'المقعدان الشاغران', 'المقاعد الشاغرة')}: {vacantSeatsCountAr(workerCounts.vacant)}</span>
                {activeCvs.length > 0 && workerCounts.vacant === 0 && (
                  <>
                    <span className="block">مفيش مقعد فاضي:</span>
                    <span className="block">ابنِ منشأة أو وافق على استثمار المواطنين.</span>
                  </>
                )}
              </div>
              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
                <div className="font-extrabold text-[#2B2118]">
                  الوظائف — مكان ومهارة وبطالة
                </div>
                {jobsView.linesAr.map((line) => (
                  <div
                    key={line}
                    className="text-xs font-bold text-[#4F3F2B]"
                  >
                    {line}
                  </div>
                ))}
              </div>
              {/* V3.307: minister honesty — no appointment, budget or
                  delegated decisions exist yet; the card says who
                  actually decides instead of implying an office. */}
              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
                <div className="font-extrabold text-[#2B2118]">
                  الوزير — لسه مش موجود
                </div>
                {ministerStatusView(state).linesAr.map((line) => (
                  <div
                    key={line}
                    className="text-xs font-bold text-[#4F3F2B]"
                  >
                    {line}
                  </div>
                ))}
              </div>
              {/* S1 — King's Currency: the two funds, the published
                  price and the coverage ratio, all read from the
                  real coin state (kingsCoinLines). */}
              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    عملة الملك — صرفها بالبناء بس
                  </span>
                  {kingsCoinCard && state.kingsCoin.unlocked && (
                    <button
                      type="button"
                      aria-expanded={kingsCoinHelpOpen}
                      aria-controls="kings-coin-help"
                      onClick={() => setKingsCoinHelpOpen((v) => !v)}
                      className="min-h-11 px-2 py-1 rounded-lg bg-[#EFE6D2] border border-[#C9BEA9] text-xs font-extrabold text-[#6F5528]"
                    >
                      ؟ عملة الملك
                    </button>
                  )}
                </div>
                {kingsCoinHelpOpen && kingsCoinCard && (
                  <div id="kings-coin-help" className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-xs font-bold text-[#4F3F2B] space-y-1">
                    <div className="font-extrabold text-[#14524A]">{kingsCoinCard.titleAr}</div>
                    <div>{kingsCoinCard.benefitAr}</div>
                    <div>{kingsCoinCard.helpAr}</div>
                  </div>
                )}
                <div className="space-y-1">
                  {kingsCoinFundingView(state.kingsCoin).linesAr.map((line) => (
                    <div
                      key={line}
                      className="text-xs font-bold text-[#4F3F2B]"
                    >
                      {line}
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  {kingsCoinLines(state.kingsCoin).map((line) => (
                    <div
                      key={line.labelAr}
                      className="flex items-center justify-between gap-2 text-xs font-bold text-[#4F3F2B]"
                    >
                      <span>{line.labelAr}</span>
                      <span className="tabular-nums-latin text-[#14524A] whitespace-pre-line">{line.valueAr}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    {countedVerbAr(activeCvs.length, 'السيرة الذاتية النشطة', 'السيرتان الذاتيتان النشطتان', 'السير الذاتية النشطة')}
                  </span>
                  <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                    {seekersCountAr(activeCvs.length)}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#6F5C43]">
                  الانتظار بالأشهر، ومفيش معاد مضمون لشغل.
                </p>
                {activeCvs.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لا توجد سير ذاتية بانتظار التوظيف حالياً.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {activeCvs.slice(0, 30).map((cv) => {
                      const c = citizenById.get(cv.citizenId);
                      if (!c) return null;
                      const age = ageYears(c, totalMonths);
                      return (
                        <div
                          key={cv.citizenId}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                        >
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                              {c.name}{' '}
                              <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                                ({yearsCountAr(age)})
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#6F5C43]">
                              الأبرز: {ATTR_LABELS_AR[cv.topAttribute]} (
                              {c.attrs[cv.topAttribute]})
                            </div>
                          </div>
                          <div className="text-left shrink-0">
                            <div className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                              انتظار {monthsCountAr(cv.waitingMonths)}
                            </div>
                            <div className="text-xs font-bold text-[#14524A]">
                              يبحث عن عمل
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {activeCvs.length > 30 && (
                      <p className="text-xs font-bold text-[#6F5C43] text-center">
                        و{othersCountAr(activeCvs.length - 30)}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="font-extrabold text-[#2B2118]">
                  العاملون حسب المنشأة
                </div>
                <p className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                  <span className="block">
                    {countedVerbAr(workerCounts.working, 'معيّن فعليًا', 'معيّنان فعليًا', 'معيّنون فعليًا')}: {workersCountAr(workerCounts.working)} ·
                    المطلوب: {seatsCountAr(workerCounts.needed)}
                  </span>
                  <span className="block">
                    الشاغر: {vacantSeatsCountAr(workerCounts.vacant)} ·
                    مقاعد منشآت مشغّلة: {seatsCountAr(workerCounts.staffedCapacity)}
                  </span>
                </p>
                {holdersByTheme.length === 0 ? (
                  <p className="text-xs text-[#8A7759]">
                    لا عمال بعد — التعيين يوميًا وشهريًا.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {holdersByTheme.map(([themeId, count]) => (
                      <div
                        key={themeId}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                      >
                        <span className="font-bold text-[#2B2118] line-clamp-2 break-words">
                          {STRINGS.themes[themeId].name}
                        </span>
                        <span className="font-extrabold text-[#14524A] tabular-nums-latin">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Mizan م4: market wages — the factor, its wage, and the
                  real counts behind it, per profession. */}
              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    أجور السوق
                  </span>
                  {wageMarketCard && (
                    <button
                      type="button"
                      aria-expanded={wageHelpOpen}
                      aria-controls="wage-help"
                      onClick={() => setWageHelpOpen((v) => !v)}
                      className="min-h-11 px-2 py-1 rounded-lg bg-[#EFE6D2] border border-[#C9BEA9] text-xs font-extrabold text-[#6F5528]"
                    >
                      ؟ أجور تتحرك بالسوق
                    </button>
                  )}
                </div>
                {wageHelpOpen && wageMarketCard && (
                  <div id="wage-help" className="p-2.5 rounded-xl bg-[#F7EED8] border border-[#E7D8B4] text-xs font-bold text-[#4F3F2B] space-y-1">
                    <div className="font-extrabold text-[#14524A]">{wageMarketCard.titleAr}</div>
                    <div>{wageMarketCard.benefitAr}</div>
                    <div>{wageMarketCard.helpAr}</div>
                  </div>
                )}
                {wageLines.length === 0 ? (
                  <p className="text-xs text-[#8A7759]">
                    لا منشآت عاملة بعد — لا سوق أجور قبل أول مبنى.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {wageLines.map((line) => {
                      const wage = flooredWage(
                        line.tableWage,
                        state.minimumWageGold,
                        line.factor
                      );
                      return (
                        <div
                          key={line.themeId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                        >
                          <span className="font-bold text-[#2B2118] line-clamp-2 break-words">
                            {STRINGS.themes[line.themeId].name}
                          </span>
                          <span className="text-xs font-bold text-[#6F5C43] text-left shrink-0">
                            <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                              الأجر {wage} ذهب
                              {line.factor !== 1
                                ? ` بدل ${Math.max(line.tableWage, state.minimumWageGold)} ذهب`
                                : ''}
                            </span>
                            {' · '}
                            {vacantSeatsCountAr(line.vacant)} · {waitersCountAr(line.waiters)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Element 5.1: Private sector job ads (إعلانات القطاع الخاص) */}
              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    إعلانات القطاع الخاص
                  </span>
                  <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                    {adsCountAr(state.privateAds.length)}
                  </span>
                </div>
                {state.privateAds.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لا توجد إعلانات توظيف خاصة حالياً.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {state.privateAds.map((ad) => {
                      const owner = citizenById.get(ad.ownerId);
                      const worker =
                        ad.filledBy !== null
                          ? citizenById.get(ad.filledBy)
                          : null;
                      return (
                        <div
                          key={ad.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                        >
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                              {STRINGS.themes[ad.themeId].name}
                            </div>
                            <div className="text-xs font-bold text-[#6F5C43] line-clamp-2 break-words">
                              المالك: {owner?.name ?? 'مواطن'} · الأجر:{' '}
                              <span className="tabular-nums-latin text-[#8A5F12]">
                                {ad.wage} ذهب
                              </span>
                            </div>
                          </div>
                          {worker ? (
                            <span className="px-2 py-0.5 rounded-md bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] text-xs font-extrabold shrink-0">
                              {worker.name}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-[#F8E7C1] border border-[#E2BA64] text-[#8A5F12] text-xs font-extrabold shrink-0">
                              شاغرة
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'housing' && (
            <>
              {/* V3.437 Instinct: queue count first, even when zero. */}
              <div className="p-2.5 rounded-xl bg-[#14524A] text-[#FBF3DF] text-xs font-extrabold">
                <span className="block">قائمة انتظار الإسكان: {requestsCountAr(housingQueue.length)}</span>
                <span className="block">بلا بيت دائم: {citizensCountAr(housingView.homeless)}</span>
                <span className="block">في فندق: {citizensCountAr(housingView.hotelResidents)}</span>
                <span className="block">بلا أي سقف: {citizensCountAr(housingView.withoutAnyRoof)}</span>
                {housingQueue.length === 0 && (
                  <span className="block">لا طلبات سكن معلّقة حاليًا.</span>
                )}
              </div>
              {latestHousingFax && (
                <div className="p-3 rounded-xl bg-[#F8E7C1] border border-[#C9962E] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#6D4707]">
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>برقية مكتب الإسكان</span>
                    </div>
                    <span className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
                      شهر {latestHousingFax.month + 1}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#2B2118] leading-relaxed">
                    {latestHousingFax.textAr}
                  </p>
                  <button
                    type="button"
                    onClick={onBuildHouseFromFax}
                    className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Hammer className="w-3.5 h-3.5 text-[#F2CA6B]" />
                    <span>جهّز بيتًا</span>
                  </button>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="font-extrabold text-[#2B2118]">
                  السكن — بيت وسعة وانتظار
                </div>
                {housingView.linesAr.map((line) => (
                  <p
                    key={line}
                    className="text-xs font-bold text-[#4F3F2B] leading-relaxed"
                  >
                    {line}
                  </p>
                ))}
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    قائمة انتظار الإسكان
                  </span>
                  <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                    {requestsCountAr(housingQueue.length)}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#6F5C43]">
                  الترتيب بالأولوية، ومفيش معاد مضمون للسكن.
                </p>
                {housingQueue.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لا توجد طلبات سكن معلّقة حالياً.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {housingQueue.slice(0, 30).map((item, idx) => (
                      <div
                        key={item.applicantId}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                            <span className="text-[#8A5F12] tabular-nums-latin">
                              #{idx + 1}
                            </span>{' '}
                            {item.spouseName
                              ? `${item.applicantName} و${item.spouseName}`
                              : item.applicantName}
                          </div>
                          <div className="text-xs font-bold text-[#6F5C43]">
                            انتظار {monthsCountAr(item.waitingMonths)}
                            {item.employed ? ' · يعمل' : ''}
                            {item.married ? ' · متزوج' : ''}
                            {item.children > 0
                              ? ` · ${sonsCountAr(item.children)}`
                              : ''}
                          </div>
                          <div className="text-xs font-bold text-[#8A3B12] leading-relaxed">
                            سبب الانتظار: {item.waitingReasonAr}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#14524A]/10 text-[#14524A] text-xs font-extrabold shrink-0 tabular-nums-latin">
                          أولوية {item.priority}
                        </span>
                      </div>
                    ))}
                    {housingQueue.length > 30 && (
                      <p className="text-xs font-bold text-[#6F5C43] text-center tabular-nums-latin">
                        و{othersCountAr(housingQueue.length - 30)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'marriage' && (
            <>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
                <span className="font-extrabold text-[#2B2118]">
                  اللي ليهم شريك ممكن حالياً
                </span>
                <span className="text-sm font-extrabold text-[#14524A] tabular-nums-latin">
                  {singlesCountAr(marriageView.withPossiblePartner)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1">
                <div className="font-extrabold text-[#2B2118]">
                  تكوين العائلات — شريك وسبب وحد
                </div>
                {marriageView.linesAr.map((line) => (
                  <div
                    key={line}
                    className="text-xs font-bold text-[#4F3F2B]"
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    عقود الزواج هذا الشهر
                  </span>
                  <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                    {contractsCountAr(thisMonthMarriages.length)}
                  </span>
                </div>
                {thisMonthMarriages.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لم تُسجَّل عقود زواج في هذا الشهر بعد.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {thisMonthMarriages.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                      >
                        <span className="font-bold text-[#2B2118]">
                          {rec.textAr}
                        </span>
                        <span className="text-xs font-extrabold text-[#8A5F12] shrink-0 tabular-nums-latin">
                          شهر {rec.month + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'police' && (
            <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2B2118]">
                  السجل المدني المختوم (آخر 20 قيداً)
                </span>
                <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                  حرس القصر: {guardsCountAr(countWorkingPalaceGuards(state.cubes, citizens, totalMonths))} · القيود: {recordsCountAr(policeRecords.length)}
                </span>
              </div>
              {latestPoliceRecords.length === 0 ? (
                <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                  لا توجد قيود مسجلة في دفتر الشرطة بعد.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {latestPoliceRecords.map((rec) => {
                    const meta = POLICE_KIND_LABELS[rec.kind];
                    return (
                      <div
                        key={rec.id}
                        className="flex items-start justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded border text-xs font-extrabold ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          <div className="text-xs font-bold text-[#2B2118]">
                            {rec.textAr}
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-[#6F5C43] shrink-0 tabular-nums-latin">
                          شهر {rec.month + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'travel' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-[#2B2118]">
                      سياسة الحدود والسفر
                    </div>
                    <div className="text-xs font-bold text-[#6F5C43]">
                      رسوم التأشيرة {VISA_FEE_GOLD} ذهب يدفعها المسافر لقصر العالم (حتى 3 شهرياً)
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={state.borderOpen}
                    disabled={!onToggleBorderOpen}
                    onClick={() => onToggleBorderOpen?.(!state.borderOpen)}
                    className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors disabled:opacity-60 ${
                      state.borderOpen
                        ? 'bg-[#14524A] hover:bg-[#1B685E] text-white'
                        : 'bg-[#A83629] hover:bg-[#8E2B20] text-white'
                    }`}
                  >
                    {state.borderOpen ? '✓ ' : ''}{state.borderOpen ? 'الحدود مفتوحة' : 'الحدود مغلقة'}
                  </button>
                </div>
                {!state.borderOpen && (
                  <p className="text-xs font-bold text-[#8E2B20] bg-[#FBE2DF] border border-[#E5ABA3] rounded-lg px-2.5 py-1.5 leading-relaxed">
                    الحدود مقفولة. مفيش تأشيرات جديدة.
                  </p>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    المتقدمون للسفر هذا الشهر
                  </span>
                  <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                    {visaApplicants.length} / 3
                  </span>
                </div>
                {!isOnlineWorld ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    تُصدر تأشيرات السفر بين الممالك المجاورة عند الاتصال بالعالم المشترك فقط.
                  </p>
                ) : visaApplicants.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لا مؤهلين، أو لا جارة بسمعة +15 ضمن 6.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {visaApplicants.map((app) => {
                      const c = citizenById.get(app.citizenId);
                      const face = visaApplicantFaceAr(c);
                      return (
                        <div
                          key={app.citizenId}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                        >
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                              {face.nameAr}
                            </div>
                            <div className="text-xs font-bold text-[#6F5C43]">
                              {app.reasonAr} · الثروة: {face.wealthAr}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-[#E0EFEF] border border-[#8EC5C0] text-[#14524A] text-xs font-extrabold shrink-0">
                            إلى {app.toKingdomNameAr}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    سجل التأشيرات (المغادرون والقادمون)
                  </span>
                  <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                    {recordsCountAr(visaHistory.length)}
                  </span>
                </div>
                {visaHistory.length === 0 ? (
                  <p role="status" aria-live="polite" className="text-xs text-[#8A7759]">
                    لم تُسجَّل حركات سفر بتأشيرات بعد.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {visaHistory.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]"
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                            {rec.citizenName}
                          </div>
                          <div className="text-xs font-bold text-[#6F5C43]">
                            {rec.direction === 'out'
                              ? `غادر إلى ${rec.toKingdomNameAr ?? 'مملكة أخرى'}`
                              : `وصل من ${rec.toKingdomNameAr ?? 'مملكة أخرى'}`}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded border text-xs font-extrabold shrink-0 tabular-nums-latin ${
                            rec.direction === 'in'
                              ? 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]'
                              : 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]'
                          }`}
                        >
                          {rec.direction === 'in' ? 'قادم' : 'مغادر'} · شهر{' '}
                          {rec.month + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'citizens' && (
            <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2B2118]">
                  سجل المواطنين
                </span>
                <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                  {citizensCountAr(citizens.length)}
                </span>
              </div>
              {/* بيت الشعب: بحث عربي + فلترة + ترقيم — لا قصّ صامت */}
              <input
                type="search"
                value={peopleQuery}
                onChange={(e) => { setPeopleQuery(e.target.value); setPeoplePage(0); }}
                placeholder="ابحث بالاسم…"
                aria-label="بحث في الشعب بالاسم"
                className="w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-white/80 border border-[#DFC996] text-[12px] font-bold text-[#2B2118]"
              />
              <div className="flex flex-wrap gap-1">
                {PEOPLE_FILTERS_AR.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={peopleFilter === f.id}
                    onClick={() => { setPeopleFilter(f.id); setPeoplePage(0); }}
                    className={`min-h-11 px-2 py-1 rounded-lg border text-xs font-extrabold ${peopleFilter === f.id ? 'bg-[#14524A] text-white border-[#14524A]' : 'bg-[#F7EED8] text-[#4F3F2B] border-[#E7D8B4]'}`}
                  >
                    {peopleFilter === f.id ? '✓ ' : ''}{f.labelAr}
                  </button>
                ))}
              </div>
              <p className="min-h-11 text-xs font-extrabold text-[#6F5C43] tabular-nums-latin">
                {peopleHouse.rangeAr}
              </p>
              <div className="space-y-1">
                {peopleHouse.rows.map((row) => {
                  const c = row.citizen;
                  const age = row.age;
                  const statusLabel = row.statusAr;
                  const { deceasedParents, deceasedSpouse } =
                    resolveDeceasedFamilyForCitizen(c, eternalById, eternalRecord);
                  const hasDeceasedFamily =
                    deceasedParents.length > 0 || deceasedSpouse !== null;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                          {c.name}{' '}
                          <span className="font-bold text-[#6F5C43] tabular-nums-latin">
                            ({yearsCountAr(age)})
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#6F5C43]">
                          {statusLabel} · أسرة #{c.householdId}
                          {citizenHousingLabelAr(c, state.cubes) === 'عنده سكن'
                            ? ''
                            : ` (${citizenHousingLabelAr(c, state.cubes)})`}
                          {' · '}
                          <span
                            className={
                              c.opinionOfKing >= 10
                                ? 'text-[#B58119] font-extrabold'
                                : c.opinionOfKing <= -10
                                  ? 'text-[#A83629] font-extrabold'
                                  : 'text-[#6F5C43]'
                            }
                          >
                            {opinionBandAr(c.opinionOfKing)}
                          </span>
                        </div>
                        <div className="text-xs font-extrabold text-[#14524A] whitespace-pre-line">
                          {row.ownershipAr}
                        </div>
                        {hasDeceasedFamily && (
                          <div className="text-xs font-bold text-[#7A6B58]">
                            {/* V3.852: each deceased relative its own
                                short line (joined line reached 12 words). */}
                            {deceasedParents.map((p, i) => (
                              <span key={`${p.name}-${i}`} className="block">
                                الوالد: {p.name} (متوفى)
                              </span>
                            ))}
                            {deceasedSpouse && (
                              <span className="block">
                                زوج سابق: {deceasedSpouse.name} (متوفى)
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="font-extrabold text-[#8A5F12] shrink-0 tabular-nums-latin">
                        {row.wealthAr}
                      </span>
                    </div>
                  );
                })}
              </div>
              {peopleHouse.rows.length === 0 && (
                <p role="status" aria-live="polite" className="py-3 text-center text-xs font-extrabold text-[#6F5C43]">
                  لا مواطن يطابق البحث/الفلتر — الشعب كله {citizensCountAr(peopleHouse.total)}
                </p>
              )}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={peopleHouse.page <= 0}
                  onClick={() => setPeoplePage(peopleHouse.page - 1)}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-[#14524A] disabled:opacity-40 text-white text-xs font-extrabold"
                >
                  السابق
                </button>
                <span role="status" aria-live="polite" className="text-xs font-extrabold text-[#6F5C43] tabular-nums-latin">
                  صفحة {peopleHouse.page + 1} من {pagesObjectCountAr(peopleHouse.pageCount)}
                </span>
                <button
                  type="button"
                  disabled={peopleHouse.page >= peopleHouse.pageCount - 1}
                  onClick={() => setPeoplePage(peopleHouse.page + 1)}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-[#14524A] disabled:opacity-40 text-white text-xs font-extrabold"
                >
                  التالي
                </button>
              </div>
            </div>
          )}

          {activeTab === 'shares' && (
            <SharesPanel
              state={state}
              onCreateOffer={(sellerId, cubeId, num, den, priceSilver) =>
                onCreateShareOffer?.(sellerId, cubeId, num, den, priceSilver)
              }
              onAcceptOffer={(offerId, buyerId) =>
                onAcceptShareOffer?.(offerId, buyerId)
              }
              onCancelOffer={(offerId, byCitizenId) =>
                onCancelShareOffer?.(offerId, byCitizenId)
              }
            />
          )}

          {activeTab === 'possessions' && (
            <PossessionsPanel
              state={state}
              onApplyPackage={onApplyPackage}
              onSetBuildingVariant={onSetBuildingVariant}
              onGoToStore={onOpenDesignsStore}
            />
          )}

          {activeTab === 'eternal' && (
            <div className="space-y-2.5">
              {/* V5 Prompt 11 (B9): advisor intros with ؟ replay */}
              <div className="flex items-center gap-2">
                {inheritanceCard && (
                  <button
                    type="button"
                    aria-expanded={inheritanceHelpOpen}
                    aria-controls="inheritance-help"
                    onClick={() => setInheritanceHelpOpen((v) => !v)}
                    className="min-h-11 px-2 py-1 rounded-lg bg-[#EFE6D2] border border-[#C9BEA9] text-xs font-extrabold text-[#6F5528]"
                  >
                    ؟ الميراث
                  </button>
                )}
                {cemeteryCard && (
                  <button
                    type="button"
                    aria-expanded={cemeteryHelpOpen}
                    aria-controls="cemetery-help"
                    onClick={() => setCemeteryHelpOpen((v) => !v)}
                    className="min-h-11 px-2 py-1 rounded-lg bg-[#EFE6D2] border border-[#C9BEA9] text-xs font-extrabold text-[#6F5528]"
                  >
                    ؟ المقبرة
                  </button>
                )}
              </div>
              {inheritanceHelpOpen && inheritanceCard && (
                <div id="inheritance-help" className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-xs font-bold text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#14524A]">{inheritanceCard.titleAr}</div>
                  <div>{inheritanceCard.benefitAr}</div>
                  <div>{inheritanceCard.helpAr}</div>
                </div>
              )}
              {cemeteryHelpOpen && cemeteryCard && (
                <div id="cemetery-help" className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-xs font-bold text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#14524A]">{cemeteryCard.titleAr}</div>
                  <div>{cemeteryCard.benefitAr}</div>
                  <div>{cemeteryCard.helpAr}</div>
                </div>
              )}

              {/* V5 Prompt 11: the cemetery — real plots, real graves */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F3ECE0] border border-[#C9BEA9] text-[#3F352A]">
                <span className="font-extrabold text-xs">مقبرة المملكة</span>
                <span className="font-extrabold text-xs text-[#6F5528] tabular-nums-latin">
                  {plotsCountAr(cemeteryStats.plots)} · {gravesCountAr(cemeteryStats.buried)} من {gravesObjectCountAr(cemeteryStats.capacity)}
                  {cemeteryStats.queued > 0
                    ? ` · ${deceasedCountAr(cemeteryStats.queued)} بانتظار قبر`
                    : ''}
                  {cemeteryStats.totalVisits > 0
                    ? ` · ${visitsCountAr(cemeteryStats.totalVisits)}`
                    : ''}
                </span>
              </div>

              {(state.palaceOfPeople.heldEstates > 0 ||
                (state.palaceOfPeople.silver ?? 0) > 0) && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F3ECE0] border border-[#C9BEA9] text-[#3F352A]">
                  <span className="font-extrabold text-xs">
                    أمانات التركات المحفوظة لدى قصر الشعب
                  </span>
                  <span className="font-extrabold text-xs text-[#6F5528] tabular-nums-latin">
                    {formatGoldAmountAr(
                      Math.max(0, state.palaceOfPeople.heldEstates) +
                      Math.min(99.5, Math.max(0, Math.round((state.palaceOfPeople.silver ?? 0) * 2) / 2)) / 100
                    )}
                  </span>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    السجل الأبدي
                  </span>
                  <span className="text-xs font-extrabold text-[#5E5142] tabular-nums-latin">
                    {recordsCountAr(eternalRecord.length)}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#6F5C43]">
                  مدة عمل العمر كلها مش مسجلة عندنا.
                </p>

                {visibleEternal.length === 0 ? (
                  <p role="status" aria-live="polite" className="py-4 text-center text-xs font-bold text-[#7A6B58]">
                    {ETERNAL_RECORD_EMPTY_AR}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {visibleEternal.map((rec) => {
                      const lastJobLabel =
                        rec.lastJobThemeId &&
                        STRINGS.themes[rec.lastJobThemeId as ThemeId]
                          ? STRINGS.themes[rec.lastJobThemeId as ThemeId].name
                          : null;
                      const estateLine = formatEstateHeldLineAr(rec.estateAmount, rec.estateSilver);
                      // V5 Prompt 11: a settled estate shows its real
                      // distribution; the legacy "held" line remains only
                      // for pre-Prompt-11 deaths that were never settled.
                      const estate = estatesByCitizen.get(rec.citizenId);
                      const grave = gravesByCitizen.get(rec.citizenId);
                      return (
                        <div
                          key={`${rec.citizenId}-${rec.deathMonth}`}
                          className="p-2.5 rounded-lg bg-[#F5EFE2] border border-[#DBD0BC] space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                              {rec.name}{' '}
                              <span className="font-bold text-[#6F5C43] tabular-nums-latin">
                                ({yearsCountAr(rec.ageAtDeath)})
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded border bg-[#ECE7DD] border-[#B9AE9A] text-[#4F4336] text-xs font-extrabold shrink-0">
                              {DEATH_CAUSE_LABELS_AR[rec.cause]}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                            الولادة: {formatGameMonthAr(rec.birthMonth)} · الوفاة:{' '}
                            {formatGameMonthAr(rec.deathMonth)}
                            {lastJobLabel ? ` · آخر عمل: ${lastJobLabel}` : ''}
                          </div>
                          <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                            {recordedOriginLineAr(rec.origin, rec.birthMonth)}
                            {rec.deathDetailAr
                              ? ` · المرض: ${rec.deathDetailAr}`
                              : ''}
                          </div>
                          {estate ? (
                            <div className="space-y-0.5">
                              <div className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                                سُوّيت التركة ({formatSilverAmountAr(estate.poolSilver)}) في {formatGameMonthAr(estate.settledMonth)}:
                              </div>
                              {formatEstateDistributionAr(estate, heirNameOf).map(
                                (line, lineIndex) => (
                                  <div
                                    key={`${lineIndex}-${line}`}
                                    className="text-xs font-bold text-[#7D5A1B] tabular-nums-latin"
                                  >
                                    {line}
                                  </div>
                                )
                              )}
                            </div>
                          ) : (
                            estateLine && (
                              <div className="text-xs font-extrabold text-[#7D5A1B] tabular-nums-latin">
                                {estateLine}
                              </div>
                            )
                          )}
                          {grave && (
                            <div className="text-xs font-bold text-[#5E5142] tabular-nums-latin whitespace-pre-line">
                              {grave.cubeId !== null
                                ? `مدفون في المقبرة — قبر رقم ${(grave.slot ?? 0) + 1}${grave.visits > 0 ? ` ·\nزاره أهله ${timesObjectCountAr(grave.visits)}` : ''}`
                                : 'بانتظار قطعة مقبرة للدفن'}
                            </div>
                          )}
                          {/* Mega-audit Tier 1 (V6): the citizen's BOOK —
                              his frozen life, readable at his record. */}
                          {rec.lifeSummary && (
                            <div className="pt-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setLifeBookFor((prev) =>
                                    prev === rec.citizenId ? null : rec.citizenId
                                  )
                                }
                                className="min-h-11 px-2 py-0.5 rounded-md bg-[#EFE6D2] border border-[#C9BEA9] text-xs font-extrabold text-[#6F5528]"
                              >
                                {lifeBookFor === rec.citizenId
                                  ? 'إغلاق كتاب حياته'
                                  : '📖 كتاب حياته'}
                              </button>
                              {lifeBookFor === rec.citizenId && (
                                <div className="mt-1.5 p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
                                  <div className="flex flex-wrap gap-1">
                                    {(
                                      Object.keys(
                                        TRAIT_LABELS_AR
                                      ) as Array<keyof typeof TRAIT_LABELS_AR>
                                    ).map((axis) => (
                                      <span
                                        key={axis}
                                        className="px-1.5 py-0.5 rounded bg-[#F4E7C8] border border-[#DFC996] text-xs font-extrabold text-[#4F3F2B]"
                                      >
                                        {
                                          TRAIT_LABELS_AR[axis][
                                            rec.lifeSummary!.traits[
                                              axis
                                            ] as never
                                          ]
                                        }
                                      </span>
                                    ))}
                                  </div>
                                  {rec.lifeSummary.topMemories.length > 0 ? (
                                    <div className="space-y-0.5">
                                      <div className="text-xs font-extrabold text-[#14524A]">
                                        أبرز ما عاشه:
                                      </div>
                                      {rec.lifeSummary.topMemories.map((m) => (
                                        <div
                                          key={`${m.kind}-${m.month}`}
                                          className="text-xs font-bold text-[#4F3F2B] tabular-nums-latin"
                                        >
                                          • {m.textAr} ({formatGameMonthAr(m.month)})
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-xs font-bold text-[#7A6B58]">
                                      لا ذكريات مسجلة في حياته
                                    </div>
                                  )}
                                  {rec.lifeSummary.classHistory.length > 0 && (
                                    <div className="text-xs font-bold text-[#4F3F2B] tabular-nums-latin">
                                      {classJourneyLinesAr(rec.lifeSummary.classHistory).map((line, i) => (
                                        <span key={i} className="block">{line}</span>
                                      ))}
                                    </div>
                                  )}
                                  <div className="text-xs font-bold text-[#4F3F2B] tabular-nums-latin">
                                    {rec.lifeSummary.finalClass
                                      ? `مات وهو في طبقة: ${CLASS_LABELS_AR[rec.lifeSummary.finalClass]} · `
                                      : ''}
                                    رأيه الأخير في الملك:{' '}
                                    {opinionBandAr(rec.lifeSummary.opinionOfKing)}{' '}
                                    ({rec.lifeSummary.opinionOfKing} على مقياس -100 لـ100)
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {remainingEternalCount > 0 && (
                  <p className="pt-1 text-center text-xs font-extrabold text-[#6F5C43] tabular-nums-latin">
                    و{othersCountAr(remainingEternalCount)} في السجل
                  </p>
                )}

                {/* First-session fix S3: سجل المغادرين — citizens who
                    emigrated are named here permanently, with the
                    why-band. They are NOT in the eternal record above:
                    they did not die, and that book is the dead's. */}
                <div className="pt-2 border-t border-[#E3D3AC] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#2B2118]">
                      سجل المغادرين
                    </span>
                    <span className="text-xs font-extrabold text-[#5E5142] tabular-nums-latin">
                      {recordsCountAr(departureRecord.length)}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#6F5C43]">
                    آخر عمل معروف بس، مش مدة عمل.
                  </p>

                  {visibleDepartures.length === 0 ? (
                    <p role="status" aria-live="polite" className="py-4 text-center text-xs font-bold text-[#7A6B58]">
                      لم يغادر أحد المملكة بعد
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {visibleDepartures.map((rec) => {
                        const lastJobLabel =
                          rec.lastJobThemeId &&
                          STRINGS.themes[rec.lastJobThemeId as ThemeId]
                            ? STRINGS.themes[rec.lastJobThemeId as ThemeId].name
                            : null;
                        return (
                          <div
                            key={`${rec.citizenId}-${rec.departureMonth}`}
                            className="p-2.5 rounded-lg bg-[#F5EFE2] border border-[#DBD0BC] space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                                {rec.name}{' '}
                                <span className="font-bold text-[#6F5C43] tabular-nums-latin">
                                  ({yearsCountAr(rec.ageAtDeparture)})
                                </span>
                              </div>
                              <span className="px-2 py-0.5 rounded border bg-[#ECE7DD] border-[#B9AE9A] text-[#4F4336] text-xs font-extrabold shrink-0">
                                {DEPARTURE_REASON_LABELS_AR[rec.reason]}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                              الولادة: {formatGameMonthAr(rec.birthMonth)} · المغادرة:{' '}
                              {formatGameMonthAr(rec.departureMonth)}
                              {lastJobLabel ? ` · آخر عمل: ${lastJobLabel}` : ''}
                            </div>
                            <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                              {recordedOriginLineAr(rec.origin, rec.birthMonth)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {remainingDepartureCount > 0 && (
                    <p className="pt-1 text-center text-xs font-extrabold text-[#6F5C43] tabular-nums-latin">
                      و{othersCountAr(remainingDepartureCount)} في سجل المغادرين
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
