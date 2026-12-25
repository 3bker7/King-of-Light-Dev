import { SAVE_KEY, TOTAL_CUBES } from '../game/constants';
import { serializeGameState } from '../game/save';
import { verifySaveIntegrity } from '../game/saveIntegrity';
import type { GameState, PersistedSaveData } from '../game/types';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import type { CloudKingdomSave } from './worldTypes';

export const CLOUD_SYNC_TOAST_AR = 'وصل حفظ حسابك';
const MAX_CLOUD_SAVE_BYTES = 900_000;

/**
 * Security Note (Prompt 8 Harden 2):
 * Cloud saves in `cloudKingdoms/{uid}` are strictly self-regarding (readable and writable
 * only by their owning uid). Save forgery affects only the player's own kingdom — accepted risk.
 * Shared ECONOMY documents (`worldBourse`, `worldPalace`, `marketListings`, `embassies`, `visas`)
 * are the protected surface and are independently transaction-validated on live Firestore state.
 */

export interface SaveFreshness {
  totalMonths: number;
  progressSeconds?: number;
  updatedAt: number;
}

/**
 * Element 2.1 & Harden 2:
 * Last-writer-wins comparator: primary key is the monthly processor's own monotonic `totalMonths`
 * counter; same-month progress breaks by in-game clock seconds, then `updatedAt`.
 * Month-only comparison lost same-month building across browsers.
 * Returns > 0 if `a` is newer than `b`, < 0 if `a` is older, 0 if equal.
 */
export function compareSaveFreshness(a: SaveFreshness, b: SaveFreshness): number {
  const ma = Number.isFinite(a.totalMonths) ? Math.max(0, Math.trunc(a.totalMonths)) : 0;
  const mb = Number.isFinite(b.totalMonths) ? Math.max(0, Math.trunc(b.totalMonths)) : 0;
  if (ma !== mb) return ma - mb;
  const pa = Number.isFinite(a.progressSeconds) ? Math.max(0, Math.trunc(a.progressSeconds!)) : 0;
  const pb = Number.isFinite(b.progressSeconds) ? Math.max(0, Math.trunc(b.progressSeconds!)) : 0;
  if (pa !== pb) return pa - pb;
  const ta = Number.isFinite(a.updatedAt) ? Math.trunc(a.updatedAt) : 0;
  const tb = Number.isFinite(b.updatedAt) ? Math.trunc(b.updatedAt) : 0;
  return ta - tb;
}

/**
 * Element 2.1 Sign-in download rule:
 * Adopt the cloud save on sign-in ONLY when cloud.totalMonths is strictly greater
 * than the local processor's totalMonths (never driven by wall-clock).
 */
export function shouldAdoptCloudSaveOnSignIn(
  local: number | SaveFreshness,
  cloud: number | SaveFreshness
): boolean {
  const localFreshness = typeof local === 'number' ? { totalMonths: local, updatedAt: 0 } : local;
  const cloudFreshness = typeof cloud === 'number' ? { totalMonths: cloud, updatedAt: 0 } : cloud;
  return compareSaveFreshness(cloudFreshness, localFreshness) > 0;
}

export function saveProgressSeconds(save: PersistedSaveData | null | undefined): number {
  const seconds = save?.clock?.totalGameSeconds;
  return Number.isFinite(seconds) ? Math.max(0, Math.trunc(seconds!)) : 0;
}

/**
 * Validates and parses a cloud `saveJson` string into a safe `PersistedSaveData` object.
 * Strips any derived `provinces` key if present. Returns null if malformed.
 */
