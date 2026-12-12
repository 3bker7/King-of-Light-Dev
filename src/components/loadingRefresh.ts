/**
 * One-tap refresh for every loading screen (owner order).
 *
 * V3.86 (owner: refresh must not hang, no artificial hold): the old
 * path waited a fixed hold after two animation frames before
 * reloading, and its guard never reset — if a frame never fired
 * (frozen/heavy page) or the reload was blocked, every later tap was
 * dead. Now: the caller paints the dark spinner on press, reload
 * fires on the second painted frame OR a short fallback timer,
 * whichever comes first; a throwing reload resets the guard at once;
 * and if the page is still alive after the guard window the guard
 * resets so the king can tap again. Single press still holds while
 * a reload is genuinely in flight. Plain location.reload() stays:
 * entry HTML is must-revalidate and assets are content-hashed, so
 * reload is cache-warm yet fresh.
 * Prevention: tests/v386-entry-honest-fast-test.ts.
 */
export const REFRESH_HINT_AR =
  'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';
export const REFRESH_LABEL_AR = 'ريفريش';

/** Max wait for the painted-frame path before reloading anyway. */
export const REFRESH_FALLBACK_MS = 120;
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

/** Reload once, fast. Returns false if a reload is already in flight. */
export function refreshNow(
  loc: { reload: () => void } =
    typeof window !== 'undefined' ? window.location : (undefined as never),
  scheduler: RefreshScheduler = defaultScheduler(),
): boolean {
  if (refreshGuard || !loc) return false;
  refreshGuard = true;
  let fired = false;
  let fallback: unknown;
  const go = () => {
    if (fired) return;
    fired = true;
    if (fallback !== undefined) scheduler.clearTimeout(fallback);
    try {
      loc.reload();
    } catch {
      // Blocked reload must never wedge the button.
      refreshGuard = false;
      return;
    }
    // Page still here after the window => navigation never happened.
    scheduler.setTimeout(() => { refreshGuard = false; }, REFRESH_GUARD_RESET_MS);
  };
  // Painted spinner first (double frame), fallback caps the wait.
  scheduler.raf(() => scheduler.raf(go));
  fallback = scheduler.setTimeout(go, REFRESH_FALLBACK_MS);
  return true;
}
