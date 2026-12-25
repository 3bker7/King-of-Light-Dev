import { computeProvinces } from '../game/provinces';
import {
  buildKingdomShape,
  kingdomShapeWire,
  sanitizeKingdomShape,
} from '../game/kingdomShape';
import { terrainSeedForIdentity } from '../game/openWorld';
import type { GameState } from '../game/types';
import {
  getFirebaseAuthServices,
  getFirebaseServices,
  isOnlineWorldEnabled,
} from './firebase';
import { firebaseConfig } from './firebaseConfig';
import { pickSpawnCellInWindow, SPAWN_WINDOW_RADII } from './worldSpawn';
import {
  createShapePublishGate,
  runUnifiedPublish,
} from './shapePublish';
import {
  computeGoldBand,
  formatWorldCellKey,
  MAX_KINGDOM_NAME_LENGTH,
  MAX_RULER_NAME_LENGTH,
  sanitizeDisplayText,
  type OnlineWorldUser,
  type WorldCellLock,
  type WorldKingdom,
  type WorldPos,
} from './worldTypes';

export const DEFAULT_KINGDOM_NAME_AR = 'مملكة نور الشعب';
export const DEFAULT_RULER_NAME_AR = 'الحاكم';

const CELL_TAKEN_ERROR = 'WORLD_CELL_TAKEN';

/**
 * Pure payload builder for worldKingdoms/{uid} (Element 1.3 & Harden 0/1).
 * Privacy by design: NEVER emits exact treasury gold — only coarse goldBand.
 * Security: sanitizes and length-caps kingdomNameAr and rulerName.
 */
export function buildWorldKingdomPayload(
  uid: string,
  state: Pick<
    GameState,
    | 'citizens'
    | 'population'
    | 'reputation'
    | 'gold'
    | 'kingdomNameAr'
    | 'rulerName'
    | 'totalMonths'
    | 'cubes'
    | 'visualSelection'
    | 'bridges'
  >,
  pos: WorldPos,
  now: number,
  fallbackRulerName?: string | null
): WorldKingdom {
  const provincesCount = computeProvinces({
    cubes: state.cubes,
    citizens: state.citizens,
    population: state.population,
    totalMonths: state.totalMonths,
  }).length;

  const nameAr = sanitizeDisplayText(
    state.kingdomNameAr,
    DEFAULT_KINGDOM_NAME_AR,
    MAX_KINGDOM_NAME_LENGTH
  );
  const rulerName = sanitizeDisplayText(
    state.rulerName ?? fallbackRulerName,
    DEFAULT_RULER_NAME_AR,
    MAX_RULER_NAME_LENGTH
  );

  return {
    uid,
    nameAr,
    rulerName,
    wx: Math.trunc(pos.wx),
    wy: Math.trunc(pos.wy),
    reputation: Math.max(0, Math.min(100, Math.round(state.reputation))),
    population: Math.max(0, Math.min(100000, Math.floor(state.population))),
    provincesCount: Math.max(0, Math.min(6, provincesCount)),
    goldBand: computeGoldBand(state.gold),
    updatedAt: Math.trunc(now),
    // V3.24: embed the real buildings/layout in the registry doc so
    // a visit reads it in the same fetch (themes+positions only).
    shape: kingdomShapeWire(buildKingdomShape(state.cubes, now, { visualSelection: state.visualSelection, population: state.population, terrainSeed: terrainSeedForIdentity(uid), citizens: state.citizens, totalMonths: state.totalMonths, bridges: state.bridges ?? [] })),
  };
}

/** V3.20: publish my real buildings/layout to kingdomShapes/{uid} so
 *  visitors see my actual kingdom. Best-effort: any failure (rules not
 *  yet deployed, offline) is swallowed — sign-in never blocks on it. */
/** V3.24/V3.25: write the registry doc with embedded shape; if the live
 *  rules predate the shape field they reject it — retry without the
 *  shape so registration/registry NEVER breaks before rules deploy. */
