// V3.2709: the update guard's first entry-HTML fetch must not compete
// with the entry gate (Resource Timing V3.2706: a full GET / landed
// during boot). It defers to 'noor:world-ready'; the 60s interval and
// the long-hide visibility path stay installed immediately.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

type Listener = () => void;
const winListeners = new Map<string, { fn: Listener; once: boolean }[]>();
const docListeners = new Map<string, Listener[]>();
let intervalFn: Listener | null = null;
let fetches = 0;

const fakeWindow: Record<string, unknown> = {
  __noorWorldReady: undefined,
  addEventListener: (type: string, fn: Listener, opts?: { once?: boolean }) => {
    const arr = winListeners.get(type) ?? [];
    arr.push({ fn, once: opts?.once === true });
    winListeners.set(type, arr);
  },
  removeEventListener: (type: string, fn: Listener) => {
    winListeners.set(type, (winListeners.get(type) ?? []).filter((l) => l.fn !== fn));
  },
  setInterval: (fn: Listener) => { intervalFn = fn; return 1; },
  setTimeout: () => 2,
  clearTimeout: () => {},
  sessionStorage: { getItem: () => null, setItem: () => {} },
  location: { reload: () => { throw new Error('must not reload'); } },
};
const fakeDocument: Record<string, unknown> = {
  visibilityState: 'visible',
  addEventListener: (type: string, fn: Listener) => {
    const arr = docListeners.get(type) ?? [];
    arr.push(fn);
    docListeners.set(type, arr);
  },
  querySelector: () => ({ src: 'https://dev.example/assets/index-AAAA1111.js' }),
};
(globalThis as Record<string, unknown>).window = fakeWindow;
(globalThis as Record<string, unknown>).document = fakeDocument;
(globalThis as Record<string, unknown>).fetch = async (url: string) => {
  fetches += 1;
  assert.equal(url, '/');
  return { ok: true, text: async () => '<script src="/assets/index-AAAA1111.js"></script>' };
};

const { installUpdateGuard } = await import('../src/game/updateGuard');
installUpdateGuard(() => true);
await Promise.resolve();
ok(fetches === 0, `no entry fetch before world-ready, got ${fetches}`);
ok((docListeners.get('visibilitychange') ?? []).length === 1, 'visibility path installed immediately');
ok(intervalFn === null, 'V3.2713: no interval before startOnce');

const ready = winListeners.get('noor:world-ready') ?? [];
ok(ready.length === 1, 'exactly one world-ready listener');
for (const l of [...ready]) l.fn();
await new Promise((r) => setTimeout(r, 0));
ok(fetches === 1, `first check fires on world-ready, got ${fetches}`);

// once-only: a second dispatch must not refetch (listener removed by
// { once: true } in a real browser; emulate that removal here).
winListeners.set('noor:world-ready', ready.filter((l) => !l.once));
for (const l of winListeners.get('noor:world-ready') ?? []) l.fn();
await new Promise((r) => setTimeout(r, 0));
ok(fetches === 1, `world-ready check is once-only, got ${fetches}`);

ok(intervalFn !== null, 'interval installed at startOnce');
// interval safety net still checks after start.
intervalFn?.();
await new Promise((r) => setTimeout(r, 0));
ok(fetches === 2, `interval check still runs, got ${fetches}`);

// source pins: already-ready world checks immediately (no missed event),
// and the boot-time unconditional check is gone.
const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(src.includes('__noorWorldReady'), 'already-ready world handled');
ok(src.includes("'noor:world-ready'"), 'world-ready event named');
ok(src.includes('startOnce'), 'startOnce gate present');

console.log(`v32709-update-guard-world-ready ${checks}/${checks}`);
