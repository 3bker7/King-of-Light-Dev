// Noor Al-Shaab — IN-APP UPDATE GUARD.
//
// Defect (owner, 2026-12-06): leave the game >1h, return, and the OLD
// build is on screen; a manual refresh fixes it. The server half is
// already correct — the entry HTML is served `Cache-Control: public,
// max-age=0, must-revalidate` and every asset is content-hashed. The
// stale copy lives in the suspended TAB: Brave Android restores the
// tab snapshot and the running old JS never revalidates, because no
// navigation ever happens. This module is the in-app half: it compares
// the RUNNING build's stamp against the LIVE entry HTML's stamp and
// reloads the page only on a confirmed change.
//
// BUILD STAMP: the hashed entry filename IS the stamp (e.g.
// `index-KE-EgUhB.js`). The running app reads its own stamp from
// `import.meta.url` of this module — Vite bundles this module into the
// entry chunk, so that URL is the entry chunk's own URL. The live
// stamp is extracted from a `cache: 'no-store'` fetch of the entry
// HTML (`/`). No new server endpoint, no Firestore, no build-config
// change. In dev (unhashed `/src/...` entry) extraction yields null
// and the guard is inert.
//
// SAVE SAFETY: a reload must not lose the kingdom. The periodic save
// is idle-deferred and throttled, so the latest change can still be
// memory-only when a new build is confirmed — this guard therefore
// forces a synchronous save flush immediately before reloading, and
// a failed flush blocks the reload (the update stays pending and is
// retried on the next check) instead of discarding the change.
//
// COST: one no-store fetch of the entry HTML per check — only the
// first check at startOnce and return from a long hide (V3.2714
// cancelled the 60s periodic fetch; it only recorded a pending
// stamp nobody read). Hashed assets are immutable-cached, so the
// reload itself downloads only files whose hash changed.
//
// LOOP SAFETY: after a reload the new build's stamp equals the live
// stamp, so no second reload fires. Belt-and-braces: the installer
// records the stamp it reloaded for in sessionStorage and never
// reloads for that same target stamp twice in one tab session.

/** Plain owner-facing version (2026-12-10: «خلي الاصدار برقم عادي زي V1.1»).
 *  Bundle stamp stays internal for the update guard only. */
export const GAME_VERSION = 'V3.2727';

/** Hidden longer than this before a visibility-return check runs. */
export const UPDATE_GUARD_HIDDEN_THRESHOLD_MS = 5 * 60_000;
/**
 * V3.2713: if neither world-ready nor world-error ever fires, the
 * guard starts anyway after this long (aligned with the boot
 * watchdog) so a broken world cannot disable update checks forever.
 */
export const UPDATE_GUARD_START_FALLBACK_MS = 30_000;
/**
 * V3.2715: bound one live-entry fetch (headers + body). Without it a
 * hung GET / kept the guard's inFlight=true forever and every later
 * check — including the long-hide stale-tab reload — failed without
 * fetching. 8s is far above measured entry fetches (~0.3–0.5s)
 * yet frees the guard to retry on the next long-hide return.
 */
export const UPDATE_GUARD_FETCH_TIMEOUT_MS = 8_000;

const ENTRY_ASSET_RE = /\/assets\/([A-Za-z0-9._-]+-[A-Za-z0-9_-]{6,}\.js)/;

/**
 * Extract the hashed entry-asset filename (the build stamp) from
 * entry HTML text or from a module/script URL. Returns null when no
 * hashed asset is present (dev mode, garbage, unparseable).
 */
export function extractEntryStamp(text: string): string | null {
  if (!text) return null;
  const m = ENTRY_ASSET_RE.exec(text);
  return m ? m[1] : null;
}

export interface UpdateGuardDeps {
  /** Stamp of the build currently running; null disables the guard. */
  runningStamp: string | null;
  /** Fetch the live entry stamp; null on any failure/unparseable. */
  fetchLiveStamp: () => Promise<string | null>;
  /** Perform the page reload. */
  reload: () => void;
  /**
   * Force the latest state to storage before reloading. Returning
   * false (or throwing) blocks the reload: the update stays pending
   * and the flush is retried on the next check.
   */
  flushBeforeReload?: () => boolean;
  /** True while a placement/modal action is in progress. */
  isBusy: () => boolean;
  /** Clock, injected for the headless probe. */
  now: () => number;
  /** Optional cross-reload loop guard (sessionStorage in the app). */
  hasReloadedFor?: (stamp: string) => boolean;
  markReloadedFor?: (stamp: string) => void;
}

export type UpdateGuardCheckResult =
  | 'same'
  | 'reloaded'
  | 'deferred'
  | 'failed'
  | 'disabled';

