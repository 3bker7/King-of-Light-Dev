/** Pending entry identity (V3.2734 extraction): the names a player
 *  chose on the entry screen, stamped with the choosing account's uid
 *  (V3.2732), consumed exactly once by App through the shared profile
 *  path. Writer and consumer live here so the integration guard tests
 *  the exact production code, not a replica.
 *
 *  Laws:
 *  - No uid, no write: a guest choice never leaves a key behind.
 *  - The key is removed before parsing, so a mismatched or legacy
 *    unstamped identity is dropped, never applied to another account.
 *  - While the absence gate is open nothing is read or removed; the
 *    consumer re-runs when the gate closes.
 *  - If removal fails the consume fails closed (key kept for a later
 *    retry) instead of applying now and again on the next event. */

export const PENDING_IDENTITY_KEY = 'noor:pending-identity';

export type PendingIdentityStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export type PendingIdentityResult =
  | { status: 'deferred' }
  | { status: 'none' }
  | { status: 'rejected' }
  | { status: 'applied'; kingdomNameAr: string; rulerName: string };

/** Stamp and store the chosen names for the signed-in account only.
 *  Returns false (and writes nothing) without a uid or when storage
 *  is unavailable — entry is never blocked over this. */
export function writePendingIdentity(
  storage: PendingIdentityStorage,
  uid: string | null | undefined,
  kingdomNameAr: string,
  rulerName: string,
): boolean {
  if (!uid) return false;
  try {
    storage.setItem(
      PENDING_IDENTITY_KEY,
      JSON.stringify({ uid, kingdomNameAr, rulerName }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Consume the pending identity for `uid` exactly once. */
export function consumePendingIdentity(
  storage: PendingIdentityStorage,
  uid: string,
  absenceGateOpen: boolean,
  fallbacks: { kingdomNameAr: string; rulerName: string },
): PendingIdentityResult {
  if (absenceGateOpen) return { status: 'deferred' };
  let raw: string | null = null;
  try {
    raw = storage.getItem(PENDING_IDENTITY_KEY);
  } catch {
    raw = null;
  }
  if (!raw) return { status: 'none' };
  try {
    storage.removeItem(PENDING_IDENTITY_KEY);
  } catch {
    // Fail closed: applying while the key survives would re-apply on
    // the next identity-chosen event. The names can still be set from
    // the Shared World panel, and a later event retries the consume.
    return { status: 'rejected' };
  }
  let parsed: { uid?: unknown; kingdomNameAr?: unknown; rulerName?: unknown } | null =
    null;
  try {
    parsed = JSON.parse(raw) as {
      uid?: unknown;
      kingdomNameAr?: unknown;
      rulerName?: unknown;
    };
  } catch {
    parsed = null;
  }
  // The key was already removed above; a mismatched or legacy
  // unstamped identity is dropped, never applied here.
  if (parsed?.uid !== uid) return { status: 'rejected' };
  return {
    status: 'applied',
    kingdomNameAr:
      typeof parsed?.kingdomNameAr === 'string' && parsed.kingdomNameAr
        ? parsed.kingdomNameAr
        : fallbacks.kingdomNameAr,
    rulerName:
      typeof parsed?.rulerName === 'string' && parsed.rulerName
        ? parsed.rulerName
        : fallbacks.rulerName,
  };
}
