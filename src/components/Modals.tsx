import {
  Award,
  Check,
  CheckCircle2,
  Crown,
  History,
  LogOut,
  PencilLine,
  Pin,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Store,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { GoldenSaveMeta } from '../game/goldenSave';
import type { QualityMode, QualityTier } from '../game/qualityGovernor';
import { settingsSoundGraphicsSaveView } from '../game/settingsView';
import { GAME_VERSION } from '../game/updateGuard';
import { referralView, type ReadyReferralGrantView } from '../game/referral';
import type { OpenGoalsState } from '../game/openGoals';
import { MONTH_DAYS } from '../game/constants';
import { isDeveloperActive as isDeveloperAccount } from '../game/developerMode';
import { formatGoldAmountAr, treasuryExactGold } from '../game/silver';
import { STRINGS } from '../game/strings';
import { lettersCountAr } from '../game/countNounAr';
import type { AdvisorAction, GameState, TradedResourceKey } from '../game/types';
import {
  MAX_KINGDOM_NAME_LENGTH,
  MAX_RULER_NAME_LENGTH,
  sanitizeDisplayText,
  type CloudSyncStatus,
  type OnlineWorldUser,
  type WorldNewsletter,
} from '../net/worldTypes';
import {
  DEFAULT_KINGDOM_NAME_AR,
  DEFAULT_RULER_NAME_AR,
  playerAuthErrorAr,
} from '../net/worldAuth';
import { getFirebaseServices } from '../net/firebase';
import { copyTextToClipboard } from '../game/openWorld';
import { BoursePanel } from './BoursePanel';
import { FullscreenSettingsRow } from './FullscreenControls';
import { PerfSection, type FpsDisplay } from './perf';

interface BourseModalProps {
  state: GameState;
  isWorldBourse?: boolean;
  worldBourseDay?: number | null;
  worldBourseUsedToday?: Partial<Record<TradedResourceKey, number>>;
  worldNewsletter?: WorldNewsletter | null;
  worldFromLocalLines?: string[];
  onTrade: (
    resource: TradedResourceKey,
    side: 'buy' | 'sell',
    quantity: number | 'max'
  ) => void;
  onClose: () => void;
  /** Actionable deep-links: execute a «وجهتك» remedy from the panel. */
  onExecuteRemedy?: (action: AdvisorAction) => void;
  isDeveloper?: boolean;
  developerMarketBlocked?: boolean;
  /** V3.2088: real resource selection (tutorial practice). */
  onSelectResource?: (resource: TradedResourceKey) => void;
}

export function BourseModal({
  state,
  isWorldBourse,
  worldBourseDay,
  worldBourseUsedToday,
  worldNewsletter,
  worldFromLocalLines,
  onTrade,
  onClose,
  onExecuteRemedy,
  isDeveloper = false,
  developerMarketBlocked = false,
  onSelectResource,
}: BourseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.bourse.title}
        className="w-full max-w-xl max-h-[min(78dvh,calc(100dvh-152px))] game-panel p-5 flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E3D3AC] pb-3 panel-pinned-header">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#14524A] text-[#F2CA6B] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#2B2118]">
                {STRINGS.bourse.title}
              </h2>
              <div className="text-xs font-bold text-[#8A5F12]">
                {/* V3.1628: exact treasury — whole gold alone hid
                    the silver the panel below already counts. */}
                الخزنة:{' '}
                <span className="tabular-nums-latin">
                  {formatGoldAmountAr(treasuryExactGold(state.gold, state.treasurySilver))}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto parchment-scroll pl-1">
          <BoursePanel
            state={state}
            isWorldBourse={isWorldBourse}
            worldBourseDay={worldBourseDay}
            worldBourseUsedToday={worldBourseUsedToday}
            worldNewsletter={worldNewsletter}
            worldFromLocalLines={worldFromLocalLines}
            onTrade={onTrade}
            onExecuteRemedy={onExecuteRemedy}
            isDeveloper={isDeveloper}
            developerMarketBlocked={developerMarketBlocked}
            onSelectResource={onSelectResource}
          />
        </div>
      </div>
    </div>
  );
}

interface Level2ModalProps {
  onClose: () => void;
}