export interface UpdateGuard {
  /**
   * V3.408 (Instinct session 2026-12-16): the page reloaded itself
   * to the entry screen mid-play at 8:44, 8:54 and 8:57 — every
   * deploy landed while he played, and the 60s periodic check
   * reloaded on the spot. A deploy must never interrupt play:
   * the start check only RECORDS a pending update; the reload
   * happens on return from a long hide (the original stale-tab
   * defect), or not at all in this session.
   */
  check: (allowReload?: boolean) => Promise<UpdateGuardCheckResult>;
  onHidden: () => void;
  onVisible: () => Promise<UpdateGuardCheckResult | null>;
  hasPendingUpdate: () => boolean;
}

export function createUpdateGuard(deps: UpdateGuardDeps): UpdateGuard {
  let inFlight = false;
  let reloaded = false;
  let pendingStamp: string | null = null;
  let hiddenAt: number | null = null;

  async function check(allowReload = false): Promise<UpdateGuardCheckResult> {
    if (reloaded) return 'reloaded';
    if (!deps.runningStamp) return 'disabled';
    if (inFlight) return 'failed';
    inFlight = true;
    try {
      let live: string | null;
      try {
        live = await deps.fetchLiveStamp();
      } catch {
        return 'failed'; // offline etc. — do nothing, retry next cycle
      }
      if (!live) return 'failed';
      if (live === deps.runningStamp) {
        pendingStamp = null;
        return 'same';
      }
      // Confirmed build change.
      pendingStamp = live;
      if (deps.hasReloadedFor?.(live)) {
        // Already reloaded for this exact target once in this tab
        // session and the running stamp STILL differs — reloading
        // again would loop. Stay put; the next real deploy (a new
        // stamp) will clear this.
        return 'deferred';
      }
      if (!allowReload) return 'deferred'; // mid-play: never interrupt
      if (deps.isBusy()) return 'deferred';
      if (deps.flushBeforeReload) {
        let flushed = false;
        try {
          flushed = deps.flushBeforeReload();
        } catch {
          flushed = false;
        }
        // Never reload over an unsaved change: stay pending and
        // retry the flush on the next check.
        if (!flushed) return 'deferred';
      }
      pendingStamp = null;
      reloaded = true;
      deps.markReloadedFor?.(live);
      deps.reload();
      return 'reloaded';
    } finally {
      inFlight = false;
    }
  }

  return {
    check,
    onHidden() {
      hiddenAt = deps.now();
    },
    async onVisible() {
      const wasHiddenAt = hiddenAt;
      hiddenAt = null;
      if (wasHiddenAt === null) return null;
      const hiddenFor = deps.now() - wasHiddenAt;
      // Only a long absence earns the reload (stale-tab defect);
      // a short hide returns to the same session untouched, even
      // with an update pending.
      if (hiddenFor >= UPDATE_GUARD_HIDDEN_THRESHOLD_MS) {
        return check(true);
      }
      return null;
    },
    hasPendingUpdate() {
      return pendingStamp !== null;
    },
  };
}

// ---------- App-wide busy flag (entered play / placement / modal) ----------

let appBusy = false;

/**
 * Called by App whenever entered/placement/modal state changes.
 * V3.1066: `entered` is part of busy, so no automatic reload can
 * fire while the king is playing; only the entry screen (not yet
 * entered) still earns the long-hide stale-tab reload.
 */
export function setUpdateGuardBusy(busy: boolean): void {
  appBusy = busy;
}

export function isUpdateGuardBusy(): boolean {
  return appBusy;
}

// ---------- Browser installer (wired once at App boot) ----------

let installed = false;

/** Stamp of the bundle this tab is actually running (UI proof). */
export function getRunningBuildStamp(): string | null {
  // This module is bundled into the entry chunk, so import.meta.url
  // is the entry chunk's own hashed URL in production builds.
  const fromModule = extractEntryStamp(import.meta.url);
  if (fromModule) return fromModule;
  if (typeof document !== 'undefined') {
    const script = document.querySelector<HTMLScriptElement>(
      'script[type="module"][src]',
    );
    if (script) return extractEntryStamp(script.src);
  }
  return null;
}

