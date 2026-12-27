// PREPARED GUARD — AUTH SUBSCRIPTION CLEANUP RACE, CORRECTED SPEC
// (2026-12-25). Not in the repo and NOT run in this preparation.
// Reference head: dev V3.2740 commit e68afbf8, live verified;
// public V0.08 untouched. Specs:
//   hidden_files/auth-lifecycle-corrected-spec-2026-12-25.md
//     (GO narrow spec, HOLD execution; THIRD, after Release then
//     Import; supersedes the old slice spec — nothing is executed
//     from the old one)
//   hidden_files/auth-lifecycle-slice-spec-2026-12-25.md
//     (superseded; read only for the documented anchors: the
//     EntryExperience callback/promise sites, the 2500ms face
//     timer vs 5000ms close/restore cap, and §8's
//     SOURCE_COUPLED_LIFECYCLE ruling)
// Execution stays parked alone until Ahmed's word: no local game
// code touched, no push/publish/Firebase/GitHub API in preparing
// this file.
//
// The one proven defect (corrected spec §2, line evidence relayed
// from ChatGPT verification, NOT read locally here):
// EntryExperience.tsx:598-599, 637-639, 671-677 cleanup/unsubscribe
// sites and worldAuth.ts:285-290 subscription side; the callback
// at EntryExperience.tsx:599-640 has no `cancelled` check, so it
// can run after cleanup and mutate a dead component, or a
// subscription completing after cleanup is never unsubscribed.
// Warm auth is ALREADY implemented (main.tsx, tests v32735/v32737)
// and is not rebuilt or touched by this slice (corrected spec §1).
//
// Fix shape this guard accepts (corrected spec §3, smallest only):
//   1. A late unsubscribe is executed immediately on arrival if
//      cleanup already happened; never stored in a list that will
//      not be cleaned again.
//   2. The callback checks `cancelled` first; after cleanup it
//      returns at once — no state update, no ready settle, no
//      identity application. While the effect lives it passes
//      normally, including a legitimate UID switch.
//   3. Cleanup/unsubscribe are idempotent: repeats neither throw
//      nor cancel a newer live subscription.
//   4. No touch: retry, both timeouts, redirect, warm auth.
//
// SOURCE-COUPLED by design (corrected spec §4 + old spec §8): this
// guard imports the actually-extracted production lifecycle unit
// and drives IT. There is no rewritten simulation of the logic in
// this file — the old auth-lifecycle-test.ts.prepared simulation
// (including its never-incremented duplicateIdentityApplications /
// activeUidSwitchesRejected counters, always 0 by construction) is
// explicitly NOT reused. The only test doubles here sit at the
// Firebase boundary (a deferred subscribe promise + a recording
// onAuth sink), so every counter below is an observation of the
// production unit's behavior and can genuinely fail.
//
// Timeout separation (face vs restore/close): the 2500ms face
// timer (BOOT_STEP_CAPS_MS.auth) and the 5000ms close/restore cap
// (AUTH_STEP_CLOSE_CAP_MS) must stay two separate timers with two
// separate constants. The lifecycle fix must not merge them, must
// not let the face timer cancel the subscription or mint auth
// truth (setAuthResolved), and cleanup must clear each timer
// separately. This guard asserts the separation as a preservation
// invariant only — corrected spec §3.4 forbids changing either
// timeout in this slice.
//
// Fail-before / pass-after: on the V3.2740 head this guard FAILS
// theoretically for two independent reasons — (a) the extracted
// production unit does not exist yet, so the import below is
// intentional red, and (b) the EntryExperience callback has no
// `cancelled` first statement and does not delegate to any such
// unit. After the §3 fix + smallest extraction it must PASS.
// Record both runs in the execution report; never claim from
// memory, and never weaken an assertion to make it pass.
//
// On implementation (only after Ahmed's word, third in order):
// rename to tests/v<version>-auth-lifecycle-corrected-test.ts, set
// GUARD_FILE, add to CURATED in scripts/run-tests.mjs at the
// chronological tail, resolve every VERIFY-AT-GATE below against
// the real source (plus the five pre-gate checks in
// prepared-guards-pre-gate-checklist-2026-12-25.md), run BEFORE
// the fix (must FAIL) and AFTER (all PASS), keep v32735/v32737
// green, one new stamp, dev only, literal live verification.
//
// VERIFY-AT-GATE list (explicit; every item also marked inline):
//  V1  Extracted unit name, module path, export form (named vs
//      default) — assumed createAuthSubscriptionLifecycle in
//      src/components/authSubscriptionLifecycle; adjust the import
//      and adapter only, never the assertions.
//  V2  Unit signature: options keys (subscribe/onAuth assumed),
//      auto-start on construction vs an explicit start(), and the
//      cleanup method name (cleanup assumed).
//  V3  subscribe contract: callback argument shape (user|null with
//      uid assumed) and promise resolving to the unsubscribe fn,
//      matching worldAuth.ts:285-290 at the gate head.
//  V4  EntryExperience delegation form: how the component imports
//      and constructs the unit, and whether any inline callback /
//      .then((fn) => ...) remains beside it (none may bypass the
//      unit's cancelled gate).
//  V5  Relayed line anchors re-matched literally at the gate head:
//      EntryExperience.tsx:598-599, 637-639, 671-677, callback
//      599-640, worldAuth.ts:285-290 (head may have moved past
//      V3.2740 by execution; re-anchor, do not assume).
//  V6  Face/restore timer anchors: which variable holds the
//      2500ms face timer vs the 5000ms close/restore cap, where
//      BOOT_STEP_CAPS_MS.auth and AUTH_STEP_CLOSE_CAP_MS are
//      defined and their literal values (2500/5000 relayed, not
//      read locally), and the cleanup clearTimeout list.
//  V7  Retry + redirect anchors (retryTimer,
//      completeGoogleRedirectSignIn assumed from the superseded
//      spec's guard) still present and untouched in scope.
//  V8  Warm-auth guard file names for v32735/v32737 in CURATED
//      (v32735-auth-warm-early-test.ts relayed; v32737 name not
//      relayed) — both must stay listed and green, untouched.
//  V9  GUARD_FILE renamed to the execution version and registered
//      once in CURATED before the curated check can pass.
//  V10 The two counters ChatGPT flagged from the pulse note
//      (corrected spec §6: it did not read the old .prepared
//      itself) re-verified at execution; this guard replaces them
//      with observed sink counts either way.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
// VERIFY-AT-GATE (V1): GAME_VERSION import path/form at the gate
// head (taken from the other prepared guards, not read locally).
import { createAuthSubscriptionLifecycle } from '../src/components/authSubscriptionLifecycle';
// VERIFY-AT-GATE (V1): unit name/path/export form assumed. This
// import is INTENTIONAL RED before the extraction exists; a
// missing module here is the fail-before evidence, not a typo to
// paper over with a local reimplementation.

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version stamp shape', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const GUARD_FILE = 'tests/v32744-auth-lifecycle-corrected-test.ts';
// VERIFY-AT-GATE (V9): GUARD_FILE renamed to the execution version
// and registered once in CURATED before this check can pass.
const curated = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', curated.includes(`'${GUARD_FILE}'`));

