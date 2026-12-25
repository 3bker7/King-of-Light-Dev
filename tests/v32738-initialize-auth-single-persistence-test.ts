// V3.2739 — initializeAuth with one persistence.
// Instinct V3.2737: persistence dominated auth-warm
// (cold median 3460.6/3634.2ms = 95.2%, warm
// 3300.9/3307.7ms = 99.8%), bimodal slow
// 3300.9-4010.4ms in 6/10 and fast 364.1-374.5ms
// in 4/10, ready 10/10, timeout 0/10. getAuth()
// defaults to IndexedDB first, so awaiting
// setPersistence(browserLocalPersistence) queued
// behind IndexedDB search/probe/migration. Build
// Auth once with browserLocalPersistence only and
// keep browserPopupRedirectResolver for Google
// popup/redirect. No cap/face/save/identity/
// economy/movement/player-word change.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS } from '../src/components/bootMilestone';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

const firebase = readFileSync('src/net/firebase.ts', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const authAt = firebase.indexOf(
  'export async function getFirebaseAuthServices');
const fullAt = firebase.indexOf(
  'export async function getFirebaseServices');
const authFn = authAt >= 0 && fullAt > authAt
  ? firebase.slice(authAt, fullAt) : '';

ok('auth services function found', authFn.length > 0);
ok('initializeAuth imported from firebase/auth module',
  authFn.includes('initializeAuth,'));
ok('browserLocalPersistence imported',
  authFn.includes('browserLocalPersistence,'));
ok('browserPopupRedirectResolver imported',
  authFn.includes('browserPopupRedirectResolver,'));
ok('getAuth retained only for already-initialized fallback',
  authFn.includes('getAuth,'));
ok('setPersistence removed from auth path',
  !authFn.includes('setPersistence'));
ok('indexedDB persistence never named in auth path',
  !authFn.includes('indexedDBLocalPersistence'));
ok('single browserLocal persistence configured',
  /persistence:\s*browserLocalPersistence\s*,/.test(authFn));
ok('popup redirect resolver configured',
  /popupRedirectResolver:\s*browserPopupRedirectResolver\s*,/
    .test(authFn));
ok('initializeAuth constructs auth',
  authFn.includes('auth = initializeAuth(app, {'));

const appCheckAt = authFn.indexOf("'firebase/app-check'");
const initializeAt = authFn.indexOf('auth = initializeAuth(app, {');
ok('AppCheck still before Auth construction',
  appCheckAt >= 0 && initializeAt > appCheckAt);

const persistenceStart = authFn.indexOf(
  "recordBootUnitStart('auth-warm-persistence');");
const persistenceReady = authFn.indexOf(
  "recordBootUnitSettle('auth-warm-persistence', 'ready');");
const persistenceFailed = authFn.indexOf(
  "recordBootUnitSettle('auth-warm-persistence', 'failed');");
const cachedAt = authFn.indexOf(
  'cachedAuthServices = { app, auth };');
ok('persistence row wraps synchronous initializeAuth',
  persistenceStart >= 0 && persistenceStart < initializeAt
  && persistenceReady > initializeAt
  && persistenceReady < cachedAt);
ok('persistence row settles failed on throw',
  persistenceFailed > persistenceReady
  && persistenceFailed < cachedAt);

ok('already-initialized alone falls back to existing auth',
  authFn.includes("err?.code === 'auth/already-initialized'")
  && authFn.includes('auth = getAuth(app);'));
ok('other initialize errors rethrow',
  /else \{[\s\S]*?recordBootUnitSettle\('auth-warm-persistence', 'failed'\);[\s\S]*?throw err;/.test(authFn));
ok('diagnostic rows remain outside BOOT_UNITS',
  !BOOT_UNITS.some((u) => u.id.startsWith('auth-warm-')));
ok('warm still unawaited in main',
  !main.includes('await warmFirebaseAuthServices'));
ok('no early subscribe in main',
  !main.includes('subscribeAuthState'));
ok('auth caps unchanged 2500 face / 5000 step',
  entry.includes('2500ms slow-connection')
  && entry.includes('AUTH_STEP_CLOSE_CAP_MS = 5000'));
ok('guard registered in CURATED',
  readFileSync('scripts/run-tests.mjs', 'utf8').includes(
    "'tests/v32738-initialize-auth-single-persistence-test.ts'"));
ok('version V3.2739',
  readFileSync('src/game/updateGuard.ts', 'utf8')
    .includes("GAME_VERSION = 'V3.2739'"));

console.log(fail ? `${fail} FAIL (${pass} pass)`
  : `v32738 ok ${pass}/${pass}`);
if (fail) process.exit(1);