async function writeWorldKingdomDoc(
  ref: unknown,
  payload: WorldKingdom,
  setDocFn: (ref: never, data: Record<string, unknown>, opts: { merge: boolean }) => Promise<unknown>,
  presenceStamp?: unknown
): Promise<void> {
  const { presenceAt: _parsedPresence, ...base } = payload;
  const attempts: Record<string, unknown>[] = [
    presenceStamp
      ? { ...base, presenceAt: presenceStamp }
      : { ...base },
  ];
  if (presenceStamp) attempts.push({ ...base });
  const { shape: _shape, ...omitShape } = base;
  attempts.push({ ...omitShape });
  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      await setDocFn(ref as never, attempt, { merge: false });
      return;
    } catch (err) {
      // Older live rules reject fields they predate (shape, then
      // presenceAt). Retry shedding only those fields so registry
      // never breaks before rules deploy; any other error surfaces.
      const code = (err as { code?: string } | null)?.code ?? '';
      if (!code.includes('permission-denied')) throw err;
      lastError = err;
    }
  }
  throw lastError;
}

/** V3.93: server-stamped presence heartbeat. Merge-only, best
 *  effort: old rules reject it and the visit honestly declares
 *  "no trusted presence" until the new rules publish. */
export async function heartbeatPresence(uid: string): Promise<boolean> {
  if (!isOnlineWorldEnabled() || !uid) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  try {
    const { doc, serverTimestamp, setDoc } = await import(
      'firebase/firestore'
    );
    const results = await Promise.allSettled([
      setDoc(
        doc(services.db, 'worldKingdoms', uid),
        { presenceAt: serverTimestamp() },
        { merge: true }
      ),
      setDoc(
        doc(services.db, 'kingdomShapes', uid),
        { uid, presenceAt: serverTimestamp() },
        { merge: true }
      ),
    ]);
    return results.some((r) => r.status === 'fulfilled');
  } catch {
    return false;
  }
}

/** Canonical JSON for signature/read-back comparison. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export async function publishKingdomShape(uid: string, state: GameState): Promise<boolean> {
  // V3.34: publish is VERIFIED by read-back — a silently swallowed
  // failure left visitors staring at empty land while the owner
  // believed his kingdom was published. V3.1053: ONE verified
  // attempt here; bounded retry + owner notice live in the gate
  // (requestVisitorPublish), the only caller path. Never blocks
  // sign-in.
  if (!isOnlineWorldEnabled()) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, getDoc, serverTimestamp, setDoc } = await import('firebase/firestore');
  const wire = kingdomShapeWire(buildKingdomShape(state.cubes, Date.now(), { visualSelection: state.visualSelection, population: state.population, terrainSeed: terrainSeedForIdentity(uid), citizens: state.citizens, totalMonths: state.totalMonths, bridges: state.bridges ?? [] }));
  {
    try {
      const ref = doc(services.db, 'kingdomShapes', uid);
      try {
        await setDoc(ref, { uid, ...wire, presenceAt: serverTimestamp() });
      } catch (err) {
        const code = (err as { code?: string } | null)?.code ?? '';
        if (!code.includes('permission-denied')) throw err;
        await setDoc(ref, { uid, ...wire });
      }
      const back = await getDoc(ref);
      if (!back.exists()) return false;
      // V3.86: verify the whole published truth, not only cell
      // count — land, counts, clothes cap/total, faces and bridges
      // must survive the round trip before publish is called done.
      const expected = sanitizeKingdomShape(wire);
      const actual = sanitizeKingdomShape(back.data());
      if (canonicalJson(actual) === canonicalJson(expected)) return true;
    } catch (err) {
      console.warn('[noor] kingdom shape publish failed', err);
    }
  }
  return false;
}

/** V3.1053: THE one visitor-publish path. Registry doc (embedded
 *  shape) and kingdomShapes doc publish together, once, through
 *  the gate: signature commits only after both verify, failure
 *  retries twice then tells the owner, and a registry failure is
 *  never reported as publish success. */
