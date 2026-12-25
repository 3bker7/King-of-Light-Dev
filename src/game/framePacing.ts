// Frame pacing truth (احمد Redmi 13, 2026-12-09): FPS alone read
// high while the game felt heavy. Acceptance is frame-time
// p95/p99/worst and the sim/render/unattributed split, never FPS
// alone.
//
// What a sample IS (ChatGPT triple-gate objection, 2026-12-09):
// frameMs is the delta between requestAnimationFrame TIMESTAMPS of
// consecutive frames that actually submitted a render — the
// presentation cadence the browser scheduled, not a count of rAF
// callbacks, sim steps, or draw commands. A frame the compositor
// drops AFTER submission is not observable from JS and is not
// claimed. sim/render are measured main-thread spans inside the
// tick; the remainder is unattributedTime (vsync wait, compositing,
// input, GC, other tasks) — it is NOT measured wait and is never
// labelled as such.
//
// Triple-agreement merge (بيرو + Gemini + ChatGPT, 2026-12-09):
// samples live in a fixed Float64Array ring; percentiles come from
// fixed 0.1ms histograms updated incrementally — no sort on any
// frame and no sample-array allocation in stats() (low GC). Only
// recent valid samples count: samples older than the recency
// window expire out of the histograms, and reset() regroups from
// zero after a quality transition. Bottleneck classification
// (gpu/cpu/mixed/unknown) is evidence for the quality governor:
// quality must never be shed for a CPU bottleneck. Below the
// 120-sample gate the classification is 'unknown' and no quality
// decision may be taken from the sample.
//
// ChatGPT objection fix (2026-12-09): renderP95 is CPU render-
// SUBMISSION time, not GPU execution, and unattributed may be
// vsync/compositor/GC — neither is GPU evidence and neither may
// classify 'gpu'/'mixed'. GPU classification requires real
// asynchronous GPU timer-query samples (EXT_disjoint_timer_query_
// webgl2) fed via recordGpu(); without >=120 of them the verdict
// is 'unknown' (or 'cpu' when sim alone dominates), never a guess.
//
// ChatGPT remaining objection fix (2026-12-09): GPU queries are
// async — one begun before a quality transition can resolve after
// reset() and masquerade as fresh evidence. Every query therefore
// carries the recorder generation + start timestamp captured when
// it BEGAN; recordGpu rejects a stale generation or a start before
// the last reset, and GPU samples expire on the same 10s recency
// window as frame samples. The 120-sample GPU gate is earned only
// on current-generation, in-window evidence.

import {
  copySceneDrawSnapshot, sceneDrawSnapshotIsExact,
  type SceneDrawSnapshot,
} from '../world3d/sceneDrawAttribution';

export type BottleneckKind = 'gpu' | 'cpu' | 'mixed' | 'unknown';

/** Minimum presented-frame samples before any quality decision. */
export const FRAME_PACING_MIN_SAMPLES = 120;
/** Severe-pressure GPU evidence floor (V3.2690): at
 *  the live ~6fps, 120 samples inside 10s is
 *  unreachable, yet gpuP95 147.7-151.7ms matched
 *  unattributed 141.7-165ms while sim/render were
 *  ~1-2/4-7ms — the culprit was GPU execution
 *  hidden behind the full gate. Severe frames may
 *  classify from this many real timer samples. */
export const FRAME_PACING_SEVERE_GPU_MIN_SAMPLES = 30;
/** Longest frame delta accepted as evidence. A genuinely heavy
 *  frame (software rasterization can exceed 1s) MUST be recorded:
 *  rejecting >1000ms left frames=0 and the FPS chip stuck on
 *  «جارٍ القياس» forever (owner sim, 2026-12-09). Deltas beyond
 *  this are suspension gaps (hidden tab), not presented frames. */
export const FRAME_PACING_MAX_FRAME_MS = 10000;

/** FPS readout display state: a real presented-frame number,
 *  null while briefly measuring, or 'unavailable' once the
 *  watchdog deadline passes with no usable stats. */
export type FpsDisplay = number | null | 'unavailable' | 'suspended';

/** Published stats older than this are stale: never shown as a
 *  current FPS number. The engine publishes every 500ms, so
 *  1500ms tolerates two missed publishes on a heavy frame. */
export const FPS_STATS_MAX_STALE_MS = 1500;

/** Hard deadline for the «جارٍ القياس» label. An independent UI
 *  watchdog (not the engine publish path) bounds it: if no usable
 *  presented-frame stats arrive within this window — no event at
 *  all, presentation suspended, or zero recorded samples — the
 *  readout says unavailable instead of measuring forever. It
 *  never invents an FPS number. The 120-sample gate is NOT a
 *  display gate: it only guards quality/bottleneck decisions,
 *  and below 12 FPS it is unreachable inside the 10s recency
 *  window (3 FPS keeps ~31 samples), so gating the readout on
 *  it would stick it forever exactly on heavy devices. */
export const FPS_MEASURING_DEADLINE_MS = 3000;

