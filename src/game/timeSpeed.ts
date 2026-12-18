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

export type TimeSpeed = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** The only speeds the control may ever offer free: pause, 1x, 2x, 4x. (10x lives on the PRO rungs.) */
export const TIME_SPEED_OPTIONS: readonly TimeSpeed[] = [0, 1, 2, 4];

export const DEFAULT_TIME_SPEED: TimeSpeed = 1;

/**
 * Defensive clamp for any value arriving at the speed boundary (a
 * stale closure, a tampered in-memory value, a future caller): only
 * the declared integer rungs 0x-10x pass; EVERYTHING else falls
 * back to 1x. There is no input that yields an 11x or 100x world.
 * Rungs above the free cap are selectable ONLY through the PRO
 * rungs, which the control offers solely when isProTier() says so
 * — the clamp itself stays a value check, never a tier check.
 * V3.448: 3x and 5x-9x were display-only, so an unlocked tap
 * showed e.g. «5×» on the face while the tick plan silently ran
 * 1x; every listed rung is now a real engine speed.
 */
export function sanitizeTimeSpeed(raw: unknown): TimeSpeed {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 10
    ? (raw as TimeSpeed)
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

/** V3.475: longest stall the driver catches up in one firing. */
export const MAX_CATCHUP_SECONDS = 10;

/**
 * V3.475: plan ticks from ELAPSED wall time, not interval count.
 * setInterval slips under load (Instinct live: 8 ticks in 14.7
 * real seconds, world at ~0.54x while every cycle ETA promised
 * real seconds). Whole elapsed seconds dispatch speed-many
 * ordinary ticks each; the sub-second remainder carries to the
 * next firing. A stall beyond MAX_CATCHUP_SECONDS dispatches
 * only the cap and drops the excess (never banked, so returning
 * to a long-hidden tab cannot burst an hour of simulation —
 * absence settlement owns that span). Pause banks nothing.
 */
export function planElapsedTicks(
  rawSpeed: unknown,
  elapsedMs: unknown,
  carryMs: unknown
): { ticks: number; carryMs: number } {
  const speed = sanitizeTimeSpeed(rawSpeed);
  const elapsed =
    typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) && elapsedMs > 0
      ? elapsedMs : 0;
  const carry =
    typeof carryMs === 'number' && Number.isFinite(carryMs) && carryMs > 0
      ? Math.min(999, carryMs) : 0;
  if (speed === 0) return { ticks: 0, carryMs: 0 };
  const total = carry + elapsed;
  const seconds = Math.floor(total / 1000);
  if (seconds > MAX_CATCHUP_SECONDS) {
    return { ticks: MAX_CATCHUP_SECONDS * speed, carryMs: 0 };
  }
  return { ticks: seconds * speed, carryMs: total - seconds * 1000 };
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
  3: 'سرعة ثلاثة أضعاف',
  4: 'سرعة أربعة أضعاف',
  5: 'سرعة خمسة أضعاف',
  6: 'سرعة ستة أضعاف',
  7: 'سرعة سبعة أضعاف',
  8: 'سرعة ثمانية أضعاف',
  9: 'سرعة تسعة أضعاف',
  10: 'سرعة عشرة أضعاف',
};

/** One honest sentence the control shows about itself (B13 guardrails). */
export const TIME_SPEED_TRUTH_AR =
  'سرعة الزمن تسري على جلستك الحاضرة فقط —\nغيابك يتسوّى عند عودتك حتى 90 يوم مملكة،\nوالزيادة ما تتسوّاش، وبوابات الحضور والعملة\nبالساعة الحقيقية لا تتسارع أبدًا.';

// ── Tiered ladder (owner amendment, 2026-12-05 21:52) ──────────────
// Free players may pick pause / 1x / 2x. The PRO rungs (3x–10x) stay
// VISIBLE in the same dropdown but locked; tapping one opens the PRO
// page instead of changing the speed. Neutrality law: a rung only
// changes how many ordinary TICKs a real second dispatches — the
// per-game-time flows are identical at every speed — so this block
// governs AVAILABILITY only, never the flow math above.
// TIME_SPEED_OPTIONS stays exactly as it is (the free list never
// offers above the cap); sanitizeTimeSpeed admits every declared
// rung 0x-10x, offered above the cap solely through the PRO rungs.
// R6 (owner ruling 2026-12-05 22:17, decision 112): every integer
// rung 1–10 is listed — 3x, 5x–9x joined the PRO rungs; the free cap
// stays 2x and the PRO badge style is unchanged (the official red PRO
// badge restyle follows the design team's mark). Since V3.448
// every rung is a real engine speed once unlocked — the face
// number and the tick plan can never disagree again.

/** Highest speed a free player may pick from the control. */
export const FREE_MAX_TIME_SPEED = 2;

/** Speeds the dropdown shows as PRO-locked rungs, ascending. R6
    (owner ruling 2026-12-05 22:17, decision 112): every integer rung
    1–10 is listed — the PRO rungs are now 3x–10x (3, 5, 6, 7, 8, 9
    added); free stays capped at 2x. */
export const PRO_TIME_SPEED_RUNGS: readonly number[] = [3, 4, 5, 6, 7, 8, 9, 10];

/** Arabic name of a PRO rung — the one name table above, so the
 *  menu row, the header face and the aria label can never disagree.
 *  Unknown speeds fall back to `N×`. */
export function proTimeSpeedNameAr(speed: number): string {
  return TIME_SPEED_NAME_AR[speed as TimeSpeed] ?? `${speed}×`;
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

/**
 * Whether a rung is locked for the current tier. Free players are
 * capped at FREE_MAX_TIME_SPEED; PRO opens every rung. The `isPro`
 * parameter defaults to the isProTier() seam — the only place the
 * tier is decided — and exists so tests can prove the PRO-open arm
 * while the pro-status field has not landed yet.
 */
export function isTimeSpeedRungLocked(speed: number, isPro: boolean = isProTier()): boolean {
  return !isPro && speed > FREE_MAX_TIME_SPEED;
}