const visitorPublishListeners = new Set<(failed: boolean) => void>();
const visitorPublishGate = createShapePublishGate({
  maxAttempts: 2,
  onFailure: () => visitorPublishListeners.forEach((cb) => cb(true)),
  onSuccess: () => visitorPublishListeners.forEach((cb) => cb(false)),
});

export function onVisitorPublishState(
  cb: (failed: boolean) => void
): () => void {
  visitorPublishListeners.add(cb);
  return () => { visitorPublishListeners.delete(cb); };
}

export async function requestVisitorPublish(
  uid: string,
  state: GameState,
  pos: WorldPos | null,
  fallbackRulerName?: string | null
): Promise<{ ok: boolean; payload: WorldKingdom | null }> {
  if (!isOnlineWorldEnabled() || !uid) return { ok: false, payload: null };
  const payload = pos
    ? buildWorldKingdomPayload(uid, state, pos, Date.now(), fallbackRulerName)
    : null;
  const { updatedAt: _stamp, shape: signedShape, ...signed } = payload ?? {};
  const { updatedAt: _shapeStamp, ...shapeSigned } = signedShape ?? {};
  const signature = payload
    ? canonicalJson({ ...signed, shape: shapeSigned })
    : canonicalJson(kingdomShapeWire(buildKingdomShape(state.cubes, 0, {
        visualSelection: state.visualSelection,
        population: state.population,
        terrainSeed: terrainSeedForIdentity(uid),
        citizens: state.citizens,
        totalMonths: state.totalMonths,
        bridges: state.bridges ?? [],
      })));
  const result = await visitorPublishGate.request(signature, async () => {
    const services = await getFirebaseServices();
    if (!services) return false;
    const steps: Array<() => Promise<boolean>> = [];
    if (payload && pos) {
      steps.push(async () => {
        const { doc, serverTimestamp, setDoc } = await import('firebase/firestore');
        await writeWorldKingdomDoc(
          doc(services.db, 'worldKingdoms', uid),
          payload,
          setDoc as never,
          serverTimestamp()
        );
        return true;
      });
    }
    steps.push(() => publishKingdomShape(uid, state));
    return runUnifiedPublish(steps);
  });
  return { ok: result.status !== 'failed', payload };
}

