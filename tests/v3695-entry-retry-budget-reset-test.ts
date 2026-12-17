// V3.695 — Instinct entry hang on V3.692: existing save (day 200,
// 29 citizens) stuck at 1/14, clean profile enters, console empty,
// storage not the cause. Hydrate of an old-shape save (61 duplicate
// decrees, repeated briefings) measures ~40ms — no loop in
// V3.688-V3.692 sanitize paths. 1/14 = screen painted, app import
// pending: the import race (30s) rejects, the failed screen shows,
// and auto-retry reads the shared sessionStorage budget. In a tab
// session that already spent both retries (deploy-every-2-minutes
// day), autoRetryOnce returns false forever — the failed screen is
// stranded at 1/14 until manual refresh, while a clean profile
// (fresh sessionStorage) enters. Fix: the retry budget resets
// after 5 minutes, so a later stall gets its own retries; rapid
// retry loops stay capped at 2.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as boot from '../src/components/bootMilestone';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.695', parseFloat(GAME_VERSION.slice(1)) >= 3.695, GAME_VERSION);

const decide = (boot as any).bootRetryDecision as
  | ((count: number, lastAt: number, now: number) => { allowed: boolean; nextCount: number })
  | undefined;
ok('bootRetryDecision exists', typeof decide === 'function');
if (decide) {
  const now = 1_000_000_000;
  ok('first retry allowed', decide(0, 0, now).allowed === true);
  ok('second retry allowed', decide(1, now - 1000, now).allowed === true);
  ok('rapid third retry capped', decide(2, now - 1000, now).allowed === false);
  // The stranded tab: budget spent long ago must reset, not strand.
  const later = decide(2, now - 6 * 60_000, now);
  ok('budget resets after 5 minutes', later.allowed === true, JSON.stringify(later));
  ok('reset counts from one', later.nextCount === 1, JSON.stringify(later));
  ok('garbage timestamp resets', decide(2, Number.NaN, now).allowed === true);
}

const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
ok('main uses the reset-aware decision', main.includes('bootRetryDecision'));
ok('main stamps retry time', main.includes('noor:boot-retry-at'));
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok('index watchdog shares retry timestamp', index.includes('noor:boot-retry-at'));

console.log(fails ? `${fails} FAIL` : 'v3695 ok');
if (fails) process.exit(1);
