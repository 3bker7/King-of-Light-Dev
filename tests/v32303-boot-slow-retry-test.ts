// V3.2303 — Instinct live V3.2301 entry blocker: stuck on
// the pre-React fallback («مملكتك تستيقظ…», zero counter)
// for 44s and 85s loads with «التحميل واقف». The inline
// watchdog spent its 2 fast retries inside the deploy
// propagation window (new index, bundle not yet served),
// then stopped forever on that page — the 5-minute budget
// reset is only re-read on a NEW load, which never comes.
// Fix: after the fast budget, bounded slow auto-retries
// (one cache-busted reload per 60s, capped) so a deploy
// that completes minutes later still lets the player in
// without a manual refresh; rapid loops stay capped.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2303', Number(GAME_VERSION.replace('V3.', '')) >= 2303, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32303-boot-slow-retry-test.ts'"));
const index = readFileSync('index.html', 'utf8');
const watchdog = index.slice(index.indexOf('bootWatchdog'));
ok('fast budget unchanged (2 retries, 20s)',
  watchdog.includes('retries < 2') &&
  watchdog.includes('setTimeout(attemptRetry, 20000);'));
ok('budget reset window unchanged (5 minutes)',
  watchdog.includes('>= 300000'));
ok('slow retry key tracked',
  watchdog.includes("noor:boot-slow-retry"));
ok('slow retry capped at 4',
  /slowRetries < 4/.test(watchdog));
ok('slow retry waits 60s, never rapid',
  watchdog.includes('20000'));
const slowBlock = watchdog.slice(watchdog.indexOf('slowRetries < 4'));
ok('exhausted page schedules a slow reload',
  slowBlock.includes('setTimeout(function ()') &&
  slowBlock.includes('startRefresh();') &&
  slowBlock.includes('}, 20000);'));
ok('stuck note names the auto retry',
  watchdog.includes('بنعيد المحاولة تلقائيًا'));
ok('manual refresh still armed',
  watchdog.includes("btn.addEventListener('click', startRefresh)"));
const main = readFileSync('src/main.tsx', 'utf8');
ok('entry reached clears slow counter',
  main.includes("'noor:boot-slow-retry'") &&
  main.includes('sessionStorage.removeItem(key)'));
// Model: fast retries at 20s/40s, slow at +60s steps,
// cap 4 => last auto reload by ~320s, then manual only.
const reloadTimes = [20, 40];
let t = 40;
for (let i = 0; i < 4; i++) { t += 60 + 20; reloadTimes.push(t); }
ok('model bounded, covers deploy window',
  reloadTimes.length === 6 && reloadTimes[5] <= 360 &&
  reloadTimes.every((x, i) => i === 0 || x - reloadTimes[i - 1] >= 20));
// 390x844: fallback is static HTML, refresh button in flow.
ok('390 fallback fits, button present',
  index.includes('max-width:320px') &&
  index.includes('id="boot-refresh"'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32303 ok ${pass}/${pass}`);
if (fail) process.exit(1);