export function fpsDisplayState(
  pacing: FramePacingStats | null,
  measuringForMs: number,
  active = true,
  opts?: { statsAgeMs?: number; maxStaleMs?: number }
): FpsDisplay {
  if (!active) return null;
  const maxStaleMs = opts?.maxStaleMs ?? FPS_STATS_MAX_STALE_MS;
  const fresh = (opts?.statsAgeMs ?? 0) <= maxStaleMs;
  // Explicit suspension state (owner sim 2026-12-09): a heavy
  // window throttling presentation is NOT a measurement failure.
  // It reads «معلّق بسبب نافذة» for as long as it lasts — past
  // the watchdog deadline too — and never as unavailable or as
  // the 250ms heartbeat cap dressed up as game FPS.
  if (pacing && pacing.renderSuspended && fresh) return 'suspended';
  // V3.2383 zero honesty: presentedFps is 0 when no frame was
  // presented inside the last second while older samples remain
  // (frames > 0). That zero is an unmeasured second, not a slow
  // measurement — it must never display as a number/band. Only a
  // positive finite presented fps is a real measurement; zero
  // falls through to measuring, then honest unavailable.
  if (pacing && !pacing.renderSuspended && pacing.frames > 0 && fresh &&
      Number.isFinite(pacing.presentedFps) && pacing.presentedFps > 0) {
    return pacing.presentedFps;
  }
  // No stats, zero samples, or stale stats past maxStaleMs: an
  // old number is never shown as current. Measuring is bounded
  // by the watchdog deadline, then honest unavailable.
  return measuringForMs >= FPS_MEASURING_DEADLINE_MS ? 'unavailable' : null;
}

export interface CachedFramePacing {
  stats: FramePacingStats;
  publishedAtMs: number;
  ageMs: number;
  fresh: boolean;
}

// Module-level last-stats cache: a subscriber that mounts after
// the last 500ms broadcast reads the latest stats immediately
// instead of waiting blind (and a suspended state is visible at
// once). Freshness is explicit — stale entries are labelled
// stale and fpsDisplayState refuses their number.
let lastFramePacing: { stats: FramePacingStats; publishedAtMs: number } | null = null;

export function publishFramePacingStats(
  stats: FramePacingStats,
  publishedAtMs: number,
  target?: { dispatchEvent: (e: Event) => boolean } | null
): void {
  lastFramePacing = { stats, publishedAtMs };
  const t = target ?? (typeof window !== 'undefined' ? window : null);
  t?.dispatchEvent(new CustomEvent('noor:frame-pacing', { detail: stats }));
}

export function getLastFramePacingStats(
  nowMs: number,
  maxStaleMs: number = FPS_STATS_MAX_STALE_MS
): CachedFramePacing | null {
  if (!lastFramePacing) return null;
  const ageMs = Math.max(0, nowMs - lastFramePacing.publishedAtMs);
  return {
    stats: lastFramePacing.stats,
    publishedAtMs: lastFramePacing.publishedAtMs,
    ageMs,
    fresh: ageMs <= maxStaleMs,
  };
}

/** Test isolation for the module cache. */
export function clearFramePacingStatsCache(): void {
  lastFramePacing = null;
}

export interface FramePacingStats {
  frames: number;
  /** True once frames >= FRAME_PACING_MIN_SAMPLES (decision gate). */
  sampleGateReady: boolean;
  bottleneck: BottleneckKind;
  /** 0..1 evidence confidence; downgrades require >= 0.6. */
  bottleneckConfidence: number;
  avgMs: number; p50Ms: number; p95Ms: number; p99Ms: number; worstMs: number;
  over167: number; over333: number; over50: number;
  simAvgMs: number; simP95Ms: number;
  renderAvgMs: number; renderP95Ms: number;
  /** frame - sim - render remainder; NOT measured wait. */
  unattributedAvgMs: number;
  unattributedP95Ms: number;
  presentedFps: number;
  onePercentLowFps: number;
  /** Real renderer.info.render.calls of the last presented frame. */
  drawCalls: number;
  /** Recent samples rejected as invalid attribution (V3.2690):
   *  never clamped into the split. */
  rejectedSamples: number;
  rejectedOverFrameSamples: number;
  /** Real GPU timer-query evidence (never render/unattributed). */
  gpuSamples: number;
  gpuP95Ms: number;
  gpuMeasured: boolean;
  /** V3.2695 split of the SAME timer evidence by the
   *  shadow-frame flag captured at query begin: the
   *  blended p95 cannot prove shadow-pass vs base
   *  (terrain-shader) cost. Unflagged samples join
   *  neither split. Classification still reads the
   *  blended gpuP95Ms exactly as before. */
  gpuShadowSamples: number;
  gpuShadowP95Ms: number;
  gpuNonShadowSamples: number;
  gpuNonShadowP95Ms: number;
  /** renderer.info.render.triangles of the last
   *  presented frame, and split by shadow frame so
   *  the 490->904 draw jump gets its triangle twin. */
  triangles: number;
  drawCallsShadow: number;
  trianglesShadow: number;
  drawCallsNonShadow: number;
  trianglesNonShadow: number;
  /** Game clock seconds-of-day + sky phase of the
   *  last presented frame (-1/'unknown' before it):
   *  lamp-light cost is only readable against these. */
  timeOfDaySeconds: number;
  skyPhase: string;
  /** Measured cost of the last quality transition. */
  qualityTransitionCount: number;
  qualityTransitionApplyMs: number;
  qualityTransitionFirstRenderMs: number;
  /** Long tasks (>50ms main-thread blocks) seen by the observer. */
  longTaskCount: number;
  longTaskWorstMs: number;
  /** V3.2700 scene-group draw attribution of the last
   *  exact shadow / non-shadow presented frame. Null
   *  until an exact frame lands; rejected counts frames
   *  whose group sums did not match renderer.info. */
  sceneDrawGroups: {
    shadow: SceneDrawSnapshot | null;
    nonShadow: SceneDrawSnapshot | null;
    rejected: number;
  };
  /** Heavy-window heartbeat throttle active (250ms render cap). */
  renderSuspended: boolean;
  /** Positively identified software WebGL renderer. */
  isSoftwareGl: boolean;
  /** V3.2731 renderer context captured beside the pacing
   *  snapshot: fragment cost is unreadable without the
   *  actual drawing-buffer pixels, pixel ratio, quality
   *  tier, visible PointLights and compiled programs.
   *  Unknown values stay explicit (0 / -1), never guessed. */
  frameContext: {
    bufferWidth: number;
    bufferHeight: number;
    pixelRatio: number;
    qualityTier: number;
    visiblePointLights: number;
    programCount: number;
    capturedAtMs: number;
  };
}