// Corrected spec §4 gate 4: warm-auth guards stay, untouched.
// VERIFY-AT-GATE (V8): exact v32735/v32737 file names in CURATED.
ok('warm-auth guard v32735 still curated', curated.includes('v32735'));
ok('warm-auth guard v32737 still curated', curated.includes('v32737'));

// ---------- 1) Source guard: delegation + timeout separation ----------
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

// Corrected spec §4 gate 1: production imports the extracted unit.
// VERIFY-AT-GATE (V4): import spelling and construction form.
ok('EntryExperience imports the extracted lifecycle unit',
  entry.includes('authSubscriptionLifecycle')
  && entry.includes('createAuthSubscriptionLifecycle'));
ok('EntryExperience constructs the lifecycle unit',
  count(entry, 'createAuthSubscriptionLifecycle(') >= 1);

// No inline subscription path may bypass the unit's cancelled
// gate: if an inline subscribeAuthState callback remains, its
// first statement must be the cancelled check (corrected §3.2).
// VERIFY-AT-GATE (V4/V5): subscribeAuthState anchor spelling and
// whether the inline callback survives the extraction at all.
const subscribeAnchor = 'void subscribeAuthState((u) => {';
if (entry.includes(subscribeAnchor)) {
  const at = entry.indexOf(subscribeAnchor);
  const body = entry.slice(at + subscribeAnchor.length, at + 400);
  const first = body.replace(/^(\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)+/, '').trimStart();
  ok('any remaining inline callback checks cancelled first',
    first.startsWith('if (cancelled) return;'),
    `first statement is: ${first.slice(0, 60)}`);
} else {
  ok('no inline subscribeAuthState callback bypasses the unit', true);
}

