import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { firebaseConfig, type FirebaseWebConfig } from './firebaseConfig';

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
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

let servicesPromise: Promise<FirebaseServices | null> | null = null;
let cachedServices: FirebaseServices | null = null;

/**
 * Lazy-initializes Firebase App, Auth, and Firestore ONLY when firebaseConfig is non-null.
 * Dynamic imports guarantee that in local mode (firebaseConfig = null), nothing network-bound
 * is imported or executed at module load.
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
      const [{ getApps, initializeApp }, { getAuth, browserLocalPersistence, setPersistence }, { getFirestore }] =
        await Promise.all([
          import('firebase/app'),
          import('firebase/auth'),
          import('firebase/firestore'),
        ]);

      const existing = getApps();
      const app =
        existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
      const siteKey = appCheckSiteKey();
      if (siteKey) {
        // Before Auth/Firestore use, so their requests carry tokens.
        // A configured-but-broken key fails closed (online world
        // unavailable) rather than silently running unattested.
        const { initializeAppCheck, ReCaptchaV3Provider } = await import(
          'firebase/app-check'
        );
        initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
      }
      const auth = getAuth(app);
      // Pin local persistence explicitly: the SDK default is already
      // browserLocalPersistence, but pinning it here means no future SDK
      // change can silently move the session to session-only / in-memory.
      // Runs before any sign-in call (services initialise first). If the
      // browser has disabled storage it throws auth/web-storage-unsupported,
      // which playerAuthErrorAr already maps to plain Arabic.
      await setPersistence(auth, browserLocalPersistence);
      const db = getFirestore(app);
      cachedServices = { app, auth, db };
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
