// V3.2715: bound the update guard's live-entry fetch with a timeout.
// fetchLiveEntryStamp had no abort path: a hung GET / (or hung body
// read) kept createUpdateGuard's inFlight=true forever, so every
// later check — including the long-hide stale-tab reload — returned
// 'failed' without ever fetching again. The fetch must abort after
// UPDATE_GUARD_FETCH_TIMEOUT_MS and resolve null, freeing inFlight.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

const src = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(/UPDATE_GUARD_FETCH_TIMEOUT_MS\s*=\s*8_000/.test(src), 'timeout constant 8s');
ok(src.includes('new AbortController()'), 'AbortController used');
ok(/signal:\s*controller\.signal/.test(src), 'signal passed to fetch');
ok(src.includes('clearTimeout'), 'timer cleared after settle');

const mod = await import('../src/game/updateGuard');
ok(typeof mod.fetchLiveEntryStamp === 'function', 'fetchLiveEntryStamp exported for guard');
ok(mod.UPDATE_GUARD_FETCH_TIMEOUT_MS === 8_000, 'exported timeout is 8s');

const realFetch = globalThis.fetch;
try {
  // Hung fetch that only settles on abort: must resolve null fast
  // with a short injected timeout, and receive cache+signal.
  let seenInit: { cache?: string; signal?: AbortSignal } | null = null;
  (globalThis as Record<string, unknown>).fetch = (
    _url: string,
    init: { cache?: string; signal?: AbortSignal },
  ) => new Promise((_resolve, reject) => {
    seenInit = init;
    init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  });
  const t0 = Date.now();
  const hung = await mod.fetchLiveEntryStamp(30);
  ok(hung === null, 'hung fetch resolves null on timeout');
  ok(Date.now() - t0 < 2_000, 'timeout fires promptly, not never');
  ok(seenInit?.cache === 'no-store', 'no-store preserved');
  ok(seenInit?.signal instanceof AbortSignal, 'AbortSignal passed');

  // Hung body read: headers arrive, text() never settles until abort.
  (globalThis as Record<string, unknown>).fetch = async (
    _url: string,
    init: { signal?: AbortSignal },
  ) => ({
    ok: true,
    text: () => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }),
  });
  const hungBody = await mod.fetchLiveEntryStamp(30);
  ok(hungBody === null, 'hung body read resolves null on timeout');

  // Healthy fetch still extracts the stamp.
  (globalThis as Record<string, unknown>).fetch = async () => ({
    ok: true,
    text: async () => '<script src="/assets/index-CCCC3333.js"></script>',
  });
  ok(await mod.fetchLiveEntryStamp(1_000) === 'index-CCCC3333.js',
    'healthy fetch extracts stamp');

  // HTTP failure still null.
  (globalThis as Record<string, unknown>).fetch = async () => ({
    ok: false,
    text: async () => '',
  });
  ok(await mod.fetchLiveEntryStamp(1_000) === null, 'HTTP failure null');
} finally {
  (globalThis as Record<string, unknown>).fetch = realFetch;
}

console.log(`v32715-update-guard-fetch-timeout: ${checks} checks passed`);
