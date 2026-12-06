// B13 — player-facing time speed (owner-approved 2026-11-29).
//
// The king may pause the world or let it flow at 1x / 2x / 4x WHILE HE
// IS PRESENT in the session — and at 10x when the PRO tier (today:
// the developer's own account) unlocks the top rung. The setting is
// lives in the App component, never in GameState, and is never
// serialized — so by construction:
//   - a reload always restarts at 1x (no saved world change);
//   - offline progress, computed in save.ts from REAL save-timestamp
//     deltas under the 90-day cap, can never be accelerated by it;
//   - presence milestones and King's-Currency / Diamond time gates
//     stay anchored to the real-world clock: nothing in the tick path
//     reads the speed, and the speed reads nothing but itself.
// Speeding up dispatches MORE ordinary TICKs per real second — the
// simulation itself runs faster; no displayed number is ever scaled,
// faked, or back-filled. N real seconds at speed S are exactly the
// same TICK sequence as N*S real seconds at 1x.
//
// Pure module: no Date.now, no Math.random, no storage — the same
// discipline as clock.ts, so harnesses can pin every rule here.

import { CLOCK_CONSTANTS } from './clock';
import { isDeveloperActive } from './developerMode';
import type { DeveloperModePreference } from './developerMode';

export type TimeSpeed = 0 | 1 | 2 | 4 | 10;

/** The only speeds the control may ever offer free: pause, 1x, 2x, 4x. (10x lives on the PRO rungs.) */
export const TIME_SPEED_OPTIONS: readonly TimeSpeed[] = [0, 1, 2, 4];

export const DEFAULT_TIME_SPEED: TimeSpeed = 1;

/**
 * Defensive clamp for any value arriving at the speed boundary (a
 * stale closure, a tampered in-memory value, a future caller): only
 * the five declared speeds pass; EVERYTHING else falls back to 1x.
 * There is no input that yields a 3x, 8x, or 100x world. 10x joined
 * the declared speeds with developer mode (owner ruling 2026-12-05
 * 22:01): it is selectable ONLY through the PRO rungs, which the
 * control offers solely when isProTier() says so — the clamp itself
 * stays a value check, never a tier check.
 */
export function sanitizeTimeSpeed(raw: unknown): TimeSpeed {
  return raw === 0 || raw === 1 || raw === 2 || raw === 4 || raw === 10
    ? raw
    : DEFAULT_TIME_SPEED;
}

/**
 * The tick driver's whole decision: how many ordinary simulation
 * TICKs to dispatch for one real second at the given speed.
 * Pause (0) dispatches none — the world waits, honestly frozen.
 */
export function planIntervalTicks(rawSpeed: unknown): number {
  return sanitizeTimeSpeed(rawSpeed);
}

/** Game-seconds that flow per real second at this speed (UI truth). */
export function gameSecondsPerRealSecond(speed: TimeSpeed): number {
  return speed * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK;
}

/** Full Arabic name of each speed, for labels and announcements. */
export const TIME_SPEED_NAME_AR: Record<TimeSpeed, string> = {
  0: 'إيقاف مؤقت',
  1: 'سرعة عادية',
  2: 'سرعة مضاعفة',
  4: 'سرعة أربعة أضعاف',
  10: 'سرعة عشرة أضعاف',
};

/** One honest sentence the control shows about itself (B13 guardrails). */
export const TIME_SPEED_TRUTH_AR =
  'سرعة الزمن تسري على جلستك الحاضرة فقط — غيابك يُحسب بالزمن الحقيقي دائمًا، وبوابات الحضور والعملة بالساعة الحقيقية لا تتسارع أبدًا.';

// ── Tiered ladder (owner amendment, 2026-12-05 21:52) ──────────────
// Free players may pick pause / 1x / 2x. The PRO rungs (4x, 10x) stay
// VISIBLE in the same dropdown but locked; tapping one opens the PRO
// page instead of changing the speed. Neutrality law: a rung only
// changes how many ordinary TICKs a real second dispatches — the
// per-game-time flows are identical at every speed — so this block
// governs AVAILABILITY only, never the flow math above.
// TIME_SPEED_OPTIONS stays exactly as it is (the free list never
// offers 10x); sanitizeTimeSpeed widened only to admit the declared
// 10x rung, which the control offers solely through the PRO rungs.

/** Highest speed a free player may pick from the control. */
export const FREE_MAX_TIME_SPEED = 2;

/** Speeds the dropdown shows as PRO-locked rungs, ascending. */
export const PRO_TIME_SPEED_RUNGS: readonly number[] = [4, 10];

/** Arabic name of a PRO rung (4x reuses the engine's own name). */
export function proTimeSpeedNameAr(speed: number): string {
  if (speed === 4) return TIME_SPEED_NAME_AR[4];
  if (speed === 10) return 'سرعة عشرة أضعاف';
  return `${speed}×`;
}

/**
 * SEAM — the pro-status reader. The preparations (world line) will
 * land a real pro-status field; until it exists in this tree,
 * everyone is free-tier and this returns false — EXCEPT the
 * developer: developer mode (owner ruling 2026-12-05 22:01) opens
 * every gate for the developer's own signed-in account, so for him
 * this returns true here, inside this same accessor, and nowhere
 * else. When the field lands, read it HERE: this function is the
 * only place the tier is decided, and the speed control consults
 * nothing else. Callers pass the signed-in account (or nothing for
 * a guest); the no-argument call keeps its old meaning — free tier.
 */
export function isProTier(
  user?:
    | {
        readonly email?: string | null;
        /** Set by the App layer from the account's subscription doc (adminSubscriptions/{uid}); computed with the real clock there, never here. */
        readonly proActive?: boolean;
      }
    | null,
  mode?: DeveloperModePreference
): boolean {
  if (isDeveloperActive(user, mode)) return true;
  if (user?.proActive === true) return true;
  return false;
}
