// V3.2713: update guard startOnce gate. Before world-ready/world-error
// (or the 30s fallback) there must be NO interval, NO entry fetch, NO
// flush and NO reload — a long-hide return before start only records
// pendingLongHide, consumed by the first check at start.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const tick = () => new Promise((r) => setTimeout(r, 0));

type Listener = () => void;
interface Harness {
  winListeners: Map<string, { fn: Listener; once: boolean }[]>;
  docListeners: Map<string, Listener[]>;
  intervalFn: Listener | null;
  timeoutFn: Listener | null;
  timeoutMs: number | null;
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
    intervalFn: null, timeoutFn: null, timeoutMs: null,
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
    setInterval: (fn: Listener) => { h.intervalFn = fn; return 1; },
    setTimeout: (fn: Listener, ms: number) => { h.timeoutFn = fn; h.timeoutMs = ms; return 2; },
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

// Case 1: long hide before start => zero fetch/flush/reload/interval;
// world-ready then consumes pendingLongHide with ONE allowReload check.
{
  const h = makeHarness('index-BBBB2222.js'); // live != running
  const realNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    await install(h);
    ok(h.fetches === 0, 'no fetch at mount');
    ok(h.intervalFn === null, 'no interval before start');
    ok(h.timeoutMs === 30_000, `fallback armed 30s, got ${h.timeoutMs}`);
    h.dispatchVis('hidden');
    now += 6 * 60_000; // > 5min threshold
    h.dispatchVis('visible');
    await tick();
    ok(h.fetches === 0 && h.flushes === 0 && h.reloads === 0,
      `long hide before start: no fetch/flush/reload, got ${h.fetches}/${h.flushes}/${h.reloads}`);
    ok(h.intervalFn === null, 'still no interval before start');
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    ok(h.fetches === 1, `first check at start, got ${h.fetches}`);
    ok(h.flushes === 1 && h.reloads === 1,
      `pendingLongHide consumed: flush+reload once, got ${h.flushes}/${h.reloads}`);
    ok(h.intervalFn !== null, 'interval installed at start');
    ok(h.timeoutFn === null, 'fallback cleared at start');
    // startOnce: error + fallback after start must not refetch/reinstall.
    h.dispatchWin('noor:world-error');
    await tick();
    ok(h.fetches === 1, 'world-error after start is inert');
  } finally { Date.now = realNow; }
}

// Case 2: world-error alone starts (same stamp => no reload).
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  ok(h.fetches === 0 && h.intervalFn === null, 'case2 gated before error');
  h.dispatchWin('noor:world-error');
  await tick(); await tick();
  ok(h.fetches === 1 && h.reloads === 0, 'world-error starts one check');
  ok(h.intervalFn !== null, 'case2 interval at start');
}

// Case 3: fallback timeout alone starts.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  ok(h.timeoutFn !== null, 'case3 fallback armed');
  h.timeoutFn?.();
  await tick(); await tick();
  ok(h.fetches === 1, 'fallback starts one check');
  ok(h.intervalFn !== null, 'case3 interval at start');
}

// Case 4: short hide before start does not earn reload at start.
{
  const h = makeHarness('index-BBBB2222.js');
  const realNow = Date.now;
  let now = 2_000_000;
  Date.now = () => now;
  try {
    await install(h);
    h.dispatchVis('hidden');
    now += 60_000;
    h.dispatchVis('visible');
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    ok(h.fetches === 1 && h.reloads === 0 && h.flushes === 0,
      'short hide: first check records pending only');
  } finally { Date.now = realNow; }
}

// Source pins.
const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(src.includes('pendingLongHide'), 'pendingLongHide named');
ok(src.includes("'noor:world-error'"), 'world-error listened');
ok(src.includes('__noorWorldError'), 'already-errored world handled');
ok(!/window\.setInterval\(\(\) => \{\s*void guard\.check\(\);\s*\}, UPDATE_GUARD_INTERVAL_MS\);\s*\}/.test(src)
  || src.includes('startOnce'), 'interval only inside startOnce');

console.log(`v32713-update-guard-start-once ${checks}/${checks}`);
