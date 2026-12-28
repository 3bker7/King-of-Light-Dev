// V3.2308 — boot missing-asset root fix.
// Live proof 2026-12-22 ~16:10 EET: deployed index
// referenced assets/index-C1HAAqJT.js and that URL
// answered 200 text/html (SPA fallback) with
// Cache-Control immutable — module never executed
// (Instinct stuck, no counter), and browser could
// cache HTML under the JS URL for a year, so every
// bounded retry fetched the same poisoned copy.
// Cloudflare Pages docs (Serving Pages): 404.html
// inside the asset subdirectory returns a real 404
// for missing assets without disabling SPA fallback
// elsewhere. Short asset max-age bounds any cached
// 404/fallback poisoning to 30s (ETag revalidation
// keeps repeat loads cheap). Reconciles the orphan
// v32307 guard to shipped V3.2307 law (20s,
// scheduleSlowRetry, retryArmed).
import { existsSync, readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2308', Number(GAME_VERSION.replace('V3.', '')) >= 2308, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32308-boot-missing-asset-404-test.ts'"));
ok('public/assets/404.html exists (real 404)',
  existsSync('public/assets/404.html'));
ok('no top-level public/404.html (SPA fallback alive)',
  !existsSync('public/404.html'));
const headers = readFileSync('public/_headers', 'utf8');
ok('assets cache short + revalidating, never immutable',
  /\/assets\/\*\s*\n\s*Cache-Control: public, max-age=30, must-revalidate/
    .test(headers) && !headers.includes('immutable'));
ok('entry page still always revalidates',
  headers.includes('max-age=0, must-revalidate'));
const main = readFileSync('src/main.tsx', 'utf8');
const milestone = readFileSync('src/components/bootMilestone.ts', 'utf8');
ok('main bounded slow retry cap 4 at 20s (V3.2307 law)',
  main.includes('scheduleSlowRetry') &&
  main.includes('noor:boot-slow-retry') &&
  main.includes('BOOT_SLOW_RETRY_MS = 20000') &&
  milestone.includes('BOOT_SLOW_RETRY_CAP = 4'));
const html = readFileSync('index.html', 'utf8');
ok('index retry one-shot armed, slow delay 20s',
  html.includes('retryArmed') && html.includes('}, 20000);'));
// Poisoning bound model: worst cached fallback life.
const maxAge = Number(/\/assets\/\*[\s\S]*?max-age=(\d+)/
  .exec(headers)?.[1] ?? -1);
ok('390x844 entry: poisoned asset bounded <=30s',
  maxAge >= 0 && maxAge <= 30, String(maxAge));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32308 ok ${pass}/${pass}`);
if (fail) process.exit(1);
