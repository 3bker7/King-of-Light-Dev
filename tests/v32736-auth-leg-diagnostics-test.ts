// V3.2736 — auth leg diagnostics only. Instinct V3.2735:
// timeout 0/10 and warm moved early, but 2/5 cold auth
// durations stayed ~3.4s. The auth row mixes SDK warm-up,
// waiting for EntryExperience mount, and subscribe-to-first
// callback, so no behavioural fix is proven yet. Two
// diagnostic rows (auth-warm, auth-subscribe) name the legs;
// they are outside BOOT_UNITS, so percent/gate/face/save/
// identity/economy/movement cannot change.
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
const main = readFileSync('src/main.tsx', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const firebase = readFileSync('src/net/firebase.ts', 'utf8');

// Recorder: diagnostic rows appear in snapshot after the
// ordered units and never enter the progress denominator.
let t = 100;
const rec = createBootTimingRecorder(() => t);
rec.start('auth-warm'); t = 450; rec.settle('auth-warm', 'ready');
rec.start('auth-subscribe'); t = 900; rec.settle('auth-subscribe', 'ready');
const snap = rec.snapshot();
const warm = snap.find((r) => r.id === 'auth-warm');
const sub = snap.find((r) => r.id === 'auth-subscribe');
ok('auth-warm row timed', warm?.startMs === 100 && warm?.durationMs === 350
  && warm?.outcome === 'ready');
ok('auth-subscribe row timed', sub?.startMs === 450 && sub?.durationMs === 450
  && sub?.outcome === 'ready');
ok('diagnostics after ordered units',
  snap.findIndex((r) => r.id === 'auth-warm') >= BOOT_UNITS.length);
ok('diagnostics outside BOOT_UNITS',
  !BOOT_UNITS.some((u) => u.id === 'auth-warm' || u.id === 'auth-subscribe'));
ok('percent denominator unchanged',
  entryProgressDetail({}).totalUnits === BOOT_UNITS.length);

// Warm leg: starts with the warm call, settles on its
// promise, never awaited by boot.
ok('warm returns its promise for diagnostics',
  firebase.includes('export function warmFirebaseAuthServices(): Promise<void>')
  && firebase.includes('return getFirebaseAuthServices().then(() => undefined);'));
ok('main starts auth-warm before warm call',
  main.indexOf("recordBootUnitStart('auth-warm');") >= 0
  && main.indexOf("recordBootUnitStart('auth-warm');")
    < main.indexOf('warmFirebaseAuthServices()'));
ok('main settles auth-warm ready/failed, unawaited',
  main.includes("recordBootUnitSettle('auth-warm', 'ready')")
  && main.includes("recordBootUnitSettle('auth-warm', 'failed')")
  && !main.includes('await warmFirebaseAuthServices'));

// Subscribe leg: starts at the entry auth effect (online
// only), settles on first callback / final failure only.
const effectAt = entry.indexOf("recordBootUnitStart('auth');");
const subStartAt = entry.indexOf("recordBootUnitStart('auth-subscribe');");
ok('auth-subscribe starts in entry auth effect',
  subStartAt > effectAt && subStartAt - effectAt < 400);
ok('auth-subscribe settles on first callback',
  entry.includes("recordBootUnitSettle('auth-subscribe', 'ready');"));
ok('auth-subscribe settles failed on final rejection',
  entry.includes("recordBootUnitSettle('auth-subscribe', 'failed');"));
ok('no early subscribe in main',
  !main.includes('subscribeAuthState'));
ok('version V3.2739',
  readFileSync('src/game/updateGuard.ts', 'utf8')
    .includes("GAME_VERSION = 'V3.2739'"));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32736 ok ${pass}/${pass}`);
if (fail) process.exit(1);
