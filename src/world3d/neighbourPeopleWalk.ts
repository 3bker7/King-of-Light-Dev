/**
 * V3.46 — neighbour people walk alive, like the owner's citizens.
 *
 * Visit sim defect: Mohamed's people stood still 25s+ while game
 * time and clouds moved. Root cause: walkers were rebuilt inside
 * syncNeighbourKingdoms with an RNG reseeded from his seed every
 * time, so every live snapshot / minute refresh reset each person
 * to the SAME from/to/t — they snapped back to their seeded spots
 * and read as statues. Speed was also a t-fraction of the leg
 * (0.05..0.12/s), slower than the owner's citizens (~2 u/s).
 *
 * Fix: walker state is persistent per kingdom uid and RESUMES
 * across scene rebuilds (position, target, RNG state); movement
 * is in world units/second at owner-citizen pace, doorstep to
 * doorstep with jitter and short varied pauses — no static crowd.
 */
export interface NeighbourDoorstep { x: number; z: number }
export interface NeighbourWalker {
  uid: string;
  index: number;
  x: number; z: number;
  toX: number; toZ: number;
  /** world units per second, owner-citizen pace */
  speed: number;
  phase: number;
  pause: number;
  rngState: number;
  heading: number;
}

function nextRand(w: { rngState: number }): number {
  w.rngState = (Math.imul(w.rngState, 1664525) + 1013904223) >>> 0;
  return w.rngState / 4294967296;
}

function pickTarget(w: NeighbourWalker, doorsteps: NeighbourDoorstep[]): void {
  // A different doorstep than the nearest one, with jitter so
  // people spread over his land instead of clumping on one point.
  let best = doorsteps[0];
  for (let tries = 0; tries < 4; tries++) {
    const cand = doorsteps[Math.floor(nextRand(w) * doorsteps.length)];
    best = cand;
    if (Math.hypot(cand.x - w.x, cand.z - w.z) > 6) break;
  }
  w.toX = best.x + (nextRand(w) - 0.5) * 7;
  w.toZ = best.z + (nextRand(w) - 0.5) * 7;
}

function makeWalker(
  uid: string, seed: number, index: number, doorsteps: NeighbourDoorstep[],
): NeighbourWalker {
  const w: NeighbourWalker = {
    uid, index, x: 45, z: 45, toX: 45, toZ: 45,
    speed: 2, phase: 0, pause: 0, heading: 0,
    rngState: ((seed ^ 0x9e3779b9) + Math.imul(index + 1, 2654435761)) >>> 0,
  };
  const from = doorsteps[Math.floor(nextRand(w) * doorsteps.length)];
  w.x = from.x + (nextRand(w) - 0.5) * 7;
  w.z = from.z + (nextRand(w) - 0.5) * 7;
  w.speed = 1.6 + nextRand(w) * 0.8; // 1.6..2.4 u/s, owner pace
  w.phase = nextRand(w) * Math.PI * 2;
  pickTarget(w, doorsteps);
  // Start mid-leg so the kingdom is already alive on first sight.
  const t = nextRand(w) * 0.7;
  w.x += (w.toX - w.x) * t;
  w.z += (w.toZ - w.z) * t;
  return w;
}

/**
 * Create (or resume) the walkers for one neighbour kingdom.
 * `previous` walkers keep their exact position/target/RNG state —
 * a live snapshot rebuild must never snap people back to a seed.
 */
export function createNeighbourWalkers(
  uid: string,
  seed: number,
  count: number,
  doorsteps: NeighbourDoorstep[],
  previous?: NeighbourWalker[],
): NeighbourWalker[] {
  if (!doorsteps.length || count <= 0) return [];
  const out: NeighbourWalker[] = [];
  for (let i = 0; i < count; i++) {
    const prev = previous?.[i];
    if (prev && prev.uid === uid) {
      out.push(prev);
    } else {
      out.push(makeWalker(uid, seed, i, doorsteps));
    }
  }
  return out;
}

/** Advance walkers by dt seconds (engine dt, already capped). */
export function stepNeighbourWalkers(
  walkers: NeighbourWalker[],
  dt: number,
  doorsteps: NeighbourDoorstep[],
): void {
  if (!doorsteps.length || dt <= 0) return;
  for (const w of walkers) {
    if (w.pause > 0) { w.pause -= dt; continue; }
    const dx = w.toX - w.x, dz = w.toZ - w.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      // Arrived: short varied pause, then a new doorstep leg.
      w.pause = 0.4 + nextRand(w) * 1.6;
      pickTarget(w, doorsteps);
      continue;
    }
    const step = Math.min(dist, w.speed * dt);
    w.x += (dx / dist) * step;
    w.z += (dz / dist) * step;
    w.heading = Math.atan2(dx, dz);
  }
}
