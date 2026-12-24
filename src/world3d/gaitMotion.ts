// V3.1246 — owner: character animation «اسوء مما تتخيل».
// Pure motion easing for citizen bodies: heading turns at a
// bounded human rate toward the ACTUAL movement direction (the
// old code snapped rotation.y instantly to the target direction,
// so steered/slid steps read as sideways sliding), and gait
// intensity ramps with pace instead of jumping 0 -> full.

/** Signed shortest-arc delta from `from` to `to`, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Turn `current` toward `target` at most `maxRate` rad/s
 * (default 3.4 — a brisk human turn, ~195 deg/s), easing as the
 * remaining angle closes so corners round instead of snapping.
 */
export function turnToward(
  current: number,
  target: number,
  dt: number,
  maxRate = 4.4
): number {
  if (!(dt > 0) || !Number.isFinite(current) || !Number.isFinite(target)) {
    return current;
  }
  const delta = angleDelta(current, target);
  if (delta === 0) return current;
  // Ease-out: full rate for big turns, proportional inside ~0.6 rad.
  const rate = maxRate * Math.min(1, Math.abs(delta) / 0.6 + 0.25);
  // V3.2645: visible turn time is capped at one citizen
  // slice (0.1s). Callers may hand over movement catch-up
  // time (neighbour stepDt up to 120s, carrier frameDt
  // uncapped); feeding it whole completed a 90-degree
  // turn in one presented update after a >=0.36s stall
  // and a full reversal after >=0.71s. Movement/position
  // catch-up is untouched — only the heading settles
  // over the following frames like a person.
  const step = Math.sign(delta) *
    Math.min(Math.abs(delta), rate * Math.min(dt, 0.1));
  return current + step;
}

/**
 * Ramp gait intensity toward its pace target (~0.35s to full,
 * faster settle down) so limbs breathe in/out with speed.
 */
export function gaitBlendStep(
  current: number,
  target: number,
  dt: number
): number {
  if (!(dt > 0)) return current;
  const t = Math.max(0, Math.min(1, target));
  const rate = t > current ? 4.6 : 5;
  const next = current + (t - current) * Math.min(1, rate * dt);
  return Math.max(0, Math.min(1, next));
}
