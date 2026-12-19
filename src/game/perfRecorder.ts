// Independent performance measurement (V3.90, dev only).
//
// Why a SECOND, independent recorder beside framePacing.ts:
// framePacing measures the engine's own render-submitting rAF
// cadence (JS side). This recorder measures PRESENTED frames from
// outside the engine: a double-rAF probe. A callback scheduled in
// frame N runs in frame N+1 only after frame N went through the
// browser's paint/compositor cycle, so its timestamp confirms a
// presented frame cycle — it is not a count of JS ticks, sim
// steps, or draw submissions. Honest limit, stated in every
// export: a frame the compositor drops AFTER submission is not
// observable from JS; no number here claims otherwise, and no
// number here is a Redmi 13 (or any device) result until the
// export is produced ON that device.
//
// Also recorded, each with an explicit availability flag (never
// invented when the browser lacks the API):
// - long tasks (PerformanceObserver 'longtask', >50ms blocks)
// - long animation frames ('long-animation-frame', LoAF) with
//   render/style-layout split when present
// - JS heap memory (performance.memory, Chromium only) +
//   deviceMemory / hardwareConcurrency hints
// - dynamic-quality tier/mode transitions with reason
// - heavy secondary-work slices (label + ms) fed by the engine
// - freezes: presented-frame gaps >100ms / >250ms while visible
//
// The 30 FPS figure is a PROPOSED measurement budget only
// (p95 presented interval <= 33.3ms), evaluated against whatever
// device produced the export. It is never a performance claim.
//
// Zero network, zero React state: module-level singleton, cheap
// callbacks, bounded rings. Export = one JSON file the owner can
// save on his phone and share later; nothing is uploaded.

export const PERF_EXPORT_SCHEMA = 'noor-perf-measure/1';
export const PERF_BUDGET_TARGET_FPS = 30;
export const PERF_BUDGET_FRAME_MS = 33.3;
export const PERF_FREEZE_MS = 100;
export const PERF_HARD_FREEZE_MS = 250;
const RING_CAP = 600; // ~20s at 30fps of presented intervals
const LOG_CAP = 64;

const r1 = (v: number) => Math.round(v * 10) / 10;

export interface PresentedStats {
  method: 'double-raf-presentation-proxy';
  compositorDropObservable: false;
  presentedFrames: number;
  windowMs: number;
  presentedFps: number;
  avgMs: number; p50Ms: number; p95Ms: number; p99Ms: number; worstMs: number;
  over333: number; over50: number;
  freezesOver100Ms: number;
  freezesOver250Ms: number;
  longestFreezeMs: number;
  visibilityGaps: number;
}

export interface LongTaskStats {
  available: boolean;
  count: number;
  totalMs: number;
  worstMs: number;
  over100Ms: number;
}

export interface LoafStats {
  available: boolean;
  count: number;
  worstMs: number;
  worstBlockingMs: number;
  avgRenderMs: number;
  avgStyleLayoutMs: number;
}

export interface MemorySnapshot {
  available: boolean;
  usedJsHeapMb: number | null;
  totalJsHeapMb: number | null;
  jsHeapLimitMb: number | null;
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
}

export interface QualityTransition {
  atMs: number;
  tier: number;
  mode: string;
  reason: string;
}

export interface HeavyWorkEntry {
  label: string;
  ms: number;
  count: number;
  worstMs: number;
}

export interface Budget30Evaluation {
  targetFps: number;
  frameBudgetMs: number;
  status: 'proposal-only';
  evaluatedOnThisDeviceOnly: true;
  sampleFrames: number;
  meetsP95: boolean | null;
  meetsP99DoubleBudget: boolean | null;
  noteAr: string;
}

