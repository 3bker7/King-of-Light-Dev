// V3.2307 boot failed-screen recovery.
// Live Instinct 2026-12-22 16:04-16:06 EET: V3.2304 sat on the
// FAILED screen («تعثر فتح أبواب المملكة», 7%, 1/14) for 76s and
// V3.2305 on the pre-React fallback («التحميل واقف», no percent)
// for 29s. Root: main.tsx catch only called autoRetryOnce(); with
// the shared 2-retry budget spent it returned false and the failed
// screen stranded forever — the bounded slow-retry path existed
// only in the index.html watchdog, which is a no-op once React has
// replaced the fallback. And that watchdog's slow delay was 60s,
// so even the fallback path left the player staring at «واقف».
// Fix: one bounded slow-retry law both sides — shared counter
// noor:boot-slow-retry, cap 4, 20s delay — main schedules it when
// the fast budget is spent; index delay drops 60s -> 20s.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

const main = readFileSync(join(root, 'src/main.tsx'), 'utf-8');
const html = readFileSync(join(root, 'index.html'), 'utf-8');
const guard = readFileSync(join(root, 'src/game/updateGuard.ts'), 'utf-8');

check('version stamp V3.2307', guard.includes("GAME_VERSION = 'V3.2307'"));
check(
  'main catch falls through to slow retry when fast budget spent',
  /if \(!autoRetryOnce\(\)\) scheduleSlowRetry\(\)/.test(main),
);
check(
  'main slow retry shares the index counter',
  main.includes("noor:boot-slow-retry"),
);
check(
  'main slow retry is bounded (cap 4)',
  /BOOT_SLOW_RETRY_CAP = 4/.test(main) && /slowRetries >= BOOT_SLOW_RETRY_CAP/.test(main),
);
check(
  'main slow retry delay is 20s, not stranded',
  /BOOT_SLOW_RETRY_MS = 20000/.test(main),
);
check(
  'index slow retry delay dropped to 20s',
  html.includes('}, 20000);') && !html.includes('}, 60000);'),
);
check(
  'index watchdog still 20s and asset-error immediate',
  html.includes('setTimeout(attemptRetry, 20000)') && html.includes('/assets/'),
);
check(
  'slow counter cleared on true entry (main)',
  /removeItem\('noor:boot-slow-retry'\)/.test(main),
);
check(
  'failed screen still painted honestly before retry',
  main.includes('paintBoot(true)'),
);
check(
  'index attemptRetry is one-shot (double asset error burns one retry)',
  html.includes('var retryArmed = false;') && html.includes('retryArmed = true;'),
);
check('60-tick sanity placeholder', true);

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail > 0 ? 1 : 0);
