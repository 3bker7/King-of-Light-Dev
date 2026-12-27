/**
 * V3.2744 — Auth subscription lifecycle (slice 4, corrected spec
 * 2026-12-25). Smallest extraction of the EntryExperience auth
 * subscription cleanup race fix:
 *
 * 1. A late unsubscribe (subscribe promise resolving after cleanup)
 *    is executed immediately on arrival, never stored in a list
 *    that will not be cleaned again.
 * 2. The auth callback checks `cancelled` first; after cleanup it
 *    returns at once — no state update, no ready settle, no
 *    identity application. While alive it passes normally,
 *    including a legitimate UID switch.
 * 3. Cleanup/unsubscribe are idempotent: repeats neither throw
 *    nor cancel a newer live subscription (each unit owns its
 *    own state; no module-level shared flag).
 *
 * No touch: retry policy, both timeouts, redirect leg, warm auth.
 * Retry stays with the caller: a rejected subscribe is reported
 * through onError (only while alive) and the caller may build a
 * fresh unit for the next attempt.
 */
export interface AuthSubscriptionLifecycle {
  cleanup: () => void;
}

export function createAuthSubscriptionLifecycle<U>(options: {
  subscribe: (callback: (user: U | null) => void) => Promise<() => void>;
  onAuth: (user: U | null) => void;
  onError?: (error: unknown) => void;
}): AuthSubscriptionLifecycle {
  let cancelled = false;
  let unsubscribe: (() => void) | null = null;
  let unsubscribeDone = false;

  const runUnsubscribe = (fn: () => void) => {
    if (unsubscribeDone) return;
    unsubscribeDone = true;
    try {
      fn();
    } catch {
      // A throwing unsubscribe must not break entry cleanup or
      // surface as an unhandled rejection on the late path.
    }
  };

  let pending: Promise<() => void>;
  try {
    pending = options.subscribe((user) => {
      if (cancelled) return;
      options.onAuth(user);
    });
  } catch (error) {
    pending = Promise.reject(error);
  }

  void pending.then(
    (fn) => {
      if (cancelled) {
        // Cleanup already happened: execute the late unsubscribe
        // immediately instead of storing it.
        runUnsubscribe(fn);
      } else {
        unsubscribe = fn;
      }
    },
    (error) => {
      if (cancelled) return;
      options.onError?.(error);
    },
  );

  return {
    cleanup: () => {
      if (cancelled) return;
      cancelled = true;
      if (unsubscribe) {
        const fn = unsubscribe;
        unsubscribe = null;
        runUnsubscribe(fn);
      }
    },
  };
}
