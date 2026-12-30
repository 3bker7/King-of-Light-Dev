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
import type { Bridge } from '../game/bridges';
import type { Cube } from '../game/types';
import type { AnchorPoint } from './anchors';
import {
  bridgeAdmission, bridgeDeckAtPoint, buildStreetGrid,
  computeStreetPath, isCellWalkable, isPointOverWaterForGrid,
} from './streetPathing';
import { worldToCell } from './worldMath';
import { AUTHORED_WALK_SPEED } from './citizenModel';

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
  /** V3.53: lawful waypoints (around sea / over bridge deck). */
  route?: NeighbourDoorstep[];
}

function nextRand(w: { rngState: number }): number {
  w.rngState = (Math.imul(w.rngState, 1664525) + 1013904223) >>> 0;
  return w.rngState / 4294967296;
}

export interface NeighbourDeckInfo {
  bridgeId: number;
  kind: 'wooden' | 'stone';
  dir: 'E' | 'S';
}
export interface NeighbourRoutePlanner {
  (from: NeighbourDoorstep, to: NeighbourDoorstep):
    NeighbourDoorstep[] | null;
  /** V3.86: same narrow-deck law as owner/transport movement. */
  deckAt?: (x: number, z: number) => NeighbourDeckInfo | undefined;
  /** Feet height: deck top on a bridge, ground elsewhere. */
  deckHeightAt?: (x: number, z: number) => number;
  /** Dry lawful standing point (never sea beside a deck). */
  dryPoint?: (x: number, z: number) => boolean;
}

/**
 * Unified movement law (V3.84, ChatGPT design adopted): visitor
 * people route on the SAME street grid as the owner's citizens
 * and transport carriers — bridge deck strips walkable, sea /
 * farm fields / corridor pinch cells never transited. The old
 * visitor-only cell BFS knew sea+bridges but walked through
 * buildings and fields. Null = no lawful route (stay at bank).
 * Safe deferred removal: a walker already standing on a removed
 * bridge's deck cell gets the fallback exit route to the nearest
 * lawful bank instead of being stranded on sea.
 */
export function makeNeighbourStreetPlanner(
  cubes: Cube[],
  seaCoords: AnchorPoint[],
  bridges: readonly Bridge[],
): NeighbourRoutePlanner {
  const grid = buildStreetGrid(cubes, seaCoords, bridges);
  const planner: NeighbourRoutePlanner = (from, to) => {
    const path = computeStreetPath(grid, from.x, from.z, to, {
      respectCorridors: true,
      respectFields: true,
    });
    if (path.reachable) {
      return [{ x: from.x, z: from.z }, ...path.waypoints];
    }
    const startCell = worldToCell(from.x, from.z);
    const strandedOnBlocked = !!startCell
      && !isCellWalkable(grid, startCell.row, startCell.col);
    if (strandedOnBlocked && path.waypoints.length > 0) {
      // Exit-only: walk off the removed deck to lawful ground.
      return [{ x: from.x, z: from.z }, ...path.waypoints];
    }
    return null;
  };
  planner.deckAt = (x, z) => bridgeDeckAtPoint(grid, x, z);
  planner.deckHeightAt = (x, z) =>
    bridgeDeckAtPoint(grid, x, z) ? 0.42 : 0.06;
  planner.dryPoint = (x, z) => !!worldToCell(x, z)
    && !isPointOverWaterForGrid(grid, x, z);
  return planner;
}

function pickTarget(
  w: NeighbourWalker, doorsteps: NeighbourDoorstep[],
  planner?: NeighbourRoutePlanner,
): void {
  // A different doorstep than the nearest one, with jitter so
  // people spread over his land instead of clumping on one point.
  let best = doorsteps[0];
  for (let tries = 0; tries < 4; tries++) {
    const cand = doorsteps[Math.floor(nextRand(w) * doorsteps.length)];
    best = cand;
    if (Math.hypot(cand.x - w.x, cand.z - w.z) > 6) break;
  }
  // owner 12:16: exact doorstep target — jitter landed people
  // inside buildings, entering not through the door.
  w.toX = best.x;
  w.toZ = best.z;
  // V3.53 (owner: people walked ON the sea): route lawfully —
  // around the water, or over his bridge deck. No lawful route
  // (sealed sea, no bridge) = stay at this bank, never swim.
  if (planner) {
    const route = planner({ x: w.x, z: w.z }, { x: w.toX, z: w.toZ });
    if (!route || route.length === 0) {
      w.route = [];
      w.toX = w.x; w.toZ = w.z;
      w.pause = 1 + nextRand(w) * 2;
      return;
    }
    w.route = route.slice(1);
    const first = w.route.shift();
    if (first) { w.toX = first.x; w.toZ = first.z; }
  }
}

