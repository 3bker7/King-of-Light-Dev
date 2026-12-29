import { Award } from 'lucide-react';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AdvisorOverlay, type AdvisorTab } from './components/AdvisorOverlay';
import { TutorialOverlay, TutorialGuide } from './components/TutorialOverlay';
import { loadTutorialProgress, saveTutorialProgress, migrateLegacyTutorialProgress, restartTutorialProgress, TUTORIAL_MAIN_STEPS, tutorialNextStep, practiceBuildingThemes, tutorialAutoStepsOff, tutorialSettingsChanged, tutorialBourseResourceCounts, tutorialMarketListingCounts, tutorialStockResourceCounts, tutorialBankSectionCounts, tutorialEmbassyCardCounts, tutorialProvinceCounts, tutorialDiamondPackageCounts, tutorialPalaceOfficeCounts, edgeOpenedFlags, pickTutorialFlyMark, tutorialGuidePlaceDecision, tutorialSatisfactionReasonCounts, tutorialObjectivesUseCounts, tutorialAdvisorFirstStepCounts, tutorialNotificationCounts, tutorialWorldMapKingdomCounts, tutorialLevelDetailsCounts, type TutorialSettingsSnapshot } from './game/tutorial';
import { AwayReport } from './components/AwayReport';
import { awayReportSignature, shouldShowAwayReport } from './game/awayReportDismiss';
import { BuildDock } from './components/BuildDock';
import { BuildingInfoCard } from './components/BuildingInfoCard';
import { wageFactorFor } from './game/wagePressure';
import { buildCancelReturnCategory } from './game/buildMenu';
import type { CitizenInfo } from './components/CitizenCard';
import { Inspector } from './components/Inspector';
import { PanelErrorBoundary } from './components/PanelErrorBoundary';
import { DesignsStoreOverlay } from './components/DesignsStoreOverlay';
import { PACKAGE_IDS } from './game/themePackages';
import {
  BourseModal,
  Level2CelebrationModal,
  Level3ComingSoonModal,
  SettingsModal,
} from './components/Modals';
import { Objectives, ObjectivesChip } from './components/Objectives';
import { BankOverlay } from './components/BankOverlay';
import { EmbassyOverlay } from './components/EmbassyOverlay';
import { MarketOverlay } from './components/MarketOverlay';
import {
  PalaceOfficesOverlay,
  type PalaceOfficeTab,
} from './components/PalaceOfficesOverlay';
import { PrayerBanner } from './components/PrayerBanner';
import { ProvincePanel, ProvincePanelChip } from './components/ProvincePanel';
import { EntryExperience } from './components/EntryExperience';
import {
  ENTRY_CLOUD_WAIT_CAP_MS,
  lateCloudSaveDecision,
  LATE_CLOUD_SAVE_DEFERRED_AR,
  applyEntryCloudGate,
  applyEntryTimeoutProof,
  mintTutorialEntryProof,
  tutorialCloudGateReady,
  tutorialGateTimerKey,
  type TutorialEntryProof,
  type EntryCloudGate,
} from './components/entryCloudGate';
import { mainObjectiveLevelFromState, playerLevelFromState } from './game/personalGoals';
import { advisorHasSellableFood, addAdvisorPillDismissal, advisorPillDismissed, clearAdvisorPillDismissals, deriveFirstStep, isFirstMonthKingdom, loadAdvisorPillDismissals, mainScreenAdvisorStepAr, migrateLegacyAdvisorPillDismissals, saveAdvisorPillDismissals } from './game/advisor';
import { SharedWorldOverlay } from './components/SharedWorldOverlay';
import EntryScreen from './components/EntryScreen';
import {
  deriveEntryScene,
  storeEntryMode,
  type BootProgress,
  type EntryMode,
} from './game/entryScreen';
import { Ticker } from './components/Ticker';
import { Toasts } from './components/Toasts';
import { FullscreenRetryChip } from './components/FullscreenControls';
import { TopBar } from './components/TopBar';
import { HudDetailsPanel, type HudDetailKind } from './components/HudDetailsPanel';
import { adviceAvailability } from './components/adviceAvailability';
import { advisorDestinationFor } from './game/advisorDestination';
import {
  browserLocalAnalyticsStorage,
  recordLocalEvent,
} from './components/localAnalytics';
import type { SatisfactionFixTarget } from './game/hudDetails';
import { registryCitizenInfo, resolveCitizenFile } from './game/citizenFile';
import { StockOverlay } from './components/StockOverlay';
import { DevNewsPanel } from './components/DevNewsPanel';
import { PerfOverlayChip } from './components/perf';
import { GAME_VERSION, installUpdateGuard, setUpdateGuardBusy } from './game/updateGuard';
import { citizensCountAr, landsCountAr, landsObjectCountAr, registeredDiamondsCountAr, travelersCountAr, unavailableLandsCountAr, unitsCountAr, unitsObjectCountAr } from './game/countNounAr';
import { referralGrantGold } from './game/referral';
import { consumePendingIdentity } from './game/pendingIdentity';
import {
  captureReferralRefFromUrl,
  claimReferralGrant,
  fetchReferralState,
  registerPendingReferral,
} from './net/referral';
// V3.2701: type-only — the value import coupled the App
// chunk to the initializeGame chunk for a fallback mount
// that never happens (main.tsx always passes bootInit).
import type { InitializedGame } from './game/initializeGame';
import { getLastFramePacingStats } from './game/framePacing';
import { getPerfRecorder, startPerfRecorder } from './game/perfRecorder';
import { getRenderDiagnostics } from './world3d/renderDiagnostics';
import {
  createQualityGovernor,
  initialTierForDevice,
  tierForMode,
  type QualityGovernor,
  type QualityMode,
  type QualityTier,
} from './game/qualityGovernor';
import type { WorldCanvasHandle } from './components/WorldCanvas';
// Lazy world chunk: the entry/UI paints before Three.js + world3d are
// parsed, which matters most on weak phones and slow first loads.
const WorldCanvas = lazy(() =>
  import('./components/WorldCanvas').then((m) => ({ default: m.WorldCanvas }))
);
// AUD-20: heavy panels opened rarely load on first open, not at boot.
// V3.1039 exception: the diamond store is a STATIC import. Deploys
// land every few minutes and the update guard defers reload mid-play,
// so a running tab's hashed lazy chunk vanishes from the server and
// «فتح صندوق الماس» failed to open at all on the phone (Instinct,
// 2026-12-19). The store is small; it rides in the loaded bundle.
const WorldMapOverlay = lazy(() =>
  import('./components/WorldMapOverlay').then((m) => ({ default: m.WorldMapOverlay }))
);
const AdminConsolePanel = lazy(() =>
  import('./components/AdminConsolePanel').then((m) => ({ default: m.AdminConsolePanel }))
);
function PanelLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" dir="rtl">
      <div role="status" className="rounded-2xl bg-[#FBF3DF] border-2 border-[#C9962E] px-5 py-4 font-extrabold text-[#2B2118]">
        لحظة… بنجهّز اللوحة
      </div>
    </div>
  );
}
import { localPlayerId, neighbourPlacements } from './game/openWorld';
import {
  hasPublishedKingdomShapeData,
  MAX_PUBLISHED_APPEARANCES,
  shapeBuildingSummaryAr,
  shapeBuildingSummaryLinesAr,
  visitKingdomPublishedSimulationView,
} from './game/kingdomShape';
import { playAudioCue } from './game/audio';
import { isDeveloperAccount } from './game/developer';
import {
  DEV_MARKET_BLOCK_REASON_AR,
  isDeveloperMarketBlocked,
  readDeveloperModePreference,
  resolveLevelGate,
  writeDeveloperModePreference,
  type DeveloperModePreference,
} from './game/developerMode';
import { isPromoProLive, isSubscriptionProLive, type AdminAuditEntry, type AdminGrant, type AdminKingdomRow, type AdminSubscription, type PricingConfig, type PromoCode } from './game/adminConsole';
import {
  clearPinnedBroadcast,
  createAdminGrant,
  createPromoCode,
  fetchKingdomByUid,
  listAdminKingdoms,
  publishAdminBroadcast,
  redeemPromoCode,
  revokePromoPro,
  savePricingConfig,
  setKingdomPro,
  setKingdomRoles,
  setKingdomSuspended,
  setPinnedBroadcast,
  setPromoCodeActive,
  subscribeAdminDashboard,
  subscribeOwnAdminState,
  type AdminActionResult,
} from './net/adminConsole';
import type { AdminMessage } from './components/AdminConsolePanel';
import {
  computeUnreadCount,
  readDevNewsSnapshot,
  writeDevNewsSnapshot,
  type DevNewsItem,
} from './game/devNews';
import {
  fetchDevNewsItems,
  getDevNewsStore,
  publishDevNews,
} from './net/devNews';
import {
  buildActionNotifications,
  totalNotificationCount,
  type ActionNotificationItem,
  type ActionTarget,
} from './game/actionNotifications';
import {
  fetchOnlineActionState,
  getOnlineActionStore,
} from './net/actionNotifications';
import {
  CATEGORY_ORDER,
  MATERIAL_PRODUCER_THEME,
  SAVE_THROTTLE_MS,
  THEMES,
  TICK_MS,
} from './game/constants';
import { OBJECTIVE_BUILD_THEME } from './game/remedies';
import { derivedBuildCost } from './game/pricing';
import {
  placementSucceeded,
  snapshotPlacement,
  type PlacementSnapshot,
} from './game/placementOutcome';
import {
  applyConstructionFunding,
  landBuildOfferShortfallLineAr,
  planConstructionFunding,
} from './game/construction';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from './game/gameState';
import {
  BULK_BUY_MAX_CUBES,
  checkMaterialCosts,
  computeStaffing,
  findPalaceCube,
  palaceCubeForCrown,
  getCubePurchasePrice,
  getLandEquivalentPrice,
  getManhattanDistanceToPalace,
  isPurchasableNeutralCube,
  summarizeBulkSelection,
  validateBulkCubePurchase,
} from './game/production';
import {
  evaluatePlacement,
  validPlacementPlots,
  type PlacementContext,
} from './game/placementValidity';
import { cellSlotToWorld, cellToWorldCenter } from './world3d/worldMath';
import type { BridgeKind } from './game/bridges';
import { persistImportedSave,
  clearSavedGame,
  nextSaveDelayMs,
  saveGameToStorage,
  serializeGameState,
  simulateOfflineProgress,
} from './game/save';
import {
  recordSaveWrite,
  type SaveWriteSource,
} from './game/saveWriteDiagnostics';
import {
  createTrustedTimeRefresher,
  currentTrustedTimeSample,
  fetchTrustedTimeSample,
  noteTrustedTimeSample,
  trustedNowMs,
  type TrustedTimeSample,
} from './game/absenceClock';
import {
  DEFAULT_TIME_SPEED,
  planElapsedTicks,
  type TimeSpeed,
} from './game/timeSpeed';
import {
  maybeAutoGoldenSave,
  pinGoldenSave,
  readGoldenSave,
  restoreGoldenSave,
  type GoldenSaveMeta,
} from './game/goldenSave';
import { formatSilverAr, purseValueSilver, treasuryExactGold } from './game/silver';
import { buildSaveTransfer, parseSaveTransfer } from './game/saveTransfer';
import { STRINGS } from './game/strings';
import {
  lastPanelLabelAr,
  resolveFullPanelOwner,
  resolveReturnTarget,
  resolveReturnWithCancelMarker,
  sideReturnVisible,
  topmostEscapeLayer,
  type FullPanelKind,
  type TopBarLayerKind,
  type LastPanel,
  type PanelOpenState,
} from './game/lastPanel';
import { openGoalCards } from './game/openGoals';
import { countWorkingCitizens } from './game/workerCounts';
import {
  getEffectiveBuyPrice,
  getSellPrice,
} from './game/economy';
import type {
  AdvisorAction,
  AwayReportData,
  Cube,
  GameState,
  PersistedSaveData,
  SlotIndex,
  ThemeCategory,
  ThemeId,
  ToastItem,
  TradedResourceKey,
} from './game/types';
import { isVerdictToastKind } from './game/types';
import {
  applyVisaDepartureLocally,
  pickVisaApplicants,
} from './game/visas';
import {
  backupLocalSaveBeforeIdentitySwap,
  CLOUD_SYNC_TOAST_AR,
  downloadCloudSave,
  downloadCloudSaveIfNewer,
  readCloudSlotOwnerUid,
  recordIdentitySwapAfter,
  uploadCloudSave,
  writeCloudSlotOwnerUid,
} from './net/cloudSync';
import { readLastSavedAtMarker } from './game/saveIndicator';
import { installWorkerSeatDiagnostic } from './game/workerSeatIntegrity';
import { isOnlineWorldEnabled } from './net/firebase';
import {
  DEFAULT_KINGDOM_NAME_AR,
  heartbeatPresence,
  DEFAULT_RULER_NAME_AR,
  playerAuthErrorAr,
  onVisitorPublishState,
  requestVisitorPublish,
  registerOrLoadWorldKingdom,
  signInWithEmail,
  signInWithGoogle,
  signOutWorld,
  signUpWithEmail,
  subscribeAuthState,
  updateWorldKingdomRegistry,
} from './net/worldAuth';
import { SHAPE_PUBLISH_FAILED_AR } from './net/shapePublish';
import {
  ensureAndRollWorldBourse,
  fetchMyWorldBourseUsage,
  getWorldEpochDay,
  pushWorldBourseVolumeDeltas,
  subscribeWorldBourse,
} from './net/worldBourse';
import {
  approveEmbassyProposal,
  collectEmbassyPayments,
  fetchMyEmbassyAgreements,
  fetchMyEmbassyPayment,
  getActiveAlliedUids,
  processEmbassyMonthlyFees,
  proposeEmbassy,
  reconcileEmbassyPlots,
  rejectEmbassyProposal,
  requestDissolveEmbassy,
  settleEmbassyPricesDue,
} from './net/worldEmbassies';
import { applyVisitedKingdomUpdate, fetchKingdomShape, fetchWorldKingdomsNearest, mergeWorldKingdoms, subscribeVisitedKingdom, upsertWorldKingdomShape } from './net/worldMap';
import {
  buyListing,
  cancelListing,
  checkMarketReturnsDue,
  collectClaims,
  depositMarketSilver,
  executeOnlineCitizenFoodImport,
  fetchActiveMarketListings,
  fetchMarketWalletSilver,
  fetchMyMarketClaimSilver,
  fetchMyMarketListings,
  fetchMyMarketReceipts,
  listResource,
} from './net/worldMarket';
import { depositGrossForNet } from './net/marketDepositCap';
import {
  isValidIdempotencyKey,
  newIdempotencyKey,
} from './net/marketReceipts';

// V3.93: a market operation's idempotency key is persisted BEFORE
// the first network attempt and cleared only after local apply, so
// a lost response, reload or double tap retries the SAME operation
// (same permanent receipt) instead of executing a second one.
function pendingMarketKey(uid: string, op: string): string {
  const storeKey = `noor-market-pending:v1:${uid}:${op}`;
  try {
    const existing = localStorage.getItem(storeKey);
    if (isValidIdempotencyKey(existing)) return existing;
    const fresh = newIdempotencyKey();
    localStorage.setItem(storeKey, fresh);
    return fresh;
  } catch {
    return newIdempotencyKey();
  }
}
function clearPendingMarketKey(uid: string, op: string): void {
  try {
    localStorage.removeItem(`noor-market-pending:v1:${uid}:${op}`);
  } catch {
    // A stale key only makes the next retry return the same receipt.
  }
}
import {
  buildLocalFromWorldLines,
  fetchOrCreateDailyWorldNewsletter,
} from './net/worldNewsletter';
import {
  grantVisaTransaction,
  receiveGrantedVisas,
} from './net/worldVisas';
import {
  presenceStatusAr,
  type CloudSyncStatus,
  type EmbassyAgreement,
  type MarketListing,
  type OnlineWorldUser,
  type WorldBourse,
  type WorldKingdom,
  type WorldNewsletter,
} from './net/worldTypes';

function findNearestCube(
  cubes: Cube[],
  predicate: (cube: Cube) => boolean
): Cube | null {
  let best: Cube | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (!predicate(c)) continue;
    const dist = getManhattanDistanceToPalace(cubes, c);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}

/** Dynamic quality scaling: the persisted manual override (تلقائي by default). */
function readQualityMode(): QualityMode {
  try {
    const saved = localStorage.getItem('noor:quality-mode');
    if (saved === 'high' || saved === 'medium' || saved === 'low')
      return saved;
  } catch {
    // Storage unavailable: auto for the session.
  }
  return 'auto';
}

