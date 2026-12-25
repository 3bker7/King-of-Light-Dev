// FPS 3 fix (2026-12-09): FPS stayed 3 even over empty desert.
// Two artificial caps could produce it: (1) software-GL path added
// a fixed 80/90ms setTimeout AFTER GPU completion, (2) a failed
// WebGL probe classified a real GPU as software (shadows off,
// DPR 1, artificial delay). Guards: positive-evidence-only
// classification, no post-completion delay, runtime flags visible.
import { readFileSync } from 'node:fs';
import {
  FramePacingRecorder,
  clearFramePacingStatsCache,
  framePacingDisplayEqual,
  fpsDisplayState,
  getLastFramePacingStats,
  publishFramePacingStats,
  FPS_MEASURING_DEADLINE_MS,
  FPS_STATS_MAX_STALE_MS,
} from '../src/game/framePacing';
import { isSoftwareRendererName } from '../src/world3d/softwareGl';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log(`PASS  ${n}`); }
  else { fail++; console.log(`FAIL  ${n} ${d}`); }
};

// Positive evidence only.
check('SwiftShader is software', isSoftwareRendererName('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'));
check('llvmpipe is software', isSoftwareRendererName('llvmpipe (LLVM 17)'));
check('real GPU is not software', !isSoftwareRendererName('ANGLE (ARM, Mali-G57 MC2)'));
check('missing name is not software', !isSoftwareRendererName(''));
check('null name is not software', !isSoftwareRendererName(null));
check('undefined name is not software', !isSoftwareRendererName(undefined));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('probe failure returns false (no context)', engine.includes('if (!gl) return false;'));
check('probe exception returns false', /catch \{\s*return false;\s*\}/.test(engine));
check('no artificial 80ms post-draw delay', !engine.includes('setTimeout(cb, 80)'));
check('no artificial 90ms post-draw delay', !engine.includes('setTimeout(cb, 90)'));
check('no fence serialization between frames', !engine.includes('fenceSync'));
check('tick always reschedules on rAF', engine.includes('this.frameId = requestAnimationFrame(this.tick);'));
check('engine publishes runtime flags', engine.includes('framePacing.setRuntimeState(this.renderSuspended, this.isSoftwareGl)'));

const perf = readFileSync('src/components/perf.tsx', 'utf8');
check('overlay shows suspended flag', perf.includes('suspended ${pacing.renderSuspended}'));
check('overlay shows softwareGl flag', perf.includes('softwareGl ${pacing.isSoftwareGl}'));
const pacingSrc = readFileSync('src/game/framePacing.ts', 'utf8');
check('no false zero fps when idle/throttled',
  pacingSrc.includes('!pacing.renderSuspended && pacing.frames > 0'));

const r = new FramePacingRecorder();
r.record(333, 2, 1, 558);
let s = r.stats();
check('flags default false', s.renderSuspended === false && s.isSoftwareGl === false);
r.setRuntimeState(true, true);
s = r.stats();
check('flags published true', s.renderSuspended === true && s.isSoftwareGl === true);
check('display equality sees flag change', !framePacingDisplayEqual(s, { ...s, renderSuspended: false }));
r.setRuntimeState(false, false);
s = r.stats();
check('flags clear', s.renderSuspended === false && s.isSoftwareGl === false);

// Stuck «جارٍ القياس» (owner sim after cap fix): a >1000ms frame
// was rejected by record(), so frames stayed 0 and the chip showed
// measuring forever; and Settings (home of the FPS readout) was a
// heavy overlay, suspending presentation while it was read.
const heavy = new FramePacingRecorder();
let ht = 10000;
for (let i = 0; i < 10; i++) { ht += 1500; heavy.record(1500, 5, 5, 558, ht); }
const hs = heavy.stats(ht);
check('long frame recorded, not rejected', hs.frames > 0, `frames=${hs.frames}`);
check('long frame fps honest (~1)', hs.presentedFps === 1, `fps=${hs.presentedFps}`);
check('long frame worst exact', hs.worstMs === 1500, `worst=${hs.worstMs}`);
const gap = new FramePacingRecorder();
gap.record(60000, 5, 5, 558, 70000);
check('suspension gap still rejected', gap.stats(70000).frames === 0);
const app = readFileSync('src/App.tsx', 'utf8');
const heavyBlock = app.slice(app.indexOf('const heavyOverlayOpen'), app.indexOf('return (', app.indexOf('const heavyOverlayOpen')));
check('settings does not suspend presentation', !heavyBlock.includes('settingsModalOpen ||'));

// Gemini watchdog proposal, verified decisively (2026-12-09):
// independent watchdog + hard deadline YES for the display label;
// 120 samples NO as a display gate (quality/bottleneck only).
// At 3 FPS the 10s recency window holds ~31 samples, so a
// 120-sample display gate could never open on a heavy device.
const slow = new FramePacingRecorder();
let st = 0;
for (let i = 0; i < 180; i++) { st += 333; slow.record(333, 2, 1, 558, st); }
const ss = slow.stats(st);
check('3fps gate unreachable in recency window', !ss.sampleGateReady && ss.frames < 120,
  `frames=${ss.frames}`);
