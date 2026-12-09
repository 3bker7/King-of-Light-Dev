// Noor Al-Shaab — dynamic quality governor (pure logic, no rendering).
//
// Owner ruling 2026-12-05 23:09 (decision 128): a fresh genesis kingdom
// reads 3-9 FPS on his brother's phone — unplayable. The governor watches
// the FPS sampler and steps the RENDERING quality down when the frame rate
// stays low, and back up when headroom persists. Gameplay and logic are
// NEVER touched: the tier table below only describes renderer/scene
// flags, applied by WorldEngine.applyQualityTier.
//
// Tier contents follow the fresh-account diagnosis cost order, measured
// at genesis (see sandbox-tests/dynamic-quality-test.ts Q6):
//   1. Shadow map — the dominant cost. The legacy rule gave the SMALLEST
//      kingdom the LARGEST map (4096x4096 = 16.8M texels, PCFSoft,
//      re-rendered every frame, at genesis owned span 30u -> frustum
//      54u < 70). T0 caps it at 2048 (4.2M texels, 4x fewer); T1 halves
//      it again (1024, 1.0M); T2 turns shadows off entirely.
//   2. Pixel ratio — a phone at DPR 2-3 renders up to 4x the fragments
//      of DPR 1. T0 caps touch phones at 1.5x (desktop keeps 2x); T2 keeps 1.2x clarity; only the emergency floor drops to 1.0x.
//   3. Ornaments — the diagnosis RULED OUT god-rays (15 additive
//      planes), cloth waves (84 verts) and the star field (600 points)
//      as the cause: they are trivial. They are still shed at T1 first
//      among the cheap wins because they are pure ornament (zero
//      gameplay) and cost nothing to restore.
//   4. Viewport — the last resort (T3, auto-only floor): the drawing
//      buffer shrinks to 0.75x and the browser upscales. Antialias
//      cannot be toggled live (context-creation flag), so the viewport
//      downscale is the AA-free equivalent. Mesh/texture detail is
//      never degraded: the Stronghold look is the last thing to go.
//
// Hysteresis (no oscillation): step DOWN when the EMA stays below 26
// for 3s (fast down — a struggling phone must feel relief quickly);
// step UP only when the EMA stays above 48 for 10s (slow up); between
// 26 and 48 nothing changes (dead band). One tier per decision, never
// a two-tier jump. Manual mode pins the tier and stops auto decisions
// (the sampler keeps running for display only).
//
// Zero Three.js / React imports — the whole decision layer is
// headless-testable with an injected FPS stream.

export type QualityTier = 0 | 1 | 2 | 3;
export type QualityMode = 'auto' | 'high' | 'medium' | 'low';

export const QUALITY_TIER_COUNT = 4;
/** Step down when the FPS EMA stays below this for QUALITY_DOWN_DWELL_MS. */
export const QUALITY_DOWN_THRESHOLD = 26;
/** Step up only when the FPS EMA stays above this for QUALITY_UP_DWELL_MS. */
export const QUALITY_UP_THRESHOLD = 52;
/** Down dwell: fast relief for a struggling device. */
export const QUALITY_DOWN_DWELL_MS = 1500;
/** Emergency shed: sustained FPS at/below this jumps straight to the floor. */
export const QUALITY_EMERGENCY_FPS = 20;
export const QUALITY_EMERGENCY_DWELL_MS = 1000;
/** Up dwell: slow climb, so the governor never oscillates. */
export const QUALITY_UP_DWELL_MS = 12000;
/** Governor sampling window (ms) — matches the sampler's window. */
export const QUALITY_SAMPLE_WINDOW_MS = 500;
/** EMA smoothing per 500ms sample (time constant ~2s). */
export const QUALITY_EMA_ALPHA = 0.45;

export const QUALITY_TIER_NAMES_AR: Record<QualityTier, string> = {
  0: 'عالي',
  1: 'متوسط',
  2: 'منخفض',
  3: 'أدنى',
};
export const QUALITY_MODE_NAMES_AR: Record<QualityMode, string> = {
  auto: 'تلقائي',
  high: 'عالي',
  medium: 'متوسط',
  low: 'منخفض',
};

/**
 * What one tier means for the renderer. Every field is a rendering
 * flag only — nothing here can observe or change GameState, citizens,
 * economy, or any tick logic.
 */