export async function subscribeAuthState(
  callback: (user: OnlineWorldUser | null) => void
): Promise<() => void> {
  if (!isOnlineWorldEnabled()) {
    callback(null);
    return () => {};
  }
  const services = await getFirebaseAuthServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  const { onAuthStateChanged } = await import('firebase/auth');
  return onAuthStateChanged(services.auth, (fbUser) => {
    if (!fbUser) {
      callback(null);
      return;
    }
    callback({
      uid: fbUser.uid,
      email: fbUser.email ?? null,
      displayName: fbUser.displayName ?? null,
    });
  });
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<OnlineWorldUser> {
  const services = await getFirebaseAuthServices();
  if (!services) {
    throw new Error('العالم المشترك غير مُفعّل في هذه النسخة');
  }
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  const cred = await signInWithEmailAndPassword(
    services.auth,
    email.trim(),
    password
  );
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? null,
    displayName: cred.user.displayName ?? null,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<OnlineWorldUser> {
  const services = await getFirebaseAuthServices();
  if (!services) {
    throw new Error('العالم المشترك غير مُفعّل في هذه النسخة');
  }
  const { createUserWithEmailAndPassword } = await import('firebase/auth');
  const cred = await createUserWithEmailAndPassword(
    services.auth,
    email.trim(),
    password
  );
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? null,
    displayName: cred.user.displayName ?? null,
  };
}

/**
 * Sign-in channel order (CORRECTED 2026-12-05 evening, measured on the
 * owner's phone — Brave AND Chrome on Android looped identically):
 * the REDIRECT flow is the fragile one on mobile, not the popup. The
 * Firebase SDK stores the redirect's pending flag and redirect user in
 * SESSION STORAGE (BrowserPopupRedirectResolver._redirectPersistence =
 * browserSessionPersistence, verified in the installed SDK source) —
 * and sessionStorage is scoped to ONE tab. On Android the Google
 * redirect chain routinely leaves the starting tab (intent / Custom
 * Tab / Google-app hand-off), so the return lands in a tab whose
 * sessionStorage has no flag: getRedirectResult resolves null with no
 * error, no session is established, and the player is bounced back to
 * the sign-in panel forever. The POPUP channel delivers its result by
 * window postMessage between the handler window and the opener — no
 * per-tab session flag, no handler storage — and is the leg verified
 * working live. Popup is therefore FIRST on every platform; the
 * redirect remains only as a fallback for popup-specific failures,
 * and every redirect attempt is preceded by a first-party localStorage
 * marker (see below) so a lost redirect is DETECTED on return instead
 * of silently looping.
 */

const POPUP_FALLBACK_CODES = [
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/operation-not-supported-in-this-environment',
] as const;

function isPopupFallbackError(err: unknown): boolean {
  const raw = authErrorText(err);
  return POPUP_FALLBACK_CODES.some((code) => raw.includes(code));
}

/**
 * Lost-redirect marker (2026-12-05): written to FIRST-PARTY localStorage
 * (shared by every tab of this origin, unlike the SDK's per-tab
 * sessionStorage flag) immediately before a redirect sign-in navigates
 * away. On the return load the entry gate consumes it: a fresh marker
 * with no signed-in user and no redirect result means the browser lost
 * the redirect (tab switch) — the gate then says so honestly and offers
 * the popup channel, instead of silently presenting the sign-in panel
 * as if nothing happened. All helpers are storage-failure inert.
 */
const REDIRECT_PENDING_KEY = 'noor:signin-redirect-pending';

export function markRedirectSignInPending(): void {
  try {
    localStorage.setItem(
      REDIRECT_PENDING_KEY,
      JSON.stringify({ t: Date.now() }),
    );
  } catch {
    // Storage unavailable: detection simply stays off; sign-in itself
    // is unaffected.
  }
}

export function clearRedirectSignInPending(): void {
  try {
    localStorage.removeItem(REDIRECT_PENDING_KEY);
  } catch {
    // Inert on storage failure, as above.
  }
}

/** V3.2739 diagnostic peek: presence only, never
 *  consumes the marker or changes redirect logic.
 *  Null means storage itself was unavailable. */
export function hasRedirectSignInPending(): boolean | null {
  try {
    return localStorage.getItem(REDIRECT_PENDING_KEY) !== null;
  } catch {
    return null;
  }
}

/** Reads AND clears the marker; true only when a marker exists and is
 *  no older than maxAgeMs. */
export function consumeRedirectSignInPending(maxAgeMs: number): boolean {
  try {
    const raw = localStorage.getItem(REDIRECT_PENDING_KEY);
    if (!raw) return false;
    localStorage.removeItem(REDIRECT_PENDING_KEY);
    const parsed = JSON.parse(raw) as { t?: unknown };
    const t = typeof parsed?.t === 'number' ? parsed.t : NaN;
    return Number.isFinite(t) && Date.now() - t <= maxAgeMs;
  } catch {
    return false;
  }
}

/** V3.23: Firebase errors carry the code on err.code; message alone
 *  hid the real reason behind a generic player message. */
export function authErrorText(err: unknown): string {
  const e = err as { code?: unknown; message?: unknown } | null;
  const code = typeof e?.code === 'string' ? e.code : '';
  const msg = err instanceof Error ? err.message : typeof e?.message === 'string' ? e.message : '';
  return `${code} ${msg}`;
}

const API_KEY_REFERRER_BLOCKED = 'NOOR_API_KEY_REFERRER_BLOCKED';

/** V3.23 preflight, root cause proven live 2026-12-11: the dev domain
 *  was in Firebase authorizedDomains yet identitytoolkit returned 403
 *  from its referer (200 from the public domain) — the web API key's
 *  HTTP referrer restrictions in Google Cloud Console did not include
 *  it. Probe first so the player/owner sees that exact reason instead
 *  of a generic failure. Network failure never blocks sign-in. */
async function assertApiKeyAllowsThisDomain(): Promise<void> {
  if (!firebaseConfig?.apiKey || typeof fetch !== 'function') return;
  let res: Response;
  try {
    res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    );
  } catch {
    return; // offline/CORS: let the real sign-in attempt decide
  }
  if (res.status === 403) {
    throw new Error(
      `${API_KEY_REFERRER_BLOCKED} ${typeof location !== 'undefined' ? location.hostname : ''}`,
    );
  }
}

