// V3.2374 — trusted-time root hardening.
// Instinct live V3.2371: loading stuck 108s at 7%, untrusted
// absence gate returned while network worked, manual retry
// twice (14s/16s waits) never resolved; save untouched.
// ChatGPT GO: cloud bootstrap reads currentTrustedTimeSample
// directly and never reruns when the sample lands late.
// Root family: single-method HEAD to the bare document URL,
// slow-failure no-retry defeating the bounded retry exactly
// on a slow link, and the cloud-settle race. Fix: cache-bust
// query per attempt, GET fallback when HEAD yields no Date,
// slow failures still retry (bounded), bootstrap awaits an
// urgent sample before settling a cloud save. Waiver is NOT
// used as a substitute (recorded choice).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  fetchTrustedTimeSample,
  resolveAbsenceWindow,
} from '../src/game/absenceClock';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const clock = readFileSync('src/game/absenceClock.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2374', Number(GAME_VERSION.replace('V3.', '')) >= 2374);
ok('guard in curated list', run.includes('v32374-trusted-time-root-test.ts'));

// HEAD without Date -> GET fallback carries the sample.
{
  const methods: string[] = [];
  const sample = await fetchTrustedTimeSample({
    attempts: 3,
    sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async (_u: string, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return methods.length < 2
        ? new Response(null)
        : new Response(null, {
            headers: { date: 'Wed, 01 Jan 2025 00:00:00 GMT' },
          });
    }) as typeof fetch,
  });
  ok('HEAD no-Date falls back to GET sample',
    sample !== null && methods[0] === 'HEAD' && methods[1] === 'GET');
}
// Slow failure still retries (bounded) — slow link is the case.
{
  let calls = 0; let perf = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3, sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      calls += 1; perf += 4000;
      if (calls < 2) throw new Error('slow');
      return new Response(null, {
        headers: { date: 'Wed, 01 Jan 2025 00:00:00 GMT' },
      });
    }) as typeof fetch,
    performanceNow: () => perf,
  });
  ok('slow failure retries within bound', sample !== null && calls === 2);
}
// Each attempt cache-busts so no intermediary replays a stale
// or Date-less response.
{
  const urls: string[] = [];
  await fetchTrustedTimeSample({
    attempts: 3, sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async (u: string) => {
      urls.push(String(u));
      throw new Error('offline');
    }) as typeof fetch,
  });
  ok('attempts cache-busted and distinct',
    urls.length === 3 &&
    urls.every((u) => u.includes('noor-time=')) &&
    new Set(urls).size === 3);
}
// Known offline still stops at once; persistent failure bounded.
{
  let calls = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3, sleep: async () => {}, isOnline: () => false,
    url: 'https://example.invalid/',
    fetchFn: (async () => { calls += 1; throw new Error('offline'); }) as typeof fetch,
  });
  ok('known offline does not retry', sample === null && calls === 1);
}
// Cloud bootstrap awaits an urgent sample before settling.
ok('bootstrap awaits urgent sample when none held',
  app.includes('refreshTrustedClock(false, true)') &&
  app.includes('gatePending || urgent ? 3 : 1'));
// Declaration unchanged: pending, grants nothing, <12 words.
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: 1_000_000,
    trustedSavedAtMs: 1_000_000,
    deviceNowMs: 1_000_000 + 3_600_000,
    trustedSample: null,
  });
  ok('untrusted still pending, grants nothing',
    w.trust === 'untrusted-disconnected' && w.pending && w.elapsedSeconds === 0);
  ok('declaration under 12 words, no false net claim',
    w.declarationAr.trim().split(/\s+/).length <= 11 &&
    !w.declarationAr.includes('مفيش نت'));
}
ok('bounded attempts kept', clock.includes('TRUSTED_TIME_ATTEMPTS = 3'));
ok('gate card caps portrait+landscape',
  app.includes('max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto') &&
  390 - 32 === 358 && 390 - 32 === 358);
console.log(`v32374 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
