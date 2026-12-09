/**
 * Playtest perf law (2026-12-09): while a heavy full-screen window
 * covers the world, the WebGL scene must not keep simulating and
 * rendering at full frame rate underneath it — that is what collapsed
 * FPS under open windows on the owner's phone. The world is throttled
 * to a slow heartbeat instead of being stopped outright, so the last
 * frame stays fresh behind a translucent backdrop and a resize while
 * covered can never leave a cleared/black canvas. Game logic ticks
 * live in App and are untouched; only visual simulation + drawing
 * slow down, and full rate resumes the moment the window closes.
 */
export const SUSPENDED_RENDER_INTERVAL_MS = 250;

export function shouldRenderFrame(
  suspended: boolean,
  nowMs: number,
  lastRenderAtMs: number
): boolean {
  if (!suspended) return true;
  return nowMs - lastRenderAtMs >= SUSPENDED_RENDER_INTERVAL_MS;
}