export async function signInWithGoogle(): Promise<OnlineWorldUser | null> {
  const services = await getFirebaseAuthServices();
  if (!services) {
    throw new Error('العالم المشترك غير مُفعّل في هذه النسخة');
  }
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } =
    await import('firebase/auth');
  const provider = new GoogleAuthProvider();
  await assertApiKeyAllowsThisDomain();
  try {
    const cred = await signInWithPopup(services.auth, provider);
    clearRedirectSignInPending();
    return {
      uid: cred.user.uid,
      email: cred.user.email ?? null,
      displayName: cred.user.displayName ?? null,
    };
  } catch (err) {
    if (!isPopupFallbackError(err)) throw err;
    // The popup path is unusable in this browser — fall through to the
    // redirect flow instead of failing the player's sign-in.
  }
  // Redirect flow (fallback only): the page navigates to Google and
  // back; the result is completed on the next load by
  // completeGoogleRedirectSignIn(). The marker goes first so a return
  // the browser loses is detected, not silently looped.
  markRedirectSignInPending();
  await signInWithRedirect(services.auth, provider);
  return null;
}

/**
 * Completes a Google redirect sign-in on page load (the counterpart of
 * the signInWithGoogle redirect fallback): resolves the pending redirect
 * result, if any. Returns the signed-in user, or null when this load is
 * not a redirect return. A failed redirect (cancelled at Google, or an
 * account conflict) throws — callers map it through playerAuthErrorAr.
 */
export async function completeGoogleRedirectSignIn(): Promise<OnlineWorldUser | null> {
  if (!isOnlineWorldEnabled()) return null;
  const services = await getFirebaseAuthServices();
  if (!services) return null;
  const { getRedirectResult } = await import('firebase/auth');
  const cred = await getRedirectResult(services.auth);
  if (!cred) return null;
  clearRedirectSignInPending();
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? null,
    displayName: cred.user.displayName ?? null,
  };
}

export async function signOutWorld(): Promise<void> {
  const services = await getFirebaseAuthServices();
  if (!services) return;
  const { signOut } = await import('firebase/auth');
  await signOut(services.auth);
}

/**
 * Element 1.2 & Harden 1:
 * Registers worldKingdoms/{uid} on first sign-in inside a Firestore transaction that
 * atomically claims worldCells/{wx}_{wy} (preventing position squatting & concurrent races).
 * If worldKingdoms/{uid} already exists, refreshes its live stats while keeping (wx, wy) immutable.
 */