export function parseCloudSaveJson(saveJson: string): PersistedSaveData | null {
  if (typeof saveJson !== 'string' || saveJson.length === 0) return null;
  try {
    const parsed = JSON.parse(saveJson) as Partial<PersistedSaveData>;
    if (
      !parsed ||
      (parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3) ||
      !Array.isArray(parsed.cubes) ||
      parsed.cubes.length !== TOTAL_CUBES ||
      !parsed.warehouse ||
      typeof parsed.gold !== 'number'
    ) {
      return null;
    }
    delete (parsed as unknown as Record<string, unknown>).provinces;
    // Mega-audit Tier 3 anti-cheat: a cloud payload carrying a stamp
    // that does not match its contents was edited outside the game —
    // it is ignored entirely. The cloud is a copy, never the source of
    // truth: the player's local save stays authoritative and local
    // play is never blocked by a bad cloud document. (Unstamped
    // legacy payloads pass; hydrate's cleaning bounds them anyway.)
    if (verifySaveIntegrity(parsed) === 'tampered') {
      return null;
    }
    return parsed as PersistedSaveData;
  } catch {
    return null;
  }
}

export function buildCloudSavePayload(
  state: GameState,
  now: number
): CloudKingdomSave {
  const serialized = serializeGameState(state, now);
  return {
    saveJson: JSON.stringify(serialized),
    updatedAt: Math.trunc(now),
    totalMonths: Math.max(0, Math.trunc(state.totalMonths)),
    progressSeconds: Math.max(0, Math.trunc(state.clock?.totalGameSeconds ?? 0)),
  };
}

/**
 * Fire-and-forget safe upload of the local kingdom save to `cloudKingdoms/{uid}`.
 * Uses LWW by `(totalMonths, updatedAt)` inside a transaction so a stale tab cannot
 * clobber a newer cloud backup. Failures NEVER throw out to corrupt local state.
 */
export type CloudUploadFailure = 'disabled' | 'too-large' | 'denied' | 'error';

export async function uploadCloudSave(
  uid: string,
  state: GameState
): Promise<{ ok: boolean; skippedOlder?: boolean; failure?: CloudUploadFailure }> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { ok: false, failure: 'disabled' };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, failure: 'disabled' };

    const payload = buildCloudSavePayload(state, Date.now());
    if (payload.saveJson.length > MAX_CLOUD_SAVE_BYTES) {
      return { ok: false, failure: 'too-large' };
    }

    const { doc, runTransaction } = await import('firebase/firestore');
    const saveRef = doc(services.db, 'cloudKingdoms', uid);

    let skippedOlder = false;
    await runTransaction(services.db, async (tx) => {
      const existingSnap = await tx.get(saveRef);
      if (existingSnap.exists()) {
        const existing = existingSnap.data() as Partial<CloudKingdomSave>;
        const cmp = compareSaveFreshness(
          { totalMonths: payload.totalMonths, progressSeconds: payload.progressSeconds, updatedAt: payload.updatedAt },
          {
            totalMonths: typeof existing.totalMonths === 'number' ? existing.totalMonths : 0,
            progressSeconds: typeof existing.progressSeconds === 'number' ? existing.progressSeconds : saveProgressSeconds(parseCloudSaveJson(existing.saveJson ?? '')),
            updatedAt: typeof existing.updatedAt === 'number' ? existing.updatedAt : 0,
          }
        );
        if (cmp < 0) {
          skippedOlder = true;
          return;
        }
      }
      // V3.420 root cause of the permanent «فشل الحفظ السحابي»:
      // published rules allow ONLY saveJson/updatedAt/totalMonths
      // (hasOnly), so writing progressSeconds was denied every time.
      // Progress is derived from saveJson.clock on read instead.
      tx.set(saveRef, {
        saveJson: payload.saveJson,
        updatedAt: payload.updatedAt,
        totalMonths: payload.totalMonths,
      });
    });

    return { ok: true, skippedOlder };
  } catch (err) {
    // Harden 2: Sync is a copy, never the source. Failed uploads never roll back local state.
    const code = (err as { code?: string })?.code ?? '';
    return { ok: false, failure: code.includes('permission-denied') ? 'denied' : 'error' };
  }
}

export type CloudDownloadIfNewerResult =
  | { status: 'newer'; save: PersistedSaveData; cloudTotalMonths: number }
  | { status: 'none' }
  | { status: 'not-newer'; cloudTotalMonths: number }
  | { status: 'failed' };

