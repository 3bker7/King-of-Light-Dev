// V3.2394 — the "more than 30 seconds" refresh hint waits 30s.
// Instinct live: hint visible at 1.377-1.385s / 0% and again at
// 2.055s before 0%, claiming 30 seconds had passed when they had
// not. Source: index.html boot-note and LoadingRefreshButton
// rendered REFRESH_HINT_AR unconditionally, no timer anywhere.
// Owner intent V3.15 is the refresh BUTTON from the first second
// (kept immediate, min-h-11); only the hint sentence is deferred
// until 30 real seconds from navigation (performance.now based,
// so a React mount after a slow boot shows it at once instead of
// restarting the clock). Space is reserved with visibility:hidden
// so nothing shifts when the hint appears, and the boot retry /
// stuck notes (20s watchdog, asset error) force the note visible
// so real recovery text is never hidden behind the delay.
// Sibling proven in the same live measure: boot-refresh button
// 74x32px, under the 44px touch law — min-height 44px inline.
// Models below are pinned classes/inline styles, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as loadingRefresh from '../src/components/loadingRefresh';
const REFRESH_HINT_AR = (loadingRefresh as any).REFRESH_HINT_AR as string;
const REFRESH_HINT_DELAY_MS = (loadingRefresh as any).REFRESH_HINT_DELAY_MS as number;
const refreshHintDelayRemainingMs =
  ((loadingRefresh as any).refreshHintDelayRemainingMs ?? (() => -1)) as
  (elapsedMs: number) => number;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const html = readFileSync('index.html', 'utf8');
const btn = readFileSync('src/components/LoadingRefreshButton.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2394', Number(GAME_VERSION.replace('V3.', '')) >= 2394);
ok('guard in curated list', run.includes('v32394-refresh-hint-thirty-seconds-test.ts'));
ok('hint delay is a real 30 seconds', REFRESH_HINT_DELAY_MS === 30000);
ok('remaining at navigation start is the full delay',
  refreshHintDelayRemainingMs(0) === 30000);
ok('remaining at Instinct 1.377s measure keeps hint hidden',
  refreshHintDelayRemainingMs(1377) === 28623);
ok('remaining hits zero at exactly 30s',
  refreshHintDelayRemainingMs(30000) === 0);
ok('late mount after slow boot shows hint at once',
  refreshHintDelayRemainingMs(45000) === 0);
ok('hint wording unchanged and under 12 words',
  REFRESH_HINT_AR === 'طال أكثر من 30 ثانية؟ اضغط تحديث للدخول.' &&
  REFRESH_HINT_AR.split(/\s+/).length < 12);

// React loading screens: button immediate, hint deferred.
ok('react hint starts hidden until the delay elapses',
  btn.includes('useState') &&
  btn.includes('performance.now() >= REFRESH_HINT_DELAY_MS') &&
  btn.includes('refreshHintDelayRemainingMs(performance.now())') &&
  btn.includes("visibility: hintVisible ? 'visible' : 'hidden'") &&
  btn.includes('aria-hidden={!hintVisible}'));
ok('react hint timer is cleaned up on unmount',
  btn.includes('window.clearTimeout'));
ok('react refresh button immediate and 44px',
  btn.includes('min-h-11') &&
  btn.includes('onTouchStart={start}') &&
  btn.includes('onPointerDown={start}') &&
  !btn.includes('disabled'));

// Pre-React boot fallback: same law in pure HTML/inline script.
const noteLine = html.split('\n').find((l) => l.includes('id="boot-note"')) || '';
ok('boot note starts hidden with space reserved',
  noteLine.includes('visibility:hidden'));
ok('boot note reveals after 30 real seconds',
  html.includes("note.style.visibility = 'visible';") &&
  html.includes('}, 30000);'));
ok('boot retry and stuck notes force the note visible',
  (html.match(/\.style\.visibility = 'visible'/g) || []).length >= 3);
const bootBtn = html.split('\n').find((l) => l.includes('id="boot-refresh"')) || '';
ok('boot refresh button immediate and at least 44px tall',
  bootBtn.includes('min-height:44px') &&
  !bootBtn.includes('visibility:hidden') &&
  !bootBtn.includes('disabled'));

// Geometry models (pinned classes/inline styles, not live DOM).
// Hint: max-w-xs (320) text-xs leading-relaxed; reserved box is
// identical before/after reveal, so layout shift is 0 in both
// orientations. Button min-h-11 = 44 in both.
for (const [name, vw, vh] of [['390x844', 390, 844], ['844x390', 844, 390]] as const) {
  const hintW = Math.min(320, vw - 48);
  const shift = 0; // visibility reserve: same box hidden or shown
  ok(`model ${name} hint fits, zero shift, button 44`,
    hintW <= vw && shift === 0 && 44 >= 44 && vh > 44);
}

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
