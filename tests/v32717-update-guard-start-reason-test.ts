// V3.2717: update-guard start-reason diagnostic (ChatGPT spec).
// Instinct measured the guard GET / at 2459ms while worldReady was
// 3765ms, and nothing named WHY startOnce fired that early. Exactly
// one 'update-guard-start' event at the first startOnce, reason from
// the actual call source (world-ready / world-error / ready-flag /
// error-flag / fallback), monotonic performance.now stamps (same
// clock as Boot Timing), getStartMs at the actual GET start, both
// flags set = explicit flagConflict, and zero behaviour change:
// same GET timing, 8s timeout, 30s fallback, no polling, same
// visibilitychange / pendingLongHide / reload law.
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
  events: { type: string; detail: StartDetail }[];
  intervalFn: Listener | null;
  timeoutFn: Listener | null;
  timeoutMs: number | null;
  fetches: number;
  fetchAtMs: number | null;
  flushes: number;
  reloads: number;
  liveStamp: string;
  fakeWindow: Record<string, unknown>;
  dispatchWin: (type: string) => void;
  dispatchVis: (state: string) => void;
}

// Monotonic fake clock: every performance.now() call advances 7ms,
// so stamp ORDER is provable, not just non-decreasing.
let clockMs = 1000;
const realPerformance = globalThis.performance;
(globalThis as Record<string, unknown>).performance = {
  now: () => { clockMs += 7; return clockMs; },
};

function makeHarness(liveStamp: string): Harness {
  const h: Harness = {
    winListeners: new Map(), docListeners: new Map(), events: [],
    intervalFn: null, timeoutFn: null, timeoutMs: null,
    fetches: 0, fetchAtMs: null, flushes: 0, reloads: 0, liveStamp,
    fakeWindow: {},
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
    dispatchEvent: (ev: { type: string; detail: StartDetail }) => {
      h.events.push({ type: ev.type, detail: ev.detail });
      return true;
    },
    setInterval: (fn: Listener) => { h.intervalFn = fn; return 1; },
    setTimeout: (fn: Listener, ms: number) => { h.timeoutFn = fn; h.timeoutMs = ms; return 2; },
    clearTimeout: () => { h.timeoutFn = null; },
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
    querySelector: () => ({ src: 'https://dev.example/assets/index-AAAA1111.js' }),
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
  const mod = await import(`../src/game/updateGuard?case=${caseNo}`);
  mod.installUpdateGuard(() => { h.flushes += 1; return true; });
  await tick();
  return mod;
}
const startEvents = (h: Harness) =>
  h.events.filter((e) => e.type === 'update-guard-start');
function expectOneStart(h: Harness, reason: string, label: string) {
  const evs = startEvents(h);
  ok(evs.length === 1, `${label}: exactly one update-guard-start, got ${evs.length}`);
  const d = evs[0]?.detail;
  ok(d?.reason === reason, `${label}: reason ${reason}, got ${d?.reason}`);
  ok(typeof d?.startReasonMs === 'number' && typeof d?.getStartMs === 'number',
    `${label}: both stamps present`);
  ok((d?.startReasonMs ?? Infinity) <= (d?.getStartMs ?? -Infinity),
    `${label}: startReasonMs <= getStartMs (${d?.startReasonMs} <= ${d?.getStartMs})`);
  ok((d?.getStartMs ?? Infinity) <= (h.fetchAtMs ?? -Infinity),
    `${label}: getStartMs at actual GET start (${d?.getStartMs} <= fetch ${h.fetchAtMs})`);
  ok(h.fakeWindow.__noorUpdateGuardStart === d,
    `${label}: window.__noorUpdateGuardStart is the same diagnostic`);
  return d;
}

// Case 1: world-ready event is the named source.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  ok(startEvents(h).length === 0 && h.fetches === 0, 'case1: nothing before start');
  h.dispatchWin('noor:world-ready');
  await tick(); await tick();
  const d = expectOneStart(h, 'world-ready', 'case1');
  ok(d.flagConflict === false, 'case1: no flag conflict');
  ok(h.fetches === 1 && h.reloads === 0, 'case1: one GET, same stamp no reload');
}