export type CloudDownloadResult =
  | { status: 'found'; save: PersistedSaveData; cloudTotalMonths: number }
  | { status: 'none' }
  | { status: 'failed' };

/**
 * Element 2.1: Download `cloudKingdoms/{uid}` on sign-in ONLY if cloud.totalMonths > localTotalMonths.
 * The result distinguishes a confirmed absence / older copy from a failed
 * read, so callers never present a network failure as “no cloud save”.
 */
export async function downloadCloudSaveIfNewer(
  uid: string,
  local: number | SaveFreshness
): Promise<CloudDownloadIfNewerResult> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { status: 'failed' };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { status: 'failed' };

    const { doc, getDoc } = await import('firebase/firestore');
    const saveRef = doc(services.db, 'cloudKingdoms', uid);
    const snap = await getDoc(saveRef);
    if (!snap.exists()) return { status: 'none' };

    const data = snap.data() as Partial<CloudKingdomSave>;
    const cloudMonths =
      typeof data.totalMonths === 'number' && Number.isFinite(data.totalMonths)
        ? Math.max(0, Math.trunc(data.totalMonths))
        : 0;

    const parsed = parseCloudSaveJson(data.saveJson ?? '');
    if (!parsed) return { status: 'failed' };
    const cloudFreshness: SaveFreshness = {
      totalMonths: cloudMonths,
      progressSeconds: typeof data.progressSeconds === 'number' ? data.progressSeconds : saveProgressSeconds(parsed),
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : parsed.lastSavedAt ?? 0,
    };
    if (!shouldAdoptCloudSaveOnSignIn(local, cloudFreshness)) {
      return { status: 'not-newer', cloudTotalMonths: cloudMonths };
    }

    return { status: 'newer', save: parsed, cloudTotalMonths: cloudMonths };
  } catch {
    // Harden 2: Never corrupt or block local play on network failure.
    return { status: 'failed' };
  }
}

/**
 * Entry experience (2026-12-05): month-agnostic download of the signed-in
 * user's OWN cloud save. Used ONLY by the cross-user guard in App's session
 * bootstrap: when this device's local slot provably belongs to a DIFFERENT
 * uid (see readCloudSlotOwnerUid), the owner's own cloud save — however old
 * — is the only save that may replace the local slot; the usual
 * newer-than-local rule must not leave a stranger's kingdom in place.
 * Distinguishes confirmed absence from a failed read: on failure the
 * caller must not grant a fresh kingdom or claim the local slot.
 */
export async function downloadCloudSave(
  uid: string
): Promise<CloudDownloadResult> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { status: 'failed' };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { status: 'failed' };

    const { doc, getDoc } = await import('firebase/firestore');
    const saveRef = doc(services.db, 'cloudKingdoms', uid);
    const snap = await getDoc(saveRef);
    if (!snap.exists()) return { status: 'none' };

    const data = snap.data() as Partial<CloudKingdomSave>;
    const cloudMonths =
      typeof data.totalMonths === 'number' && Number.isFinite(data.totalMonths)
        ? Math.max(0, Math.trunc(data.totalMonths))
        : 0;

    const parsed = parseCloudSaveJson(data.saveJson ?? '');
    if (!parsed) return { status: 'failed' };

    return { status: 'found', save: parsed, cloudTotalMonths: cloudMonths };
  } catch {
    // Harden 2: Never corrupt or block local play on network failure.
    return { status: 'failed' };
  }
}

/**
 * Entry experience (2026-12-05): which uid owns the kingdom currently held
 * in this browser's single local save slot. The marker is written by App's
 * session bootstrap whenever the slot's contents are established as the
 * signed-in user's own (cloud save adopted, fresh kingdom granted, or the
 * unmarked guest kingdom converted on first sign-in). It is NEVER written
 * during guest play. A guest kingdom carries no marker, so a first sign-in
 * can still claim it — the designed guest-to-account conversion.
 */
const CLOUD_SLOT_OWNER_KEY = 'noor:cloud-owner-uid';