// --- Face timeout vs restore/close timeout: kept separate ---
// VERIFY-AT-GATE (V6): timer variable names, constant definition
// sites and literal values 2500/5000 re-matched at the gate head;
// the checks below key on the two distinct constants so a rename
// of variables alone does not fake a merge or a split.
const faceEnd = entry.indexOf('}, BOOT_STEP_CAPS_MS.auth);');
const closeEnd = entry.indexOf('}, AUTH_STEP_CLOSE_CAP_MS);');
ok('face timer (BOOT_STEP_CAPS_MS.auth) present', faceEnd > 0);
ok('restore/close cap (AUTH_STEP_CLOSE_CAP_MS) present', closeEnd > 0);
ok('face and restore/close timers are distinct sites',
  faceEnd > 0 && closeEnd > 0 && faceEnd !== closeEnd);

const timerBlock = (end: number) => {
  if (end <= 0) return '';
  const start = entry.lastIndexOf('window.setTimeout', end);
  return start >= 0 ? entry.slice(start, end) : '';
};
const faceBlock = timerBlock(faceEnd);
const closeBlock = timerBlock(closeEnd);
ok('face timer block found and does not use the restore/close cap',
  faceBlock.length > 0 && !faceBlock.includes('AUTH_STEP_CLOSE_CAP_MS'));
ok('restore/close block found and does not use the face cap',
  closeBlock.length > 0 && !closeBlock.includes('BOOT_STEP_CAPS_MS'));
ok('face timer never mints auth truth (no setAuthResolved)',
  faceBlock.length > 0 && !faceBlock.includes('setAuthResolved'));
ok('face timer does not cancel the subscription lifecycle',
  faceBlock.length > 0
  && !faceBlock.includes('cancelled = true')
  && !faceBlock.includes('.cleanup('));
ok('restore/close cap does not cancel the subscription lifecycle',
  closeBlock.length > 0
  && !closeBlock.includes('cancelled = true')
  && !closeBlock.includes('.cleanup('));

// Cleanup clears each timer separately (distinct clearTimeout
// targets), so neither timeout's teardown swallows the other's.
// VERIFY-AT-GATE (V6): cleanup block form and timer variable names.
const cleanupAt = entry.lastIndexOf('return () => {', entry.indexOf('window.clearTimeout(retryTimer);'));
const cleanupBlock = cleanupAt >= 0 ? entry.slice(cleanupAt, cleanupAt + 600) : '';
const cleared = [...cleanupBlock.matchAll(/clearTimeout\((\w+)\)/g)]
  .map((m) => m[1]);
ok('cleanup clears at least two distinct timers separately',
  new Set(cleared).size >= 2, `cleared=${cleared.join(',')}`);

