/**
 * Mega-audit Tier 6 (F4): seeded randomness for the offline/monthly
 * path.
 *
 * The audit's determinism gate failed (§3.8): identical saves produced
 * different kingdoms because the offline simulation rolled unseeded
 * Math.random at every decision point. This module is the fix's
 * foundation — a small, fast, fully deterministic PRNG plus a stable
 * string hash for deriving a per-save seed.
 *
 * Contract:
 * - createSeededRng(seed) returns a () => number in [0, 1) whose
 *   sequence depends ONLY on the seed (mulberry32 — integer math
 *   only, identical on every JS engine).
 * - The LIVE path never uses this: every engine function keeps its
 *   `rng = Math.random` default, so live play is bit-for-bit the old
 *   behaviour. Only simulateOfflineProgress constructs a seeded
 *   stream and threads it through everything it calls.
 * - Same save + same elapsed time => same seed => same stream =>
 *   same restored kingdom. Proven by tests/offline-determinism-test.ts.
 */
export function createSeededRng(seed: number): () => number {
  return createSeededRngWithState(seed).next;
}

/** V3.96: stateful stream — the current state persists in the save, so
 * a split absence (5+5 days) continues the SAME stream as one whole
 * absence (10 days) instead of reseeding from a changed save. */
export function createSeededRngWithState(seed: number): {
  next: () => number;
  state: () => number;
} {
  let a = seed >>> 0;
  return {
    next: () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state: () => a >>> 0,
  };
}

/**
 * FNV-1a 32-bit hash of a string — stable across engines and runs
 * (no Date, no Math.random, no locale). Used to derive the offline
 * seed from a canonical description of the save being restored.
 */
export function hashSeedString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
