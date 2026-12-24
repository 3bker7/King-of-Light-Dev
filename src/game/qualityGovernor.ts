// Noor Al-Shaab — dynamic quality governor (pure logic, no rendering).
//
// Triple-agreement design (احمد + Gemini + ChatGPT, 2026-12-09):
// exactly three tiers — High / Medium / Low — balanced dynamically
// from FRAME TIME (p95/p99 of presented frames), never from an
// instantaneous FPS number. Hysteresis + cooldown prevent
// oscillation: step down only on sustained p95/p99 pressure, step
// up only on sustained headroom, one tier per decision.
//
// Quality floor (never "terrible"): Medium DPR >= 95% of baseline,
// Low DPR >= 90% of baseline, shadows exist at EVERY tier, and no
// tier deletes buildings, citizens, or textures, and no tier touches
// simulation/economy. High/Medium keep every ornament. Low (V3.259)
// really stops the expensive ornament loops — god rays, cloth vertex
// waves, weather points (650 sand + 850 rain updated per frame),
// dust/sea particles, and pennant sway — on top of its smaller,
// slower-refreshing shadow map, sky cadence, and bounded DPR.

export type QualityTier = 0 | 1 | 2;
export type QualityMode = 'auto' | 'high' | 'medium' | 'low';

export const QUALITY_TIER_COUNT = 3;
export const QUALITY_DOWN_P95_MS = 33.3;
export const QUALITY_DOWN_P99_MS = 50;
export const QUALITY_SEVERE_P95_MS = 50;
export const QUALITY_SEVERE_P99_MS = 66.7;
export const QUALITY_DOWN_DWELL_MS = 2000;
export const QUALITY_SEVERE_DWELL_MS = 1000;
export const QUALITY_UP_P95_MS = 20;
export const QUALITY_UP_P99_MS = 33.3;
export const QUALITY_UP_DWELL_MS = 10000;
export const QUALITY_COOLDOWN_MS = 5000;
export const QUALITY_MEDIUM_DPR_FRACTION = 0.95;
export const QUALITY_LOW_DPR_FRACTION = 0.9;

export const QUALITY_TIER_NAMES_AR: Record<QualityTier, string> = {
  0: 'عالي',
  1: 'متوسط',
  2: 'منخفض',
};
export const QUALITY_MODE_NAMES_AR: Record<QualityMode, string> = {
  auto: 'تلقائي',
  high: 'عالي',
  medium: 'متوسط',
  low: 'منخفض',
};

export interface QualityTierSettings {
  tier: QualityTier;
  /** Shadow-map resolution; shadows exist at every tier (> 0). */
  shadowMapSize: number;
  /** Refresh the shadow map every Nth frame (1 = every frame). */
  shadowUpdateEveryFrames: number;
  godRays: boolean;
  clothWaves: boolean;
  weather: boolean;
  particles: boolean;
  skyThrottleFrames: number;
  pennantSway: boolean;
  /** Always 1: the viewport never shrinks (quality floor). */
  viewportScale: number;
}

const TIER_TABLE: Record<QualityTier, QualityTierSettings> = {
  0: {
    tier: 0, shadowMapSize: 2048, shadowUpdateEveryFrames: 1,
    godRays: true, clothWaves: true, weather: true, particles: true,
    skyThrottleFrames: 1, pennantSway: true, viewportScale: 1,
  },
  1: {
    tier: 1, shadowMapSize: 1024, shadowUpdateEveryFrames: 2,
    godRays: true, clothWaves: true, weather: true, particles: true,
    skyThrottleFrames: 2, pennantSway: true, viewportScale: 1,
  },
  2: {
    tier: 2, shadowMapSize: 512, shadowUpdateEveryFrames: 3,
    godRays: false, clothWaves: false, weather: false, particles: false,
    skyThrottleFrames: 4, pennantSway: false, viewportScale: 1,
  },
};

