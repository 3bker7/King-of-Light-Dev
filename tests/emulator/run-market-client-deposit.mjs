// Runner for the client-path capped-deposit emulator proof.
// Bundles market-client-deposit-entry.ts (real src/net/worldMarket)
// with esbuild, transforming ONLY for this test bundle:
//   - SHARED_MARKET_INGRESS_CLOSED -> false (production stays true)
//   - src/net/firebase -> emulator services + signed-in test user
// Then runs the bundle against the emulators. Local only, demo
// project, no publish, no card:
//   npx firebase emulators:exec --only firestore,auth \
//     --project demo-noor-market \
//     "node tests/emulator/run-market-client-deposit.mjs"
// Env: MARKET_EMULATOR_HOST=host:port (firestore),
//      MARKET_AUTH_EMULATOR_HOST=host:port (auth).
// Proven 15/15 on 2026-12-15 (firebase-tools 13.29.1, Temurin
// JRE 21). Sandbox note: this VM's emulator only answers on IPv6,
// so firebase.json temporarily carried emulators host "::1",
// MARKET_EMULATOR_HOST=localhost:8080 /
// MARKET_AUTH_EMULATOR_HOST=localhost:9099 were set, proxy env
// unset, and the shim forces long polling (node gRPC RST_STREAMs
// here); on a normal machine none of that is needed.
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

const firestoreHost = process.env.MARKET_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const authHost = process.env.MARKET_AUTH_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const [fsHost, fsPort] = firestoreHost.replace(/^\[(.*)\]:(\d+)$/, '$1:$2').split(':').length > 2
  ? [firestoreHost.slice(1, firestoreHost.indexOf(']')), firestoreHost.slice(firestoreHost.indexOf(']:') + 2)]
  : firestoreHost.split(':');

const firebaseShim = `
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator } from 'firebase/firestore';
const app = initializeApp({ apiKey: 'demo', authDomain: 'demo.firebaseapp.com', projectId: 'demo-noor-market', appId: 'demo' });
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://${authHost}', { disableWarnings: true });
// Long polling: node gRPC to the emulator RST_STREAMs in this sandbox.
const db = initializeFirestore(app, { experimentalForceLongPolling: true });
connectFirestoreEmulator(db, ${JSON.stringify(fsHost)}, ${Number(fsPort)});
export function isOnlineWorldEnabled() { return true; }
export async function getFirebaseServices() { return { app, auth, db }; }
export function getCachedFirebaseServices() { return { app, auth, db }; }
export function appCheckSiteKey() { return null; }
export function isAppCheckConfigured() { return false; }
export async function ensureTestUser() {
  if (!auth.currentUser) await signInAnonymously(auth);
  return auth.currentUser.uid;
}
`;

const plugin = {
  name: 'emulator-test-shims',
  setup(b) {
    b.onLoad({ filter: /src\/net\/firebase\.ts$/ }, () => ({
      contents: firebaseShim, loader: 'ts',
    }));
    b.onLoad({ filter: /src\/net\/auditSecurity\.ts$/ }, (args) => {
      const src = readFileSync(args.path, 'utf8');
      const opened = src.replace(
        'export const SHARED_MARKET_INGRESS_CLOSED = true;',
        'export const SHARED_MARKET_INGRESS_CLOSED = false; // TEST BUNDLE ONLY',
      );
      if (opened === src) throw new Error('ingress flag transform failed');
      return { contents: opened, loader: 'ts' };
    });
  },
};

// Bundle inside the repo (gitignored tmp) with firebase packages
// external so Node resolves them from the repo node_modules.
const outfile = new URL('./.client-deposit-bundle.mjs', import.meta.url).pathname;
await build({
  entryPoints: [new URL('./market-client-deposit-entry.ts', import.meta.url).pathname],
  bundle: true, platform: 'node', format: 'esm', outfile,
  external: ['firebase', 'firebase/*'],
  plugins: [plugin], logLevel: 'warning',
});
const run = spawnSync(process.execPath, [outfile], { stdio: 'inherit' });
rmSync(outfile, { force: true });
process.exit(run.status ?? 1);
