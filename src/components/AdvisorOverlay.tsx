import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpLeft,
  Check,
  CheckCheck,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  Info,
  Landmark,
  Mail,
  ScrollText,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  adviseFax,
  faxDisplayTextAr,
  computeMonthLedgerSummary,
  countUnreadDailyBriefings,
  countUnreadFaxes,
  deriveDailyBriefingFromRecords,
  gateLockedAdviceLines,
  filterStaleAdvisorLines,
  monthlyBriefingDisplayLines,
  deriveFirstStep,
  advisorDiagnosisRouteFixView,
  advisorHelpFaceLineAr,
  advisorFocusPlaceNameAr,
} from '../game/advisor';
import { CHAIN_INTRO_CARDS, type AdvisorIntroCard } from '../game/chains';
import { STRINGS, nameOrFallbackAr } from '../game/strings';
import {
  OFFICE_TAB_LABELS,
  briefingLineRemedies,
  hasStandingClinic,
} from '../game/remedies';
import { RemedyText } from './RemedyText';
import { computeSalaryChoiceFigures, validateWageFloorDecree } from '../game/payroll';
import {
  deriveInvestmentOutlook,
  investmentOutlookNearestLinesAr,
} from '../game/privateLand';
import {
  citizenFinanceView,
  investmentFundingView,
  purseExactGold,
} from '../game/investmentFinance';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestFactsLinesAr,
  investmentRequestFinanceLinesAr,
} from '../game/citizenInvestmentView';
import { computeTaxMoodDelta } from '../game/taxPolicy';
import { formatExactSilverAr } from '../game/goldLedgerView';
import { observatorySnapshot } from '../game/integrationAudit';
import { deriveMaterialChainPulse } from '../game/materialChains';
import { deriveInterdependenceLines, deriveSupplyOffers } from '../game/supplyContracts';
import { deriveDailyBond } from '../game/dailyBond';
import { openGoalLines } from '../game/openGoals';
import { formatCoinsAr } from '../game/kingsCoin';
import { formatGoldAmountAr, formatSilverAr } from '../game/silver';
import { countWorkingCitizens } from '../game/workerCounts';
import { contractsCountAr, countedVerbAr, decisionsCountAr, faxesCountAr, pointsCountAr, registeredDiamondsCountAr, requestsCountAr, unitsCountAr, unitsObjectCountAr, workersCountAr } from '../game/countNounAr';
import { arrivalCampCardLinesAr } from '../game/arrivalCamp';
import { playerLevelFromState } from '../game/personalGoals';
import type {
  AdvisorAction,
  BriefLine,
  BriefSeverity,
  DailyBriefing,
  DecreeKind,
  GameState,
  InvestmentFinanceKind,
  OfficeFax,
  OfficeFaxStatus,
  SalarySystemMode,
} from '../game/types';

export type AdvisorTab = 'daily' | 'briefing' | 'faxes' | 'decrees' | 'investment';

interface AdvisorOverlayProps {
  state: GameState;
  isDeveloper?: boolean;
  initialTab?: AdvisorTab;
  onExecuteAction: (
    action: AdvisorAction,
    meta: { labelAr: string; projectedAr: string; faxId?: string }
  ) => void;
  onSetFaxStatus: (faxId: string, status: OfficeFaxStatus) => void;
  onMarkAllFaxesRead: () => void;
  onClose: () => void;
  // Daily secretary: marks the stored daily briefings read when the
  // king opens the daily report (drives the header badge). Optional
  // so other hosts of this overlay keep working read-only.
  onMarkDailyBriefingsRead?: () => void;
  // Board repair V1: the wage-system choice + minimum-wage decree,
  // dispatched to the game reducer (optional so other hosts of this
  // overlay keep working read-only).
  onSetSalarySystem?: (mode: SalarySystemMode) => void;
  onSetAdvisorHelp?: (enabled: boolean) => void;
  onSetMinimumWage?: (amount: number) => void;
  // V3.55: investment/land requests decided here by the king —
  // approve pays the grant ask from the treasury and starts the
  // project; reject is recorded on the citizen (cooldown + memory).
  onResolveLandRequest?: (
    requestId: string,
    approve: boolean,
    rejectReason?: string,
    financeKind?: InvestmentFinanceKind,
    partnerCitizenId?: number | null
  ) => void;
  // V3.99 daily interdependence: real offers/contracts, no fake rewards.
  onSupplyContract?: (action: 'accept' | 'deliver' | 'settle', id: string) => void;
  // V3.2098: tutorial real act — only the briefing
  // first-step button reports it; every other
  // onExecuteAction remedy never does.
  onTutorialAdvisorUse?: (source: string) => void;
}

const SEVERITY_META: Record<
  BriefSeverity,
  { label: string; badgeCls: string; cardCls: string; icon: typeof AlertTriangle }
> = {
  critical: {
    label: 'حرج',
    badgeCls: 'bg-[#A83629] text-white',
    cardCls: 'bg-[#FBE2DF] border-[#E5ABA3]',
    icon: AlertOctagon,
  },
  high: {
    label: 'مرتفع',
    badgeCls: 'bg-[#C96B1C] text-white',
    cardCls: 'bg-[#FCEBD9] border-[#E8BE96]',
    icon: AlertTriangle,
  },
  medium: {
    label: 'متوسط',
    badgeCls: 'bg-[#C9962E] text-[#2B2118]',
    cardCls: 'bg-[#F8E7C1] border-[#E2BA64]',
    icon: Info,
  },
  positive: {
    label: 'إيجابي',
    badgeCls: 'bg-[#2D6E3B] text-white',
    cardCls: 'bg-[#E3F3E6] border-[#9CD0A7]',
    icon: CheckCircle2,
  },
  info: {
    label: 'معلومة',
    badgeCls: 'bg-[#14524A] text-white',
    cardCls: 'bg-[#E5F1EF] border-[#9BC5BF]',
    icon: Info,
  },
};

const OFFICE_LABELS: Record<OfficeFax['office'], string> = {
  housing: 'مكتب الإسكان',
  labor: 'مكتب العمل',
  bank: 'قصر الشعب وبنك الشعب',
  registry: 'السجل المدني',
};

const FAX_STATUS_META: Record<OfficeFaxStatus, { label: string; cls: string }> = {
  unread: {
    label: 'جديد',
    cls: 'bg-[#C9962E] text-[#2B2118]',
  },
  read: {
    label: 'مقروء',
    cls: 'bg-[#EFE2C2] text-[#6F5C43]',
  },
  acted: {
    label: 'فتحت طريقها',
    cls: 'bg-[#E3F3E6] text-[#2D6E3B] border border-[#9CD0A7]',
  },
  dismissed: {
    label: 'مغلق',
    cls: 'bg-[#E8DEC8] text-[#8A7759]',
  },
};

const DECREE_KIND_META: Record<DecreeKind, { label: string; cls: string }> = {
  tax_policy: {
    label: 'سياسة ضريبية',
    cls: 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]',
  },
  land_sale: {
    label: 'بيع أرض لمواطن',
    cls: 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]',
  },
  land_reject: {
    label: 'رفض أرض',
    cls: 'bg-[#FBE2DF] border-[#E5ABA3] text-[#A83629]',
  },
  loan_taken: {
    label: 'تمويل',
    cls: 'bg-[#E0EFEF] border-[#8EC5C0] text-[#14524A]',
  },
  loan_repaid: {
    label: 'سداد تمويل',
    cls: 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]',
  },
  advisor_action: {
    label: 'توصية المستشار',
    cls: 'bg-[#EFE2C2] border-[#C9962E] text-[#4F3F2B]',
  },
};

function getActionButtonLabel(action: AdvisorAction, state: GameState, lineTextAr = ''): string {
  switch (action.type) {
    case 'arm_theme': {
      const name = nameOrFallbackAr(STRINGS.themes[action.themeId]?.name, 'theme');
      return `جهّز بناء ${name}`;
    }
    case 'open_bourse':
      return 'افتح البورصة';
    case 'open_bank':
      return 'افتح لوحة البنك';
    case 'focus_cube':
      return `انتقل هناك: ${advisorFocusPlaceNameAr(state.cubes, action.cubeId, lineTextAr)}`;
    case 'open_build_dock':
      return 'افتح قائمة البناء';
    case 'open_office':
      return `افتح ${OFFICE_TAB_LABELS[action.tab]}`;
    case 'open_kingdom':
      return 'افتح بطاقة المملكة';
    case 'open_objectives':
      return 'افتح أهداف اليوم';
    case 'none':
      return '';
  }
}

