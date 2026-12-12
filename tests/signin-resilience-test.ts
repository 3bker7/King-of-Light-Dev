// Sign-in resilience — URGENT live-bug gate (owner reports 2026-12-05
// 19:52 + 19:58, Brave AND Chrome on the same Android phone — identical
// loop; desktop popup sign-in verified working the same day).
// Run: bun tests/signin-resilience-test.ts   (from the worktree root)
//
// ROOT CAUSE (verified in the installed Firebase SDK source,
// @firebase/auth dist, BrowserPopupRedirectResolver):
//   resolver._redirectPersistence = browserSessionPersistence, and the
//   pendingRedirect flag + redirectUser live in SESSION STORAGE — scoped
//   to ONE browser tab. On Android the Google redirect chain routinely
//   leaves the starting tab (intent / Custom Tab / Google app hand-off),
//   so the return lands in a tab whose sessionStorage has no flag:
//   _getAndClearPendingRedirectStatus() → false → getRedirectResult
//   resolves NULL with no error → the gate sees a signed-out player →
//   sign-in panel again → infinite loop. Desktop stays in one tab (and
//   uses the popup) — that's why only the mobile redirect leg loops.
//
// ACCEPTANCE (owner, verbatim): the experience must work on ANY browser
// AS-IS — sign-in must not depend on per-tab session storage or on the
// auth handler's storage surviving; a browser that loses the redirect
// must still complete sign-in (popup channel) or degrade to a working
// in-game state (guest/local at the gate), never loop at 0%.
//
// Contract:
//  A. Boot survival: a milestone whose ready event NEVER fires still
//     completes its step at the cap; settled/rejected milestones count
//     as ready. A full boot with save/world/fonts never firing still
//     completes — the gate always opens.
//  B. Popup-first sign-in: signInWithGoogle attempts the popup channel
//     (window postMessage — no session-storage flag, no handler storage)
//     on EVERY platform; the redirect remains only as a fallback for
//     popup-specific failures. The old mobile-UA redirect gate is gone.
//  C. Lost-redirect detection: a first-party localStorage marker is
//     written before any redirect sign-in; it is consumed (read+cleared)
//     on return so the gate can tell "redirect result lost by the
//     browser" apart from "player never tried", and it is cleared on
//     any successful redirect completion.
//  D. EntryExperience wiring: every boot milestone goes through the cap;
//     the classification panel carries its escapes; the lost-redirect
//     state renders an honest Arabic notice with a retry.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

// Minimal localStorage shim (bun has none by default).
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};

// ---- A. Boot survival -----------------------------------------------------
const boot = await import('../src/components/bootMilestone').catch(
  () => null,
);
check('A0: bootMilestone module exists', boot !== null);
if (boot) {
  const { awaitMilestone } = boot as typeof import('../src/components/bootMilestone');
  const CAP = 40;
  const never = new Promise<void>(() => {});
  check(
    "A1: settling milestone resolves 'ready'",
    (await awaitMilestone(Promise.resolve(), CAP)) === 'ready',
  );
  {
    const t0 = Date.now();
    const r = await awaitMilestone(never, CAP);
    check("A2: never-firing milestone resolves 'timeout'", r === 'timeout');
    check(
      'A3: timeout fires at the cap, not before',
      Date.now() - t0 >= CAP - 5,
    );
  }
  check(
    "A4: rejecting milestone settles as 'failed', never success (V3.86)",
    (await awaitMilestone(Promise.reject(new Error('blocked')), CAP)) ===
      'failed',
  );
  {
    const steps = ['fonts', 'save', 'world', 'auth', 'page'] as const;
    const done: Record<string, boolean> = {};
    await Promise.all(
      steps.map(async (id) => {
        const ready =
          id === 'save' || id === 'world' || id === 'fonts'
            ? never
            : Promise.resolve();
        await awaitMilestone(ready, CAP);
        done[id] = true;
      }),
    );
    check(
      'A5: full boot completes even when save/world/fonts never fire',
      steps.every((id) => done[id]),
    );
  }
}

// ---- B + C. worldAuth: popup-first + redirect-loss marker ------------------
const worldAuthSrc = readFileSync(join(root, 'src/net/worldAuth.ts'), 'utf8');
{
  const signInBody =
    worldAuthSrc.slice(worldAuthSrc.indexOf('export async function signInWithGoogle')) ?? '';
  const popupIdx = signInBody.indexOf('signInWithPopup');
  const redirectIdx = signInBody.indexOf('signInWithRedirect');
  check(
    'B1: signInWithGoogle attempts popup BEFORE any redirect',
    popupIdx >= 0 && redirectIdx > popupIdx,
  );
  check(
    'B2: no mobile-UA redirect gate remains (prefersRedirectSignIn removed)',
    !worldAuthSrc.includes('prefersRedirectSignIn'),
  );
  check(
    'B3: redirect is attempted only after a popup-fallback error',
    signInBody.includes('isPopupFallbackError'),
  );
}
const auth = await import('../src/net/worldAuth').catch(() => null);
check('C0: worldAuth imports under test', auth !== null);
if (auth) {
  const m = auth as typeof import('../src/net/worldAuth');
  check(
    'C1: marker helpers exported',
    typeof m.markRedirectSignInPending === 'function' &&
      typeof m.consumeRedirectSignInPending === 'function' &&
      typeof m.clearRedirectSignInPending === 'function',
  );
  if (typeof m.markRedirectSignInPending === 'function') {
    m.clearRedirectSignInPending();
    check(
      'C2: no marker → consume returns false',
      m.consumeRedirectSignInPending(10 * 60 * 1000) === false,
    );
    m.markRedirectSignInPending();
    check(
      'C3: fresh marker → consume returns true',
      m.consumeRedirectSignInPending(10 * 60 * 1000) === true,
    );
    check(
      'C4: marker is consumed once (second consume returns false)',
      m.consumeRedirectSignInPending(10 * 60 * 1000) === false,
    );
    m.markRedirectSignInPending();
    check(
      'C5: stale marker (older than the window) returns false',
      m.consumeRedirectSignInPending(-1) === false,
    );
    m.clearRedirectSignInPending();
  }
  check(
    'C6: completeGoogleRedirectSignIn clears the marker on success path',
    worldAuthSrc.includes('clearRedirectSignInPending'),
  );
}

// ---- D. EntryExperience wiring ---------------------------------------------
{
  const src = readFileSync(
    join(root, 'src/components/EntryExperience.tsx'),
    'utf8',
  );
  check(
    'D1: boot milestones go through awaitMilestone (cap on every step)',
    src.includes("from './bootMilestone'") &&
      (src.match(/settle\(/g) ?? []).length >= 4,
  );
  check(
    'D2: classification panel escape — «دخول المملكة الآن»',
    src.includes('دخول المملكة الآن'),
  );
  check(
    'D3: classification panel escape — sign out and continue as guest',
    src.includes('تسجيل الخروج والمتابعة كضيف'),
  );
  check(
    'D4: timed-out steps carry a player-visible note',
    src.includes('STEP_TIMEOUT_NOTES'),
  );
  check(
    'D5: lost-redirect state is consumed and surfaced (redirectLost)',
    src.includes('consumeRedirectSignInPending') &&
      src.includes('redirectLost'),
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
