// V3.217 — refresh button instant, same second (owner: زر الرفريش
// بطئ عاوزه يتعمل في نفس الثانية). Reload must fire synchronously
// inside the press handler: no animation-frame wait, no fallback
// timer, in both the React button path and the pre-React boot
// fallback in index.html. Single press + guard re-arm preserved.
// Run: bun tests/v3217-refresh-instant-test.ts
import { readFileSync } from 'node:fs';
import * as refresh from '../src/components/loadingRefresh';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// --- reload fires in the same tick, before refreshNow returns ---
{
  let reloads = 0;
  const timers: Array<{ fn: () => void; ms: number }> = [];
  let rafUsed = false;
  const sched = {
    raf: (_fn: () => void) => { rafUsed = true; return 0; },
    setTimeout: (fn: () => void, ms: number) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
  };
  const t0 = Date.now();
  const accepted = refresh.refreshNow({ reload: () => { reloads++; } }, sched);
  check('press accepted', accepted === true);
  check('reload already fired synchronously (same tick)', reloads === 1);
  check('no animation frame waited on', rafUsed === false);
  check('no short delay timer before reload', !timers.some((t) => t.ms < 1000), JSON.stringify(timers.map((t) => t.ms)));
  check('press-to-reload decision <50ms', Date.now() - t0 < 50, `${Date.now() - t0}ms`);
  check('second press ignored while in flight (single press)',
    refresh.refreshNow({ reload: () => { reloads++; } }, sched) === false && reloads === 1);
  const reset = timers.find((t) => t.ms >= 1000);
  check('guard auto-reset timer exists', !!reset);
  reset?.fn();
  check('after reset, press reloads again instantly',
    refresh.refreshNow({ reload: () => { reloads++; } }, sched) === true && reloads === 2);
  refresh.resetRefreshGuard();
}

// --- throwing reload resets guard at once, never wedges ---
{
  const sched = { raf: () => 0, setTimeout: () => 1, clearTimeout: () => {} };
  refresh.refreshNow({ reload: () => { throw new Error('blocked'); } }, sched);
  let ok = false;
  refresh.refreshNow({ reload: () => { ok = true; } }, sched);
  check('reload throw resets guard immediately', ok === true);
  refresh.resetRefreshGuard();
}

// --- source gates: no frame/timer wait left in either path ---
const lib = read('src/components/loadingRefresh.ts');
check('lib has no raf-gated reload', !/scheduler\.raf\(/.test(lib));
check('fallback wait is zero', refresh.REFRESH_FALLBACK_MS === 0);
const html = read('index.html');
check('boot fallback reloads without frame wait',
  html.includes('location.replace(u.toString())') && !/requestAnimationFrame\(function \(\) \{ requestAnimationFrame/.test(html));
check('boot fallback has no 120ms delay', !html.includes('setTimeout(go, 120)'));
const btn = read('src/components/LoadingRefreshButton.tsx');
check('button fires on touchstart/pointerdown (press, not click release)',
  btn.includes('onTouchStart={start}') && btn.includes('onPointerDown={start}'));

console.log(`\nv3217-refresh-instant: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