/** The link label for a focus_cube line: the focused building's own
 * name, when the line itself names it (daily secretary idle-workplace
 * lines). Resolved from live state at render time, never stored. */
function focusLabelForLine(
  line: BriefLine,
  state: GameState
): string | undefined {
  if (line.action.type !== 'focus_cube') return undefined;
  // Capture the narrowed action before the closure: narrowing on a
  // parameter's property does not survive into the find callback.
  const cubeId = line.action.cubeId;
  const cube = state.cubes.find((c) => c.id === cubeId);
  if (!cube) return undefined;
  for (const themeId of [cube.themeId, cube.secondThemeId]) {
    if (!themeId) continue;
    const name = STRINGS.themes[themeId]?.name;
    if (name && line.textAr.includes(name)) return name;
  }
  return undefined;
}

/**
 * One briefing's lines, rendered the monthly way: severity badge +
 * text where every named remedy is a distinctively coloured link
 * (RemedyText), plus the action button when the line names no inline
 * remedy. Shared by the monthly briefing and the daily report, so a
 * remedy behaves the same in both.
 */
// V3.296: stored lines are judged against the CURRENT kingdom at
// render — a resolved cause drops its line instead of advising
// yesterday's problem. Event lines stay historical, unfiltered.
function currentAdvisorState(state: GameState) {
  return {
    arrears: state.arrears,
    arrearsSilver: state.salarySystem?.unpaidSilver,
    satisfaction: state.satisfaction,
    gold: state.gold,
    inflationIndex: state.inflationIndex,
    citizenWealth: state.citizenWealth,
    totalMonths: state.totalMonths,
    toolsStock: state.warehouse.tools ?? 0,
  };
}

function BriefingLineList({
  lines,
  state,
  hasClinic,
  isDeveloper = false,
  onExecuteAction,
}: {
  lines: BriefLine[];
  state: GameState;
  hasClinic: boolean;
  isDeveloper?: boolean;
  onExecuteAction: (
    action: AdvisorAction,
    meta: { labelAr: string; projectedAr: string; faxId?: string }
  ) => void;
}) {
  // V3.257: stored lines from older saves pass the same unified
  // availability gate at render — a locked bourse/building keeps its
  // cause and lock reason, never a tappable instruction.
  const gatedLines = gateLockedAdviceLines(lines, playerLevelFromState(state), isDeveloper);
  return (
    <div className="space-y-2">
      {gatedLines.map((line, idx) => {
        const meta = SEVERITY_META[line.severity];
        const Icon = meta.icon;
        const actionLabel = getActionButtonLabel(line.action, state, line.textAr);
        // Actionable deep-links: remedies are derived at render time
        // from the line's own words (the stored briefing stays
        // byte-identical — the OFF soak hashes it). When the line NAMES
        // its remedy, the mention itself is the link and the separate
        // button is not shown.
        const lineRemedies = briefingLineRemedies(line, {
          hasClinic,
          focusLabelAr: focusLabelForLine(line, state),
        });
        const hasInlineRemedies = lineRemedies.length > 0;
        return (
          <div
            key={`${line.severity}-${idx}`}
            className={`p-2.5 rounded-xl border space-y-2 ${meta.cardCls}`}
          >
            <div className="flex items-start gap-2">
              <Icon className="w-4 h-4 shrink-0 mt-0.5 text-[#2B2118]" />
              <div className="flex-1 min-w-0 space-y-1">
                <span
                  className={`inline-block px-1.5 py-0.5 rounded text-xs font-extrabold ${meta.badgeCls}`}
                >
                  {meta.label}
                </span>
                <p className="text-xs font-extrabold text-[#2B2118] leading-relaxed whitespace-pre-line">
                  {hasInlineRemedies ? (
                    <RemedyText
                      textAr={line.textAr}
                      remedies={lineRemedies}
                      playerLevel={playerLevelFromState(state)}
                      isDeveloper={isDeveloper}
                      onExecute={(a) =>
                        onExecuteAction(a, {
                          labelAr: `فتح طريق توصية الموجز: ${getActionButtonLabel(a, state, line.textAr)}`,
                          projectedAr: line.textAr,
                        })
                      }
                    />
                  ) : (
                    line.textAr
                  )}
                </p>
              </div>
            </div>
            {!hasInlineRemedies &&
              line.action.type !== 'none' &&
              actionLabel && (
                <button
                  type="button"
                  onClick={() =>
                    onExecuteAction(line.action, {
                      labelAr: `فتح طريق توصية الموجز: ${actionLabel}`,
                      projectedAr: line.textAr,
                    })
                  }
                  className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                >
                  {line.action.type === 'open_bourse' ? (
                    <Store className="w-3.5 h-3.5 text-[#F2CA6B]" />
                  ) : (
                    <ArrowUpLeft className="w-3.5 h-3.5 text-[#F2CA6B]" />
                  )}
                  <span>{actionLabel}</span>
                </button>
              )}
          </div>
        );
      })}
    </div>
  );
}

const ARRIVAL_CAMP_INTRO_SEEN_KEY = 'noor-arrival-camp-intro-seen-v1';

/**
 * B9 advisor intro block (Round 2 pattern, same as
 * PalaceOfficesOverlay's IntroCardBlock): opens on first visit,
 * «فهمت» records it in localStorage, and the ؟ button replays it
 * on demand. Used for the arrival camp: the camp has no building
 * inspector of its own, so the advisor's briefing is its B9 home —
 * the card appears there whenever the camp holds residents.
 */