export function evaluate30FpsBudget(p: PresentedStats): Budget30Evaluation {
  const enough = p.presentedFrames >= 120;
  return {
    targetFps: PERF_BUDGET_TARGET_FPS,
    frameBudgetMs: PERF_BUDGET_FRAME_MS,
    status: 'proposal-only',
    evaluatedOnThisDeviceOnly: true,
    sampleFrames: p.presentedFrames,
    meetsP95: enough ? p.p95Ms <= PERF_BUDGET_FRAME_MS : null,
    meetsP99DoubleBudget: enough ? p.p99Ms <= PERF_BUDGET_FRAME_MS * 2 : null,
    noteAr:
      'ميزانية 30 إطارًا مقترحة للقياس فقط (p95 ≤ 33.3ms)، ' +
      'وليست ادعاء أداء على Redmi 13 أو أي\nجهاز لم يُنتج هذا الملف.',
  };
}

type RafFn = (cb: (t: number) => void) => number;
type CancelFn = (id: number) => void;

export class PerfRecorder {
  private intervals = new Float64Array(RING_CAP);
  private head = 0;
  private n = 0;
  private presentedFrames = 0;
  private firstPresentedAtMs = 0;
  private lastPresentedAtMs = 0;
  private freezes100 = 0;
  private freezes250 = 0;
  private longestFreezeMs = 0;
  private visibilityGaps = 0;

  private longTaskAvailable = false;
  private longTaskCount = 0;
  private longTaskTotalMs = 0;
  private longTaskWorstMs = 0;
  private longTaskOver100 = 0;

  private loafAvailable = false;
  private loafCount = 0;
  private loafWorstMs = 0;
  private loafWorstBlockingMs = 0;
  private loafRenderSumMs = 0;
  private loafStyleLayoutSumMs = 0;
  private loafSplitSamples = 0;

  private qualityLog: QualityTransition[] = [];
  private heavyWork = new Map<string, HeavyWorkEntry>();

  private running = false;
  private rafId = 0;
  private raf: RafFn | null = null;
  private cancelRaf: CancelFn | null = null;
  private observers: { disconnect: () => void }[] = [];
  private onVisibility: (() => void) | null = null;
  readonly startedAtMs: number;

  constructor(nowMs: number = typeof performance !== 'undefined' ? performance.now() : 0) {
    this.startedAtMs = nowMs;
  }

  /** One presentation-confirmed frame (double-rAF second callback,
   *  or a synthetic stamp in tests). First stamp is a baseline. */
  recordPresented(atMs: number): void {
    if (!Number.isFinite(atMs) || atMs <= 0) return;
    if (this.lastPresentedAtMs > 0) {
      const gap = atMs - this.lastPresentedAtMs;
      if (gap <= 0) return;
      this.intervals[this.head] = gap;
      this.head = (this.head + 1) % RING_CAP;
      if (this.n < RING_CAP) this.n += 1;
      if (gap > PERF_FREEZE_MS) this.freezes100 += 1;
      if (gap > PERF_HARD_FREEZE_MS) this.freezes250 += 1;
      if (gap > this.longestFreezeMs) this.longestFreezeMs = gap;
    } else {
      this.firstPresentedAtMs = atMs;
    }
    this.lastPresentedAtMs = atMs;
    this.presentedFrames += 1;
  }

  /** Hidden-tab gap: rAF stops while hidden; the covered interval
   *  is a visibility gap, never counted as a freeze. */
  recordVisibilityGap(): void {
    this.visibilityGaps += 1;
    this.lastPresentedAtMs = 0;
    this.firstPresentedAtMs = 0;
  }

  recordLongTask(durationMs: number): void {
    this.longTaskAvailable = true;
    if (!Number.isFinite(durationMs) || durationMs <= 0) return;
    this.longTaskCount += 1;
    this.longTaskTotalMs += durationMs;
    if (durationMs > this.longTaskWorstMs) this.longTaskWorstMs = durationMs;
    if (durationMs > 100) this.longTaskOver100 += 1;
  }