function makeWalker(
  uid: string, seed: number, index: number, doorsteps: NeighbourDoorstep[],
  planner?: NeighbourRoutePlanner,
): NeighbourWalker {
  const w: NeighbourWalker = {
    uid, index, x: 45, z: 45, toX: 45, toZ: 45,
    speed: AUTHORED_WALK_SPEED, phase: 0, pause: 0, heading: 0,
    rngState: ((seed ^ 0x9e3779b9) + Math.imul(index + 1, 2654435761)) >>> 0,
  };
  const from = doorsteps[Math.floor(nextRand(w) * doorsteps.length)];
  w.x = from.x;
  w.z = from.z;
  // owner 12:16: spawn at the exact doorstep, never jittered inside a building; separation spreads bodies.
  w.speed = AUTHORED_WALK_SPEED * (0.95 + nextRand(w) * 0.1); // V3.2749: 1.615..1.785 u/s, owner pace
  w.phase = nextRand(w) * Math.PI * 2;
  pickTarget(w, doorsteps, planner);
  // V3.2643: spawn facing his leg — heading stayed 0
  // (north) and bounded turning (V3.2642) walked a
  // southbound spawn backward while he turned. The
  // mid-leg offset below preserves this direction;
  // no-route target is his own point, atan2(0,0)=0.
  w.heading = Math.atan2(w.toX - w.x, w.toZ - w.z);
  // Start mid-leg only on a direct lawful leg (no route = the
  // straight line may cross sea; routed walkers start at bank).
  if (w.route && w.route.length) return w; // routed: start at bank
  // else start mid-leg so the kingdom is already alive on first sight.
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
  planner?: NeighbourRoutePlanner,
): NeighbourWalker[] {
  if (!doorsteps.length || count <= 0) return [];
  const out: NeighbourWalker[] = [];
  for (let i = 0; i < count; i++) {
    const prev = previous?.[i];
    if (prev && prev.uid === uid) {
      // V3.84: a resumed walker re-plans his remaining route with
      // the CURRENT planner — if his bridge was removed (or built)
      // since his route was laid, he reroutes around the sea or
      // waits at the bank; a stale deck route never walks him
      // onto water. Position/target/RNG are preserved (no snap).
      if (planner && (prev.route?.length || prev.pause <= 0)) {
        const final = prev.route?.length
          ? prev.route[prev.route.length - 1]
          : { x: prev.toX, z: prev.toZ };
        if (Math.hypot(final.x - prev.x, final.z - prev.z) > 0.35) {
          const route = planner({ x: prev.x, z: prev.z }, final);
          if (!route || route.length === 0) {
            prev.route = [];
            prev.toX = prev.x; prev.toZ = prev.z;
            prev.pause = Math.max(prev.pause, 1);
          } else {
            prev.route = route.slice(1);
            const first = prev.route.shift();
            if (first) { prev.toX = first.x; prev.toZ = first.z; }
          }
        }
      }
      out.push(prev);
    } else {
      out.push(makeWalker(uid, seed, i, doorsteps, planner));
    }
  }
  return out;
}

/**
 * V3.2663: spawn gait from the walker's own state.
 * makeWalker spawns mid-leg (t up to 0.7, pause 0,
 * 1.6..2.4 u/s) and resumed walkers keep their leg
 * across rebuilds, but the body was always built with
 * gaitBlend 0 — a visitor glided at full pace with
 * still legs while the blend ramped in. Full only
 * when already underway: pause <= 0 and a real leg
 * ahead, mirroring stepNeighbourWalkers' 0.35 arrival
 * cut (a near waypoint with route remaining is still
 * mid-journey). Paused / at-target / no-route spawns
 * stay still and ramp on resume like a person.
 */