/**
 * Classify the bottleneck from percentile shares of the frame.
 * sim = main-thread simulation span (CPU). render = main-thread
 * render-submission span. unattributed = presentation remainder
 * (GPU/compositor/vsync/GC — not directly observable from JS).
 * - cpu:   sim dominates; shedding graphics quality cannot help.
 * - gpu:   REAL GPU timer-query p95 dominates while sim is small.
 *          Render-submission and unattributed are never GPU proof.
 * - mixed: sim and measured GPU both carry a large share.
 * - unknown: below a sample gate, no GPU measurement, or no side
 *          dominates. Unknown never sheds quality.
 */
export interface BottleneckClassification {
  kind: BottleneckKind;
  confidence: number;
}

export function classifyBottleneckDetailed(input: {
  frames: number;
  p95Ms: number;
  p99Ms?: number;
  simP95Ms: number;
  renderP95Ms: number;
  unattributedP95Ms: number;
  /** Real GPU timer-query p95; absent = GPU not measured. */
  gpuP95Ms?: number;
  gpuSamples?: number;
}): BottleneckClassification {
  const { frames, p95Ms, simP95Ms } = input;
  if (!Number.isFinite(p95Ms) || p95Ms <= 0) return { kind: 'unknown', confidence: 0 };
  const severe = p95Ms > 50 &&
    typeof input.p99Ms === 'number' && input.p99Ms > 66.7;
  if (frames < FRAME_PACING_MIN_SAMPLES &&
      !(severe && frames >= FRAME_PACING_SEVERE_GPU_MIN_SAMPLES)) {
    return { kind: 'unknown', confidence: 0 };
  }
  const cpuShare = Math.max(0, simP95Ms) / p95Ms;
  const gpuMeasured =
    typeof input.gpuP95Ms === 'number' && Number.isFinite(input.gpuP95Ms) &&
    (input.gpuSamples ?? 0) >=
      (severe ? FRAME_PACING_SEVERE_GPU_MIN_SAMPLES
              : FRAME_PACING_MIN_SAMPLES);
  // Render submission (CPU) and unattributed (vsync/compositor/GC)
  // are explicitly NOT GPU evidence: gpuShare is 0 unmeasured.
  const gpuShare = gpuMeasured ? Math.max(0, input.gpuP95Ms as number) / p95Ms : 0;
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  if (cpuShare >= 0.5 && gpuShare >= 0.5) {
    return { kind: 'mixed', confidence: clamp01(0.6 + Math.min(cpuShare, gpuShare) - 0.5) };
  }
  if (cpuShare >= 0.5) {
    return { kind: 'cpu', confidence: clamp01(0.6 + (cpuShare - 0.5)) };
  }
  if (gpuShare >= 0.5 && cpuShare < 0.3) {
    return { kind: 'gpu', confidence: clamp01(0.6 + (gpuShare - 0.5) + (0.3 - cpuShare) / 2) };
  }
  if (cpuShare >= 0.3 && gpuShare >= 0.3) {
    return { kind: 'mixed', confidence: clamp01(0.45 + Math.min(cpuShare, gpuShare) - 0.3) };
  }
  return { kind: 'unknown', confidence: 0.25 };
}

export function classifyBottleneck(input: {
  frames: number;
  p95Ms: number;
  p99Ms?: number;
  simP95Ms: number;
  renderP95Ms: number;
  unattributedP95Ms: number;
  gpuP95Ms?: number;
  gpuSamples?: number;
}): BottleneckKind {
  return classifyBottleneckDetailed(input).kind;
}

const CAP = 240;
/** Samples older than this expire: decisions use recent evidence. */
export const FRAME_PACING_RECENCY_MS = 10000;
// Fixed 0.1ms histogram buckets 0..1000ms: percentiles stay exact
// to 0.1ms even above 100ms (no overflow bucket swallowing the
// tail). Cumulative scans, never a sort.
const BUCKETS = 10001;
const bucketOf = (ms: number) =>
  Math.max(0, Math.min(BUCKETS - 1, Math.round(ms * 10)));

