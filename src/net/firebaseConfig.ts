export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
}

/**
 * Firebase configuration for the Shared World + per-user cloud saves.
 *
 * WIRED 2026-12-05 (owner order: entry experience — Google login + per-user
 * saves). Project "King of Light" (king-of-light-5f457), Spark (free) plan,
 * Google sign-in provider enabled. The web apiKey is public by design and
 * is safe to ship ONLY because it is domain-restricted in the Google Cloud
 * Console by HTTP referrer to five entries (verified in the console on
 * 2026-12-05, and re-verified live by API probes the same evening —
 * files/signin-loop-fix-2026-12-05.md): http://localhost/*,
 * http://localhost:3000/*, https://3bker7.github.io/*,
 * https://king-of-light-5f457.firebaseapp.com/* and
 * https://nourelsh3b.pages.dev/*. nourelsh3b.pages.dev is likewise in
 * Firebase Auth's authorized domains. V3.22: dev-elsh3b.pages.dev
 * (development domain, created 2026-12-10) MUST also be added to BOTH
 * Firebase Auth authorized domains AND the API-key HTTP-referrer list,
 * or Google sign-in fails there (proven 2026-12-11: authorizedDomains alone
 * was NOT enough — identitytoolkit 403 until https://dev-elsh3b.pages.dev/*
 * is also in the API-key HTTP referrer list) while
 * guest play keeps working — code cannot grant itself that domain. The authDomain below is Firebase's
 * standard handler domain for THIS project — not a site of ours.
 *
 * GUEST MODE IS SACRED: a player who never signs in plays 100% locally,
 * exactly as before — the config only makes sign-in AVAILABLE. All online
 * behaviour stays behind `isOnlineWorldEnabled()` + an actual signed-in
 * user, and cloud saves live strictly under the owner's uid
 * (`cloudKingdoms/{uid}`, see FIRESTORE_RULES.md).
 *
 * To return to a pure-local build, set `firebaseConfig = null` below:
 * zero Firebase modules are then loaded and zero network requests made.
 */
export const firebaseConfig: FirebaseWebConfig | null = {
  apiKey: 'AIzaSyC2_obYdqIt3bvAD7RQgOEjFhtSxx4GaoY',
  authDomain: 'king-of-light-5f457.firebaseapp.com',
  projectId: 'king-of-light-5f457',
  storageBucket: 'king-of-light-5f457.firebasestorage.app',
  messagingSenderId: '772948303038',
  appId: '1:772948303038:web:85a944ef157374850352ef',
};