export function neighbourSpawnGaitBlend(
  w: NeighbourWalker,
): number {
  if (w.pause > 0) return 0;
  const dist = Math.hypot(w.toX - w.x, w.toZ - w.z);
  return dist >= 0.35 || (w.route?.length ?? 0) > 0 ? 1 : 0;
}

function enteringDeck(
  w: NeighbourWalker,
  planner?: NeighbourRoutePlanner,
): { deck: NeighbourDeckInfo; x: number; z: number } | null {
  if (!planner?.deckAt || planner.deckAt(w.x, w.z)) return null;
  const dx = w.toX - w.x;
  const dz = w.toZ - w.z;
  const dist = Math.hypot(dx, dz);
  const samples = Math.max(1, Math.ceil(dist / 0.5));
  for (let i = 1; i <= samples; i++) {
    const x = w.x + dx * i / samples;
    const z = w.z + dz * i / samples;
    const deck = planner.deckAt(x, z);
    if (deck) return { deck, x, z };
  }
  return null;
}

function bridgeQueueHold(
  w: NeighbourWalker,
  walkers: readonly NeighbourWalker[],
  planner?: NeighbourRoutePlanner,
): boolean {
  const entry = enteringDeck(w, planner);
  if (!entry || !planner?.deckAt) return false;
  let occupants = 0;
  let queueRank = 0;
  const myDistance = Math.hypot(entry.x - w.x, entry.z - w.z);
  for (const other of walkers) {
    if (other === w) continue;
    const on = planner.deckAt(other.x, other.z);
    if (on?.bridgeId === entry.deck.bridgeId) {
      occupants++;
      continue;
    }
    if (other.pause > 0) continue;
    const otherEntry = enteringDeck(other, planner);
    if (otherEntry?.deck.bridgeId !== entry.deck.bridgeId) continue;
    const otherDistance = Math.hypot(
      otherEntry.x - other.x, otherEntry.z - other.z);
    if (otherDistance < myDistance - 1e-9
      || (Math.abs(otherDistance - myDistance) <= 1e-9
        && other.index < w.index)) queueRank++;
  }
  return !bridgeAdmission(entry.deck.kind, occupants, queueRank);
}

/** Advance walkers by dt seconds (engine dt, already capped). */
export function stepNeighbourWalkers(
  walkers: NeighbourWalker[],
  dt: number,
  doorsteps: NeighbourDoorstep[],
  planner?: NeighbourRoutePlanner,
): number {
  // V3.50: wall-clock catch-up in substeps. A rare presented frame
  // (software GL / occluded tab, tick every 10-60s) must still move
  // people at owner pace for the WHOLE elapsed time — the old 2s
  // clamp collapsed speed to 0.06-0.24 u/s (measured). Substeps let
  // legs/pauses consume a long dt honestly. Returns total path
  // travelled (mv truth), not net displacement.
  if (!doorsteps.length || dt <= 0) return 0;
  let path = 0;
  let remaining = Math.min(dt, 120);
  while (remaining > 0) {
    const slice = Math.min(remaining, 0.25);
    remaining -= slice;
    for (const w of walkers) {
      if (w.pause > 0) { w.pause -= slice; continue; }
      // Narrow deck full: wait at the bank, exactly as the owner's
      // citizens and carriers do; occupants already on it finish.
      if (bridgeQueueHold(w, walkers, planner)) continue;
      const dx = w.toX - w.x, dz = w.toZ - w.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        const next = w.route?.shift();
        if (next) { w.toX = next.x; w.toZ = next.z; continue; }
        w.pause = 0.4 + nextRand(w) * 1.6;
        pickTarget(w, doorsteps, planner);
        continue;
      }
      const step = Math.min(dist, w.speed * slice);
      w.x += (dx / dist) * step;
      w.z += (dz / dist) * step;
      w.heading = Math.atan2(dx, dz);
      path += step;
    }
    separateNeighbourWalkers(walkers);
  }
  return path;
}

/** Owner 12:16: other players' citizens must not collide or
 *  stack — pairwise personal space 1.35u, deterministic push
 *  apart, never a teleport (bounded per substep). */
