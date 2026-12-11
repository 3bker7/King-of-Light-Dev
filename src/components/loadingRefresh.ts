/**
 * V3.15 — one-tap refresh for every loading screen (owner order).
 * V3.28 — owner: refresh took ~4s before any visible action. Cause:
 * state was set AFTER refreshNow() started navigation, so the spin
 * never painted, and the cache-bust query forced a cold navigation.
 * Fix: caller animates on pointerdown first; reload fires after one
 * painted frame (double rAF) and uses plain location.reload() —
 * entry HTML is served must-revalidate and assets are content-hashed,
 * so reload is cache-warm yet fresh. Prevention:
 * tests/v328-refresh-instant-test.ts pins pointerdown animation,
 * paint-before-reload and no cache-bust param.
 * V3.30: one painted frame was too fast to see — hold the dark
 * spinner feedback 600ms (V3.32: clearly seen on phone), then the same fast cache-warm reload.
 */
export const REFRESH_HINT_AR =
  'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';
export const REFRESH_LABEL_AR = 'ريفريش';

let refreshGuard = false;

/** Reload once, fast. Returns false if already in flight. Deferred
 *  two animation frames so the spin/pulse paints before navigation. */
export function refreshNow(
  loc: { reload: () => void } =
    typeof window !== 'undefined' ? window.location : (undefined as never),
): boolean {
  if (refreshGuard || !loc) return false;
  refreshGuard = true;
  const go = () => loc.reload();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 600)));
  } else {
    setTimeout(go, 600);
  }
  return true;
}