export class FramePacingRecorder {
  // Fixed ring + fixed histograms: record()/stats() allocate no
  // sample arrays and never sort (low GC, no per-frame sort).
  private frame = new Float64Array(CAP);
  private sim = new Float64Array(CAP);
  private render = new Float64Array(CAP);
  private unattributed = new Float64Array(CAP);
  private stamp = new Float64Array(CAP);
  private frameHist = new Uint32Array(BUCKETS);
  private simHist = new Uint32Array(BUCKETS);
  private renderHist = new Uint32Array(BUCKETS);
  private unattributedHist = new Uint32Array(BUCKETS);
  private frameSum = 0; private simSum = 0;
  private renderSum = 0; private unattributedSum = 0;
  private n = 0; private head = 0;
  private syntheticClockMs = 0;
  private lastSeenMs = 0;
  private drawCalls = 0;
  private triangles = 0;
  private drawCallsShadow = 0;
  private trianglesShadow = 0;
  private drawCallsNonShadow = 0;
  private trianglesNonShadow = 0;
  private timeOfDaySeconds = -1;
  private skyPhase = 'unknown';
  // Real GPU timer-query samples: own ring/histogram, fed async.
  private gpu = new Float64Array(CAP);
  private gpuStamp = new Float64Array(CAP);
  private gpuHist = new Uint32Array(BUCKETS);
  private gpuN = 0; private gpuHead = 0;
  // V3.2695 shadow split: 1 = shadow frame, 0 = not,
  // 2 = unflagged (total only, never guessed).
  private gpuShadowFlag = new Uint8Array(CAP).fill(2);
  private gpuShadowHist = new Uint32Array(BUCKETS);
  private gpuNonShadowHist = new Uint32Array(BUCKETS);
  private gpuShadowN = 0; private gpuNonShadowN = 0;
  // Evidence generation: bumped by every reset(). A GPU query
  // captures it at begin; results from an older generation are
  // pre-transition evidence and are rejected on arrival.
  private generation = 0;
  private lastResetAtMs = Number.NEGATIVE_INFINITY;
  private transitionCount = 0;
  private transitionApplyMs = 0;
  private transitionFirstRenderMs = 0;
  private longTaskCount = 0;
  private longTaskWorstMs = 0;
  // Rejected-attribution evidence (V3.2690): fixed stamp
  // rings on the same 10s recency window as valid samples.
  private rejectedStamp = new Float64Array(CAP);
  private rejectedN = 0; private rejectedHead = 0;
  private rejectedOverFrameStamp = new Float64Array(CAP);
  private rejectedOverFrameN = 0;
  private rejectedOverFrameHead = 0;
  private sceneDrawShadow: SceneDrawSnapshot | null = null;
  private sceneDrawNonShadow: SceneDrawSnapshot | null = null;
  private sceneDrawRejected = 0;
  private renderSuspended = false;
  private isSoftwareGl = false;
  private frameContext: FramePacingStats['frameContext'] = {
    bufferWidth: 0,
    bufferHeight: 0,
    pixelRatio: 0,
    qualityTier: -1,
    visiblePointLights: -1,
    programCount: -1,
    capturedAtMs: -1,
  };

  /** Engine runtime flags, published with every stats snapshot so
   *  a throttled/software frame rate is never mistaken for CPU. */
  setRuntimeState(renderSuspended: boolean, isSoftwareGl: boolean): void {
    this.renderSuspended = renderSuspended === true;
    this.isSoftwareGl = isSoftwareGl === true;
  }

  /** V3.2731: stamp the renderer's live context onto the next
   *  pacing snapshot. Sanitized here so a bad read can never
   *  publish NaN/negative evidence; unknown stays explicit. */
  setFrameContext(input: FramePacingStats['frameContext']): void {
    const count = (v: number) =>
      Number.isFinite(v) && v >= 0 ? Math.floor(v) : -1;
    const pixels = (v: number) =>
      Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    this.frameContext = {
      bufferWidth: pixels(input.bufferWidth),
      bufferHeight: pixels(input.bufferHeight),
      pixelRatio: Number.isFinite(input.pixelRatio) &&
        input.pixelRatio > 0
        ? Math.round(input.pixelRatio * 1000) / 1000 : 0,
      qualityTier: Number.isInteger(input.qualityTier) &&
        input.qualityTier >= 0 && input.qualityTier <= 2
        ? input.qualityTier : -1,
      visiblePointLights: count(input.visiblePointLights),
      programCount: count(input.programCount),
      capturedAtMs: Number.isFinite(input.capturedAtMs) &&
        input.capturedAtMs >= 0
        ? Math.round(input.capturedAtMs) : -1,
    };
  }

  /** Regroup from zero (after a quality transition): the 120-sample
   *  gate must be earned again on post-transition evidence. */
  /** Current evidence generation; capture at GPU-query begin. */
  get evidenceGeneration(): number { return this.generation; }

