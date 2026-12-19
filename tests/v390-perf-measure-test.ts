// V3.90 independent perf measurement (dev only, over V3.89):
// presented-frame double-rAF probe (not JS ticks), freezes,
// long-task + LoAF, memory availability honesty, dynamic-quality
// log, heavy-work slices, PMREM split, 30 FPS budget as proposal
// only, JSON export. Simulation only — NO Redmi 13 claim: nothing
// here ran on that device.
import { readFileSync } from 'node:fs';
import {
  PerfRecorder,
  buildPerfExport,
  evaluate30FpsBudget,
  readMemorySnapshot,
  PERF_EXPORT_SCHEMA,
} from '../src/game/perfRecorder';
import { SecondaryWorkScheduler } from '../src/game/secondaryWork';
import { GAME_VERSION } from '../src/game/updateGuard';

let fail = 0;
const check = (n: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`);
  if (!ok) fail++;
};

check('plain version V3.90', /^V3\.\d+$/.test(GAME_VERSION));

// --- Presented frames: intervals, percentiles, freezes ---
const rec = new PerfRecorder(0);
let t = 1000;
rec.recordPresented(t); // baseline, no interval
for (let i = 0; i < 130; i++) { t += 16.7; rec.recordPresented(t); }
t += 180; rec.recordPresented(t); // freeze >100
t += 320; rec.recordPresented(t); // hard freeze >250
for (let i = 0; i < 10; i++) { t += 33.3; rec.recordPresented(t); }
const p = rec.presentedStats();
check('presented frames counted', p.presentedFrames === 143);
check('method is double-raf presentation proxy', p.method === 'double-raf-presentation-proxy');
check('compositor drop honestly unobservable', p.compositorDropObservable === false);
check('p50 is the typical presented interval', Math.abs(p.p50Ms - 16.7) < 0.2);
check('worst exposes the hard freeze', p.worstMs === 320);
check('freezes counted >100 and >250', p.freezesOver100Ms === 2 && p.freezesOver250Ms === 1);
check('longest freeze recorded', p.longestFreezeMs === 320);
check('over-budget intervals counted', p.over333 >= 2 && p.over50 === 2);
check('presented fps derived from intervals', p.presentedFps > 40 && p.presentedFps < 60);

// Visibility gap is not a freeze.
const before = rec.presentedStats();
rec.recordVisibilityGap();
rec.recordPresented(t + 5000); // resume baseline
rec.recordPresented(t + 5016.7);
const after = rec.presentedStats();
check('hidden gap not counted as freeze',
  after.freezesOver100Ms === before.freezesOver100Ms &&
  after.visibilityGaps === before.visibilityGaps + 1);

// Bad stamps rejected.
const recBad = new PerfRecorder(0);
recBad.recordPresented(Number.NaN);
recBad.recordPresented(-5);
check('bad presented stamps rejected', recBad.presentedStats().presentedFrames === 0);

// --- Double-rAF probe: only inner callback counts ---
const queue: ((t: number) => void)[] = [];
const fakeRaf = (cb: (t: number) => void) => { queue.push(cb); return queue.length; };
const probe = new PerfRecorder(0);
probe.start({ raf: fakeRaf, cancelRaf: () => undefined });
const pump = (stamp: number) => {
  const cbs = queue.splice(0, queue.length);
  for (const cb of cbs) cb(stamp);
};
pump(100); // outer only: nothing presented yet
check('JS tick alone counts nothing', probe.presentedStats().presentedFrames === 0);
pump(116.7); // inner: first presented baseline
pump(133.4); pump(150.1); // outer, inner
pump(166.8); pump(183.5);
check('double-raf confirms presented frames', probe.presentedStats().presentedFrames === 3);
probe.stop();
pump(200); pump(216.7);
check('stopped probe records nothing more', probe.presentedStats().presentedFrames === 3);

// --- Long task + LoAF aggregates + availability honesty ---
const rec2 = new PerfRecorder(0);
check('longtask unavailable before observer', rec2.longTaskStats().available === false);
check('loaf unavailable before observer', rec2.loafStats().available === false);
rec2.recordLongTask(80);
rec2.recordLongTask(150);
rec2.recordLongTask(Number.NaN);
const lt = rec2.longTaskStats();
check('long tasks counted with worst/total',
  lt.available && lt.count === 2 && lt.worstMs === 150 && lt.totalMs === 230 && lt.over100Ms === 1);
rec2.recordLoaf({
  duration: 120, startTime: 1000, renderStart: 1080,
  styleAndLayoutStart: 1100, blockingDuration: 70,
});
const loaf = rec2.loafStats();
check('loaf counted with blocking + split',
  loaf.available && loaf.count === 1 && loaf.worstMs === 120 &&
  loaf.worstBlockingMs === 70 && loaf.avgRenderMs === 20 && loaf.avgStyleLayoutMs === 20);

// --- Memory: present vs absent, never invented ---
const memPresent = readMemorySnapshot({
  performance: { memory: { usedJSHeapSize: 50 * 1048576, totalJSHeapSize: 80 * 1048576, jsHeapSizeLimit: 512 * 1048576 } },
  navigator: { deviceMemory: 4, hardwareConcurrency: 8 },
});
check('memory read when exposed',
  memPresent.available && memPresent.usedJsHeapMb === 50 &&
  memPresent.deviceMemoryGb === 4 && memPresent.hardwareConcurrency === 8);
const memAbsent = readMemorySnapshot({ performance: {}, navigator: {} });
check('memory absent = unavailable + nulls',
  !memAbsent.available && memAbsent.usedJsHeapMb === null &&
  memAbsent.deviceMemoryGb === null);

// --- Quality transitions + heavy work log ---
rec2.recordQuality(1, 'auto', 'initial', 10);
rec2.recordQuality(2, 'auto', 'auto-down', 5000);
rec2.recordQuality(2, 'low', 'mode-change', 6000);
check('quality transitions logged in order',
  rec2.qualityTransitions().length === 3 &&
  rec2.qualityTransitions()[1].reason === 'auto-down');
rec2.recordHeavyWork('env:pmrem#1', 42);
rec2.recordHeavyWork('env:pmrem#1', 8);
rec2.recordHeavyWork('diagnostics:frame-pacing', 1.2);
const hw = rec2.heavyWorkStats();
check('heavy work aggregated by label, worst kept',
  hw[0].label === 'env:pmrem#1' && hw[0].count === 2 && hw[0].ms === 50 && hw[0].worstMs === 42);

// --- 30 FPS budget: proposal only ---
const budget = evaluate30FpsBudget(p);
check('budget is proposal-only, device-local',
  budget.status === 'proposal-only' && budget.evaluatedOnThisDeviceOnly === true &&
  budget.targetFps === 30 && budget.frameBudgetMs === 33.3);
check('budget note denies device claim', budget.noteAr.includes('ليست ادعاء'));
const small = new PerfRecorder(0);
small.recordPresented(100); small.recordPresented(116);
check('budget unevaluated below 120 frames',
  evaluate30FpsBudget(small.presentedStats()).meetsP95 === null);
const slow = new PerfRecorder(0);
let st = 0; slow.recordPresented(st);
for (let i = 0; i < 130; i++) { st += 50; slow.recordPresented(st); }
check('slow device outside proposed budget',
  evaluate30FpsBudget(slow.presentedStats()).meetsP95 === false);
const fast = new PerfRecorder(0);
let ft = 0; fast.recordPresented(ft);
for (let i = 0; i < 130; i++) { ft += 25; fast.recordPresented(ft); }
check('25ms p95 inside proposed 30fps budget',
  evaluate30FpsBudget(fast.presentedStats()).meetsP95 === true);

// --- JSON export schema + honesty ---
const exp = buildPerfExport(rec2, {
  gameVersion: GAME_VERSION,
  exportedAtIso: '2026-12-12T00:00:00.000Z',
  userAgent: 'simulation-test',
  viewport: { width: 360, height: 800, devicePixelRatio: 2, coarsePointer: true },
  enginePacing: { presentedFps: 30 },
  qualityMode: 'auto',
  qualityTier: 2,
});
const json = JSON.stringify(exp);
check('export schema + version', exp.schema === PERF_EXPORT_SCHEMA && exp.gameVersion === 'V3.90');
check('export carries presented/longtask/loaf/quality/heavy/budget',
  !!exp.presentedFrames && !!exp.longTasks && !!exp.longAnimationFrames &&
  exp.dynamicQuality.transitions.length === 3 && exp.heavyWorkSlices.length === 2 &&
  exp.budget30Fps.status === 'proposal-only');
check('export honesty: no Redmi claim, this device only',
  exp.honesty.redmi13Claim === false &&
  exp.honesty.measuredOnThisDeviceOnly === true &&
  exp.honesty.compositorDropObservableFromJs === false);
check('export JSON round-trips', JSON.parse(json).schema === PERF_EXPORT_SCHEMA);

// --- Chunked heavy work: ordered slices, error still cleans up ---
let clock = 0;
const order: string[] = [];
const timed: [string, number][] = [];
const sched = new SecondaryWorkScheduler(1.5, 512, () => clock,
  (label, ms) => timed.push([label, ms]));
sched.enqueueChunked('env:pmrem', [
  () => { order.push('create'); clock += 1; },
  () => { order.push('generate'); clock += 40; },
  () => { order.push('assign'); clock += 1; },
]);
let slices = 0;
while (sched.pending > 0 && slices < 10) { sched.runSlice(); slices++; }
check('chunked steps run in exact order', order.join(',') === 'create,generate,assign');
check('chunked steps split across slices', slices >= 2);
check('each slice task timed by label',
  timed.length === 3 && timed[1][0] === 'env:pmrem#1' && timed[1][1] === 40);
const order2: string[] = [];
const sched2 = new SecondaryWorkScheduler(1.5, 512, () => 0);
sched2.enqueueChunked('x:y', [
  () => { order2.push('a'); throw new Error('boom'); },
  () => { order2.push('b'); },
]);
let threw = false;
try { sched2.runSlice(); } catch { threw = true; }
sched2.runSlice();
check('step error rethrown, cleanup step still runs', threw && order2.join(',') === 'a,b');

// --- Wiring: engine PMREM split + timing, App start, UI export ---
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('PMREM split into chunked slices',
  engine.includes("enqueueChunked('env:pmrem'") &&
  !engine.includes("secondaryWork.enqueue('env:pmrem'"));
check('engine times secondary work into recorder',
  engine.includes('recordHeavyWork(label, ms)'));
const app = readFileSync('src/App.tsx', 'utf8');
check('App starts independent recorder + logs quality',
  app.includes('startPerfRecorder()') && app.includes("recordQuality("));
const perfUi = readFileSync('src/components/perf.tsx', 'utf8');
check('Settings exports JSON measurement',
  perfUi.includes('حفظ قياس الأداء') &&
  perfUi.includes('buildPerfExport') &&
  perfUi.includes('noor:perf-last-export'));
check('UI shows presented frames + budget proposal',
  perfUi.includes('إطارات معروضة فعليًا') && perfUi.includes('جهازك داخل حد السرعة المقترح'));

console.log(fail ? `${fail} FAILURES` : 'ALL PASS');
if (fail) process.exit(1);
