// Frame pacing truth (احمد Redmi 13, 2026-12-09): FPS alone read
// high while the game felt heavy. Acceptance is frame-time
// p95/p99/worst and the sim/render/unattributed split, never FPS
// alone. Quality/DPR are untouched by this module.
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
export interface FramePacingStats {
  frames: number;
  avgMs: number; p50Ms: number; p95Ms: number; p99Ms: number; worstMs: number;
  over167: number; over333: number; over50: number;
  simAvgMs: number; simP95Ms: number;
  renderAvgMs: number; renderP95Ms: number;
  /** frame - sim - render remainder; NOT measured wait. */
  unattributedAvgMs: number;
  presentedFps: number;
  onePercentLowFps: number;
  /** Real renderer.info.render.calls of the last presented frame. */
  drawCalls: number;
  /** Long tasks (>50ms main-thread blocks) seen by the observer. */
  longTaskCount: number;
  longTaskWorstMs: number;
}
const CAP = 240;
export class FramePacingRecorder {
  private frame = new Float64Array(CAP);
  private sim = new Float64Array(CAP);
  private render = new Float64Array(CAP);
  private n = 0; private head = 0;
  private drawCalls = 0;
  private longTaskCount = 0;
  private longTaskWorstMs = 0;
  recordLongTask(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return;
    this.longTaskCount += 1;
    if (ms > this.longTaskWorstMs) this.longTaskWorstMs = ms;
  }
  record(frameMs: number, simMs: number, renderMs: number, drawCalls = 0): void {
    if (Number.isFinite(drawCalls) && drawCalls > 0) this.drawCalls = Math.round(drawCalls);
    if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 1000) return;
    const i = this.head;
    this.frame[i] = frameMs;
    this.sim[i] = Math.max(0, Math.min(frameMs, simMs || 0));
    this.render[i] = Math.max(0, Math.min(frameMs, renderMs || 0));
    this.head = (this.head + 1) % CAP;
    if (this.n < CAP) this.n += 1;
  }
  private pct(src: Float64Array, q: number): number {
    if (!this.n) return 0;
    const a = Array.from(src.subarray(0, this.n)).sort((x, y) => x - y);
    return a[Math.min(this.n - 1, Math.floor(this.n * q))];
  }
  private avg(src: Float64Array): number {
    if (!this.n) return 0;
    let s = 0; for (let i = 0; i < this.n; i++) s += src[i];
    return s / this.n;
  }
  stats(): FramePacingStats {
    const avgMs = this.avg(this.frame);
    let over167 = 0, over333 = 0, over50 = 0, worstMs = 0;
    for (let i = 0; i < this.n; i++) {
      const v = this.frame[i];
      if (v > 16.7) over167++; if (v > 33.3) over333++; if (v > 50) over50++;
      if (v > worstMs) worstMs = v;
    }
    const simAvgMs = this.avg(this.sim), renderAvgMs = this.avg(this.render);
    const r2 = (v: number) => Math.round(v * 10) / 10;
    return {
      frames: this.n, avgMs: r2(avgMs), p50Ms: r2(this.pct(this.frame, 0.5)),
      p95Ms: r2(this.pct(this.frame, 0.95)), p99Ms: r2(this.pct(this.frame, 0.99)),
      worstMs: r2(worstMs), over167, over333, over50,
      simAvgMs: r2(simAvgMs), simP95Ms: r2(this.pct(this.sim, 0.95)),
      renderAvgMs: r2(renderAvgMs), renderP95Ms: r2(this.pct(this.render, 0.95)),
      unattributedAvgMs: r2(Math.max(0, avgMs - simAvgMs - renderAvgMs)),
      presentedFps: avgMs > 0 ? Math.round(1000 / avgMs) : 0,
      // 1% low: fps of the slowest 1% frames (p99 frame time).
      onePercentLowFps: this.pct(this.frame, 0.99) > 0
        ? Math.round(1000 / this.pct(this.frame, 0.99)) : 0,
      drawCalls: this.drawCalls,
      longTaskCount: this.longTaskCount,
      longTaskWorstMs: r2(this.longTaskWorstMs),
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
    a.drawCalls === b.drawCalls && a.longTaskCount === b.longTaskCount;
}