  recordLoaf(entry: {
    duration: number;
    renderStart?: number;
    styleAndLayoutStart?: number;
    startTime?: number;
    blockingDuration?: number;
  }): void {
    this.loafAvailable = true;
    if (!Number.isFinite(entry.duration) || entry.duration <= 0) return;
    this.loafCount += 1;
    if (entry.duration > this.loafWorstMs) this.loafWorstMs = entry.duration;
    const blocking = entry.blockingDuration ?? 0;
    if (Number.isFinite(blocking) && blocking > this.loafWorstBlockingMs) {
      this.loafWorstBlockingMs = blocking;
    }
    // LoAF split (when the browser provides it): renderStart and
    // styleAndLayoutStart are absolute stamps on the same clock as
    // startTime; render span = styleAndLayoutStart - renderStart.
    if (
      typeof entry.startTime === 'number' &&
      typeof entry.renderStart === 'number' && entry.renderStart > 0 &&
      typeof entry.styleAndLayoutStart === 'number' &&
      entry.styleAndLayoutStart >= entry.renderStart
    ) {
      this.loafRenderSumMs += entry.styleAndLayoutStart - entry.renderStart;
      this.loafStyleLayoutSumMs +=
        entry.startTime + entry.duration - entry.styleAndLayoutStart;
      this.loafSplitSamples += 1;
    }
  }

  setObserverAvailability(longTask: boolean, loaf: boolean): void {
    if (longTask) this.longTaskAvailable = true;
    if (loaf) this.loafAvailable = true;
  }

  recordQuality(tier: number, mode: string, reason: string, atMs?: number): void {
    this.qualityLog.push({
      atMs: Math.round(atMs ?? (typeof performance !== 'undefined' ? performance.now() : 0)),
      tier, mode, reason,
    });
    if (this.qualityLog.length > LOG_CAP) this.qualityLog.shift();
  }

  recordHeavyWork(label: string, ms: number): void {
    if (!label || !Number.isFinite(ms) || ms < 0) return;
    const e = this.heavyWork.get(label) ?? { label, ms: 0, count: 0, worstMs: 0 };
    e.ms = r1(e.ms + ms);
    e.count += 1;
    if (ms > e.worstMs) e.worstMs = r1(ms);
    this.heavyWork.set(label, e);
  }

  presentedStats(): PresentedStats {
    const vals: number[] = [];
    for (let k = 0; k < this.n; k++) {
      vals.push(this.intervals[(this.head - this.n + k + RING_CAP * 2) % RING_CAP]);
    }
    vals.sort((a, b) => a - b);
    const pct = (q: number) =>
      vals.length ? vals[Math.min(vals.length - 1, Math.floor(vals.length * q))] : 0;
    const sum = vals.reduce((a, b) => a + b, 0);
    const avgMs = vals.length ? sum / vals.length : 0;
    const windowMs =
      this.firstPresentedAtMs > 0 && this.lastPresentedAtMs > this.firstPresentedAtMs
        ? this.lastPresentedAtMs - this.firstPresentedAtMs
        : sum;
    return {
      method: 'double-raf-presentation-proxy',
      compositorDropObservable: false,
      presentedFrames: this.presentedFrames,
      windowMs: r1(windowMs),
      presentedFps: avgMs > 0 ? Math.round(1000 / avgMs) : 0,
      avgMs: r1(avgMs),
      p50Ms: r1(pct(0.5)),
      p95Ms: r1(pct(0.95)),
      p99Ms: r1(pct(0.99)),
      worstMs: r1(vals.length ? vals[vals.length - 1] : 0),
      over333: vals.filter((v) => v > 33.3).length,
      over50: vals.filter((v) => v > 50).length,
      freezesOver100Ms: this.freezes100,
      freezesOver250Ms: this.freezes250,
      longestFreezeMs: r1(this.longestFreezeMs),
      visibilityGaps: this.visibilityGaps,
    };
  }

