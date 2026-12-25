// V3.2737 — auth-warm split diagnostics only. Instinct
// V3.2736: auth median cold 3623.6 / warm 3671.3ms,
// ready 10/10, timeout 0/10; auth-warm ends 1ms before
// auth and auth-subscribe ends with it, so the warm leg
// dominates (~3.6s in all ten runs). Pre-registered rule:
// warm dominance -> split the warm leg diagnostically
// before any preload/early-subscribe behaviour change.
// Rows auth-warm-import / auth-warm-appcheck /
// auth-warm-persistence name the three awaited pieces of
// getFirebaseAuthServices; all outside BOOT_UNITS, so
// percent/gate/face/save/identity/economy/movement and
// every cap cannot change.
import { readFileSync } from 'node:fs';
import {
  BOOT_UNITS,
  createBootTimingRecorder,
  entryProgressDetail,
} from '../src/components/bootMilestone';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const firebase = readFileSync('src/net/firebase.ts', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');

// Recorder: the three split rows time independently and
// never enter the progress denominator.
let t = 100;
const rec = createBootTimingRecorder(() => t);
rec.start('auth-warm-import'); t = 400;
rec.settle('auth-warm-import', 'ready');
rec.start('auth-warm-persistence'); t = 3900;
rec.settle('auth-warm-persistence', 'ready');
const snap = rec.snapshot();
const imp = snap.find((r) => r.id === 'auth-warm-import');
const per = snap.find((r) => r.id === 'auth-warm-persistence');
ok('import row timed', imp?.startMs === 100 && imp?.durationMs === 300
  && imp?.outcome === 'ready');
ok('persistence row timed', per?.startMs === 400 && per?.durationMs === 3500
  && per?.outcome === 'ready');
ok('split rows outside BOOT_UNITS',
  !BOOT_UNITS.some((u) => u.id.startsWith('auth-warm-')));
ok('percent denominator unchanged',
  entryProgressDetail({}).totalUnits === BOOT_UNITS.length);

// Import leg wraps exactly the parallel SDK imports and
// rethrows on failure (services promise still resets).
const impStart = firebase.indexOf("recordBootUnitStart('auth-warm-import');");
const impAwait = firebase.indexOf("import('firebase/app')");
const impReady = firebase.indexOf("recordBootUnitSettle('auth-warm-import', 'ready');");
const impFailed = firebase.indexOf("recordBootUnitSettle('auth-warm-import', 'failed');");
ok('import leg starts before SDK imports',
  impStart >= 0 && impStart < impAwait);
ok('import leg settles ready after imports, failed on throw',
  impReady > impAwait && impFailed > impReady);

// AppCheck leg exists only inside the configured-key
// branch, so an absent row proves no key was configured.
const keyBranch = firebase.indexOf('if (siteKey) {');
const acStart = firebase.indexOf("recordBootUnitStart('auth-warm-appcheck');");
ok('appcheck leg only inside siteKey branch',
  acStart > keyBranch && acStart - keyBranch < 600);
ok('appcheck leg settles ready/failed',
  firebase.includes("recordBootUnitSettle('auth-warm-appcheck', 'ready');")
  && firebase.includes("recordBootUnitSettle('auth-warm-appcheck', 'failed');"));

// Persistence leg wraps exactly the awaited
// setPersistence call, still before services are cached.
const perStart = firebase.indexOf("recordBootUnitStart('auth-warm-persistence');");
const perAwait = firebase.indexOf('await setPersistence(auth, browserLocalPersistence);');
const perReady = firebase.indexOf("recordBootUnitSettle('auth-warm-persistence', 'ready');");
const cached = firebase.indexOf('cachedAuthServices = { app, auth };');
ok('persistence leg starts before setPersistence',
  perStart >= 0 && perStart < perAwait);
ok('persistence settles ready before caching services',
  perReady > perAwait && perReady < cached);
ok('persistence leg settles failed on throw',
  firebase.includes("recordBootUnitSettle('auth-warm-persistence', 'failed');"));

// No behaviour change: warm still unawaited, no early
// subscribe, caps untouched by this slice.
ok('warm still unawaited in main',
  !main.includes('await warmFirebaseAuthServices'));
ok('no early subscribe in main',
  !main.includes('subscribeAuthState'));
ok('version V3.2737',
  readFileSync('src/game/updateGuard.ts', 'utf8')
    .includes("GAME_VERSION = 'V3.2737'"));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32737 ok ${pass}/${pass}`);
if (fail) process.exit(1);