export function qualityTierSettings(tier: QualityTier): QualityTierSettings {
  return TIER_TABLE[tier] ?? TIER_TABLE[0];
}

export interface GraphicsQualityView {
  mode: QualityMode;
  tier: QualityTier;
  /** True when the player pinned the tier; auto never moves it. */
  manual: boolean;
  linesAr: string[];
}

/**
 * One honest player view of graphics quality (V3.308), derived
 * from the same tier table the renderer reads — never a second
 * description that can drift. It declares what each tier really
 * does, that manual pins the tier, how a phone starts, and the
 * floor: no tier deletes buildings/citizens/textures or touches
 * gameplay/economy, and shadows exist at every tier — with the
 * one declared exception (V3.345): when the device renders in
 * software instead of a graphics card (software GL), WorldEngine
 * disables shadows entirely, so every tier line names that case
 * instead of promising shadows unconditionally.
 */
export function graphicsQualityView(
  mode: QualityMode,
  tier: QualityTier
): GraphicsQualityView {
  const s = qualityTierSettings(tier);
  const manual = mode !== 'auto';
  const ornamentsOff = !s.godRays && !s.clothWaves && !s.weather && !s.particles && !s.pennantSway;
  const tierLines = ornamentsOff
    ? [
        'المنخفض: يوقف أشعة الشمس وتموّج القماش.',
        'يوقف الطقس والجسيمات واهتزاز الرايات.',
        'الظلال أخف — لكنها موجودة.',
      ]
    : tier === 1
      ? ['المتوسط: كل المؤثرات شغالة.', 'الظلال أخف وتتحدث أبطأ من العالي.']
      : ['العالي: كل المؤثرات شغالة.', 'الظلال بأعلى وضوح.'];
  return {
    mode,
    tier,
    manual,
    linesAr: [
      manual
        ? 'يدوي: الدرجة ثابتة على اختيارك.'
        : 'تلقائي: ينزل درجة إن استمر البطء.',
      ...(manual ? [] : ['يرفعها إن تحسّن الأداء واستمر.']),
      ...tierLines,
      'بالرسم البرمجي بدل كارت الشاشة تتوقف الظلال.',
      'لا درجة تحذف مباني أو سكانًا أو خامات.',
      'لا درجة تلمس اللعب أو الاقتصاد.',
      'الطقس منظر بس، بلا أثر اقتصاد أو صحة.',
      'الهاتف يبدأ متوسطًا، الضعيف منخفضًا، الكمبيوتر عاليًا.',
      'اختيارك محفوظ على هذا الجهاز.',
    ],
  };
}

/** Baseline DPR: touch phones cap at 1.5x, desktop at 2x. */
export function baselinePixelRatio(
  devicePixelRatio: number,
  coarsePointer: boolean
): number {
  const dpr =
    typeof devicePixelRatio === 'number' && Number.isFinite(devicePixelRatio)
      ? Math.max(1, devicePixelRatio)
      : 1;
  return Math.min(dpr, coarsePointer ? 1.5 : 2);
}

/**
 * DPR for a tier: High = baseline, Medium >= 95% of baseline,
 * Low >= 90% of baseline (never below 1, never above baseline).
 */
export function pixelRatioForTier(
  tier: QualityTier,
  devicePixelRatio: number,
  coarsePointer: boolean
): number {
  const base = baselinePixelRatio(devicePixelRatio, coarsePointer);
  if (tier === 0) return base;
  const fraction =
    tier === 1 ? QUALITY_MEDIUM_DPR_FRACTION : QUALITY_LOW_DPR_FRACTION;
  return Math.min(base, Math.max(1, base * fraction));
}

export interface AppliedRendererSize {
  viewportWidth: number;
  viewportHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  pixelRatio: number;
}

/**
 * V3.2697: Three.js setSize/setPixelRatio resize and
 * clear the drawing buffer even when every value is
 * identical. The first ResizeObserver callback and
 * the first same-tier quality apply therefore forced
 * a synchronous full-scene repaint on the entry path.
 * Only an actually changed viewport, scaled buffer or
 * pixel ratio needs application; invalid input never
 * claims the current buffer is already correct.
 */