export function readCloudSlotOwnerUid(): string | null {
  try {
    const v = localStorage.getItem(CLOUD_SLOT_OWNER_KEY);
    return typeof v === 'string' && v.length > 0 ? v : null;
  } catch {
    return null;
  }
}

export function writeCloudSlotOwnerUid(uid: string): void {
  try {
    if (uid) localStorage.setItem(CLOUD_SLOT_OWNER_KEY, uid);
  } catch {
    // Storage unavailable (private mode / quota): the guard simply stays
    // inert and the base last-writer-wins flow applies, as before.
  }
}

/**
 * V3.2722: owner-keyed local backup before an identity swap
 * replaces the single save slot. The replaced kingdom may have no
 * cloud proof (its upload can have failed), so its exact bytes
 * must survive under its own owner's key before any dispatch that
 * could autosave over the slot. A single shared backup key would
 * repeat the loss on the swap back. Recovery/forensic copy only:
 * never loaded automatically and never uploaded.
 */
export const PRE_IDENTITY_SWAP_SAVE_KEY = `${SAVE_KEY}:pre-identity-swap`;

export function preIdentitySwapSaveKey(slotOwnerUid: string | null): string {
  return `${PRE_IDENTITY_SWAP_SAVE_KEY}:${slotOwnerUid ?? 'guest'}`;
}

export type IdentitySwapReason =
  | 'cross-user-cloud-adopt'
  | 'cross-user-fresh-grant'
  | 'cloud-newer-adopt';

export interface IdentitySwapSaveSummary {
  totalMonths: number;
  day: number;
  population: number;
}

export interface IdentitySwapBackupResult {
  ok: boolean;
  bytes: number;
  reason: IdentitySwapReason;
  slotOwnerUid: string | null;
  incomingUid: string;
}

function cleanSummaryNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.trunc(value))
    : 0;
}

function logIdentitySwap(
  phase: 'before' | 'after',
  result: IdentitySwapBackupResult,
  summary: IdentitySwapSaveSummary
): void {
  const diagnostic = {
    phase,
    reason: result.reason,
    bytes: result.bytes,
    totalMonths: cleanSummaryNumber(summary.totalMonths),
    day: cleanSummaryNumber(summary.day),
    population: cleanSummaryNumber(summary.population),
    slotOwner: result.slotOwnerUid?.slice(0, 8) ?? 'guest',
    uid: result.incomingUid.slice(0, 8),
  };
  try {
    console.info('[noor identity-swap]', diagnostic);
    (globalThis as unknown as Record<string, unknown>).__noorIdentitySwapBackup =
      diagnostic;
  } catch {
    // Diagnostic exposure is best-effort; the backup itself is not.
  }
}

export function backupLocalSaveBeforeIdentitySwap(input: {
  reason: IdentitySwapReason;
  slotOwnerUid: string | null;
  incomingUid: string;
  before: IdentitySwapSaveSummary;
}): IdentitySwapBackupResult {
  const result: IdentitySwapBackupResult = {
    ok: false,
    bytes: 0,
    reason: input.reason,
    slotOwnerUid: input.slotOwnerUid,
    incomingUid: input.incomingUid,
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      result.ok = true;
      logIdentitySwap('before', result, input.before);
      return result;
    }
    result.bytes = raw.length;
    const backupKey = preIdentitySwapSaveKey(input.slotOwnerUid);
    if (localStorage.getItem(backupKey) !== raw) {
      localStorage.setItem(backupKey, raw);
      if (localStorage.getItem(backupKey) !== raw) {
        throw new Error('pre-identity-swap backup readback mismatch');
      }
    }
    result.ok = true;
  } catch {
    result.ok = false;
  }
  logIdentitySwap('before', result, input.before);
  return result;
}

export function recordIdentitySwapAfter(
  result: IdentitySwapBackupResult,
  after: IdentitySwapSaveSummary
): void {
  if (!result.ok) return;
  let bytes = 0;
  try {
    bytes = localStorage.getItem(SAVE_KEY)?.length ?? 0;
  } catch {
    bytes = 0;
  }
  logIdentitySwap('after', { ...result, bytes }, after);
}
