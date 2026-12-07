/**
 * Visual-layer randomness — OWNED (probabilities audit, 2026-12-05).
 *
 * The audit (فريق الاحتمالات) found every stochastic mechanism in the
 * game state layer either taking an `rng` parameter under the rng.ts
 * contract or declared deterministic — EXCEPT the visual layer, which
 * rolled 35 bare `Math.random()` draws with no declared law and no
 * owner (citizen dwell timers, the child play-spot choice, celebration
 * particles, animal wander). This module is their owner.
 *
 * Contract:
 * - VISUAL ONLY. Nothing here may ever feed game state, a save, or a
 *   decision with consequences — these draws decide how long a citizen
 *   visually lingers, where a child visually plays, how a particle
 *   flies. State-layer randomness lives in src/game/rng.ts.
 * - DECLARED LAWS. Every draw through this stream is uniform on
 *   [0, 1); call sites scale it to their declared range
 *   (e.g. `4.0 + visualRandom() * 2.5` is U[4.0, 6.5) seconds). The one
 *   probability with behavioural meaning is named below.
 * - SESSION STREAM. `visualRandom` is one mulberry32 stream seeded
 *   once per page load from a single Math.random() draw — that draw
 *   is the seed, never a decision. A session therefore replays its
 *   visual timing identically from its seed, while different
 *   sessions still differ (a fixed seed would make every session's
 *   crowd move in the same rhythm — the opposite of a living world).
 */
import { createSeededRng } from '../game/rng';

/**
 * The declared probability that a playing child heads to a garden
 * spot when one exists (otherwise he plays at his own family's
 * doorstep). Was a bare `roll < 0.55` on Math.random in
 * peopleAgents.ts — now a named law.
 */
export const CHILD_GARDEN_PLAY_CHANCE = 0.55;

/** A standalone visual stream on an explicit seed (tests, replays). */
export function createVisualRng(seed: number): () => number {
  return createSeededRng(seed >>> 0);
}

const sessionStream = createSeededRng((Math.random() * 4294967296) >>> 0);

/** The session's visual draw: uniform on [0, 1), visual layer only. */
export function visualRandom(): number {
  return sessionStream();
}
