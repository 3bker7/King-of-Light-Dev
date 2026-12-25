// V3.2720: getStartMs must stamp the ACTUAL guard GET start.
// V3.2717 stamped it before dispatching 'update-guard-start' and
// before guard.check(), so a slow synchronous listener inflated
// the stamp->fetch gap, and a disabled guard (no running stamp,
// check returns 'disabled' with zero GETs) still claimed a GET
// start that never happened. Fix: stamp from a callback invoked
// immediately before fetch('/'), consumed once for the pending
// start detail; dispatch the event after check()'s synchronous
// portion so listeners see the final stamp or null. No GET =>
// getStartMs stays null. Zero behaviour change otherwise.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const tick = () => new Promise((r) => setTimeout(r, 0));

type Listener = (ev?: unknown) => void;
interface StartDetail {
  reason: string;
  startReasonMs: number;
  getStartMs: number | null;
  flagConflict: boolean;
}
interface Harness {
  winListeners: Map<string, { fn: Listener; once: boolean }[]>;
  docListeners: Map<string, Listener[]>;
  events: { type: string; detail: StartDetail; fetchesAtDispatch: number }[];
  fetches: number;
  fetchAtMs: number | null;
  reloads: number;
  liveStamp: string;
  scriptSrc: string | null;
  fakeWindow: Record<string, unknown>;
  dispatchWin: (type: string) => void;
  dispatchVis: (state: string) => void;
}

// Monotonic fake clock: every performance.now() advances 7ms.
let clockMs = 1000;
const realPerformance = globalThis.performance;
(globalThis as Record<string, unknown>).performance = {
  now: () => { clockMs += 7; return clockMs; },
};