// Corrected spec §3.4 / §4 gate 3: retry and redirect untouched
// (presence anchors; full scope-diff is an execution-report check).
// VERIFY-AT-GATE (V7): retryTimer / redirect anchor spellings.
ok('retry timer kept', entry.includes('retryTimer'));
ok('redirect leg kept', entry.includes('void completeGoogleRedirectSignIn()'));

// Duplicate ready settle across paths: out of scope for this
// slice (superseded spec §4), counted as INFO, never gated,
// never claimed fixed.
console.log(`INFO recordBootUnitSettle('auth', 'ready') occurrences: `
  + `${count(entry, "recordBootUnitSettle('auth', 'ready');")} (out of scope, not gated)`);

// ---------- 2) Behavior: drive the extracted production unit ----------
// Boundary doubles only: a deferred subscribe promise (the
// Firebase side) and a recording sink (the component side). All
// lifecycle logic under test is the imported production unit.
type AuthUser = { uid: string } | null;
// VERIFY-AT-GATE (V3): callback user shape (uid field) at the gate.

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

// One fake subscription channel: captures the unit's callback,
// resolves the unsubscribe fn only when the test says so.
function makeChannel() {
  const sub = deferred<() => void>();
  let callback: ((u: AuthUser) => void) | null = null;
  let unsubscribeCalls = 0;
  let subscribeCalls = 0;
  return {
    subscribe: (cb: (u: AuthUser) => void) => {
      subscribeCalls++;
      callback = cb;
      return sub.promise;
    },
    fire: (u: AuthUser) => { callback?.(u); },
    complete: () => sub.resolve(() => { unsubscribeCalls++; }),
    get unsubscribeCalls() { return unsubscribeCalls; },
    get subscribeCalls() { return subscribeCalls; },
  };
}

// Recording sink: every onAuth the unit lets through is observed.
// Counters are computed from this record, so they can fail.
function makeSink() {
  const applied: Array<string | null> = [];
  return {
    applied,
    onAuth: (u: AuthUser) => { applied.push(u ? u.uid : null); },
    duplicates: () => applied.filter((uid, i) => i > 0 && uid !== null
      && uid === applied[i - 1]).length,
  };
}

// Adapter: every assumed signature detail lives here (V2).
// VERIFY-AT-GATE (V2): options keys, auto-start vs start(), and
// the cleanup method name; adjust this adapter only.
function startLifecycle(channel: ReturnType<typeof makeChannel>,
  sink: ReturnType<typeof makeSink>) {
  const life: any = createAuthSubscriptionLifecycle({
    subscribe: channel.subscribe,
    onAuth: sink.onAuth,
  });
  if (typeof life?.start === 'function') life.start();
  return life as { cleanup: () => void };
}

// Every case runs exactly 60 ticks; counters are read only after
// tick 60. Two microtask yields per tick let deferred-promise
// handlers settle inside their tick. Deterministic: no wall clock,
// no network, no Firebase.
async function run60(schedule: Record<number, () => void>): Promise<number> {
  let ticks = 0;
  for (let t = 1; t <= 60; t++) {
    schedule[t]?.();
    ticks++;
    await Promise.resolve();
    await Promise.resolve();
  }
  return ticks;
}

function zeroAfterCleanup(name: string, sink: ReturnType<typeof makeSink>,
  appliedAtCleanup: number) {
  ok(`${name}: zero callbacks applied after cleanup`,
    sink.applied.length === appliedAtCleanup,
    `applied=${JSON.stringify(sink.applied)} atCleanup=${appliedAtCleanup}`);
}