export async function registerOrLoadWorldKingdom(
  user: OnlineWorldUser,
  state: GameState
): Promise<{ kingdom: WorldKingdom; isNew: boolean }> {
  const services = await getFirebaseServices();
  if (!services) {
    throw new Error('العالم المشترك غير مُفعّل في هذه النسخة');
  }

  const {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    query,
    runTransaction,
    serverTimestamp,
    setDoc,
    where,
  } = await import('firebase/firestore');

  const kingdomRef = doc(services.db, 'worldKingdoms', user.uid);
  const existingSnap = await getDoc(kingdomRef);
  const now = Date.now();

  if (existingSnap.exists()) {
    const existing = existingSnap.data() as WorldKingdom;
    const pos: WorldPos = { wx: existing.wx, wy: existing.wy };
    const refreshed = buildWorldKingdomPayload(
      user.uid,
      state,
      pos,
      now,
      user.displayName
    );
    void requestVisitorPublish(user.uid, state, pos, user.displayName);
    return { kingdom: refreshed, isNew: false };
  }

  // V3.438 AUD-18: bounded spawn search. Read complete coordinate
  // windows (wx equality + wy range, existing wx,wy composite index),
  // expanding only until the window proves the nearest adjacent cell.
  // Cell locks are not scanned: the transaction below verifies the one
  // chosen lock, and a taken cell retries with it marked occupied.
  const extraOccupied: WorldPos[] = [];
  const maxAttempts = 6;
  const kingdomsCol = collection(services.db, 'worldKingdoms');

  const findSpawnCandidate = async (): Promise<WorldPos> => {
    if (extraOccupied.length === 0) {
      const anySnap = await getDocs(query(kingdomsCol, limit(1)));
      if (anySnap.empty) return { wx: 0, wy: 0 };
    }
    for (const radius of SPAWN_WINDOW_RADII) {
      const columnCap = 2 * radius + 2; // window cells + saturation probe
      const snaps = await Promise.all(
        Array.from({ length: 2 * radius + 1 }, (_, i) => getDocs(query(
          kingdomsCol,
          where('wx', '==', i - radius),
          where('wy', '>=', -radius),
          where('wy', '<=', radius),
          limit(columnCap)
        )))
      );
      if (snaps.some((snap) => snap.size > 2 * radius + 1)) continue;
      const occupied: WorldPos[] = [...extraOccupied];
      for (const snap of snaps) {
        snap.forEach((d) => {
          const data = d.data() as Partial<WorldKingdom>;
          if (typeof data.wx === 'number' && typeof data.wy === 'number') {
            occupied.push({ wx: data.wx, wy: data.wy });
          }
        });
      }
      const candidate = pickSpawnCellInWindow(occupied, radius);
      if (candidate) return candidate;
    }
    throw new Error('تعذر إيجاد موقع متاح قريب في العالم المشترك\n— حاول مرة أخرى');
  };

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidatePos = await findSpawnCandidate();
    const cellKey = formatWorldCellKey(candidatePos.wx, candidatePos.wy);
    const cellRef = doc(services.db, 'worldCells', cellKey);

    try {
      const registered = await runTransaction(services.db, async (tx) => {
        const [txKingdom, txCell] = await Promise.all([
          tx.get(kingdomRef),
          tx.get(cellRef),
        ]);

        // Idempotent: if already created concurrently by another tab of same uid
        if (txKingdom.exists()) {
          return txKingdom.data() as WorldKingdom;
        }

        // Anti-squatting: verify chosen cell is still free inside the transaction
        if (txCell.exists()) {
          throw new Error(CELL_TAKEN_ERROR);
        }

        const ts = Date.now();
        const lockDoc: WorldCellLock = {
          uid: user.uid,
          wx: candidatePos.wx,
          wy: candidatePos.wy,
          createdAt: ts,
        };
        const kingdomDoc = buildWorldKingdomPayload(
          user.uid,
          state,
          candidatePos,
          ts,
          user.displayName
        );

        tx.set(cellRef, lockDoc);
        const { shape: _txShape, ...kingdomDocOmitShape } = kingdomDoc;
        tx.set(kingdomRef, kingdomDocOmitShape);
        return kingdomDoc;
      });

      // V3.25: transaction created the doc shape-free (live-safe);
      // now best-effort embed shape (works once live+shape rules
      // publish, permission-denied retry keeps registry intact).
      void requestVisitorPublish(user.uid, state, candidatePos, user.displayName);
      return { kingdom: registered, isNew: true };
    } catch (err) {
      if (err instanceof Error && err.message === CELL_TAKEN_ERROR) {
        extraOccupied.push(candidatePos);
        continue;
      }
      throw err;
    }
  }

  throw new Error('تعذر حجز موقع متاح في العالم المشترك بعد عدة محاولات');
}

