// Noor Al-Shaab — framework-free FPS sampler.
//
// Extracted from useFpsSampler (src/components/perf.tsx) for dynamic
// quality scaling (owner ruling 2026-12-05 23:09): the Settings meter
// and the quality governor must read the SAME number by construction,
// so both run on this one sampler instead of two rAF loops that could
// disagree. Zero Three.js / React imports — headless-testable with an
// injected clock and rAF.
//
// Cost: one rAF callback per frame that only increments a counter; the
// sample callback fires once per window (default 500ms). Purely local:
// ZERO network requests.
export interface FpsSample {
  /** Rolling FPS over the window that just closed. */
  fps: number;
  /** The window length this sample covers (ms). */
  windowMs: number;
  /** Timestamp (same clock as the rAF callbacks) the window closed at. */
  atMs: number;
  frameTimeP95Ms: number;
  frameTimeMaxMs: number;
}

export interface FpsSamplerOptions {
  /** Sampling window in ms. 500 for the governor, 1000 for display. */
  windowMs?: number;
  /** Called once per closed window. */
  onSample?: (sample: FpsSample) => void;
  /** Clock for the window start. Defaults to performance.now. */
  now?: () => number;
  /** Frame scheduler. Defaults to requestAnimationFrame (browser). */
  requestFrame?: (cb: (timestamp: number) => void) => number;
  /** Frame canceller. Defaults to cancelAnimationFrame (browser). */
  cancelFrame?: (id: number) => void;
}

export interface FpsSampler {
  start: () => void;
  stop: () => void;
  readonly running: boolean;
  /** Latest sampled FPS, or null before the first window closes. */
  latestFps: number | null;
}

export function createFpsSampler(options: FpsSamplerOptions = {}): FpsSampler {
  const windowMs =
    typeof options.windowMs === 'number' && options.windowMs > 0
      ? options.windowMs
      : 500;
  const onSample = options.onSample;
  const nowFn =
    options.now ??
    (() =>
      typeof performance !== 'undefined' ? performance.now() : Date.now());
  const requestFrame =
    options.requestFrame ??
    ((cb: (timestamp: number) => void) => requestAnimationFrame(cb));
  const cancelFrame =
    options.cancelFrame ??
    ((id: number) => cancelAnimationFrame(id));

  let running = false;
  let rafId = 0;
  let frames = 0;
  let windowStart = 0;
  let latestFps: number | null = null;
  let lastFrameAt: number | null = null;
  const frameTimes: number[] = [];

  const tick = (t: number) => {
    if (!running) return;
    // A covered tab/modal can pause rAF for seconds. That is not a
    // 1-FPS scene; restart the evidence window instead of publishing
    // a bogus sample that disagrees with every other FPS surface.
    // V3.1186: the pause line is 2s, not 250ms — at 250ms a truly
    // slow scene (~2fps live) reset the window every frame, never
    // published, and the FPS face kept a stale number (owner:
    // "fps مش بيقرا صح").
    if (lastFrameAt !== null && t - lastFrameAt > 2000) {
      frames = 0;
      frameTimes.length = 0;
      windowStart = t;
    }
    frames += 1;
    if (lastFrameAt !== null && t - lastFrameAt <= 2000) {
      frameTimes.push(t - lastFrameAt);
    }
    lastFrameAt = t;
    const elapsed = t - windowStart;
    if (elapsed >= windowMs) {
      const fps = Math.min(120, Math.round((frames * 1000) / elapsed));
      latestFps = fps;
      const sorted = [...frameTimes].sort((a, b) => a - b);
      const frameTimeP95Ms = sorted.length
        ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
        : 0;
      const frameTimeMaxMs = sorted.length ? sorted[sorted.length - 1] : 0;
      if (onSample) onSample({ fps, windowMs, atMs: t, frameTimeP95Ms, frameTimeMaxMs });
      frameTimes.length = 0;
      frames = 0;
      windowStart = t;
    }
    rafId = requestFrame(tick);
  };

  return {
    start() {
      if (running) return;
      running = true;
      frames = 0;
      frameTimes.length = 0;
      lastFrameAt = null;
      windowStart = nowFn();
      rafId = requestFrame(tick);
    },
    stop() {
      if (!running) return;
      running = false;
      cancelFrame(rafId);
    },
    get running() {
      return running;
    },
    get latestFps() {
      return latestFps;
    },
  };
}