function makeHarness(liveStamp: string, scriptSrc: string | null): Harness {
  const h: Harness = {
    winListeners: new Map(), docListeners: new Map(), events: [],
    fetches: 0, fetchAtMs: null, reloads: 0, liveStamp, scriptSrc,
    fakeWindow: {},
    dispatchWin(type) {
      const arr = h.winListeners.get(type) ?? [];
      for (const l of [...arr]) l.fn();
      h.winListeners.set(type, arr.filter((l) => !l.once));
    },
    dispatchVis(state) {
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
    dispatchEvent: (ev: { type: string; detail: StartDetail }) => {
      h.events.push({ type: ev.type, detail: ev.detail, fetchesAtDispatch: h.fetches });
      for (const l of [...(h.winListeners.get(ev.type) ?? [])]) l.fn(ev);
      return true;
    },
    setInterval: () => 1,
    setTimeout: () => 2,
    clearTimeout: () => {},
    sessionStorage: { getItem: () => null, setItem: () => {} },
    location: { reload: () => { h.reloads += 1; } },
  };
  h.fakeWindow = fakeWindow;
  const fakeDocument: Record<string, unknown> = {
    visibilityState: 'visible',
    addEventListener: (type: string, fn: Listener) => {
      const arr = h.docListeners.get(type) ?? [];
      arr.push(fn);
      h.docListeners.set(type, arr);
    },
    querySelector: () => (h.scriptSrc ? { src: h.scriptSrc } : null),
  };
  (globalThis as Record<string, unknown>).window = fakeWindow;
  (globalThis as Record<string, unknown>).document = fakeDocument;
  (globalThis as Record<string, unknown>).fetch = async (url: string) => {
    h.fetches += 1;
    h.fetchAtMs = performance.now();
    assert.equal(url, '/');
    return { ok: true, text: async () => `<script src="/assets/${h.liveStamp}"></script>` };
  };
  return h;
}

let caseNo = 0;
async function install(h: Harness) {
  caseNo += 1;
  const mod = await import(`../src/game/updateGuard?case=${100 + caseNo}`);
  mod.installUpdateGuard(() => true);
  await tick();
  return mod;
}
const startEvents = (h: Harness) =>
  h.events.filter((e) => e.type === 'update-guard-start');

// Case 1: event dispatched after the GET actually started, stamp
// immediately before fetch invocation (one 7ms clock step).
{
  const h = makeHarness('index-AAAA1111.js', 'https://dev.example/assets/index-AAAA1111.js');
  await install(h);
  h.dispatchWin('noor:world-ready');
  await tick(); await tick();
  const evs = startEvents(h);
  ok(evs.length === 1, `case1: exactly one start event, got ${evs.length}`);
  ok(evs[0].fetchesAtDispatch === 1,
    `case1: GET already started when event dispatched, fetches=${evs[0].fetchesAtDispatch}`);
  const d = evs[0].detail;
  ok(typeof d.getStartMs === 'number', 'case1: getStartMs stamped');
  ok(d.startReasonMs <= (d.getStartMs ?? -Infinity), 'case1: reason <= getStart');
  ok((h.fetchAtMs ?? 0) - (d.getStartMs ?? 0) === 7,
    `case1: stamp immediately before fetch (gap ${(h.fetchAtMs ?? 0) - (d.getStartMs ?? 0)}ms)`);
  ok(h.fakeWindow.__noorUpdateGuardStart === d, 'case1: window diagnostic is same detail');
}

// Case 2: a slow synchronous listener cannot inflate stamp->fetch.
{
  const h = makeHarness('index-AAAA1111.js', 'https://dev.example/assets/index-AAAA1111.js');
  await install(h);
  h.fakeWindow.addEventListener('update-guard-start', () => {
    for (let i = 0; i < 500; i += 1) performance.now();
  });
  h.dispatchWin('noor:world-ready');
  await tick(); await tick();
  const d = startEvents(h)[0].detail;
  ok((h.fetchAtMs ?? 0) - (d.getStartMs ?? 0) === 7,
    `case2: slow listener outside stamp->fetch gap (gap ${(h.fetchAtMs ?? 0) - (d.getStartMs ?? 0)}ms)`);
  ok(h.fetches === 1, 'case2: one GET');
}

// Case 3: disabled guard (no running stamp) => zero GETs and
// getStartMs stays null; the reason event is still honest, once.
{
  const h = makeHarness('index-AAAA1111.js', null);
  await install(h);
  h.dispatchWin('noor:world-ready');
  await tick(); await tick();
  const evs = startEvents(h);
  ok(evs.length === 1 && evs[0].detail.reason === 'world-ready',
    'case3: one honest reason event');
  ok(h.fetches === 0, `case3: disabled guard fetches nothing, got ${h.fetches}`);
  ok(evs[0].detail.getStartMs === null,
    `case3: no GET => getStartMs null, got ${evs[0].detail.getStartMs}`);
}

// Case 4: long-hide GET after start does not move getStartMs and
// emits no second event; reload law preserved.
{
  const h = makeHarness('index-BBBB2222.js', 'https://dev.example/assets/index-AAAA1111.js');
  const realNow = Date.now;
  let now = 6_000_000;
  Date.now = () => now;
  try {
    await install(h);
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    const d = startEvents(h)[0].detail;
    const first = d.getStartMs;
    ok(typeof first === 'number' && h.fetches === 1, 'case4: start GET stamped once');
    h.dispatchVis('hidden');
    now += 6 * 60_000;
    h.dispatchVis('visible');
    await tick(); await tick();
    ok(h.fetches === 2 && h.reloads === 1,
      `case4: long-hide check+reload preserved, got ${h.fetches}/${h.reloads}`);
    ok(startEvents(h).length === 1 && d.getStartMs === first,
      'case4: no second event, getStartMs unmoved');
  } finally { Date.now = realNow; }
}

// Case 5: source pins — version, callback stamp, constants unmoved.
{
  const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
  ok(src.includes("GAME_VERSION = 'V3.2740'"), 'case5: version V3.2740');
  ok(src.includes('onFetchStart'), 'case5: stamp callback named onFetchStart');
  ok(/UPDATE_GUARD_START_FALLBACK_MS = 30_000/.test(src), 'case5: fallback still 30s');
  ok(/UPDATE_GUARD_FETCH_TIMEOUT_MS = 8_000/.test(src), 'case5: fetch timeout still 8s');
  ok(!src.includes('setInterval'), 'case5: no polling interval');
  const runner = readFileSync(new URL('../scripts/run-tests.mjs', import.meta.url), 'utf8');
  ok(runner.includes('tests/v32719-update-guard-get-start-test.ts'),
    'case5: guard registered in curated suite');
}

(globalThis as Record<string, unknown>).performance = realPerformance;
console.log(`v32719-update-guard-get-start 5 cases ${checks}/${checks}`);