/**
 * Element 1.3:
 * Throttled registry update (called at month boundaries and profile edits).
 */
export async function updateWorldKingdomRegistry(
  uid: string,
  state: GameState,
  pos: WorldPos,
  fallbackRulerName?: string | null
): Promise<WorldKingdom | null> {
  // V3.1053: same unified gate as every visitor publish — no
  // second shape publish hiding inside the registry update, and
  // a failed publish returns null instead of a false success.
  const { ok, payload } = await requestVisitorPublish(
    uid, state, pos, fallbackRulerName
  );
  return ok ? payload : null;
}

/**
 * Mega-audit Tier 5 (B2): map raw auth/SDK errors to plain Arabic
 * player messages. Callers must render THIS, never `err.message` —
 * Firebase Auth failures arrive as English text carrying codes like
 * "Firebase: Error (auth/wrong-password)", which is developer
 * plumbing, not something a player can act on.
 */
export function playerAuthErrorAr(err: unknown, fallbackAr: string): string {
  const raw = authErrorText(err);
  if (raw.includes('غير مُفعّل')) {
    return 'العالم المشترك غير مفعّل في هذه النسخة بعد';
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return 'البريد أو كلمة المرور غلط — راجعهم وحاول تاني';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'هذا البريد مسجّل من قبل — جرّب تسجيل\nالدخول بدلاً من إنشاء حساب';
  }
  if (raw.includes('auth/weak-password')) {
    return 'كلمة المرور ضعيفة — اختر كلمة أطول';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'البريد مكتوب غلط — راجعه وحاول تاني';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'مفيش اتصال — شوف النت عندك وحاول تاني';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'محاولات كثيرة في وقت قصير — انتظر قليلاً ثم حاول مجدداً';
  }
  if (raw.includes('auth/web-storage-unsupported')) {
    return 'المتصفح منع حفظ دخولك — اسمح بحفظ الدخول\nللموقع ده وحاول تاني';
  }
  if (raw.includes('auth/account-exists-with-different-credential')) {
    return 'هذا البريد مسجّل بطريقة دخول مختلفة — جرّب\nالطريقة التي سجّلت بها أول مرة';
  }
  if (
    raw.includes(API_KEY_REFERRER_BLOCKED) ||
    raw.includes('auth/api-key-not-valid') ||
    raw.includes('API_KEY_HTTP_REFERRER_BLOCKED') ||
    raw.includes('requests-from-referer')
  ) {
    return 'دخول Google محجوب هنا — العب كضيف الآن';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'الدخول بحساب Google غير مفعّل على هذا الرابط\nبعد — العب كضيف أو جرّب رابط الجمهور';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'المتصفح منع نافذة الدخول — اسمح بالنوافذ المنبثقة\nلهذا الموقع وحاول مجدداً';
  }
  if (
    raw.includes('auth/popup-closed-by-user') ||
    raw.includes('auth/cancelled-popup-request')
  ) {
    return 'أُغلقت نافذة الدخول قبل إتمامها — حاول مجدداً';
  }
  if (raw.includes(CELL_TAKEN_ERROR) || raw.includes('تعذر حجز موقع')) {
    return 'تعذر حجز موقع لمملكتك في العالم المشترك — حاول مجدداً';
  }
  return fallbackAr;
}