export async function fetchLiveEntryStamp(
  timeoutMs: number = UPDATE_GUARD_FETCH_TIMEOUT_MS,
  onFetchStart?: () => void,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // V3.2720: stamp the actual GET start, immediately before the
    // fetch invocation — not before the start event/check, where a
    // slow listener inflated the gap and a disabled guard claimed
    // a GET that never happened.
    onFetchStart?.();
    const res = await fetch('/', {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return extractEntryStamp(await res.text());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const RELOADED_FOR_KEY = 'kol-update-guard-reloaded-for';

export function installUpdateGuard(
  flushBeforeReload?: () => boolean
): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  // V3.2720: the pending start detail awaiting its actual GET
  // stamp; consumed by the first fetch, cleared after the first
  // check's synchronous portion either way so a later long-hide
  // GET can never move getStartMs.
  let pendingStartDetail: { getStartMs: number | null } | null = null;
  const guard = createUpdateGuard({
    runningStamp: getRunningBuildStamp(),
    fetchLiveStamp: () =>
      fetchLiveEntryStamp(undefined, () => {
        if (pendingStartDetail && pendingStartDetail.getStartMs === null) {
          pendingStartDetail.getStartMs = performance.now();
        }
        pendingStartDetail = null;
      }),
    reload: () => window.location.reload(),
    flushBeforeReload,
    isBusy: isUpdateGuardBusy,
    now: () => Date.now(),
    hasReloadedFor: (stamp) => {
      try {
        return window.sessionStorage.getItem(RELOADED_FOR_KEY) === stamp;
      } catch {
        return false;
      }
    },
    markReloadedFor: (stamp) => {
      try {
        window.sessionStorage.setItem(RELOADED_FOR_KEY, stamp);
      } catch {
        // sessionStorage unavailable — in-page `reloaded` flag still
        // prevents a same-page loop.
      }
    },
  });
  // V3.408: never reload mid-play (Instinct: three forced reloads
  // to the entry screen in one session, one per deploy). The reload
  // waits for return from a long hide.
  // V3.2714: the 60s periodic check is cancelled. It only recorded
  // pendingStamp, which has no production consumer, while costing a
  // full no-store GET / (~5.1KB) every minute. Exactly two checks
  // remain: the first at startOnce, and return from a long hide.
  // V3.2709: the FIRST check no longer fires at App mount — its
  // no-store GET / competed with the entry gate (Resource Timing
  // V3.2706: full root fetch during boot, beside the trusted-time
  // HEAD). It waits for the world's first frame.
  // V3.2713: that deferral is now a single startOnce gate for the
  // WHOLE guard. Before start there is no interval (its first tick
  // used to compete with a >60s entry), and a long-hide return
  // before start only records pendingLongHide instead of fetching,
  // flushing or reloading pre-entry; the first check at start
  // consumes it with allowReload so the stale-tab fix is not lost.
  // Start sources: world-ready, world-error, either flag already
  // set, or the 30s fallback if the world never signals.
  // V3.2717 diagnostic only: Instinct measured the first guard GET /
  // at 2459ms while worldReady was 3765ms, and nothing named WHY
  // startOnce fired that early. Exactly one 'update-guard-start'
  // event (mirrored on window.__noorUpdateGuardStart) names the
  // actual call source with monotonic performance.now stamps (the
  // Boot Timing clock); both flags set is an explicit flagConflict,
  // never silently resolved. Zero behaviour change: same GET
  // timing, 8s timeout, 30s fallback, no polling, same
  // visibilitychange / pendingLongHide / reload law.
  let started = false;
  let pendingLongHide = false;
  let hiddenAt: number | null = null;
  let fallbackTimer: number | null = null;

  const startOnce = (
    reason:
      | 'world-ready'
      | 'world-error'
      | 'ready-flag'
      | 'error-flag'
      | 'fallback',
    flagConflict = false,
  ) => {
    if (started) return;
    started = true;
    const detail = {
      reason,
      startReasonMs: performance.now(),
      getStartMs: null as number | null,
      flagConflict,
    };
    window.removeEventListener('noor:world-ready', onWorldReady);
    window.removeEventListener('noor:world-error', onWorldError);
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    const allowReload = pendingLongHide;
    pendingLongHide = false;
    (window as Window & { __noorUpdateGuardStart?: typeof detail })
      .__noorUpdateGuardStart = detail;
    // V3.2720: run the first check first — its synchronous portion
    // reaches fetch('/') and stamps getStartMs via onFetchStart, or
    // returns disabled with no GET and getStartMs stays null. Only
    // then dispatch, so listeners see the final honest stamp and a
    // slow listener cannot inflate the stamp->fetch gap.
    pendingStartDetail = detail;
    void guard.check(allowReload);
    pendingStartDetail = null;
    try {
      window.dispatchEvent(
        new CustomEvent('update-guard-start', { detail }),
      );
    } catch {
      // Diagnostic only: a throwing listener must never block the
      // guard's first check.
    }
  };
  const onWorldReady = () => startOnce('world-ready');
  const onWorldError = () => startOnce('world-error');

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (started) guard.onHidden();
      else hiddenAt = Date.now();
    } else if (document.visibilityState === 'visible') {
      if (started) {
        void guard.onVisible();
      } else if (hiddenAt !== null) {
        if (Date.now() - hiddenAt >= UPDATE_GUARD_HIDDEN_THRESHOLD_MS) {
          pendingLongHide = true;
        }
        hiddenAt = null;
      }
    }
  });

  const w = window as Window & {
    __noorWorldReady?: boolean;
    __noorWorldError?: boolean;
  };
  if (w.__noorWorldReady || w.__noorWorldError) {
    startOnce(
      w.__noorWorldReady ? 'ready-flag' : 'error-flag',
      Boolean(w.__noorWorldReady && w.__noorWorldError),
    );
  } else {
    window.addEventListener('noor:world-ready', onWorldReady, { once: true });
    window.addEventListener('noor:world-error', onWorldError, { once: true });
    fallbackTimer = window.setTimeout(
      () => startOnce('fallback'),
      UPDATE_GUARD_START_FALLBACK_MS,
    );
  }
}