function placementContextOf(state: {
  cubes: PlacementContext['cubes'];
  level: 1 | 2;
  personalGoal?: { level: number } | null;
  embassyPlots: Array<{ cubeId: number }>;
  assetShares?: Array<{ cubeId: number }>;
  objectives: Array<{ id: string; completed: boolean }>;
}, developerActive?: boolean): PlacementContext {
  return {
    cubes: state.cubes,
    // V3.504: same effective gate level the engine reads.
    level: developerActive ? 2 : mainObjectiveLevelFromState(state),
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

export default function App({ bootInit }: { bootInit: InitializedGame }) {
  const initRef = useRef<InitializedGame | null>(null);
  if (!initRef.current) {
    // V3.86/V3.2701: boot always passes the phased
    // initialization (screen painted first); there is no
    // synchronous fallback mount.
    initRef.current = bootInit;
  }

  const worldRef = useRef<WorldCanvasHandle | null>(null);

  const [state, rawDispatch] = useReducer(
    gameReducer,
    initRef.current.initialState
  );
  // V3.2751 slice 10: debug seat audit for live measurement
  // (window.__noorWorkerSeats) — reads the latest state,
  // changes nothing, invisible to the player.
  const seatAuditStateRef = useRef(state);
  seatAuditStateRef.current = state;
  useEffect(() => {
    installWorkerSeatDiagnostic(() => seatAuditStateRef.current);
  }, []);
  const playerLevel = playerLevelFromState(state);
  const mainObjectiveLevel = mainObjectiveLevelFromState(state);
  // Live UI is the one place real time enters an action; the reducer
  // itself is clock-free so seeded reruns/resumes stay identical.
  // V3.504: developer identity+mode resolved below; ref carries it
  // into dispatch so every engine gate reads the same answer the
  // build dock showed. Identity is never read from storage.
  const devActiveRef = useRef(false);
  const dispatch = (action: Parameters<typeof gameReducer>[1]) =>
    rawDispatch({
      ...action,
      developerActive: devActiveRef.current,
      ...(typeof action.now === 'number' ? {} : { now: Date.now() }),
    });
  const [awayReport, setAwayReport] = useState<AwayReportData | null>(
    initRef.current.initialAwayReport
  );
  // V3.2762: a dismissed absence window stays closed — late
  // cloud/world setters must not resurrect the same report.
  const dismissedAwayReportRef = useRef<string | null>(null);
  const closeAwayReport = () => {
    dismissedAwayReportRef.current = awayReportSignature(awayReport);
    setAwayReport(null);
  };
  const [absenceGate, setAbsenceGate] = useState<{
    saved: PersistedSaveData;
    status: 'checking' | 'untrusted';
    report: AwayReportData | null;
    // V3.2409: once the untrusted choice has been shown, a
    // retry keeps the modal up (disabled) instead of
    // unmounting it for the fetch and popping it back over
    // the player's next press (Instinct live V3.2406 x4).
    shownUntrusted?: boolean;
  } | null>(
    initRef.current.pendingAbsenceSave
      ? {
          saved: initRef.current.pendingAbsenceSave,
          status: 'checking',
          report: null,
        }
      : null
  );
  const absenceGateRef = useRef(absenceGate);
  absenceGateRef.current = absenceGate;

  // B71 — dynamic entry / loading screen (فريق التصميم). The game boots
  // underneath exactly as before; the entry screen reports the real boot
  // milestones and dismisses only on the king's explicit choice. The
  // scene is derived ONCE from the boot state, so its numbers are the
  // kingdom as it was at the door — they never tick under the reader.
  const [entered, setEntered] = useState(false);
  // V3.2511 Instinct live V3.2509: the shown absence
  // gate (z-120) covered the tutorial card (z-95)
  // without gating it — guidance measured absent —
  // and Escape closed hidden layers beneath the
  // forced choice. One shown truth for render,
  // tutorial gating and Escape.
  const absenceGateShown = entered && absenceGate &&
    (absenceGate.status === 'untrusted' ||
      absenceGate.shownUntrusted);
  // V3.1415 tutorial program: a new king (no saved progress) gets
  // the short start chapter on entry; later chapters resume from
  // saved progress, restart lives in Settings («البرنامج التعليمي»).
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialNonce, setTutorialNonce] = useState(0);
  // V3.1416 just-in-time tutorial: first open of bourse / player
  // market / visit shows that place's step in its moment.
  const [jitStepId, setJitStepId] = useState<string | null>(null);
  // V3.1418: permanent guide + single-explanation replay, and
  // latched verified-action flags for practical learning.
  const [tutorialGuideOpen, setTutorialGuideOpen] = useState(false);
  const [replayStepId, setReplayStepId] = useState<string | null>(null);
  const [openedFlags, setOpenedFlags] = useState<string[]>([]);
  // V3.2523: previous on-set for edge-triggered flag latch.
  const openedPrevRef = useRef<Set<string>>(new Set());
  // V3.288 first-minute guidance, V3.1453: the dismissed step is
  // scoped to the month it was closed in — the paid advisor
  // alerts again in a new paid month. V3.1454: the dismissal is
  // saved, so a reload inside the same month does not nag again.
  // Only the ✕ dismisses; pressing the remedy keeps the pill
  // until the step is actually done or a different shortage
  // derives.
  // V3.1456: a set of this month's dismissals — closing a second
  // step must not resurrect the first one closed this month.
  const [dismissedPillKeys, setDismissedPillKeys] = useState<string[]>([]);
  const [worldReady, setWorldReady] = useState(false);
  useEffect(() => {
    // "World ready" = the world beneath the entry screen has actually
    // painted its first frames (double rAF after mount), not a timer.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setWorldReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);
  const entrySceneRef = useRef(
    deriveEntryScene(
      initRef.current.initialState,
      initRef.current.initialAwayReport,
      initRef.current.hadSave
    )
  );
  const entryProgress: BootProgress = {
    saveDone: true, // initializeGame has run by construction
    absenceDone: absenceGate === null,
    worldReady,
  };
  const handleEnter = (mode: EntryMode) => {
    // The chosen mode persists via entryScreen's storage helpers (any
    // surface can read it back with loadEntryMode); guest locks are
    // evaluated from it with isGuestLocked.
    storeEntryMode(mode);
    enteredRef.current = true;
    setEntered(true);
    if (mode === 'new') {
      // «ملك جديد» is an explicit player click: open the existing
      // registration surface (SharedWorldOverlay hosts sign-up). This
      // is a player action, not an auto-open.
      setSharedWorldOpen(true);
    }
  };

  // Single coherent UI overlay state — ALL panels closed by default on load
  const [selectedCubeId, setSelectedCubeId] = useState<number | null>(null);
  const [selectedCitizenId, setSelectedCitizenId] = useState<number | null>(null);
  // V3.1054: registry file of a citizen with no visible body
  // (search/hotel press past the 36-body cap) — mutually exclusive
  // with the live-agent selection above.
  const [selectedRegistryCitizenId, setSelectedRegistryCitizenId] =
    useState<number | null>(null);
  // V3.198 (احمد): HUD vital details panel (gold/population/satisfaction/stars).
  const [hudDetail, setHudDetail] = useState<HudDetailKind | null>(null);
  // V3.889: search press for a registry filter opens the
  // population panel on it.
  const [peopleFilterRequest, setPeopleFilterRequest] =
    useState<{ filter: 'workers' | 'jobless' | 'sick' | 'families'; nonce: number } | null>(null);
  const openPeopleFilter = (filter: 'workers' | 'jobless' | 'sick' | 'families') => {
    setPeopleFilterRequest((prev) => ({ filter, nonce: (prev?.nonce ?? 0) + 1 }));
    setHudDetail('population');
  };
  // AUD-11: simple reason shown when advice points at something locked.
  const [adviceNoticeAr, setAdviceNoticeAr] = useState<string | null>(null);
  const [followCitizenId, setFollowCitizenId] = useState<number | null>(null);
  const [citizenInfo, setCitizenInfo] = useState<CitizenInfo | null>(null);
  // V3.1054: every close path clears BOTH selections, or the
  // registry file would resurrect after the card was put away.
  const clearCitizenSelection = () => {
    setSelectedCitizenId(null);
    setSelectedRegistryCitizenId(null);
    setFollowCitizenId(null);
    setCitizenInfo(null);
  };
  const [kingdomCardOpen, setKingdomCardOpen] = useState(false);

  const [openBuildCategory, setOpenBuildCategory] =
    useState<ThemeCategory | null>(null);
  // Building info cards (owner 2026-12-05): the «؟» card beside a
  // building, open BEFORE purchase. One panel at a time: opening the
  // card puts the build sheet away (remembered here) and closes any
  // scene panel; closing the card restores the build sheet.
  const [infoTheme, setInfoTheme] = useState<ThemeId | null>(null);
  const [infoReturnCategory, setInfoReturnCategory] =
    useState<ThemeCategory | null>(null);
  const [activeBuildTheme, setActiveBuildTheme] = useState<ThemeId | null>(null);
  // V3.2481: blue-mark target of the card press,
  // projected live for the tutorial place ring.
  const [tutorialMarkPos, setTutorialMarkPos] =
    useState<{ x: number; z: number } | null>(null);
  // V3.2497 Instinct: Escape/direct cancel setters
  // bypassed handleSelectBuildTheme, leaving the
  // place ring on sand. Any null theme clears it.
  useEffect(() => {
    if (!activeBuildTheme) setTutorialMarkPos(null);
  }, [activeBuildTheme]);
  // V3.53: bridge placement mode (wooden/stone), any terrain (V3.394).
  const [activeBridgeKind, setActiveBridgeKind] = useState<BridgeKind | null>(null);
  // V3.2510: sheet the current placement was armed
  // from, so cancel returns there (bridge cards live
  // in every sheet; theme cancel uses its category).
  const armedCategoryRef = useRef<ThemeCategory | null>(null);
  // Chain Step 3, element 9: herd choice for the pasture being placed.
  const [pastureAnimalChoice, setPastureAnimalChoice] = useState<'sheep' | 'cattle'>('sheep');
  // S1 — King's Currency: pay part of the next placement in coins.
  const [payWithCoins, setPayWithCoins] = useState(false);
  // Dynamic land+build: the pending combined «شراء وبناء» offer —
  // set when the king taps an unowned-but-purchasable plot while
  // placing. Render-guarded by activeBuildTheme (it vanishes the
  // moment placement mode ends), so no stale offer can survive.
  const [pendingLandBuild, setPendingLandBuild] = useState<{
    cubeId: number;
    themeId: ThemeId;
  } | null>(null);

  // Declared up here (before the Escape effect below, which closes
  // the offer first) so no use-before-declaration can arise.
  const landBuildOffer =
    pendingLandBuild !== null && pendingLandBuild.themeId === activeBuildTheme
      ? pendingLandBuild
      : null;
  // V3.197 (احمد): after placing, keep the SAME building selected so
  // houses etc. can be placed repeatedly without reselecting. The big
  // animated X at the top cancels instantly; affordability effect
  // below disarms when the next copy is no longer affordable.
  const pendingPlacementRef = useRef<PlacementSnapshot | null>(null);
  useEffect(() => {
    const snapshot = pendingPlacementRef.current;
    if (!snapshot) return;
    if (activeBuildTheme !== snapshot.themeId) {
      // Cancelled or re-armed with another building: drop the stale
      // snapshot so it can never exit a later placement.
      pendingPlacementRef.current = null;
      return;
    }
    if (placementSucceeded(snapshot, state.cubes[snapshot.cubeId])) {
      pendingPlacementRef.current = null;
      // V3.2474: tutorial «ابنِ من هنا» finishes on
      // this real placement, not on choosing a card.
      setOpenedFlags((prev) => prev.includes('build-placed')
        ? prev : [...prev, 'build-placed']);
      // Keep activeBuildTheme armed for the next identical building.
      setPendingLandBuild(null);
      setPayWithCoins(false);
    }
  }, [state.cubes, activeBuildTheme]);
  const [inspectedShortTheme, setInspectedShortTheme] =
    useState<ThemeId | null>(null);
  // V3.2765: searched building renders first in Inspector.
  const [searchFocusTheme, setSearchFocusTheme] =
    useState<ThemeId | null>(null);
  const [pulsingTheme, setPulsingTheme] = useState<ThemeId | null>(null);
  const [pulsingBridgeKind, setPulsingBridgeKind] =
    useState<BridgeKind | null>(null);
  // V3.2511 Instinct live V3.2510: cancel returned
  // the sheet but its card pulsed forever, reading
  // as still armed. A pulse is a landing cue only.
  useEffect(() => {
    if (!pulsingTheme) return;
    const t = setTimeout(() => setPulsingTheme(null), 2400);
    return () => clearTimeout(t);
  }, [pulsingTheme]);
  useEffect(() => {
    if (!pulsingBridgeKind) return;
    const t = setTimeout(() => setPulsingBridgeKind(null), 2400);
    return () => clearTimeout(t);
  }, [pulsingBridgeKind]);
  const [objectivesOpen, setObjectivesOpen] = useState(false);
  // V3.2311: measured --scene-top anchor. The advice pill
  // sits in flow above the canvas, so when it shows (one
  // row >=62px, two rows more) it pushes the canvas chips
  // row down under the menu/advisor row fixed at top 158
  // portrait — «أهداف اليوم» presses landed on the row.
  // Measure the real chips-row bottom after every render
  // (the pill appearing/disappearing is itself a render)
  // and publish max(158, bottom + 6); the fixed row, the
  // goals panel and the side menu anchor to it together.
  // V3.2329: also publish the raw chips bottom so the
  // in-flow objectives/province panels can cap their
  // height at the dock instead of burying their last
  // scroll rows under it (landscape, province portrait).
  const sceneChipsRowRef = useRef<HTMLDivElement | null>(null);
  const measureSceneTop = () => {
    const el = sceneChipsRowRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const chipsBottom = Math.ceil(rect.bottom);
    const anchor = Math.max(158, chipsBottom + 6);
    const root = document.documentElement;
    const next = `${anchor}px`;
    if (root.style.getPropertyValue('--scene-top') !== next)
      root.style.setProperty('--scene-top', next);
    const nextChips = `${chipsBottom}px`;
    if (root.style.getPropertyValue('--scene-chips-bottom') !== nextChips)
      root.style.setProperty('--scene-chips-bottom', nextChips);
  };
  useLayoutEffect(measureSceneTop);
  useEffect(() => {
    window.addEventListener('resize', measureSceneTop);
    return () => window.removeEventListener('resize', measureSceneTop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // V3.883: search press for a goals tab opens the panel on it.
  const [objectivesTabRequest, setObjectivesTabRequest] =
    useState<{ tab: 'daily' | 'weekly' | 'monthly' | 'challenge'; nonce: number } | null>(null);
  const openGoalsTab = (tab: 'daily' | 'weekly' | 'monthly' | 'challenge') => {
    setObjectivesTabRequest((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }));
    // V3.2466: route through the one-big-panel guard like
    // the chip/«ارجع» doors; already open stays open so
    // the tab request lands instead of toggling shut.
    if (!objectivesOpen) handleToggleObjectives();
  };
  const [provincesOpen, setProvincesOpen] = useState(false);
  // V3.890: search press for a province section opens the panel
  // and scrolls to that section.
  const [provinceSectionRequest, setProvinceSectionRequest] =
    useState<{ section: 'camp' | 'events'; nonce: number } | null>(null);
  const openProvinceSection = (section: 'camp' | 'events') => {
    setProvinceSectionRequest((prev) => ({ section, nonce: (prev?.nonce ?? 0) + 1 }));
    // V3.2466: same guard routing as openGoalsTab above.
    if (!provincesOpen) handleToggleProvinces();
  };
  // V3.403 owner law: remember the last large panel that closed so
  // the fixed side button can return to it («زر في جانب احتياطي»).
  const [lastPanel, setLastPanel] = useState<LastPanel | null>(null);
  // V3.1055 Instinct/ChatGPT: Escape-closing a panel registered
  // that same panel as the «ارجع» target, so the pill survived
  // Escape and reopened what it just closed. An Escape panel-
  // close is marked explicitly: it cancels the return
  // destination and the unified tracker below never registers
  // it. Ordinary closes (X, press-outside, replacement) still
  // register as before.
  const escapePanelCloseRef = useRef(false);
  // V3.2517: category whose sheet cancel just returned
  // to; closing it must not mint an orphan return pill.
  const cancelReturnedCategoryRef =
    useRef<ThemeCategory | null>(null);
  const markEscapePanelClose = () => {
    escapePanelCloseRef.current = true;
    setLastPanel(null);
  };
  // V3.453 Instinct V3.450/V3.451: «ارجع» press dead for search and
  // palace alike. Pointer-down activation unmounted the button
  // mid-press (panel opens, button hides), so the trailing click
  // landed beneath it and could undo the opening; a slow press
  // also defeated the 700ms dedupe. The button is fixed-position,
  // so it activates on click like every other button.
  const handleSideReturn = () => {
    if (!lastPanel) return;
    // V3.443 Instinct V3.442: return button stayed stuck after
    // build/demolish. Consume it on use; the next panel close
    // re-registers a fresh return target.
    const target = lastPanel;
    setLastPanel(null);
    if (target.kind === 'objectives') {
      if (!objectivesOpen) handleToggleObjectives();
    } else if (target.kind === 'provinces') {
      if (!provincesOpen) handleToggleProvinces();
    } else if (target.kind === 'advisor') handleOpenAdvisor();
    else if (target.kind === 'bank') setBankOverlayOpen(true);
    else if (target.kind === 'bourse') {
      // V3.2457: a bourse return registered at level 2 must not
      // arm a hidden open after a new reign drops back to level 1
      // (modal renders level>=2 only, raw state throttles/hides
      // with no Escape close); explain with the existing reason.
      const availability = adviceAvailability({ type: 'open_bourse' }, playerLevel, isDeveloperModeActive);
      if (!availability.available) setAdviceNoticeAr(availability.lockedReasonAr);
      else setBourseModalOpen(true);
    }
    else if (target.kind === 'settings') { refreshGoldenMeta(); setSettingsModalOpen(true); } // V3.2443: return door reads golden slot like TopBar, never false-none/stale
    else if (target.kind === 'notifications') handleOpenNotifications(); // V3.2442: return door fetches like the bell, never stale/false-empty
    else if (target.kind === 'stock') setStockOpen(true);
    else if (target.kind === 'hud') setHudDetail(target.detail);
    else if (target.kind === 'market') { setMarketOverlayOpen(true); void refreshMarketState(); } // V3.2444: return door fetches like notice/TopBar, never false-empty/stale
    else if (target.kind === 'embassy') { setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); } // V3.2446: return door fetches like TopBar, never stale agreements/dues
    else if (target.kind === 'shared') setSharedWorldOpen(true);
    else if (target.kind === 'worldmap') { setWorldMapOpen(true); void refreshEmbassyAndMapState(); } // V3.2445: return door fetches like TopBar, never stale agreements/payment
    else if (target.kind === 'designs') setDesignsStoreOpen(true);
    else if (target.kind === 'search') {
      setSearchQuery(target.query);
      handleSetSearchOpen(true);
    }
    else if (target.kind === 'office') {
      officeReturnToPalaceRef.current = false;
      setOpenOfficeTab(target.tab);
    }
    else if (target.kind === 'palace') handleToggleKingdom();
    else {
      handleToggleCategory(target.category);
    }
  };

  const [inspectorTab, setInspectorTab] = useState<'info' | 'bourse'>('info');
  const [bourseModalOpen, setBourseModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  // V3.2451: declared beside settingsModalOpen (before
  // closeFullPanelByKind) so every settings close can clear the
  // stale referral result; never cleared on open, so the
  // registration message survives to its first settings open.
  const [referralMessageAr, setReferralMessageAr] =
    useState<string | null>(null);
  // V3.2453: claim epoch — a claim result landing after settings
  // close/sign-out/new-reign must not revive the cleared message;
  // every clear below bumps it, result writes are epoch-guarded.
  const referralEpochRef = useRef(0);
  // Notifications («إشعارات», decision 125 + owner additions 23:28 and
  // 23:45) — presentation state only, never in GameState. The unread badge
  // renders from the persisted snapshot + live local state; the fetches run
  // exactly once per panel open (see handleOpenNotifications) and never
  // while the panel is closed.
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [devNewsItems, setDevNewsItems] = useState<DevNewsItem[]>([]);
  const [devNewsLoading, setDevNewsLoading] = useState(false);
  const [devNewsError, setDevNewsError] = useState(false);
  const [devNewsLastRead, setDevNewsLastRead] = useState(0);
  const [devNewsUnread, setDevNewsUnread] = useState<number>(
    () => readDevNewsSnapshot()?.unreadCount ?? 0
  );
  const [devNewsPublishing, setDevNewsPublishing] = useState(false);
  const [devNewsPublishMsg, setDevNewsPublishMsg] = useState<string | null>(
    null
  );
  const devNewsFetchToken = useRef(0);
  // Personal actionable notifications (23:28): the online half of the
  // list is refreshed by the panel-open light fetch (below); the badge
  // itself is live App state — zero extra reads.
  const [actionLoading, setActionLoading] = useState(false);
  const actionFetchToken = useRef(0);
  // «الأداء» in-play overlay chip (owner, 2026-12-05): player-chosen,
  // default OFF, persisted in localStorage only (presentation state —
  // never in GameState). NOT a header element.
  const [perfOverlay, setPerfOverlay] = useState<boolean>(() => {
    try {
      return localStorage.getItem('noor:perf-overlay') === '1';
    } catch {
      return false;
    }
  });
  const handleTogglePerfOverlay = () => {
    setPerfOverlay((prev) => {
      try {
        localStorage.setItem('noor:perf-overlay', prev ? '0' : '1');
      } catch {
        // Storage unavailable: the toggle still works for the session.
      }
      return !prev;
    });
  };
  // Dynamic quality scaling (owner ruling 2026-12-05 23:09): the
  // governor watches the FPS sampler and steps the RENDERING tier
  // down/up; gameplay and logic are never touched. One sampler feeds
  // both the governor and the Settings meter, so the number the
  // player sees is the number the governor acts on. The sampler is
  // one rAF callback that only counts frames — purely local, ZERO
  // network requests (the Ping lesson: nothing here may spend shared
  // quota). Manual override: تلقائي by default, persisted like the
  // overlay toggle (presentation state — never in GameState).
  const [qualityMode, setQualityMode] = useState<QualityMode>(
    () => readQualityMode()
  );
  const [initialQualityTier] = useState<QualityTier>(() =>
    initialTierForDevice({
      coarsePointer:
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches,
      hardwareConcurrency:
        typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined,
      deviceMemoryGb:
        typeof navigator !== 'undefined'
          ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
          : undefined,
    })
  );
  const [qualityTier, setQualityTier] = useState<QualityTier>(
    () => tierForMode(readQualityMode()) ?? initialQualityTier
  );
  // Hidden-cost fix (Redmi 13 heaviness): FPS/frame-pacing display
  // state must NOT live in App — every 500ms sample rerendered the
  // whole 4k-line tree (TopBar, Ticker, panels) twice a second,
  // landing as p95/worst hitches. Display components subscribe
  // themselves (perf.tsx useFramePacing / useFpsSampler); the
  // governor sampler below feeds logic only, no React state.
  const qualityGovernorRef = useRef<QualityGovernor | null>(null);
  useEffect(() => {
    // V3.90 independent perf measurement: presented-frame probe +
    // long-task/LoAF observers run outside React state (no
    // rerender cost) so a JSON export is ready whenever Settings
    // opens. Zero network; nothing uploads.
    startPerfRecorder();
    getPerfRecorder().recordQuality(
      tierForMode(qualityMode) ?? initialQualityTier, qualityMode, 'initial'
    );
    const governor = createQualityGovernor({
      mode: qualityMode,
      initialTier: initialQualityTier,
      onTierChange: (tier, reason) => {
        setQualityTier(tier);
        getPerfRecorder().recordQuality(tier, governor.getMode(), reason);
      },
    });
    qualityGovernorRef.current = governor;
    // ONE FPS source: the engine's presented-frame pacing (the old
    // separate rAF sampler hallucinated FPS while render throttled).
    const onPacing = (e: Event) => {
      const stats = (e as CustomEvent).detail;
      if (stats) governor.feedFrameTime(stats, performance.now());
    };
    // Late-subscriber cache: seed the governor from the latest
    // fresh stats instead of waiting blind for the next broadcast.
    const cached = getLastFramePacingStats(performance.now());
    if (cached?.fresh) governor.feedFrameTime(cached.stats, performance.now());
    window.addEventListener('noor:frame-pacing', onPacing);
    return () => {
      window.removeEventListener('noor:frame-pacing', onPacing);
      qualityGovernorRef.current = null;
    };
    // Mount-once: the mode is read at creation; later mode changes
    // go through handleQualityModeChange -> governor.setMode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleQualityModeChange = (mode: QualityMode) => {
    setQualityMode(mode);
    try {
      localStorage.setItem('noor:quality-mode', mode);
    } catch {
      // Storage unavailable: the mode still applies for the session.
    }
    qualityGovernorRef.current?.setMode(mode);
    getPerfRecorder().recordQuality(
      qualityGovernorRef.current?.getTier() ?? qualityTier, mode, 'mode-change'
    );
  };
  // V3.2087: «بدّل أي إعداد يناسبك» finishes only when a
  // real setting value changes while Settings is open —
  // baseline captured on open, any button/input alone
  // (نسخ الرابط، دليل المملكة) never latches settings-used.
  const settingsBaselineRef =
    useRef<TutorialSettingsSnapshot | null>(null);
  useEffect(() => {
    if (!settingsModalOpen) {
      settingsBaselineRef.current = null;
      return;
    }
    const now: TutorialSettingsSnapshot = {
      muted: state.muted, qualityMode, perfOverlay };
    if (!settingsBaselineRef.current) {
      settingsBaselineRef.current = now;
      return;
    }
    if (tutorialSettingsChanged(settingsBaselineRef.current, now))
      setOpenedFlags((prev) => prev.includes('settings-used')
        ? prev : [...prev, 'settings-used']);
  }, [settingsModalOpen, state.muted, qualityMode, perfOverlay]);
  const [showLevel2Modal, setShowLevel2Modal] = useState(false);
  const [showLevel3Modal, setShowLevel3Modal] = useState(false);
  const [openOfficeTab, setOpenOfficeTab] = useState<PalaceOfficeTab | null>(
    null
  );
  // Graphics Round 3: Skins Store preview — a throwaway visual selection
  // rendered INSTEAD of the persisted one. Never dispatched, never saved;
  // clearing it restores the exact persisted look.
  const [visualPreview, setVisualPreview] =
    useState<import('./game/themePackages').VisualSelection | null>(null);
  // World-placement fix (2026-12-05): the designs store's own overlay,
  // opened from its own building beside the palace (or from «ممتلكاتي»).
  const [designsStoreOpen, setDesignsStoreOpen] = useState(false);
  // V3.887: search press for a showcase axis opens the store on it.
  const [designsAxisRequest, setDesignsAxisRequest] =
    useState<{ axis: 'package' | 'building'; nonce: number } | null>(null);
  const openDesignsAxis = (axis: 'package' | 'building') => {
    setDesignsAxisRequest((prev) => ({ axis, nonce: (prev?.nonce ?? 0) + 1 }));
    setDesignsStoreOpen(true);
  };
  const [bankOverlayOpen, setBankOverlayOpen] = useState(false);
  const [advisorOverlayOpen, setAdvisorOverlayOpen] = useState(false);
  const [advisorInitialTab, setAdvisorInitialTab] = useState<
    AdvisorTab | undefined
  >(undefined);
  const [sharedWorldOpen, setSharedWorldOpen] = useState(false);
  // V3.2449: declared beside sharedWorldOpen (before
  // closeFullPanelByKind) so every close path can clear it.
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  // V3.2452: redeem epoch — every promo clear bumps it and the late
  // redeem result only writes if its epoch is still current, else a
  // close/sign-out/reign during the await revives the cleared result.
  const promoEpochRef = useRef(0);
  // V3.2450: same for authError — every close path and a successful
  // manual sync clear it, else a stale red strip survives reopen and
  // sits under the green «محفوظة» header after a later success.
  const [authError, setAuthError] = useState<string | null>(null);
  // V3.2454: auth epoch — every close clear bumps it and a late
  // auth/sync result only writes if its epoch is still current,
  // else closing during the await revives the cleared strip.
  const authEpochRef = useRef(0);
  const [marketOverlayOpen, setMarketOverlayOpen] = useState(false);
  // V3.886: search press for a market tab opens the panel on it.
  const [marketTabRequest, setMarketTabRequest] =
    useState<{ tab: 'market' | 'my_listings' | 'claims'; nonce: number } | null>(null);
  const openMarketTab = (tab: 'market' | 'my_listings' | 'claims') => {
    setMarketTabRequest((prev) => ({ tab, nonce: (prev?.nonce ?? 0) + 1 }));
    setMarketOverlayOpen(true);
    void refreshMarketState(); // V3.2444: my-offers/claims search doors fetch, never stale/false-empty
  };
  const [marketFilterSellerUid, setMarketFilterSellerUid] = useState<string | null>(null);
  // V3.2441: declared beside the market states (before
  // closeFullPanelByKind) so every close path can clear it.
  const [worldPanelError, setWorldPanelError] = useState<string | null>(null);
  // V3.2459: world fetch generation — market/embassy refreshes
  // capture it (no bump at start: the token is shared, so a market
  // start must not invalidate a concurrent embassy refresh); any
  // auth uid change (sign-out or account switch) bumps it so a
  // late reply cannot rewrite the previous account's listings/
  // dues/agreements or dispatch its receipts/plots into the
  // guest/next-account state. The uid ref also blocks a
  // stale-closure refresh starting after the change. Market
  // receipts are durable server-side and re-read on the next
  // refresh, so guarding their dispatch loses nothing.
  const worldFetchTokenRef = useRef(0);
  const worldFetchUidRef = useRef<string | null>(null);
  const [embassyOverlayOpen, setEmbassyOverlayOpen] = useState(false);
  const [embassyTargetHostUid, setEmbassyTargetHostUid] = useState<string | null>(null);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  // V3.449 Instinct V3.446/V3.447: return-to-search opened empty.
  // Query lived only in BuildDock while App owned open — two owners
  // again. App owns both; return restores field + results together.
  const [searchQuery, setSearchQuery] = useState('');
  // Opening search is navigation: disarm build/bridge tools first,
  // else Escape eats the tool layer and placement stays armed
  // behind the panel (return button appeared stuck, tool armed).
  const handleSetSearchOpen = (open: boolean) => {
    if (open) {
      setActiveBuildTheme(null);
      setActiveBridgeKind(null);
      setOpenBuildCategory(null);
      setInspectedShortTheme(null);
      setPulsingTheme(null);
      setPendingLandBuild(null);
    }
    setSearchPanelOpen(open);
  };
  // V3.1065: TopBar reports WHICH layer is open (z-40 menus vs
  // the z-70 PRO modal), so the one Escape order can place it.
  const [topBarLayer, setTopBarLayer] =
    useState<TopBarLayerKind | null>(null);
  // V3.451: effective palace panel state — the kingdom summary card
  // (legacy fallback) or the selected palace cube (crown/building).
  const palacePanelOpen =
    kingdomCardOpen ||
    (selectedCubeId !== null &&
      state.cubes.find((c) => c.id === selectedCubeId)?.themeId === 'palace');
  // V3.454 Instinct V3.452: «إغلاق» inside the offices closed the
  // offices AND the palace — opening offices puts the scene card
  // away (V3.437), but closing them reopened nothing. Offices
  // opened from the palace return to the palace on close; offices
  // opened without it (advisor, side return) close to the scene.
  const officeReturnToPalaceRef = useRef(false);
  const closeOffices = () => {
    setOpenOfficeTab(null);
    if (officeReturnToPalaceRef.current) {
      officeReturnToPalaceRef.current = false;
      handleToggleKingdom();
    }
  };
  const [topBarMenuCloseSignal, setTopBarMenuCloseSignal] = useState(0);
  // V3.2295: tutorial ⋯ options join the one Escape order.
  const [tutorialOptionsOpen, setTutorialOptionsOpen] = useState(false);
  const [tutorialOptionsCloseSignal,
    setTutorialOptionsCloseSignal] = useState(0);
  // V3.427: return button tracks every large panel, not only
  // three. V3.1061: ONE unified tracker — the old split pair
  // (objectives/provinces/build here, extra panels there with
  // the first three stubbed false) let effect order decide
  // simultaneous closes and consumed the Escape marker in
  // whichever effect ran first. Now every transition passes the
  // complete PanelOpenState prev/next to resolveReturnTarget:
  // Escape cancels and never registers, an ordinary close
  // registers the panel that actually closed by its correct
  // name, and the search query snapshot rides along so
  // returning to search restores it.
  const prevPanelsRef = useRef<PanelOpenState>({
    objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
    advisorOpen: false, bankOpen: false, bourseOpen: false,
    settingsOpen: false, notificationsOpen: false, stockOpen: false,
    hudDetail: null, marketOpen: false, embassyOpen: false,
    sharedOpen: false, worldMapOpen: false, designsOpen: false,
    searchOpen: false, searchQuery: '', officeTab: null, palaceOpen: false,
    armedOpen: false, infoOpen: false,
  });
  useEffect(() => {
    const next: PanelOpenState = {
      objectivesOpen, provincesOpen, openBuildCategory,
      advisorOpen: advisorOverlayOpen, bankOpen: bankOverlayOpen,
      bourseOpen: bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive), settingsOpen: settingsModalOpen,
      notificationsOpen, stockOpen, hudDetail,
      marketOpen: marketOverlayOpen, embassyOpen: embassyOverlayOpen,
      sharedOpen: sharedWorldOpen, worldMapOpen,
      designsOpen: designsStoreOpen, searchOpen: searchPanelOpen,
      searchQuery, officeTab: openOfficeTab, palaceOpen: palacePanelOpen,
      armedOpen: Boolean(activeBuildTheme || activeBridgeKind),
      infoOpen: infoTheme !== null,
    };
    const escapeClose = escapePanelCloseRef.current;
    escapePanelCloseRef.current = false;
    const prev = prevPanelsRef.current;
    prevPanelsRef.current = next;
    const marker = cancelReturnedCategoryRef.current;
    setLastPanel((current) => {
      const resolved = resolveReturnWithCancelMarker(
        prev, next, escapeClose, current, marker);
      cancelReturnedCategoryRef.current = resolved.marker;
      return resolved.target;
    });
  }, [objectivesOpen, provincesOpen, openBuildCategory, advisorOverlayOpen, bankOverlayOpen, bourseModalOpen, settingsModalOpen, notificationsOpen, stockOpen, hudDetail, marketOverlayOpen, embassyOverlayOpen, sharedWorldOpen, worldMapOpen, designsStoreOpen, searchPanelOpen, searchQuery, openOfficeTab, palacePanelOpen, activeBuildTheme, activeBridgeKind, infoTheme]);
  // V3.1062 one owner/order for the active full panel: opening a
  // full panel did not always close the previous one, and
  // choosing bank/advisor from search left search open over it.
  // Whatever path opened the newest full panel, this single
  // owner closes every other full panel (search included) in
  // the same commit, so no hidden panel stays pending under the
  // visible one. The replaced panel's close is ordinary, so the
  // tracker above still registers it as the return destination;
  // the pill itself hides while a full panel is open.
  const closeFullPanelByKind = (kind: FullPanelKind) => {
    if (kind === 'palace') {
      // V3.1064: palace is owned like every full panel — closing
      // it clears the summary card and a selected palace cube,
      // never another selected building.
      setKingdomCardOpen(false);
      setSelectedCubeId((prev) =>
        prev !== null &&
        state.cubes.find((c) => c.id === prev)?.themeId === 'palace'
          ? null
          : prev);
    } else if (kind === 'designs') {
      // Leaving the store ends any preview (it lives only there).
      setVisualPreview(null);
      // V3.2433: clear the search axis request on close so a
      // manual reopen starts at top, never re-jumps (V3.2432).
      setDesignsAxisRequest(null);
      setDesignsStoreOpen(false);
    } else if (kind === 'bank') setBankOverlayOpen(false);
    else if (kind === 'advisor') setAdvisorOverlayOpen(false);
    else if (kind === 'shared') { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; } // V3.2449: Escape/replacement close clears stale redeem result, else reopen shows it over empty input
    else if (kind === 'market') { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); } // V3.2437/V3.2440/V3.2441: Escape/replacement close clears stale tab request + seller filter + error banner, else manual reopen lands filtered / error crosses panels
    else if (kind === 'embassy') { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); } // V3.2438/V3.2441: Escape/replacement close clears stale target + error banner, else manual reopen arms old host
    else if (kind === 'worldmap') { setWorldMapOpen(false); setWorldPanelError(null); } // V3.2447: Escape/replacement close clears map error, else guest reopen shows it stale (fetcher returns early)
    else if (kind === 'bourse') setBourseModalOpen(false);
    else if (kind === 'settings') { setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++; } // V3.2451: Escape/replacement close clears stale referral result, else reopen shows it again
    else if (kind === 'notifications') setNotificationsOpen(false);
    else if (kind === 'stock') setStockOpen(false);
    else if (kind === 'search') setSearchPanelOpen(false);
    else if (kind === 'hud') { setHudDetail(null); setPeopleFilterRequest(null); } // V3.2436: Escape/replacement close clears like X, else manual reopen re-jumps to stale filter
    else if (kind === 'office') {
      // Replaced, not closed back to the palace: no resurrection
      // of the palace card under the panel that replaced it.
      officeReturnToPalaceRef.current = false;
      setOpenOfficeTab(null);
    }
  };
  const prevFullPanelsRef = useRef<PanelOpenState>({
    objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
  });
  useEffect(() => {
    const next: PanelOpenState = {
      objectivesOpen, provincesOpen, openBuildCategory,
      advisorOpen: advisorOverlayOpen, bankOpen: bankOverlayOpen,
      bourseOpen: bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive), settingsOpen: settingsModalOpen,
      notificationsOpen, stockOpen, hudDetail,
      marketOpen: marketOverlayOpen, embassyOpen: embassyOverlayOpen,
      sharedOpen: sharedWorldOpen, worldMapOpen,
      designsOpen: designsStoreOpen, searchOpen: searchPanelOpen,
      searchQuery, officeTab: openOfficeTab, palaceOpen: palacePanelOpen,
      armedOpen: Boolean(activeBuildTheme || activeBridgeKind),
      infoOpen: infoTheme !== null,
    };
    const prev = prevFullPanelsRef.current;
    prevFullPanelsRef.current = next;
    for (const kind of resolveFullPanelOwner(prev, next).close)
      closeFullPanelByKind(kind);
    // closeFullPanelByKind only calls stable setters and a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectivesOpen, provincesOpen, openBuildCategory, advisorOverlayOpen, bankOverlayOpen, bourseModalOpen, settingsModalOpen, notificationsOpen, stockOpen, hudDetail, marketOverlayOpen, embassyOverlayOpen, sharedWorldOpen, worldMapOpen, designsStoreOpen, searchPanelOpen, searchQuery, openOfficeTab, palacePanelOpen]);
  const [resetSignal, setResetSignal] = useState(0);

  // ── Phone panel system (owner, 2026-12-05): below the lg breakpoint
  // the play screen holds ONE scene panel at a time. Opening a panel
  // closes the others, and opening any full-screen overlay first puts
  // the scene panels away, so nothing ever stacks, overlaps, or
  // resurfaces stale when an overlay closes. Desktop keeps its
  // multi-panel behaviour untouched — every rule here is gated on
  // isNarrow.
  const [isNarrow, setIsNarrow] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023.5px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023.5px)');
    const onChange = (e: MediaQueryListEvent) => setIsNarrow(e.matches);
    mq.addEventListener('change', onChange);
    setIsNarrow(mq.matches);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  // Rotating/resizing into the phone layout collapses the scene to at
  // most the inspector — the canvas chips and the build sheet go away.
  useEffect(() => {
    if (!isNarrow) return;
    setObjectivesOpen(false);
    setProvincesOpen(false);
    setOpenBuildCategory(null);
  }, [isNarrow]);

  const closeScenePanels = () => {
    setObjectivesOpen(false);
    setProvincesOpen(false);
    setOpenBuildCategory(null);
    setSelectedCubeId(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
  };
  // Full-screen overlays replace the scene panels on phones.
  const closeScenePanelsOnPhone = () => {
    if (isNarrow) closeScenePanels();
  };
  // V3.2510 Instinct live V3.2506: cancel (strip or
  // Escape) reopened nothing — arming had closed the
  // sheet, so the tutorial fell back to step 1
  // «افتح الغذاء» instead of the card. One shared
  // cancel clears the tool and returns the player to
  // the cancelled theme's sheet (bridge: armed-from
  // sheet), landing the guide on «اختر بطاقة».
  const cancelPlacement = () => {
    const back = buildCancelReturnCategory({
      theme: activeBuildTheme,
      bridge: activeBridgeKind !== null,
      armedCategory: armedCategoryRef.current,
    });
    const cancelledTheme = activeBuildTheme;
    const cancelledBridge = activeBridgeKind;
    setActiveBuildTheme(null);
    setActiveBridgeKind(null);
    setPendingLandBuild(null);
    setInspectedShortTheme(null);
    // V3.2512 audit: coin payment leaked across
    // cancel into the next arming.
    setPayWithCoins(false);
    armedCategoryRef.current = null;
    // Team audit conditions: reopen only when the
    // sheet is closed and no covering panel owns the
    // scene — never force-close another layer (one
    // press, one layer), never steal a sheet the
    // player is already browsing.
    const sceneFree = openBuildCategory === null &&
      !objectivesOpen && !provincesOpen &&
      !searchPanelOpen && !infoTheme &&
      !advisorOverlayOpen && !bankOverlayOpen &&
      !bourseModalOpen && !settingsModalOpen &&
      !notificationsOpen && !stockOpen &&
      !marketOverlayOpen && !embassyOverlayOpen &&
      !sharedWorldOpen && !worldMapOpen &&
      !designsStoreOpen && openOfficeTab === null &&
      !palacePanelOpen && hudDetail === null &&
      // V3.2513 team audit: seven covering layers
      // reachable while armed sat below armed-tool
      // in Escape order, so cancel reopened the
      // sheet under them (pulse unseen, stale after).
      !awayReport && !showLevel2Modal &&
      !showLevel3Modal && topBarLayer === null &&
      !bulkBuyMode && !visitingKingdom &&
      !adviceNoticeAr &&
      // V3.2516 team audit: Inspector cards sit below
      // armed-tool in Escape order (bridge arming /
      // citizen click leave them open over the tool);
      // cancel reopened the sheet under them, and on
      // phone force-cleared card+tool+sheet in one
      // press. Gate on visible truth: citizenInfo,
      // and a selected id that still has its cube
      // (stale id renders nothing, must not block).
      // Kingdom/palace already gated by palacePanelOpen.
      !citizenInfo &&
      (selectedCubeId === null ||
        !state.cubes.some((c) => c.id === selectedCubeId));
    if (back && sceneFree) {
      if (isNarrow) {
        setSelectedCubeId(null);
        clearCitizenSelection();
        setKingdomCardOpen(false);
      }
      // V3.2517: this return is delivered now — consume
      // a matching destination and mark the source so
      // closing the returned sheet mints no orphan pill.
      cancelReturnedCategoryRef.current = back;
      setLastPanel((current) =>
        current?.kind === 'build' &&
          current.category === back ? null : current);
      setOpenBuildCategory(back);
      // Land ON the card: pulse it in the sheet.
      setPulsingTheme(cancelledTheme);
      setPulsingBridgeKind(cancelledBridge);
    } else {
      setPulsingTheme(null);
      setPulsingBridgeKind(null);
    }
  };

  const handleToggleObjectives = () => {
    if (objectivesOpen) {
      setObjectivesOpen(false);
      return;
    }
    // V3.402 owner law: one big panel at a time — opening objectives
    // closes the build menu (and provinces) on every screen size.
    setOpenBuildCategory(null);
    if (isNarrow) {
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
    }
    setProvincesOpen(false);
    setObjectivesOpen(true);
  };

  const handleToggleProvinces = () => {
    if (provincesOpen) {
      setProvincesOpen(false);
      return;
    }
    if (isNarrow) {
      setOpenBuildCategory(null);
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
    }
    setObjectivesOpen(false);
    setProvincesOpen(true);
  };

  // Prompt 8 Shared World state (inert in local mode when firebaseConfig === null)
  const onlineConfigEnabled = isOnlineWorldEnabled();
  const [worldUser, setWorldUser] = useState<OnlineWorldUser | null>(null);
  const [myWorldKingdom, setMyWorldKingdom] = useState<WorldKingdom | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] =
    useState<CloudSyncStatus>('local-only');
  // V3.254: entry door gate — settled only when this user's cloud-save
  // check/download in bootstrapOnlineSession has finished or failed.
  const [entryCloudGate, setEntryCloudGate] = useState<EntryCloudGate | null>(null);
  // V3.2538: tutorial progress is per identity. worldUser null
  // is ambiguous (unresolved vs guest) until the first auth
  // callback, so the tutorial stays closed until auth resolves
  // — a signed-in king never opens the guest bucket.
  const [authResolved, setAuthResolved] = useState(false);
  const tutorialIdentity = !authResolved ? null
    : worldUser ? `uid:${worldUser.uid}` : 'guest';
  // V3.2543: entry proof belongs to the uid that entered.
  // A entering never opens B's tutorial while B's cloud
  // check is pending; B waits for its own gate or cap.
  // V3.2548: identity epoch — every uid switch advances
  // it, so a stale entry/timeout/bootstrap callback from
  // before the switch can neither mint proof nor settle
  // the gate for the returning uid (A->B->A).
  const [identityEpoch, setIdentityEpoch] = useState(0);
  const identityEpochRef = useRef(0);
  const [enteredProof, setEnteredProof] =
    useState<TutorialEntryProof | null>(null);
  const [tutorialGateTimedOutProof,
    setTutorialGateTimedOutProof] =
    useState<TutorialEntryProof | null>(null);
  const tutorialReady = tutorialIdentity !== null &&
    tutorialCloudGateReady(worldUser?.uid ?? null,
      entryCloudGate, enteredProof,
      tutorialGateTimedOutProof, identityEpoch);
  const tutorialGateTimerKeyValue = tutorialGateTimerKey(
    worldUser?.uid ?? null, identityEpoch, entered, tutorialReady);
  useEffect(() => {
    if (!tutorialGateTimerKeyValue || !worldUser) return;
    const uid = worldUser.uid;
    const epoch = identityEpoch;
    const t = window.setTimeout(() =>
      setTutorialGateTimedOutProof((prev) =>
        applyEntryTimeoutProof(prev, uid, epoch,
          identityEpochRef.current)),
      ENTRY_CLOUD_WAIT_CAP_MS);
    return () => window.clearTimeout(t);
    // Key identity only: a fresh user object for the
    // same uid must not rearm the cap (V3.2555).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tutorialGateTimerKeyValue]);
  useEffect(() => { if (tutorialIdentity) setDismissedPillKeys(loadAdvisorPillDismissals(tutorialIdentity)); }, [tutorialIdentity]);
  const tutorialIdentityRef = useRef<string | null>(null);
  // V3.383: mirrors `entered` for async bootstrap closures, and
  // remembers a uid whose newer cloud save arrived after entry —
  // while set, no upload may overwrite that cloud copy either.
  const enteredRef = useRef(false);
  const lateCloudDeferredUidRef = useRef<string | null>(null);
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const [worldBourse, setWorldBourse] = useState<WorldBourse | null>(null);
  const [worldBourseUsedToday, setWorldBourseUsedToday] = useState<
    Partial<Record<TradedResourceKey, number>>
  >({});
  const [worldKingdoms, setWorldKingdoms] = useState<WorldKingdom[]>([]);
  const [visitingKingdom, setVisitingKingdom] = useState<{ uid: string; nameAr: string; buildingsAr: string } | null>(null);
  // V3.1418: latch every place the player really opened; tutorial
  // practice rewards verify against these, never press alone.
  useEffect(() => {
    const now: [boolean, string][] = [
      [!!openBuildCategory, 'build-opened'],
      // V3.2082: category flag so a wrong category never
      // completes a tutorial open beat for another card.
      [!!openBuildCategory, `build-opened:${openBuildCategory}`],
      // V3.2065: choosing a building card is its own beat.
      [!!activeBuildTheme, `theme-chosen:${activeBuildTheme}`],
      // V3.2084: «ابنِ من هنا» finishes only on a real
      // building selection (placement mode), never on any
      // button press after the menu opened.
      [!!activeBuildTheme, 'build-used'],
      [infoTheme !== null, 'building-info-opened'],
      [advisorOverlayOpen, 'advisor-opened'],
      [objectivesOpen, 'objectives-opened'],
      [settingsModalOpen, 'settings-opened'],
      [bourseModalOpen, 'bourse-opened'],
      [marketOverlayOpen, 'market-opened'],
      [!!visitingKingdom, 'visit-opened'],
      [bankOverlayOpen, 'bank-opened'],
      [stockOpen, 'stock-opened'],
      [searchPanelOpen, 'search-opened'],
      [embassyOverlayOpen, 'embassy-opened'],
      [provincesOpen, 'provinces-opened'],
      [designsStoreOpen, 'diamond-opened'],
      [palacePanelOpen, 'palace-opened'],
      // V3.2095: door ≠ use — palace-opened is the palace
      // card alone; palace-used latches only on real
      // office entry (openOfficeTab a real office tab).
      [tutorialPalaceOfficeCounts(openOfficeTab), 'palace-used'],
      [notificationsOpen, 'notifications-opened'],
      [worldMapOpen, 'worldmap-opened'],
      [hudDetail === 'satisfaction', 'satisfaction-opened'],
      [hudDetail === 'gold', 'treasury-opened'],
    ];
    // V3.2523: edge-triggered — a panel already open at
    // tutorial restart must not re-latch its flag.
    const r = edgeOpenedFlags(openedPrevRef.current, now, openedFlags);
    openedPrevRef.current = r.on;
    if (r.fresh.length) setOpenedFlags((prev) => [...prev, ...r.fresh]);
  }, [openBuildCategory, activeBuildTheme, infoTheme, advisorOverlayOpen, objectivesOpen,
    settingsModalOpen, bourseModalOpen, marketOverlayOpen,
    visitingKingdom, bankOverlayOpen, stockOpen, searchPanelOpen,
    embassyOverlayOpen, provincesOpen, designsStoreOpen,
    palacePanelOpen, openOfficeTab, notificationsOpen, worldMapOpen, hudDetail,
    openedFlags]);
  // V3.2538: open from THIS identity's bucket; on identity
  // change drop the previous identity's lesson state first so
  // A's card never rides onto B/guest face.
  useEffect(() => {
    if (!entered || !tutorialReady || !tutorialIdentity) return;
    if (tutorialIdentityRef.current !== tutorialIdentity) {
      const switched = tutorialIdentityRef.current !== null;
      tutorialIdentityRef.current = tutorialIdentity;
      if (switched) {
        setJitStepId(null);
        setReplayStepId(null);
        setTutorialGuideOpen(false);
        setOpenedFlags([]);
      }
      const progress = loadTutorialProgress(tutorialIdentity);
      setTutorialOpen(!progress
        || progress.index < TUTORIAL_MAIN_STEPS.length);
    }
  }, [entered, tutorialReady, tutorialIdentity]);
  useEffect(() => {
    if (!entered || tutorialOpen || jitStepId || replayStepId) return;
    // V3.1437: «تخطي الكل» means no automatic step pops here.
    if (!tutorialReady || !tutorialIdentity) return;
    if (tutorialAutoStepsOff(loadTutorialProgress(tutorialIdentity))) return;
    const trigger = bourseModalOpen ? 'bourse'
      : marketOverlayOpen ? 'market'
      : visitingKingdom ? 'visit'
      : bankOverlayOpen ? 'bank'
      : stockOpen ? 'stock'
      : searchPanelOpen ? 'search'
      : embassyOverlayOpen ? 'embassy'
      : provincesOpen ? 'provinces'
      : designsStoreOpen ? 'diamond'
      : palacePanelOpen ? 'palace'
      : notificationsOpen ? 'notifications'
      : worldMapOpen ? 'worldmap' : null;
    if (!trigger) return;
    // V3.1418: current obstacle taught before the new system.
    const step = tutorialNextStep({
      obstacleId: deriveFirstStep(state, playerLevel).id,
      trigger,
      seen: loadTutorialProgress(tutorialIdentity)?.seen ?? [],
      claimed: state.tutorialClaimed ?? [],
    });
    if (step) setJitStepId(step.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, tutorialOpen, jitStepId, replayStepId, bourseModalOpen,
    marketOverlayOpen, visitingKingdom, bankOverlayOpen, stockOpen,
    searchPanelOpen, embassyOverlayOpen, provincesOpen,
    designsStoreOpen, palacePanelOpen, notificationsOpen,
    worldMapOpen, tutorialReady, tutorialIdentity]);
  const myPlayerId = worldUser?.uid ?? localPlayerId();
  // V3.24/V3.1053: visitors must see my CURRENT buildings. ONE
  // unified publish path (registry + verified shape) owns the
  // signature: it commits only after write+read-back succeed,
  // retries twice, then shows the owner the failure line below.
  // Nothing here pre-commits a signature or publishes twice.
  const [visitorPublishFailed, setVisitorPublishFailed] = useState(false);
  useEffect(() => onVisitorPublishState(setVisitorPublishFailed), []);
  useEffect(() => {
    if (!worldUser || absenceGateRef.current) return;
    const pos = myWorldKingdom
      ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
      : state.myWorldPos;
    void requestVisitorPublish(worldUser.uid, state, pos ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldUser, myWorldKingdom, state.cubes, state.visualSelection, state.population, state.bridges, state.citizens, state.totalMonths]);
  // Connection back: retry the still-uncommitted shape at once.
  useEffect(() => {
    if (!worldUser) return;
    const retry = () => {
      if (absenceGateRef.current) return;
      const latest = latestStateRef.current;
      const pos = myWorldKingdom
        ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
        : latest.myWorldPos;
      void requestVisitorPublish(worldUser.uid, latest, pos ?? null);
    };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [worldUser, myWorldKingdom]);
  // V3.93: server-stamped presence heartbeat while signed in and
  // visible, so a visitor can tell a live kingdom from a stale
  // published picture. Frozen while the absence gate is pending.
  useEffect(() => {
    if (!worldUser) return;
    const beat = () => {
      if (absenceGateRef.current) return;
      if (document.visibilityState !== 'visible') return;
      void heartbeatPresence(worldUser.uid);
    };
    beat();
    const id = window.setInterval(beat, 5 * 60_000);
    document.addEventListener('visibilitychange', beat);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', beat);
    };
  }, [worldUser]);
  // V3.34 live mutual visibility: kingdom 2 logging in / building /
  // changing skins appears beside kingdom 1 without a reload.
  // Bounded: one nearest-fetch per minute while the tab is visible.
  useEffect(() => {
    if (!worldUser) return;
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const pos = myWorldKingdom
        ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
        : state.myWorldPos ?? { wx: 0, wy: 0 };
      // V3.2461: capture (never bump) the uid generation — a slow
      // reply landing after sign-out/account-switch must not refill
      // the cleared neighbour list; bumping here would abort the
      // concurrent market/embassy refreshes sharing this token.
      const token = worldFetchTokenRef.current;
      void fetchWorldKingdomsNearest(pos, 200)
        .then((kingdoms) => {
          if (token !== worldFetchTokenRef.current) return;
          if (kingdoms.length) setWorldKingdoms((prev) => mergeWorldKingdoms(prev, kingdoms));
        })
        .catch(() => { /* next minute retries */ });
    };
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldUser, myWorldKingdom?.wx, myWorldKingdom?.wy]);
  // V3.35: visited kingdom always placed/rendered, any distance.
  const neighbourKingdoms = useMemo(() => neighbourPlacements(
    { ...(myWorldKingdom ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy } : state.myWorldPos ?? { wx: 0, wy: 0 }), uid: worldUser?.uid ?? null },
    worldKingdoms, visitingKingdom?.uid ?? null),
  [myWorldKingdom, state.myWorldPos, worldKingdoms, worldUser?.uid, visitingKingdom?.uid]);
  // V3.43: banner announces the SAME shape the engine renders,
  // live — a click-time snapshot went stale when a merge/fetch
  // updated his buildings, so announced != drawn.
  const visitingRecord = visitingKingdom
    ? worldKingdoms.find((k) => k.uid === visitingKingdom.uid)
    : undefined;
  const visitingBuildingsAr = visitingKingdom
    ? shapeBuildingSummaryAr(visitingRecord?.shape)
      || visitingKingdom.buildingsAr
    : '';
  // V3.803: each building type its own visual line under
  // 12 words (احمد law 2026-12-17); click-time fallback
  // summary splits on its own separator the same way.
  const visitingBuildingLinesAr = visitingKingdom
    ? (shapeBuildingSummaryLinesAr(visitingRecord?.shape).length
      ? shapeBuildingSummaryLinesAr(visitingRecord?.shape)
      : visitingBuildingsAr.split(' · ').filter(Boolean))
    : [];
  // V3.325: one honest visit view (kingdom/published/simulation)
  // over the same visitTruth the renderer uses; computed below
  // once presence + movement diagnostics are known.
  // V3.44 (owner): the visit is live/dynamic — everything the
  // owner does (build/demolish/skin/people/terrain) is heard in
  // its moment. One bounded listener pair on his docs, only
  // while visiting; leaving unsubscribes (Firestore quota).
  const visitingUid = visitingKingdom?.uid ?? null;
  // V3.49 movement proof refreshed 2x/s only while visiting;
  // V3.325: declared in plain player words, never the technical
  // mv/fr/susp/p0 counter on the player's face.
  const [, setVisitDiagTick] = useState(0);
  useEffect(() => {
    if (!visitingUid) return;
    const id = setInterval(() => setVisitDiagTick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [visitingUid]);
  const visitDiag = visitingKingdom ? getRenderDiagnostics() : null;
  const visitingView = visitingKingdom
    ? visitKingdomPublishedSimulationView(visitingRecord?.shape, {
        kingdomNameAr: visitingKingdom.nameAr,
        registryPopulation: visitingRecord?.population,
        registryUpdatedAt: visitingRecord?.updatedAt,
        patternPublished:
          visitingRecord?.shape?.land?.pattern !== null
          && visitingRecord?.shape?.land?.pattern !== undefined,
        presenceLabelAr: presenceStatusAr(
          visitingRecord?.presenceAt,
          trustedNowMs(),
        ).labelAr,
        movementMoved: visitDiag?.neighbourMoved ?? null,
      })
    : null;
  useEffect(() => {
    if (!visitingUid) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    void subscribeVisitedKingdom(visitingUid, (kingdom) => {
      setWorldKingdoms((prev) => applyVisitedKingdomUpdate(prev, kingdom));
    }).then((fn) => {
      if (cancelled) fn();
      else unsub = fn;
    }).catch(() => { /* minute refresh remains the fallback */ });
    return () => { cancelled = true; unsub?.(); };
  }, [visitingUid]);
  // Focus once his placement actually reaches the engine (the click
  // fires before React re-renders placements for a far kingdom).
  useEffect(() => {
    if (visitingKingdom) worldRef.current?.focusNeighbourKingdom(visitingKingdom.uid);
  }, [visitingKingdom, neighbourKingdoms]);
  const [marketListings, setMarketListings] = useState<MarketListing[]>([]);
  const [myMarketListings, setMyMarketListings] = useState<MarketListing[]>([]);
  const [pendingMarketClaimSilver, setPendingMarketClaimSilver] = useState(0);
  const [embassyAgreements, setEmbassyAgreements] = useState<EmbassyAgreement[]>([]);
  const [pendingEmbassyPaymentGold, setPendingEmbassyPaymentGold] = useState(0);
  const [worldNewsletter, setWorldNewsletter] = useState<WorldNewsletter | null>(null);
  const [worldPanelBusy, setWorldPanelBusy] = useState(false);
  // Update-guard busy mirror: once the king has entered, play itself
  // is busy — a confirmed update never auto-reloads mid-play (V3.1066:
  // return from a >5m hide used to reload him back to the entry
  // screen); the new build loads on his own manual reload/reopen.
  // Before entry, placement/modals still hold the stale-tab reload.
  useEffect(() => {
    setUpdateGuardBusy(
      entered ||
        activeBuildTheme !== null ||
        bourseModalOpen ||
        settingsModalOpen ||
        showLevel2Modal ||
        showLevel3Modal ||
        bankOverlayOpen ||
        advisorOverlayOpen ||
        marketOverlayOpen ||
        embassyOverlayOpen ||
        worldPanelBusy,
    );
  }, [
    entered,
    activeBuildTheme,
    bourseModalOpen,
    settingsModalOpen,
    showLevel2Modal,
    showLevel3Modal,
    bankOverlayOpen,
    advisorOverlayOpen,
    marketOverlayOpen,
    embassyOverlayOpen,
    worldPanelBusy,
  ]);
  const [authBusy, setAuthBusy] = useState(false);
  // Amendment B1(c): UI-local bulk land-purchase selection (never persisted)
  const [bulkBuyMode, setBulkBuyMode] = useState(false);
  const [bulkSelectedCubeIds, setBulkSelectedCubeIds] = useState<number[]>([]);

  const isOnlineSession = Boolean(onlineConfigEnabled && worldUser);
  // Developer mode (owner ruling 2026-12-05 22:01 + two-mode toggle
  // 2026-12-06 14:51): IDENTITY is the signed-in account alone; the
  // MODE is his persisted preference on that account only. Gates read
  // isDeveloperModeActive (identity AND mode == 'developer'); in
  // «لاعب عادي» every client path treats him exactly as a normal
  // player. The market block (14:54) reads IDENTITY ONLY — it applies
  // in both modes.
  const [devModePref, setDevModePref] = useState<DeveloperModePreference>(() =>
    readDeveloperModePreference()
  );
  const isDevIdentity = isDeveloperAccount(worldUser?.email);
  const isDeveloperModeActive = isDevIdentity && devModePref === 'developer';
  devActiveRef.current = isDeveloperModeActive;
  const effectiveGateLevel: 1 | 2 = isDeveloperModeActive ? 2 : mainObjectiveLevel;
  const devMarketBlocked = isDeveloperMarketBlocked(worldUser);
  const handleDevModeChange = (mode: DeveloperModePreference) => {
    setDevModePref(mode);
    writeDeveloperModePreference(mode);
  };
  // Admin console + own subscription + pricing config (fetch-on-open /
  // once per sign-in; no listeners anywhere).
  const [adminConsoleOpen, setAdminConsoleOpen] = useState(false);
  const [adminKingdoms, setAdminKingdoms] = useState<AdminKingdomRow[]>([]);
  const [adminAudit, setAdminAudit] = useState<AdminAuditEntry[]>([]);
  const [adminCodes, setAdminCodes] = useState<PromoCode[]>([]);
  const [adminGrants, setAdminGrants] = useState<AdminGrant[]>([]);
  // V3.364 referral: invited count + ready-to-claim grants
  // (manual press only; the auto-claim pump skips referral).
  const [referralInvitedCount, setReferralInvitedCount] =
    useState<number | null>(null);
  const [referralReadyGrants, setReferralReadyGrants] =
    useState<AdminGrant[]>([]);
  useEffect(() => { captureReferralRefFromUrl(); }, []);
  const refreshReferralState = (uid: string) => {
    void fetchReferralState(uid).then((r) => {
      setReferralInvitedCount(r.invitedCount);
      setReferralReadyGrants(r.readyGrants);
    }).catch(() => { /* keep last real state */ });
  };
  const handleClaimReferralGrant = (grantId: string) => {
    if (!worldUser) return;
    const uid = worldUser.uid;
    const epoch = ++referralEpochRef.current;
    void claimReferralGrant(uid, grantId).then((grant) => {
      if (grant) {
        dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });
        if (epoch === referralEpochRef.current) setReferralMessageAr('اتستلمت جائزة الإحالة واتسجلت في الدفتر.');
      } else {
        if (epoch === referralEpochRef.current) setReferralMessageAr('الجائزة ما اتستلمتش: يمكن اتستلمت أو الاتصال قطع. حدّث وحاول تاني.');
      }
      refreshReferralState(uid);
    }).catch(() => {
      if (epoch === referralEpochRef.current) setReferralMessageAr('الجائزة ما اتستلمتش — حاول تاني.');
    });
  };
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMessage, setAdminMessage] = useState<AdminMessage | null>(null);
  const [adminLoadError, setAdminLoadError] = useState<string | null>(null);
  const [adminLastRefreshAt, setAdminLastRefreshAt] = useState<number | null>(null);
  const [ownSubscription, setOwnSubscription] = useState<AdminSubscription | null>(null);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig | null>(null);
  const [pinnedBroadcast, setPinnedBroadcastState] = useState<{ title: string; body: string } | null>(null);
  const ownProActive =
    isSubscriptionProLive(ownSubscription, Date.now()) ||
    isPromoProLive(state, Date.now());
  const ownSuspended = ownSubscription?.suspended === true;

  // Player-side LIVE admin state (item 2 rebuild): own subscription
  // (a PRO activation/suspension reflects the moment it is written),
  // pricing, pinned broadcast, and unclaimed grants claimed
  // transactionally then applied as recorded ledger events. Bounded
  // listeners, all cleaned up on sign-out/unmount.
  useEffect(() => {
    if (!worldUser) {
      setOwnSubscription(null);
      return;
    }
    const uid = worldUser.uid;
    refreshReferralState(uid);
    dispatch({ type: 'EXPIRE_TEMP_GRANTS', now: Date.now() });
    let cancelled = false;
    let unsub: (() => void) | null = null;
    void subscribeOwnAdminState(uid, {
      onSubscription: (sub) => {
        if (cancelled) return;
        setOwnSubscription(sub);
        // Developer revocation of grant/code PRO (permanent included):
        // applied once per timestamp by the reducer.
        if (sub?.promoProRevokedAt) {
          dispatch({ type: 'REVOKE_PROMO_PRO', revokedAt: sub.promoProRevokedAt });
        }
      },
      onPricing: (pricing) => { if (!cancelled) setPricingConfig(pricing); },
      onPinned: (pinned) => { if (!cancelled) setPinnedBroadcastState(pinned); },
      onGrant: (grant) => {
        if (!cancelled) dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });
      },
      onError: () => { /* keep last real state; never fabricate */ },
    }).then((u) => {
      if (cancelled) u();
      else unsub = u;
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldUser?.uid]);
  const isWorldBourseActive = Boolean(
    onlineConfigEnabled && worldUser && worldBourse
  );
  const isWorldBourseActiveRef = useRef(isWorldBourseActive);
  isWorldBourseActiveRef.current = isWorldBourseActive;

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const worldBourseRef = useRef(worldBourse);
  worldBourseRef.current = worldBourse;
  const worldKingdomsRef = useRef(worldKingdoms);
  worldKingdomsRef.current = worldKingdoms;
  const embassyAgreementsRef = useRef(embassyAgreements);
  embassyAgreementsRef.current = embassyAgreements;
  const lastSavedTimeRef = useRef<number>(0);
  const idleSaveHandleRef = useRef<number | null>(null);
  // Forced synchronous save of the latest state. Returns false when
  // the write did not reach storage (or the absence gate is still
  // unsettled), so callers — above all the update guard — never
  // reload over an unsaved change. lastSavedTime advances only on
  // a successful write.
  type FlushOrigin = Extract<
    SaveWriteSource,
    | 'autosave-idle'
    | 'visibility-hidden'
    | 'beforeunload'
    | 'identity-swap-preflush'
    | 'update-guard'
  >;
  const flushSaveNow = (origin: FlushOrigin): boolean => {
    if (absenceGateRef.current) {
      // V3.2726: a gate refusal is named, not silent — no write ran.
      recordSaveWrite({
        source: origin,
        beforeBytes: null,
        afterBytes: null,
        beforeChars: null,
        afterChars: null,
        ok: false,
        readBack: 'skipped',
        writeMs: 0,
        readBackMs: null,
        day: latestStateRef.current.day,
        totalMonths: latestStateRef.current.totalMonths,
        population: latestStateRef.current.population,
      });
      return false;
    }
    if (saveGameToStorage(latestStateRef.current, origin)) {
      lastSavedTimeRef.current = Date.now();
      setLocalSaveFailed(false);
      return true;
    }
    setLocalSaveFailed(true);
    return false;
  };
  const lastSyncedMonthRef = useRef<number>(state.totalMonths);
  // V3.460: one restored-pending-import attempt per account+month.
  const pendingFoodImportAttemptRef = useRef<string | null>(null);
  const worldBourseDayRef = useRef<number | null>(null);
  // QW4 golden save: the settings surface shows the verified slot; the
  // auto snapshot watches totalMonths cross a month boundary.
  const [goldenMeta, setGoldenMeta] = useState<GoldenSaveMeta | null>(null);
  const [goldenTampered, setGoldenTampered] = useState(false);
  const refreshGoldenMeta = () => {
    const res = readGoldenSave();
    if (res.status === 'ok') {
      const { kind, gameDay, totalMonths, savedAt } = res.record;
      setGoldenMeta({ kind, gameDay, totalMonths, savedAt });
      setGoldenTampered(false);
    } else {
      setGoldenMeta(null);
      setGoldenTampered(res.status === 'tampered');
    }
  };

  // B13: session-only time speed (pause / 1x / 2x / 4x). The setting
  // lives ONLY in this component's state — never in GameState and
  // never serialized — so a reload restarts at 1x, and offline
  // progress (real save-timestamp deltas) can never be accelerated.
  const [timeSpeed, setTimeSpeed] = useState<TimeSpeed>(DEFAULT_TIME_SPEED);
  const timeSpeedRef = useRef<TimeSpeed>(DEFAULT_TIME_SPEED);
  timeSpeedRef.current = timeSpeed;

  // Entry experience: reaching this mount effect proves the initial state
  // was computed above (local save read, integrity check, hydrate, offline
  // progress) and the first render committed — the loading screen's "save"
  // milestone listens for exactly this.
  useEffect(() => {
    window.__noorStateReady = true;
    window.dispatchEvent(new Event('noor:state-ready'));
  }, []);

  // Single 1000ms real-time tick interval — NEVER pauses when panels or modals are open.
  // The interval itself always runs (net sync and saves ride their own
  // effects); the B13 speed only decides how many ordinary simulation
  // TICKs each real second carries — 0 at pause, so the world waits.
  useEffect(() => {
    // V3.475: plan from elapsed wall time with a sub-second carry.
    // setInterval slips under load; one tick per firing ran the
    // world at ~0.54x live while cycle ETAs promised real seconds
    // (Instinct forest counter). Catch-up is bounded in the pure
    // planner; absence settlement owns long hidden spans.
    let lastMs = Date.now();
    let carryMs = 0;
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      const elapsedMs = nowMs - lastMs;
      lastMs = nowMs;
      if (absenceGateRef.current) { carryMs = 0; return; }
      const plan = planElapsedTicks(timeSpeedRef.current, elapsedMs, carryMs);
      carryMs = plan.carryMs;
      for (let i = 0; i < plan.ticks; i += 1) {
        dispatch({
          type: 'TICK',
          skipLocalBourseRoll: isWorldBourseActiveRef.current,
          now: nowMs,
        });
      }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  // V3.93 trusted absence gate. The stored save settles only from
  // an external clock sample + its own trusted anchor; a moved
  // device clock grants nothing. While pending, tick/save/cloud
  // above stay frozen so the anchor cannot be overwritten.
  const settleAbsenceGate = (sample: TrustedTimeSample | null) => {
    const gate = absenceGateRef.current;
    if (!gate) return;
    const result = simulateOfflineProgress(gate.saved, Date.now(), {
      trustedSample: sample,
      deviceNowMs: Date.now(),
      legacySimulation: false,
    });
    if (result.absenceWindow.pending) {
      setAbsenceGate({
        ...gate, status: 'untrusted', shownUntrusted: true,
        report: result.awayReport,
      });
      return;
    }
    // V3.2351: persist the settled save BEFORE closing the gate.
    // Ignoring a failed write left the old anchor in storage, so
    // the same absence window settled again on the next entry.
    if (!saveGameToStorage(hydrateGameState(result.restored), 'absence-settle')) {
      setLocalSaveFailed(true);
      setAbsenceGate({
        ...gate,
        status: 'untrusted',
        shownUntrusted: true,
        report: result.awayReport
          ? {
              ...result.awayReport,
              absence: result.awayReport.absence
                ? {
                    ...result.awayReport.absence,
                    declarationAr:
                      'ما قدرناش نحفظ غيبتك.\nلسه ما اتسجلتش.\nفضّي مساحة وجرّب تاني.',
                  }
                : result.awayReport.absence,
            }
          : result.awayReport,
      });
      return;
    }
    setLocalSaveFailed(false);
    absenceGateRef.current = null;
    setAbsenceGate(null);
    dispatch({
      type: 'APPLY_CLOUD_SAVE',
      save: result.restored,
      toastMessage: 'اتحسبت غيبتك بالوقت الصح',
    });
    if (shouldShowAwayReport(result.awayReport, dismissedAwayReportRef.current)) setAwayReport(result.awayReport);
  };
  // V3.2371: one in-flight sample at a time (boot/interval/
  // visibility/manual must not stack retry loops), and bounded
  // retries only when the absence gate will actually pend on a
  // null sample — background refresh stays a single attempt.
  // V3.2375: the refresher upgrades in flight — an urgent
  // bootstrap request no longer inherits a background
  // attempts=1 promise, and a settleGate join is not dropped.
  const trustedRefresherRef = useRef<ReturnType<
    typeof createTrustedTimeRefresher> | null>(null);
  if (!trustedRefresherRef.current) {
    trustedRefresherRef.current = createTrustedTimeRefresher({
      fetchSample: (attempts) => fetchTrustedTimeSample({ attempts }),
      onSample: (sample, settleGate) => {
        if (sample) noteTrustedTimeSample(sample);
        if (settleGate && absenceGateRef.current) {
          settleAbsenceGate(sample);
        }
      },
    });
  }
  const refreshTrustedClock = (settleGate: boolean, urgent = false) => {
    const gate = absenceGateRef.current;
    const gatePending =
      settleGate &&
      gate !== null &&
      !gate.saved.absenceForfeitPendingAnchor &&
      Math.abs(Date.now() - gate.saved.lastSavedAt) >= 60_000;
    return trustedRefresherRef.current!(
      gatePending || urgent ? 3 : 1, settleGate);
  };
  useEffect(() => {
    void refreshTrustedClock(true);
    const id = window.setInterval(() => {
      void refreshTrustedClock(true);
    }, 5 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshTrustedClock(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleAbsenceRetry = () => {
    setAbsenceGate((gate) =>
      gate ? { ...gate, status: 'checking' } : gate
    );
    void refreshTrustedClock(true);
  };
  const handleAbsenceForfeit = () => {
    const gate = absenceGateRef.current;
    if (!gate) return;
    // V3.279: record the waiver in the save BEFORE closing the gate.
    // With trusted time known, the anchor moves to now; offline, the
    // pending-anchor mark makes the first later trusted sample the
    // anchor — the waived window can never settle on a later entry.
    const trustedNow = trustedNowMs();
    const forfeitedState =
      trustedNow !== null
        ? {
            ...latestStateRef.current,
            trustedSavedAt: trustedNow,
            absenceForfeitPendingAnchor: undefined,
          }
        : {
            ...latestStateRef.current,
            absenceForfeitPendingAnchor: true,
          };
    if (!saveGameToStorage(forfeitedState, 'absence-forfeit')) {
      // The waiver did not stick; keep the gate and say so plainly
      // instead of claiming a decision the save never recorded.
      setLocalSaveFailed(true);
      setAbsenceGate({
        ...gate,
        status: 'untrusted',
        shownUntrusted: true,
        report: gate.report
          ? {
              ...gate.report,
              absence: gate.report.absence
                ? {
                    ...gate.report.absence,
                    declarationAr:
                      'ما قدرناش نحفظ قرارك.\nلسه ما اتسجلش.\nفضّي مساحة وجرّب تاني.',
                  }
                : gate.report.absence,
            }
          : gate.report,
      });
      return;
    }
    setLocalSaveFailed(false);
    dispatch({
      type: 'FORFEIT_PENDING_ABSENCE',
      trustedNowMs: trustedNow,
    });
    absenceGateRef.current = null;
    setAbsenceGate(null);
    if (gate.report && shouldShowAwayReport(gate.report, dismissedAwayReportRef.current)) {
      setAwayReport({
        ...gate.report,
        absence: gate.report.absence
          ? {
              ...gate.report.absence,
              declarationAr:
                trustedNow !== null
                  ? 'دخلت من غير ما تتحسب غيبتك.\nالمدة دي مش هتتحسب بعدين.\nالغيبة الجاية تتحسب من دلوقتي.'
                  : 'دخلت من غير ما تتحسب غيبتك.\nالمدة دي مش هتتحسب بعدين.\nالغيبة الجاية تتحسب من رجوع النت.',
            }
          : gate.report.absence,
      });
    }
  };

  // Element 1.1: Subscribe to Firebase Auth ONLY when firebaseConfig is non-null
  useEffect(() => {
    if (!onlineConfigEnabled) { setAuthResolved(true); return; }
    let active = true;
    let unsub: (() => void) | null = null;
    void subscribeAuthState((u) => {
      if (!active) return;
      // V3.2538: legacy tutorial migration while the cloud-slot
      // marker still names the previous owner, before any
      // bootstrap marker write for the arriving identity.
      migrateLegacyTutorialProgress(u?.uid ?? null, readCloudSlotOwnerUid()); migrateLegacyAdvisorPillDismissals(u?.uid ?? null, readCloudSlotOwnerUid());
      // V3.2548: a uid switch advances the identity epoch
      // and kills prior proof, so returning A->B->A cannot
      // reopen A's tutorial on stale proof — and a stale
      // callback from the old epoch cannot re-mint it.
      // Same-uid callback (token refresh) keeps its epoch.
      if ((u?.uid ?? null) !== worldFetchUidRef.current) {
        identityEpochRef.current++;
        setIdentityEpoch(identityEpochRef.current);
        setEnteredProof(null);
        setTutorialGateTimedOutProof(null);
      }
      setWorldUser(u);
      setAuthResolved(true);
      // V3.2459: any uid change invalidates in-flight market/
      // embassy refreshes of the previous account (see the token
      // declaration); drop their shared busy flag too, since a
      // stale finally no longer clears it.
      if ((u?.uid ?? null) !== worldFetchUidRef.current) {
        worldFetchUidRef.current = u?.uid ?? null;
        worldFetchTokenRef.current++;
        setWorldPanelBusy(false);
      }
      if (!u) {
        setMyWorldKingdom(null);
        setWorldBourse(null);
        setWorldBourseUsedToday({});
        setWorldKingdoms([]);
        setMarketListings([]);
        setMyMarketListings([]);
        setPendingMarketClaimSilver(0);
        setEmbassyAgreements([]);
        setPendingEmbassyPaymentGold(0);
        // V3.2456: invalidate any in-flight notifications fetch so a
        // slow reply cannot rewrite the previous account's dues over
        // this clearing for the guest; drop its loading flag too
        // (the fetch finally only clears it for the current token).
        actionFetchToken.current++;
        setActionLoading(false);
        // V3.2458: same invalidation for the developer-news fetch —
        // a slow reply landing after sign-out (even after reopening
        // as guest) must not rewrite the list/unread badge over the
        // guest face; drop its loading flag for the same reason.
        devNewsFetchToken.current++;
        setDevNewsLoading(false);
        setWorldNewsletter(null);
        setWorldPanelError(null);
        setCloudSyncStatus('local-only');
        setEntryCloudGate(null);
        worldBourseDayRef.current = null;
      }
    }).then((fn) => {
      if (active) unsub = fn;
      else fn();
    }).catch(() => {
      // V3.2538: auth service failure resolves as guest face —
      // the tutorial must not stay dead forever.
      if (active) setAuthResolved(true);
    });
    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [onlineConfigEnabled]);

  // Elements 1.2, 2.1, 3.1-3.2: On sign-in -> cloud download check, kingdom register/BFS spawn, world bourse subscribe
  useEffect(() => {
    if (!onlineConfigEnabled || !worldUser || absenceGate) return;
    const gateEpoch = identityEpochRef.current;
    let active = true;
    let unsubBourse: (() => void) | null = null;

    const bootstrapOnlineSession = async () => {
      // V3.2374: cloud settle reads the held sample directly and
      // this bootstrap never reruns when a late sample lands, so
      // await an urgent sample first when none is held yet
      // (ChatGPT GO race; same root as the absence gate).
      if (!currentTrustedTimeSample()) {
        await refreshTrustedClock(false, true);
        if (!active) return;
      }
      setCloudSyncStatus('pending');
      setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'pending', epoch: gateEpoch }, identityEpochRef.current));
      let workingState = latestStateRef.current;
      let cloudReadFailed = false;
      // V3.383: a newer cloud save that lands after entry is
      // deferred and declared — never applied over live progress,
      // and the device kingdom is never uploaded over it.
      const deferLateCloudSave = (): boolean => {
        if (lateCloudSaveDecision(enteredRef.current) !== 'defer-declared') return false;
        lateCloudDeferredUidRef.current = worldUser.uid;
        cloudReadFailed = true;
        setCloudSyncStatus('failed');
        setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
        setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);
        return true;
      };

      // Entry experience (2026-12-05): cross-user guard — never mix two
      // users' saves on one device. If this browser's local slot is marked
      // as a DIFFERENT uid's kingdom, the local contents are not this
      // user's to play or to upload: adopt THIS user's own cloud save
      // however old it is, or — when they have none — grant a fresh
      // kingdom of their own. The marked owner's kingdom survives intact
      // in their own cloud (the marker is only ever written after an
      // adopt or a conversion, both of which mean their cloud copy exists
      // or their local slot was knowingly claimed below).
      const slotOwnerUid = readCloudSlotOwnerUid();
      if (slotOwnerUid && slotOwnerUid !== worldUser.uid) {
        const ownCloud = await downloadCloudSave(worldUser.uid);
        if (!active) return;
        if (ownCloud.status === 'failed') {
          // A failed read is not proof of absence: do not grant a fresh
          // kingdom, claim the slot, or upload the stranger's local save.
          setCloudSyncStatus('failed');
          setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
          setAuthError('تعذر قراءة حفظ حسابك — لم نغيّر مملكتك، حاول تاني');
          return;
        }
        if (ownCloud.status === 'found') {
          if (deferLateCloudSave()) return;
          const settledCloud = simulateOfflineProgress(
            ownCloud.save,
            Date.now(),
            {
              trustedSample: currentTrustedTimeSample(),
              deviceNowMs: Date.now(),
              legacySimulation: false,
            }
          );
          if (settledCloud.absenceWindow.pending) {
            setCloudSyncStatus('local-only');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            return;
          }
          const hydrated = hydrateGameState(settledCloud.restored);
          // V3.2722: preserve the replaced owner's exact local
          // bytes before dispatch can autosave over the slot.
          if (!flushSaveNow('identity-swap-preflush')) {
            setLocalSaveFailed(true);
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
            return;
          }
          const backup = backupLocalSaveBeforeIdentitySwap({
            reason: 'cross-user-cloud-adopt',
            slotOwnerUid,
            incomingUid: worldUser.uid,
            before: {
              totalMonths: latestStateRef.current.totalMonths,
              day: latestStateRef.current.day,
              population: latestStateRef.current.population,
            },
          });
          if (!backup.ok) {
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
            return;
          }
          if (!saveGameToStorage(hydrated, 'identity-swap')) {
            setLocalSaveFailed(true);
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ مملكتك على الجهاز — لم نغيّر مملكتك، حاول تاني');
            return;
          }
          recordIdentitySwapAfter(backup, {
            totalMonths: hydrated.totalMonths,
            day: hydrated.day,
            population: hydrated.population,
          });
          if (shouldShowAwayReport(settledCloud.awayReport, dismissedAwayReportRef.current)) setAwayReport(settledCloud.awayReport);
          workingState = hydrated;
          lastSyncedMonthRef.current = hydrated.totalMonths;
          dispatch({
            type: 'APPLY_CLOUD_SAVE',
            save: settledCloud.restored,
            toastMessage: CLOUD_SYNC_TOAST_AR,
          });
        } else {
          // V3.383: granting a fresh kingdom after entry would
          // wipe live progress just like a late cloud apply.
          if (deferLateCloudSave()) return;
          const freshNow = Date.now();
          // Complaints FIX 4: same as the first-launch path — a cloud
          // account with no kingdom starts with the learning flag ON.
          const fresh = createFreshGameState(freshNow, freshNow, undefined, true, undefined, true);
          if (!flushSaveNow('identity-swap-preflush')) {
            setLocalSaveFailed(true);
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
            return;
          }
          const backup = backupLocalSaveBeforeIdentitySwap({
            reason: 'cross-user-fresh-grant',
            slotOwnerUid,
            incomingUid: worldUser.uid,
            before: {
              totalMonths: latestStateRef.current.totalMonths,
              day: latestStateRef.current.day,
              population: latestStateRef.current.population,
            },
          });
          if (!backup.ok) {
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
            return;
          }
          if (!saveGameToStorage(fresh, 'identity-swap')) {
            setLocalSaveFailed(true);
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ مملكتك على الجهاز — لم نغيّر مملكتك، حاول تاني');
            return;
          }
          recordIdentitySwapAfter(backup, {
            totalMonths: fresh.totalMonths,
            day: fresh.day,
            population: fresh.population,
          });
          workingState = fresh;
          lastSyncedMonthRef.current = fresh.totalMonths;
          dispatch({
            type: 'APPLY_CLOUD_SAVE',
            save: serializeGameState(fresh, freshNow),
            toastMessage: 'بدأت مملكة جديدة لحسابك على هذا الجهاز',
          });
        }
        writeCloudSlotOwnerUid(worldUser.uid);
      } else {
        // Element 2.1: Download cloud save ONLY if cloud.totalMonths > local.totalMonths
        const cloudDownload = await downloadCloudSaveIfNewer(worldUser.uid, {
          totalMonths: workingState.totalMonths,
          progressSeconds: workingState.clock?.totalGameSeconds ?? 0,
          updatedAt: readLastSavedAtMarker() ?? 0,
        });
        if (!active) return;
        if (cloudDownload.status === 'failed') {
          cloudReadFailed = true;
          setCloudSyncStatus('failed');
          setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
          setAuthError('تعذر قراءة حفظ حسابك — مملكتك على الجهاز كما هي');
        }
        if (cloudDownload.status === 'newer') {
          if (deferLateCloudSave()) return;
          const settledCloud = simulateOfflineProgress(
            cloudDownload.save,
            Date.now(),
            {
              trustedSample: currentTrustedTimeSample(),
              deviceNowMs: Date.now(),
              legacySimulation: false,
            }
          );
          if (settledCloud.absenceWindow.pending) {
            setCloudSyncStatus('local-only');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            return;
          }
          const hydrated = hydrateGameState(settledCloud.restored);
          // V3.2722: only a guest slot is identity-replaced here;
          // same-owner newer adoption keeps its existing fast path.
          let backup: ReturnType<typeof backupLocalSaveBeforeIdentitySwap> | null = null;
          if (!slotOwnerUid) {
            if (!flushSaveNow('identity-swap-preflush')) {
              setLocalSaveFailed(true);
              setCloudSyncStatus('failed');
              setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
              setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
              return;
            }
            backup = backupLocalSaveBeforeIdentitySwap({
              reason: 'cloud-newer-adopt',
              slotOwnerUid,
              incomingUid: worldUser.uid,
              before: {
                totalMonths: latestStateRef.current.totalMonths,
                day: latestStateRef.current.day,
                population: latestStateRef.current.population,
              },
            });
            if (!backup.ok) {
              setCloudSyncStatus('failed');
              setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
              setAuthError('تعذر حفظ نسخة احتياطية — مملكتك لم تتغير، حاول تاني');
              return;
            }
          }
          if (!saveGameToStorage(hydrated, 'identity-swap')) {
            setLocalSaveFailed(true);
            setCloudSyncStatus('failed');
            setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }, identityEpochRef.current));
            setAuthError('تعذر حفظ مملكتك على الجهاز — لم نغيّر مملكتك، حاول تاني');
            return;
          }
          if (backup) {
            recordIdentitySwapAfter(backup, {
              totalMonths: hydrated.totalMonths,
              day: hydrated.day,
              population: hydrated.population,
            });
          }
          if (shouldShowAwayReport(settledCloud.awayReport, dismissedAwayReportRef.current)) setAwayReport(settledCloud.awayReport);
          workingState = hydrated;
          lastSyncedMonthRef.current = hydrated.totalMonths;
          dispatch({
            type: 'APPLY_CLOUD_SAVE',
            save: settledCloud.restored,
            toastMessage: CLOUD_SYNC_TOAST_AR,
          });
        }
        // The slot now holds this user's kingdom — adopted from their
        // cloud, already theirs, or an unmarked guest kingdom converted
        // by this first sign-in — so mark it theirs.
        writeCloudSlotOwnerUid(worldUser.uid);
      }

      // V3.254: check/download/apply settled — the entry door may open
      // now (a failed read above stays failed and visible there).
      if (!cloudReadFailed) {
        setEntryCloudGate((prev) => applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'ready', epoch: gateEpoch }, identityEpochRef.current));
      }

      // Honest sync status: hydration finishing is not proof of a cloud
      // copy. Upload the established working state and only then claim
      // «محفوظة»; a failed read above stays failed and is not overwritten
      // by an upload that could clobber a newer unseen cloud copy.
      // V3.364: a pending referral registers HERE, before any
      // cloud upload creates cloudKingdoms/{uid} — the referral
      // transaction creates that first doc itself. Behind the
      // unpublished-rules gate this is a no-op write-wise.
      let referralRegistered = false;
      if (!cloudReadFailed) {
        const reg = await registerPendingReferral(worldUser, workingState);
        if (!active) return;
        if (reg.status === 'registered') {
          referralRegistered = true;
          setReferralMessageAr('اتسجلت الدعوة: جائزتك جاهزة في الإعدادات، اضغط «استلم الجائزة» بنفسك.');
          refreshReferralState(worldUser.uid);
        } else if (reg.status === 'rejected' || reg.status === 'failed') {
          setReferralMessageAr(reg.reasonAr);
        }
      }
      if (!cloudReadFailed && !referralRegistered) {
        const proofUpload = await uploadCloudSave(worldUser.uid, workingState);
        if (!active) return;
        setCloudSyncStatus(proofUpload.ok ? 'synced' : 'failed');
        if (!proofUpload.ok) {
          setAuthError('تعذر حفظ مملكتك في حسابك — مملكتك على الجهاز كما هي');
        }
      } else if (referralRegistered) {
        setCloudSyncStatus('synced');
      }

      // V3.19: neighbours must be fetched around my REGISTERED
      // position — the pre-registration state pos can be null/stale,
      // which fetched kingdoms around the origin and hid the brother
      // standing right beside me.
      let registeredPos = workingState.myWorldPos ?? { wx: 0, wy: 0 };
      // Element 1.2: Register or refresh worldKingdoms/{uid} with deterministic BFS spawn
      try {
        const { kingdom } = await registerOrLoadWorldKingdom(
          worldUser,
          workingState
        );
        if (!active) return;
        registeredPos = { wx: kingdom.wx, wy: kingdom.wy };
        setMyWorldKingdom(kingdom);
        dispatch({
          type: 'SET_WORLD_PROFILE',
          myWorldPos: { wx: kingdom.wx, wy: kingdom.wy },
          kingdomNameAr: kingdom.nameAr,
          rulerName: kingdom.rulerName,
        });
      } catch (err) {
        if (active) {
          setAuthError(
            playerAuthErrorAr(err, 'تعذر تسجيل المملكة في العالم المشترك')
          );
        }
      }

      // Element 3.1 & 3.2: Ensure/roll World Bourse and subscribe to live world prices
      const initialBourse = await ensureAndRollWorldBourse(Date.now());
      if (!active) return;
      if (initialBourse) {
        setWorldBourse(initialBourse);
        worldBourseDayRef.current = initialBourse.day;
        dispatch({
          type: 'SYNC_WORLD_BOURSE',
          prices: initialBourse.prices,
          previousPrices: initialBourse.previousPrices,
          inflationIndex: initialBourse.inflationIndex,
        });
        const usage = await fetchMyWorldBourseUsage(
          worldUser.uid,
          initialBourse.day
        );
        if (active) setWorldBourseUsedToday(usage);
      }

      unsubBourse = await subscribeWorldBourse((nextBourse) => {
        if (!active) return;
        const prevDay = worldBourseDayRef.current;
        setWorldBourse(nextBourse);
        worldBourseDayRef.current = nextBourse.day;
        dispatch({
          type: 'SYNC_WORLD_BOURSE',
          prices: nextBourse.prices,
          previousPrices: nextBourse.previousPrices,
          inflationIndex: nextBourse.inflationIndex,
        });
        if (prevDay !== null && prevDay !== nextBourse.day) {
          setWorldBourseUsedToday({});
        }
      });

      if (active) {
        // Hydrate Shared World directory, market, embassies, visas & daily newsletter
        const myPosNow = registeredPos;
        const epochDay = getWorldEpochDay(Date.now());
        const [
          nearestKingdoms,
          agreements,
          activeListings,
          mineListings,
          claimSilver,
          embassyPayGold,
        ] = await Promise.all([
          fetchWorldKingdomsNearest(myPosNow, 200),
          fetchMyEmbassyAgreements(worldUser.uid),
          fetchActiveMarketListings(epochDay),
          fetchMyMarketListings(worldUser.uid),
          fetchMyMarketClaimSilver(worldUser.uid),
          fetchMyEmbassyPayment(worldUser.uid),
        ]);
        if (!active) return;

        setWorldKingdoms((prev) => mergeWorldKingdoms(prev, nearestKingdoms));
        // V3.360: null = fetch failed/unknown — keep the known list
        // and let reconcile preserve plot markers instead of wiping.
        if (agreements !== null) setEmbassyAgreements(agreements);
        setMarketListings(activeListings);
        setMyMarketListings(mineListings);
        setPendingMarketClaimSilver(claimSilver);
        setPendingEmbassyPaymentGold(embassyPayGold);

        const reconciledPlots = reconcileEmbassyPlots(
          workingState.embassyPlots,
          agreements,
          worldUser.uid,
          workingState.cubes,
          workingState.camp.cubeId
        );
        dispatch({ type: 'SET_EMBASSY_PLOTS', plots: reconciledPlots });

        const awayWorldLines: string[] = [];

        // Return any expired market listings
        const expiredReturns = await checkMarketReturnsDue(worldUser.uid, epochDay);
        if (!active) return;
        let returnedUnitsTotal = 0;
        for (const item of expiredReturns.items) {
          if (item.qty <= 0) continue;
          returnedUnitsTotal += item.qty;
          dispatch({
            type: 'RETURN_MARKET_STOCK',
            resource: item.resource,
            qty: item.qty,
            receiptId: item.receiptId,
            toastMessage: `استرداد ${unitsObjectCountAr(item.qty)} ${STRINGS.resources[item.resource]} بعد انتهاء العرض`,
          });
          awayWorldLines.push(
            `عادت ${unitsCountAr(item.qty)} ${STRINGS.resources[item.resource]} من عرض منتهي في السوق العالمي`
          );
        }

        // Receive pending granted visas (atomic granted -> received)
        const arrivedVisas = await receiveGrantedVisas(worldUser.uid);
        if (!active) return;
        if (arrivedVisas.length > 0) {
          dispatch({ type: 'APPLY_VISA_ARRIVALS', arrivals: arrivedVisas });
          awayWorldLines.push(
            `وصل ${travelersCountAr(arrivedVisas.length)} بتأشيرة من الممالك المجاورة`
          );
        }

        if (claimSilver > 0) {
          awayWorldLines.push(`لديك ${formatSilverAr(claimSilver)} مستحقات مبيعات السوق العالمي بانتظار التحصيل`);
        }
        if (embassyPayGold > 0) {
          awayWorldLines.push(`لديك ${embassyPayGold} ذهب عائد استضافة سفارات بانتظار التحصيل`);
        }

        if (awayWorldLines.length > 0) {
          setAwayReport((prev) =>
            prev
              ? {
                  ...prev,
                  worldSummary: {
                    feesPaid: prev.worldSummary?.feesPaid ?? 0,
                    arrearsAdded: prev.worldSummary?.arrearsAdded ?? 0,
                    settlementsPaid: prev.worldSummary?.settlementsPaid ?? 0,
                    settlementsCollected: prev.worldSummary?.settlementsCollected ?? 0,
                    visasDeparted: prev.worldSummary?.visasDeparted ?? 0,
                    visasArrived:
                      (prev.worldSummary?.visasArrived ?? 0) + arrivedVisas.length,
                    marketReturnsUnits:
                      (prev.worldSummary?.marketReturnsUnits ?? 0) + returnedUnitsTotal,
                    lines: [
                      ...(prev.worldSummary?.lines ?? []),
                      ...awayWorldLines,
                    ],
                  },
                }
              : prev
          );
        }

        const activeEmbCount = (agreements ?? []).filter((a) => a.status === 'active').length;
        const nl = await fetchOrCreateDailyWorldNewsletter({
          epochDay,
          localState: workingState,
          worldBourse: initialBourse,
          kingdoms: nearestKingdoms,
          activeEmbassiesCount: activeEmbCount,
        });
        if (active && nl) {
          setWorldNewsletter(nl);
        }

      }
    };

    void bootstrapOnlineSession();
    return () => {
      active = false;
      if (unsubBourse) unsubBourse();
    };
  }, [onlineConfigEnabled, worldUser, absenceGate]);

  // V3.460: a citizen food import left pending by a reload (the
  // month was already synced on entry, so the month sync below
  // never re-runs for it) is attempted once per account+month with
  // the same idempotency op the month sync uses — citizens already
  // paid the import sink toward it.
  useEffect(() => {
    if (!onlineConfigEnabled || !worldUser || absenceGateRef.current) return;
    const snapshot = state;
    if (snapshot.totalMonths > lastSyncedMonthRef.current) return;
    if ((snapshot.lastImportedFoodUnits ?? 0) <= 0) return;
    if (snapshot.lastMonthStats.importSink <= 0) return;
    const attemptKey = `${worldUser.uid}:${snapshot.totalMonths}`;
    if (pendingFoodImportAttemptRef.current === attemptKey) return;
    pendingFoodImportAttemptRef.current = attemptKey;
    let cancelled = false;
    void (async () => {
      const importOp = `citizenImport:${snapshot.totalMonths}`;
      const importRes = await executeOnlineCitizenFoodImport({
        buyerUid: worldUser.uid,
        myReputation: snapshot.reputation,
        neededUnits: snapshot.lastImportedFoodUnits ?? 0,
        availableCitizenImportSilver: snapshot.lastMonthStats.importSink * 100,
        currentWorldDay: getWorldEpochDay(Date.now()),
        idempotencyKey: pendingMarketKey(worldUser.uid, importOp),
      });
      if (
        !cancelled &&
        importRes.boughtQty > 0 &&
        importRes.buyerPaysSilver > 0 &&
        !(
          importRes.receiptId &&
          latestStateRef.current.appliedMarketReceiptIds.includes(importRes.receiptId)
        )
      ) {
        dispatch({
          type: 'SETTLE_CITIZEN_MARKET_IMPORT',
          buyerPaysSilver: importRes.buyerPaysSilver,
          boughtQty: importRes.boughtQty,
        });
        clearPendingMarketKey(worldUser.uid, importOp);
      }
    })();
    return () => { cancelled = true; };
  }, [onlineConfigEnabled, worldUser, state]);

  // Element N5.1: Online-only monthly append order AFTER local monthly processor completes
  // 1. Citizen living-demand market import (M1.4)
  // 2. Embassy monthly fees (N1.4)
  // 3. Embassy land-price settlements due (N1.2)
  // 4. Visa grants (N3.3)
  // 5. Visa arrivals intake (N3.4)
  // 6. Market returns-due (M1.2)
  // 7. Cloud sync + registry update + People's Bank volume push (Part 1) + newsletter refresh
  useEffect(() => {
    if (!onlineConfigEnabled || !worldUser || absenceGateRef.current) {
      lastSyncedMonthRef.current = state.totalMonths;
      return;
    }
    if (state.totalMonths <= lastSyncedMonthRef.current) return;
    lastSyncedMonthRef.current = state.totalMonths;

    let cancelled = false;
    setCloudSyncStatus('pending');

    const snapshot = state;
    const pos = myWorldKingdom
      ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
      : snapshot.myWorldPos ?? { wx: 0, wy: 0 };

    const runMonthSync = async () => {
      const epochDay = getWorldEpochDay(Date.now());
      let workingGold = snapshot.gold;

      // (1) Citizen living-demand online market import (M1.4)
      if (
        (snapshot.lastImportedFoodUnits ?? 0) > 0 &&
        snapshot.lastMonthStats.importSink > 0
      ) {
        const importOp = `citizenImport:${snapshot.totalMonths}`;
        pendingFoodImportAttemptRef.current = `${worldUser.uid}:${snapshot.totalMonths}`;
        const importRes = await executeOnlineCitizenFoodImport({
          buyerUid: worldUser.uid,
          myReputation: snapshot.reputation,
          neededUnits: snapshot.lastImportedFoodUnits ?? 0,
          availableCitizenImportSilver: snapshot.lastMonthStats.importSink * 100,
          currentWorldDay: epochDay,
          idempotencyKey: pendingMarketKey(worldUser.uid, importOp),
        });
        if (
          !cancelled &&
          importRes.boughtQty > 0 &&
          importRes.buyerPaysSilver > 0 &&
          !(
            importRes.receiptId &&
            latestStateRef.current.appliedMarketReceiptIds.includes(
              importRes.receiptId
            )
          )
        ) {
          dispatch({
            type: 'SETTLE_CITIZEN_MARKET_IMPORT',
            buyerPaysSilver: importRes.buyerPaysSilver,
            boughtQty: importRes.boughtQty,
          });
          clearPendingMarketKey(worldUser.uid, importOp);
        }
      }

      // Refresh agreements before embassy fee/settlement steps.
      // V3.360: null = unknown; fee/settlement skip on unknown and
      // reconcile preserves markers — only a proven list may clear.
      let liveAgreements = await fetchMyEmbassyAgreements(worldUser.uid);
      if (cancelled) return;

      // (2) Embassy monthly fees (N1.4) — uses held worldInflationIndex, never guesses
      const feeRes = await processEmbassyMonthlyFees({
        guestUid: worldUser.uid,
        totalMonths: snapshot.totalMonths,
        worldInflationIndex: worldBourseRef.current?.inflationIndex ?? null,
        availableGold: workingGold,
        agreements: liveAgreements ?? [],
      });
      if (!cancelled && feeRes.totalFeesPaid > 0) {
        workingGold = Math.max(0, workingGold - feeRes.totalFeesPaid);
        dispatch({
          type: 'APPLY_EMBASSY_FEE_PAYMENT',
          amount: feeRes.totalFeesPaid,
        });
      }

      // (3) Embassy land-price settlements due (N1.2)
      const latestAgreementsAfterFee =
        feeRes.updatedAgreements.length > 0
          ? await fetchMyEmbassyAgreements(worldUser.uid)
          : liveAgreements;
      if (cancelled) return;
      liveAgreements = latestAgreementsAfterFee;

      const settleRes = await settleEmbassyPricesDue({
        guestUid: worldUser.uid,
        agreements: liveAgreements ?? [],
        availableGold: workingGold,
      });
      if (!cancelled && settleRes.totalSettledGold > 0) {
        workingGold = Math.max(0, workingGold - settleRes.totalSettledGold);
        dispatch({
          type: 'APPLY_EMBASSY_PRICE_SETTLEMENT',
          amount: settleRes.totalSettledGold,
        });
      }

      if (settleRes.settledAgreements.length > 0) {
        liveAgreements = await fetchMyEmbassyAgreements(worldUser.uid);
        if (cancelled) return;
      }
      if (liveAgreements !== null) setEmbassyAgreements(liveAgreements);
      const nextPlots = reconcileEmbassyPlots(
        latestStateRef.current.embassyPlots,
        liveAgreements,
        worldUser.uid,
        latestStateRef.current.cubes,
        latestStateRef.current.camp.cubeId
      );
      dispatch({ type: 'SET_EMBASSY_PLOTS', plots: nextPlots });

      // (4) Visa grants (N3.3) — only when borderOpen
      if (snapshot.borderOpen) {
        const applicants = pickVisaApplicants(
          snapshot,
          worldKingdomsRef.current,
          pos,
          worldUser.uid
        );
        for (const app of applicants) {
          if (cancelled) return;
          const preview = applyVisaDepartureLocally(
            latestStateRef.current,
            app.citizenId,
            snapshot.totalMonths
          );
          if (!preview) continue; // Wealth < 20 -> lapses silently, no debt, no departure
          const gRes = await grantVisaTransaction({
            fromUid: worldUser.uid,
            fromKingdomNameAr: snapshot.kingdomNameAr ?? STRINGS.appName,
            toUid: app.toUid,
            snapshot: preview.snapshot,
            month: snapshot.totalMonths,
            citizenId: app.citizenId,
          });
          if (!cancelled && gRes.ok && gRes.visaId) {
            dispatch({
              type: 'APPLY_VISA_DEPARTURE',
              citizenId: app.citizenId,
              toUid: app.toUid,
              toKingdomNameAr: app.toKingdomNameAr,
              visaId: gRes.visaId,
            });
          }
        }
      }

      // (5) Visa arrivals intake (N3.4)
      const arrivedVisas = await receiveGrantedVisas(worldUser.uid);
      if (!cancelled && arrivedVisas.length > 0) {
        dispatch({ type: 'APPLY_VISA_ARRIVALS', arrivals: arrivedVisas });
      }

      // (6) Market returns-due (M1.2)
      const returns = await checkMarketReturnsDue(worldUser.uid, epochDay);
      if (!cancelled) {
        for (const item of returns.items) {
          if (item.qty <= 0) continue;
          dispatch({
            type: 'RETURN_MARKET_STOCK',
            resource: item.resource,
            qty: item.qty,
            receiptId: item.receiptId,
            toastMessage: `عادت ${unitsCountAr(item.qty)} ${STRINGS.resources[item.resource]} بعد انتهاء مدة العرض`,
          });
        }
      }

      // (7) Cloud save backup + registry update + People's Bank volume push + newsletter check
      const finalSnap = latestStateRef.current;
      // V3.383: never overwrite a deferred newer cloud save.
      const up = lateCloudDeferredUidRef.current === worldUser.uid
        ? { ok: false }
        : await uploadCloudSave(worldUser.uid, finalSnap);

      try {
        const updatedKingdom = await updateWorldKingdomRegistry(
          worldUser.uid,
          finalSnap,
          pos,
          worldUser.displayName
        );
        if (!cancelled && updatedKingdom) {
          setMyWorldKingdom(updatedKingdom);
        }
      } catch {
        // Non-fatal
      }

      const hasBankVol =
        Object.values(finalSnap.dailyBought).some((v) => v > 0) ||
        Object.values(finalSnap.dailySold).some((v) => v > 0);
      if (hasBankVol) {
        const nextCounts = await pushWorldBourseVolumeDeltas(
          worldUser.uid,
          {
            bought: finalSnap.dailyBought,
            sold: finalSnap.dailySold,
          }
        );
        if (!cancelled && nextCounts) {
          setWorldBourseUsedToday(nextCounts);
        }
      }

      const [claimSilver, embassyPayGold, nl] = await Promise.all([
        fetchMyMarketClaimSilver(worldUser.uid),
        fetchMyEmbassyPayment(worldUser.uid),
        fetchOrCreateDailyWorldNewsletter({
          epochDay,
          localState: finalSnap,
          worldBourse: worldBourseRef.current,
          kingdoms: worldKingdomsRef.current,
          activeEmbassiesCount: (liveAgreements ?? []).filter((a) => a.status === 'active').length,
        }),
      ]);
      if (!cancelled) {
        setPendingMarketClaimSilver(claimSilver);
        setPendingEmbassyPaymentGold(embassyPayGold);
        if (nl) setWorldNewsletter(nl);
        setCloudSyncStatus(up.ok ? 'synced' : 'failed');
      }
    };

    void runMonthSync();
    return () => {
      cancelled = true;
    };
  }, [onlineConfigEnabled, worldUser, myWorldKingdom, state]);

  // Periodic persistence is synchronous JSON + localStorage; defer it
  // to idle time so it cannot steal a rendered frame and dip FPS.
  useEffect(() => {
    if (absenceGateRef.current) return;
    if (idleSaveHandleRef.current !== null) return;
    const runSave = () => {
      idleSaveHandleRef.current = null;
      flushSaveNow('autosave-idle');
    };
    const scheduleIdleSave = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleSaveHandleRef.current = window.requestIdleCallback(runSave, { timeout: 1500 });
      } else {
        idleSaveHandleRef.current = window.setTimeout(runSave, 250);
      }
    };
    // Inside the throttle window the attempt is rescheduled for the
    // remaining delay — dropping it left the latest change unsaved
    // until some later state change re-ran this effect.
    const delayMs = nextSaveDelayMs(
      lastSavedTimeRef.current,
      Date.now(),
      SAVE_THROTTLE_MS
    );
    if (delayMs > 0) {
      idleSaveHandleRef.current = window.setTimeout(scheduleIdleSave, delayMs);
    } else {
      scheduleIdleSave();
    }
    // flushSaveNow reads only refs, so the first-render closure the
    // scheduled callbacks capture stays correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // QW4: automatic golden snapshot at a game-month boundary. Runs on
  // mount and whenever totalMonths changes — the state it captures is
  // the post-rollover state (the monthly processor has already run
  // inside the crossing tick, or inside offline progress at boot).
  // goldenSave.ts itself enforces the rules: an AUTO record is only
  // ever replaced by a strictly later month (never mid-month), and a
  // manual pin is never overwritten.
  useEffect(() => {
    if (!absenceGateRef.current) maybeAutoGoldenSave(state, Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.totalMonths]);

  // Immediate flush on visibilitychange and beforeunload
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushSaveNow('visibility-hidden');
      }
    };
    const handleBeforeUnload = () => {
      flushSaveNow('beforeunload');
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // In-app update guard (2026-12-06): installed exactly once at boot.
  // Reloads only when a NEW build is confirmed live, the king is not
  // mid-placement/modal, and the forced save flush succeeded — a
  // failed flush blocks the reload instead of losing the change.
  useEffect(() => {
    installUpdateGuard(() => flushSaveNow('update-guard'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Audio cue trigger
  const lastAudioIdRef = useRef<number>(0);
  useEffect(() => {
    if (
      state.pendingAudioCue &&
      state.pendingAudioCue.id !== lastAudioIdRef.current
    ) {
      lastAudioIdRef.current = state.pendingAudioCue.id;
      playAudioCue(state.pendingAudioCue.cue, state.muted);
    }
  }, [state.pendingAudioCue, state.muted]);

  // Amendment B1(b): Auto-dismiss toasts after 2.5s (keyed on oldest toast so new arrivals don't reset its timer)
  // V3.370: a placement refusal never auto-dismisses — it stays
  // until the player closes it or a build succeeds (Instinct read
  // two house placements as silent because the refusal vanished
  // in 2.5s). Other toasts still dismiss oldest-first.
  // V3.442 Instinct V3.440: bridge demolition succeeded but its
  // toast was never seen — action verdicts vanished in 2.5s like
  // ambient notices. A verdict on the player's own press stays
  // until dismissed (same law as placement refusals V3.370).
  const oldestToastId =
    state.toasts.find((t) => !isVerdictToastKind(t.kind))?.id ?? null;
  // V3.2320: card truth for the toast mute below — matches
  // Inspector's empty return exactly (citizen/building/
  // kingdom card). Defined here, before toastMuted (TDZ).
  const selectedCube =
    selectedCubeId !== null ? state.cubes.find((c) => c.id === selectedCubeId) ?? null : null;
  const hasOverlayCard = Boolean(
    citizenInfo || selectedCube || kingdomCardOpen
  );
  // V3.2357: Escape visibility truth for citizen/selection
  // cards — Inspector renders citizenInfo / the found cube,
  // never the raw ids (a click can set an id with info
  // null until the sync effect clears it).
  const citizenCardVisible = citizenInfo !== null;
  const selectionCardVisible = selectedCube !== null;
  // V3.2318: portrait toast stack anchors at --scene-top+52,
  // the same line the goals panel head starts on, with the
  // side-menu rows just below the menu row — mute (hide,
  // never dismiss) while goals/provinces/TopBar menu is open
  // so a persistent verdict cannot bury them; it returns
  // undismissed on close. Ambient auto-dismiss pauses while
  // muted so nothing expires unseen.
  // V3.2320: same mute while a citizen/building/kingdom
  // card (Inspector z-30, top >=251 full — toast buried its
  // head/close; hasOverlayCard was computed, passed to
  // Toasts, and never read) or an away/level/advisor modal
  // is open — the z-[95] stack must not sit over the panel
  // the player is reading. Returns undismissed on close.
  // V3.2321: same mute while the read-only building
  // info card (aria-modal z-50, centered 340x85dvh)
  // is open — a standing verdict at scene-top+52 sat
  // over the card body/close stealing its taps, and
  // nothing inside the card generates a toast.
  const toastMuted =
    objectivesOpen || provincesOpen || topBarLayer !== null ||
    hasOverlayCard || Boolean(awayReport) ||
    showLevel2Modal || showLevel3Modal || advisorOverlayOpen ||
    infoTheme !== null;
  useEffect(() => {
    if (oldestToastId === null || toastMuted) return;
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'DISMISS_TOAST', id: oldestToastId });
    }, 2500);
    return () => window.clearTimeout(timeout);
  }, [oldestToastId, toastMuted]);

  // V5 Prompt 2 Element 4: Auto-dismiss prayer banner after 6 real seconds (new banner replaces prior, never stacks)
  const prayerBannerId = state.prayerBanner?.id ?? null;
  useEffect(() => {
    if (prayerBannerId === null) return;
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'CLEAR_PRAYER_BANNER' });
    }, 6000);
    return () => window.clearTimeout(timeout);
  }, [prayerBannerId]);

  // Live refresh of selected citizen's destination & mood while citizen card is open;
  // closes immediately if the citizen dies or leaves the living registry.
  useEffect(() => {
    if (selectedCitizenId === null) {
      // V3.1054: registry file (no visible body) stays live off the
      // record itself; if his body appears, upgrade to the live
      // agent file; if he leaves the registry, close — no ghost.
      if (selectedRegistryCitizenId === null) {
        setCitizenInfo(null);
        return;
      }
      const refreshRegistry = () => {
        const citizen = state.citizens.find(
          (c) => c.id === selectedRegistryCitizenId
        );
        if (!citizen) {
          clearCitizenSelection();
          return;
        }
        const agentId =
          worldRef.current?.getAgentIdForCitizen(citizen.id) ?? null;
        const info = agentId !== null
          ? worldRef.current?.getCitizenInfo(agentId) ?? null : null;
        if (agentId !== null && info?.citizenId === citizen.id) {
          setSelectedRegistryCitizenId(null);
          setSelectedCitizenId(agentId);
          setCitizenInfo(info);
          return;
        }
        setCitizenInfo(registryCitizenInfo(citizen, state.totalMonths));
      };
      refreshRegistry();
      const timer = window.setInterval(refreshRegistry, 350);
      return () => window.clearInterval(timer);
    }
    const refresh = () => {
      const info = worldRef.current?.getCitizenInfo(selectedCitizenId) ?? null;
      const isDeceasedOrGone =
        info !== null &&
        typeof info.citizenId === 'number' &&
        !state.citizens.some((c) => c.id === info.citizenId);
      if (!info || isDeceasedOrGone) {
        clearCitizenSelection();
      } else {
        setCitizenInfo(info);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 350);
    return () => window.clearInterval(timer);
  }, [selectedCitizenId, selectedRegistryCitizenId, state.citizens, state.totalMonths]);

  useEffect(() => {
    recordLocalEvent(browserLocalAnalyticsStorage(), 'session_start');
  }, []);
  const recordedMilestonesRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const themes = state.cubes.flatMap((c) =>
      [c.themeId, c.secondThemeId].filter(Boolean)
    ) as string[];
    const storage = browserLocalAnalyticsStorage();
    const recordOnce = (event: 'first_build_seen' | 'first_food_seen' | 'first_water_seen', hit: boolean) => {
      if (!hit || recordedMilestonesRef.current.has(event)) return;
      recordedMilestonesRef.current.add(event);
      recordLocalEvent(storage, event, Date.now(), true);
    };
    recordOnce('first_build_seen', themes.some((t) => !['palace', 'diamond_shop', 'signal_tower'].includes(t)));
    recordOnce('first_food_seen', themes.some((t) => THEMES[t as keyof typeof THEMES]?.category === 'food'));
    recordOnce('first_water_seen', themes.includes('well'));
  }, [state.cubes]);

  // Dynamic land+build: the offer's honest numbers, recomputed from
  // live state — land price, derived build cost, one total — plus
  // whether the two funding legs REALLY complete (land plan, then
  // build plan on the land-funded state, exactly as the reducer does
  // it). Null when the offer no longer holds (plot bought/occupied,
  // materials missing, placement invalid) so the bar vanishes on its
  // own. With coins toggled the purse grows first, so funding is left
  // to the reducer and the button stays enabled.
  // V3.2518: real mark kind for place text — blue
  // owned plot, else yellow buy+build, else none.
  // Same verdicts the marks render; never orders a
  // blue mark while only yellow (gold) exists.
  const placementMarkKind = useMemo((): 'blue' | 'yellow' | null => {
    if (!activeBuildTheme) return null;
    const ctx = placementContextOf(state, isDeveloperModeActive);
    if (validPlacementPlots(ctx, activeBuildTheme).length)
      return 'blue';
    const yellow = state.cubes.some((c) =>
      c.owner !== 'player' &&
      isPurchasableNeutralCube(state.cubes, c) &&
      evaluatePlacement(ctx, c, activeBuildTheme,
        { assumeOwned: true }).valid);
    return yellow ? 'yellow' : null;
  }, [state, activeBuildTheme, isDeveloperModeActive]);

  const landBuildOfferDetails = useMemo(() => {
    if (!landBuildOffer || !activeBuildTheme) return null;
    const cube = state.cubes[landBuildOffer.cubeId];
    if (!cube || !isPurchasableNeutralCube(state.cubes, cube)) return null;
    if (!checkMaterialCosts(state.warehouse, activeBuildTheme, effectiveGateLevel).ok)
      return null;
    // ONE placement verdict (placementValidity.ts): the offer must
    // never promise a build execution would refuse — corridor,
    // clearance, pair-trap, pledged and embassy plots included.
    const placeCheck = evaluatePlacement(
      placementContextOf(state, isDeveloperModeActive),
      cube,
      activeBuildTheme,
      { assumeOwned: true }
    );
    if (!placeCheck.valid || placeCheck.targetSlot === null) return null;
    const landPrice = cube.naturalFeature && activeBuildTheme !== cube.naturalFeature
      ? getLandEquivalentPrice(state.cubes, cube)
      : getCubePurchasePrice(state.cubes, cube);
    const buildCost = cube.naturalFeature && activeBuildTheme === cube.naturalFeature
      ? 0
      : derivedBuildCost(activeBuildTheme, state.prices);
    let affordable = true;
    // V3.1478: carry the failing leg's real shortfall so the bar
    // names how much more gold the offer needs instead of only
    // disabling its confirm button beside a red total.
    let shortfall = 0;
    if (!payWithCoins) {
      const landPlan = planConstructionFunding(state, landPrice, null);
      affordable = landPlan.ok;
      if (!affordable) shortfall = landPlan.shortfall;
      if (affordable) {
        const landApplied = applyConstructionFunding(state, landPlan, 'land', 'شراء أرض');
        if (!landApplied) {
          affordable = false;
        } else {
          const ownedCubes = landApplied.state.cubes.map((c) =>
            c.id === cube.id ? { ...c, owner: 'player' as const } : c
          );
          const buildPlan = planConstructionFunding(
            { ...landApplied.state, cubes: ownedCubes },
            buildCost,
            activeBuildTheme
          );
          affordable = buildPlan.ok;
          if (!affordable) shortfall = buildPlan.shortfall;
        }
      }
    }
    return {
      cubeId: cube.id,
      themeId: activeBuildTheme,
      themeName: STRINGS.themes[activeBuildTheme].name,
      landPrice,
      buildCost,
      total: landPrice + buildCost,
      affordable,
      shortfall,
    };
  }, [landBuildOffer, activeBuildTheme, state, payWithCoins]);
  // V3.2358: render truth for the offer bar (details, not
  // the raw pending offer) — Escape and the return pill
  // read this; memo moved above the Escape effect (TDZ).
  const landOfferVisible = landBuildOfferDetails !== null;

  // Element 6.1 & 9: Escape closes in strict stack order
  // (advisor -> bank -> palace offices overlay -> citizen card -> cube/kingdom card -> build panel/placement -> objectives -> modals)
  const escapeHandledAtRef = useRef(0);
  // V3.456 Instinct V3.454: Escape inside the offices closed
  // everything to the map, unlike «إغلاق» (one step back to the
  // palace). The same physical press acted twice: auto-repeat
  // keydowns while held, and the keyup fallback firing after a
  // >500ms hold — each closing the palace closeOffices reopened.
  // One press = one layer: repeats are ignored, and keyup only
  // acts when its keydown was truly missed.
  const escapeKeyDownRef = useRef(false);
  // V3.1065: one Escape order for every visible layer
  // (topmostEscapeLayer in lastPanel.ts — real z + DOM order).
  // Before, build tools/category were checked before the
  // visible full panel, so Escape closed the build sheet
  // hidden under a panel instead of the panel on screen.
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      // V3.450 Instinct V3.449: this capture-phase handler is
      // the single Escape owner — stop the press here so no
      // later handler can re-arm or swallow the layer decision.
      e.preventDefault();
      e.stopPropagation();
      // V3.2511: shown absence gate is a forced choice —
      // Escape neither dismisses it nor eats a hidden
      // layer beneath it.
      if (absenceGateShown) return;
      // V3.2354: admin/bourse read their render conditions
      // (dev/worldUser, level>=2/dev) — invisible layers
      // must not eat Escape (ChatGPT GO; selection/citizen/
      // landOffer HOLD with recorded reasons).
      const layer = topmostEscapeLayer({
        panels: {
          objectivesOpen, provincesOpen, openBuildCategory,
          advisorOpen: advisorOverlayOpen, bankOpen: bankOverlayOpen,
          bourseOpen: bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive), settingsOpen: settingsModalOpen,
          notificationsOpen, stockOpen, hudDetail,
          marketOpen: marketOverlayOpen, embassyOpen: embassyOverlayOpen,
          sharedOpen: sharedWorldOpen, worldMapOpen,
          designsOpen: designsStoreOpen, searchOpen: searchPanelOpen,
          officeTab: openOfficeTab, palaceOpen: palacePanelOpen,
          citizenOpen: citizenCardVisible,
        },
        armedToolOpen:
          activeBuildTheme !== null || activeBridgeKind !== null,
        // V3.2350: stale inspected card (materials completed
        // or category switched via search) renders nothing,
        // so it must not eat the Escape meant for the sheet.
        inspectedThemeOpen: inspectedShortTheme !== null &&
          THEMES[inspectedShortTheme].category === openBuildCategory &&
          !checkMaterialCosts(state.warehouse, inspectedShortTheme, effectiveGateLevel).ok,
        topBarLayer,
        buildingInfoOpen: infoTheme !== null,
        bulkBuyOpen: bulkBuyMode,
        landOfferOpen: landOfferVisible,
        selectionOpen: selectionCardVisible && !palacePanelOpen,
        adviceNoticeOpen: Boolean(adviceNoticeAr),
        // V3.2378: the report is z-50 under the entry
        // screen (z-[90]/[100]) until entered — Escape
        // must not close it unseen (Instinct live).
        awayReportOpen: entered && Boolean(awayReport),
        adminOpen: adminConsoleOpen && isDeveloperModeActive && Boolean(worldUser),
        level2Open: showLevel2Modal,
        level3Open: showLevel3Modal,
        tutorialOptionsOpen: tutorialOptionsOpen &&
          !tutorialGuideOpen && !absenceGate,
        // V3.2316: guide z-96 is the topmost Escape
        // layer, gated by the absence gate z-120 above
        // it so Escape never closes it from beneath.
        tutorialGuideOpen: tutorialGuideOpen && !absenceGate,
        returnPillVisible: lastPanel !== null,
      });
      if (!layer) return;
      // One press closes exactly this visible layer. Tracked
      // panels mark the Escape close so no return destination
      // is registered (V3.1061 law); offices keep their one
      // step back to the palace (V3.454/V3.456).
      switch (layer.kind) {
        case 'full-panel':
          markEscapePanelClose();
          if (layer.panel === 'office') closeOffices();
          else closeFullPanelByKind(layer.panel);
          break;
        case 'objectives':
          markEscapePanelClose();
          setObjectivesOpen(false);
          break;
        case 'provinces':
          markEscapePanelClose();
          setProvincesOpen(false);
          break;
        case 'build-menu':
          markEscapePanelClose();
          setOpenBuildCategory(null);
          setPulsingTheme(null);
          break;
        case 'armed-tool':
          // V3.2358: a visible land+build offer is the
          // newest decision — Escape cancels it first and
          // keeps placement, exactly like its «إلغاء»
          // button (the land-offer layer below armed-tool
          // was unreachable: an offer implies the tool).
          if (landOfferVisible) {
            setPendingLandBuild(null);
            break;
          }
          cancelPlacement();
          break;
        case 'inspected-theme':
          setInspectedShortTheme(null);
          break;
        case 'topbar-menu':
        case 'topbar-modal':
          setTopBarMenuCloseSignal((n) => n + 1);
          break;
        case 'building-info':
          handleCloseBuildingInfo();
          break;
        case 'bulk-buy':
          setBulkBuyMode(false);
          setBulkSelectedCubeIds([]);
          break;
        case 'citizen-card':
          // V3.2522 Instinct V3.2520: Escape cancels the
          // waiting return destination (V3.1055); no
          // tracked panel closes here, so no escape
          // marker — it would linger unconsumed and
          // poison the next ordinary close.
          setLastPanel(null);
          clearCitizenSelection();
          break;
        case 'land-offer':
          // V3.411 Instinct: Escape closes the land panel
          // itself, not only the selection behind it.
          // V3.2523: and cancels the waiting return
          // destination (V3.1055), like citizen-card.
          setLastPanel(null);
          setPendingLandBuild(null);
          setSelectedCubeId(null);
          break;
        case 'selection':
          // V3.2523: search -> land -> Escape revived
          // «ارجع: البحث» orphan; cancel destination.
          setLastPanel(null);
          setSelectedCubeId(null);
          break;
        case 'advice-notice':
          setAdviceNoticeAr(null);
          break;
        case 'away-report':
          closeAwayReport();
          break;
        case 'admin':
          setAdminConsoleOpen(false);
          break;
        case 'level2':
          setShowLevel2Modal(false);
          dispatch({ type: 'CLEAR_LEVEL2_NOTICE' });
          break;
        case 'tutorial-options':
          setTutorialOptionsCloseSignal((n) => n + 1);
          break;
        case 'tutorial-guide':
          setTutorialGuideOpen(false);
          break;
        case 'level3':
          setShowLevel3Modal(false);
          dispatch({ type: 'CLEAR_LEVEL2_COMPLETED_NOTICE' });
          break;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Held Escape auto-repeats keydown: one press, one layer.
      if (e.repeat) return;
      escapeKeyDownRef.current = true;
      escapeHandledAtRef.current = Date.now();
      handleEscape(e);
    };
    // V3.453 Instinct: first Escape missed armed tool and palace.
    // If the keydown was missed (busy main thread / focus), the
    // keyup still closes one layer. V3.456: a keyup whose keydown
    // WAS handled is the same press ending — however long it was
    // held — and must never close a second layer.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (escapeKeyDownRef.current) {
        escapeKeyDownRef.current = false;
        return;
      }
      if (Date.now() - escapeHandledAtRef.current < 500) return;
      escapeHandledAtRef.current = Date.now();
      handleEscape(e);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [
    worldMapOpen,
    embassyOverlayOpen,
    marketOverlayOpen,
    sharedWorldOpen,
    advisorOverlayOpen,
    designsStoreOpen,
    bankOverlayOpen,
    openOfficeTab,
    bulkBuyMode,
    citizenCardVisible,
    selectionCardVisible,
    kingdomCardOpen,
    activeBuildTheme,
    activeBridgeKind,
    landBuildOffer,
    landOfferVisible,
    inspectedShortTheme,
    openBuildCategory,
    infoTheme,
    infoReturnCategory,
    provincesOpen,
    objectivesOpen,
    showLevel2Modal,
    showLevel3Modal,
    bourseModalOpen,
    settingsModalOpen,
    notificationsOpen,
    adviceNoticeAr,
    hudDetail,
    adminConsoleOpen,
    awayReport,
    stockOpen,
    searchPanelOpen,
    topBarLayer,
    palacePanelOpen,
    lastPanel,
    tutorialOptionsOpen,
    tutorialGuideOpen,
    absenceGate,
    entered,
    state.warehouse,
    effectiveGateLevel,
    playerLevel,
    isDeveloperModeActive,
    worldUser,
  ]);

  // Cancel active build theme if materials (Level 2+) drop below its
  // cost. Treasury gold alone no longer disarms it (V3.322): placement
  // funding (treasury -> palace valve -> istisna) judges the derived
  // cost at placement and refuses with its reason when uncovered.
  useEffect(() => {
    if (
      activeBuildTheme &&
      !checkMaterialCosts(state.warehouse, activeBuildTheme, effectiveGateLevel).ok
    ) {
      setActiveBuildTheme(null);
      setPulsingTheme(null);
    }
  }, [activeBuildTheme, state.warehouse, playerLevel, effectiveGateLevel]);

  const staffing = useMemo(
    () => computeStaffing(state.cubes, state.population, state.citizens),
    [state.cubes, state.population, state.citizens]
  );

  // Multi-buy top bar summary: sequential, honest — prices only the
  // plots the sequential buyer would actually buy at their turn, at
  // their real single-buy prices (see summarizeBulkSelection).
  const bulkSummary = useMemo(
    () => summarizeBulkSelection(state.cubes, bulkSelectedCubeIds),
    [state.cubes, bulkSelectedCubeIds]
  );
  // V3.970: the bulk bar judges funding the way execution does —
  // treasury gold+silver, then the palace valve (land is never
  // istisna'-financed) — never gold alone, or it would declare
  // «مالك لا يكفي الكل» for a total the valve really completes.
  const bulkFundingOk =
    planConstructionFunding(state, bulkSummary.totalPrice, null).ok;


  const handleToggleBulkBuyMode = (seedCubeId?: number) => {
    if (bulkBuyMode) {
      setBulkBuyMode(false);
      setBulkSelectedCubeIds([]);
      return;
    }
    setActiveBuildTheme(null);
    setInspectedShortTheme(null);
    setOpenBuildCategory(null);
    setPulsingTheme(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setBulkBuyMode(true);
    if (typeof seedCubeId === 'number') {
      const check = validateBulkCubePurchase(state.cubes, [seedCubeId]);
      setBulkSelectedCubeIds(check.valid ? [seedCubeId] : []);
    } else {
      setBulkSelectedCubeIds([]);
    }
  };

  const handleConfirmBulkBuy = () => {
    if (!bulkBuyMode || bulkSummary.buyableIds.length === 0) return;
    // Sequential multi-buy: the reducer buys plot by plot through the
    // single-buy path and reports any skip by name — never silent.
    dispatch({ type: 'BUY_CUBES_MULTI', cubeIds: bulkSelectedCubeIds });
    setBulkBuyMode(false);
    setBulkSelectedCubeIds([]);
  };

  // Dynamic land+build: one confirm buys the land AND builds on it.
  const handleConfirmLandBuild = () => {
    if (!landBuildOffer || !activeBuildTheme) return;
    const targetCube = state.cubes[landBuildOffer.cubeId];
    if (targetCube) {
      pendingPlacementRef.current = snapshotPlacement(
        targetCube,
        landBuildOffer.themeId
      );
    }
    dispatch({
      type: 'PLACE_THEME_WITH_LAND',
      cubeId: landBuildOffer.cubeId,
      themeId: landBuildOffer.themeId,
      ...(landBuildOffer.themeId === 'pasture'
        ? { pastureAnimal: pastureAnimalChoice }
        : {}),
      ...(payWithCoins ? { payWithCoins: true } : {}),
    });
    // The offer closes now; placement mode itself exits only when
    // the reducer's result proves the build actually succeeded
    // (pendingPlacementRef effect above).
    setPendingLandBuild(null);
    setPayWithCoins(false);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
  };

  const handleCancelLandBuild = () => {
    // Cancel keeps the king in placement mode — no X-out, no
    // re-picking the building (the exact complaint this fixes).
    setPendingLandBuild(null);
  };

  // V3.373 (Instinct on V3.371): tapping a «!» mark opens that
  // cube's alert card — even with a build tool armed. The tool is
  // disarmed, never placed on the plot beneath the mark.
  const handleAlertBadgeClick = (cubeId: number) => {
    // V3.2470: badge selection replaces scene panels on phones,
    // like tapping the world (desktop multi-panel law kept).
    if (isNarrow) {
      setObjectivesOpen(false);
      setProvincesOpen(false);
    }
    setActiveBuildTheme(null);
    setPendingLandBuild(null);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setSelectedCubeId(cubeId);
  };

  const handleCubeClick = (cubeId: number) => {
    // V3.368: placement tap that hit no plot (engine cubeId -1) —
    // the reducer names the refusal; silence is forbidden.
    if (cubeId < 0) {
      if (activeBridgeKind) {
        dispatch({ type: 'BUILD_BRIDGE', cubeId, kind: activeBridgeKind });
        setActiveBridgeKind(null);
        return;
      }
      if (activeBuildTheme) {
        dispatch({ type: 'PLACE_THEME', cubeId, themeId: activeBuildTheme });
      }
      return;
    }
    // Phone panel system: tapping the world puts the canvas panels away.
    if (isNarrow) {
      setObjectivesOpen(false);
      setProvincesOpen(false);
    }
    if (bulkBuyMode) {
      setBulkSelectedCubeIds((prev) => {
        if (prev.includes(cubeId)) {
          // Removing a cube may break adjacency for later chained cubes: keep only sequentially valid prefix/subset
          const remaining = prev.filter((id) => id !== cubeId);
          const pruned: number[] = [];
          for (let i = 0; i < remaining.length; i++) {
            const candidate = [...pruned, remaining[i]];
            if (validateBulkCubePurchase(state.cubes, candidate).valid) {
              pruned.push(remaining[i]);
            }
          }
          return pruned;
        }
        if (prev.length >= BULK_BUY_MAX_CUBES) return prev;
        const next = [...prev, cubeId];
        return validateBulkCubePurchase(state.cubes, next).valid ? next : prev;
      });
      return;
    }
    if (activeBridgeKind) {
      dispatch({ type: 'BUILD_BRIDGE', cubeId, kind: activeBridgeKind });
      setActiveBridgeKind(null);
      setOpenBuildCategory(null);
      return;
    }
    if (activeBuildTheme) {
      // Dynamic land+build: tapping an unowned-but-purchasable plot
      // while placing does NOT refuse — it opens the combined
      // «شراء وبناء» offer (land + building, one total, one confirm).
      // Anything else falls through to the plain placement, whose
      // refusal now names its real reason.
      const tappedCube = state.cubes[cubeId];
      if (
        tappedCube &&
        tappedCube.owner !== 'player' &&
        isPurchasableNeutralCube(state.cubes, tappedCube) &&
        checkMaterialCosts(state.warehouse, activeBuildTheme, effectiveGateLevel).ok
      ) {
        const placeCheck = evaluatePlacement(
          placementContextOf(state, isDeveloperModeActive),
          tappedCube,
          activeBuildTheme,
          { assumeOwned: true }
        );
        if (placeCheck.valid && placeCheck.targetSlot !== null) {
          setPendingLandBuild({ cubeId, themeId: activeBuildTheme });
          return;
        }
      }
      setPendingLandBuild(null);
      // V3.2752 clarity pack: forbidden cell — the engine has
      // already marked the cell (slash) and named the true
      // reason in the banner before this tap lands; do not
      // dispatch a placement just to toast the same refusal.
      // Valid and buyable cells flow on unchanged.
      if (tappedCube) {
        const verdict = evaluatePlacement(
          placementContextOf(state, isDeveloperModeActive),
          tappedCube,
          activeBuildTheme
        );
        const buyable =
          tappedCube.owner !== 'player' &&
          isPurchasableNeutralCube(state.cubes, tappedCube) &&
          evaluatePlacement(
            placementContextOf(state, isDeveloperModeActive),
            tappedCube,
            activeBuildTheme,
            { assumeOwned: true }
          ).valid;
        if (!verdict.valid && !buyable) return;
      }
      if (tappedCube) {
        pendingPlacementRef.current = snapshotPlacement(
          tappedCube,
          activeBuildTheme
        );
      }
      dispatch({
        type: 'PLACE_THEME',
        cubeId,
        themeId: activeBuildTheme,
        ...(activeBuildTheme === 'pasture'
          ? { pastureAnimal: pastureAnimalChoice }
          : {}),
        ...(payWithCoins ? { payWithCoins: true } : {}),
      });
      setPayWithCoins(false);
      setPulsingTheme(null);
      setOpenBuildCategory(null);
      return;
    }
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setOpenBuildCategory(null);
    setPulsingTheme(null);
    // World-placement fix (2026-12-05): the Diamond & Designs Store is
    // entered by tapping its own building — one tap opens its overlay
    // directly (its system home), never a palace panel.
    if (state.cubes[cubeId]?.themeId === 'diamond_shop') {
      setSelectedCubeId(null);
      setDesignsStoreOpen(true);
      return;
    }
    // Signal tower (owner spec 2026-12-09): tapping the tower opens
    // the current embassies/world panel for now — its own home until
    // a dedicated signal panel exists.
    if (state.cubes[cubeId]?.themeId === 'signal_tower') {
      setSelectedCubeId(null);
      setEmbassyTargetHostUid(null);
      setEmbassyOverlayOpen(true);
      void refreshEmbassyAndMapState();
      return;
    }
    setSelectedCubeId(cubeId);
  };

  const handleCitizenClick = (agentId: number) => {
    // Phone panel system: tapping the world puts the canvas panels away.
    if (isNarrow) {
      setObjectivesOpen(false);
      setProvincesOpen(false);
    }
    // Placement / bulk-buy mode cancels citizen selection and vice versa
    setBulkBuyMode(false);
    setBulkSelectedCubeIds([]);
    setActiveBuildTheme(null);
    setInspectedShortTheme(null);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
    setSelectedCubeId(null);
    setKingdomCardOpen(false);
    setFollowCitizenId(null);
    setSelectedRegistryCitizenId(null);
    setSelectedCitizenId(agentId);
    const info = worldRef.current?.getCitizenInfo(agentId) ?? null;
    setCitizenInfo(info);
  };

  const handleSelectBuildTheme = (
    themeId: ThemeId | null,
    closePanel = true
  ) => {
    if (themeId !== null) {
      setBulkBuyMode(false);
      setBulkSelectedCubeIds([]);
    }
    setActiveBuildTheme(themeId);
    if (themeId !== null)
      armedCategoryRef.current =
        THEMES[themeId].category;
    if (themeId === null) setTutorialMarkPos(null);
    if (themeId !== null) setActiveBridgeKind(null);
    // A new building pick drops any pending land+build offer (the
    // render guard would drop it anyway; this keeps no stale offer).
    setPendingLandBuild(null);
    setPulsingTheme(null);
    if (themeId !== null) {
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
      // Phone panel system: placing a building owns the whole scene.
      if (isNarrow) {
        setObjectivesOpen(false);
        setProvincesOpen(false);
      }
    }
    if (closePanel) {
      setOpenBuildCategory(null);
    }
    // V3.2475 owner defect: pressing the card must
    // take him to the place — fly once to the
    // nearest valid blue plot (same verdict the
    // marks render), else nearest valid yellow,
    // else no fake fly. Marks stay world-fixed;
    // the intended one lands centre-frame.
    // V3.2477: nearest measured from the CAMERA
    // (findNearestCube measures from the palace,
    // so the fly jumped across the kingdom), and
    // the target is the mark's own slot position
    // (a half-footprint mark sits 3.45u from the
    // cell centre the old fly centred on).
    if (themeId !== null) {
      const ctx = placementContextOf(state, isDeveloperModeActive);
      const cam = worldRef.current?.cameraTargetWorld()
        ?? { x: 45, z: 45 };
      const half = THEMES[themeId].footprint === 'half';
      const plotPos = (cube: Cube, targetSlot: 0 | 1) =>
        half ? cellSlotToWorld(cube.row, cube.col, 'half', targetSlot)
          : cellToWorldCenter(cube.row, cube.col);
      const nearest = (
        plots: Array<{ cube: Cube; targetSlot: 0 | 1 }>
      ) => plots
        .map((p) => ({ ...p, pos: plotPos(p.cube, p.targetSlot) }))
        .sort((a, b) =>
          Math.hypot(a.pos.x - cam.x, a.pos.z - cam.z) -
          Math.hypot(b.pos.x - cam.x, b.pos.z - cam.z))[0] ?? null;
      const blue = nearest(validPlacementPlots(ctx, themeId));
      const target = blue ?? nearest(state.cubes.flatMap((c) => {
        if (c.owner === 'player' ||
          !isPurchasableNeutralCube(state.cubes, c)) return [];
        const verdict = evaluatePlacement(ctx, c, themeId,
          { assumeOwned: true });
        return verdict.valid && verdict.targetSlot !== null
          ? [{ cube: c, targetSlot: verdict.targetSlot }] : [];
      }));
      setTutorialMarkPos(target ? target.pos : null);
      if (target) {
        worldRef.current?.focusOnWorldPoint(target.pos.x, target.pos.z);
      }
    }
  };

  const handleToggleCategory = (cat: ThemeCategory | null) => {
    // Phone panel system: the build sheet replaces the inspector and
    // the canvas panels instead of stacking on top of them.
    // V3.402: opening the build menu closes objectives/provinces.
    if (cat !== null) {
      setObjectivesOpen(false);
      setProvincesOpen(false);
    }
    if (cat !== null && isNarrow) {
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
    }
    setOpenBuildCategory(cat);
    setInspectedShortTheme(null);
    setPulsingTheme(null);
  };

  // Building info card: open replaces the build sheet (never starts
  // placement — activeBuildTheme is untouched, nothing is dispatched,
  // nothing is spent); close restores the sheet it came from.
  const handleOpenBuildingInfo = (themeId: ThemeId) => {
    setInfoReturnCategory(openBuildCategory);
    setOpenBuildCategory(null);
    setObjectivesOpen(false);
    setProvincesOpen(false);
    setKingdomCardOpen(false);
    setSelectedCubeId(null);
    clearCitizenSelection();
    setInfoTheme(themeId);
  };
  const handleCloseBuildingInfo = () => {
    setInfoTheme(null);
    if (infoReturnCategory) setOpenBuildCategory(infoReturnCategory);
    setInfoReturnCategory(null);
  };

  const handleToggleKingdom = () => {
    // V3.437/V3.438 Instinct: crown press must OPEN the palace itself.
    // The kingdom summary read as "nothing happened" three times; select
    // the real palace cube (same card as pressing the building, with
    // its offices), and only fall back to the summary if no palace cube
    // exists in a legacy save. Close stays on X / Escape.
    const palace = palaceCubeForCrown(state.cubes);
    clearCitizenSelection();
    setActiveBuildTheme(null);
    // V3.449 Instinct V3.447: palace Escape did not close — search
    // and bridge layers ate the press first. Crown clears both.
    setActiveBridgeKind(null);
    setSearchPanelOpen(false);
    setInspectedShortTheme(null);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
    setObjectivesOpen(false);
    if (isNarrow) setProvincesOpen(false);
    setInspectorTab('info');
    setSelectedCubeId(palace?.id ?? null);
    setKingdomCardOpen(!palace);
    if (palace) worldRef.current?.focusOnCube(palace.id);
  };

  const handleCloseOverlayCard = () => {
    setSelectedCubeId(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
  };

  const handleToggleFollowCitizen = () => {
    if (selectedCitizenId === null) return;
    setFollowCitizenId((prev) =>
      prev === selectedCitizenId ? null : selectedCitizenId
    );
  };

  // V5 Prompt 10 (E7) + V3.1054: every registry-id press (family,
  // search, hotel tenant, registry row) opens THAT citizen's file —
  // his live agent when a body stands on screen, his registry file
  // when none does (past the 36-body cap the press used to die).
  // An id mismatch never opens another citizen; an absent id
  // opens nothing.
  const handleSelectCitizenByRegistryId = (citizenId: number, followCamera = false) => {
    const agentId = worldRef.current?.getAgentIdForCitizen(citizenId) ?? null;
    const selection = resolveCitizenFile({
      citizenId,
      citizens: state.citizens,
      totalMonths: state.totalMonths,
      agentId,
      agentInfo: agentId !== null
        ? worldRef.current?.getCitizenInfo(agentId) ?? null : null,
    });
    if (!selection) return;
    setSelectedCubeId(null);
    setKingdomCardOpen(false);
    // V3.2810: search leads straight to the person —
    // camera follows his live agent; other doors keep
    // the old no-follow behaviour.
    setFollowCitizenId(followCamera && selection.kind === 'agent'
      ? selection.agentId : null);
    if (selection.kind === 'agent') {
      setSelectedRegistryCitizenId(null);
      setSelectedCitizenId(selection.agentId);
    } else {
      setSelectedCitizenId(null);
      setSelectedRegistryCitizenId(selection.citizenId);
    }
    setCitizenInfo(selection.info);
  };

  // Element 5.2: Objectives smart navigation — every build_* objective
  // opens the build menu with its building pulsed (V3.367: no arming) (the objectives
  // list is a first-class deep-link source; no objective is a dead label).
  const handleSelectObjective = (objectiveId: string) => {
    setObjectivesOpen(false);

    const buildTheme = OBJECTIVE_BUILD_THEME[objectiveId];
    if (buildTheme) {
      const targetTheme: ThemeId = buildTheme;
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
      setOpenBuildCategory(THEMES[targetTheme].category ?? 'food');
      // V3.367: a deep link opens and pulses the card; arming is
      // only the player's explicit press on the card itself.
      setActiveBuildTheme(null);
      setPulsingTheme(targetTheme);

      const emptyOwned = findNearestCube(
        state.cubes,
        (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
      );
      if (emptyOwned) {
        worldRef.current?.focusOnCube(emptyOwned.id);
      }
      return;
    }

    if (
      objectiveId === 'hold_30_food' ||
      objectiveId === 'reach_60_satisfaction'
    ) {
      setSelectedCubeId(null);
      clearCitizenSelection();
      setActiveBuildTheme(null);
      setPulsingTheme(null);
      setOpenBuildCategory(null);
      setInspectorTab('info');
      setKingdomCardOpen(true);
      return;
    }

    if (
      objectiveId === 'reach_25_pop' ||
      objectiveId === 'own_15_cubes' ||
      objectiveId === 'hold_200_gold'
    ) {
      const palace = findPalaceCube(state.cubes);
      if (palace) {
        clearCitizenSelection();
        setKingdomCardOpen(false);
        setActiveBuildTheme(null);
        setPulsingTheme(null);
        setOpenBuildCategory(null);
        setSelectedCubeId(palace.id);
        worldRef.current?.focusOnCube(palace.id);
      }
    }
  };

  // Element 5.3: Clickable toasts carrying focusCubeId
  const handleFocusToast = (toast: ToastItem) => {
    if (typeof toast.focusCubeId !== 'number') return;
    setActiveBuildTheme(null);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
    setObjectivesOpen(false);
    setProvincesOpen(false); // V3.2470: provinces joins the toast close list
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setSelectedCubeId(toast.focusCubeId);
    worldRef.current?.focusOnCube(toast.focusCubeId);
    dispatch({ type: 'DISMISS_TOAST', id: toast.id });
  };

  // Element 5.4: Inspector shortage fix button -> open/pulse producer card (no arming) & fly to rocky cell for mines
  const handleFixHint = (producerTheme: ThemeId) => {
    const def = THEMES[producerTheme];
    setSelectedCubeId(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setInfoTheme(null);
    setInfoReturnCategory(null);
    // V3.411 owner: a tip press activates its tool directly
    // («ابنِ بيتًا» must not send him searching). Arm when buildable
    // and close the menu so the next press places it; locked or
    // short-materials opens the menu with the named reason instead.
    const canArm =
      resolveLevelGate(def.unlockLevel, mainObjectiveLevel, isDeveloperModeActive).open &&
      checkMaterialCosts(state.warehouse, producerTheme, effectiveGateLevel).ok;
    setOpenBuildCategory(canArm ? null : def.category);
    setActiveBridgeKind(null);
    setPendingLandBuild(null);
    setActiveBuildTheme(canArm ? producerTheme : null);
    setInspectedShortTheme(canArm ? null : producerTheme);
    setPulsingTheme(canArm ? null : producerTheme);

    if (def.rockyOnly || producerTheme === 'quarry') {
      const ownedRocky = findNearestCube(
        state.cubes,
        (c) => c.owner === 'player' && c.isRocky && !c.themeId && !c.secondThemeId
      );
      if (ownedRocky) {
        worldRef.current?.focusOnCube(ownedRocky.id);
        worldRef.current?.highlightProvinceCenter(ownedRocky.id);
        return;
      }
      const purchasableRocky = findNearestCube(
        state.cubes,
        (c) => isPurchasableNeutralCube(state.cubes, c) && c.isRocky
      );
      if (purchasableRocky) {
        worldRef.current?.focusOnCube(purchasableRocky.id);
        worldRef.current?.highlightProvinceCenter(purchasableRocky.id);
        return;
      }
    }

    const emptyOwned = findNearestCube(
      state.cubes,
      (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
    );
    if (emptyOwned) {
      worldRef.current?.focusOnCube(emptyOwned.id);
      worldRef.current?.highlightProvinceCenter(emptyOwned.id);
    }
  };

  // Element 2.4: Build missing material producer (wood -> forest, stone -> quarry, etc.)
  const handleBuildProducer = (resource: TradedResourceKey) => {
    const producerTheme = MATERIAL_PRODUCER_THEME[resource];
    // V3.2809: no producer building (fish) — press opens
    // stock instead of closing search into nothing.
    if (!producerTheme) { closeScenePanelsOnPhone(); setStockOpen(true); return; }
    handleFixHint(producerTheme);
  };

  const handleBuyMaterials = (
    items: Partial<Record<TradedResourceKey, number>>
  ) => {
    dispatch({ type: 'BUY_MATERIALS', items });
  };

  // V3.193 four routes per material chip: market/alliance requests
  // escrow real silver; alliance count is the live allied uid list.
  const handlePublishMaterialRequest = (
    channel: 'market' | 'alliance',
    resource: TradedResourceKey,
    quantity: number
  ) => {
    dispatch({
      type: 'PUBLISH_MATERIAL_REQUEST',
      channel,
      resource,
      quantity,
      alliedCount: getActiveAlliedUids(
        embassyAgreementsRef.current,
        worldUser?.uid ?? null
      ).size,
    });
  };
  const handleCancelMaterialRequest = (requestId: string) => {
    dispatch({ type: 'CANCEL_MATERIAL_REQUEST', requestId });
  };

  const handleDemolish = (cubeId: number, slot: SlotIndex) => {
    dispatch({ type: 'DEMOLISH_THEME', cubeId, slot });
  };

  // Element 7 & 9: Housing fax "ابنِ بيتاً" CTA -> close overlay, open/pulse house card (no arming; or show material card), focus land
  const handleBuildHouseFromFax = () => {
    officeReturnToPalaceRef.current = false;
    setOpenOfficeTab(null);
    setSelectedCubeId(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);

    const houseDef = THEMES.house;
    const canArm =
      resolveLevelGate(houseDef.unlockLevel, mainObjectiveLevel, isDeveloperModeActive).open &&
      checkMaterialCosts(state.warehouse, 'house', effectiveGateLevel).ok;
    // V3.411 owner: same direct activation as every tip.
    setOpenBuildCategory(canArm ? null : houseDef.category);
    setActiveBridgeKind(null);
    setPendingLandBuild(null);
    setActiveBuildTheme(canArm ? 'house' : null);
    setInspectedShortTheme(canArm ? null : 'house');
    setPulsingTheme(canArm ? null : 'house');

    const emptyOwned = findNearestCube(
      state.cubes,
      (c) =>
        c.owner === 'player' && !c.themeId && !c.secondThemeId
    );
    const target = emptyOwned ?? findPalaceCube(state.cubes);
    if (target) {
      worldRef.current?.focusOnCube(target.id);
      worldRef.current?.highlightProvinceCenter(target.id);
    }
  };

  const handleOpenAdvisor = (tab?: AdvisorTab) => {
    closeScenePanelsOnPhone();
    setAdvisorInitialTab(tab);
    setAdvisorOverlayOpen(true);
  };

  /**
   * Developer News fetch (decision 125, quota discipline): exactly ONE
   * getDocs query per panel open, capped at DEV_NEWS_LIMIT. The token
   * drops stale responses (open → close → open in quick succession).
   * A null store (local mode) means zero reads; the panel explains why.
   */
  const refreshDevNewsList = async (watermark: number) => {
    const token = ++devNewsFetchToken.current;
    setDevNewsLoading(true);
    setDevNewsError(false);
    try {
      const store = await getDevNewsStore();
      const { items } = await fetchDevNewsItems(store);
      if (token !== devNewsFetchToken.current) return;
      const newest = items.length > 0 ? items[0].createdAt : watermark;
      const unread = computeUnreadCount(items, watermark);
      writeDevNewsSnapshot({
        newestCreatedAt: newest,
        unreadCount: unread,
        fetchedAt: Date.now(),
      });
      setDevNewsItems(items);
      setDevNewsUnread(unread);
    } catch {
      if (token !== devNewsFetchToken.current) return;
      setDevNewsError(true);
    } finally {
      if (token === devNewsFetchToken.current) setDevNewsLoading(false);
    }
  };

  /**
   * Personal actionable notifications — the online half (owner addition
   * 23:28, same quota law as dev news): ONE light round per panel open —
   * agreements + embassy payment + market claim, at most ~10 docs. The
   * token drops stale responses. The results land in the SAME App state
   * the embassies/market surfaces read, so the badge, the panel and the
   * surfaces can never disagree. Guests / local mode: never called.
   */
  const refreshOnlineActionState = async () => {
    const token = ++actionFetchToken.current;
    setActionLoading(true);
    try {
      const store = await getOnlineActionStore();
      const round = await fetchOnlineActionState(store, worldUser?.uid ?? '');
      if (token !== actionFetchToken.current) return;
      if (round.agreements !== null) setEmbassyAgreements(round.agreements);
      setPendingEmbassyPaymentGold(round.embassyPaymentGold);
      setPendingMarketClaimSilver(round.marketClaimSilver);
    } catch {
      // The panel keeps the last-known list; the next open retries.
      // No error surface: a stale actionable list is better than a
      // blocking error for a notification panel.
    } finally {
      if (token === actionFetchToken.current) setActionLoading(false);
    }
  };

  const handleOpenNotifications = () => {
    closeScenePanelsOnPhone();
    // Opening marks the PREVIOUSLY fetched batch read (the entry badge
    // clears on open): the watermark advances to the newest item the
    // last open fetched. The fresh fetch below then discovers anything
    // newer, which becomes the new unread count.
    const watermark = readDevNewsSnapshot()?.newestCreatedAt ?? 0;
    setDevNewsLastRead(watermark);
    setNotificationsOpen(true);
    setDevNewsPublishMsg(null);
    if (!isOnlineSession) {
      // Guest or local mode: no fetch at all — the panel explains why.
      // The actionable list still shows local faxes (zero reads).
      setDevNewsItems([]);
      setDevNewsLoading(false);
      setDevNewsError(false);
      setActionLoading(false);
      return;
    }
    void refreshDevNewsList(watermark);
    void refreshOnlineActionState();
  };

  /**
   * A notification row lands the king on the EXACT surface where he acts
   * (owner addition 23:28): a fax opens the advisor, a proposal opens
   * the embassies to accept/reject, a claim opens the market/embassies
   * to collect. The notifications panel closes first so the target
   * surface is what he sees.
   */
  const handleNavigateAction = (target: ActionTarget,
    itemId: string) => {
    // V3.2099: «اضغط تنبيهًا وروح لعلاجه» finishes
    // only on this navigate press carrying a
    // really-listed waiting item id (or the
    // empty-state safe «روح للمستشار» act) while
    // the panel is open — any other press never
    // does, and navigating spends nothing.
    if (notificationsOpen &&
        tutorialNotificationCounts(itemId,
          actionItems.map((a) => a.id)))
      setOpenedFlags((prev) =>
        prev.includes('notifications-used')
          ? prev : [...prev, 'notifications-used']);
    setNotificationsOpen(false);
    if (target === 'advisor') {
      handleOpenAdvisor();
      return;
    }
    closeScenePanelsOnPhone();
    if (target === 'embassies') {
      setEmbassyTargetHostUid(null);
      setEmbassyOverlayOpen(true);
      void refreshEmbassyAndMapState();
      return;
    }
    setMarketFilterSellerUid(null);
    setMarketOverlayOpen(true);
    void refreshMarketState();
  };

  /**
   * System-notice actions (23:45, decision 136) — the single call site.
   * The panel renders records from state.systemNotices; a CHECKABLE
   * record's «فحص» button lands here and dispatches CHECK_LEVEL2_GRANT
   * to the reducer, which verifies entitlement against the REAL record
   * (grants immediately if the automatic path missed the player,
   * 'already_received' / «تم الاستلام» if credited, 'not_entitled' at
   * level 1) and stores the outcome in the transient
   * state.level2GrantCheckResult for the panel to display.
   *
   * SEAM (adoption): the CHECK_LEVEL2_GRANT reducer case, the notice
   * emission and the grant itself live on the grant branch
   * (sandbox/level2-grant @ 6fe1fa8, src/game/level2Grant.ts); the type
   * contract (SystemNoticeRecord, Level2GrantCheckResult, the GameState
   * fields, the GameAction variant) is mirrored verbatim on this branch
   * so the adoption merge takes it once with no conflict. Pre-adoption
   * this dispatch is a verified no-op — the reducer's default returns
   * state unchanged — and no notice exists to press it from anyway.
   */
  const handleSystemNoticeAction = (id: string) => {
    const notice = (state.systemNotices ?? []).find((n) => n.id === id);
    if (!notice || notice.checkable !== true) return;
    if (notice.kind !== 'level2_grant') return;
    dispatch({ type: 'CHECK_LEVEL2_GRANT' });
  };

  // ── Developer dashboard (item 2 rebuild): kingdoms fetch-on-open +
  // explicit refresh; subscriptions/codes/grants/audit/pricing/pinned
  // are LISTENED while the panel is open. Success messages only after
  // the net layer's write + read-back verification.
  const adminSubsRef = useRef<Map<string, AdminSubscription>>(new Map());
  const mergeVerifiedSubscription = (sub: AdminSubscription) => {
    adminSubsRef.current.set(sub.uid, sub);
    setAdminKingdoms((rows) =>
      rows.map((row) => (row.uid === sub.uid ? { ...row, subscription: sub } : row))
    );
  };
  const refreshAdminConsole = async () => {
    if (!worldUser || !isDeveloperModeActive) return;
    setAdminBusy(true);
    try {
      const res = await listAdminKingdoms({ uid: worldUser.uid, email: worldUser.email });
      if (res.ok) {
        // Kingdoms fetch carries no subscriptions (duplicate fetch
        // dropped); merge the listener's latest ordered subs, keeping
        // any verified/lookup subscription for rows outside that cap.
        setAdminKingdoms((prev) => {
          const prevByUid = new Map(prev.map((r) => [r.uid, r]));
          return res.value.map((row) => ({
            ...row,
            subscription:
              adminSubsRef.current.get(row.uid) ??
              prevByUid.get(row.uid)?.subscription ??
              null,
          }));
        });
        setAdminLoadError(null);
        setAdminLastRefreshAt(Date.now());
      } else {
        setAdminLoadError(res.reasonAr);
      }
    } catch {
      setAdminLoadError('تعذّر تحميل الممالك من قاعدة البيانات.');
    } finally {
      setAdminBusy(false);
    }
  };
  useEffect(() => {
    if (!adminConsoleOpen || !isDeveloperModeActive || !worldUser) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;
    void subscribeAdminDashboard(
      { uid: worldUser.uid, email: worldUser.email },
      {
        onSubscriptions: (subs) => {
          if (cancelled) return;
          adminSubsRef.current = subs;
          setAdminLoadError(null);
          setAdminKingdoms((rows) =>
            rows.map((row) => ({ ...row, subscription: subs.get(row.uid) ?? row.subscription }))
          );
        },
        onCodes: (codes) => { if (!cancelled) { setAdminCodes(codes); setAdminLoadError(null); } },
        onGrants: (grants) => { if (!cancelled) { setAdminGrants(grants); setAdminLoadError(null); } },
        onAudit: (audit) => { if (!cancelled) { setAdminAudit(audit); setAdminLoadError(null); } },
        onPricing: (pricing) => { if (!cancelled) setPricingConfig(pricing); },
        onPinned: (pinned) => { if (!cancelled) setPinnedBroadcastState(pinned); },
        onError: (reasonAr) => { if (!cancelled) setAdminLoadError(reasonAr); },
      }
    ).then((u) => {
      if (cancelled) u();
      else unsub = u;
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminConsoleOpen, isDeveloperModeActive, worldUser?.uid]);
  const handleOpenAdminConsole = () => {
    if (!isDeveloperModeActive) return;
    setAdminMessage(null);
    setAdminLoadError(null);
    setAdminConsoleOpen(true);
    void refreshAdminConsole();
  };
  const adminAct = async <T,>(
    fn: () => Promise<AdminActionResult<T>>,
    okMsg: string,
    onValue?: (value: T) => void
  ) => {
    setAdminMessage(null);
    setAdminBusy(true);
    try {
      const res = await fn();
      if (res.ok) {
        // Merge the VERIFIED return into the view at once: a kingdom
        // outside the listener's ordered 50 must not show a stale chip
        // under a success message (blocker 6).
        onValue?.(res.value);
        setAdminMessage(
          res.warningAr
            ? { kind: 'warning', text: `${okMsg} ${res.warningAr}` }
            : { kind: 'success', text: okMsg }
        );
      } else {
        setAdminMessage({ kind: 'error', text: res.reasonAr });
      }
    } catch {
      setAdminMessage({ kind: 'error', text: 'حدث خطأ غير متوقع — لم يُنفّذ الإجراء. حاول من جديد.' });
    } finally {
      setAdminBusy(false);
    }
  };
  const handleLookupKingdomUid = async (uid: string) => {
    if (!worldUser) return;
    setAdminMessage(null);
    setAdminBusy(true);
    try {
      const res = await fetchKingdomByUid({ uid: worldUser.uid, email: worldUser.email }, uid);
      if (!res.ok) {
        setAdminMessage({ kind: 'error', text: res.reasonAr });
      } else if (!res.value) {
        setAdminMessage({ kind: 'error', text: 'لا توجد مملكة بهذا المعرّف في قاعدة البيانات.' });
      } else {
        const row = res.value;
        setAdminKingdoms((rows) => [row, ...rows.filter((r) => r.uid !== row.uid)]);
        setAdminMessage({ kind: 'success', text: 'وُجدت المملكة وأُضيفت إلى القائمة.' });
      }
    } catch {
      setAdminMessage({ kind: 'error', text: 'تعذّر البحث في قاعدة البيانات.' });
    } finally {
      setAdminBusy(false);
    }
  };
  const handleRedeemPromo = async (code: string) => {
    if (!worldUser) return;
    const epoch = ++promoEpochRef.current;
    setPromoMessage('جارٍ التحقق من الكود…');
    try {
      const res = await redeemPromoCode(
        { uid: worldUser.uid, email: worldUser.email },
        code,
        Date.now()
      );
      // Dispatch EVERY grant the redeem flipped in the DB — on
      // success AND on reward-pending (fix round 2): flipped grants
      // carried on a pending result must arrive, never be lost.
      for (const grant of res.grants) {
        dispatch({ type: 'APPLY_RECORDED_GRANT', grant, now: Date.now() });
      }
      // V3.2452: grants above always dispatch; only the message is
      // epoch-guarded, so a late reply never revives a cleared result.
      if (res.ok) {
        if (epoch === promoEpochRef.current) setPromoMessage('تم استخدام الكود — سُجّلت المكافأة في دفتر مملكتك.');
      } else {
        if (epoch === promoEpochRef.current) setPromoMessage(res.reasonAr);
      }
    } catch {
      if (epoch === promoEpochRef.current) setPromoMessage('تعذّر استخدام الكود — أعد المحاولة.');
    }
  };

  const handlePublishDevNews = async (title: string, body: string) => {
    if (!isDeveloperModeActive) {
      setDevNewsPublishMsg('النشر للمطوّر فقط.');
      return;
    }
    setDevNewsPublishing(true);
    setDevNewsPublishMsg(null);
    try {
      const store = await getDevNewsStore();
      const res = await publishDevNews(store, {
        email: worldUser?.email ?? null,
        title,
        body,
      });
      if (res.ok) {
        setDevNewsPublishMsg('تم النشر — وصل الخبر لكل اللاعبين.');
        // One refresh so the new broadcast appears at once (the panel
        // is open: still the open's fetch budget, +1 query).
        await refreshDevNewsList(devNewsLastRead);
      } else if (res.reason === 'offline') {
        setDevNewsPublishMsg('النشر يتطلب الاتصال بالعالم المشترك.');
      } else if (res.reason === 'invalid') {
        setDevNewsPublishMsg('العنوان والنص مطلوبان.');
      } else {
        setDevNewsPublishMsg('النشر للمطوّر فقط.');
      }
    } catch {
      setDevNewsPublishMsg('تعذّر النشر — أعد المحاولة.');
    } finally {
      setDevNewsPublishing(false);
    }
  };

  // Actionable deep-links (owner rulings 22:23 + 22:26): ONE router for
  // every remedy action, wherever the link lives (advisor briefing/fax,
  // chain blocker, bourse «وجهتك», objective). A building jumps into the
  // EXISTING placement entry (handleFixHint / handleBuildHouseFromFax —
  // shared territory with the placement-camera and dynamic-land builds;
  // no second placement entry is forked); anything else opens its own
  // panel. The advisor wrapper below adds only the decree log.
  const handleExecuteRemedy = (action: AdvisorAction) => {
    const availability = adviceAvailability(
      action,
      playerLevel,
      isDeveloperModeActive
    );
    if (!availability.available) {
      setAdviceNoticeAr(availability.lockedReasonAr);
      recordLocalEvent(browserLocalAnalyticsStorage(), 'advice_locked_seen');
      return;
    }
    setAdviceNoticeAr(null);
    // V3.2748: one destination registry — the press takes the
    // player to one place and highlights one target only.
    const destination = advisorDestinationFor(action);
    if (destination.kind === 'none') return;
    // V3.2471: scene-card remedies replace objectives/
    // provinces on phones, like full-layer branches
    // below; scoped so open_objectives keeps its
    // already-open guard, locked press closed nothing.
    if (action.type === 'arm_theme' || action.type === 'focus_cube' || action.type === 'open_kingdom') closeScenePanelsOnPhone();
    if (action.type === 'arm_theme' && destination.themeId) {
      if (destination.themeId === 'house') {
        handleBuildHouseFromFax();
      } else {
        handleFixHint(destination.themeId);
      }
    } else if (action.type === 'open_bourse') {
      // Locked level-1 route is stopped by the AUD-11 guard above
      // with a simple reason; here the bourse is really available.
      // V3.2469: available remedy closes scene like TopBar;
      // the locked press above destroys nothing.
      closeScenePanelsOnPhone();
      setBourseModalOpen(true);
    } else if (action.type === 'open_bank') {
      closeScenePanelsOnPhone(); // V3.2469: as bourse remedy above
      setBankOverlayOpen(true);
    } else if (action.type === 'focus_cube' &&
        destination.cubeId !== undefined) {
      setActiveBuildTheme(null);
      setInspectedShortTheme(null);
      setPulsingTheme(null);
      setOpenBuildCategory(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
      setSelectedCubeId(destination.cubeId);
      worldRef.current?.focusOnCube(destination.cubeId);
      // V3.2748: highlight that one target only.
      worldRef.current?.highlightProvinceCenter(destination.cubeId);
    } else if (action.type === 'open_build_dock') {
      // Phone panel system: the build sheet replaces the canvas panels.
      if (isNarrow) {
        setObjectivesOpen(false);
        setProvincesOpen(false);
        setSelectedCubeId(null);
        clearCitizenSelection();
        setKingdomCardOpen(false);
      }
      setInspectedShortTheme(null);
      setPulsingTheme(null);
      setOpenBuildCategory(action.category ?? CATEGORY_ORDER[0]);
    } else if (action.type === 'open_office') {
      // V3.2469: capture palace return before closing
      // (closing clears palace/selection), like Inspector.
      officeReturnToPalaceRef.current = palacePanelOpen;
      closeScenePanelsOnPhone();
      setOpenOfficeTab(action.tab);
    } else if (action.type === 'open_objectives') {
      // V3.2469: route via the one-big-panel guard;
      // already-open stays open (toggle would close it).
      if (!objectivesOpen) handleToggleObjectives();
    } else if (action.type === 'open_kingdom') {
      setSelectedCubeId(null);
      clearCitizenSelection();
      setActiveBuildTheme(null);
      setPulsingTheme(null);
      setOpenBuildCategory(null);
      setInspectorTab('info');
      setKingdomCardOpen(true);
    }
  };

  const handleExecuteAdvisorAction = (
    action: AdvisorAction,
    meta: { labelAr: string; projectedAr: string; faxId?: string }
  ) => {
    setAdvisorOverlayOpen(false);
    dispatch({
      type: 'LOG_ADVISOR_ACTION',
      labelAr: meta.labelAr,
      projectedAr: meta.projectedAr,
      faxId: meta.faxId,
    });

    handleExecuteRemedy(action);
  };

  // Prompt 8 Element 3.3 & Harden 3 (OPEN BOURSE, owner ruling
  // 2026-12-06 15:06): Trade handler pushes the volume delta to
  // worldBourse/current. There is NO daily volume cap for anyone —
  // the old 500/day cap (and its developer-only lift) is abolished;
  // the only limits on a trade are the real ones: the king's gold
  // when buying and the warehouse stock when selling.
  const handleTradeResource = (
    resource: TradedResourceKey,
    side: 'buy' | 'sell',
    quantity: number | 'max'
  ) => {
    if (!isWorldBourseActive || !worldUser) {
      dispatch({ type: 'TRADE_RESOURCE', resource, side, quantity });
      return;
    }
    // Administration-only law (2026-12-06 14:54): the DEVELOPER ACCOUNT
    // never trades on the world bourse, in BOTH modes — an account
    // block, not a cap. He plays/trades on his normal account, which
    // this identity check never matches.
    if (devMarketBlocked) {
      setWorldPanelError(DEV_MARKET_BLOCK_REASON_AR);
      return;
    }
    if (ownSuspended) {
      setWorldPanelError('هذه المملكة مُعلّقة من الإدارة.');
      return;
    }

    // Mirror exact traded quantity so local optimistic count matches Firestore transaction
    const curState = latestStateRef.current;
    let expectedQty = 0;
    if (side === 'buy') {
      const unitBuy = getEffectiveBuyPrice(curState.prices[resource], curState.cubes, curState.citizens);
      const maxAff = unitBuy > 0 ? Math.floor(((curState.gold * 100) + (curState.treasurySilver ?? 0)) / unitBuy) : 0;
      expectedQty = quantity === 'max' ? maxAff : Math.max(0, Math.min(quantity, maxAff));
    } else {
      const unitSell = getSellPrice(curState.prices[resource], curState.cubes, curState.citizens);
      const inStock = Math.max(0, curState.warehouse[resource] ?? 0);
      const raw = quantity === 'max' ? inStock : Math.max(0, Math.min(quantity, inStock));
      expectedQty = unitSell > 0 ? raw : 0;
    }

    dispatch({
      type: 'TRADE_RESOURCE',
      resource,
      side,
      quantity,
    });

    if (expectedQty > 0) {
      setWorldBourseUsedToday((prev) => ({
        ...prev,
        [resource]: (prev[resource] ?? 0) + expectedQty,
      }));
      void ensureAndRollWorldBourse(Date.now()).then(() =>
        pushWorldBourseVolumeDeltas(
          worldUser.uid,
          side === 'buy'
            ? { bought: { [resource]: expectedQty } }
            : { sold: { [resource]: expectedQty } }
        ).then((serverCounts) => {
          if (serverCounts) setWorldBourseUsedToday(serverCounts);
        })
      );
    }
  };

  // Prompt 8 Element 1 & 2 Auth/Sync Handlers
  const handleSignInEmail = async (email: string, password: string) => {
    const epoch = ++authEpochRef.current; // V3.2454: late result writes only if still current
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الدخول'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignUpEmail = async (email: string, password: string) => {
    const epoch = ++authEpochRef.current; // V3.2454: late result writes only if still current
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signUpWithEmail(email, password);
    } catch (err) {
      if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر إنشاء الحساب'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInGoogle = async () => {
    const epoch = ++authEpochRef.current; // V3.2454: late result writes only if still current
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutWorld = async () => {
    // V3.2730: while the absence gate freezes tick/save/cloud,
    // sign-out must not upload pre-settlement state over the gate
    // anchor — refuse before epoch, busy flag, upload and sign-out.
    if (absenceGateRef.current) {
      setAuthError('استنى تأكيد وقت الغياب، وحاول تاني.');
      return;
    }
    const epoch = ++authEpochRef.current; // V3.2454: late result writes only if still current
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (worldUser && lateCloudDeferredUidRef.current === worldUser.uid) {
        // V3.383: signing out must not overwrite the deferred
        // newer cloud save with the device kingdom.
        setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);
        return;
      }
      if (worldUser) {
        setCloudSyncStatus('pending');
        const signOutUpload = await uploadCloudSave(worldUser.uid, latestStateRef.current);
        if (!signOutUpload.ok) {
          setCloudSyncStatus('failed');
          if (epoch === authEpochRef.current) setAuthError('تعذر الحفظ قبل الخروج — لسه داخل حسابك');
          return;
        }
      }
      await signOutWorld();
      setPromoMessage(null); setReferralMessageAr(null); setAuthError(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++; // V3.2449/V3.2451/V3.2453/V3.2454: previous account's redeem/referral/auth results never cross sign-out
      setCloudSyncStatus('local-only');
    } catch (err) {
      if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));
    } finally {
      setAuthBusy(false);
    }
  };

  // V3.269 settings-save honesty: «تم الحفظ» only after the local
  // save actually reached storage AND, when signed in, the world
  // registry confirmed the write. Any failure returns its plain
  // reason; the names still apply in-session so nothing is lost.
  const handleUpdateWorldProfile = async (
    kingdomNameAr: string,
    rulerName: string
  ): Promise<{ ok: boolean; messageAr?: string }> => {
    // V3.2724: while the absence gate freezes tick/save/cloud, a
    // profile write must not slip past it — refuse before dispatch,
    // storage and registry so the gate anchor stays untouched.
    if (absenceGateRef.current) {
      return {
        ok: false,
        messageAr: 'استنى تأكيد وقت الغياب، وحاول تاني.',
      };
    }
    dispatch({
      type: 'SET_WORLD_PROFILE',
      kingdomNameAr,
      rulerName,
    });
    const updatedState = { ...latestStateRef.current, kingdomNameAr, rulerName };
    if (!saveGameToStorage(updatedState, 'profile')) {
      return {
        ok: false,
        messageAr:
          'الاسم اتغيّر، لكن حفظ الجهاز فشل: فضّي مساحة وحاول تاني.',
      };
    }
    if (onlineConfigEnabled && worldUser) {
      const pos = myWorldKingdom
        ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
        : latestStateRef.current.myWorldPos ?? null;
      if (!pos) {
        return {
          ok: false,
          messageAr:
            'اتحفظ على جهازك؛ مكان مملكتك مش معروف.\nادخل العالم المشترك وحاول تاني.',
        };
      }
      try {
        const updated = await updateWorldKingdomRegistry(
          worldUser.uid,
          updatedState,
          pos,
          worldUser.displayName
        );
        if (!updated) {
          return {
            ok: false,
            messageAr:
              'اتحفظ على جهازك؛ العالم المشترك ما أكّدش.\nتحقق من الاتصال وحاول تاني.',
          };
        }
        setMyWorldKingdom(updated);
      } catch {
        return {
          ok: false,
          messageAr:
            'اتحفظ على جهازك؛ نشر الاسم فشل.\nتحقق من الاتصال وحاول تاني.',
        };
      }
    }
    return { ok: true };
  };

  // Entry experience (2026-12-05): apply the kingdom identity a new player
  // chose on the entry screen. The entry writes the pending-identity key
  // (src/game/pendingIdentity.ts) and dispatches 'noor:identity-chosen';
  // this effect consumes the key on mount, on sign-in, and on the event —
  // whichever comes first — and the key is removed on consumption so it
  // can never apply twice. It reuses the exact profile path the Shared
  // World panel uses (SET_WORLD_PROFILE dispatch + registry refresh), so
  // entry naming and panel naming can never diverge.
  useEffect(() => {
    // V3.2724: defer while the absence gate is open (cloud-bootstrap
    // pattern) — absenceGate in deps re-runs this once the gate
    // closes, consuming the key exactly once then, never during.
    if (!onlineConfigEnabled || !worldUser || absenceGate) return;
    const applyPendingIdentity = () => {
      if (absenceGateRef.current) return;
      const result = consumePendingIdentity(
        localStorage,
        worldUser.uid,
        absenceGateRef.current !== null,
        {
          kingdomNameAr:
            latestStateRef.current.kingdomNameAr ?? DEFAULT_KINGDOM_NAME_AR,
          rulerName: latestStateRef.current.rulerName ?? DEFAULT_RULER_NAME_AR,
        },
      );
      if (result.status !== 'applied') return;
      const { kingdomNameAr, rulerName } = result;
      handleUpdateWorldProfile(kingdomNameAr, rulerName);
    };
    applyPendingIdentity();
    window.addEventListener('noor:identity-chosen', applyPendingIdentity);
    return () =>
      window.removeEventListener('noor:identity-chosen', applyPendingIdentity);
  }, [onlineConfigEnabled, worldUser, absenceGate]);

  const handleSyncCloudNow = () => {
    // V3.2730: no manual cloud upload while the absence gate is
    // open — it would stamp pre-settlement state as newest.
    if (absenceGateRef.current) {
      setAuthError('استنى تأكيد وقت الغياب، وحاول تاني.');
      return;
    }
    if (!onlineConfigEnabled || !worldUser) return;
    if (lateCloudDeferredUidRef.current === worldUser.uid) {
      setCloudSyncStatus('failed');
      setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);
      return;
    }
    setCloudSyncStatus('pending');
    const epoch = authEpochRef.current; // V3.2454: capture without bumping — sync must not silence a concurrent auth attempt
    const worldToken = worldFetchTokenRef.current; // V3.2460: uid change bumps this — a late result must not repaint the guest face
    void uploadCloudSave(worldUser.uid, latestStateRef.current).then((res) => {
      if (worldToken === worldFetchTokenRef.current) setCloudSyncStatus(res.ok ? 'synced' : 'failed');
      // V3.2462: both writes also need the uid generation — external
      // sign-out / A->B bumps worldFetchTokenRef, never the auth epoch.
      if (res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) setAuthError(null); // V3.2450: success retires the stale failure strip
      if (!res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) {
        setAuthError(
          res.failure === 'too-large'
            ? 'الحفظ أكبر من حد السحابة — لعبك محفوظ على جهازك'
            : res.failure === 'denied'
              ? 'السحابة رفضت الحفظ — لعبك محفوظ على جهازك، جرّب تاني'
              : 'تعذّر الحفظ في حسابك — لعبك محفوظ على جهازك، جرّب تاني'
        );
      }
    });
  };

  // Prompt 8 Part 2 & 3 interactive Shared World handlers (Market, Embassies, World Map)
  const alliedUids = useMemo(
    () => getActiveAlliedUids(embassyAgreements, worldUser?.uid ?? null),
    [embassyAgreements, worldUser]
  );

  const kingdomsByUid = useMemo(() => {
    const map = new Map<string, WorldKingdom>();
    for (const k of worldKingdoms) map.set(k.uid, k);
    return map;
  }, [worldKingdoms]);

  const pendingIncomingEmbassyCount = useMemo(() => {
    if (!worldUser) return 0;
    return embassyAgreements.filter(
      (a) => a.hostUid === worldUser.uid && a.status === 'pending'
    ).length;
  }, [embassyAgreements, worldUser]);

  /**
   * Personal actionable notifications (owner addition 23:28): the entry
   * badge's second half. LIVE — recomputed from state that already exists:
   * office faxes are local GameState (zero reads, always current), and
   * the online sources are the App state refreshed at sign-in hydration,
   * by the embassies/market refreshes for their own surfaces, and by the
   * panel-open light fetch. The badge itself performs zero reads. A
   * notification clears when the king ACTS (fax acted/dismissed, proposal
   * accepted/rejected, gold collected) — merely opening a surface does
   * not clear it.
   */
  const actionItems: ActionNotificationItem[] = useMemo(
    () =>
      buildActionNotifications({
        faxes: state.officeFaxes ?? [],
        embassyAgreements,
        pendingMarketClaimSilver,
        pendingEmbassyPaymentGold,
        myUid: worldUser?.uid ?? null,
      }),
    [
      state.officeFaxes,
      embassyAgreements,
      pendingMarketClaimSilver,
      pendingEmbassyPaymentGold,
      worldUser,
    ]
  );

  const worldFromLocalLines = useMemo(() => {
    if (!isWorldBourseActive || !worldBourse) return [];
    return buildLocalFromWorldLines(worldBourse, state.inflationIndex);
  }, [isWorldBourseActive, worldBourse, state.inflationIndex]);

  const refreshMarketState = async () => {
    if (!onlineConfigEnabled || !worldUser) return;
    if (worldFetchUidRef.current !== worldUser.uid) return;
    const token = worldFetchTokenRef.current;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const epochDay = getWorldEpochDay(Date.now());
      const [activeL, mineL, claimSilver] = await Promise.all([
        fetchActiveMarketListings(epochDay),
        fetchMyMarketListings(worldUser.uid),
        fetchMyMarketClaimSilver(worldUser.uid),
      ]);
      if (token !== worldFetchTokenRef.current) return;
      setMarketListings(activeL);
      setMyMarketListings(mineL);
      setPendingMarketClaimSilver(claimSilver);
      // V3.93 recovery: any permanent receipt not yet applied
      // locally (interruption after commit) lands exactly once.
      const receipts = await fetchMyMarketReceipts(worldUser.uid);
      if (token !== worldFetchTokenRef.current) return;
      const applied = new Set(
        latestStateRef.current.appliedMarketReceiptIds
      );
      // A cancel + its escrow withdraw are ONE return: apply the
      // withdraw when it exists, the cancel only for legacy listings.
      const withdrawnListings = new Set(
        receipts
          .filter((r) => r.kind === 'withdrawStock' && r.listingId)
          .map((r) => r.listingId)
      );
      for (const r of receipts) {
        if (applied.has(r.id)) continue;
        if (r.kind === 'buy' && r.resource) {
          dispatch({
            type: 'APPLY_MARKET_PURCHASE',
            resource: r.resource,
            qty: r.qty,
            buyerPaysSilver: r.amountSilver,
            sellerNameAr: 'مملكة مجاورة',
            sellerUid: r.sellerUid ?? undefined,
            receiptId: r.id,
          });
        } else if (r.kind === 'withdrawSilver') {
          dispatch({
            type: 'COLLECT_MARKET_CLAIMS',
            collectedSilver: r.amountSilver,
            claimUpdatedAt: r.createdAtMs,
            receiptId: r.id,
          });
        } else if (r.kind === 'depositSilver') {
          dispatch({
            type: 'APPLY_MARKET_WALLET_DEPOSIT',
            amountSilver: r.amountSilver,
            receiptId: r.id,
          });
        } else if (r.kind === 'depositStock' && r.resource) {
          dispatch({
            type: 'RESERVE_MARKET_LISTING',
            resource: r.resource,
            qty: r.qty,
            receiptId: r.id,
          });
        } else if (
          r.resource &&
          (r.kind === 'withdrawStock' ||
            (r.kind === 'cancelList' &&
              !(r.listingId && withdrawnListings.has(r.listingId))))
        ) {
          dispatch({
            type: 'RETURN_MARKET_STOCK',
            resource: r.resource,
            qty: r.qty,
            receiptId: r.id,
          });
        }
      }
    } catch {
      if (token === worldFetchTokenRef.current) setWorldPanelError('تعذر تحديث أخبار السوق العالمي');
    } finally {
      if (token === worldFetchTokenRef.current) setWorldPanelBusy(false);
    }
  };

  const refreshEmbassyAndMapState = async () => {
    if (!onlineConfigEnabled || !worldUser) return;
    if (worldFetchUidRef.current !== worldUser.uid) return;
    const token = worldFetchTokenRef.current;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const myPos = myWorldKingdom
        ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
        : latestStateRef.current.myWorldPos ?? { wx: 0, wy: 0 };
      const [kingdoms, agreements, payGold] = await Promise.all([
        fetchWorldKingdomsNearest(myPos, 200),
        fetchMyEmbassyAgreements(worldUser.uid),
        fetchMyEmbassyPayment(worldUser.uid),
      ]);
      if (token !== worldFetchTokenRef.current) return;
      setWorldKingdoms((prev) => mergeWorldKingdoms(prev, kingdoms));
      if (agreements !== null) setEmbassyAgreements(agreements);
      setPendingEmbassyPaymentGold(payGold);
      const nextPlots = reconcileEmbassyPlots(
        latestStateRef.current.embassyPlots,
        agreements,
        worldUser.uid,
        latestStateRef.current.cubes,
        latestStateRef.current.camp.cubeId
      );
      dispatch({ type: 'SET_EMBASSY_PLOTS', plots: nextPlots });
    } catch {
      if (token === worldFetchTokenRef.current) setWorldPanelError('تعذر تحديث أخبار السفارات والخريطة');
    } finally {
      if (token === worldFetchTokenRef.current) setWorldPanelBusy(false);
    }
  };

  const handleListMarketResource = async (
    resource: TradedResourceKey,
    qty: number,
    unitPrice: number,
    embassyOnly: boolean
  ) => {
    if (!onlineConfigEnabled || !worldUser) return;
    // Administration-only law (14:54): no world-market listings from
    // the developer account, in either mode.
    if (devMarketBlocked) {
      setWorldPanelError(DEV_MARKET_BLOCK_REASON_AR);
      return;
    }
    if (ownSuspended) {
      setWorldPanelError('هذه المملكة مُعلّقة من الإدارة.');
      return;
    }
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const cur = latestStateRef.current;
      const opKey = pendingMarketKey(worldUser.uid, `list:${resource}`);
      const res = await listResource({
        uid: worldUser.uid,
        sellerNameAr: cur.kingdomNameAr ?? STRINGS.appName,
        sellerReputation: cur.reputation,
        resource,
        qty,
        unitPriceSilver: unitPrice,
        embassyOnly,
        localWarehouseStock: cur.warehouse[resource] ?? 0,
        idempotencyKey: opKey,
      });
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر نشر العرض');
      } else {
        dispatch({
          type: 'RESERVE_MARKET_LISTING',
          resource,
          qty,
          receiptId: res.depositReceiptId,
        });
        clearPendingMarketKey(worldUser.uid, `list:${resource}`);
        await refreshMarketState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleCancelMarketListing = async (listingId: string) => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const opKey = pendingMarketKey(worldUser.uid, `cancel:${listingId}`);
      const res = await cancelListing(worldUser.uid, listingId, opKey);
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر إلغاء العرض');
      } else {
        if (res.resource && res.returnedQty && res.returnedQty > 0) {
          dispatch({
            type: 'RETURN_MARKET_STOCK',
            resource: res.resource,
            qty: res.returnedQty,
            receiptId: res.withdrawReceiptId ?? res.receiptId,
            toastMessage: `تم إلغاء العرض واسترداد ${unitsObjectCountAr(res.returnedQty)} ${STRINGS.resources[res.resource]}`,
          });
        }
        clearPendingMarketKey(worldUser.uid, `cancel:${listingId}`);
        await refreshMarketState();
        if (!res.returnedQty || res.returnedQty <= 0) {
          setWorldPanelError('اتلغى العرض، ومفيش كمية رجعت للمخزن');
        }
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleBuyMarketListing = async (listingId: string, qty: number) => {
    if (!onlineConfigEnabled || !worldUser) return;
    // Administration-only law (14:54): no player-market purchases from
    // the developer account, in either mode.
    if (devMarketBlocked) {
      setWorldPanelError(DEV_MARKET_BLOCK_REASON_AR);
      return;
    }
    if (ownSuspended) {
      setWorldPanelError('هذه المملكة مُعلّقة من الإدارة.');
      return;
    }
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const cur = latestStateRef.current;
      const opKey = pendingMarketKey(worldUser.uid, `buy:${listingId}`);
      const listing = marketListings.find((l) => l.id === listingId);
      const estimateSilver = listing
        ? Math.min(qty, listing.qty) * listing.unitPriceSilver
        : 0;
      const walletSilver = await fetchMarketWalletSilver(worldUser.uid);
      if (estimateSilver > walletSilver) {
        // Capped ingress: wallet is credited net 95%, so deposit
        // gross enough for the net to cover the shortfall; the
        // local debit is the gross (fee included), once by receipt.
        const grossSilver = depositGrossForNet(estimateSilver - walletSilver);
        const dep = await depositMarketSilver({
          uid: worldUser.uid,
          amountSilver: grossSilver,
          idempotencyKey: `${opKey.slice(0, 60)}_d`,
        });
        if (!dep.ok || !dep.receiptId) {
          setWorldPanelError(dep.errorAr ?? 'تعذر إيداع الفضة في محفظة السوق');
          return;
        }
        dispatch({
          type: 'APPLY_MARKET_WALLET_DEPOSIT',
          amountSilver: dep.amountSilver ?? grossSilver,
          receiptId: dep.receiptId,
        });
      }
      const res = await buyListing({
        buyerUid: worldUser.uid,
        listingId,
        qty,
        availableSilver: Math.floor(
          purseValueSilver({ gold: cur.gold, silver: cur.treasurySilver ?? 0 })
        ),
        idempotencyKey: opKey,
      });
      if (!res.ok || !res.resource || !res.boughtQty || res.buyerPaysSilver === undefined) {
        setWorldPanelError(res.errorAr ?? 'تعذر إتمام الشراء');
      } else {
        dispatch({
          type: 'APPLY_MARKET_PURCHASE',
          resource: res.resource,
          qty: res.boughtQty,
          buyerPaysSilver: res.buyerPaysSilver,
          sellerNameAr: res.sellerNameAr ?? 'مملكة',
          sellerUid: res.sellerUid,
          receiptId: res.receiptId,
        });
        clearPendingMarketKey(worldUser.uid, `buy:${listingId}`);
        await refreshMarketState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleCollectMarketClaims = async () => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const opKey = pendingMarketKey(worldUser.uid, 'collect');
      const res = await collectClaims(worldUser.uid, opKey);
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر تحصيل المستحقات');
      } else if (res.collectedSilver > 0) {
        dispatch({
          type: 'COLLECT_MARKET_CLAIMS',
          collectedSilver: res.collectedSilver,
          claimUpdatedAt: res.claimUpdatedAt,
          receiptId: res.receiptId,
        });
        clearPendingMarketKey(worldUser.uid, 'collect');
        setPendingMarketClaimSilver(0);
      } else {
        // V3.390: a collect press with nothing ready answers by
        // name instead of reading as silence.
        clearPendingMarketKey(worldUser.uid, 'collect');
        setPendingMarketClaimSilver(0);
        setWorldPanelError('مفيش مستحقات سوق جاهزة للتحصيل دلوقتي — مفيش حاجة\nاتضافت أو اتخصمت');
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleProposeEmbassy = async (hostUid: string, priceAgreed: number) => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const cur = latestStateRef.current;
      const host = kingdomsByUid.get(hostUid);
      const res = await proposeEmbassy({
        guestUid: worldUser.uid,
        guestNameAr: cur.kingdomNameAr ?? STRINGS.appName,
        hostUid,
        hostNameAr: host?.nameAr ?? 'مملكة مضيفة',
        priceAgreed,
        createdMonth: cur.totalMonths,
      });
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر إرسال طلب السفارة');
      } else {
        await refreshEmbassyAndMapState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleApproveEmbassy = async (agreementId: string) => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const res = await approveEmbassyProposal({
        hostUid: worldUser.uid,
        agreementId,
        cubes: latestStateRef.current.cubes,
        campCubeId: latestStateRef.current.camp.cubeId,
        existingPlots: latestStateRef.current.embassyPlots,
      });
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر قبول الاقتراح — حدّث اللوحة وحاول مجددًا');
      } else {
        // V3.273: install the allocated plot marker returned by the
        // approval — dropping it left active embassies with no
        // recorded land. SET_EMBASSY_PLOTS sanitizes on install.
        if (res.plotMarker) {
          const cur = latestStateRef.current;
          dispatch({
            type: 'SET_EMBASSY_PLOTS',
            plots: [
              ...cur.embassyPlots.filter(
                (p) => p.agreementId !== res.plotMarker!.agreementId
              ),
              res.plotMarker,
            ],
          });
        }
        await refreshEmbassyAndMapState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleRejectEmbassy = async (agreementId: string) => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const res = await rejectEmbassyProposal(worldUser.uid, agreementId);
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر رفض الطلب');
      } else {
        await refreshEmbassyAndMapState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleDissolveEmbassy = async (agreementId: string) => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const res = await requestDissolveEmbassy({
        actorUid: worldUser.uid,
        agreementId,
        currentTotalMonths: latestStateRef.current.totalMonths,
      });
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر طلب حل السفارة');
      } else {
        await refreshEmbassyAndMapState();
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleCollectEmbassyPayments = async () => {
    if (!onlineConfigEnabled || !worldUser) return;
    setWorldPanelBusy(true);
    setWorldPanelError(null);
    try {
      const res = await collectEmbassyPayments(worldUser.uid);
      if (!res.ok) {
        setWorldPanelError(res.errorAr ?? 'تعذر تحصيل عائد السفارات');
      } else if (res.collectedGold > 0) {
        dispatch({
          type: 'COLLECT_EMBASSY_PAYMENTS',
          collectedGold: res.collectedGold,
          claimUpdatedAt: res.claimUpdatedAt,
        });
        setPendingEmbassyPaymentGold(0);
      } else {
        setPendingEmbassyPaymentGold(0);
        setWorldPanelError('مفيش عائد سفارات جاهز للتحصيل دلوقتي — مفيش حاجة\nاتضافت أو اتخصمت');
      }
    } finally {
      setWorldPanelBusy(false);
    }
  };

  const handleNewGame = (): boolean => {
    // V3.2730: a new reign must not start under an open absence
    // gate — the later settlement could resurrect the old kingdom
    // over it. Refuse before clearing anything.
    if (absenceGateRef.current) return false;
    // V3.269: never start a new kingdom over an old save that failed
    // to clear — it would resurrect on reload. Keep the current
    // kingdom untouched and let Settings show the reason.
    if (!clearSavedGame(tutorialIdentity)) return false;
    setActiveBuildTheme(null);
    setInspectedShortTheme(null);
    setPulsingTheme(null);
    setOpenBuildCategory(null);
    setObjectivesOpen(false);
    setProvincesOpen(false);
    setSelectedCubeId(null);
    clearCitizenSelection();
    setKingdomCardOpen(false);
    setInspectorTab('info');
    setBourseModalOpen(false);
    setShowLevel2Modal(false);
    setShowLevel3Modal(false);
    officeReturnToPalaceRef.current = false;
    setOpenOfficeTab(null);
    setBankOverlayOpen(false);
    setAdvisorOverlayOpen(false);
    setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); setReferralMessageAr(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++; // V3.2449/V3.2451/V3.2453/V3.2454: previous kingdom's redeem/referral/auth results never cross reign/restore
    setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null);
    setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); // V3.2441: previous kingdom's error never crosses reign/restore
    setWorldMapOpen(false);
    setInfoTheme(null);
    setInfoReturnCategory(null);
    setAwayReport(null);
    // V3.1442: the new reign learns live, not after reload —
    // saved progress was cleared above, so reopen the program
    // from step zero and drop the old reign's tutorial state.
    // V3.1454: the new reign still gets first-month guidance —
    // the old reign's saved pill dismissal does not carry over.
    setDismissedPillKeys([]);
    if (tutorialIdentity) clearAdvisorPillDismissals(tutorialIdentity);
    setJitStepId(null);
    setReplayStepId(null);
    setTutorialGuideOpen(false);
    setOpenedFlags([]);
    setTutorialNonce((n) => n + 1);
    setTutorialOpen(true);
    dispatch({ type: 'NEW_GAME' });
    setResetSignal((n) => n + 1);
    return true;
  };

  const handlePinGolden = (): boolean => {
    const pinned =
      pinGoldenSave(latestStateRef.current, Date.now()) !== null;
    refreshGoldenMeta();
    return pinned;
  };

  // V3.428: export/import wired — checksum envelope, golden backup
  // of the current kingdom pinned BEFORE any replacement.
  const handleExportSave = (): string =>
    JSON.stringify(buildSaveTransfer(serializeGameState(latestStateRef.current, Date.now()), Date.now()));
  const handleImportSave = (text: string): string => {
    // V3.2730: no save replacement under an open absence gate.
    if (absenceGateRef.current) return 'استنى تأكيد وقت الغياب، وحاول تاني.';
    const res = parseSaveTransfer(text);
    if (!res.ok) return res.reasonAr;
    if (pinGoldenSave(latestStateRef.current, Date.now()) === null)
      return 'معرفناش نحفظ نسخة احتياطية من مملكتك — الاستيراد وقف.';
    refreshGoldenMeta();
    // V3.2742: persist before dispatch/success — a reload or kill
    // inside the autosave window must not undo an announced import.
    const persisted = persistImportedSave(res.save, Date.now());
    if (!persisted.ok)
      return 'معرفناش نثبت النسخة على الجهاز — الاستيراد وقف.';
    dispatch({ type: 'APPLY_GOLDEN_SAVE', save: persisted.save, toastMessage: 'رجعت نسخة مملكتك من الملف.' });
    setResetSignal((n) => n + 1);
    setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++;
    return 'رجعت نسخة مملكتك من الملف.';
  };

  const handleRestoreGolden = () => {
    // V3.2730: no golden replacement under an open absence gate.
    if (absenceGateRef.current) return 'absence-gate';
    const res = restoreGoldenSave(Date.now());
    if (res.status === 'restored') {
      // Close every overlay like a new game does, then apply the
      // verified golden payload as the whole state.
      setActiveBuildTheme(null);
      setInspectedShortTheme(null);
      setPulsingTheme(null);
      setOpenBuildCategory(null);
      setObjectivesOpen(false);
      setProvincesOpen(false);
      setSelectedCubeId(null);
      clearCitizenSelection();
      setKingdomCardOpen(false);
      setInspectorTab('info');
      setBourseModalOpen(false);
      setShowLevel2Modal(false);
      setShowLevel3Modal(false);
      officeReturnToPalaceRef.current = false;
      setOpenOfficeTab(null);
      setBankOverlayOpen(false);
      setAdvisorOverlayOpen(false);
      setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; // V3.2449/V3.2454: previous kingdom's redeem/auth results never cross reign/restore
      setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null);
      setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); // V3.2441: previous kingdom's error never crosses reign/restore
      setWorldMapOpen(false);
      setInfoTheme(null);
      setInfoReturnCategory(null);
      setAwayReport(null);
      dispatch({
        type: 'APPLY_GOLDEN_SAVE',
        save: res.save,
        toastMessage: STRINGS.modals.goldenRestoreDone,
      });
      setResetSignal((n) => n + 1);
      setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++;
    }
    // On failure (tampered/missing/write-failed) the modal stays
    // open so its warning is what the player sees; nothing was
    // applied, so the current kingdom is untouched (V3.345).
    refreshGoldenMeta();
    return res.status;
  };

  const handleCloseLevel2Modal = () => {
    setShowLevel2Modal(false);
    dispatch({ type: 'CLEAR_LEVEL2_NOTICE' });
  };

  const handleCloseLevel3Modal = () => {
    setShowLevel3Modal(false);
    dispatch({ type: 'CLEAR_LEVEL2_COMPLETED_NOTICE' });
  };

  // Playtest perf law (2026-12-09): any heavy full-screen window
  // covering the world throttles WebGL drawing to a heartbeat
  // (renderThrottle.ts) instead of rendering at full rate under it.
  // Small scene panels (inspector, objectives, build sheet) are NOT
  // in this list — the world stays live beside them.
  const heavyOverlayOpen =
    !entered ||
    awayReport !== null ||
    bourseModalOpen ||
    // Settings is NOT heavy: its «الأداء» section is where the
    // player reads FPS and changes quality, so the world must
    // keep presenting live beside it — suspending here left the
    // FPS readout stuck on «جارٍ القياس» for as long as Settings
    // stayed open (owner, 2026-12-09).
    notificationsOpen ||
    showLevel2Modal ||
    showLevel3Modal ||
    openOfficeTab !== null ||
    designsStoreOpen ||
    bankOverlayOpen ||
    advisorOverlayOpen ||
    sharedWorldOpen ||
    infoTheme !== null ||
    marketOverlayOpen ||
    embassyOverlayOpen ||
    worldMapOpen ||
    stockOpen ||
    adminConsoleOpen;

  // V3.1266: advisor first step inside the advisor button itself —
  // hidden while the advice pill already shows it or a long panel
  // is open (same panel list that hides the camera cluster).
  const advisorStepAr = entered
    ? mainScreenAdvisorStepAr(state, playerLevel, {
        pillVisible:
          (isFirstMonthKingdom(state) || Boolean(state.advisorHelp?.enabled)) &&
          !advisorPillDismissed(dismissedPillKeys, state.totalMonths, deriveFirstStep(state, playerLevel).id),
        longPanelOpen:
          objectivesOpen || provincesOpen || advisorOverlayOpen ||
          bankOverlayOpen || bourseModalOpen || settingsModalOpen ||
          notificationsOpen || stockOpen || hudDetail !== null ||
          marketOverlayOpen || embassyOverlayOpen || sharedWorldOpen ||
          worldMapOpen || designsStoreOpen || searchPanelOpen ||
          openOfficeTab !== null || palacePanelOpen,
      })
    : null;

  return (
    <div
      dir="rtl"
      className="h-dvh w-full flex flex-col bg-[#0E3A34] overflow-hidden"
    >
      {/* Slim Top Bar (48px) */}
      <TopBar
        state={state}
        timeSpeed={timeSpeed}
        onTimeSpeedChange={setTimeSpeed}
        qualityMode={qualityMode}
        qualityTier={qualityTier}
        onQualityModeChange={handleQualityModeChange}
        cloudSyncStatus={cloudSyncStatus}
        localSaveFailed={localSaveFailed}
        accountUser={worldUser}
        developerModePref={devModePref}
        onDeveloperModeChange={handleDevModeChange}
        onOpenAdminConsole={handleOpenAdminConsole}
        accountProActive={ownProActive}
        isOnlineWorld={isOnlineSession}
        pendingEmbassyProposals={pendingIncomingEmbassyCount}
        onOpenSharedWorld={() => {
          closeScenePanelsOnPhone();
          setSharedWorldOpen(true);
        }}
        onOpenStock={() => {
          closeScenePanelsOnPhone();
          setStockOpen(true);
        }}
        onOpenMarket={() => {
          closeScenePanelsOnPhone();
          setMarketFilterSellerUid(null);
          setMarketOverlayOpen(true);
          void refreshMarketState();
        }}
        onOpenEmbassies={() => {
          closeScenePanelsOnPhone();
          setEmbassyTargetHostUid(null);
          setEmbassyOverlayOpen(true);
          void refreshEmbassyAndMapState();
        }}
        onOpenWorldMap={() => {
          closeScenePanelsOnPhone();
          setWorldMapOpen(true);
          void refreshEmbassyAndMapState();
        }}
        onOpenDesignsStore={() => {
          closeScenePanelsOnPhone();
          setDesignsStoreOpen(true);
        }}
        onOpenAdvisor={() => handleOpenAdvisor()}
        advisorStepAr={advisorStepAr}
        onOpenHudDetail={(kind) => {
          // V3.2469: HUD layer replaces scene on phones,
          // like Inspector gold and search HUD doors.
          closeScenePanelsOnPhone();
          setHudDetail(kind);
          // V3.2747: welcome practice — a real gold press
          // (or guide press) latches even if already open.
          if (kind === 'gold') setOpenedFlags((prev) =>
            prev.includes('treasury-opened') ? prev
              : [...prev, 'treasury-opened']);
        }}
        onOpenLevel={() => {
          // V3.1435: level badge opens challenge goals, where
          // «تفاصيل المستوى» lives; latch tutorial practice.
          setOpenedFlags((prev) => prev.includes('level-opened')
            ? prev : [...prev, 'level-opened']);
          openGoalsTab('challenge');
        }}
        onOpenBourse={() => {
          closeScenePanelsOnPhone();
          setBourseModalOpen(true);
        }}
        notificationsUnread={totalNotificationCount(devNewsUnread, actionItems)}
        onOpenNotifications={() => handleOpenNotifications()}
        onOpenSettings={() => {
          closeScenePanelsOnPhone();
          refreshGoldenMeta();
          setSettingsModalOpen(true);
        }}
        onMenuLayerChange={setTopBarLayer}
        menuCloseSignal={topBarMenuCloseSignal}
        buildPanelOpen={openBuildCategory !== null}
      />

      {hudDetail && (
        <HudDetailsPanel
          kind={hudDetail}
          peopleFilterRequest={peopleFilterRequest}
          state={state}
          onClose={() => { setHudDetail(null); setPeopleFilterRequest(null); }}
          onOpenCitizen={(citizenId) => {
            // V3.672: registry row carries a living-registry id;
            // resolve to the live agent like search/family (V3.664)
            // or the card opens a different citizen.
            setHudDetail(null);
            setPeopleFilterRequest(null);
            handleSelectCitizenByRegistryId(citizenId);
          }}
          onFix={(target: SatisfactionFixTarget, reasonId?: string) => {
            // V3.2096: satisfaction-used latches only from
            // a real reason press inside the satisfaction
            // panel, before the gold early branch the
            // arrears reason routes through; population
            // stat presses carry no reason id.
            if (hudDetail === 'satisfaction' &&
                tutorialSatisfactionReasonCounts(reasonId))
              setOpenedFlags((prev) =>
                prev.includes('satisfaction-used')
                  ? prev : [...prev, 'satisfaction-used']);
            if (target.kind === 'gold') {
              setHudDetail('gold');
              return;
            }
            setHudDetail(null);
            setPeopleFilterRequest(null);
            if (target.kind === 'cube') {
              setSelectedCubeId(target.cubeId);
              worldRef.current?.focusOnCube(target.cubeId);
            } else if (target.kind === 'build') {
              handleFixHint(target.themeId as ThemeId);
            } else if (target.kind === 'investment') {
              handleOpenAdvisor('investment');
            } else if (target.kind === 'goals') {
              setObjectivesOpen(true);
            } else if (target.kind === 'bank') {
              setBankOverlayOpen(true);
            } else if (target.kind === 'office') {
              setOpenOfficeTab(target.tab as PalaceOfficeTab);
            } else {
              handleOpenAdvisor();
            }
          }}
        />
      )}

      {/* Gold Bourse News Ticker */}
      <Ticker
        message={state.tickerMessage}
        level={mainObjectiveLevel}
        isDeveloper={isDeveloperModeActive}
        onOpenBourse={() => {
          closeScenePanelsOnPhone();
          setBourseModalOpen(true);
        }}
      />

      {/* V3.288 first-minute guidance (Instinct defect on V3.285):
          after the story a first-month kingdom gets ONE named first
          step from its real shortage, one tap to the remedy. It
          vanishes when acted on/closed, when the shortage is fixed
          (derived, never stored), and never shows to older kingdoms. */}
      {entered && (isFirstMonthKingdom(state) || state.advisorHelp?.enabled) && (() => {
        const step = deriveFirstStep(state, playerLevel);
        if (advisorPillDismissed(dismissedPillKeys, state.totalMonths, step.id)) return null;
        return (
          <div dir="rtl" data-ui="advice-pill" className="advice-pill mx-2 mt-1 rounded-xl bg-[#14524A]/95 border border-[#C9962E] shadow-lg px-2.5 py-1 flex items-center gap-2 flex-nowrap shrink-0">
            {/* V3.3087 owner HUD: advice title wraps naturally over
                two lines instead of truncating mid-word on phone. */}
            <span className="text-[#F2CA6B] text-[13px] leading-5 font-extrabold line-clamp-2 min-w-0 flex-1">{step.titleAr}</span>
            <span className="max-sm:hidden text-white text-xs font-bold whitespace-pre-line">{step.reasonAr}</span>
            {step.costAr && <span className="max-sm:hidden text-[#F2CA6B] text-xs font-bold whitespace-pre-line">{step.costAr}</span>}
            {step.planAr && <span className="max-sm:hidden text-white/90 text-xs font-bold whitespace-pre-line">{step.planAr}</span>}
            <button
              type="button"
              onClick={() => handleExecuteRemedy(step.action)}
              className="min-h-11 px-3.5 py-1 rounded-lg bg-[#C9962E] hover:bg-[#D8A73F] text-[#2B2118] text-xs font-extrabold shadow-sm transition-colors"
            >
              {step.buttonAr}
            </button>
            <button
              type="button"
              aria-label="إغلاق التوجيه"
              onClick={() => {
                const keys = addAdvisorPillDismissal(dismissedPillKeys, state.totalMonths, step.id);
                setDismissedPillKeys(keys);
                if (tutorialIdentity) saveAdvisorPillDismissals(tutorialIdentity, keys);
              }}
              className="min-h-11 min-w-11 px-2 py-1 rounded-lg text-white/80 hover:text-white text-xs font-extrabold"
            >
              ✕
            </button>
          </div>
        );
      })()}

      {/* V3.2312: error + pinned banners are in-flow strips
          after the advice pill, not fixed overlays: fixed
          top 68/114 sat on the pill buttons with the pill
          showing and on the chips row without it. In flow
          they push the canvas and the measured --scene-top
          anchor moves chips/menu/goals together. */}
      {/* V5 Prompt 2 Element 5: Slim non-blocking Prayer Banner (auto-dismisses after 6s) */}
      <PrayerBanner banner={state.prayerBanner} />
      {visitorPublishFailed && (
        <div dir="rtl" role="status" aria-live="polite" className="mx-2 mt-1.5 shrink-0 bg-[#7f1d1d] text-white px-[14px] py-2 rounded-[10px] font-bold text-center">
          {SHAPE_PUBLISH_FAILED_AR}
        </div>
      )}

      {/* Administration-only / suspension notices (katib 9b): the honest
          in-UI reason when a market path refuses the developer account
          (both modes) or a suspended kingdom. */}
      {(devMarketBlocked || ownSuspended) && !marketOverlayOpen && !embassyOverlayOpen && worldPanelError && (
        <div dir="rtl" role="alert" className="mx-2 mt-1.5 shrink-0 bg-[#7f1d1d] text-white px-[14px] py-2 rounded-[10px] font-bold text-center">
          {worldPanelError}
          <button
            type="button"
            aria-label="إغلاق رسالة الخطأ"
            onClick={() => setWorldPanelError(null)}
            className="min-h-11 min-w-11 px-2 py-1 rounded-lg text-white/80 hover:text-white text-xs font-extrabold align-middle"
            style={{ marginInlineStart: 10 }}
          >
            ✕
          </button>
        </div>
      )}
      {ownSuspended && (
        <div dir="rtl" role="status" aria-live="polite" style={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', zIndex: 80, background: '#7f1d1d', color: '#fff', padding: '8px 14px', borderRadius: 10, fontWeight: 700, maxWidth: 'calc(100vw - 1rem)', textAlign: 'center' }}>
          هذه المملكة مُعلّقة من الإدارة — التداول في سوق اللاعبين متوقف<br />
          حتى إعادة التفعيل.
        </div>
      )}
      {pinnedBroadcast && (
        <div dir="rtl" role="status" aria-live="polite" className="mx-2 mt-1.5 shrink-0 max-h-24 overflow-y-auto bg-[#14524A] text-white px-[14px] py-2 rounded-[10px] text-center">
          📌 {pinnedBroadcast.title} — {pinnedBroadcast.body}
        </div>
      )}

      {/* Explicit Clickable Milestone Notice Banners (never auto-opening modals) */}
      {(state.level2UnlockedNotice || state.level2CompletedNotice) && (
        <div className="w-full bg-[#11453E] border-b border-[#C9962E]/50 px-3 py-1 flex items-center justify-center gap-2 flex-wrap shrink-0">
          {state.level2UnlockedNotice && (
            <button
              type="button"
              onClick={() => setShowLevel2Modal(true)}
              className="min-h-11 flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-[#C9962E] hover:bg-[#D8A73F] text-[#2B2118] text-xs font-extrabold shadow-sm transition-colors"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{STRINGS.level2ReadyBanner}</span>
            </button>
          )}
          {state.level2CompletedNotice && (
            <button
              type="button"
              onClick={() => setShowLevel3Modal(true)}
              className="min-h-11 flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-[#C9962E] hover:bg-[#D8A73F] text-[#2B2118] text-xs font-extrabold shadow-sm transition-colors"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{STRINGS.level3ReadyBanner}</span>
            </button>
          )}
        </div>
      )}

      {/* V3.403: side backup return to the last large panel closed.
          Fixed on the left edge, small, never blocks the map centre
          or the build rail; hidden when there is nowhere to return. */}
      {sideReturnVisible(lastPanel, {
        objectivesOpen,
        provincesOpen,
        openBuildCategory,
        advisorOpen: advisorOverlayOpen,
        bankOpen: bankOverlayOpen,
        bourseOpen: bourseModalOpen,
        settingsOpen: settingsModalOpen,
        notificationsOpen,
        stockOpen,
        hudDetail,
        marketOpen: marketOverlayOpen,
        embassyOpen: embassyOverlayOpen,
        sharedOpen: sharedWorldOpen,
        worldMapOpen,
        designsOpen: designsStoreOpen,
        searchOpen: searchPanelOpen,
        officeTab: openOfficeTab,
        palaceOpen: palacePanelOpen,
        citizenOpen: citizenInfo !== null,
        selectionOpen: selectedCubeId !== null,
        modalOpen: Boolean(awayReport) || infoTheme !== null ||
          showLevel2Modal || showLevel3Modal ||
          // V3.2363: guide z-[96] owns screen; pill z-[130]
          // floated over it (settings registered on open).
          tutorialGuideOpen ||
          landOfferVisible ||
          (entered && absenceGate &&
            (absenceGate.shownUntrusted ||
              absenceGate.status !== 'checking')),
        noticeOpen: Boolean(adviceNoticeAr),
        topBarOpen: topBarLayer !== null,
        adminOpen: adminConsoleOpen && isDeveloperModeActive && Boolean(worldUser),
        armedOpen: Boolean(activeBuildTheme || activeBridgeKind),
        visitOpen: Boolean(visitingKingdom),
      }) &&
        lastPanel && (
          <button
            type="button"
            onClick={handleSideReturn}
            aria-label={`ارجع إلى ${lastPanelLabelAr(lastPanel)}`}
            data-return-button="true"
            className="fixed left-3 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[130] min-h-11 rounded-full border border-[#C9962E] bg-[#14524A]/95 px-3 py-2 text-xs font-extrabold text-[#FBF3DF] shadow-lg"
          >
            ↩ ارجع: {lastPanelLabelAr(lastPanel)}
          </button>
        )}

      {/* Main Viewport: Desktop RTL Right=56px Icon Rail + Full-Bleed Map; Mobile Full-Bleed Map + 56px Bottom Icon Bar */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Desktop Icon Rail sits on the RIGHT in RTL; Mobile Icon Bar renders via flex order at bottom */}
        {/* V3.442 Instinct V3.440: crown still dead live. The rail
            must sit above every header/menu layer so no cluster can
            intercept crown/search presses at any width. */}
        <div className="order-2 lg:order-1 flex shrink-0 relative z-[60]">
          <BuildDock
            gold={treasuryExactGold(state.gold, state.treasurySilver)}
            level={mainObjectiveLevel}
            warehouse={state.warehouse}
            prices={state.prices}
            cubes={state.cubes}
            activeBuildTheme={activeBuildTheme}
            inspectedShortTheme={inspectedShortTheme}
            openCategory={openBuildCategory}
            pulsingTheme={pulsingTheme}
            pulsingBridgeKind={pulsingBridgeKind}
            kingdomOpen={kingdomCardOpen || selectedCube?.themeId === 'palace'}
            pendingLandRequests={state.landRequests.length}
            onToggleCategory={handleToggleCategory}
            onSelectTheme={handleSelectBuildTheme}
            onOpenInfo={handleOpenBuildingInfo}
            onInspectShortTheme={setInspectedShortTheme}
            onBuyMaterials={handleBuyMaterials}
            onBuildProducer={handleBuildProducer}
            materialRequests={state.materialRequests}
            alliedCount={alliedUids.size}
            onPublishMaterialRequest={handlePublishMaterialRequest}
            onCancelMaterialRequest={handleCancelMaterialRequest}
            onOpenAlliance={() => { closeScenePanelsOnPhone(); setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); }} // V3.2469: alliance layer replaces scene on phones, like TopBar embassies
            onToggleKingdom={handleToggleKingdom}
            pastureAnimal={pastureAnimalChoice}
            onSetPastureAnimal={setPastureAnimalChoice}
            kingsCoinCents={state.kingsCoin.unlocked ? state.kingsCoin.coinCents : 0}
            payWithCoins={payWithCoins}
            onSetPayWithCoins={setPayWithCoins}
            isDeveloper={isDeveloperModeActive}
            activeBridgeKind={activeBridgeKind}
            onSelectBridge={(kind) => {
              setActiveBridgeKind(kind);
              if (kind !== null) {
                // V3.2513: search-armed bridge has no
                // open sheet (search nulled it); bridge
                // cards live in every sheet, food is
                // the canonical build door to return to.
                armedCategoryRef.current =
                  openBuildCategory ?? 'food';
                setActiveBuildTheme(null);
                setOpenBuildCategory(null);
                setSelectedCubeId(null);
              }
            }}
            citizens={state.citizens}
            bridges={state.bridges ?? []}
            searchGoals={searchPanelOpen
              ? openGoalCards(state.openGoals,
                  countWorkingCitizens(state.cubes, state.citizens,
                    state.totalMonths), Date.now(), 0)
                  .map((c) => ({ id: c.id, labelAr: c.labelAr,
                    period: c.period }))
              : []}
            isNarrow={isNarrow}
            onSearchOpenChange={handleSetSearchOpen}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onSearchTyped={(value) => {
              // V3.2368: real typing finishes search-used
              // (card gated behind the panel now); programmatic
              // query fills never reach this handler.
              if (value.trim()) setOpenedFlags((prev) =>
                prev.includes('search-used') ? prev : [...prev, 'search-used']);
            }}
            searchOpen={searchPanelOpen}
            onSearchCitizen={(id) => {
              // V3.2467: phone one-big-panel parity with world
              // tap — close scene panels before selecting
              // (closeScenePanels clears selection).
              closeScenePanelsOnPhone();
              // V3.664 Instinct V3.650: search carries the registry
              // citizenId; selection resolves live AGENT ids. Passing
              // the registry id raw opened a different citizen's card.
              setSearchPanelOpen(false);
              setSelectedCubeId(null);
              handleSelectCitizenByRegistryId(id, true);
            }}
            onSearchLand={(cubeId, themeId) => {
              // V3.2467: as the citizen door above.
              closeScenePanelsOnPhone();
              setSearchPanelOpen(false);
              // V3.440 Instinct: saved bridge not visible after
              // zoom/drag — search press flies to the place and
              // opens its panel (bridge panel carries demolish).
              setSearchFocusTheme(themeId ?? null);
              setSelectedCubeId(cubeId); clearCitizenSelection();
              worldRef.current?.focusOnCube(cubeId);
            }}
            onSearchMenu={(menuId) => {
              setSearchPanelOpen(false);
              // V3.2468: full-layer search doors put scene
              // panels away on phones first, like every
              // TopBar/Inspector door — else objectives/
              // provinces/selection resurface stale when
              // the overlay closes. Bourse (locked press
              // must destroy nothing) and offices (palace
              // return capture) close in their branches;
              // advisor/notifications/objectives/provinces/
              // build/kingdom already guard themselves.
              if (['bank', 'stock', 'settings', 'market',
                'embassies', 'shared', 'designs', 'worldmap',
                'market-listings', 'market-claims',
                'designs-civilization', 'designs-building',
                'gold', 'population', 'satisfaction', 'stars',
                'people-workers', 'people-jobless',
                'people-sick', 'people-families'].includes(menuId))
                closeScenePanelsOnPhone();
              if (menuId === 'objectives') { if (!objectivesOpen) handleToggleObjectives(); } // V3.2466: one-big-panel guard, no stacking
              else if (menuId === 'advisor') handleOpenAdvisor();
              else if (menuId === 'bank') setBankOverlayOpen(true);
              else if (menuId === 'bourse') {
                // V3.2457: search lists the bourse at level 1 with
                // no lock hint; pressing must name the lock (the
                // existing remedy reason), never arm the hidden
                // raw open the render gate would swallow.
                const availability = adviceAvailability({ type: 'open_bourse' }, playerLevel, isDeveloperModeActive);
                if (!availability.available) setAdviceNoticeAr(availability.lockedReasonAr);
                else { closeScenePanelsOnPhone(); setBourseModalOpen(true); } // V3.2468: available press closes scene like TopBar; locked destroys nothing
              }
              else if (menuId === 'stock') setStockOpen(true);
              else if (menuId === 'settings') { refreshGoldenMeta(); setSettingsModalOpen(true); } // V3.2443: search door reads golden slot like TopBar, never false-none/stale
              else if (menuId === 'kingdom') handleToggleKingdom();
              // V3.879: panels search could not find at all.
              else if (menuId === 'market') { setMarketOverlayOpen(true); void refreshMarketState(); } // V3.2444: search door fetches like notice/TopBar, never false-empty/stale
              else if (menuId === 'embassies') { setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); } // V3.2446: search door fetches like TopBar, never stale agreements/dues
              else if (menuId === 'shared') setSharedWorldOpen(true);
              else if (menuId === 'notifications') handleOpenNotifications(); // V3.2442: search door fetches like the bell, never stale/false-empty
              else if (menuId === 'provinces') { if (!provincesOpen) handleToggleProvinces(); } // V3.2466: one-big-panel guard, no stacking
              else if (menuId === 'designs') setDesignsStoreOpen(true);
              else if (menuId === 'worldmap') { setWorldMapOpen(true); void refreshEmbassyAndMapState(); } // V3.2445: search door fetches like TopBar, never stale agreements/payment
              else if (menuId === 'gold') setHudDetail('gold');
              else if (menuId === 'population') setHudDetail('population');
              else if (menuId === 'satisfaction') setHudDetail('satisfaction');
              else if (menuId === 'stars') setHudDetail('stars');
              // V3.880: exact face names search could not find.
              else if (menuId === 'summary') handleOpenAdvisor('briefing');
              else if (menuId === 'offices') { if (isNarrow) officeReturnToPalaceRef.current = palacePanelOpen; closeScenePanelsOnPhone(); setOpenOfficeTab('labor'); } // V3.2468: capture palace return before closing, like Inspector door
              else if (menuId === 'build') handleToggleCategory('food'); // V3.2466: build guard closes objectives/provinces
              // V3.881: build sections by exact face name.
              else if (menuId === 'build-food') handleToggleCategory('food'); // V3.2466: build guard closes objectives/provinces
              else if (menuId === 'build-mines') handleToggleCategory('mines'); // V3.2466: build guard closes objectives/provinces
              else if (menuId === 'build-industry') handleToggleCategory('industry'); // V3.2466: build guard closes objectives/provinces
              else if (menuId === 'build-trade') handleToggleCategory('trade'); // V3.2466: build guard closes objectives/provinces
              else if (menuId === 'build-welfare') handleToggleCategory('welfare'); // V3.2466: build guard closes objectives/provinces
              // V3.882: advisor tabs by exact face name.
              else if (menuId === 'advisor-daily') handleOpenAdvisor('daily');
              else if (menuId === 'advisor-mail') handleOpenAdvisor('faxes');
              else if (menuId === 'advisor-decrees') handleOpenAdvisor('decrees');
              // V3.888: investment-requests section by exact name.
              else if (menuId === 'advisor-investment') handleOpenAdvisor('investment');
              // V3.883: goals tabs by exact face name.
              else if (menuId === 'goals-daily') openGoalsTab('daily');
              else if (menuId === 'goals-weekly') openGoalsTab('weekly');
              else if (menuId === 'goals-monthly') openGoalsTab('monthly');
              else if (menuId === 'goals-challenge') openGoalsTab('challenge');
              else if (menuId === 'goals-claim-details') openGoalsTab('daily');
              // V3.886: market tabs by exact face name.
              else if (menuId === 'market-listings') openMarketTab('my_listings');
              else if (menuId === 'market-claims') openMarketTab('claims');
              // V3.887: diamond-store axes by exact face name.
              else if (menuId === 'designs-civilization') openDesignsAxis('package');
              else if (menuId === 'designs-building') openDesignsAxis('building');
              // V3.889: registry filters by exact face name.
              else if (menuId === 'people-workers') openPeopleFilter('workers');
              else if (menuId === 'people-jobless') openPeopleFilter('jobless');
              else if (menuId === 'people-sick') openPeopleFilter('sick');
              else if (menuId === 'people-families') openPeopleFilter('families');
              // V3.890: province sections by exact face name.
              else if (menuId === 'provinces-camp') openProvinceSection('camp');
              else if (menuId === 'provinces-events') openProvinceSection('events');
            }}
            onSearchOffice={(tab) => { setSearchPanelOpen(false); if (isNarrow) officeReturnToPalaceRef.current = palacePanelOpen; closeScenePanelsOnPhone(); setOpenOfficeTab(tab); }} // V3.2468: as offices search door above
          />
        </div>

        {/* Full-Bleed 3D Isometric RTS World Canvas */}
        <div className="order-1 lg:order-2 flex-1 min-w-0 min-h-0 flex relative">
          <Suspense fallback={null}>
          <WorldCanvas
            ref={worldRef}
            cubes={state.cubes}
            level={effectiveGateLevel}
            population={state.population}
            gold={state.gold}
            satisfaction={state.satisfaction}
            selectedCubeId={selectedCubeId}
            bulkSelectedCubeIds={bulkBuyMode ? bulkSelectedCubeIds : undefined}
            selectedCitizenId={selectedCitizenId}
            followCitizenId={followCitizenId}
            activeBuildTheme={activeBuildTheme}
            markKind={placementMarkKind}
            bridges={state.bridges ?? []}
            activeBridgeKind={activeBridgeKind}
            landRequests={state.landRequests}
            staffedSlots={staffing.staffedSlots}
            provinces={state.provinces}
            camp={state.camp}
            citizens={state.citizens}
            embassyPlots={state.embassyPlots}
            estatePlotCubeIds={(state.assetShares ?? []).map(
              (r) => r.cubeId)}
            placementPairObjectives={{
              farmDone: state.objectives.some(
                (o) => o.id === 'build_farm' && o.completed
              ),
              seaDone: state.objectives.some(
                (o) => o.id === 'build_sea' && o.completed
              ),
            }}
            clockSecondsOfDay={state.clock.secondsOfDay}
            totalMonths={state.totalMonths}
            activePrayer={state.activePrayer}
            gameDay={state.day}
            visualSelection={visualPreview ?? state.visualSelection}
            transportJobs={state.chains.jobs}
            chainTick={state.chains.tick}
            chains={state.chains}
            cemetery={state.cemetery}
            decrees={state.decrees}
            estates={state.estates}
            warehouse={state.warehouse}
            eternalRecord={state.eternalRecord}
            lastJoinedVillageCubeId={state.lastJoinedVillageCubeId}
            lastJoinedVillageSeq={state.lastJoinedVillageSeq}
            lastDefectedCubeId={state.lastDefectedCubeId}
            lastDefectedSeq={state.lastDefectedSeq}
            resetSignal={resetSignal}
            playerIdentity={myPlayerId}
            neighbourKingdoms={neighbourKingdoms}
            qualityTier={qualityTier}
            renderSuspended={heavyOverlayOpen}
            cameraControlsHidden={
              // V3.2585: build sheet/panel and Inspector card
              // (z-30) covered the z-20 camera cluster — they
              // join the V3.1259 long-panel hide list.
              // V3.2587: building-info modal (z-50 backdrop)
              // likewise; cluster returns when it closes.
              infoTheme !== null ||
              openBuildCategory !== null ||
              selectedCubeId !== null || citizenInfo !== null ||
              kingdomCardOpen ||
              objectivesOpen || provincesOpen || advisorOverlayOpen ||
              bankOverlayOpen || bourseModalOpen || settingsModalOpen ||
              notificationsOpen || stockOpen || hudDetail !== null ||
              marketOverlayOpen || embassyOverlayOpen || sharedWorldOpen ||
              worldMapOpen || designsStoreOpen || searchPanelOpen ||
              openOfficeTab !== null || palacePanelOpen
            }
            onCubeClick={handleCubeClick}
            onCitizenClick={handleCitizenClick}
            onAlertBadgeClick={handleAlertBadgeClick}
            onPrayerCitizenCompleted={(sessionId, citizenId) =>
              dispatch({ type: 'PRAYER_CITIZEN_COMPLETED', sessionId, citizenId })
            }
            onCancelBuild={cancelPlacement}
            onRecenter={() => setFollowCitizenId(null)}
            onUserCameraMove={() => {
              // V3.2085: «حرّك الكاميرا داخل الزيارة» finishes
              // only on real user camera motion while visiting.
              if (!visitingKingdom) return;
              setOpenedFlags((prev) => prev.includes('visit-used')
                ? prev : [...prev, 'visit-used']);
            }}
          >
            {/* Top-left Map Chips: Objectives + Provinces (both closed by default, open ONLY on user click).
                While multi-buy mode is active the chips stack BELOW the top confirmation bar
                (honest displacement — the bar never covers them). */}
            <div
              className={`absolute left-3 z-20 flex flex-col items-start max-w-[calc(100%-24px)] ${
                !bulkBuyMode
                  ? 'top-3'
                  : bulkSummary.blockedIds.length > 0 || !bulkFundingOk
                    ? 'top-[140px]'
                    : 'top-[96px]'
              }`}
            >
              <div ref={sceneChipsRowRef} className="flex items-center gap-1.5 flex-wrap">
                <ObjectivesChip
                  state={state}
                  isOpen={objectivesOpen}
                  onToggle={handleToggleObjectives}
                />
                <ProvincePanelChip
                  provinceCount={state.provinces.length}
                  pendingArrivals={state.pendingArrivals}
                  isOpen={provincesOpen}
                  onToggle={handleToggleProvinces}
                />
              </div>

              <Objectives
                state={state}
                isOpen={objectivesOpen}
                onToggle={handleToggleObjectives}
                onSelectObjective={handleSelectObjective}
                onChoosePersonalGoal={(category) => dispatch({ type: 'CHOOSE_PERSONAL_GOAL', category })}
                onDeferPersonalGoal={() => dispatch({ type: 'DEFER_PERSONAL_GOAL' })}
                onClaimGoalReward={(claimId) => dispatch({ type: 'CLAIM_GOAL_REWARD', claimId })}
                onClaimPersonalGoal={() => dispatch({ type: 'CLAIM_PERSONAL_GOAL_REWARD' })}
                onClaimObjective={(objectiveId) => dispatch({ type: 'CLAIM_OBJECTIVE_REWARD', objectiveId })}
                onTutorialObjectivesUse={(act, fromFilter) => {
                  // V3.2097: «بدّل فلترًا أو استلم جائزة»
                  // finishes only on a real filter switch
                  // or claim press while the panel is
                  // open — tabs/select/defer or any HUD
                  // button never do.
                  if (objectivesOpen &&
                      tutorialObjectivesUseCounts(act, fromFilter))
                    setOpenedFlags((prev) =>
                      prev.includes('objectives-used')
                        ? prev : [...prev, 'objectives-used']);
                }}
                onTutorialLevelUse={(act) => {
                  // V3.2102: «مستوى المملكة» finishes
                  // only on unfolding «تفاصيل المستوى»
                  // while the panel is open — the badge
                  // alone is the door, never the finish.
                  if (objectivesOpen &&
                      tutorialLevelDetailsCounts(act))
                    setOpenedFlags((prev) =>
                      prev.includes('level-used')
                        ? prev : [...prev, 'level-used']);
                }}
                embedded
                ownPlayerId={myPlayerId}
                signedIn={!!worldUser}
                openTabRequest={objectivesTabRequest}
              />

              <ProvincePanel
                state={state}
                isOpen={provincesOpen}
                openSectionRequest={provinceSectionRequest}
                onToggle={handleToggleProvinces}
                onFlyToProvince={(centerCubeId) => {
                  setFollowCitizenId(null);
                  worldRef.current?.highlightProvinceCenter(centerCubeId);
                  // V3.2093: «اضغط ولاية وشوفها» finishes only
                  // on flying to a real province center while
                  // the panel is open — any other press never
                  // does, and flying spends nothing.
                  if (provincesOpen &&
                      tutorialProvinceCounts(centerCubeId,
                        state.provinces.map((p) => p.centerCubeId)))
                    setOpenedFlags((prev) =>
                      prev.includes('provinces-used')
                        ? prev : [...prev, 'provinces-used']);
                }}
                onFlyToCube={(cubeId) => {
                  setFollowCitizenId(null);
                  worldRef.current?.focusOnCube(cubeId);
                }}
              />
            </div>

            {/* Multi-buy confirmation — TOP of the screen (owner directive 2026-12-05 20:44:
                «يظهر تأكيد الشراء فوق مش تحت»). A two-row strip pinned to the canvas top:
                it never covers the bottom build dock or the header stats, the objectives/
                wilaya chips stack below it while the mode is active (see their wrapper),
                and it updates live while the player keeps tapping plots. */}
            {bulkBuyMode && (
              <div data-ui="bulk-buy" className="absolute top-2 left-2 right-2 z-30 rounded-2xl bg-[#FBF3DF]/95 border-2 border-[#C9962E] shadow-xl text-[#2B2118] text-xs font-extrabold px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-[#14524A]">شراء متعدد</span>
                    <span className="tabular-nums-latin text-[#6F5C43]">
                      {landsCountAr(bulkSummary.selectedCount)} / {landsCountAr(BULK_BUY_MAX_CUBES)}
                    </span>
                  </span>
                  <span
                    className={`tabular-nums-latin whitespace-nowrap ${
                      !bulkFundingOk
                        ? 'text-[#A83629]'
                        : 'text-[#8A5F12]'
                    }`}
                  >
                    الإجمالي: {bulkSummary.totalPrice} ذهب
                  </span>
                </div>
                {/* V3.1024: beside the total, declare the land
                    price is a distance calculation (landView law). */}
                <p className="text-xs font-bold text-[#6F5C43]">
                  سعر الأرض حساب مسافة، مش عرض وطلب
                </p>
                {(bulkSummary.blockedIds.length > 0 || !bulkFundingOk) && (
                  <p className="text-xs font-bold text-[#A83629] leading-snug">
                    {bulkSummary.blockedIds.length > 0
                      ? `${unavailableLandsCountAr(bulkSummary.blockedIds.length)}. `
                      : ''}
                    {!bulkFundingOk && bulkSummary.buyableIds.length > 0
                      ? 'مالك لا يكفي الكل؛ نشتري بالترتيب ونعلن المتعذر.'
                      : ''}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkSummary.buyableIds.length === 0}
                    onClick={handleConfirmBulkBuy}
                    className="flex-1 min-h-11 px-3 py-1.5 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold transition-colors"
                  >
                    تأكيد شراء {landsObjectCountAr(bulkSummary.buyableIds.length)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBulkBuyMode(false);
                      setBulkSelectedCubeIds([]);
                    }}
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-[#EFE2C2] hover:bg-[#E3D1A7] text-[#4F3F2B] font-extrabold transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}

            {/* Dynamic land+build: combined «شراء وبناء» offer — land price
                + building cost + one honest total, one confirm. The bar
                only renders while the offer still holds (details null
                when the plot was bought, occupied, or priced out). */}
            {landBuildOfferDetails && (
              <div data-ui="land-offer" className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#FBF3DF]/95 border-2 border-[#C9962E] shadow-xl text-[#2B2118] text-xs font-extrabold max-w-[calc(100%-24px)] flex-wrap justify-center">
                <span className="text-[#14524A]">شراء وبناء</span>
                <span>{landBuildOfferDetails.themeName}</span>
                <span className="tabular-nums-latin text-[#6F5C43]">
                  الأرض: {landBuildOfferDetails.landPrice} ذهب
                </span>
                <span className="tabular-nums-latin text-[#6F5C43]">
                  البناء: {landBuildOfferDetails.buildCost} ذهب
                </span>
                <span
                  className={`tabular-nums-latin ${
                    landBuildOfferDetails.affordable
                      ? 'text-[#8A5F12]'
                      : 'text-[#A83629]'
                  }`}
                >
                  الإجمالي: {landBuildOfferDetails.total} ذهب
                </span>
                {/* V3.1024: beside the land price, declare it is
                    a distance calculation (landView law). */}
                <span className="text-xs font-bold text-[#6F5C43]">
                  سعر الأرض حساب مسافة، مش عرض وطلب
                </span>
                {!landBuildOfferDetails.affordable &&
                  landBuildOfferShortfallLineAr(
                    landBuildOfferDetails.shortfall
                  ) && (
                    <span className="text-xs font-bold text-[#A83629] tabular-nums-latin">
                      {landBuildOfferShortfallLineAr(
                        landBuildOfferDetails.shortfall
                      )}
                    </span>
                  )}
                <button
                  type="button"
                  disabled={!landBuildOfferDetails.affordable}
                  onClick={handleConfirmLandBuild}
                  className="min-h-11 px-3 py-1 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold transition-colors"
                >
                  شراء وبناء
                </button>
                <button
                  type="button"
                  onClick={handleCancelLandBuild}
                  className="min-h-11 px-2.5 py-1 rounded-xl bg-[#EFE2C2] hover:bg-[#E3D1A7] text-[#4F3F2B] font-extrabold transition-colors"
                >
                  إلغاء
                </button>
              </div>
            )}
            {visitingKingdom && (
              <div className="absolute bottom-24 sm:bottom-20 inset-x-0 z-30 flex justify-center pointer-events-none px-3">
                <div aria-label="زيارة مملكة" data-ui="visit-bar" className="pointer-events-auto flex max-h-[48vh] w-full max-w-xl flex-col items-center gap-1 overflow-y-auto px-3.5 py-2 rounded-2xl bg-[#14524A]/95 border border-[#C9962E] shadow-xl text-white text-xs font-extrabold">
                  <span className="min-w-0 max-w-full text-center leading-5">{visitingView?.titleAr}</span>
                  {visitingBuildingLinesAr.length > 0 && (
                    <span className="max-w-full text-center text-xs font-bold leading-5 opacity-95">
                      {visitingBuildingLinesAr.map((line, i) => (
                        <span key={i} className="block">{line}</span>
                      ))}
                    </span>
                  )}
                  {visitingView && (
                    <span className="max-w-full text-center text-xs font-bold leading-5 opacity-95">
                      {/* V3.802: each visit fact its own visual
                          line under 12 words (احمد law 2026-12-17). */}
                      {visitingView.linesAr.map((line, i) => (
                        <span key={i} className="block">{line}</span>
                      ))}
                    </span>
                  )}
                  <button type="button" className="min-h-11 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25"
                    onClick={() => { setVisitingKingdom(null); worldRef.current?.focusHomeKingdom(); }}>
                    عودة لمملكتي
                  </button>
                </div>
              </div>
            )}
          </WorldCanvas>
          </Suspense>
          {/* V3.2578 (Instinct live 844x390): this stamp rendered
              unconditionally under the entry overlay, so the
              entry screen carried two stamps ([8,306] here and
              [8,366] entry corner). In-game only, after entry. */}
          {entered && (
          <div
            data-ui="build-stamp"
            className="in-game-build-stamp pointer-events-none absolute bottom-1 left-2 z-10 text-xs font-semibold leading-[19px] text-[#2B2118]/60"
            dir="ltr"
          >
            إصدار {GAME_VERSION}
          </div>
          )}
        </div>
      </div>

      {/* Element 1.3: Floating Overlay Inspector / Citizen / Kingdom Card (unmounts when nothing selected) */}
      <Inspector
        state={state}
        selectedCube={selectedCube}
        selectedCitizen={citizenInfo}
        isFollowingCitizen={
          selectedCitizenId !== null && followCitizenId === selectedCitizenId
        }
        kingdomOpen={kingdomCardOpen}
        staffing={staffing}
        activeTab={inspectorTab}
        activeBuildTheme={activeBuildTheme}
        isDeveloper={isDeveloperModeActive}
        developerMarketBlocked={devMarketBlocked}
        inspectedShortTheme={inspectedShortTheme}
        searchFocusTheme={searchFocusTheme}
        onChangeTab={setInspectorTab}
        onClose={handleCloseOverlayCard}
        onToggleFollowCitizen={handleToggleFollowCitizen}
        onSelectCitizen={handleSelectCitizenByRegistryId}
        onBuyCube={(cubeId) => dispatch({ type: 'BUY_CUBE', cubeId })}
        bulkBuyMode={bulkBuyMode}
        onToggleBulkBuyMode={handleToggleBulkBuyMode}
        onDemolishTheme={handleDemolish}
        onDemolishBridge={(cubeId) => dispatch({ type: 'DEMOLISH_BRIDGE', cubeId })}
        onSetPastureAnimal={(cubeId, animal) =>
          dispatch({ type: 'SET_PASTURE_ANIMAL', cubeId, animal })
        }
        onClosePrivateProject={(cubeId) =>
          dispatch({ type: 'CLOSE_PRIVATE_PROJECT', cubeId })
        }
        onFixHint={handleFixHint}
        onExecuteRemedy={handleExecuteRemedy}
        onCancelShipment={(jobId) => dispatch({ type: 'CANCEL_SHIPMENT', jobId })}
        onBuyMaterials={handleBuyMaterials}
        onBuildProducer={handleBuildProducer}
        onOpenOffice={(tab) => {
          // V3.437 Instinct: housing chip twice landed on treasury —
          // close the scene card on every size so the offices overlay
          // is the only layer and its queue is what the player sees.
          // V3.454: remember the palace behind it so closing the
          // offices returns there instead of dropping to the map.
          officeReturnToPalaceRef.current = palacePanelOpen;
          closeScenePanels();
          setOpenOfficeTab(tab);
        }}
        onOpenDesignsStore={() => {
          closeScenePanelsOnPhone();
          setDesignsStoreOpen(true);
        }}
        onOpenBank={() => {
          closeScenePanelsOnPhone();
          setBankOverlayOpen(true);
        }}
        onOpenBourse={() => {
          closeScenePanelsOnPhone();
          setBourseModalOpen(true);
        }}
        onOpenAdvisor={handleOpenAdvisor}
        onOpenGold={() => {
          closeScenePanelsOnPhone();
          setHudDetail('gold');
        }}
        onGoToAlertCube={(cubeId) => {
          setSelectedCubeId(cubeId);
          worldRef.current?.focusOnCube(cubeId);
        }}
        onPublishMaterialRequest={handlePublishMaterialRequest}
        onCancelMaterialRequest={handleCancelMaterialRequest}
        onOpenAlliance={() => { closeScenePanelsOnPhone(); setEmbassyOverlayOpen(true); void refreshEmbassyAndMapState(); }} // V3.2469: alliance layer replaces scene on phones, like TopBar embassies
        alliedCount={alliedUids.size}
        onSetTaxPolicy={(mode, percent) =>
          dispatch({ type: 'SET_TAX_POLICY', mode, percent })
        }
        onBuybackCube={(cubeId) => dispatch({ type: 'BUYBACK_CUBE', cubeId })}
        onResolveLandRequest={(requestId, approve, rejectReason, financeKind, partnerCitizenId) =>
          dispatch({
            type: 'RESOLVE_LAND_REQUEST',
            requestId,
            approve,
            rejectReason,
            financeKind,
            partnerCitizenId,
          })
        }
        isWorldBourse={isWorldBourseActive}
        worldBourseDay={worldBourse?.day ?? null}
        worldBourseUsedToday={worldBourseUsedToday}
        onTrade={handleTradeResource}
      />

      {/* Element 7 & 9: Palace Offices Overlay (opens ONLY on explicit chip click, never auto-opens) */}
      {openOfficeTab !== null && (
        <PalaceOfficesOverlay
          state={state}
          activeTab={openOfficeTab}
          onChangeTab={(tab) => setOpenOfficeTab(tab)}
          onBuildHouseFromFax={handleBuildHouseFromFax}
          onClose={closeOffices}
          onOpenDesignsStore={() => {
            officeReturnToPalaceRef.current = false;
            setOpenOfficeTab(null);
            setDesignsStoreOpen(true);
          }}
          isOnlineWorld={isOnlineSession}
          myUid={worldUser?.uid ?? null}
          myWorldPos={
            myWorldKingdom
              ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
              : state.myWorldPos ?? null
          }
          worldKingdoms={worldKingdoms}
          onToggleBorderOpen={(open) => dispatch({ type: 'SET_BORDER_OPEN', open })}
          onApplyPackage={(packageId) =>
            dispatch({ type: 'SET_VISUAL_PACKAGE', packageId })
          }
          onSetBuildingVariant={(themeId, packageId) =>
            dispatch({ type: 'SET_BUILDING_VARIANT', themeId, packageId })
          }
          onClaimPackage={(packageId) =>
            dispatch({ type: 'CLAIM_THEME_PACKAGE', packageId })
          }
          onCreateShareOffer={(sellerId, cubeId, num, den, priceSilver) =>
            dispatch({
              type: 'CREATE_SHARE_OFFER',
              sellerId,
              cubeId,
              num,
              den,
              priceSilver,
            })
          }
          onAcceptShareOffer={(offerId, buyerId) =>
            dispatch({ type: 'ACCEPT_SHARE_OFFER', offerId, buyerId })
          }
          onCancelShareOffer={(offerId, byCitizenId) =>
            dispatch({ type: 'CANCEL_SHARE_OFFER', offerId, byCitizenId })
          }
        />
      )}

      {/* World-placement fix (2026-12-05): the Diamond & Designs Store —
          its own overlay for its own building beside the palace. */}
      {designsStoreOpen && (
        <PanelErrorBoundary
          onClose={() => {
            setVisualPreview(null);
            setDesignsAxisRequest(null);
            setDesignsStoreOpen(false);
          }}
        >
        <DesignsStoreOverlay
          state={state}
          onClose={() => {
            setVisualPreview(null);
            setDesignsAxisRequest(null);
            setDesignsStoreOpen(false);
          }}
          onApplyPackage={(packageId) =>
            dispatch({ type: 'SET_VISUAL_PACKAGE', packageId })
          }
          onSetBuildingVariant={(themeId, packageId) =>
            dispatch({ type: 'SET_BUILDING_VARIANT', themeId, packageId })
          }
          onClaimPackage={(packageId) =>
            dispatch({ type: 'CLAIM_THEME_PACKAGE', packageId })
          }
          onSelectPackage={(packageId) => {
            // V3.2094: «اضغط حزمة وشوفها» finishes only on
            // the package-card press selecting a real
            // package while the store is open — any other
            // press never does, and selecting spends
            // nothing (no claim/apply/preview).
            if (designsStoreOpen &&
                tutorialDiamondPackageCounts(packageId, PACKAGE_IDS))
              setOpenedFlags((prev) =>
                prev.includes('diamond-used')
                  ? prev : [...prev, 'diamond-used']);
          }}
          previewSelection={visualPreview}
          onSetPreview={setVisualPreview}
          pricingConfig={pricingConfig}
          openAxisRequest={designsAxisRequest}
        />
        </PanelErrorBoundary>
      )}

      {/* Prompt 5 Element 4: Bank Overlay (opens ONLY on explicit chip click, never auto-opens) */}
      {bankOverlayOpen && (
        <BankOverlay
          state={state}
          onSelectSection={(section) => {
            // V3.2091: «اضغط قسمًا داخل البنك» finishes only
            // on selecting a real bank section while the
            // bank is open — any other press never does,
            // and selecting spends nothing.
            if (bankOverlayOpen &&
                tutorialBankSectionCounts(section))
              setOpenedFlags((prev) =>
                prev.includes('bank-used')
                  ? prev : [...prev, 'bank-used']);
          }}
          onClose={() => setBankOverlayOpen(false)}
          onTakeLoan={(principal, termMonths, collateralCubeIds) =>
            dispatch({ type: 'TAKE_LOAN', principal, termMonths, collateralCubeIds })
          }
          onRepayLoanFull={() => dispatch({ type: 'REPAY_LOAN_FULL' })}
          onActivateIstisna={() => dispatch({ type: 'ACTIVATE_ISTISNA' })}
          onRepayIstisnaFull={() => dispatch({ type: 'REPAY_ISTISNA_FULL' })}
        />
      )}

      {/* Prompt 6 Element 4: Royal Advisor Overlay (opens ONLY on explicit click, never auto-opens) */}
      {advisorOverlayOpen && (
        <AdvisorOverlay
          state={state}
          isDeveloper={isDeveloperModeActive}
          initialTab={advisorInitialTab}
          onExecuteAction={handleExecuteAdvisorAction}
          onTutorialAdvisorUse={(source) => {
            // V3.2098: «اضغط خطوة يقترحها المستشار»
            // finishes only on the briefing first-step
            // button itself while the advisor is open —
            // tabs, help toggle and every other
            // onExecuteAction remedy never do.
            if (advisorOverlayOpen &&
                tutorialAdvisorFirstStepCounts(source))
              setOpenedFlags((prev) =>
                prev.includes('advisor-used')
                  ? prev : [...prev, 'advisor-used']);
          }}
          onSetFaxStatus={(faxId, status) =>
            dispatch({ type: 'SET_FAX_STATUS', faxId, status })
          }
          onSetAdvisorHelp={(enabled) => dispatch({ type: 'SET_ADVISOR_HELP', enabled })}
          onSetSalarySystem={(mode) =>
            dispatch({ type: 'SET_SALARY_SYSTEM', mode })
          }
          onSetMinimumWage={(amount) =>
            dispatch({ type: 'SET_MINIMUM_WAGE', amount })
          }
          onMarkAllFaxesRead={() => dispatch({ type: 'MARK_ALL_FAXES_READ' })}
          onMarkDailyBriefingsRead={() =>
            dispatch({ type: 'MARK_DAILY_BRIEFINGS_READ' })
          }
          onResolveLandRequest={(requestId, approve, rejectReason, financeKind, partnerCitizenId) =>
            dispatch({
              type: 'RESOLVE_LAND_REQUEST',
              requestId,
              approve,
              rejectReason,
              financeKind,
              partnerCitizenId,
            })
          }
          onSupplyContract={(action, id) =>
            dispatch(action === 'accept'
              ? { type: 'ACCEPT_SUPPLY_OFFER', offerId: id }
              : action === 'deliver'
                ? { type: 'DELIVER_SUPPLY_CONTRACT', contractId: id }
                : { type: 'SETTLE_SUPPLY_CONTRACT', contractId: id })
          }
          onClose={() => setAdvisorOverlayOpen(false)}
        />
      )}

      {/* Prompt 8 Element 1: Shared World Auth, Registry & Cloud Sync Overlay (never auto-opens) */}
      {sharedWorldOpen && (
        <SharedWorldOverlay
          state={state}
          onlineConfigEnabled={onlineConfigEnabled}
          user={worldUser}
          myKingdom={myWorldKingdom}
          syncStatus={cloudSyncStatus}
          worldBourseDay={worldBourse?.day ?? null}
          authBusy={authBusy}
          authError={authError}
          onSignInEmail={handleSignInEmail}
          onSignUpEmail={handleSignUpEmail}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOutWorld}
          onUpdateProfile={handleUpdateWorldProfile}
          onSyncNow={handleSyncCloudNow}
          onRedeemPromo={(code) => void handleRedeemPromo(code)}
          promoMessage={promoMessage}
          onClose={() => { setSharedWorldOpen(false); setPromoMessage(null); setAuthError(null); promoEpochRef.current++; authEpochRef.current++; }}
        />
      )}

      {/* Building info card — read-only, one panel at a time */}
      {infoTheme && (
        <BuildingInfoCard
          themeId={infoTheme}
          prices={state.prices}
          wageContext={{
            minimumWageGold: state.minimumWageGold,
            salaryMode: state.salarySystem.mode,
            wageFactor: wageFactorFor(state.wagePressure?.factors, infoTheme),
          }}
          onClose={handleCloseBuildingInfo}
        />
      )}

      {/* Prompt 8 Part 2 & 3 Overlays (ALL closed by default, never auto-open) */}
      {marketOverlayOpen && (
        <MarketOverlay
          state={state}
          isOnline={isOnlineSession}
          myUid={worldUser?.uid ?? null}
          listings={marketListings}
          myListings={myMarketListings}
          pendingClaimSilver={pendingMarketClaimSilver}
          alliedUids={alliedUids}
          kingdomsByUid={kingdomsByUid}
          filterSellerUid={marketFilterSellerUid}
          busy={worldPanelBusy}
          developerMarketBlocked={devMarketBlocked}
          errorMessage={worldPanelError}
          onClearSellerFilter={() => setMarketFilterSellerUid(null)}
          onRefresh={() => void refreshMarketState()}
          onListResource={(r, q, p, e) => void handleListMarketResource(r, q, p, e)}
          onCancelListing={(id) => void handleCancelMarketListing(id)}
          onBuyListing={(id, q) => void handleBuyMarketListing(id, q)}
          onSelectListing={(id) => {
            // V3.2089: «اضغط عرضًا وشوف تفاصيله» finishes
            // only on selecting a really listed offer while
            // the market is open — tabs/buy presses never do.
            // V3.2101: no offers at all, the empty-state
            // «اعرض بضاعتك للبيع» act counts instead.
            if (marketOverlayOpen &&
                tutorialMarketListingCounts(id,
                  marketListings.filter((l) => l.qty > 0)
                    .map((l) => l.id)))
              setOpenedFlags((prev) =>
                prev.includes('market-used')
                  ? prev : [...prev, 'market-used']);
          }}
          onCollectClaims={() => void handleCollectMarketClaims()}
          onClose={() => { setMarketOverlayOpen(false); setMarketTabRequest(null); setMarketFilterSellerUid(null); setWorldPanelError(null); }}
          openTabRequest={marketTabRequest}
        />
      )}

      {embassyOverlayOpen && (
        <EmbassyOverlay
          isOnline={isOnlineSession}
          myUid={worldUser?.uid ?? null}
          worldInflationIndex={worldBourse?.inflationIndex ?? null}
          agreements={embassyAgreements}
          embassyPlots={state.embassyPlots}
          kingdoms={worldKingdoms}
          pendingEmbassyPaymentGold={pendingEmbassyPaymentGold}
          initialTargetHostUid={embassyTargetHostUid}
          busy={worldPanelBusy}
          errorMessage={worldPanelError}
          onRefresh={() => void refreshEmbassyAndMapState()}
          onPropose={(hostUid, priceAgreed) =>
            void handleProposeEmbassy(hostUid, priceAgreed)
          }
          onApprove={(id) => void handleApproveEmbassy(id)}
          onReject={(id) => void handleRejectEmbassy(id)}
          onDissolve={(id) => void handleDissolveEmbassy(id)}
          onCollectPayments={() => void handleCollectEmbassyPayments()}
          onSelectCard={(id) => {
            // V3.2092: «اضغط سفارة أو طلبًا» finishes only
            // on selecting a real embassy/request card (or
            // the empty-state new-embassy act) while the
            // panel is open — any other press never does,
            // and selecting spends nothing.
            if (embassyOverlayOpen &&
                tutorialEmbassyCardCounts(id,
                  embassyAgreements.map((a) => a.id)))
              setOpenedFlags((prev) =>
                prev.includes('embassy-used')
                  ? prev : [...prev, 'embassy-used']);
          }}
          onClose={() => { setEmbassyOverlayOpen(false); setEmbassyTargetHostUid(null); setWorldPanelError(null); }}
        />
      )}

      {worldMapOpen && (
        <Suspense fallback={<PanelLoading />}>
        <WorldMapOverlay
          myUid={worldUser?.uid ?? null}
          myPos={
            myWorldKingdom
              ? { wx: myWorldKingdom.wx, wy: myWorldKingdom.wy }
              : state.myWorldPos ?? { wx: 0, wy: 0 }
          }
          kingdoms={worldKingdoms}
          myPlayerId={myPlayerId}
          onVisitKingdom={(kingdom) => {
            setWorldMapOpen(false); setWorldPanelError(null); // V3.2448: transition close clears map error like Escape/X
            setVisitingKingdom({ uid: kingdom.uid, nameAr: kingdom.nameAr, buildingsAr: shapeBuildingSummaryAr(kingdom.shape) });
            worldRef.current?.focusNeighbourKingdom(kingdom.uid);
            // V3.24: his REAL buildings, fetched on visit at any
            // distance (embedded shape, then legacy doc), merged in
            // so the ground rendering + banner update in place.
            void fetchKingdomShape(kingdom.uid).then((shape) => {
              if (!hasPublishedKingdomShapeData(shape)) return;
              setWorldKingdoms((prev) => upsertWorldKingdomShape(prev, kingdom, shape));
              setVisitingKingdom((prev) => prev && prev.uid === kingdom.uid
                ? { ...prev, buildingsAr: shapeBuildingSummaryAr(shape) } : prev);
            });
          }}
          agreements={embassyAgreements}
          onTutorialKingdomUse={(kingdomUid) => {
            // V3.2100: «اضغط مملكة على الخريطة»
            // finishes only on this real kingdom press
            // carrying a really-listed other uid (or
            // the no-others «اضغط مملكتي» act) while the
            // map is open — any other press never
            // does, and selecting spends nothing.
            if (worldMapOpen &&
                tutorialWorldMapKingdomCounts(kingdomUid,
                  worldKingdoms.map((k) => k.uid),
                  worldUser?.uid ?? null))
              setOpenedFlags((prev) =>
                prev.includes('worldmap-used')
                  ? prev : [...prev, 'worldmap-used']);
          }}
          loading={worldPanelBusy}
          errorMessage={worldPanelError}
          onRefresh={() => void refreshEmbassyAndMapState()}
          onProposeEmbassy={(hostUid) => {
            setWorldMapOpen(false); setWorldPanelError(null);
            setEmbassyTargetHostUid(hostUid);
            setEmbassyOverlayOpen(true);
            void refreshEmbassyAndMapState();
          }}
          onOpenSellerMarket={(sellerUid) => {
            setWorldMapOpen(false); setWorldPanelError(null);
            setMarketFilterSellerUid(sellerUid);
            setMarketOverlayOpen(true);
            void refreshMarketState();
          }}
          onClose={() => { setWorldMapOpen(false); setWorldPanelError(null); }}
        />
        </Suspense>
      )}

      {adviceNoticeAr && (
        <div
          role="status"
          dir="rtl"
          data-ui="advice-notice"
          className="fixed inset-x-3 bottom-24 z-[95] mx-auto flex max-w-md items-center gap-2 rounded-2xl border-2 border-[#C9962E] bg-[#FBF3DF] p-3 font-extrabold text-[#2B2118] shadow-2xl"
        >
          <span className="flex-1 text-sm leading-relaxed">{adviceNoticeAr}</span>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={() => setAdviceNoticeAr(null)}
            className="min-w-11 min-h-11 shrink-0 rounded-xl bg-[#14524A] font-extrabold text-white"
          >
            فهمت
          </button>
        </div>
      )}

      {/* Element 1.5 & 5.3: Bottom-left Toasts (with clickable focusCubeId navigation) */}
      <Toasts
        toasts={state.toasts}
        muted={toastMuted}
        onDismiss={(id) => dispatch({ type: 'DISMISS_TOAST', id })}
        onFocusToast={handleFocusToast}
      />

      <FullscreenRetryChip />

      {/* Non-pausing Parchment Modals */}
      {/* V3.2378: waits behind the entry screen — the
          report data stays, it shows once entered. */}
      {entered && awayReport && (
        <AwayReport report={awayReport} onClose={closeAwayReport} />
      )}

      {/* V3.2409: waits behind the entry screen like the away
          report (z-[120] ate the guest entry press), and stays
          up through a retry once shown — the gate itself
          (tick/save/cloud freeze) is unchanged either way. */}
      {absenceGateShown && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4" dir="rtl">
          <div role="dialog" aria-modal="true" aria-label="غيبتك لسه ما اتحسبتش" className="w-full max-w-md max-h-[min(78dvh,calc(100dvh-2rem))] overflow-y-auto rounded-2xl border border-amber-300/40 bg-[#10251f] p-5 text-amber-50 shadow-2xl">
            <h2 className="text-lg font-bold">غيبتك لسه ما اتحسبتش</h2>
            <p className="mt-3 text-sm leading-7 whitespace-pre-line">
              {absenceGate.report?.absence?.declarationAr ??
                'ما قدرناش نحسب غيبتك دلوقتي.'}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAbsenceRetry}
                disabled={absenceGate.status === 'checking'}
                className="min-h-11 rounded-xl bg-amber-400 px-4 py-3 font-bold text-[#10251f] disabled:opacity-50"
              >
                {absenceGate.status === 'checking' ? 'بنحاول…' : 'حاول تاني'}
              </button>
              <button
                type="button"
                onClick={handleAbsenceForfeit}
                className="min-h-11 rounded-xl border border-amber-200/40 px-4 py-3 font-bold text-amber-50"
              >
                ادخل من غير حساب الغيبة
              </button>
            </div>
          </div>
        </div>
      )}

      {bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive) && (
        <BourseModal
          state={state}
          isWorldBourse={isWorldBourseActive}
          worldBourseDay={worldBourse?.day ?? null}
          worldBourseUsedToday={worldBourseUsedToday}
          worldNewsletter={worldNewsletter}
          worldFromLocalLines={worldFromLocalLines}
          isDeveloper={isDeveloperModeActive}
          developerMarketBlocked={devMarketBlocked}
          onTrade={handleTradeResource}
          onSelectResource={(resource) => {
            // V3.2088: «اختر موردًا وشوف سعره» finishes only
            // on selecting a real traded resource while the
            // bourse is open — buy/sell/max presses never do.
            if (bourseModalOpen &&
                tutorialBourseResourceCounts(resource))
              setOpenedFlags((prev) =>
                prev.includes('bourse-used')
                  ? prev : [...prev, 'bourse-used']);
          }}
          onClose={() => setBourseModalOpen(false)}
          onExecuteRemedy={handleExecuteRemedy}
        />
      )}

      {showLevel2Modal && (
        <Level2CelebrationModal onClose={handleCloseLevel2Modal} />
      )}

      {showLevel3Modal && (
        <Level3ComingSoonModal onClose={handleCloseLevel3Modal} />
      )}

      {settingsModalOpen && (
        <SettingsModal
          muted={state.muted}
          onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
          onNewGame={handleNewGame}
          onClose={() => { setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++; }}
          goldenMeta={goldenMeta}
          goldenTampered={goldenTampered}
          onPinGolden={handlePinGolden}
          onRestoreGolden={handleRestoreGolden}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          accountUser={worldUser}
          referralInvitedCount={referralInvitedCount}
          referralReadyGrants={referralReadyGrants.map((g) => ({
            id: g.id,
            labelAr: g.labelAr,
            summaryAr: `هتستلم\n ${registeredDiamondsCountAr(g.reward.diamonds ?? 0)} + ${referralGrantGold(g.reward, state.citizens.length)} ذهب\n(${g.reward.goldFlat ? `${g.reward.goldFlat} ذهب + ` : ''}${g.reward.goldPerCitizen ?? 0} ذهب لكل مواطن × ${citizensCountAr(state.citizens.length)} دلوقتي)${g.reward.packageId === 'pharaonic' ? '\n+ سكن الفراعنة: خمسة مباني وأرضية\nملكية دائمة' : ''}.\nمنحة بالدفتر\nمش خصم من خزانتك.`,
          }))}
          onClaimReferralGrant={handleClaimReferralGrant}
          referralMessageAr={referralMessageAr}
          openGoals={state.openGoals}
          citizensCount={state.citizens.length}
          treasurySilverTotal={Math.floor(state.gold * 100) + Math.max(0, Math.floor(state.treasurySilver ?? 0))}
          palaceGold={state.palaceOfPeople.gold}
          coinPriceSilver={state.kingsCoin.priceSilver}
          accountBusy={authBusy}
          onSignOut={handleSignOutWorld}
          currentKingdomName={state.kingdomNameAr ?? DEFAULT_KINGDOM_NAME_AR}
          currentRulerName={state.rulerName ?? DEFAULT_RULER_NAME_AR}
          onUpdateProfile={handleUpdateWorldProfile}
          perfOverlayEnabled={perfOverlay}
          developerMode={isDeveloperModeActive}
          onTogglePerfOverlay={handleTogglePerfOverlay}
          qualityMode={qualityMode}
          onQualityModeChange={handleQualityModeChange}
          qualityTier={qualityTier}
          localSaveFailed={localSaveFailed}
          cloudSyncStatus={cloudSyncStatus}
          onRestartTutorial={() => {
            if (tutorialIdentity) saveTutorialProgress(tutorialIdentity, restartTutorialProgress(loadTutorialProgress(tutorialIdentity)));
            setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++;
            // V3.1448: an open guide replay rides over the main
            // card (V3.1440) — clear it (and any just-in-time
            // step) or the restarted program stays hidden under
            // the old replay the player just left.
            setReplayStepId(null);
            setJitStepId(null);
            // V3.2519: fresh progress alone left session
            // practice flags latched, so steps used earlier
            // returned done with no beat/glow/guide button.
            // Full restart re-teaches: clear every flag and
            // disarm/close build state before the latch
            // effect can re-check the open/choose beats.
            setOpenedFlags([]);
            setOpenBuildCategory(null);
            setActiveBuildTheme(null);
            setTutorialMarkPos(null);
            setTutorialGuideOpen(false);
            setTutorialNonce((n) => n + 1);
            setTutorialOpen(true);
          }}
          onOpenTutorialGuide={() => {
            setSettingsModalOpen(false); setReferralMessageAr(null); referralEpochRef.current++;
            setTutorialGuideOpen(true);
          }}
        />
      )}

      {/* Notifications («إشعارات», decision 125 + 23:28 + 23:45): the panel
          fetches exactly once per open (handleOpenNotifications) — never
          while closed. */}
      {notificationsOpen && (
        <DevNewsPanel
          items={devNewsItems}
          loading={devNewsLoading}
          error={devNewsError}
          isOnline={isOnlineSession}
          isLocalMode={!onlineConfigEnabled}
          isDeveloper={isDeveloperModeActive}
          lastReadCreatedAt={devNewsLastRead}
          publishing={devNewsPublishing}
          publishMsg={devNewsPublishMsg}
          onPublish={(title, body) => {
            void handlePublishDevNews(title, body);
          }}
          actionItems={actionItems}
          actionLoading={actionLoading}
          onNavigateAction={(target, itemId) => handleNavigateAction(target, itemId)}
          systemNotices={state.systemNotices ?? []}
          level2GrantCheckResult={state.level2GrantCheckResult}
          onSystemNoticeAction={(id) => handleSystemNoticeAction(id)}
          onClose={() => setNotificationsOpen(false)}
        />
      )}

      {/* Admin console (katib 9b): developer identity AND developer
          mode only — no other account can render or open it. */}
      {adminConsoleOpen && isDeveloperModeActive && worldUser && (
        <Suspense fallback={<PanelLoading />}>
        <AdminConsolePanel
          kingdoms={adminKingdoms}
          audit={adminAudit}
          codes={adminCodes}
          grants={adminGrants}
          pricing={pricingConfig ?? { skinPricesDiamonds: {}, diamondPrices: {}, updatedAt: 0 }}
          pinned={pinnedBroadcast}
          busy={adminBusy}
          message={adminMessage}
          loadError={adminLoadError}
          lastRefreshAt={adminLastRefreshAt}
          handlers={{
            onClose: () => setAdminConsoleOpen(false),
            onRefresh: () => void refreshAdminConsole(),
            onLookupUid: (uid) => void handleLookupKingdomUid(uid),
            onSetPro: (uid, pro, expiresAt) =>
              void adminAct(
                () => setKingdomPro({ uid: worldUser.uid, email: worldUser.email }, uid, pro, expiresAt, Date.now()),
                pro ? 'تم تفعيل PRO وتأكد في قاعدة البيانات — يظهر لصاحبه فورًا.' : 'تم إيقاف PRO الاشتراك وتأكد في قاعدة البيانات.',
                mergeVerifiedSubscription
              ),
            onRevokePromoPro: (uid) =>
              void adminAct(
                () => revokePromoPro({ uid: worldUser.uid, email: worldUser.email }, uid, Date.now()),
                'تم إلغاء PRO المنح والأكواد وتأكد في قاعدة البيانات\n— يصل لصاحبه فورًا إن كان داخل اللعبة.',
                mergeVerifiedSubscription
              ),
            onSetSuspended: (uid, suspended) =>
              void adminAct(
                () => setKingdomSuspended({ uid: worldUser.uid, email: worldUser.email }, uid, suspended, Date.now()),
                suspended ? 'تم تعليق المملكة وتأكد في قاعدة البيانات.' : 'تمت إعادة تفعيل المملكة وتأكدت في قاعدة البيانات.',
                mergeVerifiedSubscription
              ),
            onSetRoles: (uid, roles) =>
              void adminAct(
                () => setKingdomRoles({ uid: worldUser.uid, email: worldUser.email }, uid, roles, Date.now()),
                'تم حفظ الأدوار وتأكدت في قاعدة البيانات.',
                mergeVerifiedSubscription
              ),
            onSavePricing: (config) =>
              void adminAct(
                () => savePricingConfig({ uid: worldUser.uid, email: worldUser.email }, config, Date.now()),
                'تم حفظ الأسعار وتأكدت في قاعدة البيانات — وصلت اللاعبين.'
              ),
            onBroadcast: (title, body) =>
              void adminAct(
                () => publishAdminBroadcast({ uid: worldUser.uid, email: worldUser.email }, title, body, Date.now()),
                'تم نشر البث وتأكد في قاعدة البيانات.'
              ),
            onPin: (title, body) =>
              void adminAct(
                () => setPinnedBroadcast({ uid: worldUser.uid, email: worldUser.email }, title, body, Date.now()),
                'تم تثبيت الرسالة وتأكدت في قاعدة البيانات — تظهر للجميع.'
              ),
            onUnpin: () =>
              void adminAct(
                () => clearPinnedBroadcast({ uid: worldUser.uid, email: worldUser.email }, Date.now()),
                'تم إلغاء تثبيت الرسالة وتأكد في قاعدة البيانات.'
              ),
            onGrant: (uid, reward, labelAr) =>
              void adminAct(
                () => createAdminGrant({ uid: worldUser.uid, email: worldUser.email }, uid, reward, labelAr, Date.now()),
                'تم إنشاء المنحة المسجّلة وتأكدت في قاعدة البيانات.'
              ),
            onCreatePromo: (promo) =>
              void adminAct(
                () => createPromoCode({ uid: worldUser.uid, email: worldUser.email }, promo, Date.now()),
                'تم إنشاء الكود الترويجي وتأكد في قاعدة البيانات.'
              ),
            onSetPromoActive: (code, active) =>
              void adminAct(
                () => setPromoCodeActive({ uid: worldUser.uid, email: worldUser.email }, code, active, Date.now()),
                active ? 'تمت إعادة تفعيل الكود وتأكدت في قاعدة البيانات.' : 'تم إيقاف الكود وتأكد في قاعدة البيانات.'
              ),
          }}
        />
        </Suspense>
      )}

      {/* «الأداء» overlay chip — only when the player enabled it in
          Settings. Player-chosen overlay, never a header item. */}
      {perfOverlay && <PerfOverlayChip developerMode={isDeveloperModeActive} />}

      {/* Stock panel (2026-12-05): the one home of all warehouse
          resources, opened from the header's «المخزون» button. */}
      {stockOpen && (
        <StockOverlay
          warehouse={state.warehouse}
          onSelectResource={(resource) => {
            // V3.2090: «اضغط موردًا في المخزون» finishes only
            // on selecting a real traded resource row while
            // the stock panel is open — any other press never
            // does, and selecting spends nothing.
            if (stockOpen &&
                tutorialStockResourceCounts(resource))
              setOpenedFlags((prev) =>
                prev.includes('stock-used')
                  ? prev : [...prev, 'stock-used']);
          }}
          onClose={() => setStockOpen(false)}
        />
      )}

      {/* Entry experience (2026-12-05): animated loading + login gate.
          Pure overlay — never touches GameState or saves; unmounts itself
          once the player enters. */}
      <TutorialGuide
        active={entered && tutorialGuideOpen}
        claimedIds={state.tutorialClaimed ?? []}
        onClose={() => setTutorialGuideOpen(false)}
        onPick={(stepId) => {
          setTutorialGuideOpen(false);
          // V3.2478 (Instinct live 13:56): session
          // practice flags latch forever, so guide
          // replay inherited theme-chosen/build-placed
          // and every beat started ✓ before any press.
          // Replay re-teaches: clear build practice
          // flags and disarm, beats start honest.
          setOpenedFlags((prev) => prev.filter((f) =>
            f !== 'build-placed' && f !== 'build-used' &&
            !f.startsWith('theme-chosen:') &&
            !f.startsWith('build-opened')));
          // V3.2480: an open build category would let
          // the latch effect re-add build-opened:* in
          // the same breath, pre-checking the open beat.
          setOpenBuildCategory(null);
          setActiveBuildTheme(null);
          setReplayStepId(stepId);
        }}
      />
      {tutorialReady && tutorialIdentity && (
      <TutorialOverlay
        key={`${tutorialIdentity}:${tutorialNonce}`}
        identity={tutorialIdentity}
        // V3.2315/V3.2319: verdict modals and the advisor
        // panel (86dvh aria-modal) own the screen — the
        // z-[95] card covered «متابعة الحكم» live and 32.4%
        // of the advisor, stealing touches, no free band
        // for placement. Lesson stays mounted underneath;
        // advisor practice latches while open, celebrates
        // on close (baseline set before opening).
        // V3.2335: world market same geometry landscape —
        // panel 600x238, card 448 wide, no free band fits
        // even compact; card sat on buy/sell stealing taps.
        // market-used latches in App, celebrates on close.
        // V3.2336: bourse same geometry — panel 576x238
        // x134..710, sides 134 / below 76, no free band;
        // bourse-used latches in App, celebrates on close.
        // V3.2337: embassies same geometry — panel 580x238
        // x132..712, sides 132 / below 76, no free band;
        // embassy-used latches in App, celebrates on close.
        // V3.2345: stock same geometry — panel 448x238
        // landscape, sides 198 / below 76, no free band;
        // inventory-used latches in App, celebrates on close.
        // V3.2355: palace offices same geometry — panel
        // 520x238 landscape, sides 162 / below 76, card 448
        // fits no free band; palace-used latches on real
        // office entry, celebrates on close.
        // V3.2362: notifications same geometry — panel
        // 448x238 landscape x198..646, sides 198 / below
        // 76, portrait full-width sheet; card sat on the
        // rows stealing taps. notifications-used latches
        // in App on navigate, celebrates on close.
        // V3.2364: settings same geometry — panel 384x238
        // landscape x230..614, sides 230 / below 76,
        // portrait 358x692 sides 16; card sat on the
        // settings rows stealing taps. settings-used
        // latches in App on a real change, celebrates
        // on close.
        // V3.2365: HUD details same geometry — panel
        // 448x238 landscape x198..646, sides 198 / below
        // 76, portrait 374x692 sides 8; card sat on the
        // HUD rows stealing taps. satisfaction-used
        // latches in App on a real reason press,
        // celebrates on close.
        // V3.2366: building info same geometry — panel
        // 340x238 landscape x252..592, sides 252 / below
        // 76, portrait 340x692 sides 25; card sat on the
        // info rows stealing taps. building-info-opened
        // latches in App on open, celebrates on close.
        // V3.2367: palace card (Inspector sheet z-30,
        // bottom-70 inset-x-2 max-h-62dvh) — portrait
        // 374x523 top251, band above 155 < card 184;
        // landscape 828x241 top79, no free band; card
        // sat on the office chips stealing the taps the
        // palace-offices step teaches. palace-opened /
        // palace-used latch in App, celebrate on close.
        // V3.2369: citizen/selection cards share that same
        // Inspector sheet — same geometry, no free band;
        // card sat on the sheet rows stealing taps. No
        // citizen/selection -used latch exists, so the
        // gate alone is safe; presented stays armed and
        // practice behind the sheet celebrates on close.
        // V3.2370: objectives panel portrait fixed left-3
        // top scene-top+52 w340 x12..352 bottom768 — band
        // above safeTop 114 < card 184, right strip 38,
        // below 12; no zero-overlap spot, card sat on goal
        // rows/claim buttons stealing taps. Landscape
        // left-anchored bottom314, right strip contested
        // by side menu/camera/advice obstacles. The
        // objectives/level -used latches live in App
        // callbacks, so the gate alone is safe; presented
        // stays armed, practice celebrates on close.
        // V3.2372: provinces panel in-flow under chips
        // top134 w332 x12..344 bottom768 portrait — band
        // above safeTop 38 < card 184, right strip 46,
        // below 12; no zero-overlap spot, card sat on
        // province rows stealing fly-to taps. Landscape
        // left-anchored bottom314, right strip contested
        // by side menu/camera/advice obstacles. The
        // provinces-opened/used latches live in App and
        // the JIT trigger arms on open, so the gate alone
        // is safe; presented stays armed, practice
        // celebrates on close.
        // V3.2376: PRO modal (aria-modal z-[70], inner
        // max-w-xs) — landscape x262..582 y81.5..308.5,
        // sides 262 < card 448, band below 17.5 < 122;
        // the full-screen dialog is dropped from the
        // obstacle registry and the inner card is
        // untagged, so placement never saw it and the
        // card sat on the close button stealing taps.
        // No step teaches PRO and no pro -used latch
        // exists; presented stays armed, practice
        // celebrates on close. Side menu stays ungated:
        // door beats send the player into it.
        // V3.2379: advice notice (z-[95], «فهمت») tagged
        // as obstacle AND gated — with the advice pill
        // showing (its main trigger) safeTop rises and
        // landscape has no zero-overlap spot, the card
        // covered most of «فهمت». The notice is transient,
        // no step practices through it; presented stays
        // armed, card returns after «فهمت»/Escape. The
        // visit bar is tagged only, never gated: its JIT
        // lesson arms during the visit itself.
        // V3.2393: quality (FPS) menu untagged z-40 below
        // the header — landscape menu x239..463 y46..314,
        // card 448 fits no free band and sat on the
        // quality options stealing taps; even registered,
        // least overlap 8850px2, so gate like PRO. The
        // menu is transient, no step teaches the chip,
        // presented stays armed, card returns on close.
        // Portrait chip is hidden, so the gate is a no-op
        // there; side menu stays ungated.
        active={entered && !absenceGateShown && !awayReport && !showLevel2Modal &&
          !showLevel3Modal &&
          (tutorialOpen || !!jitStepId || !!replayStepId)}
        // V3.2339: presented = lesson armed, gates aside.
        // Baseline captures now, so practice completed
        // behind a panel celebrates when the card returns.
        presented={entered &&
          (tutorialOpen || !!jitStepId || !!replayStepId)}
        // V3.1440: a guide replay the player picked shows even
        // while the main card is open — it used to be hidden by
        // the main sequence and then cleared on close, lost.
        jitStepId={replayStepId ?? (tutorialOpen ? null : jitStepId)}
        replay={!!replayStepId}
        buildingThemes={practiceBuildingThemes(state.cubes, state.population, state.citizens)}
        practiceFlags={[...openedFlags,
          ...((state.warehouse?.bread ?? 0) > 0 ? ['bread-stocked'] : []),
          // V3.2747: shop asked only with sellable food
          // (wheat/flour never count).
          ...(advisorHasSellableFood(state.warehouse)
            ? ['sellable-food'] : [])]}
        muted={state.muted}
        playerLevel={playerLevel}
        claimedIds={state.tutorialClaimed ?? []}
        onClaim={(stepId) => dispatch({ type: 'CLAIM_TUTORIAL_REWARD', stepId })}
        onOptionsOpenChange={setTutorialOptionsOpen}
        optionsCloseSignal={tutorialOptionsCloseSignal}
        buildSheetOpen={isNarrow && !!openBuildCategory}
        openBuildCategory={openBuildCategory}
        activeBuildTheme={activeBuildTheme}
        markKind={placementMarkKind}
        getMarkRect={() => activeBuildTheme && tutorialMarkPos
          ? worldRef.current?.projectWorldPoint(
              tutorialMarkPos.x, tutorialMarkPos.z) ?? null
          : null}
        onGuidePlace={(theme) => {
          // V3.2747: every guide press answers (decision
          // law) — no silent return, no fallback point.
          // Camera flies only to a real computed mark;
          // the player's card is never chosen/cleared,
          // nothing is built or bought by guiding.
          const themeId = (theme as ThemeId | undefined) ??
            activeBuildTheme;
          if (!themeId || themeId !== activeBuildTheme) {
            setAdviceNoticeAr(tutorialGuidePlaceDecision(
              themeId, activeBuildTheme, false).textAr);
          } else {
            const ctx = placementContextOf(state, isDeveloperModeActive);
            const cam = worldRef.current?.cameraTargetWorld() ?? null;
            const half = THEMES[themeId].footprint === 'half';
            const withPos = (plots: Array<{
              cube: Cube; targetSlot: 0 | 1 }>) => plots.map((pl) => ({
              ...pl, pos: half
                ? cellSlotToWorld(pl.cube.row, pl.cube.col,
                    'half', pl.targetSlot)
                : cellToWorldCenter(pl.cube.row, pl.cube.col) }));
            const owned = withPos(validPlacementPlots(ctx, themeId));
            const neutral = withPos(state.cubes.flatMap((c) => {
              if (c.owner === 'player' ||
                !isPurchasableNeutralCube(state.cubes, c)) return [];
              const v = evaluatePlacement(ctx, c, themeId,
                { assumeOwned: true });
              return v.valid && v.targetSlot !== null
                ? [{ cube: c, targetSlot: v.targetSlot }] : [];
            }));
            const target = cam
              ? pickTutorialFlyMark(owned, cam) ??
                pickTutorialFlyMark(neutral, cam)
              : owned[0] ?? neutral[0] ?? null;
            const decision = tutorialGuidePlaceDecision(
              themeId, activeBuildTheme, !!target);
            setAdviceNoticeAr(decision.textAr);
            if (decision.fly && target) {
              setOpenBuildCategory(null);
              setTutorialMarkPos(target.pos);
              worldRef.current?.focusOnWorldPoint(
                target.pos.x, target.pos.z);
            }
          }
        }}
        onUse={(flag) => setOpenedFlags((prev) =>
          prev.includes(flag) ? prev : [...prev, flag])}
        onClose={() => {
          // V3.1440: closing a replay returns to the main card
          // underneath instead of clearing the whole program.
          if (replayStepId) { setReplayStepId(null); return; }
          setTutorialOpen(false); setJitStepId(null);
        }}
      />
      )}
      <EntryExperience entryCloudGate={entryCloudGate} entryEpoch={identityEpoch} onEntered={(uid, epoch) => { if (epoch !== identityEpochRef.current) return false; const proof = mintTutorialEntryProof(uid, epoch, identityEpochRef.current); if (uid && !proof) return false; enteredRef.current = true; if (proof) setEnteredProof(proof); setEntered(true); return true; }} playerLevel={playerLevel} />
    </div>
  );
}
