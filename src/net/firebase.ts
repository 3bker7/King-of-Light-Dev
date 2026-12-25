import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { firebaseConfig, type FirebaseWebConfig } from './firebaseConfig';
import {
  recordBootUnitSettle,
  recordBootUnitStart,
} from '../components/bootMilestone';

export interface FirebaseAuthServices {
  app: FirebaseApp;
  auth: Auth;
}

export interface FirebaseServices extends FirebaseAuthServices {
  db: Firestore;
}

function hasValidFirebaseConfig(
  cfg: FirebaseWebConfig | null
): cfg is FirebaseWebConfig {
  if (!cfg) return false;
  return (
    typeof cfg.apiKey === 'string' &&
    cfg.apiKey.trim().length > 0 &&
    typeof cfg.authDomain === 'string' &&
    cfg.authDomain.trim().length > 0 &&
    typeof cfg.projectId === 'string' &&
    cfg.projectId.trim().length > 0 &&
    typeof cfg.appId === 'string' &&
    cfg.appId.trim().length > 0
  );
}

/**
 * Element 0.1 & Harden 0:
 * True ONLY when a non-null, populated Firebase config is present.
 * When false, ZERO Firebase SDK modules are loaded or initialized.
 */
export function isOnlineWorldEnabled(): boolean {
  return hasValidFirebaseConfig(firebaseConfig);
}

/**
 * AUD-16 (client half): App Check attestation, initialized only
 * when a reCAPTCHA v3 site key is configured at build time
 * (VITE_FIREBASE_APPCHECK_SITE_KEY). This makes the honest client
 * SEND App Check tokens; it enforces nothing by itself. Enforcement
 * is a Firebase console switch (App Check -> Firestore/Auth ->
 * Enforce) that must be flipped only after the keyed build is live
 * and token metrics look clean, or every existing client is locked
 * out. Until then direct Firestore access remains possible for a
 * signed-in account and rules are the only barrier — App Check is
 * a cost/abuse barrier, never a substitute for server authority.
 */
export function appCheckSiteKey(): string | null {
  const key = import.meta.env?.VITE_FIREBASE_APPCHECK_SITE_KEY;
  return typeof key === 'string' && key.trim().length > 0 ? key.trim() : null;
}

export function isAppCheckConfigured(): boolean {
  return appCheckSiteKey() !== null;
}

let authServicesPromise:
  Promise<FirebaseAuthServices | null> | null = null;
let cachedAuthServices: FirebaseAuthServices | null = null;
let servicesPromise: Promise<FirebaseServices | null> | null = null;
let cachedServices: FirebaseServices | null = null;

/**
 * V3.2685 entry performance: auth restore/sign-in
 * never reads a document, so it must not wait for
 * the Firestore chunk. Lazy-initializes Firebase
 * App + Auth ONLY when firebaseConfig is non-null;
 * dynamic imports guarantee that in local mode
 * (firebaseConfig = null), nothing network-bound
 * is imported or executed at module load.
 */
export async function getFirebaseAuthServices():
  Promise<FirebaseAuthServices | null> {
  if (!hasValidFirebaseConfig(firebaseConfig)) {
    return null;
  }
  if (cachedAuthServices) {
    return cachedAuthServices;
  }
  if (!authServicesPromise) {
    authServicesPromise = (async () => {
      // V3.2737 diagnostic only: Instinct V3.2736 showed
      // the warm leg itself holding ~3.6s in 10/10 runs
      // (auth-warm ends 1ms before auth). Split its three
      // awaited pieces so the holder is named before any
      // preload/early-subscribe change. Rows are outside
      // BOOT_UNITS: no percent/gate/cap/face change, and
      // every failure still rethrows into the same reset.
      recordBootUnitStart('auth-warm-import');
      let appModule: typeof import('firebase/app');
      let authModule: typeof import('firebase/auth');
      try {
        [appModule, authModule] = await Promise.all([
          import('firebase/app'),
          import('firebase/auth'),
        ]);
        recordBootUnitSettle('auth-warm-import', 'ready');
      } catch (err) {
        recordBootUnitSettle('auth-warm-import', 'failed');
        throw err;
      }
      const { getApps, initializeApp } = appModule;
      const { getAuth, browserLocalPersistence, setPersistence } =
        authModule;

      const existing = getApps();
      const app =
        existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
      const siteKey = appCheckSiteKey();
      if (siteKey) {
        // Before Auth use, so its requests carry tokens.
        // A configured-but-broken key fails closed (online world
        // unavailable) rather than silently running unattested.
        // The diagnostic row starts only in this branch, so
        // its absence proves no key was configured.
        recordBootUnitStart('auth-warm-appcheck');
        try {
          const { initializeAppCheck, ReCaptchaV3Provider } = await import(
            'firebase/app-check'
          );
          initializeAppCheck(app, {
            provider: new ReCaptchaV3Provider(siteKey),
            isTokenAutoRefreshEnabled: true,
          });
          recordBootUnitSettle('auth-warm-appcheck', 'ready');
        } catch (err) {
          recordBootUnitSettle('auth-warm-appcheck', 'failed');
          throw err;
        }
      }
      const auth = getAuth(app);
      // Pin local persistence explicitly: the SDK default is already
      // browserLocalPersistence, but pinning it here means no future SDK
      // change can silently move the session to session-only / in-memory.
      // Runs before any sign-in call (services initialise first). If the
      // browser has disabled storage it throws auth/web-storage-unsupported,
      // which playerAuthErrorAr already maps to plain Arabic.
      recordBootUnitStart('auth-warm-persistence');
      try {
        await setPersistence(auth, browserLocalPersistence);
        recordBootUnitSettle('auth-warm-persistence', 'ready');
      } catch (err) {
        recordBootUnitSettle('auth-warm-persistence', 'failed');
        throw err;
      }
      cachedAuthServices = { app, auth };
      return cachedAuthServices;
    })().catch((err) => {
      authServicesPromise = null;
      throw err;
    });
  }
  return authServicesPromise;
}

/** Fire-and-forget auth warm-up for boot: starts
 *  App+Auth while the save prepares; a failure is
 *  left for the entry subscription's own retry.
 *  V3.2736: the promise is returned only so boot can
 *  time this leg (auth-warm diagnostic); callers must
 *  not await it, and rejection still resets the
 *  services promise for the entry retry. */
export function warmFirebaseAuthServices(): Promise<void> {
  if (!isOnlineWorldEnabled()) return Promise.resolve();
  return getFirebaseAuthServices().then(() => undefined);
}

/**
 * Full services for document callers: reuse the
 * auth path (same app/auth/App Check/persistence),
 * then add Firestore only when db is actually
 * needed.
 */
export async function getFirebaseServices(): Promise<FirebaseServices | null> {
  if (!hasValidFirebaseConfig(firebaseConfig)) {
    return null;
  }
  if (cachedServices) {
    return cachedServices;
  }
  if (!servicesPromise) {
    servicesPromise = (async () => {
      const authServices = await getFirebaseAuthServices();
      if (!authServices) return null;
      const { getFirestore } = await import('firebase/firestore');
      const db = getFirestore(authServices.app);
      cachedServices = { ...authServices, db };
      return cachedServices;
    })().catch((err) => {
      servicesPromise = null;
      throw err;
    });
  }
  return servicesPromise;
}

export function getCachedFirebaseServices(): FirebaseServices | null {
  return cachedServices;
}