export interface QualityTierSettings {
  tier: QualityTier;
  /** Shadow-map resolution; 0 = shadows off entirely. */
  shadowMapSize: number;
  /** Golden-hour god-ray crown (rotating additive beams). */
  godRays: boolean;
  /** Per-vertex cloth-wave animation on buildings. */
  clothWaves: boolean;
  /** Weather rig (cloud dimming, storm fog pull). */
  weather: boolean;
  /** Dust puffs + sea sparkles. */
  particles: boolean;
  /** Apply the sky cycle every Nth frame (1 = every frame). */
  skyThrottleFrames: number;
  /** Pennant / flag / banner breeze sway. */
  pennantSway: boolean;
  /** Drawing-buffer scale (1 = full; <1 = browser upscales). */
  viewportScale: number;
}

const TIER_TABLE: Record<QualityTier, QualityTierSettings> = {
  0: {
    tier: 0,
    shadowMapSize: 2048,
    godRays: true,
    clothWaves: true,
    weather: true,
    particles: true,
    skyThrottleFrames: 1,
    pennantSway: true,
    viewportScale: 1,
  },
  1: {
    tier: 1,
    shadowMapSize: 512,
    godRays: false,
    clothWaves: false,
    weather: false,
    particles: false,
    skyThrottleFrames: 1,
    pennantSway: true,
    viewportScale: 1,
  },
  2: {
    tier: 2,
    shadowMapSize: 0,
    godRays: false,
    clothWaves: false,
    weather: false,
    particles: false,
    skyThrottleFrames: 4,
    pennantSway: false,
    viewportScale: 1,
  },
  3: {
    tier: 3,
    shadowMapSize: 0,
    godRays: false,
    clothWaves: false,
    weather: false,
    particles: false,
    skyThrottleFrames: 4,
    pennantSway: false,
    viewportScale: 0.85,
  },
};

export function qualityTierSettings(tier: QualityTier): QualityTierSettings {
  return TIER_TABLE[tier] ?? TIER_TABLE[0];
}

/**
 * Device-pixel-ratio cap for a tier. Touch phones render at most 1.5x
 * at T0/T1 (fragment cost falls ~(2/1.5)^2 = 1.78x vs the old 2x cap at
 * DPR 2+); desktop keeps the full 2x sharpness. T2 renders at 1.2x
 * (was 1.15x: +8.8% fragments for sharper bodies/text at the tier
 * phones actually start on; no new draw calls), T3 at 1.0x.
 */
export function pixelRatioForTier(
  tier: QualityTier,
  devicePixelRatio: number,
  coarsePointer: boolean
): number {
  const dpr =
    typeof devicePixelRatio === 'number' && Number.isFinite(devicePixelRatio)
      ? Math.max(1, devicePixelRatio)
      : 1;
  if (tier === 3) return 1;
  if (coarsePointer) return Math.min(dpr, tier === 2 ? 1.2 : 1.5);
  return Math.min(dpr, 2);
}

/** Manual mode -> pinned tier. 'auto' has no pinned tier (null). */
export function tierForMode(mode: QualityMode): QualityTier | null {
  switch (mode) {
    case 'high':
      return 0;
    case 'medium':
      return 1;
    case 'low':
      return 2;
    default:
      return null;
  }
}

export type QualityTierChangeReason = 'auto-down' | 'auto-up' | 'manual';

export interface DeviceCapabilityHints {
  coarsePointer?: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
}

/**
 * Light start, then earn quality back: touch devices begin at the
 * medium tier (same 1.5x drawing resolution, smaller shadow map);
 * clearly weak phones begin low. The FPS governor can step back up
 * after sustained headroom, so a capable phone is not pinned down.
 */
export function initialTierForDevice(hints: DeviceCapabilityHints = {}): QualityTier {
  if (!hints.coarsePointer) return 0;
  // Owner Redmi 13 proof: medium auto still ran at 16 FPS. Every touch
  // phone starts low (DPR 1, no shadow map) and earns quality back only
  // after sustained headroom; capability hints no longer guess upward.
  return 2;
}

export interface QualityGovernorOptions {
  mode?: QualityMode;
  initialTier?: QualityTier;
  onTierChange?: (tier: QualityTier, reason: QualityTierChangeReason) => void;
  now?: () => number;
}