// Case 1 (corrected §4.1): subscription completes before cleanup,
// then cleanup => exactly one real unsubscribe, none left active.
async function case1() {
  const ch = makeChannel(); const sink = makeSink();
  const life = startLifecycle(ch, sink);
  let atCleanup = -1;
  const ticks = await run60({
    5: () => ch.complete(),
    10: () => ch.fire({ uid: 'uid-A' }),
    20: () => { atCleanup = sink.applied.length; life.cleanup(); },
    30: () => ch.fire({ uid: 'uid-A' }),
  });
  ok('case1 complete-then-cleanup: 60 ticks', ticks === 60);
  ok('case1: unsubscribe exactly once', ch.unsubscribeCalls === 1,
    `calls=${ch.unsubscribeCalls}`);
  ok('case1: live callback applied before cleanup',
    sink.applied.length === 1 && sink.applied[0] === 'uid-A');
  zeroAfterCleanup('case1', sink, atCleanup);
}

// Case 2 (corrected §4.2): cleanup BEFORE the subscribe promise
// completes; the late unsubscribe fn is executed immediately on
// arrival — no subscription left without an unsubscribe.
async function case2() {
  const ch = makeChannel(); const sink = makeSink();
  const life = startLifecycle(ch, sink);
  let atCleanup = -1;
  const ticks = await run60({
    5: () => { atCleanup = sink.applied.length; life.cleanup(); },
    10: () => ch.complete(),
    15: () => ch.fire({ uid: 'uid-A' }),
    30: () => ch.fire({ uid: 'uid-A' }),
  });
  ok('case2 cleanup-before-complete: 60 ticks', ticks === 60);
  ok('case2: late unsubscribe executed exactly once on arrival',
    ch.unsubscribeCalls === 1, `calls=${ch.unsubscribeCalls}`);
  ok('case2: nothing applied, no ready settle after cleanup',
    sink.applied.length === 0, `applied=${JSON.stringify(sink.applied)}`);
  zeroAfterCleanup('case2', sink, atCleanup);
}

// Case 3 (corrected §4.3): callback after cleanup is muted —
// zero state updates, zero ready settles, no identity applied,
// for both a user and a null callback.
async function case3() {
  const ch = makeChannel(); const sink = makeSink();
  const life = startLifecycle(ch, sink);
  let atCleanup = -1;
  const ticks = await run60({
    5: () => ch.complete(),
    10: () => ch.fire({ uid: 'uid-A' }),
    20: () => { atCleanup = sink.applied.length; life.cleanup(); },
    25: () => ch.fire({ uid: 'uid-B' }),
    35: () => ch.fire(null),
    45: () => ch.fire({ uid: 'uid-B' }),
  });
  ok('case3 callback-after-cleanup: 60 ticks', ticks === 60);
  ok('case3: only the live uid-A was ever applied',
    JSON.stringify(sink.applied) === JSON.stringify(['uid-A']),
    `applied=${JSON.stringify(sink.applied)}`);
  zeroAfterCleanup('case3', sink, atCleanup);
  ok('case3: unsubscribe exactly once', ch.unsubscribeCalls === 1);
}

// Case 4 (corrected §4.4): callback while alive with a legitimate
// UID switch passes and applies normally; the switch is not
// rejected and no identity is applied twice.
async function case4() {
  const ch = makeChannel(); const sink = makeSink();
  const life = startLifecycle(ch, sink);
  const ticks = await run60({
    5: () => ch.complete(),
    10: () => ch.fire({ uid: 'uid-A' }),
    25: () => ch.fire({ uid: 'uid-B' }),
    40: () => life.cleanup(),
  });
  ok('case4 live uid switch: 60 ticks', ticks === 60);
  ok('case4: uid-A then uid-B both applied while alive',
    JSON.stringify(sink.applied) === JSON.stringify(['uid-A', 'uid-B']),
    `applied=${JSON.stringify(sink.applied)}`);
  ok('case4: zero duplicate identity applications (observed)',
    sink.duplicates() === 0, `duplicates=${sink.duplicates()}`);
  ok('case4: unsubscribe exactly once', ch.unsubscribeCalls === 1);
}