  longTaskStats(): LongTaskStats {
    return {
      available: this.longTaskAvailable,
      count: this.longTaskCount,
      totalMs: r1(this.longTaskTotalMs),
      worstMs: r1(this.longTaskWorstMs),
      over100Ms: this.longTaskOver100,
    };
  }

  loafStats(): LoafStats {
    return {
      available: this.loafAvailable,
      count: this.loafCount,
      worstMs: r1(this.loafWorstMs),
      worstBlockingMs: r1(this.loafWorstBlockingMs),
      avgRenderMs: this.loafSplitSamples ? r1(this.loafRenderSumMs / this.loafSplitSamples) : 0,
      avgStyleLayoutMs: this.loafSplitSamples
        ? r1(this.loafStyleLayoutSumMs / this.loafSplitSamples)
        : 0,
    };
  }

  qualityTransitions(): QualityTransition[] {
    return [...this.qualityLog];
  }

  heavyWorkStats(): HeavyWorkEntry[] {
    return [...this.heavyWork.values()].sort((a, b) => b.ms - a.ms);
  }

  /** Start the independent probe + observers. Injectable rAF for
   *  simulation tests; browser defaults otherwise. Idempotent. */
  start(deps?: { raf?: RafFn; cancelRaf?: CancelFn }): void {
    if (this.running) return;
    const raf: RafFn | null =
      deps?.raf ??
      (typeof requestAnimationFrame === 'function'
        ? (cb) => requestAnimationFrame(cb)
        : null);
    if (!raf) return;
    this.raf = raf;
    this.cancelRaf =
      deps?.cancelRaf ??
      (typeof cancelAnimationFrame === 'function'
        ? (id) => cancelAnimationFrame(id)
        : () => undefined);
    this.running = true;
    // Double-rAF: outer callback runs before paint of frame N;
    // inner callback runs in frame N+1, i.e. after frame N was
    // presented through the compositor cycle. Only the inner
    // stamp is recorded — JS ticks alone never count.
    const loop = () => {
      if (!this.running || !this.raf) return;
      this.rafId = this.raf(() => {
        if (!this.running || !this.raf) return;
        this.rafId = this.raf((presentedAtMs) => {
          this.recordPresented(presentedAtMs);
          loop();
        });
      });
    };
    loop();
    this.startObservers();
    if (typeof document !== 'undefined' && !deps?.raf) {
      this.onVisibility = () => {
        if (document.hidden) this.recordVisibilityGap();
      };
      document.addEventListener('visibilitychange', this.onVisibility);
    }
  }

  private startObservers(): void {
    try {
      if (typeof PerformanceObserver === 'undefined') return;
      const supported: string[] =
        (PerformanceObserver as unknown as { supportedEntryTypes?: string[] })
          .supportedEntryTypes ?? [];
      if (supported.includes('longtask')) {
        const obs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) this.recordLongTask(e.duration);
        });
        obs.observe({ entryTypes: ['longtask'] });
        this.observers.push(obs);
        this.longTaskAvailable = true;
      }
      if (supported.includes('long-animation-frame')) {
        const obs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            const loaf = e as PerformanceEntry & {
              renderStart?: number;
              styleAndLayoutStart?: number;
              blockingDuration?: number;
            };
            this.recordLoaf({
              duration: loaf.duration,
              startTime: loaf.startTime,
              renderStart: loaf.renderStart,
              styleAndLayoutStart: loaf.styleAndLayoutStart,
              blockingDuration: loaf.blockingDuration,
            });
          }
        });
        obs.observe({ entryTypes: ['long-animation-frame'] });
        this.observers.push(obs);
        this.loafAvailable = true;
      }
    } catch {
      // Unsupported observer = availability stays false; the export
      // says so instead of reporting invented zeros as evidence.
    }
  }

  stop(): void {
    this.running = false;
    if (this.cancelRaf) this.cancelRaf(this.rafId);
    for (const o of this.observers) o.disconnect();
    this.observers = [];
    if (this.onVisibility && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility);
      this.onVisibility = null;
    }
  }

  get isRunning(): boolean {
    return this.running;
  }
}

