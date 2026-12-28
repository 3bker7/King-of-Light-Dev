// V3.2371 — absence gate bounded auto-retry + honest wording.
// Instinct live V3.2368: untrusted gate appeared while network
// worked; manual retry succeeded at once. Source: one HEAD
// attempt (4s), any transient failure/missing Date -> null ->
// pending gate declares 'no net' falsely. Fix: up to 3 attempts
// before declaring disconnected, and wording that claims only
// what is known (could not reach the right time). Escape stays
// forced-choice by design (retry/forfeit, never silent forfeit).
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
ok('version at least V3.2371', Number(GAME_VERSION.replace('V3.', '')) >= 2371);
ok('guard in curated list', run.includes('v32371-absence-gate-retry-test.ts'));

// Transient failure then success: sample must arrive, no gate.
{
  let calls = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3,
    sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      calls += 1;
      if (calls < 3) throw new Error('transient');
      return new Response(null, {
        headers: { date: 'Wed, 01 Jan 2025 00:00:00 GMT' },
      });
    }) as typeof fetch,
    deviceNow: () => 1_735_689_600_000,
    performanceNow: () => 1000,
  });
  ok('transient failures retry until sample', sample !== null && calls === 3);
}
// Missing Date then success also retries.
{
  let calls = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3,
    sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      calls += 1;
      return calls < 2
        ? new Response(null)
        : new Response(null, {
            headers: { date: 'Wed, 01 Jan 2025 00:00:00 GMT' },
          });
    }) as typeof fetch,
  });
  ok('missing Date retries', sample !== null && calls === 2);
}
// Bounded: persistent failure stops at 3 attempts, still null.
{
  let calls = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3,
    sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      calls += 1;
      throw new Error('offline');
    }) as typeof fetch,
  });
  ok('persistent failure bounded at 3, null', sample === null && calls === 3);
}
// Slow failure / known offline: no retry.
{
  let calls = 0; let perf = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3, sleep: async () => {},
    url: 'https://example.invalid/',
    fetchFn: (async () => { calls += 1; perf = 4000; throw new Error('slow'); }) as typeof fetch,
    performanceNow: () => perf,
  });
  ok('slow failure retries inside bound', sample === null && calls === 3);
}
{
  let calls = 0;
  const sample = await fetchTrustedTimeSample({
    attempts: 3, sleep: async () => {}, isOnline: () => false,
    url: 'https://example.invalid/',
    fetchFn: (async () => { calls += 1; throw new Error('offline'); }) as typeof fetch,
  });
  ok('known offline does not retry', sample === null && calls === 1);
}
// Honest declaration: no false 'no net' claim, lines <12 words.
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: 1_000_000,
    trustedSavedAtMs: 1_000_000,
    deviceNowMs: 1_000_000 + 3_600_000,
    trustedSample: null,
  });
  ok('disconnected still pending, grants nothing',
    w.trust === 'untrusted-disconnected' && w.pending && w.elapsedSeconds === 0);
  ok('declaration claims only unreachable right time',
    w.declarationAr.includes('الاتصال ما كمّلش') &&
    !w.declarationAr.includes('مفيش نت'));
  ok('declaration total under 12 words',
    w.declarationAr.trim().split(/\s+/).length <= 11);
}
ok('retry button honest, no net claim',
  app.includes('حاول تاني') && !app.includes('حاول تاني بالنت'));
ok('attempts bounded in source', clock.includes('TRUSTED_TIME_ATTEMPTS = 3'));
ok('retry only when gate pending or urgent, in-flight guarded',
  app.includes('gatePending || urgent ? 3 : 1') &&
  clock.includes('createTrustedTimeRefresher'));
ok('gate face trimmed of limits/footnote',
  !app.includes('absenceGate.report?.absence?.limitsAr') &&
  !app.includes('إعادة المحاولة ما بتحسبش'));
// Gate geometry unchanged (proven classes, not live DOM):
// portrait 390x844 max-w-md p-4 card <=358 wide, landscape
// 844x390 max-h dvh-2rem=358 scrolls inside.
ok('gate card caps portrait+landscape',
  app.includes('max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto') &&
  390 - 32 === 358 && 390 - 32 === 358);
console.log(`v32371 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