export function Level2CelebrationModal({ onClose }: Level2ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.modals.level2Title}
        className="w-full max-w-md max-h-[min(78dvh,calc(100dvh-152px))] overflow-y-auto parchment-scroll game-panel p-5 space-y-4"
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#14524A] text-[#F2CA6B] flex items-center justify-center shadow">
            <Crown className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-[#2B2118]">
            {STRINGS.modals.level2Title}
          </h2>
          <div className="text-xs font-extrabold text-[#8A5F12]">
            {STRINGS.modals.level2Subtitle}
          </div>
          <p className="text-xs leading-relaxed text-[#4F3F2B] whitespace-pre-line">
            {STRINGS.modals.level2Body}
          </p>
        </div>

        <ul className="space-y-1.5 p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
          {STRINGS.modals.level2Unlocks.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 text-xs font-bold text-[#2B2118]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#3E9B4F] shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold transition-colors"
        >
          {STRINGS.modals.continuePlay}
        </button>
      </div>
    </div>
  );
}

interface Level3SoonModalProps {
  onClose: () => void;
}

export function Level3ComingSoonModal({ onClose }: Level3SoonModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.modals.level3Title}
        className="w-full max-w-md max-h-[min(78dvh,calc(100dvh-152px))] overflow-y-auto parchment-scroll game-panel p-5 space-y-4 text-center"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#14524A] text-[#F2CA6B] flex items-center justify-center shadow">
          <Award className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold text-[#2B2118]">
            {STRINGS.modals.level3Title}
          </h2>
          <div className="text-xs font-extrabold text-[#8A5F12]">
            {STRINGS.modals.level3Subtitle}
          </div>
          <p className="text-xs leading-relaxed text-[#4F3F2B] whitespace-pre-line">
            {STRINGS.modals.level3Body}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold transition-colors"
        >
          {STRINGS.modals.continuePlay}
        </button>
      </div>
    </div>
  );
}

/**
 * The developer's own account identity (owner, 2026-12-05) lives in
 * one place — the email constant in src/game/developer.ts, shared by
 * developer-news publishing and (through src/game/developerMode.ts,
 * which this file reuses) developer mode — so the gates can never
 * drift apart. The server-status dot below is a DEVELOPER-ONLY
 * diagnostic: it renders exclusively for this account and does not
 * exist for any other player or for guests. The auth state exposes
 * the account email (OnlineWorldUser.email), so the gate compares
 * against it.
 */

const SERVER_CHECK_INTERVAL_MS = 3_600_000; // exactly one check per hour
const SERVER_CHECK_TIMEOUT_MS = 8_000;
const SERVER_CHECK_STORE_KEY = 'noor:server-status-check';

interface ServerCheckRecord {
  ok: boolean;
  at: number;
}