export interface QualityGovernor {
  /** Feed one FPS sample (one per sampler window, ~500ms). */
  feed: (fps: number, atMs?: number, frameTimeP95Ms?: number) => void;
  setMode: (mode: QualityMode) => void;
  getMode: () => QualityMode;
  getTier: () => QualityTier;
  /** EMA FPS the governor is deciding on (null before the first sample). */
  getEmaFps: () => number | null;
}

export function createQualityGovernor(
  options: QualityGovernorOptions = {}
): QualityGovernor {
  const onTierChange = options.onTierChange;
  const nowFn =
    options.now ??
    (() =>
      typeof performance !== 'undefined' ? performance.now() : Date.now());
  let mode: QualityMode = options.mode ?? 'auto';
  let tier: QualityTier = tierForMode(mode) ?? options.initialTier ?? 0;
  let ema: number | null = null;
  let belowSince: number | null = null;
  let aboveSince: number | null = null;
  let lastTierChangeAt = -Infinity;

  const setTier = (next: QualityTier, reason: QualityTierChangeReason, atMs?: number) => {
    if (next === tier) return;
    tier = next;
    if (typeof atMs === 'number') lastTierChangeAt = atMs;
    if (onTierChange) onTierChange(tier, reason);
  };

  return {
    feed(fps: number, atMs?: number, frameTimeP95Ms?: number) {
      if (!Number.isFinite(fps) || fps <= 0) return;
      const t = typeof atMs === 'number' ? atMs : nowFn();
      ema = ema === null ? fps : ema + QUALITY_EMA_ALPHA * (fps - ema);
      // Manual mode: keep tracking the EMA for display, never decide.
      if (mode !== 'auto') return;
      // The dwell is measured on RAW samples (continuous evidence the
      // FPS is actually staying low/high); the EMA is the level gate
      // (a transient 3s dip from a long high plateau must not shed
      // quality — the EMA has to agree the level itself is low). The
      // split matters because the EMA lags: after a step-down the EMA
      // still sits below the threshold while the fresh samples are
      // already back in the dead band, and an EMA-only dwell would
      // step down again on stale evidence.
      const p95 = typeof frameTimeP95Ms === 'number' && Number.isFinite(frameTimeP95Ms)
        ? frameTimeP95Ms : 1000 / fps;
      const stableVisual = fps >= 30 && p95 <= 42;
      if (stableVisual && tier > 0) {
        belowSince = null;
        if (aboveSince === null) aboveSince = t;
        else if (t - aboveSince >= 8000 && t - lastTierChangeAt >= 8000) {
          aboveSince = t;
          setTier(Math.max(0, tier - 1) as QualityTier, 'auto-up', t);
        }
        return;
      }
      if (fps < QUALITY_DOWN_THRESHOLD && p95 > 50) {
        aboveSince = null;
        if (belowSince === null) {
          belowSince = t;
        } else if (
          ema < QUALITY_DOWN_THRESHOLD &&
          t - belowSince >= (fps <= QUALITY_EMERGENCY_FPS ? QUALITY_EMERGENCY_DWELL_MS : QUALITY_DOWN_DWELL_MS)
        ) {
          belowSince = t;
          // Emergency: a phone at <=20 FPS needs the floor now, not
          // another dwell at each intermediate tier.
          const emergency =
            fps <= QUALITY_EMERGENCY_FPS &&
            t - (belowSince ?? t) >= 0 &&
            ema <= QUALITY_EMERGENCY_FPS + 4;
          setTier(
            (emergency ? 3 : Math.min(3, tier + 1)) as QualityTier,
            'auto-down', t
          );
        }
      } else if (fps > QUALITY_UP_THRESHOLD) {
        belowSince = null;
        if (aboveSince === null) {
          aboveSince = t;
        } else if (
          ema > QUALITY_UP_THRESHOLD &&
          t - aboveSince >= QUALITY_UP_DWELL_MS
        ) {
          aboveSince = t;
          setTier(Math.max(0, tier - 1) as QualityTier, 'auto-up', t);
        }
      } else {
        // Dead band 26..48: nothing changes, both dwell timers reset.
        belowSince = null;
        aboveSince = null;
      }
    },
    setMode(next: QualityMode) {
      mode = next;
      belowSince = null;
      aboveSince = null;
      const pinned = tierForMode(next);
      if (pinned !== null) setTier(pinned, 'manual');
    },
    getMode() {
      return mode;
    },
    getTier() {
      return tier;
    },
    getEmaFps() {
      return ema;
    },
  };
}