  reset(atMs?: number): void {
    this.generation += 1;
    if (typeof atMs === 'number' && Number.isFinite(atMs)) {
      this.lastResetAtMs = atMs;
    }
    this.frameHist.fill(0); this.simHist.fill(0);
    this.renderHist.fill(0); this.unattributedHist.fill(0);
    this.frameSum = 0; this.simSum = 0;
    this.renderSum = 0; this.unattributedSum = 0;
    this.n = 0; this.head = 0;
    this.gpuHist.fill(0); this.gpuN = 0; this.gpuHead = 0;
    this.gpuShadowFlag.fill(2);
    this.gpuShadowHist.fill(0); this.gpuNonShadowHist.fill(0);
    this.gpuShadowN = 0; this.gpuNonShadowN = 0;
    this.longTaskCount = 0; this.longTaskWorstMs = 0;
    // V3.2696: last-value fields are generation
    // evidence too — clear them so a reset never
    // mixes the previous generation's frame values
    // with fresh GPU samples.
    this.drawCalls = 0; this.triangles = 0;
    this.drawCallsShadow = 0; this.trianglesShadow = 0;
    this.drawCallsNonShadow = 0;
    this.trianglesNonShadow = 0;
    this.timeOfDaySeconds = -1; this.skyPhase = 'unknown';
    this.rejectedN = 0; this.rejectedHead = 0;
    this.rejectedOverFrameN = 0;
    this.rejectedOverFrameHead = 0;
    this.sceneDrawShadow = null;
    this.sceneDrawNonShadow = null;
    this.sceneDrawRejected = 0;
  }

  /** One presented frame's scene-group attribution.
   *  Only an exact snapshot (group sums == renderer.info
   *  totals for that frame) becomes evidence. */
  recordSceneDrawGroups(
    snap: SceneDrawSnapshot, shadowFrame: boolean
  ): boolean {
    if (!sceneDrawSnapshotIsExact(snap)) {
      this.sceneDrawRejected += 1;
      return false;
    }
    const copy = copySceneDrawSnapshot(snap);
    if (shadowFrame) this.sceneDrawShadow = copy;
    else this.sceneDrawNonShadow = copy;
    return true;
  }

  /**
   * One real GPU timer-query result (ms of GPU execution).
   * `generation`/`startedAtMs` are REQUIRED and captured when the
   * query BEGAN: a sample without temporal proof is not evidence
   * and is rejected, as is a result begun before the last reset()
   * however late it resolves. Samples are stamped with their
   * start time and expire on the same recency window as frame
   * samples.
   */
  recordGpu(
    ms: number,
    opts: { generation: number; startedAtMs: number; atMs?: number;
      /** Shadow-map update ran in the queried frame,
       *  captured at query begin. Absent = unflagged:
       *  joins the total, neither split. */
      shadowFrame?: boolean;
      /** V3.2696: the queried frame's own draws/
       *  triangles/clock/phase, attached to the
       *  query after its render. Lands only when
       *  this sample settles — never from a later
       *  presented frame. */
      frame?: {
        drawCalls?: number; triangles?: number;
        timeOfDaySeconds?: number; skyPhase?: string;
      } }
  ): boolean {
    if (!Number.isFinite(ms) || ms < 0 || ms > 1000) return false;
    if (!opts || typeof opts.generation !== 'number' ||
        !Number.isFinite(opts.generation) ||
        typeof opts.startedAtMs !== 'number' ||
        !Number.isFinite(opts.startedAtMs)) return false;
    if (opts.generation !== this.generation) return false;
    if (opts.startedAtMs < this.lastResetAtMs) return false;
    const stamp = opts.startedAtMs;
    this.pruneExpiredGpu(stamp);
    const i = this.gpuHead;
    if (this.gpuN === CAP) this.removeGpuAt(i);
    else this.gpuN += 1;
    this.gpu[i] = ms;
    this.gpuStamp[i] = stamp;
    this.gpuHist[bucketOf(ms)] += 1;
    const flag = opts.shadowFrame === true ? 1
      : opts.shadowFrame === false ? 0 : 2;
    this.gpuShadowFlag[i] = flag;
    if (flag === 1) {
      this.gpuShadowHist[bucketOf(ms)] += 1; this.gpuShadowN += 1;
    } else if (flag === 0) {
      this.gpuNonShadowHist[bucketOf(ms)] += 1;
      this.gpuNonShadowN += 1;
    }
    this.gpuHead = (this.gpuHead + 1) % CAP;
    // V3.2696: split last-values belong to the
    // settled GPU frame itself. Only valid values
    // overwrite real evidence, never guesses.
    const frame = opts.frame;
    if (frame && (flag === 1 || flag === 0)) {
      const draws = frame.drawCalls;
      const drawsValid = typeof draws === 'number' &&
        Number.isFinite(draws) && draws > 0;
      const tri = frame.triangles;
      const triValid = typeof tri === 'number' &&
        Number.isFinite(tri) && tri > 0;
      if (flag === 1) {
        if (drawsValid)
          this.drawCallsShadow = Math.round(draws as number);
        if (triValid)
          this.trianglesShadow = Math.round(tri as number);
      } else {
        if (drawsValid)
          this.drawCallsNonShadow = Math.round(draws as number);
        if (triValid)
          this.trianglesNonShadow = Math.round(tri as number);
      }
      if (triValid) this.triangles = Math.round(tri as number);
      const tod = frame.timeOfDaySeconds;
      if (typeof tod === 'number' && Number.isFinite(tod) &&
          tod >= 0 && tod < 86400)
        this.timeOfDaySeconds = Math.round(tod);
      if (frame.skyPhase === 'day' ||
          frame.skyPhase === 'dusk' ||
          frame.skyPhase === 'night' ||
          frame.skyPhase === 'dawn')
        this.skyPhase = frame.skyPhase;
    }
    return true;
  }