export function separateNeighbourWalkers(walkers: NeighbourWalker[]): void {
  for (let i = 0; i < walkers.length; i++) {
    for (let j = i + 1; j < walkers.length; j++) {
      const a = walkers[i], b = walkers[j];
      let dx = b.x - a.x, dz = b.z - a.z;
      let d = Math.hypot(dx, dz);
      if (d >= 1.35) continue;
      if (d < 1e-6) { dx = (j - i) * 0.01; dz = 0.01; d = Math.hypot(dx, dz); }
      const push = Math.min(0.024, (1.35 - d) / 2); // owner 12:16 deeper6: wider space, smoother bounded push, no pop/disappear
      const ux = dx / d, uz = dz / d;
      a.x -= ux * push; a.z -= uz * push;
      b.x += ux * push; b.z += uz * push;
    }
  }
}

/**
 * V3.47 — live-loop dt truth. The engine caps sim dt at 0.1s
 * (planSimulationSteps) to avoid a spiral of death; at the
 * presented pace of a weak phone / software GL during a visit
 * (a frame every 1-3s+) that cap starves neighbour people to a
 * fraction of wall-clock pace — statues for 35s while game time
 * (App interval) advanced normally. Neighbour people are pure
 * presentation, so they advance by WALL-CLOCK dt, clamped to 2s
 * so returning from a hidden tab never teleports anyone.
 */
/** V3.49 (ChatGPT proposal, inspected): elapsed wall time since
 * the LAST ACTUAL neighbour movement update, not since the last
 * RAF callback. renderThrottle skips callbacks under a heavy
 * window and tick reset the shared clock on each skipped callback,
 * so neighbour people kept ~16ms of every 250ms heartbeat (~6.5%
 * speed). This independent clock is never consumed by a skipped
 * callback. Clamp 2s: hidden-tab return must not teleport. */
export function neighbourFrameStepDt(
  lastStepAtMs: number,
  nowMs: number,
): number {
  if (!Number.isFinite(lastStepAtMs) || !Number.isFinite(nowMs) ||
      nowMs <= lastStepAtMs) return 0;
  return Math.min((nowMs - lastStepAtMs) / 1000, 120); // V3.50 catch-up, substepped
}

export function neighbourPeopleStepDt(
  rawDtSec: number,
  simDtSec: number,
): number {
  if (!Number.isFinite(rawDtSec) || rawDtSec <= 0) return simDtSec;
  return Math.min(Math.max(rawDtSec, simDtSec), 120);
}

export interface NeighbourStructuralInput {
  uid: string;
  dx: number;
  dy: number;
  patternIndex: number;
  nameAr: string;
  shape: {
    updatedAt?: number;
    cells: Array<{
      r: number; c: number; theme: string;
      s?: number; p?: string; a?: string;
    }>;
    land?: unknown;
    provenance?: string;
    publishedCounts?: unknown;
    visual?: { packageId?: string; population?: number };
  } | null;
}

/**
 * V3.47 — rebuild signature for the neighbour scene. Population
 * and shape.updatedAt change on every live snapshot the owner
 * publishes; including them rebuilt his whole terrain (112x112
 * patch + wilderness + buildings) on the visitor's main thread,
 * blocking frames and — with capped dt — freezing his people.
 * Only structural facts rebuild: slot, pattern, name, building
 * cells/skins, land masks, visual package. Population changes
 * adjust walker count in place (engine), heard instantly with
 * no terrain rebuild. Build/demolish/skin/land still rebuild
 * the moment they are heard (V3.44 law).
 */
export function neighbourStructuralSignature(
  list: readonly NeighbourStructuralInput[],
): string {
  return list.map((n) => [
    n.uid, n.dx, n.dy, n.patternIndex, n.nameAr,
    n.shape?.visual?.packageId ?? '',
    (n.shape as { provenance?: string } | null)?.provenance ?? '',
    JSON.stringify(
      (n.shape as { publishedCounts?: unknown } | null)
        ?.publishedCounts ?? null),
    n.shape?.cells.map((c) =>
      `${c.r},${c.c},${c.s ?? ''},${c.theme},${c.p ?? ''},${c.a ?? ''}`,
    ).join(';') ?? '',
    JSON.stringify(n.shape?.land ?? null),
    JSON.stringify((n.shape as { bridges?: unknown } | null)?.bridges ?? null),
  ].join(':')).join('|');
}