function readServerCheckRecord(): ServerCheckRecord | null {
  try {
    const raw = localStorage.getItem(SERVER_CHECK_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ServerCheckRecord>;
    if (typeof parsed.ok !== 'boolean' || typeof parsed.at !== 'number') {
      return null;
    }
    return { ok: parsed.ok, at: parsed.at };
  } catch {
    return null;
  }
}

function writeServerCheckRecord(record: ServerCheckRecord): void {
  try {
    localStorage.setItem(SERVER_CHECK_STORE_KEY, JSON.stringify(record));
  } catch {
    // Storage unavailable: the dot simply re-checks next open.
  }
}

/**
 * Server-status dot — DEVELOPER ONLY (owner correction, 2026-12-05).
 * Cadence: exactly ONE server round-trip per hour while the developer
 * is signed in, throttled by the stored last-check timestamp. Opening
 * Settings shows the last hourly result and its time; it triggers a
 * read ONLY when the hourly slot is due (a missing record — e.g. the
 * first run after sign-in — counts as due). The check is one
 * server-source read of the developer's own cloudKingdoms/{uid}
 * (owner-read under the live rules; the doc need not exist — a server
 * answer about a missing doc still proves the server replied).
 * No listener, no polling, ZERO writes (~24 reads/day worst case).
 * No alerting lives in the client — the red→Muse watch is بيرو's
 * hourly job, outside the game.
 */
function ServerStatusRow({
  user,
}: {
  user: OnlineWorldUser | null | undefined;
}) {
  const isDeveloper = isDeveloperAccount(user);
  const [record, setRecord] = useState<ServerCheckRecord | null>(() =>
    isDeveloper ? readServerCheckRecord() : null
  );
  // No stored record yet = the first hourly tick is due on mount, so
  // the row starts in the checking state and never flashes red first.
  const [checking, setChecking] = useState<boolean>(
    () => isDeveloper && !readServerCheckRecord()
  );

  useEffect(() => {
    if (!isDeveloper || !user) return;
    const stored = readServerCheckRecord();
    if (stored) setRecord(stored);
    if (stored && Date.now() - stored.at < SERVER_CHECK_INTERVAL_MS) {
      return; // hourly slot not due — opening Settings costs no read
    }
    let cancelled = false;
    setChecking(true);
    void (async () => {
      let ok = false;
      try {
        const services = await getFirebaseServices();
        if (services) {
          const { doc, getDocFromServer } = await import(
            'firebase/firestore'
          );
          const saveRef = doc(services.db, 'cloudKingdoms', user.uid);
          ok = await Promise.race([
            getDocFromServer(saveRef).then(() => true),
            new Promise<boolean>((resolve) =>
              window.setTimeout(
                () => resolve(false),
                SERVER_CHECK_TIMEOUT_MS
              )
            ),
          ]);
        }
      } catch {
        ok = false;
      }
      if (cancelled) return;
      const next: ServerCheckRecord = { ok, at: Date.now() };
      writeServerCheckRecord(next);
      setRecord(next);
      setChecking(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [isDeveloper, user]);

  if (!isDeveloper) return null;

  const timeLabel = record
    ? new Date(record.at).toLocaleTimeString('ar-EG')
    : null;

  return (
    <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
      <span
        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
          checking && !record
            ? 'bg-[#9A8B6D] animate-pulse'
            : record?.ok
              ? 'bg-[#2D6E3B]'
              : 'bg-[#C0392B]'
        }`}
      />
      <span className="text-xs font-extrabold text-[#2B2118]">
        {checking && !record
          ? 'جارٍ التأكد من الاتصال…'
          : record?.ok
            ? 'متصل'
            : 'لا يوجد اتصال الآن'}
      </span>
      {timeLabel && (
        <span className="text-xs font-bold text-[#6F5C43]">
          آخر تأكد: {timeLabel}
        </span>
      )}
    </div>
  );
}

interface SettingsModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onNewGame: () => boolean;
  onClose: () => void;
  /** QW4 golden save: verified slot metadata (null = no golden yet). */
  goldenMeta: GoldenSaveMeta | null;
  /** True when a golden record exists but failed its integrity check. */
  goldenTampered: boolean;
  onPinGolden: () => boolean;
  onRestoreGolden: () => string;
  /** Signed-in Google identity from the online layer (null = guest). */
  accountUser?: OnlineWorldUser | null;
  /** True while the world sign-out is in flight. */
  accountBusy?: boolean;
  /** Existing world sign-out path: uploads the cloud save, then signs out. */
  onSignOut?: () => Promise<void>;
  /** Current kingdom name (from live state) for the profile editor. */
  currentKingdomName?: string;
  /** Current ruler name (from live state) for the profile editor. */
  currentRulerName?: string;
  /**
   * The EXISTING profile update path (App's handleUpdateWorldProfile —
   * the same one the entry naming step and the Shared World panel use).
   * The settings editor saves through it and nothing else.
   */
  onUpdateProfile?: (
    kingdomNameAr: string,
    rulerName: string
  ) => Promise<{ ok: boolean; messageAr?: string }>;
  /** «الأداء» overlay toggle (all players; default OFF, App-owned). */
  perfOverlayEnabled?: boolean;
  /** V3.1028: raw perf numbers in Settings are developer-only. */
  developerMode?: boolean;
  onTogglePerfOverlay?: () => void;
  /** Dynamic quality scaling (owner ruling 2026-12-05 23:09): the
   * manual override + the effective tier + the shared FPS number,
   * all App-owned. */
  qualityMode?: QualityMode;
  onQualityModeChange?: (mode: QualityMode) => void;
  qualityTier?: QualityTier;
  qualityFps?: FpsDisplay;
  /** Live save truth for the settings summary (App-owned). */
  localSaveFailed?: boolean;
  cloudSyncStatus?: CloudSyncStatus;
  /** V3.364 referral: invited count (null = unconfirmed read),
   *  ready-to-claim grants with pre-press summaries, manual press. */
  referralInvitedCount?: number | null;
  referralReadyGrants?: ReadyReferralGrantView[];
  onClaimReferralGrant?: (grantId: string) => void;
  referralMessageAr?: string | null;
  openGoals?: OpenGoalsState;
  citizensCount?: number;
  treasurySilverTotal?: number;
  palaceGold?: number;
  coinPriceSilver?: number;
  onExportSave?: () => string;
  /** V3.1415: restart the tutorial program from Settings. */
  onRestartTutorial?: () => void;
  /** V3.1418: permanent kingdom guide of every explanation. */
  onOpenTutorialGuide?: () => void;
  onImportSave?: (text: string) => string;
}

export function SettingsModal({
  muted,
  onToggleMute,
  onNewGame,
  onClose,
  goldenMeta,
  goldenTampered,
  onPinGolden,
  onRestoreGolden,
  accountUser,
  accountBusy,
  onSignOut,
  currentKingdomName,
  currentRulerName,
  onUpdateProfile,
  perfOverlayEnabled,
  developerMode,
  onTogglePerfOverlay,
  qualityMode,
  onQualityModeChange,
  qualityTier,
  qualityFps,
  localSaveFailed,
  cloudSyncStatus,
  referralInvitedCount,
  referralReadyGrants,
  onClaimReferralGrant,
  referralMessageAr,
  openGoals,
  citizensCount,
  treasurySilverTotal,
  palaceGold,
  coinPriceSilver,
  onExportSave,
  onImportSave,
  onRestartTutorial,
  onOpenTutorialGuide,
}: SettingsModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  // V3.1418: full tutorial restart only after confirm.
  const [confirmRestartTutorial, setConfirmRestartTutorial] =
    useState(false);
  const [confirmingGoldenRestore, setConfirmingGoldenRestore] =
    useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [justSignedOut, setJustSignedOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [kingdomInput, setKingdomInput] = useState(
    currentKingdomName ?? DEFAULT_KINGDOM_NAME_AR
  );
  const [rulerInput, setRulerInput] = useState(
    currentRulerName ?? DEFAULT_RULER_NAME_AR
  );
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [goldenPinError, setGoldenPinError] = useState<string | null>(null);
  const [newGameError, setNewGameError] = useState<string | null>(null);
  const [idCopied, setIdCopied] = useState(false);
  const [claimingReferralId, setClaimingReferralId] = useState<string | null>(null);
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const copyReferralLink = async (link: string) => { if (await copyTextToClipboard(link)) { setIdCopied(true); window.setTimeout(() => setIdCopied(false), 1600); } };

  // تغيير البيانات: the same sanitize + save path as the entry naming
  // step and the Shared World identity editor (sanitizeDisplayText with
  // the shared length caps, then App's handleUpdateWorldProfile). No new
  // storage, no new fields — the change flows into state, the world
  // registry, and the normal save cycle from there.
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!onUpdateProfile || profileSaving) return;
    const cleanKingdom = sanitizeDisplayText(
      kingdomInput,
      DEFAULT_KINGDOM_NAME_AR,
      MAX_KINGDOM_NAME_LENGTH
    );
    const cleanRuler = sanitizeDisplayText(
      rulerInput,
      DEFAULT_RULER_NAME_AR,
      MAX_RULER_NAME_LENGTH
    );
    setKingdomInput(cleanKingdom);
    setRulerInput(cleanRuler);
    setProfileSaving(true);
    setProfileError(null);
    const result = await onUpdateProfile(cleanKingdom, cleanRuler);
    setProfileSaving(false);
    if (result.ok) {
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 1800);
    } else {
      setProfileError(result.messageAr ?? 'الحفظ ما اتأكدش — حاول تاني.');
    }
  };

  const handleSignOutClick = async () => {
    if (!onSignOut || signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await onSignOut();
      setJustSignedOut(true);
    } catch (err) {
      // A failed sign-out must never fail silently (fast-audit LOW):
      // surface the plain-Arabic mapping, never raw Firebase text.
      setSignOutError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));
    } finally {
      setSigningOut(false);
    }
  };

  // V3.327: one honest settings summary over the same live values
  // the controls below read — sound, graphics and save with their
  // real limits, never a second description.
  const settingsView = settingsSoundGraphicsSaveView({
    muted,
    qualityMode,
    qualityTier,
    signedIn: !!accountUser,
    localSaveFailed: !!localSaveFailed,
    cloudSyncStatus: cloudSyncStatus ?? 'local-only',
    goldenMeta,
    goldenTampered,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.modals.settingsTitle}
        className="w-full max-w-sm max-h-[min(78dvh,calc(100dvh-152px))] game-panel flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div data-ui="settings-hero" className="game-hero flex items-center justify-between px-4 py-3 panel-pinned-header m-2 mb-0">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-full bg-[#C9962E] flex items-center justify-center shrink-0"><Settings className="w-5 h-5 text-white" /></span>
            <h2 className="text-base font-extrabold text-white">
              {STRINGS.modals.settingsTitle}
            </h2>
          </div>
          {/* V3.2363: guide entry in pinned header — was buried
              1781px deep in settings scroll (Instinct live). */}
          {onOpenTutorialGuide && (
            <button
              type="button"
              onClick={onOpenTutorialGuide}
              className="min-h-11 shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#14524A] text-white transition-colors"
            >
              دليل المملكة
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="relative w-11 h-11 rounded-full bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto parchment-scroll px-5 py-4 space-y-4">
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
          <div className="text-xs font-extrabold text-[#2B2118]">{settingsView.titleAr}</div>
          {settingsView.linesAr.map((line) => (
            <p key={line} className="text-xs leading-relaxed font-bold text-[#6F5C43]">{line}</p>
          ))}
        </div>
        {(() => {
          const view = referralView({
            signedIn: !!accountUser,
            ownUid: accountUser?.uid ?? null,
            origin: typeof window !== 'undefined' ? window.location.origin : '',
            invitedCount: referralInvitedCount ?? null,
            readyGrants: referralReadyGrants ?? [],
            goals: openGoals,
            citizens: citizensCount ?? 0,
          });
          return (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
              <div className="text-xs font-extrabold text-[#2B2118]">{view.titleAr}</div>
              {view.linesAr.map((line) => (
                <p key={line} className="text-xs leading-relaxed font-bold text-[#6F5C43]">{line}</p>
              ))}
              {view.link ? (
                <div className="flex items-center gap-2 rounded-xl bg-[#14524A] text-white text-xs font-extrabold px-3 py-2">
                  <span className="shrink-0">رابط دعوتك:</span>
                  <span className="line-clamp-2 break-all tabular-nums-latin" dir="ltr">{view.link}</span>
                  <button type="button" onClick={() => void copyReferralLink(view.link!)} className="min-h-11 ms-auto shrink-0 px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25">{idCopied ? 'تم النسخ' : 'نسخ الرابط'}</button>
                </div>
              ) : (
                <button type="button" disabled className="min-h-11 w-full px-3 py-2 rounded-xl bg-[#E5D5B2] text-[#5D4C34] text-xs font-extrabold cursor-not-allowed">
                  {view.linkButtonAr}
                </button>
              )}
              {(referralReadyGrants ?? []).map((g) => (
                <div key={g.id} className="rounded-xl border border-[#A9D69A] bg-[#E9F3E4] px-3 py-2 space-y-1">
                  <div className="text-xs font-extrabold text-[#285E33]">{g.labelAr} — جاهزة</div>
                  <p className="text-xs leading-relaxed font-bold text-[#6F5C43] whitespace-pre-line">{g.summaryAr}</p>
                  <button
                    type="button"
                    disabled={!onClaimReferralGrant || claimingReferralId === g.id}
                    onClick={() => {
                      if (!onClaimReferralGrant) return;
                      setClaimingReferralId(g.id);
                      onClaimReferralGrant(g.id);
                      window.setTimeout(() => setClaimingReferralId(null), 3000);
                    }}
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-[#14524A] text-white text-xs font-extrabold disabled:opacity-60"
                  >{claimingReferralId === g.id ? 'جاري الاستلام…' : 'استلم الجائزة'}</button>
                </div>
              ))}
              {referralMessageAr && (
                <p className="text-xs leading-relaxed font-extrabold text-[#8A5F12]">{referralMessageAr}</p>
              )}
            </div>
          );
        })()}
        {(onExportSave || onImportSave) && (
          <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
            <div className="text-xs font-extrabold text-[#2B2118]">نسخة من مملكتك</div>
            <p className="text-xs font-bold text-[#6F5C43]">نزّل نسخة احتياطية، أو استرجع نسخة قديمة.</p>
            <div className="flex gap-2">
              {onExportSave && (
                <button type="button" className="min-h-11 flex-1 px-3 py-2 rounded-xl bg-[#14524A] text-white text-xs font-extrabold"
                  onClick={() => {
                    const blob = new Blob([onExportSave()], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'noor-al-shaab-save.json';
                    a.click();
                    URL.revokeObjectURL(a.href);
                    setTransferMsg('نزلت نسخة مملكتك — احفظها في مكان آمن.');
                  }}>نزّل نسخة</button>
              )}
              {onImportSave && (
                <label className="flex-1 min-h-11 flex items-center justify-center px-3 py-2 rounded-xl bg-[#C9962E] text-[#2B2118] text-xs font-extrabold text-center cursor-pointer">
                  استرجع نسخة
                  <input type="file" accept="application/json,.json" className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      if (!window.confirm('هنستبدل مملكتك الحالية بالنسخة دي، وهنحفظ الحالية نسخة ذهبية الأول. تمام؟')) return;
                      void f.text().then((t) => setTransferMsg(onImportSave(t)));
                    }} />
                </label>
              )}
            </div>
            {transferMsg && <p role="status" aria-live="polite" className="text-xs font-extrabold text-[#8A5F12]">{transferMsg}</p>}
          </div>
        )}
        {/* Fullscreen: true state + deliberate re-entry (defect 4) */}
        <FullscreenSettingsRow />

        {/* Sound Mute Toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#8A7759]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#14524A]" />
            )}
            <span>{STRINGS.modals.soundLabel}</span>
          </div>
          <button
            type="button"
            aria-label="تبديل المؤثرات الصوتية" data-tutorial-target="panel:settings-restart:use"
            aria-pressed={!muted}
            onClick={onToggleMute}
            className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
              muted
                ? 'bg-[#E5D5B2] text-[#5D4C34]'
                : 'bg-[#14524A] text-white hover:bg-[#1B685E]'
            }`}
          >
            {!muted ? '✓ ' : ''}{muted ? STRINGS.modals.soundUnmuteAction : STRINGS.modals.soundMuteAction}
          </button>
          {onRestartTutorial && (
            <button
              type="button"
              onClick={() => {
                if (!confirmRestartTutorial) {
                  setConfirmRestartTutorial(true); return;
                }
                setConfirmRestartTutorial(false);
                onRestartTutorial();
              }}
              className="min-h-11 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#C9962E] text-[#2B2118] hover:bg-[#D8A73F] transition-colors"
            >
              {confirmRestartTutorial
                ? 'متأكد؟ إعادة من الأول' : 'البرنامج التعليمي'}
            </button>
          )}
        </div>

        {/* تغيير البيانات — kingdom & ruler name editor. Lives here in
            Settings beside sign-out (owner, 2026-12-05) and saves
            through the exact profile path the entry naming step uses,
            so the names update everywhere and persist via the normal
            save cycle. */}
        {onUpdateProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
              <PencilLine className="w-4 h-4 text-[#14524A]" />
              <span>تغيير الأسماء</span>
            </div>
            <div className="space-y-1.5">
              <label
                id="settings-kingdom-name-label"
                className="block text-xs font-bold text-[#6F5C43]"
              >
                اسم المملكة (حد {lettersCountAr(MAX_KINGDOM_NAME_LENGTH)})
              </label>
              <input
                type="text"
                aria-label="اسم المملكة"
                autoComplete="off"
                aria-describedby="settings-kingdom-name-label"
                maxLength={MAX_KINGDOM_NAME_LENGTH}
                value={kingdomInput}
                onChange={(e) => setKingdomInput(e.target.value)}
                className="min-h-11 w-full px-2.5 py-1.5 rounded-xl bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
              />
            </div>
            <div className="space-y-1.5">
              <label
                id="settings-ruler-name-label"
                className="block text-xs font-bold text-[#6F5C43]"
              >
                اسم الحاكم (حد {lettersCountAr(MAX_RULER_NAME_LENGTH)})
              </label>
              <input
                type="text"
                aria-label="اسم الحاكم"
                autoComplete="off"
                aria-describedby="settings-ruler-name-label"
                maxLength={MAX_RULER_NAME_LENGTH}
                value={rulerInput}
                onChange={(e) => setRulerInput(e.target.value)}
                className="min-h-11 w-full px-2.5 py-1.5 rounded-xl bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
              />
            </div>
            <button
              type="submit"
              className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              {profileSaving ? (
                <span>جارٍ الحفظ…</span>
              ) : profileSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2D6E3B]" />
                  <span>تم الحفظ</span>
                </>
              ) : (
                <span>حفظ الهوية</span>
              )}
            </button>
            {profileError && (
              <p role="alert" className="text-xs font-bold leading-relaxed text-[#A83629] whitespace-pre-line">
                {profileError}
              </p>
            )}
          </form>
        )}

        {/* Server status (owner, 2026-12-05, DEVELOPER ONLY): beside
            the account section. Renders nothing for other players and
            guests; for the developer it shows the last hourly check. */}
        <ServerStatusRow user={accountUser} />

        {/* الأداء — FPS for ALL players (owner, 2026-12-05): a purely
            local sampler (zero requests) + the optional in-play
            overlay toggle. Ping was removed by the owner's decision —
            it spent shared hosting/Firestore quota at player scale. */}
        {onTogglePerfOverlay && (
          <PerfSection
            overlayEnabled={!!perfOverlayEnabled}
            onToggleOverlay={onTogglePerfOverlay}
            fps={qualityFps}
            developerMode={developerMode}
            qualityMode={qualityMode}
            onQualityModeChange={onQualityModeChange}
            effectiveTier={qualityTier}
          />
        )}

        {/* Account — signed-in identity + sign-out (online layer).
            Guests see nothing here: the entry screen owns sign-in. The
            confirmation only renders once the auth state has actually
            flipped to signed-out, so a failed sign-out keeps the row. */}
        {accountUser ? (
          <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#14524A]/15 text-[#14524A] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words min-w-0">
                  {accountUser.displayName ??
                    accountUser.email ??
                    'حساب Google'}
                </div>
                {accountUser.displayName && accountUser.email && (
                  <div
                    className="text-xs font-bold text-[#6F5C43] line-clamp-2 break-all"
                    dir="ltr"
                  >
                    {accountUser.email}
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              data-no-fullscreen="true"
              onClick={() => void handleSignOutClick()}
              disabled={signingOut || accountBusy}
              className="min-h-11 w-full py-2 px-3 rounded-xl bg-[#FBE2DF] hover:bg-[#F5D0CB] disabled:opacity-60 text-[#A83629] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>
                {signingOut || accountBusy
                  ? 'جارٍ تسجيل الخروج…'
                  : 'تسجيل الخروج'}
              </span>
            </button>
            {signOutError && (
              <p role="alert" className="p-2 rounded-lg bg-[#FBE2DF] text-xs font-bold leading-relaxed text-[#A83629]">
                {signOutError}
              </p>
            )}
          </div>
        ) : justSignedOut ? (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
            <CheckCircle2 className="w-4 h-4 text-[#14524A] shrink-0 mt-0.5" />
            <p className="text-xs font-bold leading-relaxed text-[#2B2118]">
              خرجت من حسابك. مملكتك محفوظة، وتقدر تكمل لعب على الجهاز ده.
            </p>
          </div>
        ) : null}

        {/* QW4: Golden Save — the protected rollback slot */}
        <div className="p-3 rounded-xl bg-[#FDF6E0] border-2 border-[#C9962E] space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
            <ShieldCheck className="w-4 h-4 text-[#C9962E]" />
            <span>{STRINGS.modals.goldenTitle}</span>
          </div>
          <p className="text-xs leading-relaxed text-[#6F5C43] whitespace-pre-line">
            {STRINGS.modals.goldenDesc}
          </p>

          {goldenTampered ? (
            <div className="flex items-start gap-2 p-2 rounded-lg bg-[#FBF0EE] border border-[#DFB9B3]">
              <ShieldAlert className="w-4 h-4 text-[#A83629] shrink-0 mt-0.5" />
              <p className="text-xs font-bold leading-relaxed text-[#A83629]">
                {STRINGS.modals.goldenTampered}
              </p>
            </div>
          ) : goldenMeta ? (
            <div className="p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC] space-y-1 text-xs font-bold text-[#2B2118]">
              <div>
                {goldenMeta.kind === 'manual'
                  ? STRINGS.modals.goldenKindManual
                  : STRINGS.modals.goldenKindAuto}
              </div>
              <div className="text-[#6F5C43]">
                {STRINGS.modals.goldenDayLabel} {goldenMeta.gameDay} · الشهر{' '}
                {Math.floor((goldenMeta.gameDay - 1) / MONTH_DAYS) + 1}
              </div>
              <div className="text-[#6F5C43]">
                {STRINGS.modals.goldenRealDateLabel}:{' '}
                {new Date(goldenMeta.savedAt).toLocaleString('ar-EG')}
              </div>
            </div>
          ) : (
            <p className="text-xs font-bold text-[#6F5C43]">
              {STRINGS.modals.goldenNone}
            </p>
          )}

          {goldenPinError && (
            <p role="alert" className="text-xs font-bold leading-relaxed text-[#A83629]">
              {goldenPinError}
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              setGoldenPinError(
                onPinGolden()
                  ? null
                  : 'الحفظ الذهبي ما اتكتبش — مفيش مساحة. مملكتك زي ما هي.'
              )
            }
            className="min-h-11 w-full py-2 px-3 rounded-xl bg-[#C9962E] hover:bg-[#B3851F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Pin className="w-3.5 h-3.5" />
            <span>{STRINGS.modals.goldenPinButton}</span>
          </button>

          {goldenMeta && !goldenTampered && !confirmingGoldenRestore && (
            <button
              type="button"
              onClick={() => setConfirmingGoldenRestore(true)}
              className="min-h-11 w-full py-2 px-3 rounded-xl border border-[#C9962E] bg-[#FDF8EC] hover:bg-[#F3E7C8] text-[#7A5B12] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              <History className="w-3.5 h-3.5" />
              <span>{STRINGS.modals.goldenRestoreButton}</span>
            </button>
          )}
          {goldenMeta && !goldenTampered && confirmingGoldenRestore && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-extrabold text-[#A83629]">
                {STRINGS.modals.goldenRestoreConfirmPrompt}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-no-fullscreen="true"
                  onClick={() => {
                    const status = onRestoreGolden();
                    setGoldenPinError(
                      status === 'write-failed'
                        ? STRINGS.modals.goldenRestoreWriteFailed
                        : status === 'absence-gate'
                          ? 'استنى تأكيد وقت الغياب، وحاول تاني.'
                          : null
                    );
                    setConfirmingGoldenRestore(false);
                  }}
                  className="min-h-11 flex-1 py-2 px-3 rounded-xl bg-[#C44536] hover:bg-[#AA382B] text-white text-xs font-extrabold transition-colors"
                >
                  {STRINGS.modals.goldenRestoreConfirmYes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingGoldenRestore(false)}
                  className="min-h-11 flex-1 py-2 px-3 rounded-xl bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] text-xs font-extrabold transition-colors"
                >
                  {STRINGS.modals.newGameConfirmCancel}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Explicit New Game with Confirmation Step */}
        <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
          <div className="text-xs font-extrabold text-[#2B2118]">
            {STRINGS.modals.newGameTitle}
          </div>
          <p className="text-xs leading-relaxed text-[#6F5C43]">
            {STRINGS.modals.newGameDesc}
          </p>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="min-h-11 w-full py-2 px-3 rounded-xl border border-[#DFB9B3] bg-[#FBF0EE] hover:bg-[#F5DDD9] text-[#A83629] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{STRINGS.modals.newGameButton}</span>
            </button>
          ) : (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-extrabold text-[#A83629]">
                {STRINGS.modals.newGameConfirmPrompt}
              </p>
              {newGameError && (
                <p role="alert" className="text-xs font-bold leading-relaxed text-[#A83629]">
                  {newGameError}
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-no-fullscreen="true"
                  onClick={() => {
                    if (onNewGame()) {
                      setNewGameError(null);
                      setConfirmingReset(false);
                      onClose();
                    } else {
                      setNewGameError(
                        'الحفظ القديم لم يُمسح — المملكة الجديدة لم تبدأ، مملكتك محفوظة.'
                      );
                    }
                  }}
                  className="min-h-11 flex-1 py-2 px-3 rounded-xl bg-[#C44536] hover:bg-[#AA382B] text-white text-xs font-extrabold transition-colors"
                >
                  {STRINGS.modals.newGameConfirmYes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-11 flex-1 py-2 px-3 rounded-xl bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] text-xs font-extrabold transition-colors"
                >
                  {STRINGS.modals.newGameConfirmCancel}
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
        {/* V3.2551 (Instinct): settings covered the in-game
            stamp, so the open panel carries its own pinned
            version footer outside the scroll area. */}
        <div
          data-ui="build-stamp"
          className="settings-build-stamp shrink-0 px-5 py-2 text-left text-xs font-semibold leading-[19px] text-[#6F5C43]"
          dir="ltr"
        >
          إصدار {GAME_VERSION}
        </div>
      </div>
    </div>
  );
}