// Case 5 (corrected §4.5): repeated cleanup/unsubscribe is
// idempotent — no throw, no double-effect unsubscribe — on both
// the completed path and the late-arrival path.
async function case5() {
  const ch = makeChannel(); const sink = makeSink();
  const life = startLifecycle(ch, sink);
  const late = makeChannel(); const lateSink = makeSink();
  const lateLife = startLifecycle(late, lateSink);
  let throws = 0;
  const safe = (fn: () => void) => { try { fn(); } catch { throws++; } };
  const ticks = await run60({
    5: () => { ch.complete(); safe(() => lateLife.cleanup()); },
    10: () => ch.fire({ uid: 'uid-A' }),
    20: () => { safe(() => life.cleanup()); safe(() => life.cleanup()); },
    25: () => late.complete(),
    30: () => { safe(() => life.cleanup()); safe(() => lateLife.cleanup()); },
    40: () => { safe(() => lateLife.cleanup()); ch.fire({ uid: 'uid-B' }); },
  });
  ok('case5 idempotent cleanup: 60 ticks', ticks === 60);
  ok('case5: repeated cleanup never throws', throws === 0, `throws=${throws}`);
  ok('case5: completed path unsubscribed exactly once despite repeats',
    ch.unsubscribeCalls === 1, `calls=${ch.unsubscribeCalls}`);
  ok('case5: late path unsubscribed exactly once despite repeats',
    late.unsubscribeCalls === 1, `calls=${late.unsubscribeCalls}`);
  ok('case5: no callback applied after cleanup on either path',
    JSON.stringify(sink.applied) === JSON.stringify(['uid-A'])
    && lateSink.applied.length === 0);
}

// Case 6 (corrected §4.6): a late unsubscribe for an OLD
// subscription arriving after a NEW live subscription exists must
// not cancel the new one — instance isolation, no shared
// module-level cancelled state.
async function case6() {
  const oldCh = makeChannel(); const oldSink = makeSink();
  const oldLife = startLifecycle(oldCh, oldSink);
  const newCh = makeChannel(); const newSink = makeSink();
  let newLife: { cleanup: () => void } | null = null;
  const ticks = await run60({
    5: () => oldLife.cleanup(),
    10: () => { newLife = startLifecycle(newCh, newSink); },
    15: () => newCh.complete(),
    20: () => newCh.fire({ uid: 'uid-B' }),
    30: () => oldCh.complete(),
    40: () => newCh.fire({ uid: 'uid-C' }),
    50: () => newLife?.cleanup(),
  });
  ok('case6 late-old vs live-new: 60 ticks', ticks === 60);
  ok('case6: old late unsubscribe executed exactly once',
    oldCh.unsubscribeCalls === 1, `calls=${oldCh.unsubscribeCalls}`);
  ok('case6: new subscription survived the old late unsubscribe',
    JSON.stringify(newSink.applied) === JSON.stringify(['uid-B', 'uid-C']),
    `applied=${JSON.stringify(newSink.applied)}`);
  ok('case6: new unsubscribe only at its own cleanup, exactly once',
    newCh.unsubscribeCalls === 1, `calls=${newCh.unsubscribeCalls}`);
  ok('case6: old sink never applied anything', oldSink.applied.length === 0);
}

async function main() {
  await case1();
  await case2();
  await case3();
  await case4();
  await case5();
  await case6();
  // Corrected spec §4 gates 2-3 summary: zero working callbacks
  // after cleanup and zero subscriptions left without unsubscribe
  // are asserted per case above; scope (retry/timeouts/redirect/
  // warm auth untouched, frozen economy, no new player-face text)
  // is asserted by the source anchors above plus the execution
  // report's diff-scope check.
  console.log(fail ? `${fail} FAIL (${pass} pass)`
    : `auth-lifecycle-corrected ok ${pass}/${pass}`);
  if (fail) process.exit(1);
}

void main();
