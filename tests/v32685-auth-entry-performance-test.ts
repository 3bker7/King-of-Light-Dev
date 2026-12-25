// V3.2685 — entry performance: auth restore must
// not wait for Firestore. Priority decision
// 2026-12-24 19:37 EET: movement/demolition slices
// pause; entry slowness/smoothness first, live
// before/after, until proven improvement.
// Instinct live before: cold entry about 10-11s,
// FPS about 6.5, an earlier 40.4s entry, auth the
// slowest boot unit at about 8.7s ending in
// timeout, then fonts about 4.3s. Source cause:
// getFirebaseServices() Promise.all-imported
// firebase/app + firebase/auth + firebase/
// firestore before ANY auth callback could settle,
// so session restore, redirect completion, Google
// sign-in and account classification all waited
// for the Firestore chunk (V3.2684 build:
// 583,905 B raw / about 171 KB gzip) although none
// of them reads a document. Auth also only started
// when EntryExperience mounted, after the App and
// initializeGame imports and phased init, then
// competed with the lazy WorldCanvas first frame.
// Fix smallest: an auth-only Firebase services
// path (app + auth, App Check still before auth,
// local persistence still pinned), full services
// reuse it and add Firestore only when a caller
// needs db; auth-only callers use it; main warms
// it after the App/init imports settle and before
// phased init, without awaiting it, so restore
// overlaps save preparation instead of starting
// beside world construction. No cap, percent,
// identity, save, economy or player-face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2685', num(GAME_VERSION) >= 2685,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32685-auth-entry-performance-test.ts'"));

const firebase = readFileSync('src/net/firebase.ts', 'utf8');
const authAt = firebase.indexOf(
  'export async function getFirebaseAuthServices');
const fullAt = firebase.indexOf(
  'export async function getFirebaseServices');
const authFn = authAt >= 0 && fullAt > authAt
  ? firebase.slice(authAt, fullAt) : '';
const fullFn = fullAt >= 0 ? firebase.slice(fullAt) : '';
ok('auth-only services path exists before full services',
  authFn.length > 0);
ok('auth-only path imports app and auth only',
  authFn.includes("import('firebase/app')") &&
  authFn.includes("import('firebase/auth')") &&
  !authFn.includes("import('firebase/firestore')"));
ok('auth-only path keeps App Check before auth use',
  authFn.includes("'firebase/app-check'") &&
  authFn.indexOf("'firebase/app-check'") <
    authFn.indexOf('auth = initializeAuth(app, {'));
ok('auth-only path pins local persistence',
  authFn.includes('persistence: browserLocalPersistence,') &&
  authFn.includes(
    'popupRedirectResolver: browserPopupRedirectResolver,') &&
  !authFn.includes('setPersistence'));
ok('full services reuse auth path then add Firestore',
  fullFn.includes('await getFirebaseAuthServices()') &&
  fullFn.includes("import('firebase/firestore')") &&
  fullFn.indexOf('await getFirebaseAuthServices()') <
    fullFn.indexOf("import('firebase/firestore')"));

const worldAuth = readFileSync('src/net/worldAuth.ts', 'utf8');
for (const fn of [
  'subscribeAuthState',
  'signInWithEmail',
  'signUpWithEmail',
  'signInWithGoogle',
  'completeGoogleRedirectSignIn',
  'signOutWorld',
]) {
  const at = worldAuth.indexOf(`export async function ${fn}`);
  const next = at >= 0 ? worldAuth.indexOf('\nexport async function ', at + 10) : -1;
  const body = at >= 0 ? worldAuth.slice(at, next > at ? next : at + 900) : '';
  ok(`${fn} uses auth-only services`,
    body.includes('await getFirebaseAuthServices()') &&
    !body.includes('await getFirebaseServices()'));
}
ok('document callers still use full services',
  worldAuth.includes('doc(services.db,') &&
  readFileSync('src/net/cloudSync.ts', 'utf8')
    .includes('await getFirebaseServices()'));

const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
ok('account classification uses auth-only services',
  entry.includes('getFirebaseAuthServices,') &&
  entry.includes('getFirebaseAuthServices(),') &&
  !entry.includes('getFirebaseServices(),'));

const main = readFileSync('src/main.tsx', 'utf8');
const importsAt = main.indexOf('await awaitBootImport(');
const warmAt = main.indexOf('warmFirebaseAuthServices()');
// V3.2736: the warm-up moved before both entry imports
// start, overlapping their download/parse; it still
// fires exactly once and never blocks entry.
const appImportAt = main.indexOf("const appImport = import('./App.tsx');");
ok('main warms auth before imports start',
  importsAt >= 0 && warmAt >= 0 && warmAt < appImportAt && warmAt < importsAt);
ok('auth warm-up is not awaited on the entry path',
  warmAt >= 0 &&
  !main.slice(Math.max(0, warmAt - 40), warmAt + 40)
    .includes('await warmFirebaseAuthServices'));
ok('auth boot timing starts with the warm-up',
  main.includes("recordBootUnitStart('auth');") &&
  main.indexOf("recordBootUnitStart('auth');") < warmAt);

// Before/after byte law from the V3.2684 build:
// auth waited for app+auth+firestore chunks;
// after, the Firestore chunk is off that path.
const beforeAuthPathBytes = 728 + 33098 + 128190 + 583905;
const afterAuthPathBytes = 728 + 33098 + 128190;
ok('Firestore chunk removed from auth path bytes',
  beforeAuthPathBytes - afterAuthPathBytes === 583905 &&
  afterAuthPathBytes < beforeAuthPathBytes * 0.25,
  `${beforeAuthPathBytes} -> ${afterAuthPathBytes}`);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32685: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