/** Memory snapshot from whatever the browser exposes; absent API
 *  = available:false with nulls, never a guessed number. */
export function readMemorySnapshot(env?: {
  performance?: unknown;
  navigator?: unknown;
}): MemorySnapshot {
  const perf = (env?.performance ??
    (typeof performance !== 'undefined' ? performance : undefined)) as
    | { memory?: { usedJSHeapSize?: number; totalJSHeapSize?: number; jsHeapSizeLimit?: number } }
    | undefined;
  const nav = (env?.navigator ??
    (typeof navigator !== 'undefined' ? navigator : undefined)) as
    | { deviceMemory?: number; hardwareConcurrency?: number }
    | undefined;
  const mem = perf?.memory;
  const mb = (v?: number) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? r1(v / 1048576) : null;
  const used = mb(mem?.usedJSHeapSize);
  return {
    available: used !== null,
    usedJsHeapMb: used,
    totalJsHeapMb: mb(mem?.totalJSHeapSize),
    jsHeapLimitMb: mb(mem?.jsHeapSizeLimit),
    deviceMemoryGb:
      typeof nav?.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
        ? nav.deviceMemory
        : null,
    hardwareConcurrency:
      typeof nav?.hardwareConcurrency === 'number' &&
      Number.isFinite(nav.hardwareConcurrency)
        ? nav.hardwareConcurrency
        : null,
  };
}

export interface PerfExportInput {
  gameVersion: string;
  exportedAtIso: string;
  userAgent: string;
  viewport: { width: number; height: number; devicePixelRatio: number; coarsePointer: boolean };
  enginePacing: unknown;
  qualityMode: string;
  qualityTier: number;
  /** Latest render/sky diagnostics snapshot (developer export
   *  only; never rendered on the player's face). */
  visualDiagnostics?: unknown;
}

/** One self-describing JSON measurement. Honesty notes travel
 *  inside the file so a shared export can never be read as a
 *  device claim it did not measure. */
export function buildPerfExport(rec: PerfRecorder, input: PerfExportInput) {
  const presented = rec.presentedStats();
  return {
    schema: PERF_EXPORT_SCHEMA,
    gameVersion: input.gameVersion,
    exportedAt: input.exportedAtIso,
    device: {
      userAgent: input.userAgent,
      viewport: input.viewport,
      memory: readMemorySnapshot(),
    },
    presentedFrames: presented,
    engineFramePacing: input.enginePacing,
    longTasks: rec.longTaskStats(),
    longAnimationFrames: rec.loafStats(),
    dynamicQuality: {
      mode: input.qualityMode,
      tier: input.qualityTier,
      transitions: rec.qualityTransitions(),
    },
    heavyWorkSlices: rec.heavyWorkStats(),
    visualQuality: input.visualDiagnostics ?? null,
    budget30Fps: evaluate30FpsBudget(presented),
    honesty: {
      measuredOnThisDeviceOnly: true,
      redmi13Claim: false,
      compositorDropObservableFromJs: false,
      noteAr:
        'هذا القياس من الجهاز الذي صدّره فقط. إطار يُسقطه الـcompositor ' +
        'بعد الإرسال لا يُرى من JavaScript، وعداد الإطارات المعروضة هنا ' +
        'double-rAF يؤكد اكتمال دورة عرض، لا عدّ نبضات\nJS. لا ادعاء عن ' +
        'Redmi 13 قبل تصدير هذا الملف منه نفسه.',
    },
  };
}

// Module singleton: App starts it once at mount; PerfSection reads
// and exports it. No React state, no rerender cost.
let singleton: PerfRecorder | null = null;
export function getPerfRecorder(): PerfRecorder {
  if (!singleton) singleton = new PerfRecorder();
  return singleton;
}
export function startPerfRecorder(): PerfRecorder {
  const rec = getPerfRecorder();
  rec.start();
  return rec;
}
