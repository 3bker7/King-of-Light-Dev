// Noor Al-Shaab — IN-APP UPDATE GUARD probe (headless, injectable deps).
// Run: bun tests/update-guard-test.ts
//
// The defect: Brave Android restores a suspended tab's snapshot after
// >1h away; the running OLD build never revalidates (no navigation),
// so the owner sees the stale build until a manual refresh. The server
// half is already correct (entry HTML max-age=0 + hashed assets). This
// probe pins the in-app half: on visibility-return after a long hide,
// and on a periodic tick, compare the live entry stamp to the running
// one and reload ONLY on a confirmed change.
import {
  createUpdateGuard,
  extractEntryStamp,
  UPDATE_GUARD_HIDDEN_THRESHOLD_MS,
  UPDATE_GUARD_INTERVAL_MS,
} from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const RUNNING = 'index-AAAA1111.js';
const LIVE_NEW = 'index-BBBB2222.js';

function makeGuard(opts: {
  live: string | null | Error;
  busy?: boolean;
}) {
  let reloads = 0;
  let fetches = 0;
  let clock = 1_000_000;
  const state = { busy: opts.busy ?? false, live: opts.live };
  const guard = createUpdateGuard({
    runningStamp: RUNNING,
    fetchLiveStamp: async () => {
      fetches++;
      if (state.live instanceof Error) throw state.live;
      return state.live;
    },
    reload: () => { reloads++; },
    isBusy: () => state.busy,
    now: () => clock,
  });
  return {
    guard, state,
    reloads: () => reloads,
    fetches: () => fetches,
    advance: (ms: number) => { clock += ms; },
  };
}

async function main() {
  // ---------- Stamp extraction ----------
  check(
    'stamp: extracted from built entry HTML',
    extractEntryStamp('<script type="module" crossorigin src="/assets/index-KE-EgUhB.js"></script>') === 'index-KE-EgUhB.js',
  );
  check(
    'stamp: extracted from the running module URL',
    extractEntryStamp('https://nourelsh3b.pages.dev/assets/index-KE-EgUhB.js') === 'index-KE-EgUhB.js',
  );
  check('stamp: dev HTML (unhashed /src entry) yields null — guard inert in dev',
    extractEntryStamp('<script type="module" src="/src/main.tsx"></script>') === null);
  check('stamp: garbage yields null', extractEntryStamp('hello world') === null);

  // ---------- Thresholds are the stated working values ----------
  check('threshold: hidden > 5 minutes triggers a check', UPDATE_GUARD_HIDDEN_THRESHOLD_MS === 5 * 60_000);
  check('threshold: periodic check every 60 seconds (owner stale-tab 2026-12-10)', UPDATE_GUARD_INTERVAL_MS === 60_000);

  // ---------- (a) matching stamps: ZERO reloads ----------
  {
    const h = makeGuard({ live: RUNNING });
    h.guard.onHidden();
    h.advance(2 * 3600_000); // owner away 2h
    await h.guard.onVisible();
    await h.guard.check(); // interval tick
    await h.guard.check();
    check('(a) matching stamps: zero reloads', h.reloads() === 0, `reloads=${h.reloads()}`);
    check('(a) matching stamps: checks did fetch', h.fetches() >= 2, `fetches=${h.fetches()}`);
  }

  // ---------- short hide: no check at all ----------
  {
    const h = makeGuard({ live: LIVE_NEW });
    h.guard.onHidden();
    h.advance(60_000); // 1 minute — below threshold
    await h.guard.onVisible();
    check('short hide (<5m): no fetch, no reload', h.fetches() === 0 && h.reloads() === 0,
      `fetches=${h.fetches()} reloads=${h.reloads()}`);
  }

  // ---------- (b) changed stamp: exactly ONE reload ----------
  {
    const h = makeGuard({ live: LIVE_NEW });
    h.guard.onHidden();
    h.advance(2 * 3600_000);
    await h.guard.onVisible();
    await h.guard.check();
    await h.guard.check();
    check('(b) changed stamp: exactly one reload', h.reloads() === 1, `reloads=${h.reloads()}`);
  }

  // ---------- (c) fetch failure: zero reloads, no throw ----------
  {
    const h = makeGuard({ live: new Error('offline') });
    let threw = false;
    try {
      h.guard.onHidden();
      h.advance(2 * 3600_000);
      await h.guard.onVisible();
      await h.guard.check();
    } catch { threw = true; }
    check('(c) fetch failure: no throw', !threw);
    check('(c) fetch failure: zero reloads', h.reloads() === 0, `reloads=${h.reloads()}`);
  }
  {
    // null stamp (unparseable / non-OK response) is also a no-op
    const h = makeGuard({ live: null });
    await h.guard.check();
    check('(c) null live stamp: zero reloads', h.reloads() === 0);
  }

  // ---------- (d) busy: reload DEFERRED, fires on next clear check ----------
  {
    const h = makeGuard({ live: LIVE_NEW, busy: true });
    h.guard.onHidden();
    h.advance(2 * 3600_000);
    await h.guard.onVisible();
    check('(d) busy: reload deferred', h.reloads() === 0, `reloads=${h.reloads()}`);
    check('(d) busy: change remembered as pending', h.guard.hasPendingUpdate() === true);
    h.state.busy = false;
    await h.guard.check(); // V3.408: interval tick mid-play never reloads
    check('(d) clear mid-play: still no reload', h.reloads() === 0, `reloads=${h.reloads()}`);
    h.guard.onHidden();
    h.advance(2 * 3600_000);
    await h.guard.onVisible(); // return from long hide earns it
    check('(d) clear: deferred reload fires exactly once', h.reloads() === 1, `reloads=${h.reloads()}`);
    check('(d) clear: pending consumed', h.guard.hasPendingUpdate() === false);
  }

  console.log(`\n==== UPDATE GUARD RESULT: ${pass} passed, ${fail} failed ====`);
  if (fail > 0) process.exit(1);
}

void main();