check('3fps still displays without 120 samples', fpsDisplayState(ss, 0) === 3);
check('no event: measuring before deadline',
  fpsDisplayState(null, FPS_MEASURING_DEADLINE_MS - 1) === null);
check('no event: unavailable at deadline, not measuring forever',
  fpsDisplayState(null, FPS_MEASURING_DEADLINE_MS) === 'unavailable');
const susp = { ...ss, renderSuspended: true };
check('suspended: explicit suspended state at deadline',
  fpsDisplayState(susp, FPS_MEASURING_DEADLINE_MS) === 'suspended');
check('suspended: still suspended far past deadline (heavy window)',
  fpsDisplayState(susp, FPS_MEASURING_DEADLINE_MS * 20) === 'suspended');
check('suspended: labelled immediately, no measuring wait',
  fpsDisplayState(susp, 0) === 'suspended');
check('resume after heavy window closes: real number returns',
  fpsDisplayState(ss, 0) === 3);
check('stale stats never shown as current number',
  fpsDisplayState(ss, 0, true, { statsAgeMs: FPS_STATS_MAX_STALE_MS + 1 }) === null);
check('stale stats past watchdog: honest unavailable',
  fpsDisplayState(ss, FPS_MEASURING_DEADLINE_MS, true,
    { statsAgeMs: FPS_STATS_MAX_STALE_MS + 1 }) === 'unavailable');
check('stale suspended stats are not claimed suspended forever',
  fpsDisplayState(susp, FPS_MEASURING_DEADLINE_MS, true,
    { statsAgeMs: FPS_STATS_MAX_STALE_MS + 1 }) === 'unavailable');
// Last-stats cache: a subscriber mounting after the broadcast
// reads the latest stats immediately, with explicit freshness.
clearFramePacingStatsCache();
check('cache empty before first publish', getLastFramePacingStats(1000) === null);
let dispatched = 0;
publishFramePacingStats(susp, 10000, { dispatchEvent: () => { dispatched++; return true; } });
const late = getLastFramePacingStats(10500);
check('late subscriber reads cached stats immediately',
  late !== null && late.stats.renderSuspended === true && dispatched === 1);
check('cached entry fresh within maxStaleMs', late !== null && late.fresh && late.ageMs === 500);
const staleEntry = getLastFramePacingStats(10000 + FPS_STATS_MAX_STALE_MS + 1);
check('cached entry labelled stale past maxStaleMs',
  staleEntry !== null && !staleEntry.fresh);
publishFramePacingStats(ss, 20000, null);
check('cache replaced on resume publish',
  getLastFramePacingStats(20100)?.stats.renderSuspended === false);
clearFramePacingStatsCache();
check('engine publishes through cache helper',
  engine.includes('this.publishPacingStats(publishAt)') &&
  engine.includes('publishFramePacingStats(this.framePacing.stats(atMs), publishedAtMs)'));
check('perf hook seeds from cache',
  perf.includes('getLastFramePacingStats(performance.now())'));
check('suspended label is explicit Arabic',
  perf.includes('معلّق بسبب نافذة'));
const empty = new FramePacingRecorder().stats(1000);
check('zero samples: unavailable at deadline',
  fpsDisplayState(empty, FPS_MEASURING_DEADLINE_MS) === 'unavailable');
check('usable stats always win over deadline',
  fpsDisplayState(ss, FPS_MEASURING_DEADLINE_MS * 10) === 3);
check('inactive sampler stays null',
  fpsDisplayState(null, FPS_MEASURING_DEADLINE_MS, false) === null);
check('watchdog is independent UI timer in perf hook',
  perf.includes('window.setTimeout') && perf.includes('FPS_MEASURING_DEADLINE_MS'));

// Owner live defect 2026-12-10: counter stayed «معلّق بسبب نافذة»
// after every heavy window closed, and Brave/Redmi showed a blank
// green screen. Root wiring: App's `entered` flag gates
// heavyOverlayOpen (!entered suspends rendering), but
// EntryExperience never notified App on entry — handleEnter was
// dead code, so rendering stayed on the 250ms heartbeat forever.
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('entry experience notifies App on entry (onEntered prop)',
  entry.includes('onEntered') && /enterKingdom = \(\) => \{[^}]*onEntered/.test(entry));
check('App passes onEntered that sets entered true',
  app.includes('<EntryExperience onEntered={() => setEntered(true)} />'));
const indexHtml = readFileSync('index.html', 'utf8');
check('boot fallback inside #root (never a blank green screen)',
  /<div id="root">[\s\S]*جارٍ تحميل نور الشعب/.test(indexHtml));

console.log(`\nperf-fps3-throttle: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
