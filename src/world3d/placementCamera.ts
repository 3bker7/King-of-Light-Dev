// Noor Al-Shaab — placement-camera pan math (PURE: no DOM, no three.js,
// no randomness, no clock). Owner live defect 21:01, 2026-12-05.
//
// The screen went stiff while placing because WorldEngine's pointer-move
// handler gated left-button/touch pans on `!activeBuildTheme`
// (see the test's header for the verbatim gate). The pan DECISION now
// lives here, in testable pure functions, and the engine calls them;
// the screen->world conversion below is byte-equivalent to the engine's
// historical panByScreenDelta, so the numbers the tests measure are the
// numbers the shipped camera moves.
//
// Sign conventions (fixed isometric camera, azimuth 45 deg, elevation 32 deg):
//   CAM_RIGHT   = ( 1, 0, -1)/sqrt(2)   — screen-right in world space
//   CAM_FORWARD = (-1, 0, -1)/sqrt(2)   — screen-up in world space
// A drag moves the world WITH the finger (content follows the pointer):
// dragging left (dx<0) moves the camera +CAM_RIGHT, revealing the plot
// to the right. Edge auto-pan mimics that drag: pointer at the RIGHT
// edge behaves like a leftward drag (negative screen dx), pointer at the
// BOTTOM edge like an upward drag (negative screen dy), and so on.
// Vertical drags are compensated by 1/sin(32 deg) for the isometric pitch,
// exactly as the engine always did outside placement.
const SQRT2 = Math.SQRT2;
const ISO_ELEVATION_RAD = (32 * Math.PI) / 180;
const PITCH_SCALE = 1 / Math.sin(ISO_ELEVATION_RAD);

export const PLACEMENT_CAMERA = {
  /** Historical tap-vs-drag threshold (px). A tap still places. */
  DRAG_THRESHOLD_PX: 6,
  /** Pointer within this many px of a viewport edge auto-pans (placing only). */
  EDGE_ZONE_PX: 32,
  /** Edge-pan speed at the very edge, in screen px per second. */
  EDGE_PAN_MAX_PX_PER_SEC: 420,
  /** Flick-inertia decay: velocity *= exp(-DECAY * dt). */
  INERTIA_DECAY_PER_SEC: 4,
  /** Below this speed (px/s) inertia is cut to exactly zero. */
  INERTIA_MIN_PX_PER_SEC: 24,
  /** Flick-velocity clamp (px/s) — no runaway fling. */
  INERTIA_MAX_PX_PER_SEC: 2400,
} as const;

export interface PanWorldDelta {
  dx: number;
  dz: number;
}

/**
 * Screen drag -> world-target delta. Identical math to
 * WorldEngine.panByScreenDelta (which now delegates here): world units
 * per px = frustumHeight / viewportHeight; a drag of dx px right moves
 * the target -CAM_RIGHT, a drag of dy px down moves it +CAM_FORWARD
 * times the pitch compensation. The caller clamps the target to the
 * playable bounds, as the engine always did.
 */
export function panWorldDelta(
  dxPx: number,
  dyPx: number,
  frustumHeight: number,
  viewportHeight: number
): PanWorldDelta {
  if (!(viewportHeight > 0) || !(frustumHeight > 0)) return { dx: 0, dz: 0 };
  const w = frustumHeight / viewportHeight;
  return {
    dx: (-w * (dxPx + dyPx * PITCH_SCALE)) / SQRT2,
    dz: (w * (dxPx - dyPx * PITCH_SCALE)) / SQRT2,
  };
}

/** True once a pointer movement has travelled past the tap threshold. */
export function dragPans(totalDistPx: number): boolean {
  return totalDistPx > PLACEMENT_CAMERA.DRAG_THRESHOLD_PX;
}

export interface EdgePanDelta {
  /** Screen px per second, in drag terms (feed straight to panWorldDelta). */
  dx: number;
  dy: number;
}

/**
 * Edge auto-pan, placement only. Returns {0,0} unless `placing` and the
 * pointer sits inside the edge zone; strength ramps linearly from 0 at
 * the zone's inner edge to full speed at the viewport edge, per edge
 * independently (corners pan diagonally). The ghost follows the pointer,
 * so the ghost reaching an edge is exactly this condition.
 */
export function edgePanScreenDeltaPerSec(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number,
  placing: boolean
): EdgePanDelta {
  if (!placing || !(viewportWidth > 0) || !(viewportHeight > 0)) {
    return { dx: 0, dy: 0 };
  }
  const zone = PLACEMENT_CAMERA.EDGE_ZONE_PX;
  const max = PLACEMENT_CAMERA.EDGE_PAN_MAX_PX_PER_SEC;
  const strength = (distToEdge: number): number =>
    distToEdge < zone ? (zone - distToEdge) / zone : 0;
  // Right edge mimics a leftward drag (view moves right); left edge the
  // reverse. Bottom edge mimics an upward drag; top edge the reverse.
  return {
    dx:
      strength(viewportWidth - clientX) * -max +
      strength(clientX) * max,
    dy:
      strength(viewportHeight - clientY) * -max +
      strength(clientY) * max,
  };
}

/**
 * Flick-velocity tracker: exponential smoothing of the instantaneous
 * drag velocity (px/s), clamped so a violent flick cannot fling the
 * camera off the map. Call once per pan move with that move's delta.
 */
export function smoothPanVelocity(
  prevPxPerSec: number,
  deltaPx: number,
  dtMs: number
): number {
  if (!(dtMs > 0)) return prevPxPerSec;
  const instant = (deltaPx / dtMs) * 1000;
  const next = 0.7 * prevPxPerSec + 0.3 * instant;
  const max = PLACEMENT_CAMERA.INERTIA_MAX_PX_PER_SEC;
  return Math.max(-max, Math.min(max, next));
}

/** One inertia step: exponential decay of a release velocity (px/s). */
export function decayPanVelocity(vPxPerSec: number, dtSec: number): number {
  if (vPxPerSec === 0 || !(dtSec > 0)) return vPxPerSec;
  const next = vPxPerSec * Math.exp(-PLACEMENT_CAMERA.INERTIA_DECAY_PER_SEC * dtSec);
  return Math.abs(next) < PLACEMENT_CAMERA.INERTIA_MIN_PX_PER_SEC ? 0 : next;
}

/**
 * Total extra travel (px) a release velocity will still cover before
 * friction stops it: the closed form of ∫ v0·e^(-DECAY·t) dt = v0/DECAY.
 * Used by the test to pin the inertia distance, and by tuning.
 */
export function inertiaTravelPx(v0PxPerSec: number): number {
  return Math.abs(v0PxPerSec) / PLACEMENT_CAMERA.INERTIA_DECAY_PER_SEC;
}
