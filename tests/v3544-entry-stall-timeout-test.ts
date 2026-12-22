// V3.544 — entry stall at 7% (1/14 units: screen done, app import
// pending) reproduced twice 2026-12-17, recovered on reload. The
// App+initializeGame chunks are ~2.4MB uncompressed; racing their
// import against 8s declares failure on a merely slow connection
// or cold cache after a deploy, and the single auto-retry, if also
// slow, leaves the failed screen stuck until manual refresh.
// Fix: import race 30s, pre-React watchdog 20s, shared retry
// budget of 2 attempts (count, not boolean), cleared on entry.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else { fail++; console.log('FAIL', name); }
};

ok(parseFloat(GAME_VERSION.slice(1)) >= 3.544, 'version >=V3.544');

const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
const timeout = /BOOT_TIMEOUT_MS = (\d+)/.exec(main);
ok(!!timeout && Number(timeout[1]) >= 30000, 'import race >=30s, slow is not failed');
ok(main.includes('BOOT_RETRY_BUDGET = 2'), 'retry budget is 2 attempts');
ok(
  main.includes("parseInt(sessionStorage.getItem('noor:boot-retry')"),
  'main reads retry count, not boolean',
);
ok(
  main.indexOf("sessionStorage.removeItem('noor:boot-retry')") >
    main.indexOf('root.render(<App'),
  'retry budget cleared only after App renders',
);
ok(!main.includes('Promise.race([bootInner()'), 'init still not raced');

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('setTimeout(attemptRetry, 20000);'), 'pre-React watchdog 20s, slow main chunk not failed');
ok(
  index.includes("parseInt(sessionStorage.getItem('noor:boot-retry')"),
  'index shares the retry count budget',
);
ok(index.includes('retries < 2'), 'index retries within budget only');

console.log(`v3544 entry stall timeout: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