  private removeGpuAt(i: number): void {
    this.gpuHist[bucketOf(this.gpu[i])] -= 1;
    const flag = this.gpuShadowFlag[i];
    if (flag === 1) {
      this.gpuShadowHist[bucketOf(this.gpu[i])] -= 1;
      this.gpuShadowN -= 1;
    } else if (flag === 0) {
      this.gpuNonShadowHist[bucketOf(this.gpu[i])] -= 1;
      this.gpuNonShadowN -= 1;
    }
    this.gpuShadowFlag[i] = 2;
  }

  /** Expire GPU samples older than the recency window. */
  private pruneExpiredGpu(nowMs: number): void {
    while (this.gpuN > 0) {
      const oldest = (this.gpuHead - this.gpuN + CAP * 2) % CAP;
      if (nowMs - this.gpuStamp[oldest] <= FRAME_PACING_RECENCY_MS) break;
      this.removeGpuAt(oldest);
      this.gpuN -= 1;
    }
  }

  /** Measured quality-transition cost: apply span + first render
   *  after it (shadow-map realloc lands in that render). */
  recordQualityTransition(applyMs: number, firstRenderMs: number): void {
    if (!Number.isFinite(applyMs) || !Number.isFinite(firstRenderMs)) return;
    this.transitionCount += 1;
    this.transitionApplyMs = Math.max(0, applyMs);
    this.transitionFirstRenderMs = Math.max(0, firstRenderMs);
  }

  recordLongTask(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return;
    this.longTaskCount += 1;
    if (ms > this.longTaskWorstMs) this.longTaskWorstMs = ms;
  }

  private removeAt(i: number): void {
    this.frameHist[bucketOf(this.frame[i])] -= 1;
    this.simHist[bucketOf(this.sim[i])] -= 1;
    this.renderHist[bucketOf(this.render[i])] -= 1;
    this.unattributedHist[bucketOf(this.unattributed[i])] -= 1;
    this.frameSum -= this.frame[i]; this.simSum -= this.sim[i];
    this.renderSum -= this.render[i];
    this.unattributedSum -= this.unattributed[i];
  }

  /** Expire samples older than the recency window (oldest first). */
  private pruneExpired(nowMs: number): void {
    while (this.n > 0) {
      const oldest = (this.head - this.n + CAP * 2) % CAP;
      if (nowMs - this.stamp[oldest] <= FRAME_PACING_RECENCY_MS) break;
      this.removeAt(oldest);
      this.n -= 1;
    }
  }

  private pruneExpiredRejected(nowMs: number): void {
    while (this.rejectedN > 0) {
      const oldest =
        (this.rejectedHead - this.rejectedN + CAP * 2) % CAP;
      if (nowMs - this.rejectedStamp[oldest]
          <= FRAME_PACING_RECENCY_MS) break;
      this.rejectedN -= 1;
    }
    while (this.rejectedOverFrameN > 0) {
      const oldest = (this.rejectedOverFrameHead
        - this.rejectedOverFrameN + CAP * 2) % CAP;
      if (nowMs - this.rejectedOverFrameStamp[oldest]
          <= FRAME_PACING_RECENCY_MS) break;
      this.rejectedOverFrameN -= 1;
    }
  }

  private noteRejected(stamp: number, overFrame: boolean): void {
    this.pruneExpiredRejected(stamp);
    this.rejectedStamp[this.rejectedHead] = stamp;
    this.rejectedHead = (this.rejectedHead + 1) % CAP;
    if (this.rejectedN < CAP) this.rejectedN += 1;
    if (overFrame) {
      this.rejectedOverFrameStamp[this.rejectedOverFrameHead] = stamp;
      this.rejectedOverFrameHead =
        (this.rejectedOverFrameHead + 1) % CAP;
      if (this.rejectedOverFrameN < CAP)
        this.rejectedOverFrameN += 1;
    }
  }

  /**
   * Record one ended interval. sim/render are CPU work
   * accumulated during THAT interval (captured at the
   * RAF stamp that ended it, V3.2690). Invalid spans
   * and sim+render beyond the frame are rejected and
   * counted — never clamped into a false split. The
   * 0.05ms tolerance covers clock-read rounding only.
   */
  record(
    frameMs: number, simMs: number, renderMs: number,
    drawCalls = 0, atMs?: number,
    presented?: {
      triangles?: number;
      /** The presented frame these draws/triangles
       *  belong to ran a shadow-map update. */
      shadowFrame?: boolean;
      timeOfDaySeconds?: number;
      skyPhase?: string;
    }
  ): boolean {
    const stamp = typeof atMs === 'number' && Number.isFinite(atMs)
      ? atMs
      : (this.syntheticClockMs +=
          Number.isFinite(frameMs) && frameMs > 0 ? frameMs : 0);
    if (stamp > this.lastSeenMs) this.lastSeenMs = stamp;
    const spansValid =
      Number.isFinite(simMs) && simMs >= 0 &&
      Number.isFinite(renderMs) && renderMs >= 0;
    if (!Number.isFinite(frameMs) || frameMs <= 0 ||
        frameMs > FRAME_PACING_MAX_FRAME_MS || !spansValid) {
      this.noteRejected(stamp, false);
      return false;
    }
    if (simMs + renderMs > frameMs + 0.05) {
      this.noteRejected(stamp, true);
      return false;
    }
    if (Number.isFinite(drawCalls) && drawCalls > 0)
      this.drawCalls = Math.round(drawCalls);
    // V3.2696: presented-frame values no longer
    // write split/triangles/clock/phase — those
    // belong to the settled GPU frame (recordGpu),
    // so generations and frames never mix. The
    // presented argument stays for caller compat.
    void presented;
    this.pruneExpired(stamp);
    this.pruneExpiredRejected(stamp);
    const i = this.head;
    if (this.n === CAP) this.removeAt(i); else this.n += 1;
    const sim = simMs;
    const render = renderMs;
    const unattributed = Math.max(0, frameMs - sim - render);
    this.frame[i] = frameMs; this.sim[i] = sim;
    this.render[i] = render; this.unattributed[i] = unattributed;
    this.stamp[i] = stamp;
    this.frameHist[bucketOf(frameMs)] += 1;
    this.simHist[bucketOf(sim)] += 1;
    this.renderHist[bucketOf(render)] += 1;
    this.unattributedHist[bucketOf(unattributed)] += 1;
    this.frameSum += frameMs; this.simSum += sim;
    this.renderSum += render; this.unattributedSum += unattributed;
    this.head = (this.head + 1) % CAP;
    return true;
  }