// Case 2: world-error event is the named source.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  h.dispatchWin('noor:world-error');
  await tick(); await tick();
  const d = expectOneStart(h, 'world-error', 'case2');
  ok(d.flagConflict === false, 'case2: no flag conflict');
  ok(h.fetches === 1, 'case2: one GET');
}

// Case 3: ready flag already set at install.
{
  const h = makeHarness('index-AAAA1111.js');
  h.fakeWindow.__noorWorldReady = true;
  await install(h);
  await tick();
  expectOneStart(h, 'ready-flag', 'case3');
  ok(h.fetches === 1 && h.timeoutFn === null, 'case3: immediate one GET, no fallback armed');
}

// Case 4: error flag already set at install.
{
  const h = makeHarness('index-AAAA1111.js');
  h.fakeWindow.__noorWorldError = true;
  await install(h);
  await tick();
  expectOneStart(h, 'error-flag', 'case4');
  ok(h.fetches === 1 && h.timeoutFn === null, 'case4: immediate one GET, no fallback armed');
}

// Case 5: fallback fires once at exactly 30000ms.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  ok(h.timeoutMs === 30_000, `case5: fallback armed 30000ms, got ${h.timeoutMs}`);
  ok(startEvents(h).length === 0 && h.fetches === 0, 'case5: gated before fallback');
  h.timeoutFn?.();
  await tick(); await tick();
  expectOneStart(h, 'fallback', 'case5');
  ok(h.fetches === 1, 'case5: fallback one GET');
}

// Case 6: both flags set = explicit diagnostic conflict, behaviour
// unchanged (still starts once, one GET, never silently resolved).
{
  const h = makeHarness('index-AAAA1111.js');
  h.fakeWindow.__noorWorldReady = true;
  h.fakeWindow.__noorWorldError = true;
  await install(h);
  await tick();
  const d = expectOneStart(h, 'ready-flag', 'case6');
  ok(d.flagConflict === true, 'case6: flagConflict explicit true');
  ok(h.fetches === 1 && h.reloads === 0, 'case6: behaviour unchanged, one GET');
}

// Case 7: exactly one event even if every source fires after start.
{
  const h = makeHarness('index-BBBB2222.js');
  await install(h);
  const fallback = h.timeoutFn;
  h.dispatchWin('noor:world-ready');
  h.dispatchWin('noor:world-error');
  fallback?.();
  await tick(); await tick();
  expectOneStart(h, 'world-ready', 'case7');
  ok(h.fetches === 1, `case7: still one GET, got ${h.fetches}`);
  ok(h.reloads === 0 && h.flushes === 0,
    'case7: diff stamp at start records pending only, no reload');
}

// Case 8: stamps are monotonic performance.now (Boot Timing clock),
// strictly ordered reason -> GET -> fetch under the advancing clock.
{
  const h = makeHarness('index-AAAA1111.js');
  await install(h);
  const before = clockMs;
  h.dispatchWin('noor:world-ready');
  await tick(); await tick();
  const d = expectOneStart(h, 'world-ready', 'case8');
  ok(d.startReasonMs > before, 'case8: startReasonMs from monotonic clock at start');
  ok(d.startReasonMs < (d.getStartMs ?? 0), 'case8: reason stamp before GET stamp');
  ok((d.getStartMs ?? Infinity) < (h.fetchAtMs ?? 0),
    'case8: GET stamp taken before fetch invocation completes');
}