function IntroCardBlock({
  card,
  seenKey,
  replayLabel,
}: {
  card: AdvisorIntroCard;
  seenKey: string;
  replayLabel: string;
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
      {/* V3.2407: landscape bottom sheet — this copy had no
          cap; card ~180px inside a 105px-tall scroll body at
          844x390 clipped فهمت 125px below the body even with
          the ؟ at its top. Sheet cap 100dvh-24 (366) shows
          the whole card; portrait unchanged. */}
      {introOpen && (
        <div id={helpId} className="absolute top-[calc(100%+6px)] end-0 z-20 w-[min(320px,80vw)] p-3 rounded-xl bg-[#14524A] text-white space-y-1.5 shadow-2xl max-h-[min(78dvh,calc(100dvh-24px))] overflow-y-auto overscroll-contain max-lg:landscape:!fixed max-lg:landscape:!top-auto max-lg:landscape:!bottom-3 max-lg:landscape:!end-3 max-lg:landscape:max-h-[min(78dvh,calc(100dvh-24px))] max-lg:landscape:overflow-y-auto max-lg:landscape:overscroll-contain">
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

export function AdvisorOverlay({
  state,
  isDeveloper = false,
  initialTab,
  onExecuteAction,
  onSetFaxStatus,
  onMarkAllFaxesRead,
  onClose,
  onSetSalarySystem,
  onSetAdvisorHelp,
  onSetMinimumWage,
  onMarkDailyBriefingsRead,
  onResolveLandRequest,
  onSupplyContract,
  onTutorialAdvisorUse,
}: AdvisorOverlayProps) {
  const unreadCount = useMemo(
    () => countUnreadFaxes(state.officeFaxes),
    [state.officeFaxes]
  );
  const unreadDailyCount = useMemo(
    () => countUnreadDailyBriefings(state.advisorDailyBriefings),
    [state.advisorDailyBriefings]
  );
  // V3.61: investment section is ALWAYS present — with no pending
  // request it shows the nearest real candidate and his progress.
  const investmentOutlook = useMemo(
    () =>
      state.landRequests.length > 0
        ? null
        : deriveInvestmentOutlook({
            cubes: state.cubes,
            citizens: state.citizens,
            landRequests: state.landRequests,
            totalMonths: state.totalMonths,
            prices: state.prices,
            kingdomLevel: state.level,
            shareCubeIds: new Set(
              (state.assetShares ?? []).map((r) => r.cubeId)),
          }),
    [state.cubes, state.citizens, state.landRequests, state.totalMonths, state.prices, state.assetShares, state.level]
  );
  // V3.95 observatory (read-only): one measurement, explicit
  // denominators, extraction gate and the causal policy chain.
  const investmentView = useMemo(
    () => citizenInvestmentFinancingProjectContractView(state),
    [state]
  );
  const observatory = useMemo(() => observatorySnapshot(state), [state]);
  // V3.96: six material chains on the real citizen pulse + one
  // inventory authority verdict, derived live, nothing stored.
  const materialPulse = useMemo(() => deriveMaterialChainPulse(state), [state]);
  const supplyOffers = useMemo(() => deriveSupplyOffers(state), [state]);
  const interdependenceLines = useMemo(() => deriveInterdependenceLines(state), [state]);
  // V3.100 daily bond: shared project, relations, return summary,
  // stewardship, emergent events — real state, no fake rewards.
  const dailyBond = useMemo(() => deriveDailyBond(state), [state]);

  const [activeTab, setActiveTab] = useState<AdvisorTab>(
    (initialTab === 'investment' ? 'briefing' : initialTab) ??
      (unreadDailyCount > 0
        ? 'daily'
        : unreadCount > 0
          ? 'faxes'
          : 'briefing')
  );

  // V3.2416: the four tabs share one scroll body node across a direct
  // tab switch, so it inherited the previous tab's scrollTop and the
  // new tab opened mid-list with its head scrolled away. Reset to the
  // top before paint on every tab change (V3.2410 pattern); the
  // investment deep-link scroll below runs 60ms after mount, after
  // this reset, so it still lands on its section.
  const advisorScrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (advisorScrollRef.current)
      advisorScrollRef.current.scrollTop = 0;
  }, [activeTab]);

  // V3.2425: search presses land directly on «سجل القرارات»
  // (decrees); the four-tab strip is overflow-x-auto and started
  // at its head, so the active tab sat off-strip (390 panel 366,
  // decrees starts ~378) and the player saw a body whose tab was
  // invisible. Reveal the active tab before paint on every tab
  // change (V3.2423 pattern); nearest-inline leaves
  // already-visible tabs unmoved (844x390 panel 580).
  const advisorTabStripRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    advisorTabStripRef.current
      ?.querySelector(`[data-advisor-tab="${activeTab}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab]);

  // Daily secretary: opening the daily report marks its briefings
  // read (the badge clears because the king has seen them).
  useEffect(() => {
    if (activeTab === 'daily') onMarkDailyBriefingsRead?.();
  }, [activeTab, onMarkDailyBriefingsRead]);

  // V3.423: unemployed tip lands ON the investment section, not the
  // generic diagnosis top.
  useEffect(() => {
    if (initialTab !== 'investment') return;
    const t = setTimeout(() => {
      document.getElementById('advisor-investment-section')?.scrollIntoView({ block: 'start' });
    }, 60);
    return () => clearTimeout(t);
  }, [initialTab]);

  // Daily report day navigation — the last 7 days, newest first.
  const latestDailyDay = Math.max(0, state.day - 1);
  const earliestDailyDay = Math.max(1, state.day - 7);
  const [dailyDay, setDailyDay] = useState<number | null>(null);
  const effectiveDailyDay = Math.min(
    Math.max(dailyDay ?? latestDailyDay, earliestDailyDay),
    Math.max(latestDailyDay, earliestDailyDay)
  );
  const dailyReport = useMemo((): { briefing: DailyBriefing; derived: boolean } => {
    const stored = state.advisorDailyBriefings?.find(
      (b) => b.day === effectiveDailyDay
    );
    if (stored) return { briefing: stored, derived: false };
    return {
      briefing: deriveDailyBriefingFromRecords({
        day: effectiveDailyDay,
        ledger: state.ledger,
        marketStory: state.marketStory,
        playerLevel: playerLevelFromState(state),
      }),
      derived: true,
    };
  }, [
    state.advisorDailyBriefings,
    state.ledger,
    state.marketStory,
    playerLevelFromState(state),
    effectiveDailyDay,
  ]);

  // V3.331: the empty check must judge the FILTERED lines the
  // player sees — a section whose every cause resolved showed a
  // blank list with no message at all.
  const dailyMissingShown = filterStaleAdvisorLines(
    dailyReport.briefing.missing, state.cubes, state.population, state.citizens, currentAdvisorState(state));
  const dailyGuidanceShown = filterStaleAdvisorLines(
    dailyReport.briefing.guidance, state.cubes, state.population, state.citizens, currentAdvisorState(state));
  const dailyAllEmpty =
    dailyReport.briefing.events.length === 0 &&
    dailyMissingShown.length === 0 &&
    dailyGuidanceShown.length === 0;

  // H4 Shared selector: identical month window summary to Inspector's خزينة المملكة
  const monthSummary = useMemo(
    () => computeMonthLedgerSummary(state.ledger, state.day),
    [state.ledger, state.day]
  );

  const taxMoodDelta = useMemo(
    () =>
      computeTaxMoodDelta(
        state.taxPolicy,
        state.citizenWealth,
        state.population
      ),
    [state.taxPolicy, state.citizenWealth, state.population]
  );

  const reversedFaxes = useMemo(
    () => [...state.officeFaxes].reverse(),
    [state.officeFaxes]
  );

  // Actionable deep-links: whether a clinic stands decides if the
  // disease-deaths line's «العيادة» is a build remedy at all.
  // V3.589: a degraded stopped clinic treats nobody, so it never
  // suppresses the remedy link.
  const hasClinic = useMemo(
    () => hasStandingClinic(state.cubes),
    [state.cubes]
  );

  const reversedDecrees = useMemo(
    () => [...state.decrees].reverse(),
    [state.decrees]
  );

  const taxPolicyLabel =
    state.taxPolicy.mode === 'take'
      ? `ضريبة مرتبات ${state.taxPolicy.percent}%`
      : state.taxPolicy.mode === 'grant'
        ? `منحة مرتبات ${state.taxPolicy.percent}%`
        : 'بلا ضريبة مرتبات أو منحة';

  // Board repair V1: the wage-system card's figures — the player's
  // OWN crew priced under both systems, from real state.
  const salaryFigures = useMemo(
    () =>
      computeSalaryChoiceFigures(
        state.cubes,
        state.population,
        state.minimumWageGold
      ),
    [state.cubes, state.population, state.minimumWageGold]
  );
  const salarySystem = state.salarySystem;
  const salaryLocked = state.totalMonths < (salarySystem?.lockedUntilMonth ?? 0);

  // R7 — wage-floor field (owner ruling 2026-12-05 22:17, decision
  // 113): the «write your own number» option beside the two presets.
  // Local only; the floor itself lives in state.minimumWageGold and
  // changes solely through onSetMinimumWage after validation — an
  // invalid value shows its honest message and dispatches nothing.
  const [customWageText, setCustomWageText] = useState('');
  const [customWageError, setCustomWageError] = useState<string | null>(null);
  const [customWageApplied, setCustomWageApplied] = useState<number | null>(null);
  const submitCustomWage = () => {
    if (!onSetMinimumWage) return;
    const result = validateWageFloorDecree(customWageText, state.minimumWageGold);
    if (!result.ok) {
      setCustomWageError(result.errorAr);
      setCustomWageApplied(null);
      return;
    }
    onSetMinimumWage(result.value);
    setCustomWageText('');
    setCustomWageError(null);
    setCustomWageApplied(result.value);
  };

  const tabs: Array<{
    id: AdvisorTab;
    label: string;
    icon: typeof Compass;
    badge?: number;
  }> = [
    {
      id: 'daily',
      label: 'تقرير اليوم',
      icon: FileText,
      badge: unreadDailyCount > 0 ? unreadDailyCount : undefined,
    },
    { id: 'briefing', label: 'موجز المملكة', icon: Compass },
    {
      id: 'faxes',
      label: 'البريد والبرقيات',
      icon: Mail,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      // No badge: the decree count is a total, not unread/new like
      // the other tabs; the count itself shows inside the tab.
      id: 'decrees',
      label: 'سجل القرارات',
      icon: ScrollText,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="المستشار الملكي"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        data-ui="advisor-panel"
        // V3.2322: portrait height reserves header+ticker
        // (72) and dock (64) — 86dvh bottom 784.9 sat
        // 4.9px under dock top 780 (z-[60] over z-50).
        // V3.2577: full reserved height, not max-h — a
        // content-driven height in the centred backdrop
        // jumped the tab strip 72.2px on tab switch at
        // 390x844 (short tab centred short, tall tall).
        // Body scrolls inside; hero/strip never move.
        className="game-panel w-full max-w-[580px] h-[min(78dvh,calc(100dvh-152px))] flex flex-col overflow-hidden"
      >
        {/* Header — game hero (V3.1080) */}
        <div data-ui="advisor-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-3 py-2 shrink-0 panel-pinned-header">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-black">المستشار الملكي</h2>
              <p className="text-xs font-bold text-[#F2CA6B] tabular-nums-latin">
                الشهر {state.totalMonths + 1} · يوم {state.day} · الخزنة {formatSilverAr(Math.max(0, state.gold) * 100 + Math.min(99.5, Math.max(0, state.treasurySilver ?? 0)))}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs — V3.2572 Instinct live V3.2569: at
            390px the one-row strip put «سجل القرارات»
            wholly off-screen ([-105,281,113x46], centre
            hit-test null) from the briefing tab. Portrait
            shows all four homes in two rows; wide and
            landscape keep the single row. */}
        <div ref={advisorTabStripRef} className="px-2 pt-1.5 pb-1.5 bg-[#F8EED6] border-b border-[#E3D3AC] grid grid-cols-2 min-[640px]:flex items-center gap-1.5 min-[640px]:overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-advisor-tab={tab.id}
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-11 min-w-0 justify-center items-center gap-1 px-2.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#14524A] text-white shadow-sm border border-[#14524A]'
                    : 'bg-[#EFE2C2] text-[#4F3F2B] hover:bg-[#E5D3A8] border border-[#DFC996]'
                }`}
              >
                <Icon className="min-h-11 w-3.5 h-3.5 shrink-0" />
                <span>{isActive ? '✓ ' : ''}{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-xs font-black tabular-nums-latin ${
                      isActive
                        ? 'bg-[#C9962E] text-[#2B2118]'
                        : 'bg-[#14524A]/15 text-[#14524A]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        {/* V3.1264: V3.1263 pushed this file with the «باقي حال
            المملكة» details closing after the daily tab, which
            broke the build and froze live at V3.1262; the closing
            tags now sit before the daily tab where they belong. */}
        <div ref={advisorScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-2.5 space-y-2 text-xs">
          {/* V3.684: the first-step/diagnosis/today/investment
              preamble is the briefing tab's home only — rendered
              unconditionally it buried daily/faxes/decrees content
              below it and tabs looked unswitched (Instinct V3.679). */}
          {activeTab === 'briefing' && (
            <>
          {/* V3.288: the advisor names ONE real next step first —
              derived from the kingdom's current shortage, one tap to
              its remedy — instead of statistics with no step. */}
          {(() => {
            const step = deriveFirstStep(state, playerLevelFromState(state));
            return (
              <div className="space-y-1.5 rounded-lg bg-[#14524A] border border-[#C9962E] p-2.5 text-xs">
                <div className="font-extrabold text-[#F2CA6B]">{step.titleAr}</div>
                <div className="text-white font-bold whitespace-pre-line">{step.reasonAr}</div>
                {step.costAr && <div className="text-[#F2CA6B] font-bold whitespace-pre-line">{step.costAr}</div>}
                {step.planAr && <div className="text-white/90 font-bold whitespace-pre-line">{step.planAr}</div>}
                <button
                  type="button"
                  data-tutorial-target="panel:advisor-goals:use"
                  aria-label={`اضغط خطوة المستشار: ${step.buttonAr}`}
                  onClick={() => { onTutorialAdvisorUse?.('first-step'); onExecuteAction(step.action, { labelAr: step.titleAr, projectedAr: step.reasonAr }); }}
                  className="w-full min-h-11 px-3 rounded-xl bg-[#C9962E] hover:bg-[#B5851F] text-[#2B2118] text-sm font-black transition-colors"
                >
                  {step.buttonAr}
                </button>
              </div>
            );
          })()}
          <div className="flex items-center gap-2 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2 text-xs">
            <div className="flex-1 text-[#4F3F2B] font-bold">{advisorHelpFaceLineAr(state)}</div>
            <button type="button" aria-label="المساعدة التلقائية" aria-pressed={Boolean(state.advisorHelp?.enabled)} onClick={() => onSetAdvisorHelp?.(!state.advisorHelp?.enabled)}
              className="min-h-11 shrink-0 px-3 rounded-xl bg-[#14524A] hover:bg-[#0F423C] text-white text-sm font-black transition-colors">
              {state.advisorHelp?.enabled ? '✓ ' : ''}{state.advisorHelp?.enabled ? 'وقف المساعدة' : 'شغّل المساعدة'}
            </button>
          </div>
          <details className="rounded-lg bg-[#F7EED8] border border-[#DFC996] px-2.5 py-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-xs font-extrabold text-[#8A5F12]">باقي حال المملكة</summary>
            <div className="space-y-3 pb-2">
          {(() => {
            const advisorView = advisorDiagnosisRouteFixView(state, isDeveloper);
            return (
              <div className="space-y-1.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2.5 text-xs">
                <div className="font-extrabold text-[#2B2118]">{advisorView.titleAr}</div>
                {advisorView.linesAr.map((line) => (
                  <div key={line} className="text-[#4F3F2B] font-bold leading-relaxed whitespace-pre-line">{line}</div>
                ))}
              </div>
            );
          })()}
          {/* V3.55/V3.61: investment requests — ALWAYS shown. With
              requests: who, how much, why, land/project/grant/reserve
              breakdown, accept/reject here. With none: the nearest
              real candidate and his exact progress toward the gate.
              Derived live every render; nothing stored. */}
          <div className="space-y-1.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2.5 text-xs">
            <div className="font-extrabold text-[#2B2118]">حال المملكة اليوم</div>
            {/* V3.833: observatory facts are short visual lines;
                preserve their breaks instead of one long line. */}
            {observatory.measurement.linesAr.map((line) => (
              <div key={line} className="text-[#4F3F2B] font-bold whitespace-pre-line">{line}</div>
            ))}
            <div className={`${observatory.extraction.blocked ? 'text-[#A83629] font-extrabold' : 'text-[#14524A] font-bold'} whitespace-pre-line`}>
              {observatory.extraction.reasonAr}
            </div>
            <div className="text-[#4F3F2B] font-bold whitespace-pre-line">{observatory.policy.lineAr}</div>
            {observatory.activeDetectorsAr.map((line) => (
              <div key={line} className="text-[#A83629] font-bold whitespace-pre-line">{line}</div>
            ))}
          </div>
          <div className="space-y-1.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2.5 text-xs">
            <div className="font-extrabold text-[#2B2118]">المواد الأساسية</div>
            {/* V3.832: authority + chain facts are short visual lines;
                preserve their breaks instead of one long line. */}
            <div className="text-[#14524A] font-bold whitespace-pre-line">{materialPulse.authorityLineAr}</div>
            {materialPulse.chains.map((chain) => (
              <div key={chain.id} className="text-[#4F3F2B] font-bold whitespace-pre-line">{chain.lineAr}</div>
            ))}
          </div>
          <div className="space-y-1.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2.5 text-xs">
            <div className="font-extrabold text-[#2B2118]">عروض واتفاقات اليوم</div>
            {interdependenceLines.map((line) => (
              <div key={line} className="text-[#4F3F2B] font-bold whitespace-pre-line">{line}</div>
            ))}
            {supplyOffers.length === 0 && (
              <div className="text-[#4F3F2B] font-bold">مفيش عرض النهاردة.</div>
            )}
            {supplyOffers.map((offer) => (
              <div key={offer.id} className="rounded-lg bg-white/50 border border-[#DFC996] p-2 space-y-1">
                <div className="text-[#14524A] font-extrabold whitespace-pre-line">{offer.lineAr}</div>
                {onSupplyContract && (
                  <button type="button" onClick={() => onSupplyContract('accept', offer.id)}
                    className="min-h-11 w-full py-1.5 px-2 rounded-lg bg-[#14524A] text-white text-xs font-extrabold">
                    قبول العرض
                  </button>
                )}
              </div>
            ))}
            {(state.supplyContracts ?? []).filter((c) => c.status === 'promised' || c.status === 'delivered').map((c) => (
              <div key={c.id} className="rounded-lg bg-white/50 border border-[#DFC996] p-2 space-y-1">
                {/* V3.829: reason + delivery facts own short lines. */}
                <div className="text-[#4F3F2B] font-bold">
                  <span className="whitespace-pre-line block">{c.reasonAr}</span>
                  <span className="block">سُلّم {unitsCountAr(c.deliveredQuantity)} من {unitsObjectCountAr(c.quantity)}، ضمان {formatSilverAr(c.escrowSilver)}</span>
                  <span className="block">ميعاد التسليم شهر {c.dueMonth + 1}</span>
                </div>
                {onSupplyContract && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => onSupplyContract('deliver', c.id)}
                      className="min-h-11 py-1.5 px-2 rounded-lg bg-[#14524A] text-white text-xs font-extrabold">تنفيذ التسليم</button>
                    <button type="button" onClick={() => onSupplyContract('settle', c.id)}
                      className="min-h-11 py-1.5 px-2 rounded-lg border border-[#DFC996] text-[#2B2118] text-xs font-extrabold">إنهاء العقد</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="space-y-1.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] p-2.5 text-xs">
            <div className="font-extrabold text-[#2B2118]">أخبار الناس اليوم</div>
            {[...dailyBond.sharedProjectAr, ...dailyBond.relationsAr,
              ...dailyBond.returnSummaryAr, ...dailyBond.stewardshipAr,
              ...dailyBond.emergentAr, ...dailyBond.councilAr, ...dailyBond.historyAr,
              ...dailyBond.loreAr, ...dailyBond.electionAr].map((line, i) => (
              <div key={`${line}-${i}`} className="text-[#4F3F2B] font-bold whitespace-pre-line">{line}</div>
            ))}
          </div>
          {(
            <div className="space-y-2" id="advisor-investment-section">
              <div className="font-extrabold text-[#2B2118]">
                {countedVerbAr(state.landRequests.length, 'طلب استثمار المواطنين', 'طلبا استثمار المواطنين', 'طلبات استثمار المواطنين')} ({requestsCountAr(state.landRequests.length)})
              </div>
              <div className="p-2.5 rounded-lg bg-white/50 border border-[#DFC996] space-y-1 text-xs">
                <div className="font-extrabold text-[#14524A]">{investmentView.titleAr}</div>
                {investmentView.linesAr.map((line) => (
                  <div key={line} className="text-[#4F3F2B] font-bold whitespace-pre-line">{line}</div>
                ))}
              </div>
              {state.landRequests.map((req) => {
                const applicant = state.citizens.find((c) => c.id === req.citizenId);
                const row = investmentView.requests.find(
                  (r) => r.requestId === req.id
                )!;
                const grantAsk = row.financingGold;
                const projectCost = row.projectCostGold;
                const reserveGold = row.reserveGold;
                const workingCapitalGold = row.workingCapitalGold;
                const planTotal = row.planTotalGold;
                const alternatives = row.alternatives;
                const financeView = citizenFinanceView({
                  citizenId: req.citizenId,
                  liquidityGold: applicant
                    ? purseExactGold(applicant)
                    : row.purseGold + row.purseSilver / 100,
                  capitalGold: 0,
                  contracts: state.investmentContracts ?? [],
                });
                return (
                  <div key={req.id} className="p-2.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#2B2118] line-clamp-2 break-words min-w-0">
                        {row.founderNameAr} — {STRINGS.themes[req.businessThemeId].name}
                      </span>
                      <span className="font-extrabold text-[#8A5F12] shrink-0 tabular-nums-latin">
                        الإجمالي {planTotal} ذهب
                      </span>
                    </div>
                    {/* V3.1024: the header total includes reserve
                        and working capital — declare beside it
                        that not all of it is financed. */}
                    <div className="text-[#6F5C43] font-bold">
                      الإجمالي شامل الاحتياطي ومال التشغيل، مش كله مموّل
                    </div>
                    <div className="text-[#14524A] font-extrabold">{req.reasonAr}</div>
                    {/* V3.838: each plan fact its own short line. */}
                    <div className="text-[#4F3F2B] font-bold tabular-nums-latin">
                      {investmentRequestFactsLinesAr({
                        landPriceGold: req.price,
                        projectCostGold: projectCost,
                        workingCapitalGold,
                        reserveGold,
                        purseGold: row.purseGold,
                        purseSilver: row.purseSilver,
                        financingGold: grantAsk,
                        treasuryGold: state.gold,
                        treasurySilver: state.treasurySilver,
                      }).map((line) => (
                        <div key={line} className="whitespace-pre-line">{line}</div>
                      ))}
                    </div>
                    {row.fundingLinesAr.map((line) => (
                      <div key={line} className="text-[#14524A] font-extrabold tabular-nums-latin whitespace-pre-line">{line}</div>
                    ))}
                    {row.linesAr.map((line) => (
                      <div key={line} className="text-[#4F3F2B] font-bold tabular-nums-latin whitespace-pre-line">{line}</div>
                    ))}
                    <div className="text-[#4F3F2B] font-bold tabular-nums-latin">
                      {investmentRequestFinanceLinesAr(financeView).map((line) => (
                        <div key={line} className="whitespace-pre-line">{line}</div>
                      ))}
                    </div>
                    {alternatives.map((alt) => (
                      <div key={alt.kind} className="rounded-lg bg-white/50 border border-[#DFC996] p-2 space-y-1">
                        <div className="font-extrabold text-[#14524A]">{alt.labelAr}</div>
                        <div className="text-[#4F3F2B] font-bold">{alt.costAr}</div>
                        <div className="text-[#7C684C] font-bold">المخاطرة: {alt.riskAr}</div>
                        {!alt.eligible && alt.blockedAr.split('؛ ').map((line) => (
                          <div key={line} className="text-[#A83629] font-extrabold">{line}</div>
                        ))}
                        {onResolveLandRequest && (
                          <button
                            type="button"
                            disabled={!alt.eligible}
                            onClick={() =>
                              onResolveLandRequest(
                                req.id, true, undefined,
                                alt.kind, alt.partnerCitizenId
                              )
                            }
                            className="min-h-11 w-full py-1.5 px-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-extrabold transition-colors"
                          >
                            قبول بـ{alt.labelAr}
                          </button>
                        )}
                      </div>
                    ))}
                    {onResolveLandRequest && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {grantAsk <= 0 && (
                          <button
                            type="button"
                            onClick={() => onResolveLandRequest(req.id, true)}
                            className="min-h-11 py-1.5 px-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
                          >
                            قبول (تمويل ذاتي كامل)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onResolveLandRequest(req.id, false, 'not_needed')}
                          className="min-h-11 py-1.5 px-2 rounded-lg border border-[#DFB9B3] bg-[#FBF0EE] hover:bg-[#F5DDD9] text-[#A83629] text-xs font-extrabold transition-colors"
                        >
                          رفض
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              {(state.investmentContracts ?? []).length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-extrabold text-[#2B2118]">
                    {countedVerbAr((state.investmentContracts ?? []).length, 'عقد استثمار المواطنين', 'عقدا استثمار المواطنين', 'عقود استثمار المواطنين')} ({contractsCountAr((state.investmentContracts ?? []).length)})
                  </div>
                  {investmentView.contracts.map((contract) => (
                    <div key={contract.contractId} className="p-2.5 rounded-lg bg-white/50 border border-[#DFC996] text-xs font-bold text-[#4F3F2B] tabular-nums-latin">
                      <div>{contract.founderNameAr} — {contract.themeNameAr}</div>
                      {contract.linesAr.map((line) => (
                        <div key={line} className="whitespace-pre-line">{line}</div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {state.landRequests.length === 0 && (
                investmentOutlook?.nearest ? (
                  <div className="p-2.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] space-y-1.5 text-xs">
                    <div className="font-extrabold text-[#2B2118]">
                      لا طلبات استثمار الآن — أقرب مرشح: {investmentOutlook.nearest.name}
                      {' '}({STRINGS.themes[investmentOutlook.nearest.themeId].name})
                    </div>
                    <div className="h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#14524A] transition-[width] duration-300"
                        style={{ width: `${investmentOutlook.nearest.progressPct}%` }}
                      />
                    </div>
                    <div className="text-[#4F3F2B] font-bold tabular-nums-latin">
                      {investmentOutlookNearestLinesAr(investmentOutlook.nearest).map((line) => (
                        <div key={line} className="whitespace-pre-line">{line}</div>
                      ))}
                    </div>
                    <div className="text-[#14524A] font-extrabold tabular-nums-latin">
                      {investmentFundingView({
                        landPrice: investmentOutlook.nearest.landPrice,
                        projectCost: investmentOutlook.nearest.projectCost,
                        workingCapitalGold: investmentOutlook.nearest.workingCapitalGold,
                        reserveGold: investmentOutlook.nearest.reserveGold,
                        planTotal: investmentOutlook.nearest.planTotal,
                        selfContribution: investmentOutlook.nearest.wealth,
                        grantAsk: investmentOutlook.nearest.grantAsk,
                      }).linesAr.map((line) => (
                        <div key={line} className="whitespace-pre-line">{line}</div>
                      ))}
                    </div>
                    <div className="text-[#14524A] font-extrabold whitespace-pre-line">
                      {investmentOutlook.nearest.blockerAr}
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-[#F7EED8] border border-[#DFC996] text-xs font-bold text-[#4F3F2B]">
                    مفيش طلبات: شغل وادخار من ماله نصف الأرض والمشروع.
                  </div>
                )
              )}
            </div>
          )}
            </div>
          </details>
            </>
          )}
          {activeTab === 'daily' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#2B2118]">
                  تقرير المستشار اليومي
                </span>
                {latestDailyDay >= 1 && (
                  <div className="flex items-center gap-1 shrink-0">
                    {effectiveDailyDay <= earliestDailyDay ? (
                      <span className="min-h-11 px-3 py-1 rounded-lg bg-[#EFE2C2] opacity-60 text-[#2B2118] text-xs font-extrabold flex items-center">
                        أقدم يوم
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDailyDay(effectiveDailyDay - 1)}
                        className="min-h-11 px-3 py-1 rounded-lg bg-[#EFE2C2] hover:bg-[#E5D3A8] text-[#2B2118] text-xs font-extrabold transition-colors"
                      >
                        السابق
                      </button>
                    )}
                    <span role="status" aria-live="polite" className="px-1.5 text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                      يوم {effectiveDailyDay}
                    </span>
                    {effectiveDailyDay >= latestDailyDay ? (
                      <span className="min-h-11 px-3 py-1 rounded-lg bg-[#EFE2C2] opacity-60 text-[#2B2118] text-xs font-extrabold flex items-center">
                        أحدث يوم
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDailyDay(effectiveDailyDay + 1)}
                        className="min-h-11 px-3 py-1 rounded-lg bg-[#EFE2C2] hover:bg-[#E5D3A8] text-[#2B2118] text-xs font-extrabold transition-colors"
                      >
                        التالي
                      </button>
                    )}
                  </div>
                )}
              </div>

              {latestDailyDay < 1 ? (
                <div className="p-3 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-[#4F3F2B] font-bold leading-relaxed">
                  أول تقرير ييجي آخر اليوم الأول: حصل إيه، ناقص إيه، وبكرة؟
                </div>
              ) : (
                <>
                  {dailyReport.derived && (
                    <div className="p-2.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-[#4F3F2B] font-bold leading-relaxed">
                      التقرير ده من سجلات اليوم المحفوظة بس.
                    </div>
                  )}

                  {dailyAllEmpty ? (
                    <div className="p-3 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] font-extrabold">
                      يوم هادئ: لا أحداث ولا نقص ظاهر.
                    </div>
                  ) : (
                    <>
                  <div className="space-y-2">
                    <span className="font-extrabold text-[#2B2118]">
                      ما حدث أمس
                    </span>
                    {dailyReport.briefing.events.length === 0 ? (
                      <div className="p-3 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] font-extrabold">
                        مفيش أحداث مهمة اليوم.
                      </div>
                    ) : (
                      <BriefingLineList
                        lines={dailyReport.briefing.events}
                        state={state}
                        hasClinic={hasClinic}
                        isDeveloper={isDeveloper}
                        onExecuteAction={onExecuteAction}
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="font-extrabold text-[#2B2118]">
                      ما ينقصك
                    </span>
                    {dailyMissingShown.length === 0 ? (
                      dailyReport.derived ? (
                        <div className="p-3 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-[#4F3F2B] font-bold">
                          النقص مش ظاهر في سجلات اليوم المحفوظة.
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] font-extrabold">
                          مفيش نقص باقي بعد مراجعة أسبابه على حال المملكة دلوقتي.
                        </div>
                      )
                    ) : (
                      <BriefingLineList
                        lines={dailyMissingShown}
                        state={state}
                        hasClinic={hasClinic}
                        isDeveloper={isDeveloper}
                        onExecuteAction={onExecuteAction}
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <span className="font-extrabold text-[#2B2118]">
                      توجيه المستشار
                    </span>
                    {dailyGuidanceShown.length === 0 ? (
                      dailyReport.derived ? (
                        <div className="p-3 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-[#4F3F2B] font-bold">
                          التوجيه مش ظاهر في سجلات اليوم المحفوظة.
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] font-extrabold">
                          مفيش توجيه باقي بعد مراجعة أسبابه على حال المملكة دلوقتي.
                        </div>
                      )
                    ) : (
                      <BriefingLineList
                        lines={dailyGuidanceShown}
                        state={state}
                        hasClinic={hasClinic}
                        isDeveloper={isDeveloper}
                        onExecuteAction={onExecuteAction}
                      />
                    )}
                  </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'briefing' && (
            <>
              {/* Genesis-camp fix (owner, 2026-12-05, B9): the arrival
                  camp used to appear with no introduction — tents and
                  people with no reason on screen. While the camp
                  holds residents the advisor introduces it here, on
                  first appearance, with «فهمت» + ؟ replay. */}
              {state.camp.residentIds.length > 0 &&
                (() => {
                  const campCard = CHAIN_INTRO_CARDS.find(
                    (c) => c.id === 'arrival_camp'
                  );
                  if (!campCard) return null;
                  const residentNames = state.camp.residentIds
                    .map(
                      (id) =>
                        state.citizens.find((c) => c.id === id)?.name
                    )
                    .filter((n): n is string => !!n);
                  return (
                    <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-extrabold text-[#2B2118]">
                          <span>مخيم الوصول</span>
                        </div>
                        <IntroCardBlock
                          card={campCard}
                          seenKey={ARRIVAL_CAMP_INTRO_SEEN_KEY}
                          replayLabel="ما هو مخيم الوصول؟"
                        />
                      </div>
                      {/* V3.815: each camp fact its own short line
                          (احمد law 2026-12-17, under 12 words). */}
                      <p className="leading-relaxed text-[#4F3F2B]">
                        {arrivalCampCardLinesAr(
                          state.camp.residentIds.length,
                          residentNames
                        ).map((line, i) => (
                          <span key={i} className="block">{line}</span>
                        ))}
                      </p>
                    </div>
                  );
                })()}
              {/* Shared Monthly Treasury Summary (H4 single source of truth with Inspector) */}
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-1.5">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#2B2118]">
                    <Landmark className="w-4 h-4 text-[#14524A]" />
                    <span>ميزان الخزنة هذا الشهر</span>
                  </div>
                  <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                    يوم {monthSummary.monthStart}–{state.day}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
                    <div className="text-xs font-bold text-[#6F5C43]">الوارد</div>
                    <div className="text-xs font-extrabold text-[#2D6E3B] tabular-nums-latin">
                      +{formatExactSilverAr(monthSummary.monthInSilver)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
                    <div className="text-xs font-bold text-[#6F5C43]">المنصرف</div>
                    <div className="text-xs font-extrabold text-[#A83629] tabular-nums-latin">
                      −{formatExactSilverAr(monthSummary.monthOutSilver)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#F5ECD4] border border-[#E6D6B0]">
                    <div className="text-xs font-bold text-[#6F5C43]">الصافي</div>
                    <div
                      className={`text-xs font-extrabold tabular-nums-latin ${
                        monthSummary.monthNet >= 0
                          ? 'text-[#2D6E3B]'
                          : 'text-[#A83629]'
                      }`}
                    >
                      {monthSummary.monthNetSilver >= 0
                        ? `+${formatExactSilverAr(monthSummary.monthNetSilver)}`
                        : `−${formatExactSilverAr(monthSummary.monthNetSilver)}`}
                    </div>
                  </div>
                </div>

                {(monthSummary.memoDueSilver > 0 || monthSummary.memoTaxSilver > 0) && (
                  <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                    تفسيري — لا حركة نقدية: مستحق رواتب {formatExactSilverAr(monthSummary.memoDueSilver)}
                    {monthSummary.memoTaxSilver > 0 ? ` · ضريبة مرتبات محتجزة ${formatExactSilverAr(monthSummary.memoTaxSilver)}` : ''}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]">
                    <span className="font-bold text-[#6F5C43]">السياسة المالية للمرتبات</span>
                    <span className="font-extrabold text-[#2B2118]">
                      {taxPolicyLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7EED8] border border-[#E7D8B4]">
                    <span className="font-bold text-[#6F5C43]">أثر المزاج</span>
                    <span
                      className={`font-extrabold tabular-nums-latin ${
                        taxMoodDelta > 0
                          ? 'text-[#2D6E3B]'
                          : taxMoodDelta < 0
                            ? 'text-[#A83629]'
                            : 'text-[#4F3F2B]'
                      }`}
                    >
                      {taxMoodDelta > 0 ? `+${pointsCountAr(Math.abs(taxMoodDelta))}` : taxMoodDelta < 0 ? `-${pointsCountAr(Math.abs(taxMoodDelta))}` : pointsCountAr(0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Board repair V1 — wage system & minimum wage card.
                  The choice is presented HERE, on the advisor's own
                  surface, with the player's own crew numbers. */}
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    نظام الرواتب والحد الأدنى للأجور
                  </span>
                  <Landmark className="w-4 h-4 text-[#8A5F12]" />
                </div>

                {salarySystem && !salarySystem.choiceMade ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                      حان وقت اختيار نظام رواتب مملكتك. طاقمك الحالي{' '}
                      {workersCountAr(salaryFigures.workers)}:
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!onSetSalarySystem}
                        onClick={() => onSetSalarySystem?.('daily')}
                        className="min-h-11 p-2.5 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-right transition-colors disabled:opacity-50"
                      >
                        <div className="text-xs font-extrabold">النظام اليومي</div>
                        <div className="text-xs font-bold leading-relaxed">
                          {formatGoldAmountAr(salaryFigures.dailyMonthTotal)} في الشهر — تُدفع
                          الأجور يوماً بيوم
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={!onSetSalarySystem}
                        onClick={() => onSetSalarySystem?.('monthly')}
                        className="min-h-11 p-2.5 rounded-lg bg-[#8A5F12] hover:bg-[#A8741A] text-white text-right transition-colors disabled:opacity-50"
                      >
                        <div className="text-xs font-extrabold">النظام الشهري</div>
                        <div className="text-xs font-bold leading-relaxed">
                          {formatGoldAmountAr(salaryFigures.monthlyAdvanceTotal)} مقدماً في أول
                          الشهر — تشمل علاوة النظام الشهري ٢٥٪ لعمالك
                        </div>
                      </button>
                    </div>
                    <p className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                      <span className="block">حتى تختار، يعمل النظام اليومي (الأرخص).</span>
                      <span className="block">اختيارك يقفل لثلاثة شهور من بدء سريانه.</span>
                    </p>
                  </div>
                ) : salarySystem ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                      النظام الحالي:{' '}
                      <span className="font-extrabold text-[#2B2118]">
                        {salarySystem.mode === 'monthly'
                          ? 'شهري — مقدم بعلاوة النظام الشهري ٢٥٪'
                          : 'يومي — تُدفع الأجور يوماً بيوم'}
                      </span>
                      {salaryFigures.workers > 0
                        ? ` · طاقمك ${workersCountAr(salaryFigures.workers)} بـ${formatGoldAmountAr(
                              salarySystem.mode === 'monthly'
                                ? salaryFigures.monthlyAdvanceTotal
                                : salaryFigures.dailyMonthTotal
                            )} شهرياً`
                        : ''}
                    </p>
                    {salarySystem.pendingMode ? (
                      <p className="text-xs font-bold text-[#8A5F12] leading-relaxed">
                        التبديل إلى{' '}
                        {salarySystem.pendingMode === 'monthly' ? 'الشهري' : 'اليومي'}{' '}
                        يبدأ أول الشهر القادم؛ منعًا لدفع الرواتب مرتين.
                      </p>
                    ) : salaryLocked ? (
                      <p className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                        الاختيار مقفل حتى شهر {salarySystem.lockedUntilMonth + 1}.
                      </p>
                    ) : (
                      onSetSalarySystem && (
                        <button
                          type="button"
                          onClick={() =>
                            onSetSalarySystem(
                              salarySystem.mode === 'monthly' ? 'daily' : 'monthly'
                            )
                          }
                          className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
                        >
                          <span className="block">
                            التبديل إلى النظام{' '}
                            {salarySystem.mode === 'monthly' ? 'اليومي' : 'الشهري'}
                          </span>
                          <span className="block">يبدأ من أول الشهر القادم</span>
                          <span className="block">ويقفل لثلاثة شهور</span>
                        </button>
                      )
                    )}
                  </div>
                ) : null}

                <div className="border-t border-[#EFE3C5] pt-2 space-y-1.5">
                  {/* V3.836: each wage fact its own short line. */}
                  <p className="text-xs font-bold text-[#4F3F2B] leading-relaxed">
                    <span className="block">
                      الحد الأدنى للأجور:{' '}
                      <span className="font-extrabold text-[#2B2118]">
                        {formatGoldAmountAr(state.minimumWageGold)} شهرياً
                      </span>
                    </span>
                    <span className="block">يُطبق على كل عامل قبل العلاوة</span>
                    <span className="block">المرسوم يرفعه فقط، لا يخفضه</span>
                  </p>
                  {state.wageIndex && (
                    <p className="text-xs font-bold text-[#14524A] leading-relaxed whitespace-pre-line">
                      {'ربط تلقائي بسلة المعيشة:\n' + state.wageIndex.reasonAr}
                    </p>
                  )}
                  <p className="text-xs font-bold text-[#8A5F12] leading-relaxed">
                    <span className="block">رفع الحد لألف ذهب مشروط</span>
                    <span className="block">بإعادة تسعير الاقتصاد كله معاً</span>
                    <span className="block">حتى تتم، يعمل بمقياس اليوم</span>
                  </p>
                  {onSetMinimumWage && (
                    <div className="space-y-1.5">
                      <div className="flex gap-1.5">
                        {[5, 25].map((step) => (
                          <button
                            key={step}
                            type="button"
                            onClick={() => {
                              setCustomWageError(null);
                              onSetMinimumWage(state.minimumWageGold + step);
                            }}
                            className="min-h-11 flex-1 py-1.5 px-2 rounded-lg bg-[#F7EED8] hover:bg-[#EFE3C5] border border-[#E7D8B4] text-[#4F3F2B] text-xs font-extrabold transition-colors"
                          >
                            رفع الحد +{step} ذهب
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          dir="ltr"
                          value={customWageText}
                          onChange={(e) => {
                            setCustomWageText(e.target.value);
                            setCustomWageError(null);
                            setCustomWageApplied(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') submitCustomWage();
                          }}
                          placeholder="اكتب رقمك بنفسك"
                          aria-label="اكتب الحد الأدنى للأجور بنفسك"
                          className="flex-1 min-w-0 min-h-11 py-1.5 px-2 rounded-lg bg-white border border-[#E7D8B4] text-[#2B2118] text-xs font-extrabold tabular-nums-latin placeholder:text-[#8A7759] focus:outline-none focus:border-[#C9962E]"
                        />
                        <button
                          type="button"
                          onClick={submitCustomWage}
                          className="min-h-11 py-1.5 px-3 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
                        >
                          تثبيت الحد
                        </button>
                      </div>
                      {customWageError && (
                        <p role="alert" className="text-xs font-bold text-[#A83629] leading-relaxed">
                          {customWageError}
                        </p>
                      )}
                      {customWageApplied !== null &&
                        customWageApplied === state.minimumWageGold && (
                        <p className="text-xs font-bold text-[#2D6E3B] leading-relaxed">
                          تم تثبيت الحد على {formatGoldAmountAr(customWageApplied)} شهرياً.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-1.5">
                {openGoalLines(state.openGoals, countWorkingCitizens(state.cubes, state.citizens, state.totalMonths)).map((line, i) => (
                  <div key={i} className={i === 0 ? 'font-extrabold text-[#2B2118]' : 'text-xs font-bold text-[#4F3F2B] leading-relaxed'}>{line}</div>
                ))}
                <div className="text-xs font-bold text-[#4F3F2B]">رصيدك من عملة الملك: {formatCoinsAr(state.kingsCoin.coinCents)}</div>
                <div className="text-xs font-bold text-[#4F3F2B]">{registeredDiamondsCountAr(state.adminDiamondCredit ?? 0)} — مش للصرف دلوقتي</div>
              </div>

              {/* Monthly Advisor Briefing */}
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    التقرير الشهري للمستشار
                  </span>
                  {state.advisorBriefing && (
                    <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                      تحديث شهر {state.advisorBriefing.month + 1}
                    </span>
                  )}
                </div>

                {!state.advisorBriefing ? (
                  <div className="p-3 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] text-[#4F3F2B] font-bold leading-relaxed">
                    ملخص المملكة بيجهز أول كل شهر.
                  </div>
                ) : filterStaleAdvisorLines(state.advisorBriefing.lines, state.cubes, state.population, state.citizens, currentAdvisorState(state)).length === 0 ? (
                  <div className="p-3 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] font-extrabold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>مفيش تنبيه شهري باقي دلوقتي.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <BriefingLineList
                      lines={monthlyBriefingDisplayLines(filterStaleAdvisorLines(state.advisorBriefing.lines, state.cubes, state.population, state.citizens, currentAdvisorState(state)))}
                      state={state}
                      hasClinic={hasClinic}
                        isDeveloper={isDeveloper}
                      onExecuteAction={onExecuteAction}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'faxes' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2B2118]">
                  {countedVerbAr(state.officeFaxes.length, 'برقية الدواوين وتحليل المستشار', 'برقيتا الدواوين وتحليل المستشار', 'برقيات الدواوين وتحليل المستشار')} ({faxesCountAr(state.officeFaxes.length)})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllFaxesRead}
                    className="min-h-11 flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EFE2C2] hover:bg-[#E5D3A8] text-[#2B2118] text-xs font-extrabold transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-[#14524A]" />
                    <span>تحديد الكل كمقروء</span>
                  </button>
                )}
              </div>

              {reversedFaxes.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-center text-[#8A7759] font-bold">
                  مفيش برقيات لسه.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {reversedFaxes.map((fax) => {
                    const advice = adviseFax(fax, state);
                    const statusMeta = FAX_STATUS_META[fax.status];
                    const actionLabel = getActionButtonLabel(advice.action, state, advice.recommendationAr);

                    return (
                      <div
                        key={fax.id}
                        className={`p-3 rounded-xl border space-y-2 ${
                          fax.status === 'unread'
                            ? 'bg-[#FDF6E2] border-[#C9962E]'
                            : 'bg-[#FDF8EC] border-[#E3D3AC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <FileText className="w-3.5 h-3.5 text-[#14524A]" />
                            <span className="font-extrabold text-[#2B2118]">
                              {OFFICE_LABELS[fax.office]}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-extrabold ${statusMeta.cls}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin shrink-0">
                            شهر {fax.month + 1}
                          </span>
                        </div>

                        <p className={`text-xs font-bold leading-relaxed whitespace-pre-line ${advice.resolved ? 'text-[#6F5C43]' : 'text-[#2B2118]'}`}>
                          {faxDisplayTextAr(fax, advice)}
                        </p>

                        {/* Live Advisor Enrichment */}
                        <div className="p-2 rounded-lg bg-[#F5ECD4] border border-[#E2D0A4] space-y-1 text-xs">
                          <div className="font-bold text-[#4F3F2B] whitespace-pre-line">
                            <span className="text-[#14524A] font-extrabold">
                              الأرقام الحالية:{' '}
                            </span>
                            {advice.dataAr}
                          </div>
                          <div
                            className={`font-extrabold ${
                              advice.resolved ? 'text-[#2D6E3B]' : 'text-[#8A5F12]'
                            }`}
                          >
                            <span>رأي المستشار: </span>
                            {(advice.remedies?.length ?? 0) > 0 ? (
                              <RemedyText
                                textAr={advice.recommendationAr}
                                remedies={advice.remedies ?? []}
                                playerLevel={playerLevelFromState(state)}
                                isDeveloper={isDeveloper}
                                onExecute={(a) =>
                                  onExecuteAction(a, {
                                    labelAr: `استجابة لبرقية ${OFFICE_LABELS[fax.office]}: ${getActionButtonLabel(a, state, advice.recommendationAr)}`,
                                    projectedAr: advice.recommendationAr,
                                    faxId: fax.id,
                                  })
                                }
                              />
                            ) : (
                              advice.recommendationAr
                            )}
                          </div>
                        </div>

                        {/* Actions row — when the recommendation names its
                            remedy, the in-text link IS the action and the
                            separate button is hidden. */}
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                          {!advice.resolved &&
                            (advice.remedies?.length ?? 0) === 0 &&
                            advice.action.type !== 'none' &&
                            actionLabel && (
                              <button
                                type="button"
                                onClick={() =>
                                  onExecuteAction(advice.action, {
                                    labelAr: `استجابة لبرقية ${OFFICE_LABELS[fax.office]}: ${actionLabel}`,
                                    projectedAr: advice.recommendationAr,
                                    faxId: fax.id,
                                  })
                                }
                                className="min-h-11 flex-1 py-1.5 px-3 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <ArrowUpLeft className="w-3.5 h-3.5 text-[#F2CA6B]" />
                                <span>{actionLabel}</span>
                              </button>
                            )}

                          {advice.resolved && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] text-xs font-extrabold">
                              <Check className="w-3 h-3" />
                              <span>اتحلّت</span>
                            </span>
                          )}

                          {fax.status === 'unread' && (
                            <button
                              type="button"
                              onClick={() => onSetFaxStatus(fax.id, 'read')}
                              className="min-h-11 px-2.5 py-1.5 rounded-lg bg-[#EFE2C2] hover:bg-[#E5D3A8] text-[#4F3F2B] text-xs font-extrabold transition-colors"
                            >
                              تحديد كمقروء
                            </button>
                          )}

                          {fax.status !== 'dismissed' && fax.status !== 'acted' && (
                            <button
                              type="button"
                              onClick={() => onSetFaxStatus(fax.id, 'dismissed')}
                              className="min-h-11 px-2.5 py-1.5 rounded-lg bg-[#F5ECD4] hover:bg-[#E7D8B4] text-[#6F5C43] text-xs font-extrabold transition-colors"
                            >
                              إغلاق
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'decrees' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2B2118]">
                  سجل القرارات الملكية (المتوقع مقابل الفعلي)
                </span>
                <span className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
                  {decisionsCountAr(state.decrees.length)}
                </span>
              </div>

              {reversedDecrees.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-center text-[#8A7759] font-bold">
                  لسه مفيش قرارات ملكية.
                </div>
              ) : (
                <div className="space-y-2">
                  {reversedDecrees.map((dec) => {
                    const meta = DECREE_KIND_META[dec.kind];
                    return (
                      <div
                        key={dec.id}
                        className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded border text-xs font-extrabold ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                            شهر {dec.month + 1}
                          </span>
                        </div>

                        <div className="text-xs font-extrabold text-[#2B2118]">
                          {dec.labelAr}
                        </div>

                        <div className="p-2 rounded-lg bg-[#F7EED8] border border-[#E7D8B4] space-y-1 text-xs">
                          <div className="text-[#4F3F2B] font-bold whitespace-pre-line">
                            <span className="text-[#8A5F12] font-extrabold">
                              المتوقع عند القرار:{' '}
                            </span>
                            {dec.projectedAr}
                          </div>
                          <div
                            className={`font-extrabold ${
                              dec.actualAr !== null
                                ? 'text-[#14524A]'
                                : 'text-[#8A7759]'
                            }`}
                          >
                            <span>النتيجة الفعلية: </span>
                            {dec.actualAr ?? 'بانتظار قياس نهاية الشهر'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