  private pct(hist: Uint32Array, q: number, count = this.n): number {
    if (!count) return 0;
    const target = Math.min(count - 1, Math.floor(count * q)) + 1;
    let seen = 0;
    for (let b = 0; b < BUCKETS; b++) {
      seen += hist[b];
      if (seen >= target) return b / 10;
    }
    return (BUCKETS - 1) / 10;
  }

  stats(nowMs?: number): FramePacingStats {
    if (typeof nowMs === 'number' && Number.isFinite(nowMs)) {
      if (nowMs > this.lastSeenMs) this.lastSeenMs = nowMs;
      this.pruneExpired(nowMs);
      this.pruneExpiredGpu(nowMs);
      this.pruneExpiredRejected(nowMs);
    }
    const n = this.n;
    const avgMs = n ? this.frameSum / n : 0;
    let over167 = 0, over333 = 0, over50 = 0, worstMs = 0;
    for (let k = 0; k < n; k++) {
      const v = this.frame[(this.head - n + k + CAP * 2) % CAP];
      if (v > 16.7) over167++; if (v > 33.3) over333++; if (v > 50) over50++;
      if (v > worstMs) worstMs = v;
    }
    const p50Ms = this.pct(this.frameHist, 0.5);
    const p95Ms = this.pct(this.frameHist, 0.95);
    const p99Ms = this.pct(this.frameHist, 0.99);
    const simP95Ms = this.pct(this.simHist, 0.95);
    const renderP95Ms = this.pct(this.renderHist, 0.95);
    const unattributedP95Ms = this.pct(this.unattributedHist, 0.95);
    const r2 = (v: number) => Math.round(v * 10) / 10;
    const gpuP95Ms = this.pct(this.gpuHist, 0.95, this.gpuN);
    const classification = classifyBottleneckDetailed({
      frames: n, p95Ms, p99Ms, simP95Ms, renderP95Ms, unattributedP95Ms,
      gpuP95Ms, gpuSamples: this.gpuN,
    });
    return {
      frames: n,
      sampleGateReady: n >= FRAME_PACING_MIN_SAMPLES,
      bottleneck: classification.kind,
      bottleneckConfidence: Math.round(classification.confidence * 100) / 100,
      avgMs: r2(avgMs), p50Ms: r2(p50Ms),
      p95Ms: r2(p95Ms), p99Ms: r2(p99Ms),
      worstMs: r2(worstMs), over167, over333, over50,
      simAvgMs: r2(n ? this.simSum / n : 0), simP95Ms: r2(simP95Ms),
      renderAvgMs: r2(n ? this.renderSum / n : 0), renderP95Ms: r2(renderP95Ms),
      unattributedAvgMs: r2(n ? this.unattributedSum / n : 0),
      unattributedP95Ms: r2(unattributedP95Ms),
      // V3.1107 owner: FPS read wrong — it averaged up to 240
      // samples / 10s, so a smooth second after heaviness still
      // read ~20. Presented FPS is the CURRENT second only:
      // samples stamped inside the last 1000ms.
      presentedFps: (() => {
        // V3.1248 owner: number felt fake — count*1000/sum erased
        // stall time (800ms freeze + 12 fast frames read 63).
        // Honest: frames actually presented in the last second,
        // divided by the covered window (full 1s once recording
        // is older than that, so stalls lower the number).
        let count = 0;
        let earliest = Infinity;
        for (let k = 0; k < n; k++) {
          const i = (this.head - n + k + CAP * 2) % CAP;
          if (this.stamp[i] < earliest) earliest = this.stamp[i];
          if (this.lastSeenMs - this.stamp[i] <= 1000) count++;
        }
        if (count === 0) return 0;
        const coveredMs = Math.min(
          1000,
          Math.max(1, this.lastSeenMs - earliest)
        );
        return Math.round((count * 1000) / coveredMs);
      })(),
      // 1% low: fps of the slowest 1% frames (p99 frame time).
      onePercentLowFps: p99Ms > 0 ? Math.round(1000 / p99Ms) : 0,
      drawCalls: this.drawCalls,
      rejectedSamples: this.rejectedN,
      rejectedOverFrameSamples: this.rejectedOverFrameN,
      gpuSamples: this.gpuN,
      gpuP95Ms: r2(gpuP95Ms),
      gpuMeasured: this.gpuN >= FRAME_PACING_MIN_SAMPLES,
      gpuShadowSamples: this.gpuShadowN,
      gpuShadowP95Ms: r2(this.pct(
        this.gpuShadowHist, 0.95, this.gpuShadowN)),
      gpuNonShadowSamples: this.gpuNonShadowN,
      gpuNonShadowP95Ms: r2(this.pct(
        this.gpuNonShadowHist, 0.95, this.gpuNonShadowN)),
      triangles: this.triangles,
      drawCallsShadow: this.drawCallsShadow,
      trianglesShadow: this.trianglesShadow,
      drawCallsNonShadow: this.drawCallsNonShadow,
      trianglesNonShadow: this.trianglesNonShadow,
      timeOfDaySeconds: this.timeOfDaySeconds,
      skyPhase: this.skyPhase,
      qualityTransitionCount: this.transitionCount,
      qualityTransitionApplyMs: r2(this.transitionApplyMs),
      qualityTransitionFirstRenderMs: r2(this.transitionFirstRenderMs),
      sceneDrawGroups: {
        shadow: this.sceneDrawShadow
          ? copySceneDrawSnapshot(this.sceneDrawShadow) : null,
        nonShadow: this.sceneDrawNonShadow
          ? copySceneDrawSnapshot(this.sceneDrawNonShadow) : null,
        rejected: this.sceneDrawRejected,
      },
      longTaskCount: this.longTaskCount,
      longTaskWorstMs: r2(this.longTaskWorstMs),
      renderSuspended: this.renderSuspended,
      isSoftwareGl: this.isSoftwareGl,
      frameContext: { ...this.frameContext },
    };
  }
}
/** dt plan: preserve real-time pace up to 100ms in <=33ms substeps;
 *  beyond that drop the excess (no spiral of death, no slow-motion
 *  heaviness from the old 50ms clamp). */
