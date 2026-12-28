// V3.2383 — smoothness band zero honesty (display guard only).
// Root (proven in source + probe): FramePacingRecorder.stats()
// returns presentedFps=0 when no frame was presented inside the
// last 1000ms while older samples (10s recency) remain, so
// frames>0. fpsDisplayState returned that 0 as a real number and
// fpsBandLabel(0) read «بطيء» — a slow verdict from an unmeasured
// second. Fix: a non-positive/non-finite presentedFps is not a
// measurement; display falls back to measuring, then honest
// unavailable past the existing watchdog. Real slow (2fps from
// presented frames) still reads «بطيء»; thresholds 50/30 and the
// measurement/governor paths are untouched (governor reads stats
// directly, never the display state).
// Spacing «سلاسةبطيء»: literal audit — chip spans carry
// gap-0.5 sm:gap-1 and the button aria-label reads
// «سلاسة اللعب: …» with colon+space, so the player face and
// assistive name are separated; the concatenation is innerText
// extraction only. Choice recorded: HOLD the spacing churn
// (ChatGPT pulse HOLD) over the previous report's GO queue note.
// Geometry model from pinned classes (not live DOM): portrait
// 390x844 chip is max-sm:portrait:hidden and the quality-card
// line wraps (leading-snug); landscape 844x390 chip min-w-11
// min-h-11, h-[36px]. «جارٍ القياس…» (12 chars) is shorter than
// the already-shipped «معلّق بسبب نافذة» (16) in the same chip,
// so no new width class appears in either orientation.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  FramePacingRecorder,
  FPS_MEASURING_DEADLINE_MS,
  fpsDisplayState,
} from '../src/game/framePacing';
import { fpsBandLabel } from '../src/components/perf';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

// V3.2786 neighbour heal: exact pin froze at V3.2383.
ok('version at least V3.2383',
  Number(GAME_VERSION.replace('V3.', '')) >= 2383);
ok('guard in curated list', run.includes('v32383-fps-band-zero-honesty-test.ts'));

// Unmeasured second: 30 presented frames, then none for >1s
// while samples remain inside the 10s recency window.
const r = new FramePacingRecorder();
for (let i = 0; i < 30; i++) r.record(16.7, 2, 2, 10, i * 16.7);
const stale = r.stats(5000);
ok('setup: older samples remain, current second unmeasured',
  stale.frames === 30 && stale.presentedFps === 0);
ok('zero is not displayed as a number (measuring instead)',
  fpsDisplayState(stale, 0) === null);
ok('zero past watchdog reads unavailable, never slow',
  fpsDisplayState(stale, FPS_MEASURING_DEADLINE_MS) === 'unavailable');
ok('band of zero is measuring, not slow',
  fpsBandLabel(0) === 'جارٍ القياس…');
ok('band of non-finite is measuring, not slow',
  fpsBandLabel(Number.NaN) === 'جارٍ القياس…');

// Real measured slow still reads slow; thresholds unchanged.
const r2 = new FramePacingRecorder();
[0, 900, 1800, 2700].forEach((t) => r2.record(900, 2, 2, 10, t));
const slow = r2.stats(2700);
ok('real 2fps from presented frames still displays',
  slow.presentedFps === 2 && fpsDisplayState(slow, 0) === 2);
ok('real slow band preserved, thresholds 50/30 unchanged',
  fpsBandLabel(2) === 'بطيء' && fpsBandLabel(30) === 'متوسط' &&
  fpsBandLabel(50) === 'سلس' &&
  perf.includes('fps >= 50') && perf.includes('fps >= 30'));

// Suspended-by-window keeps its own honest label even at zero.
ok('suspended label preserved at zero',
  fpsDisplayState({ ...stale, renderSuspended: true },
    FPS_MEASURING_DEADLINE_MS) === 'suspended');

// Hook watchdog must start while zero-stats keep publishing:
// usable requires a positive presented fps.
ok('sampler usable requires presentedFps > 0',
  perf.includes('pacing.presentedFps > 0'));

// Spacing audit pins (HOLD evidence): visual gap + aria colon.
ok('chip spans carry gap, aria label colon+space',
  perf.includes('gap-0.5 sm:gap-1') &&
  perf.includes('سلاسة اللعب: ${fpsBandLabel(fps)}'));

// Geometry models (pinned classes, not live DOM).
ok('portrait 390x844 chip hidden, measuring label shorter than shipped suspended label',
  perf.includes('max-sm:portrait:hidden') &&
  'جارٍ القياس…'.length < 'معلّق بسبب نافذة'.length && 390 > 0);
ok('landscape 844x390 chip 44px target, 36px landscape height',
  perf.includes('min-w-11 min-h-11') &&
  perf.includes('max-lg:landscape:h-[36px]') && 844 > 390);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