export function rendererSizeApplicationNeeded(
  previous: AppliedRendererSize | null,
  next: AppliedRendererSize
): boolean {
  const valid = (v: number) => Number.isFinite(v) && v > 0;
  if (!previous) return true;
  if (!valid(next.viewportWidth) || !valid(next.viewportHeight) ||
      !valid(next.bufferWidth) || !valid(next.bufferHeight) ||
      !valid(next.pixelRatio)) return true;
  return previous.viewportWidth !== next.viewportWidth ||
    previous.viewportHeight !== next.viewportHeight ||
    previous.bufferWidth !== next.bufferWidth ||
    previous.bufferHeight !== next.bufferHeight ||
    previous.pixelRatio !== next.pixelRatio;
}

export function tierForMode(mode: QualityMode): QualityTier | null {
  switch (mode) {
    case 'high': return 0;
    case 'medium': return 1;
    case 'low': return 2;
    default: return null;
  }
}

export type QualityTierChangeReason = 'auto-down' | 'auto-up' | 'manual';

export interface DeviceCapabilityHints {
  coarsePointer?: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
}

/**
 * Start balanced, then adapt from measured frame time: desktop
 * High, ordinary touch phone Medium, clearly weak phone Low.
 */
export function initialTierForDevice(hints: DeviceCapabilityHints = {}): QualityTier {
  if (!hints.coarsePointer) return 0;
  const weak =
    (typeof hints.hardwareConcurrency === 'number' && hints.hardwareConcurrency <= 4) ||
    (typeof hints.deviceMemoryGb === 'number' && hints.deviceMemoryGb <= 3);
  return weak ? 2 : 1;
}

export type BottleneckKind = 'gpu' | 'cpu' | 'mixed' | 'unknown';

/** Minimum recent presented-frame samples for any auto decision. */
export const QUALITY_MIN_SAMPLES = 120;
/** Downgrades require classified evidence, never a guess. */
export const QUALITY_MIN_BOTTLENECK_CONFIDENCE = 0.6;
/**
 * Unknown-bottleneck fallback (V3.259): when GPU timer queries are
 * unavailable the classification can stay 'unknown' forever, so the
 * confident-evidence gate alone could never reach Low on exactly the
 * weak phones that need it. The fallback is deliberately narrow:
 * SEVERE presented-frame pressure only, sustained for this long
 * dwell, simulation (CPU) not dominant, and GPU positively
 * unmeasured. Ordinary pressure, CPU dominance, or a measured GPU
 * that still classifies unknown never shed by this path.
 */
export const QUALITY_UNKNOWN_FALLBACK_DWELL_MS = 10000;
/**
 * V3.2689: the 120-sample gate inside the recorder's 10s
 * recency window needs >=12fps, so at the measured
 * 6.50-6.58fps (max ~66 samples) no downgrade could ever
 * fire — the fallback above was unreachable exactly where
 * it was designed to act. The severe unknown fallback
 * alone may run on this many samples: 30 severe frames
 * plus its 10s sustained dwell is longer time evidence
 * than the confident path earns. Every other decision
 * (confident shed, step up) still needs the full 120.
 */
export const QUALITY_SEVERE_FALLBACK_MIN_SAMPLES = 30;
/** Simulation share of p95 at/above which CPU dominates: no shed. */
export const QUALITY_UNKNOWN_FALLBACK_MAX_SIM_SHARE = 0.3;

export interface FrameTimeSample {
  p50Ms?: number;
  p95Ms: number;
  p99Ms: number;
  worstMs?: number;
  /** Recent valid presented-frame samples behind the percentiles. */
  frames?: number;
  bottleneck?: BottleneckKind;
  bottleneckConfidence?: number;
  /** Main-thread simulation p95 (CPU evidence for the fallback). */
  simP95Ms?: number;
  /** True only with real GPU timer-query evidence behind it. */
  gpuMeasured?: boolean;
  /** Recent invalid-attribution samples (V3.2690). */
  rejectedSamples?: number;
  gpuSamples?: number;
}

