// V3.2714: cancel the update guard's 60s periodic page fetch. The
// periodic check only recorded pendingStamp, which has no production
// consumer and never reloads mid-play; it cost a full no-store GET /
// (~5.1KB) every minute. Keep exactly two checks: the first at
// startOnce, and return from a long hide (stale-tab reload path).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const tick = () => new Promise((r) => setTimeout(r, 0));

type Listener = () => void;
interface Harness {
  winListeners: Map<string, { fn: Listener; once: boolean }[]>;
  docListeners: Map<string, Listener[]>;
  intervalCalls: number;
  timeoutFn: Listener | null;
  fetches: number;
  flushes: number;
  reloads: number;
  liveStamp: string;
  dispatchWin: (type: string) => void;
  dispatchVis: (state: string) => void;
}

function makeHarness(liveStamp: string): Harness {
  const h: Harness = {
    winListeners: new Map(), docListeners: new Map(),
    intervalCalls: 0, timeoutFn: null,
    fetches: 0, flushes: 0, reloads: 0, liveStamp,
    dispatchWin(type) {
      const arr = h.winListeners.get(type) ?? [];
      for (const l of [...arr]) l.fn();
      h.winListeners.set(type, arr.filter((l) => !l.once));
    },
    dispatchVis(state) {
      (globalThis as Record<string, unknown>).document = fakeDocument;
      fakeDocument.visibilityState = state;
      for (const fn of h.docListeners.get('visibilitychange') ?? []) fn();
    },
  };
  const fakeWindow: Record<string, unknown> = {
    __noorWorldReady: undefined,
    __noorWorldError: undefined,
    addEventListener: (type: string, fn: Listener, opts?: { once?: boolean }) => {
      const arr = h.winListeners.get(type) ?? [];
      arr.push({ fn, once: opts?.once === true });
      h.winListeners.set(type, arr);
    },
    removeEventListener: (type: string, fn: Listener) => {
      h.winListeners.set(type, (h.winListeners.get(type) ?? []).filter((l) => l.fn !== fn));
    },
    setInterval: () => { h.intervalCalls += 1; return 1; },
    setTimeout: (fn: Listener) => { h.timeoutFn = fn; return 2; },
    clearTimeout: () => { h.timeoutFn = null; },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    location: { reload: () => { h.reloads += 1; } },
  };
  const fakeDocument: Record<string, unknown> = {
    visibilityState: 'visible',
    addEventListener: (type: string, fn: Listener) => {
      const arr = h.docListeners.get(type) ?? [];
      arr.push(fn);
      h.docListeners.set(type, arr);
    },
    querySelector: () => ({ src: 'https://dev.example/assets/index-AAAA1111.js' }),
  };
  (globalThis as Record<string, unknown>).window = fakeWindow;
  (globalThis as Record<string, unknown>).document = fakeDocument;
  (globalThis as Record<string, unknown>).fetch = async (url: string) => {
    h.fetches += 1;
    assert.equal(url, '/');
    return { ok: true, text: async () => `<script src="/assets/${h.liveStamp}"></script>` };
  };
  return h;
}

let caseNo = 0;
async function install(h: Harness) {
  caseNo += 1;
  const mod = await import(`../src/game/updateGuard?case=${caseNo}`);
  mod.installUpdateGuard(() => { h.flushes += 1; return true; });
  await tick();
  return mod;
}

// Case 1: start check once, no interval ever; short hide fetches
// nothing; long hide still checks and reloads (stale-tab path intact).
{
  const h = makeHarness('index-AAAA1111.js'); // same stamp at start
  const realNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    await install(h);
    ok(h.fetches === 0 && h.intervalCalls === 0, 'gated before start');
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    ok(h.fetches === 1, `first check at start, got ${h.fetches}`);
    ok(h.intervalCalls === 0, `no periodic interval installed, got ${h.intervalCalls}`);
    ok(h.reloads === 0, 'same stamp: no reload');
    // Short hide: no fetch.
    h.dispatchVis('hidden');
    now += 60_000;
    h.dispatchVis('visible');
    await tick();
    ok(h.fetches === 1, 'short hide fetches nothing');
    // Long hide with a new build live: check + flush + reload.
    h.liveStamp = 'index-BBBB2222.js';
    h.dispatchVis('hidden');
    now += 6 * 60_000;
    h.dispatchVis('visible');
    await tick(); await tick();
    ok(h.fetches === 2, `long hide checks once, got ${h.fetches}`);
    ok(h.flushes === 1 && h.reloads === 1,
      `long hide flush+reload once, got ${h.flushes}/${h.reloads}`);
    ok(h.intervalCalls === 0, 'still no interval after long hide');
  } finally { Date.now = realNow; }
}

// Case 2: fallback start also installs no interval.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  h.timeoutFn?.();
  await tick(); await tick();
  ok(h.fetches === 1 && h.intervalCalls === 0, 'fallback start: one check, no interval');
}

// Source pins: periodic machinery gone, startOnce + long-hide kept.
const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(!src.includes('setInterval'), 'no setInterval in update guard');
ok(!src.includes('UPDATE_GUARD_INTERVAL_MS'), 'periodic interval constant removed');
ok(src.includes('startOnce'), 'startOnce gate kept');
ok(src.includes('UPDATE_GUARD_HIDDEN_THRESHOLD_MS'), 'long-hide threshold kept');
ok(src.includes('pendingLongHide'), 'pendingLongHide kept');

console.log(`v32714-update-guard-no-periodic-fetch ${checks}/${checks}`);
