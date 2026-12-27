import {
  Castle,
  Check,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Save,
  UserRound,
  Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BOOT_STAGES,
  BOOT_STEP_CAPS_MS,
  awaitMilestone,
  entryProgressDetail,
  isEntryReady,
  loadingStallNote,
  monotonicEntryPercent,
  LOADING_TIP_ROTATE_MS,
  pickSmartLoadingTip,
  readKingdomSnapshot,
  rotateLoadingTip,
  prepareInternalSettings,
  preloadTextureUnit,
  classifyAuthDiagnosticUa,
  recordAuthDiagnostic,
  recordBootUnitSettle,
  recordBootUnitStart,
  TEXTURE_PRELOAD_CAP_MS,
  type BootStepId,
} from './bootMilestone';
import { entryLoadingStoryStartView } from '../game/entryScreen';
import {
  lettersCountAr, lettersObjectCountAr,
} from '../game/countNounAr';
import { GAME_VERSION } from '../game/updateGuard';
import { writePendingIdentity } from '../game/pendingIdentity';
import {
  ENTRY_CLOUD_WAIT_CAP_MS,
  applyEntryTimeoutProof,
  entryCloudGateFor,
  entryCloudGateNoteAr,
  entryCloudWaitTimerKey,
  classifyTimerKey,
  authSwitchClearsStoryPermit,
  type EntryCloudGate,
  type TutorialEntryProof,
  type EntryCloudGateState,
} from './entryCloudGate';
import { LoadingRefreshButton } from './LoadingRefreshButton';
import { LoreSlides } from './LoreSlides';
import {
  ENTERING_KINGDOM_TEXT,
  ENTER_LEVEL_CHECK_MS,
  LORE_PART_ORDER,
  LORE_PART_SLIDES,
  LORE_PART_TITLES,
  START_PLAY_TEXT,
  loreChapterNav,
  loreMotivationText,
  lorePartsDueUpToLevel,
  lorePartsUpToLevel,
  loreSeenKey,
  type LorePartId,
} from '../game/loreChapter1';
import { installFirstTapFullscreen } from './fullscreen';
import { createAuthSubscriptionLifecycle, type AuthSubscriptionLifecycle } from './authSubscriptionLifecycle';
import { getFirebaseAuthServices, isOnlineWorldEnabled } from '../net/firebase';
import {
  completeGoogleRedirectSignIn,
  consumeRedirectSignInPending,
  hasRedirectSignInPending,
  DEFAULT_KINGDOM_NAME_AR,
  DEFAULT_RULER_NAME_AR,
  playerAuthErrorAr,
  signInWithGoogle,
  signOutWorld,
  subscribeAuthState,
} from '../net/worldAuth';
import {
  MAX_KINGDOM_NAME_LENGTH,
  MAX_RULER_NAME_LENGTH,
  sanitizeDisplayText,
  type OnlineWorldUser,
} from '../net/worldTypes';

/**
 * Entry experience (owner order, 2026-12-05): the game's front door —
 * animated loading → welcome → account → kingdom naming → the kingdom.
 *
 * EVERY ENTRY (owner addition, 2026-12-05 13:12): this overlay mounts on
 * every page load and plays the full animated intro + real loading
 * sequence at the start of EVERY session — first run, returning player,
 * and guest alike. There is deliberately no "intro seen" persistence
 * anywhere: the component's dismissal state is per-mount React state
 * only, so a reload always replays the entry experience.
 *
 * FIRST RUN (new account): the welcome offers «إنشاء حساب جديد» — Google
 * sign-in IS the account creation (Firebase creates the account on first
 * sign-in, and the UI says so plainly). A player whose Google sign-in is
 * their first ever (auth metadata creationTime == lastSignInTime, and the
 * sign-in happened through this screen) then names their kingdom and
 * ruler — the same identity the Shared World panel carries — before
 * entering. The names are handed to App through localStorage
 * pending-identity key + a 'noor:identity-chosen' event, and App applies
 * them through its existing profile path (SET_WORLD_PROFILE + registry).
 *
 * RETURNING PLAYER: one Google tap (or a restored session) → the welcome-
 * back card → «دخول المملكة». Their cloud save loads through App's normal
 * sign-in bootstrap.
 *
 * REAL PROGRESS ONLY (golden rule: every shown number has real logic):
 * V3.3 (owner: «الصفحه الخضراء مطولة جامد»): the loading bar counts
 * only the two milestones that genuinely gate the door — save + world.
 * Fonts, auth restore and window load settle in the background and
 * update the panel live; awaiting all five held the green page up to
 * the old 7s cap. The five real milestones are —
 *   1. fonts — the Cairo webfont finished loading (document.fonts.ready)
 *   2. save  — App computed its initial state: the local save was read,
 *              integrity-checked, hydrated and offline progress simulated
 *              (App dispatches 'noor:state-ready' from its mount effect)
 *   3. world — the Three.js engine rendered its first frame (WorldCanvas
 *              dispatches 'noor:world-ready' after constructing the
 *              engine, whose startLoop renders frame one synchronously)
 *   4. auth  — the Firebase Auth session restore settled (first
 *              onAuthStateChanged callback), with any pending Google
 *              redirect result completed alongside it (mobile sign-in
 *              returns through this step). With no config this step is
 *              complete by construction: no session exists to restore.
 *   5. page  — the document finished loading (window 'load').
 * There is no timer-driven progress anywhere: the only clocks in this
 * file are per-step CAPS (<=2.5s — a stalled network or a ready event
 * that never fires must not bar the gate; on timeout the step completes
 * with its local fallback and an honest note), a matching cap on the
 * account classification after sign-in, and the short fade-out after
 * the player chooses to enter. Guest entry never waits for auth.
 *
 * GUEST MODE IS SACRED: this overlay never touches GameState, the reducer,
 * or any save. A guest who taps "اللعب كضيف" plays exactly the game that
 * existed before this component — saves byte-identical.
 */

type StepId = BootStepId;

const STEP_LABELS: Record<StepId, string> = {
  fonts: 'رايات المملكة',
  save: 'نستعيد آخر عهدك',
  world: 'تستيقظ المدينة',
  auth: 'نستعيد صلتك بالمملكة',
  page: 'نفتح أبواب المملكة',
  settings: 'نرتب شؤون المملكة',
};
/** V3.2733: the welcome face keeps its 2500ms slow-connection
 *  latch (BOOT_STEP_CAPS_MS.auth, shared with classification),
 *  but the auth STEP closes as timeout only at 5000ms — live
 *  auth genuinely settled ready at ~3.6-4.2s repeatedly, so
 *  the old single timer minted a false timeout (and excluded
 *  the unit) for a restore that arrived moments later. */
const AUTH_STEP_CLOSE_CAP_MS = 5000;

/** Player-visible note shown next to a step that completed by cap instead
 *  of by its real event (fast-fix finding 4 / beta D2). Auth has its own
 *  longer-standing note below. */
const STEP_TIMEOUT_NOTES: Partial<Record<StepId, string>> = {
  fonts: 'تأخر الخط — المتابعة بخط الجهاز',
  save: 'تأخرت قراءة الحفظ — المتابعة على جهازك متاحة',
  world: 'تأخر بناء المشهد — المتابعة متاحة',
  page: 'تأخر اكتمال الصفحة — المتابعة متاحة',
};

type AccountKind = 'unknown' | 'new' | 'returning';

declare global {
  interface Window {
    __noorStateReady?: boolean;
    __noorWorldReady?: boolean;
    __noorWorldError?: boolean;
    __noorBootUnits?: Record<string, boolean>;
    __noorBootTip?: { id: string; text: string } | null;
  }
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.2-.1-2.3-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  );
}