// Case 9: zero extra GET / zero polling across a long session shape:
// start check + short hide = still one GET, no interval ever.
{
  const h = makeHarness('index-AAAA1111.js');
  const realNow = Date.now;
  let now = 3_000_000;
  Date.now = () => now;
  try {
    await install(h);
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    h.dispatchVis('hidden');
    now += 60_000;
    h.dispatchVis('visible');
    await tick(); await tick();
    ok(h.fetches === 1, `case9: short hide adds no GET, got ${h.fetches}`);
    ok(h.intervalFn === null, 'case9: no interval/polling');
    ok(startEvents(h).length === 1, 'case9: still exactly one start event');
  } finally { Date.now = realNow; }
}

// Case 10: long hide BEFORE start still earns the reload at start
// (pendingLongHide law unchanged) and names the real source.
{
  const h = makeHarness('index-BBBB2222.js');
  const realNow = Date.now;
  let now = 4_000_000;
  Date.now = () => now;
  try {
    await install(h);
    h.dispatchVis('hidden');
    now += 6 * 60_000;
    h.dispatchVis('visible');
    await tick();
    ok(h.fetches === 0 && startEvents(h).length === 0,
      'case10: long hide before start fetches/emits nothing');
    h.dispatchWin('noor:world-error');
    await tick(); await tick();
    expectOneStart(h, 'world-error', 'case10');
    ok(h.fetches === 1 && h.flushes === 1 && h.reloads === 1,
      `case10: pendingLongHide consumed flush+reload once, got ${h.fetches}/${h.flushes}/${h.reloads}`);
  } finally { Date.now = realNow; }
}

// Case 11: long-hide return AFTER start still checks+reloads, and
// does not emit a second start event or move getStartMs.
{
  const h = makeHarness('index-BBBB2222.js');
  const realNow = Date.now;
  let now = 5_000_000;
  Date.now = () => now;
  try {
    await install(h);
    h.dispatchWin('noor:world-ready');
    await tick(); await tick();
    const d = expectOneStart(h, 'world-ready', 'case11');
    const firstGetMs = d.getStartMs;
    h.dispatchVis('hidden');
    now += 6 * 60_000;
    h.dispatchVis('visible');
    await tick(); await tick();
    ok(h.fetches === 2 && h.reloads === 1,
      `case11: long-hide check+reload preserved, got ${h.fetches}/${h.reloads}`);
    ok(startEvents(h).length === 1 && d.getStartMs === firstGetMs,
      'case11: no second event, getStartMs unmoved');
  } finally { Date.now = realNow; }
}

// Case 12: source pins — version, event name, five reasons, no
// behaviour constants moved, test registered in the curated suite.
{
  const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
  ok(src.includes("GAME_VERSION = 'V3.2731'"), 'case12: version V3.2731');
  ok(src.includes("'update-guard-start'"), 'case12: event named update-guard-start');
  for (const r of ['world-ready', 'world-error', 'ready-flag', 'error-flag', 'fallback']) {
    ok(src.includes(`'${r}'`), `case12: reason ${r} named in source`);
  }
  ok(/UPDATE_GUARD_START_FALLBACK_MS = 30_000/.test(src), 'case12: fallback still 30s');
  ok(/UPDATE_GUARD_FETCH_TIMEOUT_MS = 8_000/.test(src), 'case12: fetch timeout still 8s');
  ok(/UPDATE_GUARD_HIDDEN_THRESHOLD_MS = 5 \* 60_000/.test(src),
    'case12: hidden threshold still 5min');
  ok(!src.includes('setInterval'), 'case12: no polling interval');
  ok(src.includes('visibilitychange'), 'case12: visibilitychange preserved');
  ok(src.includes('performance.now'), 'case12: monotonic performance.now stamps');
  const runner = readFileSync(new URL('../scripts/run-tests.mjs', import.meta.url), 'utf8');
  ok(runner.includes('tests/v32717-update-guard-start-reason-test.ts'),
    'case12: guard registered in curated suite');
}

(globalThis as Record<string, unknown>).performance = realPerformance;
console.log(`v32717-update-guard-start-reason 12 cases ${checks}/${checks}`);
