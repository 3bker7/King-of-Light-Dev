/**
 * V3.15 — one-tap refresh for every loading screen (owner order).
 * Cause of the previous defect: the refresh affordance only appeared
 * late (boot watchdog) / was absent on React loading states, and the
 * first tap could be spent by the first-tap-fullscreen handler, so the
 * player had to tap twice. Fix: a shared, moderate-size button present
 * from the first moment on every loading surface, excluded from
 * fullscreen capture (data-no-fullscreen), whose FIRST click reloads
 * immediately (cache-busted). Prevention: tests/v315-refresh-button-test.ts
 * pins the exact owner text, presence, size and one-tap wiring.
 */
export const REFRESH_HINT_AR =
  'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';
export const REFRESH_LABEL_AR = 'ريفريش';

let refreshGuard = false;

/** Reload once, immediately, cache-busted. Returns false if a refresh
 *  is already in flight (repeat taps are ignored, never required). */
export function refreshNow(
  loc: { href: string; replace: (url: string) => void } =
    typeof window !== 'undefined' ? window.location : (undefined as never),
): boolean {
  if (refreshGuard || !loc) return false;
  refreshGuard = true;
  const u = new URL(loc.href);
  u.searchParams.set('refresh', String(Date.now()));
  loc.replace(u.toString());
  return true;
}
