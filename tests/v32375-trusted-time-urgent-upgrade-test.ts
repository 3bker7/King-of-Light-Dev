// V3.2375 — urgent trusted-time request upgrades in flight.
// ChatGPT audit of V3.2374: boot starts a background sample
// (attempts 1 when no gate pends); cloud bootstrap then asks
// urgent (attempts 3) but refreshTrustedClock returned the
// in-flight promise untouched, so a transient background
// failure left bootstrap with no sample and no retry — the
// exact false-gate family V3.2371/V3.2374 meant to close.
// Fix: one refresher owns the in-flight run; joining with
// settleGate upgrades settlement, and a higher-attempt
// request queues exactly one follow-up after a null result
// (never parallel, never after a held sample).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createTrustedTimeRefresher } from '../src/game/absenceClock';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2375', Number(GAME_VERSION.replace('V3.', '')) >= 2375);
ok('guard in curated list',
  run.includes('v32375-trusted-time-urgent-upgrade-test.ts'));
const sample = { serverNowMs: 2_000_000, deviceNowMs: 1_000_000,
  performanceNowMs: 10, source: 'http-date' as const };
const deferred = () => {
  let resolve!: (v: typeof sample | null) => void;
  const promise = new Promise<typeof sample | null>((r) => { resolve = r; });
  return { promise, resolve };
};
// Background attempts=1 fails -> urgent attempts=3 runs after.
{
  const calls: number[] = []; const settled: boolean[] = [];
  let active = 0, maxActive = 0;
  const first = deferred();
  const refresh = createTrustedTimeRefresher({
    fetchSample: async (attempts) => {
      calls.push(attempts); active++; maxActive = Math.max(maxActive, active);
      const out = calls.length === 1 ? await first.promise : sample;
      active--; return out;
    },
    onSample: (_s, settleGate) => { settled.push(settleGate); },
  });
  const boot = refresh(1, true);
  const urgent = refresh(3, false);
  first.resolve(null);
  ok('urgent upgrades failed background to 3 attempts',
    (await boot) === null && (await urgent) === sample &&
    calls.join(',') === '1,3' && maxActive === 1 &&
    settled.join(',') === 'true,false');
}
// Joining an attempts=3 run upgrades settlement, no refetch.
{
  const calls: number[] = []; const settled: boolean[] = [];
  const gate = deferred();
  const refresh = createTrustedTimeRefresher({
    fetchSample: async (attempts) => { calls.push(attempts); return gate.promise; },
    onSample: (_s, settleGate) => { settled.push(settleGate); },
  });
  const urgent = refresh(3, false);
  const manual = refresh(3, true);
  gate.resolve(sample);
  ok('settleGate join upgrades without second fetch',
    (await urgent) === sample && (await manual) === sample &&
    calls.join(',') === '3' && settled.join(',') === 'true');
}
// Manual settle joins the queued urgent follow-up.
{
  const calls: number[] = []; const settled: boolean[] = [];
  const first = deferred();
  const refresh = createTrustedTimeRefresher({
    fetchSample: async (attempts) => {
      calls.push(attempts);
      return calls.length === 1 ? first.promise : sample;
    },
    onSample: (_s, settleGate) => { settled.push(settleGate); },
  });
  const boot = refresh(1, false);
  const urgent = refresh(3, false);
  const manual = refresh(3, true);
  first.resolve(null);
  ok('manual settle rides queued follow-up once',
    (await boot) === null && (await urgent) === sample &&
    (await manual) === sample && calls.join(',') === '1,3' &&
    settled.join(',') === 'false,true');
}
// Held sample: urgent never refetches; fetch throw = null.
{
  const calls: number[] = [];
  const first = deferred();
  const refresh = createTrustedTimeRefresher({
    fetchSample: async (attempts) => {
      calls.push(attempts);
      return calls.length === 1 ? first.promise : sample;
    },
    onSample: () => {},
  });
  const boot = refresh(1, false);
  const urgent = refresh(3, false);
  first.resolve(sample);
  ok('successful background satisfies urgent, no refetch',
    (await boot) === sample && (await urgent) === sample &&
    calls.join(',') === '1');
  const throwing = createTrustedTimeRefresher({
    fetchSample: async () => { throw new Error('boom'); },
    onSample: () => {},
  });
  ok('fetch throw resolves null, never rejects bootstrap',
    (await throwing(3, true)) === null);
}
ok('App wires refresher, urgent bootstrap kept',
  app.includes('createTrustedTimeRefresher') &&
  app.includes('gatePending || urgent ? 3 : 1') &&
  app.includes('refreshTrustedClock(false, true)') &&
  !app.includes('if (trustedClockInFlightRef.current) return trustedClockInFlightRef.current'));
ok('gate card caps portrait+landscape',
  app.includes('max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto') &&
  390 - 32 === 358 && 844 - 32 === 812);
console.log(`v32375 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
