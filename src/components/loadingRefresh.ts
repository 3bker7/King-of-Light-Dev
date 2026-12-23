/**
 * One-tap refresh for every loading screen (owner order).
 *
 * V3.217 (owner: refresh button is slow, make it happen in the same
 * second): reload now fires SYNCHRONOUSLY inside the press handler —
 * no double animation frame, no fallback timer. On a heavy loading
 * screen the main thread is busy, so waiting for painted frames or
 * a 120ms timer could stretch to seconds before the reload even
 * started; the press event itself is the fastest signal there is.
 * The caller still paints the dark spinner on press first (cheap DOM
 * mutation, same handler), then reload starts in that same tick.
 * A throwing reload resets the guard at once; if the page is still
 * alive after the guard window the guard resets so the king can tap
 * again. Single press holds while a reload is genuinely in flight.
 * Plain location.reload() stays: entry HTML is must-revalidate and
 * assets are content-hashed, so reload is cache-warm yet fresh.
 * Prevention: tests/v3217-refresh-instant-test.ts.
 */
export const REFRESH_HINT_AR =
  'طال أكثر من 30 ثانية؟ اضغط تحديث للدخول.';
export const REFRESH_LABEL_AR = 'تحديث';

/**
 * V3.2394: the hint claims 30 seconds passed, so it only appears
 * after 30 real seconds from navigation (Instinct live: it showed
 * at 1.377s / 0%). The refresh BUTTON stays immediate from the
 * first second (owner V3.15) — only the sentence is deferred.
 * Elapsed is performance.now() based, so a screen mounting after
 * a slow boot shows the hint at once instead of restarting.
 * Prevention: tests/v32394-refresh-hint-thirty-seconds-test.ts.
 */
export const REFRESH_HINT_DELAY_MS = 30000;

export function refreshHintDelayRemainingMs(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return REFRESH_HINT_DELAY_MS;
  }
  return Math.max(0, REFRESH_HINT_DELAY_MS - elapsedMs);
}

/** V3.217: zero wait — reload starts in the press tick itself. */
export const REFRESH_FALLBACK_MS = 0;
/** If the page survived this long, the reload did not happen: re-arm. */
export const REFRESH_GUARD_RESET_MS = 3000;

export interface RefreshScheduler {
  raf: (fn: () => void) => unknown;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
}

const defaultScheduler = (): RefreshScheduler => ({
  raf: typeof requestAnimationFrame === 'function'
    ? (fn) => requestAnimationFrame(fn)
    : (fn) => setTimeout(fn, 0),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
});

let refreshGuard = false;

export function resetRefreshGuard(): void {
  refreshGuard = false;
}

/**
 * Reload once, in the same tick as the press. Returns false if a
 * reload is already in flight or the reload itself was blocked
 * (V3.326: a throwing reload restores the button at once instead
 * of leaving it dark until the guard window). The scheduler is
 * only used for the guard re-arm timer, never to delay the reload.
 */
export function refreshNow(
  loc: { reload: () => void } =
    typeof window !== 'undefined' ? window.location : (undefined as never),
  scheduler: RefreshScheduler = defaultScheduler(),
): boolean {
  if (refreshGuard || !loc) return false;
  refreshGuard = true;
  try {
    loc.reload();
  } catch {
    // Blocked reload must never wedge the button.
    refreshGuard = false;
    return false;
  }
  // Page still here after the window => navigation never happened.
  scheduler.setTimeout(() => { refreshGuard = false; }, REFRESH_GUARD_RESET_MS);
  return true;
}