export function planSimulationSteps(rawDtSec: number): number[] {
  if (!Number.isFinite(rawDtSec) || rawDtSec <= 0) return [0.001];
  // ONE step: substepping multiplies sim CPU exactly when the
  // phone is already heavy. Preserve pace to 100ms, drop excess.
  return [Math.min(rawDtSec, 0.1)];
}
/** V3.501 people wall-clock plan: citizens walk in REAL time,
 *  chunked at 0.1s, capped at 2s per call. The capped sim dt
 *  above made people slow-motion below 10fps while the game
 *  clock ran real time — a 30 game-minute prayer window expired
 *  with 16 selected and 0-1 completed (Instinct live V3.497).
 *  Neighbour people got their own wall clock in V3.49; the
 *  owner's citizens now get the same law. */
export function planPeopleSteps(rawDtSec: number): number[] {
  if (!Number.isFinite(rawDtSec) || rawDtSec <= 0) return [];
  let remaining = Math.min(rawDtSec, 2);
  const steps: number[] = [];
  while (remaining > 1e-9) {
    const dt = Math.min(0.1, remaining);
    steps.push(dt);
    remaining -= dt;
  }
  return steps;
}
/** Display equality: unchanged stats must not rerender the whole UI. */
export function framePacingDisplayEqual(
  a: FramePacingStats | null, b: FramePacingStats | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.presentedFps === b.presentedFps && a.avgMs === b.avgMs &&
    a.p50Ms === b.p50Ms && a.p95Ms === b.p95Ms && a.p99Ms === b.p99Ms &&
    a.worstMs === b.worstMs && a.over167 === b.over167 &&
    a.over333 === b.over333 && a.over50 === b.over50 &&
    a.simAvgMs === b.simAvgMs && a.renderAvgMs === b.renderAvgMs &&
    a.bottleneck === b.bottleneck &&
    a.drawCalls === b.drawCalls && a.longTaskCount === b.longTaskCount &&
    a.rejectedSamples === b.rejectedSamples &&
    a.gpuShadowP95Ms === b.gpuShadowP95Ms &&
    a.gpuNonShadowP95Ms === b.gpuNonShadowP95Ms &&
    a.triangles === b.triangles && a.skyPhase === b.skyPhase &&
    a.sceneDrawGroups.rejected === b.sceneDrawGroups.rejected &&
    a.sceneDrawGroups.shadow?.totalCalls ===
      b.sceneDrawGroups.shadow?.totalCalls &&
    a.sceneDrawGroups.nonShadow?.totalCalls ===
      b.sceneDrawGroups.nonShadow?.totalCalls &&
    a.sceneDrawGroups.shadow?.passes.shadowPass.totalCalls ===
      b.sceneDrawGroups.shadow?.passes.shadowPass.totalCalls &&
    a.sceneDrawGroups.shadow?.passes.mainPass.totalCalls ===
      b.sceneDrawGroups.shadow?.passes.mainPass.totalCalls &&
    a.renderSuspended === b.renderSuspended && a.isSoftwareGl === b.isSoftwareGl &&
    a.frameContext.bufferWidth === b.frameContext.bufferWidth &&
    a.frameContext.bufferHeight === b.frameContext.bufferHeight &&
    a.frameContext.pixelRatio === b.frameContext.pixelRatio &&
    a.frameContext.qualityTier === b.frameContext.qualityTier &&
    a.frameContext.visiblePointLights ===
      b.frameContext.visiblePointLights &&
    a.frameContext.programCount === b.frameContext.programCount;
}