export function EntryExperience({ onEntered, playerLevel = 1, entryCloudGate = null, entryEpoch = 0 }: { onEntered?: (uid: string | null, epoch: number) => boolean; playerLevel?: number; entryCloudGate?: EntryCloudGate | null; entryEpoch?: number }) {
  const onlineEnabled = isOnlineWorldEnabled();
  const [done, setDone] = useState<Record<StepId, boolean>>({
    fonts: false,
    // V3.86: phased boot already prepared the save before App mounted.
    save: typeof window !== 'undefined' && !!window.__noorBootUnits?.save,
    world: false,
    auth: false,
    page: false,
    settings: false,
  });
  const [user, setUser] = useState<OnlineWorldUser | null>(null);
  const [accountKind, setAccountKind] = useState<AccountKind>('unknown');
  const [timedOutSteps, setTimedOutSteps] = useState<
    Partial<Record<StepId, boolean>>
  >({});
  const [classifyStuck, setClassifyStuck] = useState(false);
  // V3.21 granular real units (textures/settings sub-checks) + tips.
  // V3.86: continue the exact unit count the first screen started.
  const [units, setUnits] = useState<Partial<Record<string, boolean>>>(() =>
    typeof window !== 'undefined' ? { ...(window.__noorBootUnits ?? {}) } : {},
  );
  const [failedUnits, setFailedUnits] = useState<string[]>([]);
  const [failedSteps, setFailedSteps] = useState<Partial<Record<StepId, boolean>>>({});
  const [tip, setTip] = useState(() => {
    // Same tip the first screen showed — one tip per opening.
    if (typeof window !== 'undefined' && window.__noorBootTip) return window.__noorBootTip;
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem('noor:recent-loading-tips') ?? '[]') as string[]; } catch { recent = []; }
    const chosen = pickSmartLoadingTip(readKingdomSnapshot(), Array.isArray(recent) ? recent : [], Math.random());
    if (chosen) {
      try { localStorage.setItem('noor:recent-loading-tips', JSON.stringify([...recent.slice(-9), chosen.id])); } catch { /* best effort */ }
    }
    return chosen;
  });
  const [loadElapsedMs, setLoadElapsedMs] = useState(0);
  const [redirectLost, setRedirectLost] = useState(false);
  const [redirectResultSettled, setRedirectResultSettled] =
    useState(false);
  const [authTimedOut, setAuthTimedOut] = useState(false);
  // V3.2721: face-only timeout latch. The cap must settle
  // the welcome face even when a null callback settled the
  // step while the redirect leg hangs — without minting
  // auth truth (authResolved) or touching unit counting.
  const [authFaceTimedOut, setAuthFaceTimedOut] = useState(false);
  // V3.2298 welcome once: auth truth resolves only on a
  // real callback (or final failure / offline), never on
  // the 2.5s cap — until then no generic welcome card.
  // V3.2301: a null callback also waits for the Google
  // redirect result, whose late user flipped the card.
  const [authResolved, setAuthResolved] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // V3.2455: first boot user arrival (either parallel leg) clears
  // a boot-leg error and guards the other leg's late rejection —
  // the signed-in card must not keep the red strip under it.
  const bootUserRef = useRef(false);
  // V3.2552: live identity epoch for timeout callbacks —
  // a stale door timer must mint against the CURRENT
  // epoch, never against its own captured epoch.
  const entryEpochRef = useRef(entryEpoch);
  entryEpochRef.current = entryEpoch;
  const [kingdomName, setKingdomName] = useState('');
  const [rulerName, setRulerName] = useState('');
  const [leaving, setLeaving] = useState(false);
  // Lore gate (Ahmed defects 2026-12-14): a restored session alone
  // must not auto-start the story before the player acts, BUT pressing
  // «دخول المملكة» while authenticated IS entry confirmation — that
  // press used to jump straight to the game UI with no story. Entry
  // is confirmed by explicit login in this entry OR that press; the
  // earliest unseen unlocked part then shows before any game UI.
  const [loreDoneFor, setLoreDoneFor] = useState<string | null>(null);
  // V3.2561: uid-bound; a bare boolean was inherited by
  // account B after an external A->B switch.
  const [signedInUid, setSignedInUid] = useState<string | null>(null);
  const [loreRequestedFor, setLoreRequestedFor] = useState<string | null>(null);
  const [enterAfterLore, setEnterAfterLore] = useState(false);
  // Ahmed 2026-12-14 entry sequence: press «دخول المملكة» -> in the
  // SAME press the button flips to the opposite colours with a
  // loading logo + «جاري دخول المملكة مرحبا بك ...» while the
  // internal check reads the player level -> the full story up to
  // that level limit plays part after part -> «بدء اللعب» button.
  const [entering, setEntering] = useState(false);
  const [storyQueue, setStoryQueue] = useState<LorePartId[] | null>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [awaitStartPlay, setAwaitStartPlay] = useState(false);
  // V3.326: skipping the whole film must never be announced as
  // completing it on the «بدء اللعب» screen.
  const [storySkipped, setStorySkipped] = useState(false);
  // V3.916: enter-press replay of already-seen parts is declared.
  const [storyReplay, setStoryReplay] = useState(false);
  const enterTimerRef = useRef(0);
  const goneTimerRef = useRef(0);
  // Ahmed defect 2026-12-14 (level 2, part 2 never showed): the level
  // captured at press time can be stale — the cloud save settles after
  // sign-in and raises it. Always read the LATEST level at check time.
  const playerLevelRef = useRef(playerLevel);
  playerLevelRef.current = playerLevel;
  const loreDoneRef = useRef<string | null>(null);
  // Story already played in THIS entry mount (login showing): the
  // enter press then goes straight in instead of replaying at once.
  const storyShownThisEntryRef = useRef(false);
  const [gone, setGone] = useState(false);
  const authStepSettledRef = useRef(false);
  // V3.2559: uid this screen signed in ('pending' while
  // the popup is in flight), never a bare boolean another
  // account can inherit.
  const justSignedInUidRef = useRef<string | null>(null);
  // V3.2564: previous auth-callback uid; an identity
  // switch clears the story permit (A->B->A return
  // must not inherit it).
  const prevAuthUidRef = useRef<string | null | undefined>(
    undefined);
  const identityInitForUidRef = useRef<string | null>(null);

  const markDone = (id: StepId) =>
    setDone((prev) => (prev[id] ? prev : { ...prev, [id]: true }));

  // Fullscreen state machine (defect 4, 2026-12-07): a qualifying click
  // requests fullscreen; sign-in taps are excluded so Google cannot spend
  // the gesture; refusals stay visible and retryable (Settings / chip);
  // a manual exit is never fought. See fullscreen.ts.
  useEffect(() => installFirstTapFullscreen(), []);

  // Boot milestones — each is genuinely awaited, none is simulated.
  // Every one goes through the SAME honest cap (fast-fix finding 4 /
  // beta D2): if its real event never fires, the cap completes the step
  // with the local fallback and flags it so the step list can show the
  // player a note — the bar can never freeze mid-way again.
  useEffect(() => {
    let cancelled = false;
    const settle = (id: StepId, ready: Promise<unknown>) => {
      recordBootUnitStart(id);
      void awaitMilestone(ready, BOOT_STEP_CAPS_MS[id], () => {
        recordBootUnitSettle(id, 'ready');
        // V3.990: genuine success after the cap upgrades the
        // unit — cold load no longer strands the card at 92%.
        if (!cancelled) {
          setTimedOutSteps((prev) => ({ ...prev, [id]: false }));
        }
      }).then((result) => {
        recordBootUnitSettle(id, result);
        if (cancelled) return;
        // Timeout/failure opens the gate with its fallback but is
        // NEVER counted as a completed unit (V3.86 honesty).
        if (result === 'timeout') {
          setTimedOutSteps((prev) => ({ ...prev, [id]: true }));
        } else if (result === 'failed') {
          setFailedSteps((prev) => ({ ...prev, [id]: true }));
          setFailedUnits((prev) => (prev.includes(id) ? prev : [...prev, id]));
        }
        markDone(id);
      });
    };
    const eventPromise = (event: string) =>
      new Promise<void>((resolve) => {
        window.addEventListener(event, () => resolve(), { once: true });
      });
    const eventRejectPromise = (event: string) =>
      new Promise<never>((_resolve, reject) => {
        window.addEventListener(event, () => reject(new Error(event)), { once: true });
      });

    // V3.86: settings sub-checks count ONLY when storage genuinely
    // succeeded; a failed check is recorded failed, not done.
    // Textures likewise: a failed load is never an achievement.
    for (const id of ['settings-quality', 'settings-perf', 'settings-identity']) {
      recordBootUnitStart(id);
    }
    void Promise.resolve().then(() => {
      const prepared = prepareInternalSettings();
      for (const [id, ok] of Object.entries(prepared.units)) {
        recordBootUnitSettle(id, ok ? 'ready' : 'failed');
      }
      if (cancelled) return;
      setUnits((u) => {
        const next = { ...u };
        for (const [id, ok] of Object.entries(prepared.units)) if (ok) next[id] = true;
        return next;
      });
      const failed = Object.entries(prepared.units).filter(([, ok]) => !ok).map(([id]) => id);
      if (failed.length) {
        setFailedUnits((prev) => [...new Set([...prev, ...failed])]);
        setFailedSteps((prev) => ({ ...prev, settings: true }));
      }
      markDone('settings');
    });
    const preload = (id: string, src: string) => {
      recordBootUnitStart(id);
      const preloadStartedAt = performance.now();
      void preloadTextureUnit(src, undefined, undefined, (ok) => {
        recordBootUnitSettle(id, ok ? 'ready' : 'failed');
        // V3.993: final texture failure only after every attempt
        // errored/capped; a genuine load (retry or very late)
        // upgrades to done and clears any failed mark. Until
        // then the unit is honestly pending, never «تعثّر».
        if (cancelled) return;
        if (ok) {
          setUnits((u) => (u[id] ? u : { ...u, [id]: true }));
          setFailedUnits((prev) => prev.filter((x) => x !== id));
        } else {
          setFailedUnits((prev) => (prev.includes(id) ? prev : [...prev, id]));
        }
      }).then((ok) => {
        if (ok) recordBootUnitSettle(id, 'ready');
        else {
          recordBootUnitSettle(
            id,
            performance.now() - preloadStartedAt
              >= TEXTURE_PRELOAD_CAP_MS
              ? 'timeout' : 'failed',
          );
        }
        if (cancelled) return;
        if (ok) setUnits((u) => (u[id] ? u : { ...u, [id]: true }));
        // First not-done answer = cap/error with a retry still
        // loading: pending, not failed (final settle decides).
      });
    };
    // V3.2711: texture preloads wait for world-ready so
    // ~301KB of low-priority images stop competing with the lazy
    // world chunk before the save+world gate. The engine loads the
    // same textures itself during construction; after world-ready
    // the preload shares that in-flight/cached response (CORS match
    // + V3.2710 no-retry-while-flying). tex units stay honest: they
    // settle only on a real load/cap/final failure, and their start
    // stamp moves with the real start. world-error also starts them
    // so the units never hang pending on a WebGL failure.
    let preloadsStarted = false;
    const startPreloads = () => {
      if (preloadsStarted || cancelled) return;
      preloadsStarted = true;
      window.removeEventListener('noor:world-ready', startPreloads);
      window.removeEventListener('noor:world-error', startPreloads);
      preload('tex-ground', '/textures/ground-atlas.jpg');
      preload('tex-terrain', '/textures/terrain-patterns.jpg');
      preload('tex-water', '/textures/water-flow.jpg');
    };
    if (window.__noorWorldReady || window.__noorWorldError) {
      startPreloads();
    } else {
      window.addEventListener('noor:world-ready', startPreloads, { once: true });
      window.addEventListener('noor:world-error', startPreloads, { once: true });
    }

    // 1. Fonts
    settle(
      'fonts',
      typeof document !== 'undefined' && document.fonts
        ? document.fonts.ready
        : Promise.resolve(),
    );

    // 5. Page load
    settle(
      'page',
      document.readyState === 'complete'
        ? Promise.resolve()
        : eventPromise('load'),
    );

    // 2. Initial game state computed by App (local save read + hydrate)
    settle(
      'save',
      window.__noorStateReady
        ? Promise.resolve()
        : eventPromise('noor:state-ready'),
    );

    // 3. World engine's first frame. V3.254: a WebGL failure is a
    // FAILED step (gate opens with the fallback surface), never ready.
    settle(
      'world',
      window.__noorWorldError
        ? Promise.reject(new Error('noor:world-error'))
        : window.__noorWorldReady
          ? Promise.resolve()
          : Promise.race([
              eventPromise('noor:world-ready'),
              eventRejectPromise('noor:world-error'),
            ]),
    );

    return () => {
      cancelled = true;
      window.removeEventListener('noor:world-ready', startPreloads);
      window.removeEventListener('noor:world-error', startPreloads);
    };
  }, []);

  // 4. Auth session restore — the subscription stays alive for the gate's
  // whole lifetime so the panel reflects sign-in/sign-out live; only the
  // STEP settles on the first callback (with an honest wait cap).
  useEffect(() => {
    recordBootUnitStart('auth');
    // V3.2736 diagnostic only: auth-subscribe starts
    // when the entry effect mounts (its startMs minus
    // auth startMs is the App/init wait) and settles
    // on the first callback, separating it from the
    // auth-warm leg. Outside BOOT_UNITS.
    if (onlineEnabled) {
      recordBootUnitStart('auth-subscribe');
      // V3.2739 diagnostic only: redirect leg timing
      // plus class facts separating proactive resolver
      // iframe from stored-user reload. Outside
      // BOOT_UNITS; completion stays unconditional.
      recordBootUnitStart('auth-redirect');
      recordAuthDiagnostic({
        uaClass: classifyAuthDiagnosticUa(navigator.userAgent),
        redirectMarkerPresent: hasRedirectSignInPending(),
      });
    }
    if (!onlineEnabled) {
      recordBootUnitSettle('auth', 'ready');
      setAuthResolved(true);
      markDone('auth');
      return;
    }
    let authLifecycle: AuthSubscriptionLifecycle | null = null;
    let capTimer = 0;
    let faceTimer = 0;
    let retryTimer = 0;
    let authAttempts = 0;
    let cancelled = false;
    // V3.2301 welcome once, redirect edge: a null auth
    // callback is not the whole truth while a Google
    // redirect result is still pending — its late user
    // flipped the generic welcome to «أهلاً بعودتك».
    // Resolve only when both legs have answered; a real
    // user from either leg resolves immediately below.
    let authAnswered = false;
    let redirectSettled = false;
    const clearAuthTimeoutFlags = () => {
      setAuthTimedOut(false);
      setAuthFaceTimedOut(false);
    };
    const maybeResolveAuth = () => {
      if (authAnswered && redirectSettled) {
        clearAuthTimeoutFlags();
        setAuthResolved(true);
      }
    };
    const noteBootUser = () => {
      if (!bootUserRef.current) {
        bootUserRef.current = true;
        setAuthError(null);
      }
    };
    // Mobile-safe sign-in completion: when this load is the return from
    // a Google redirect sign-in, resolve its result here. A user from the
    // redirect is treated exactly like a popup sign-in through this
    // screen — the naming classification below reads justSignedInUidRef —
    // and a failed redirect surfaces as a plain-Arabic auth error.
    void completeGoogleRedirectSignIn()
      .then((u) => {
        recordBootUnitSettle('auth-redirect', 'ready');
        recordAuthDiagnostic({
          redirectResult: u ? 'user' : 'null',
        });
        if (cancelled) return;
        redirectSettled = true;
        setRedirectResultSettled(true);
        if (!u) {
          maybeResolveAuth();
          return;
        }
        justSignedInUidRef.current = u.uid;
        setSignedInUid(u.uid);
        setUser(u);
        noteBootUser();
        clearAuthTimeoutFlags();
        recordBootUnitSettle('auth', 'ready');
        if (!authStepSettledRef.current) {
          authStepSettledRef.current = true;
          window.clearTimeout(capTimer);
          window.clearTimeout(faceTimer);
          markDone('auth');
        }
        setAuthResolved(true);
      })
      .catch((err) => {
        recordBootUnitSettle('auth-redirect', 'failed');
        recordAuthDiagnostic({ redirectResult: 'error' });
        if (cancelled) return;
        redirectSettled = true;
        setRedirectResultSettled(true);
        if (!bootUserRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));
        maybeResolveAuth();
      });
    const subscribe = () => {
      authAttempts++;
      // V3.2744: lifecycle unit owns the cleanup race — callback
      // muted after cleanup, late unsubscribe executed on arrival,
      // idempotent cleanup. Retry/timeouts/redirect untouched.
      authLifecycle = createAuthSubscriptionLifecycle({
        subscribe: subscribeAuthState,
        onAuth: (u) => {
        recordAuthDiagnostic({
          firstCallbackUserPresent: !!u,
        });
        if (authSwitchClearsStoryPermit(
          prevAuthUidRef.current, u?.uid ?? null,
          justSignedInUidRef.current)) {
          setSignedInUid(null);
          justSignedInUidRef.current = null;
        }
        prevAuthUidRef.current = u?.uid ?? null;
        setUser(u);
        authAnswered = true;
        if (u) { noteBootUser(); clearAuthTimeoutFlags(); setAuthResolved(true); }
        else maybeResolveAuth();
        // V3.990: restore arriving after its cap is a genuine
        // settle — clear the timeout flag so the unit counts.
        // V3.993: a real callback also clears any failure marks
        // an earlier rejected attempt left behind.
        recordBootUnitSettle('auth', 'ready');
        recordBootUnitSettle('auth-subscribe', 'ready');
        setFailedSteps((prev) => (prev.auth ? { ...prev, auth: false } : prev));
        setFailedUnits((prev) => prev.filter((x) => x !== 'auth'));
        if (!authStepSettledRef.current) {
          authStepSettledRef.current = true;
          window.clearTimeout(capTimer);
          window.clearTimeout(faceTimer);
          markDone('auth');
        }
        },
        onError: (err) => {
        if (cancelled) return;
        // V3.993 cold load: a rejected subscribe (SDK chunk lost
        // mid-deploy) retries once — servicesPromise resets on
        // rejection, so the retry genuinely re-imports. Only a
        // second rejection is the honest final failure.
        if (authAttempts < 2) {
          retryTimer = window.setTimeout(subscribe, 1000);
          return;
        }
        // V3.326: a failed session restore is a failed step with a
        // visible reason, never a silent wait for the cap.
        if (!bootUserRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر التأكد من دخولك'));
        recordBootUnitSettle('auth', 'failed');
        recordBootUnitSettle('auth-subscribe', 'failed');
        authAnswered = true;
        maybeResolveAuth();
        setFailedSteps((prev) => ({ ...prev, auth: true }));
        setFailedUnits((prev) => (prev.includes('auth') ? prev : [...prev, 'auth']));
        if (!authStepSettledRef.current) {
          authStepSettledRef.current = true;
          window.clearTimeout(capTimer);
          window.clearTimeout(faceTimer);
          markDone('auth');
        }
        },
      });
    };
    subscribe();
    faceTimer = window.setTimeout(() => {
      // Face latch fires whenever both legs have not settled
      // and no user is present — even if a null callback
      // already settled the step (redirect leg hanging).
      // Face only: never closes the step or mints truth.
      if (!bootUserRef.current && !(authAnswered && redirectSettled)) {
        setAuthFaceTimedOut(true);
      }
    }, BOOT_STEP_CAPS_MS.auth);
    capTimer = window.setTimeout(() => {
      if (!authStepSettledRef.current) {
        authStepSettledRef.current = true;
        recordBootUnitSettle('auth', 'timeout');
        setAuthTimedOut(true);
        markDone('auth');
      }
    }, AUTH_STEP_CLOSE_CAP_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(capTimer);
      window.clearTimeout(faceTimer);
      window.clearTimeout(retryTimer);
      authLifecycle?.cleanup();
    };
  }, [onlineEnabled]);

  // Classify the signed-in account: 'new' ONLY when the player signed in
  // through THIS screen and Firebase's own metadata says this sign-in
  // created the account (creationTime == lastSignInTime). A session
  // restored on reload is always 'returning', even in the account's first
  // session — otherwise the naming step would nag on every reload.
  useEffect(() => {
    if (!user) {
      setAccountKind('unknown');
      return;
    }
    const just = justSignedInUidRef.current;
    if (just !== 'pending' && just !== user.uid) {
      setAccountKind('returning');
      return;
    }
    // V3.2564: consume just — a stale uid here would
    // survive an external switch and re-earn the permit
    // on return. Local copy drives classification.
    justSignedInUidRef.current = null;
    // A->B: never show A's kind while B classifies.
    setAccountKind('unknown');
    let cancelled = false;
    void (async () => {
      // The services promise races the same honest cap as every other
      // wait in this file (fast-fix finding 5 / beta D3): if Firebase
      // services never settle, classification must not trap the panel —
      // it falls back to 'returning' (the player enters normally; a
      // first-ever naming can still be done later from the Shared World
      // panel, exactly like a restored session).
      const services = await Promise.race([
        getFirebaseAuthServices(),
        new Promise<null>((resolve) => {
          window.setTimeout(() => resolve(null), BOOT_STEP_CAPS_MS.auth);
        }),
      ]);
      const meta = services?.auth.currentUser?.metadata;
      if (cancelled) return;
      const isFirstEver =
        !!meta?.creationTime &&
        !!meta?.lastSignInTime &&
        meta.creationTime === meta.lastSignInTime;
      setAccountKind(isFirstEver ? 'new' : 'returning');
    })();
    return () => {
      cancelled = true;
    };
    // Identity only: a fresh user object for the same
    // uid must not cancel classification (V3.2558).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  // Escape hatch for the classification panel (fast-fix finding 5 /
  // beta D3): if the account kind stays 'unknown' past the cap, the
  // «جارٍ فتح حسابك…» panel gains an enter-now button and a sign-out
  // back to guest/local play — it can never be a trap.
  const classifyKey = classifyTimerKey(user?.uid ?? null, accountKind);
  useEffect(() => {
    if (!classifyKey) {
      setClassifyStuck(false);
      return;
    }
    setClassifyStuck(false);
    const t = window.setTimeout(
      () => setClassifyStuck(true),
      BOOT_STEP_CAPS_MS.auth,
    );
    return () => window.clearTimeout(t);
    // Key identity only: a fresh user object for the
    // same uid must not rearm the cap (V3.2558).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classifyKey]);

  // Prefill the naming form once per new account (defaults + Google name).
  useEffect(() => {
    if (accountKind !== 'new' || !user) return;
    if (identityInitForUidRef.current === user.uid) return;
    identityInitForUidRef.current = user.uid;
    setKingdomName(DEFAULT_KINGDOM_NAME_AR);
    setRulerName(user.displayName ?? DEFAULT_RULER_NAME_AR);
  }, [accountKind, user]);

  useEffect(() => {
    const started = Date.now();
    const t = window.setInterval(() => {
      setLoadElapsedMs(Date.now() - started);
    }, 4000);
    return () => window.clearInterval(t);
  }, []);
  const detail = entryProgressDetail(
    { ...units, page: done.page && !timedOutSteps.page && !failedSteps.page, fonts: done.fonts && !timedOutSteps.fonts && !failedSteps.fonts, auth: done.auth && !authTimedOut && !failedSteps.auth, save: done.save && !timedOutSteps.save && !failedSteps.save, world: done.world && !timedOutSteps.world && !failedSteps.world },
    failedUnits,
    [
      ...Object.keys(timedOutSteps).filter(
        (id) => timedOutSteps[id as StepId],
      ),
      ...(authTimedOut ? ['auth'] : []),
    ],
  );
  // V3.2574: one shown percent for the whole opening,
  // seeded from the units the first screen handed over —
  // branch changes never drop or reset it.
  const shownPercentRef = useRef(
    entryProgressDetail(units).percent);
  const progress = monotonicEntryPercent(
    shownPercentRef.current, detail);
  shownPercentRef.current = progress;
  const stallNote = loadingStallNote(loadElapsedMs, detail.pending);
  const loaded = isEntryReady(done);
  // V3.456 rotating loading tips: first tip stays; a long load
  // rotates every 6s to a different applicable tip, never repeating
  // one shown this opening. Stops the moment entry is ready.
  const shownTipIdsRef = useRef<string[]>([]);
  useEffect(() => {
    if (loaded) return;
    if (tip && !shownTipIdsRef.current.includes(tip.id)) {
      shownTipIdsRef.current.push(tip.id);
    }
    const t = window.setInterval(() => {
      const next = rotateLoadingTip(
        readKingdomSnapshot(), shownTipIdsRef.current, Math.random(),
      );
      if (next) {
        shownTipIdsRef.current.push(next.id);
        setTip(next);
      }
    }, LOADING_TIP_ROTATE_MS);
    return () => window.clearInterval(t);
    // tip intentionally read once per load phase, not a dependency:
    // rotation drives itself from shownTipIdsRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);
  const authFaceSettled = authResolved || (authFaceTimedOut && !user);
  // V3.2733: pending is a face state (buttons enable at the
  // 2500ms latch as before), not the step-close state.
  const authPending = onlineEnabled && !user && !authFaceSettled;
  // V3.254: signed-in entry waits for this user's cloud-save
  // check/download; failure/timeout is visible and entry continues
  // with the on-device kingdom — never trapped, never silently early.
  // V3.2549: door wait-cap proof is epoch-bound too —
  // A's old timeout must not reopen returning A's door
  // before the new arrival's own cap elapses.
  const [cloudWaitTimedOutFor, setCloudWaitTimedOutFor] =
    useState<TutorialEntryProof | null>(null);
  const rawCloudGate = entryCloudGateFor(user?.uid ?? null, entryCloudGate, entryEpoch);
  const cloudGate: EntryCloudGateState =
    rawCloudGate === 'pending' && user &&
      cloudWaitTimedOutFor?.uid === user.uid &&
      cloudWaitTimedOutFor?.epoch === entryEpoch
      ? 'timed-out'
      : rawCloudGate;
  const cloudGateBlocksEntry = cloudGate === 'pending';
  const cloudGateNote = entryCloudGateNoteAr(cloudGate);
  const cloudWaitTimerKey = entryCloudWaitTimerKey(
    user?.uid ?? null, entryEpoch, rawCloudGate);
  useEffect(() => {
    if (!cloudWaitTimerKey || !user) return;
    if (cloudWaitTimedOutFor?.uid === user.uid &&
        cloudWaitTimedOutFor?.epoch === entryEpoch) return;
    const uid = user.uid;
    const epoch = entryEpoch;
    const t = window.setTimeout(() =>
      setCloudWaitTimedOutFor((prev) =>
        applyEntryTimeoutProof(prev, uid, epoch,
          entryEpochRef.current)),
      ENTRY_CLOUD_WAIT_CAP_MS);
    return () => window.clearTimeout(t);
    // Key identity only: a fresh user object for the
    // same uid must not rearm the cap (V3.2553).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudWaitTimerKey]);
  // V3.2549: entry intent (story queue / start-play /
  // entering) belongs to the identity epoch that formed
  // it; a switch from outside this screen clears it, so
  // inherited intent cannot mint at the new epoch while
  // the new gate is still pending.
  useEffect(() => {
    setStoryQueue(null); setAwaitStartPlay(false); setEntering(false);
    setEnterAfterLore(false);
    setLeaving(false); setGone(false);
    window.clearTimeout(enterTimerRef.current);
    window.clearTimeout(goneTimerRef.current);
  }, [entryEpoch]);
  const cloudGateNoteEl = cloudGateNote ? (
    <p className="entry-cloud-gate-note mt-3 text-center text-sm font-bold leading-relaxed text-[#F5C04E]" role="status" aria-live="polite">
      {cloudGateNote}
    </p>
  ) : null;
  // V3.2551 (Instinct V3.2550): essential units can finish
  // at a real 64% while the cloud gate or account
  // classification still blocks entry — the percent used
  // to vanish with the loading branch. Keep the same
  // honest count visible through every real wait.
  const entryWaitProgressEl = (
    <div className="entry-wait-progress mt-3">
      <div className="flex items-end justify-between">
        <div className="text-sm font-bold text-[#FBF3DF]">
          {/* V3.2557: 100% counts boot units only; the
              cloud/account check may still block entry,
              so the title names what actually remains. */}
          {progress >= 100
            ? 'التحميل خلص — بنشوف حسابك…'
            : 'لسه بنجهّز دخولك…'}
        </div>
        <div className="tabular-nums-latin text-2xl font-extrabold text-[#F5C04E]">
          {progress}%
        </div>
      </div>
      <div
        className="mt-3 h-3 overflow-hidden rounded-full bg-black/40"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="تقدم التحميل"
      >
        <div
          className="entry-progress-fill relative h-full overflow-hidden rounded-full bg-gradient-to-l from-[#C9962E] to-[#F5C04E] transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        >
          <span className="absolute inset-0 animate-pulse bg-white/25" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-2 text-center text-xs font-bold text-[#FBF3DF]/70">
        أنجزنا {detail.doneUnits} من {detail.totalUnits} من شؤون الاستقبال
      </p>
    </div>
  );
  // V3.326: one honest entry view over the same progress detail,
  // level and cloud gate this screen already reads.
  const entryView = entryLoadingStoryStartView({
    doneUnits: detail.doneUnits,
    totalUnits: detail.totalUnits,
    failedUnits: detail.failedUnits,
    timedOutUnits: detail.timedOutUnits,
    pendingUnits: detail.pending.length,
    percent: progress,
    essentialReady: loaded,
    playerLevel,
    signedIn: !!user,
    authResolved,
    cloudGate,
    storySkipped,
  });

  // Lost-redirect detection (2026-12-05): once boot has fully settled
  // (the auth step included) and there is STILL no user, consume the
  // first-party redirect marker. A fresh marker here means the player
  // really did complete Google sign-in but the browser lost the result
  // on the way back (the SDK keeps its pending flag in per-tab session
  // storage — Android's redirect chain switches tabs) — say so honestly
  // and point at the popup retry instead of silently re-presenting the
  // sign-in panel as if nothing happened (the reported infinite loop).
  const redirectCheckedRef = useRef(false);
  useEffect(() => {
    // V3.2301: never consume the marker or cry lost while
    // the redirect result itself is still pending.
    if (!loaded || !done.auth || !redirectResultSettled ||
        user || redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;
    if (consumeRedirectSignInPending(10 * 60 * 1000)) {
      setRedirectLost(true);
    }
  }, [loaded, done.auth, redirectResultSettled, user]);

  // A user arriving by any path retires the notice.
  useEffect(() => {
    if (user) setRedirectLost(false);
  }, [user]);

  const seenLoreParts = (uid: string): LorePartId[] =>
    LORE_PART_ORDER.filter((part) => {
      if (part === 'ch1p1' && (loreDoneRef.current === uid || loreDoneFor === uid)) return true;
      try { return !!localStorage.getItem(loreSeenKey(uid, part)); } catch { return false; }
    });

  const doEnter = () => {
    if (cloudGateBlocksEntry) return;
    // Notify App: its `entered` flag gates heavyOverlayOpen, so
    // without this the world render stayed suspended on the 250ms
    // heartbeat forever (owner FPS/heaviness defect 2026-12-10).
    // V3.2552: a refused (stale-epoch) entry is a
    // complete no-op — never hide the new identity's door.
    if (onEntered?.(user?.uid ?? null, entryEpoch) === false)
      return;
    setLeaving(true);
    window.clearTimeout(goneTimerRef.current);
    goneTimerRef.current =
      window.setTimeout(() => setGone(true), 180);
  };

  const enterKingdom = () => {
    if (!loaded || leaving || entering || storyQueue || awaitStartPlay || cloudGateBlocksEntry) return;
    // Same-press feedback FIRST (Ahmed 2026-12-14): the button flips
    // to opposite colours with loading logo + welcome text, covering
    // the internal level check — never a dead button, never game UI.
    setEntering(true);
    setStorySkipped(false);
    const uid = user?.uid ?? null;
    window.clearTimeout(enterTimerRef.current);
    enterTimerRef.current = window.setTimeout(() => {
      setEntering(false);
      // Internal code checks the player level quickly and queues the
      // FULL story up to that level limit, in order — seen or not,
      // guest or signed in. Ahmed 2026-12-14: the story is a film
      // that starts on EVERY «دخول المملكة» press, every time, and
      // whoever wants to skip, skips — no same-entry exception.
      const due = lorePartsUpToLevel(playerLevelRef.current);
      if (due.length > 0) {
        setStoryReplay(!!uid
          && due.every((part) => seenLoreParts(uid).includes(part)));
        storyShownThisEntryRef.current = true;
        if (uid) setLoreRequestedFor(uid);
        setEnterAfterLore(true);
        setStoryQueue(due);
        setStoryIdx(0);
        return;
      }
      doEnter();
    }, ENTER_LEVEL_CHECK_MS);
  };

  const finishStoryPart = () => {
    if (!storyQueue) return;
    const part = storyQueue[storyIdx];
    if (user) {
      try { localStorage.setItem(loreSeenKey(user.uid, part), '1'); } catch { /* best effort */ }
    }
    if (storyIdx + 1 < storyQueue.length) {
      setStoryIdx(storyIdx + 1);
      return;
    }
    // Re-check with the latest level: a part that unlocked while the
    // story played (or whose level arrived late from the cloud) is
    // still due BEFORE «بدء اللعب» — never claim completeness early.
    const stillDue = user
      ? lorePartsDueUpToLevel(playerLevelRef.current, [...seenLoreParts(user.uid), part])
      : [];
    if (stillDue.length > 0) {
      setStoryQueue(stillDue);
      setStoryIdx(0);
      return;
    }
    // Story finished up to the level limit: «بدء اللعب» appears next
    // (when entry triggered the story); a story shown right after an
    // explicit login returns to naming/returning card instead.
    if (user) {
      loreDoneRef.current = user.uid;
      setLoreDoneFor(user.uid);
    }
    setLoreRequestedFor(null);
    setStorySkipped(false);
    setStoryReplay(false);
    setStoryQueue(null);
    setStoryIdx(0);
    if (enterAfterLore) {
      setEnterAfterLore(false);
      setAwaitStartPlay(true);
    }
  };

  const markLoreSeen = (parts: readonly LorePartId[]) => {
    if (!user) return;
    for (const part of parts) {
      try { localStorage.setItem(loreSeenKey(user.uid, part), '1'); } catch { /* best effort */ }
    }
  };

  // «تخطي» skips the WHOLE film (Ahmed 2026-12-14), not one part:
  // straight to «بدء اللعب» when entry triggered it. The next
  // «دخول المملكة» press plays the film again from the start.
  const skipStory = () => {
    if (!storyQueue) return;
    setStorySkipped(true);
    markLoreSeen(lorePartsUpToLevel(playerLevelRef.current));
    if (user) {
      loreDoneRef.current = user.uid;
      setLoreDoneFor(user.uid);
    }
    setLoreRequestedFor(null);
    setStoryReplay(false);
    setStoryQueue(null);
    setStoryIdx(0);
    if (enterAfterLore) {
      setEnterAfterLore(false);
      setAwaitStartPlay(true);
    }
  };

  // Chapter boxes (Ahmed 2026-12-14): jump between chapters of the
  // film, tied to the level limit — no chapter before Ch1P1, and
  // «الفصل التالي» can never go above the player's level.
  const goChapter = (dir: -1 | 1) => {
    if (!storyQueue) return;
    const current = storyQueue[storyIdx];
    const nav = loreChapterNav(playerLevelRef.current, current);
    const target = dir < 0 ? nav.prev : nav.next;
    if (!target) return;
    markLoreSeen([current]);
    const all = lorePartsUpToLevel(playerLevelRef.current);
    setStoryQueue(all);
    setStoryIdx(all.indexOf(target));
  };

  // Explicit login this entry (new player): story first, before any
  // game UI/naming — queue the full story up to the level limit.
  useEffect(() => {
    if (!loaded || !user || signedInUid !== user.uid || storyQueue || entering || awaitStartPlay || cloudGateBlocksEntry) return;
    if (loreDoneFor === user.uid) return;
    const due = lorePartsDueUpToLevel(playerLevel, seenLoreParts(user.uid));
    if (due.length > 0) {
      storyShownThisEntryRef.current = true;
      setStoryQueue(due);
      setStoryIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, user, signedInUid, playerLevel, cloudGateBlocksEntry]);

  // If the real level arrives while «بدء اللعب» waits, the newly due
  // part plays first — the start screen never hides an owed part.
  useEffect(() => {
    if (!awaitStartPlay || !user || storyQueue) return;
    const due = lorePartsDueUpToLevel(playerLevel, seenLoreParts(user.uid));
    if (due.length > 0) {
      setAwaitStartPlay(false);
      setEnterAfterLore(true);
      setStoryQueue(due);
      setStoryIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awaitStartPlay, user, playerLevel]);

  const handleGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    justSignedInUidRef.current = 'pending';
    try {
      const signed = await signInWithGoogle();
      if (signed) setSignedInUid(signed.uid);
      // The auth subscription flips `user`; App's own subscription
      // bootstraps the cloud session (download/register) in parallel.
    } catch (err) {
      justSignedInUidRef.current = null;
      setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutWorld();
      justSignedInUidRef.current = null;
      setSignedInUid(null);
      setLoreRequestedFor(null);
      setEnterAfterLore(false);
      setEntering(false);
      setStoryQueue(null);
      setStoryIdx(0);
      setAwaitStartPlay(false);
      setCloudWaitTimedOutFor(null);
      storyShownThisEntryRef.current = false;
      window.clearTimeout(enterTimerRef.current);
      setAccountKind('unknown');
    } catch (err) {
      setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));
    } finally {
      setAuthBusy(false);
    }
  };

  const submitIdentity = () => {
    const cleanKingdom = sanitizeDisplayText(
      kingdomName,
      DEFAULT_KINGDOM_NAME_AR,
      MAX_KINGDOM_NAME_LENGTH
    );
    const cleanRuler = sanitizeDisplayText(
      rulerName,
      DEFAULT_RULER_NAME_AR,
      MAX_RULER_NAME_LENGTH
    );
    // V3.2732: stamp the choosing account so App can never apply these
    // names to a different account after a switch. Storage unavailable
    // never blocks entry — names can be set later from the panel.
    writePendingIdentity(localStorage, user?.uid, cleanKingdom, cleanRuler);
    window.dispatchEvent(new Event('noor:identity-chosen'));
    enterKingdom();
  };

  if (gone) return null;

  const inputClass =
    'w-full rounded-xl border border-[#C9962E]/35 bg-black/30 px-4 py-3 text-base font-bold text-[#FBF3DF] outline-none transition placeholder:text-[#FBF3DF]/55 focus:border-[#F5C04E] focus:bg-black/40';

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-200 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #08231F 0%, #0E3A34 34%, #7A4E1D 72%, #C9962E 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="شاشة دخول نور الشعب"
    >
      {/* Dawn scene: rising sun, dunes, palace silhouette, banners */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] w-full"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="entry-sun-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F5C04E" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#F5C04E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="entry-sun">
          <circle cx="720" cy="330" r="190" fill="url(#entry-sun-glow)" />
          <circle cx="720" cy="330" r="74" fill="#FFDF8A" />
        </g>
        <path
          d="M0 250 Q 240 190 520 235 T 1040 225 T 1440 245 V420 H0 Z"
          fill="#8A6420"
          opacity="0.75"
        />
        <path
          d="M0 305 Q 300 255 640 295 T 1440 300 V420 H0 Z"
          fill="#5E4515"
          opacity="0.9"
        />
        {/* Palace silhouette on the near dune */}
        <g fill="#0A2A25">
          <rect x="596" y="252" width="248" height="66" rx="4" />
          <rect x="584" y="238" width="26" height="80" rx="3" />
          <rect x="830" y="238" width="26" height="80" rx="3" />
          <rect x="700" y="216" width="40" height="44" rx="3" />
          <path d="M720 186 a30 30 0 0 1 30 30 h-60 a30 30 0 0 1 30 -30z" />
          <rect x="717" y="160" width="6" height="28" />
          <circle cx="720" cy="156" r="5" fill="#C9962E" />
        </g>
        <path d="M0 348 Q 360 312 760 340 T 1440 344 V420 H0 Z" fill="#0A2A25" />
      </svg>
      {/* Banners */}
      <div className="entry-banner pointer-events-none absolute bottom-[31%] right-[16%] hidden sm:block" aria-hidden="true">
        <div className="h-28 w-1.5 rounded bg-[#0A2A25]" />
        <div className="entry-flag absolute right-1.5 top-1 h-8 w-12 bg-[#C9962E]" style={{ clipPath: 'polygon(0 0, 100% 18%, 82% 50%, 100% 82%, 0 100%)' }} />
      </div>
      <div className="entry-banner pointer-events-none absolute bottom-[31%] left-[16%] hidden sm:block" aria-hidden="true" style={{ animationDelay: '0.7s' }}>
        <div className="h-28 w-1.5 rounded bg-[#0A2A25]" />
        <div className="entry-flag absolute left-1.5 top-1 h-8 w-12 bg-[#C9962E]" style={{ clipPath: 'polygon(100% 0, 0 18%, 18% 50%, 0 82%, 100% 100%)', animationDelay: '0.7s' }} />
      </div>

      <div className="entry-shell entry-fade-up relative z-10 flex max-h-full w-full max-w-md flex-col items-center overflow-y-auto px-5 py-6">
        <div className="entry-brand text-center">
          <div className="entry-kicker mb-2 text-sm font-bold tracking-wide text-[#FFE9A8]/90">
            لعبة بناء وإدارة مملكة اقتصادية
          </div>
          <h1
            className="entry-title bg-gradient-to-b from-[#FFE9A8] via-[#F5C04E] to-[#C9962E] bg-clip-text text-6xl font-extrabold leading-tight text-transparent drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] sm:text-7xl"
          >
            نور الشعب
          </h1>
          <div className="entry-divider mt-3 flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#C9962E]" />
            <span className="block h-2 w-2 rotate-45 bg-[#C9962E]" />
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#C9962E]" />
          </div>
          <p className="entry-tagline mt-3 text-base font-semibold text-[#FBF3DF]/90">
            مملكة تُبنى بالعدل والعمل — وشعبٌ يختار حاكمه
          </p>
        </div>

        <div className="entry-card mt-7 w-full rounded-2xl border border-[#C9962E]/40 bg-[#0A2A25]/95 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
          {!loaded ? (
            <div className="entry-state-loading">
              <div className="flex items-end justify-between">
                <div className="text-sm font-bold text-[#FBF3DF]">
                  مملكتك تستيقظ لاستقبالك…
                </div>
                <div className="tabular-nums-latin text-2xl font-extrabold text-[#F5C04E]">
                  {progress}%
                </div>
              </div>
              <div
                className="mt-3 h-3 overflow-hidden rounded-full bg-black/40"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="تقدم التحميل"
              >
                <div
                  className="entry-progress-fill relative h-full overflow-hidden rounded-full bg-gradient-to-l from-[#C9962E] to-[#F5C04E] transition-[width] duration-200 ease-out"
                  style={{ width: `${progress}%` }}
                >
                  <span className="absolute inset-0 animate-pulse bg-white/25" aria-hidden="true" />
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {BOOT_STAGES.map((stage, stageIndex) => {
                  const stageDone = stage.steps.every((id) => done[id] && !timedOutSteps[id] && !failedSteps[id] && !(id === 'auth' && authTimedOut));
                  const isCurrent =
                    !stageDone &&
                    BOOT_STAGES.slice(0, stageIndex).every((s) =>
                      s.steps.every((id) => done[id]),
                    );
                  return (
                    <li
                      key={stage.id}
                      className={`flex items-center gap-2 text-sm font-semibold transition-all duration-500 ${
                        stageDone
                          ? 'text-[#FBF3DF]'
                          : isCurrent
                            ? 'scale-[1.02] text-[#FFE9A8]'
                            : 'text-[#FBF3DF]/65'
                      }`}
                    >
                      {stageDone ? (
                        <Check className="h-4 w-4 shrink-0 text-[#F5C04E]" />
                      ) : (
                        <span
                          className={`h-4 w-4 shrink-0 rounded-full border-2 border-[#C9962E]/60 ${
                            isCurrent ? 'animate-ping' : 'animate-pulse'
                          }`}
                        />
                      )}
                      {stage.label}
                      {stage.id === 'account' && stageDone && !onlineEnabled && (
                        <span className="text-xs text-[#FBF3DF]/50">(لا حساب في هذه النسخة)</span>
                      )}
                      {stage.id === 'account' && authTimedOut && !user && (
                        <span className="text-xs text-[#F5C04E]">(تعذر الاتصال — المتابعة على جهازك متاحة)</span>
                      )}
                      {stage.steps.some((id) => timedOutSteps[id]) && (
                        <span className="text-xs text-[#F5C04E]">
                          ({stage.steps.map((id) => STEP_TIMEOUT_NOTES[id]).find(Boolean)})
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-center text-xs font-bold text-[#FBF3DF]/70">
                أنجزنا {detail.doneUnits} من {detail.totalUnits} من شؤون الاستقبال
              </p>
              {detail.failedUnits > 0 && (
                <p className="mt-2 text-center text-xs font-bold leading-relaxed text-[#F5C04E]">
                  بعض شؤون الاستقبال تعثرت، والدخول متاح — مملكتك لن تنتظرها.
                </p>
              )}
              {stallNote && (
                <p className="mt-2 text-center text-xs font-bold leading-relaxed text-[#F5C04E]">{stallNote}</p>
              )}
              <p className="loading-tip mt-4 rounded-xl bg-black/25 px-4 py-3 text-center text-sm font-semibold leading-relaxed text-[#FFE9A8]">
                {tip?.text}
              </p>
              <div className="entry-refresh-bottom mt-5 border-t border-[#C9962E]/25 pt-1">
                <LoadingRefreshButton />
              </div>
            </div>
          ) : entering ? (
            <div className="entry-state-entering py-2 text-center" role="status" aria-live="polite">
              <button
                type="button"
                disabled
                aria-busy="true"
                className="entry-entering-btn flex w-full items-center justify-center gap-3 rounded-xl bg-[#0A2A25] px-4 py-4 text-lg font-extrabold text-[#F5C04E] shadow-lg ring-2 ring-[#F5C04E]/70"
              >
                <span className="relative flex h-9 w-9 items-center justify-center">
                  <Loader2 className="absolute h-9 w-9 animate-spin text-[#F5C04E]" aria-hidden="true" />
                  <Castle className="h-5 w-5 text-[#FFE9A8]" aria-hidden="true" />
                </span>
                {ENTERING_KINGDOM_TEXT}
              </button>
            </div>
          ) : storyQueue && storyQueue[storyIdx] ? (
            <LoreSlides
              key={storyQueue[storyIdx]}
              slides={LORE_PART_SLIDES[storyQueue[storyIdx]]}
              heading={LORE_PART_TITLES[storyQueue[storyIdx]]}
              lastLabel={storyIdx + 1 < storyQueue.length ? 'الجزء التالي' : 'إنهاء القصة'}
              onDone={finishStoryPart}
              replay={storyReplay}
              onSkip={skipStory}
              hasPrevChapter={!!loreChapterNav(playerLevel, storyQueue[storyIdx]).prev}
              hasNextChapter={!!loreChapterNav(playerLevel, storyQueue[storyIdx]).next}
              onPrevChapter={() => goChapter(-1)}
              onNextChapter={() => goChapter(1)}
            />
          ) : awaitStartPlay ? (
            <div className="entry-state-start-play py-2 text-center">
              <Castle className="mx-auto h-10 w-10 text-[#F5C04E]" aria-hidden="true" />
              <div className="mt-2 text-lg font-extrabold text-[#FBF3DF]">
                {storySkipped ? 'تخطيت القصة هذه المرة' : 'اكتملت القصة حتى مستواك'}
              </div>
              {loreMotivationText(playerLevel) && (
                <div className="entry-lore-motivation mt-2 text-base font-bold leading-relaxed text-[#FFE9A8]">
                  {loreMotivationText(playerLevel)}
                </div>
              )}
              <button
                type="button"
                onClick={() => { setAwaitStartPlay(false); doEnter(); }}
                className="mt-4 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5C04E] to-[#C9962E] px-4 py-4 text-lg font-extrabold text-[#2B2118] shadow-lg transition hover:brightness-110 active:bg-[#0A2A25] active:text-[#F5C04E]"
              >
                <Play className="h-6 w-6" />
                {START_PLAY_TEXT}
              </button>
            </div>
          ) : user && accountKind === 'unknown' ? (
            <div className="entry-state-classifying py-4 text-center">
              <div className="text-base font-bold text-[#FBF3DF]">
                جارٍ فتح حسابك…
              </div>
              {entryWaitProgressEl}
              <LoadingRefreshButton />
              {classifyStuck && (
                <>
                  <div className="entry-action-row">
                  <button
                    type="button"
                    onClick={enterKingdom}
                    disabled={cloudGateBlocksEntry}
                    className="mt-4 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5C04E] to-[#C9962E] px-4 py-3 text-base font-extrabold text-[#2B2118] shadow-lg transition hover:brightness-110 active:bg-[#0A2A25] active:from-[#0A2A25] active:to-[#0A2A25] active:text-[#F5C04E]"
                  >
                    <Play className="h-5 w-5" />
                    دخول المملكة الآن
                  </button>
                  <button
                    type="button"
                    data-no-fullscreen="true"
                    onClick={handleSignOut}
                    disabled={authBusy}
                    className="mt-2 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl border border-[#FBF3DF]/25 px-4 py-2.5 text-sm font-bold text-[#FBF3DF]/85 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    تسجيل الخروج والمتابعة كضيف — حفظ الجهاز فقط
                  </button>
                  </div>
                  {/* V3.2560: note below buttons — above them
                      it pushed entry button 28px (Instinct). */}
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-[#F5C04E]">
                    طال الانتظار — اتصال الحساب بطيء. ادخل الآن، أكمل لاحقًا.
                  </p>
                  {cloudGateNoteEl}
                  {authError && (
                    <div className="entry-auth-error mt-3 text-sm font-bold text-red-300" role="alert">
                      {authError}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : user && accountKind === 'new' ? (
            <div className="entry-state-naming">
              <div className="flex items-center justify-center gap-2 text-center text-lg font-extrabold text-[#FBF3DF]">
                <Castle className="h-5 w-5 shrink-0 text-[#F5C04E]" />
                حسابك جاهز — سمِّ مملكتك
              </div>
              <p className="mt-2 text-center text-sm font-semibold leading-relaxed text-[#FBF3DF]/75">
                الاسمان يراهما جيرانك — غيّرهما لاحقًا من «العالم المشترك».
              </p>
              <div className="entry-name-fields">
              <label className="mt-4 block text-right">
                <span className="mb-1.5 flex items-baseline justify-between text-sm font-bold text-[#FBF3DF]">
                  اسم المملكة
                  <span className="tabular-nums-latin text-xs text-[#FBF3DF]/50">
                    {lettersCountAr(kingdomName.length)} من {lettersObjectCountAr(MAX_KINGDOM_NAME_LENGTH)}
                  </span>
                </span>
                <input
                  className={inputClass}
                  value={kingdomName}
                  maxLength={MAX_KINGDOM_NAME_LENGTH}
                  onChange={(e) => setKingdomName(e.target.value)}
                  placeholder={DEFAULT_KINGDOM_NAME_AR}
                  autoComplete="off"
                />
              </label>
              <label className="mt-3 block text-right">
                <span className="mb-1.5 flex items-baseline justify-between text-sm font-bold text-[#FBF3DF]">
                  اسم الحاكم
                  <span className="tabular-nums-latin text-xs text-[#FBF3DF]/50">
                    {lettersCountAr(rulerName.length)} من {lettersObjectCountAr(MAX_RULER_NAME_LENGTH)}
                  </span>
                </span>
                <input
                  className={inputClass}
                  value={rulerName}
                  maxLength={MAX_RULER_NAME_LENGTH}
                  onChange={(e) => setRulerName(e.target.value)}
                  placeholder={DEFAULT_RULER_NAME_AR}
                  autoComplete="off"
                />
              </label>
              </div>
              {(cloudGateBlocksEntry || progress < 100) && entryWaitProgressEl}
              {cloudGateNoteEl}
              <div className="entry-action-row">
              <button
                type="button"
                onClick={submitIdentity}
                disabled={cloudGateBlocksEntry}
                className="mt-5 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5C04E] to-[#C9962E] px-4 py-3 text-base font-extrabold text-[#2B2118] shadow-lg transition hover:brightness-110 active:bg-[#0A2A25] active:from-[#0A2A25] active:to-[#0A2A25] active:text-[#F5C04E]"
              >
                <Castle className="h-5 w-5" />
                تأسيس المملكة — دخول
              </button>
              <button
                type="button"
                onClick={enterKingdom}
                disabled={cloudGateBlocksEntry}
                className="mt-2 w-full min-h-11 px-4 py-2 text-center text-sm font-bold text-[#FBF3DF]/65 underline decoration-[#FBF3DF]/30 underline-offset-4 transition hover:text-[#FBF3DF] disabled:opacity-50"
              >
                تخطَّ — بالأسماء الجاهزة
              </button>
              </div>
              {authError && (
                <div className="entry-auth-error mt-3 text-center text-sm font-bold text-red-300" role="alert">{authError}</div>
              )}
            </div>
          ) : user ? (
            <div className="entry-state-returning text-center">
              <div className="flex items-center justify-center gap-2 text-lg font-extrabold text-[#FBF3DF]">
                <UserRound className="h-5 w-5 text-[#F5C04E]" />
                أهلاً بعودتك{user.displayName ? `، ${user.displayName}` : ''}
              </div>
              {user.email && (
                <div className="mt-1 text-sm font-semibold text-[#FBF3DF]/60" dir="ltr">
                  {user.email}
                </div>
              )}
              <p className="mt-2 text-sm font-semibold text-[#FBF3DF]/75">
                مملكتك محفوظة في حسابك، وتُفتح على جهاز آخر.
              </p>
              {(cloudGateBlocksEntry || progress < 100) && entryWaitProgressEl}
              {cloudGateNoteEl}
              <div className="entry-action-row">
              <button
                type="button"
                onClick={enterKingdom}
                disabled={cloudGateBlocksEntry}
                className="mt-4 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5C04E] to-[#C9962E] px-4 py-3 text-base font-extrabold text-[#2B2118] shadow-lg transition hover:brightness-110 active:bg-[#0A2A25] active:from-[#0A2A25] active:to-[#0A2A25] active:text-[#F5C04E] disabled:opacity-50"
              >
                <Play className="h-5 w-5" />
                دخول المملكة
              </button>
              <button
                type="button"
                data-no-fullscreen="true"
                onClick={handleSignOut}
                disabled={authBusy}
                className="mt-2 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl border border-[#FBF3DF]/25 px-4 py-2.5 text-sm font-bold text-[#FBF3DF]/85 transition hover:bg-white/5 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                تسجيل الخروج
              </button>
              </div>
              {authError && (
                <div className="entry-auth-error mt-3 text-sm font-bold text-red-300" role="alert">{authError}</div>
              )}
            </div>
          ) : (
            <div className="entry-state-welcome">
              <div className="text-center text-xl font-extrabold text-[#FBF3DF]">
                {authResolved ? 'أهلاً بك في نور الشعب' : authFaceSettled ? 'الاتصال بطيء' : 'بنجهّز دخولك…'}
              </div>
              <p className="entry-welcome-copy mt-2 text-center text-sm font-semibold leading-relaxed text-[#FBF3DF]/80">
                {authResolved
                  ? 'شعب يعمل ويأكل ويرضى ويغضب — قرارك يغيّر مصيرها.'
                  : authFaceSettled
                    ? 'تقدر تدخل كضيف أو تسجّل دخولك.'
                    : 'بنتأكد إن كان عندك حساب.'}
              </p>
              {/* V3.2562: list always rendered (invisible
                  pre-auth) — appearing on auth resolve grew
                  the centred card and pushed the entry
                  button 28.6px down (Instinct V3.2560). */}
              <ul aria-hidden={!authFaceSettled} className={`entry-feature-list mt-4 space-y-2.5 ${authFaceSettled ? '' : 'invisible'}`}>
                <li className="flex items-center gap-2.5 text-sm font-bold text-[#FBF3DF]/90">
                  <Castle className="h-5 w-5 shrink-0 text-[#F5C04E]" />
                  مملكة تبنيها بيتاً بيتاً ومزرعةً مزرعة
                </li>
                <li className="flex items-center gap-2.5 text-sm font-bold text-[#FBF3DF]/90">
                  <Users className="h-5 w-5 shrink-0 text-[#F5C04E]" />
                  عالم مشترك — جيرانك ملوك حقيقيون
                </li>
                <li className="flex items-center gap-2.5 text-sm font-bold text-[#FBF3DF]/90">
                  <Save className="h-5 w-5 shrink-0 text-[#F5C04E]" />
                  حفظ تلقائي في حسابك، يفتح على جهاز آخر
                </li>
              </ul>
              {/* V3.2574: essential units can finish at a
                  partial percent — keep the count visible
                  here too until loading truly completes. */}
              {progress < 100 && entryWaitProgressEl}
              {onlineEnabled ? (
                <>
                  {redirectLost && (
                    <div className="entry-redirect-warning mt-4 rounded-xl border border-[#F5C04E]/50 bg-[#F5C04E]/10 px-4 py-3 text-center text-sm font-bold leading-relaxed text-[#FFE9A8]">
                      الدخول ما كمّلش. اضغط «تسجيل الدخول» مرة كمان.
                    </div>
                  )}
                  {/* V3.2562: note slot reserved — its
                      removal on auth resolve shifted the
                      entry button with the list above. */}
                  <div className="entry-auth-note-slot mt-4 min-h-5 text-center text-sm font-bold text-[#F5C04E]">
                    {authPending
                      ? 'تقدر تدخل كضيف — حفظ الجهاز فقط.'
                      : authFaceTimedOut && !authResolved && !user
                        ? 'الاتصال بطيء — ادخل كضيف أو سجّل دخولك.'
                        : ''}
                  </div>
                  <div className="entry-welcome-actions">
                  <button
                    type="button"
                    data-no-fullscreen="true"
                    onClick={handleGoogle}
                    disabled={authBusy || authPending}
                    className="mt-5 flex w-full min-h-11 items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-base font-extrabold text-[#2B2118] shadow-lg transition hover:bg-[#FBF3DF] disabled:opacity-60"
                  >
                    <GoogleMark />
                    {authBusy ? 'جارٍ فتح نافذة Google…' : 'إنشاء حساب جديد'}
                  </button>
                  <button
                    type="button"
                    data-no-fullscreen="true"
                    onClick={handleGoogle}
                    disabled={authBusy || authPending}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[#C9962E]/60 px-4 py-3 text-base font-extrabold text-[#F5C04E] transition hover:bg-[#C9962E]/10 disabled:opacity-60"
                  >
                    <LogIn className="h-5 w-5" />
                    عندي حساب — تسجيل الدخول
                  </button>
                  <p className="entry-google-note mt-2.5 text-center text-xs font-semibold leading-relaxed text-[#FBF3DF]/55">
                    الدخول بـ Google ينشئ حسابك — بلا كلمة مرور.
                  </p>
                  <button
                    type="button"
                    onClick={enterKingdom}
                    className="mt-2 w-full min-h-11 px-4 py-2 text-center text-sm font-bold text-[#FBF3DF]/65 underline decoration-[#FBF3DF]/30 underline-offset-4 transition hover:text-[#FBF3DF]"
                  >
                    اللعب كضيف — الحفظ على هذا الجهاز فقط
                  </button>
                  </div>
                  {authError && (
                    <div className="entry-auth-error mt-3 text-center text-sm font-bold text-red-300" role="alert">{authError}</div>
                  )}
                </>
              ) : (
                <>
                  <p className="mt-3 text-center text-sm font-semibold leading-relaxed text-[#FBF3DF]/75">
                    هذه النسخة على جهازك بالكامل — مملكتك محفوظة هنا.
                  </p>
                  <button
                    type="button"
                    onClick={enterKingdom}
                    className="mt-4 flex w-full min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F5C04E] to-[#C9962E] px-4 py-3 text-base font-extrabold text-[#2B2118] shadow-lg transition hover:brightness-110 active:bg-[#0A2A25] active:from-[#0A2A25] active:to-[#0A2A25] active:text-[#F5C04E]"
                  >
                    <Play className="h-5 w-5" />
                    ابدأ اللعب
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {!entering && !storyQueue && (
          <button
            type="button"
            onClick={enterKingdom}
            disabled={!loaded || cloudGateBlocksEntry}
            className="entry-loading-story-start mt-4 w-full min-h-11 rounded-2xl border border-[#C9962E]/30 bg-[#0A2A25]/90 p-4 text-center shadow-[0_12px_36px_rgba(0,0,0,0.4)] transition hover:border-[#C9962E]/70 disabled:opacity-70"
          >
            <div className="text-sm font-extrabold text-[#FFE9A8]">
              {entryView.titleAr}
            </div>
            <ul className="mt-2 space-y-1.5">
              {entryView.linesAr.map((line) => (
                <li
                  key={line}
                  className="text-xs font-semibold leading-relaxed text-[#FBF3DF]/85"
                >
                  {line}
                </li>
              ))}
            </ul>
          </button>
        )}

        <div className="entry-footer mt-4 text-center text-xs font-semibold text-[#FBF3DF]/55">
          مملكتك تستعد لاستقبالك كما يليق بملكها.
        </div>
      </div>
      {/* Owner 2026-12-10 09:30: published build identifiable before
          entering — small stamp pinned to the loading/entry bottom.
          V3.723 (Instinct live V3.719): centered stamp printed over
          the story footer sentence, both unreadable — pin it to the
          bottom corner like the in-game stamp and hide it while
          the story is showing. */}
      {!storyQueue && (
        <div
          className="entry-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold leading-[19px] text-[#FBF3DF]/75"
          dir="ltr"
        >
          إصدار {GAME_VERSION}
        </div>
      )}
    </div>
  );
}