export interface QualityGovernorOptions {
  mode?: QualityMode;
  initialTier?: QualityTier;
  onTierChange?: (tier: QualityTier, reason: QualityTierChangeReason) => void;
  now?: () => number;
}

export interface QualityGovernor {
  /** Primary input: presented-frame time percentiles. */
  feedFrameTime: (sample: FrameTimeSample, atMs?: number) => void;
  /** Compat shim: without p95/p99 evidence it is a no-op — there is
   *  deliberately NO FPS-only fallback. */
  feed: (
    fps: number, atMs?: number, frameTimeP95Ms?: number,
    frameTimeP99Ms?: number, frames?: number,
    bottleneck?: BottleneckKind, bottleneckConfidence?: number
  ) => void;
  setMode: (mode: QualityMode) => void;
  getMode: () => QualityMode;
  getTier: () => QualityTier;
}

export function createQualityGovernor(
  options: QualityGovernorOptions = {}
): QualityGovernor {
  const onTierChange = options.onTierChange;
  const nowFn =
    options.now ??
    (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  let mode: QualityMode = options.mode ?? 'auto';
  let tier: QualityTier = tierForMode(mode) ?? options.initialTier ?? 0;
  let downSince: number | null = null;
  let fallbackSince: number | null = null;
  let upSince: number | null = null;
  let lastChangeAt = -Infinity;

  const setTier = (next: QualityTier, reason: QualityTierChangeReason, atMs: number) => {
    if (next === tier) return;
    tier = next;
    lastChangeAt = atMs;
    downSince = null;
    fallbackSince = null;
    upSince = null;
    if (onTierChange) onTierChange(tier, reason);
  };

  const decide = (sample: FrameTimeSample, t: number) => {
    if (mode !== 'auto') return;
    const { p95Ms: p95, p99Ms: p99 } = sample;
    if (!Number.isFinite(p95) || !Number.isFinite(p99) || p95 <= 0 || p99 <= 0) return;
    const severe = p95 > QUALITY_SEVERE_P95_MS && p99 > QUALITY_SEVERE_P99_MS;
    const pressure = p95 > QUALITY_DOWN_P95_MS && p99 > QUALITY_DOWN_P99_MS;
    const headroom = p95 <= QUALITY_UP_P95_MS && p99 <= QUALITY_UP_P99_MS;
    // Sample gate: fewer than 120 recent valid samples decides
    // nothing (and clears any dwell built on stale evidence) —
    // except the severe unknown fallback below, which may run
    // on QUALITY_SEVERE_FALLBACK_MIN_SAMPLES because 120
    // samples inside the 10s window is unreachable below
    // 12fps (V3.2689). Below that floor nothing decides.
    if (typeof sample.frames !== 'number' ||
        sample.frames < QUALITY_SEVERE_FALLBACK_MIN_SAMPLES) {
      downSince = null;
      fallbackSince = null;
      upSince = null;
      return;
    }
    const fullSampleGate = sample.frames >= QUALITY_MIN_SAMPLES;
    // Majority-invalid attribution is not evidence
    // (V3.2690): isolated rejections are tolerated,
    // but rejected >= valid means the split cannot
    // name a culprit, so no auto decision either way.
    if (typeof sample.rejectedSamples === 'number' &&
        sample.rejectedSamples > 1 &&
        sample.rejectedSamples >= sample.frames) {
      downSince = null;
      fallbackSince = null;
      upSince = null;
      return;
    }
    // Never shed graphics quality for a CPU bottleneck or a
    // low-confidence classification — no guessing. The one measured
    // exception is the unknown fallback below: severe sustained
    // presented-frame pressure while GPU timing is unavailable and
    // simulation is not the dominant share.
    // Severe measured-GPU evidence may shed on the
    // 30-sample floor (V3.2690): live gpuP95 matched
    // unattributed at ~6fps, where 120 samples in
    // 10s is unreachable and the unknown fallback
    // waited its full 10s dwell. Ordinary pressure
    // still needs the full 120-sample gate.
    const mayShed =
      (fullSampleGate || severe) &&
      (sample.bottleneck === 'gpu' || sample.bottleneck === 'mixed') &&
      typeof sample.bottleneckConfidence === 'number' &&
      sample.bottleneckConfidence >= QUALITY_MIN_BOTTLENECK_CONFIDENCE;
    const simShare =
      typeof sample.simP95Ms === 'number' && Number.isFinite(sample.simP95Ms)
        ? Math.max(0, sample.simP95Ms) / p95
        : null;
    // V3.2693: gpuMeasured stays false below 120 GPU
    // samples, but 30+ real timer samples with an
    // unknown verdict means GPU was positively
    // measured and did not dominate — the fallback
    // (designed for unmeasured GPU) must not shed.
    const unknownFallback =
      severe &&
      sample.bottleneck === 'unknown' &&
      sample.gpuMeasured === false &&
      !(typeof sample.gpuSamples === 'number' &&
        sample.gpuSamples >= QUALITY_SEVERE_FALLBACK_MIN_SAMPLES) &&
      simShare !== null &&
      simShare < QUALITY_UNKNOWN_FALLBACK_MAX_SIM_SHARE;
    if (pressure && tier < 2 && mayShed) {
      upSince = null;
      fallbackSince = null;
      if (downSince === null) downSince = t;
      const dwell = severe ? QUALITY_SEVERE_DWELL_MS : QUALITY_DOWN_DWELL_MS;
      if (t - downSince >= dwell && t - lastChangeAt >= QUALITY_COOLDOWN_MS) {
        setTier((tier + 1) as QualityTier, 'auto-down', t);
      }
    } else if (tier < 2 && unknownFallback) {
      upSince = null;
      downSince = null;
      if (fallbackSince === null) fallbackSince = t;
      if (
        t - fallbackSince >= QUALITY_UNKNOWN_FALLBACK_DWELL_MS &&
        t - lastChangeAt >= QUALITY_COOLDOWN_MS
      ) {
        setTier((tier + 1) as QualityTier, 'auto-down', t);
      }
    } else if (headroom && tier > 0 && fullSampleGate) {
      downSince = null;
      fallbackSince = null;
      if (upSince === null) upSince = t;
      if (t - upSince >= QUALITY_UP_DWELL_MS && t - lastChangeAt >= QUALITY_COOLDOWN_MS) {
        setTier((tier - 1) as QualityTier, 'auto-up', t);
      }
    } else {
      downSince = null;
      fallbackSince = null;
      upSince = null;
    }
  };

  return {
    feedFrameTime(sample, atMs) {
      decide(sample, typeof atMs === 'number' ? atMs : nowFn());
    },
    feed(fps, atMs, frameTimeP95Ms, frameTimeP99Ms, frames, bottleneck, bottleneckConfidence) {
      void fps; // FPS alone never decides; no FPS-only fallback.
      if (
        typeof frameTimeP95Ms !== 'number' || !Number.isFinite(frameTimeP95Ms) ||
        typeof frameTimeP99Ms !== 'number' || !Number.isFinite(frameTimeP99Ms)
      ) return;
      decide(
        {
          p95Ms: frameTimeP95Ms, p99Ms: frameTimeP99Ms,
          frames, bottleneck, bottleneckConfidence,
        },
        typeof atMs === 'number' ? atMs : nowFn()
      );
    },
    setMode(next) {
      mode = next;
      downSince = null;
      fallbackSince = null;
      upSince = null;
      const pinned = tierForMode(next);
      if (pinned !== null) setTier(pinned, 'manual', nowFn());
    },
    getMode: () => mode,
    getTier: () => tier,
  };
}
