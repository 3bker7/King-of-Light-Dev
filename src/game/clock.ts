import type { GameClock, GameState } from './types';

export const CLOCK_CONSTANTS = {
  REAL_SECONDS_PER_GAME_DAY: 3_600, // 1 real hour
  REAL_SECONDS_PER_GAME_HOUR: 150, // 2.5 real minutes
  REAL_SECONDS_PER_GAME_MINUTE: 2.5, // 2.5 real seconds
  GAME_SECONDS_PER_TICK: 24, // 1 real second tick = 24 game seconds
  GAME_SECONDS_PER_DAY: 86_400, // 24 * 60 * 60
  GAME_MINUTES_PER_DAY: 1_440, // 24 * 60
  DEFAULT_START_SECONDS_OF_DAY: 8 * 3_600, // 08:00 morning light on fresh game
  SUNRISE_MINUTE: 6 * 60, // 06:00
  SUNSET_MINUTE: 18 * 60, // 18:00
  SUNRISE_SECONDS: 6 * 3_600, // 21,600
  SUNSET_SECONDS: 18 * 3_600, // 64,800
  MAX_OFFLINE_GAME_DAYS: 90,
  MAX_OFFLINE_REAL_SECONDS: 90 * 3_600, // 324,000 real seconds = 90 real hours = 90 game days
} as const;

export function createInitialClock(): GameClock {
  return {
    secondsOfDay: CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY,
    totalGameSeconds: 0,
  };
}

export function clampSecondsOfDay(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY;
  }
  const floored = Math.floor(raw);
  if (floored < 0) return 0;
  if (floored >= CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) {
    return CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY - 1;
  }
  return floored;
}

export function sanitizeClockOnHydrate(
  raw: Partial<GameClock> | null | undefined,
  minTotalGameSeconds = 0
): GameClock {
  const floorMin =
    typeof minTotalGameSeconds === 'number' && Number.isFinite(minTotalGameSeconds)
      ? Math.max(0, Math.floor(minTotalGameSeconds))
      : 0;

  if (!raw || typeof raw !== 'object') {
    return {
      secondsOfDay:
        (CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY + floorMin) %
        CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY,
      totalGameSeconds: floorMin,
    };
  }

  const parsedTotal =
    typeof raw.totalGameSeconds === 'number' && Number.isFinite(raw.totalGameSeconds)
      ? Math.max(0, Math.floor(raw.totalGameSeconds))
      : 0;
  const totalGameSeconds = Math.max(floorMin, parsedTotal);
  // One clock invariant: total elapsed game seconds starts at 08:00.
  // Deriving time-of-day from it prevents stale secondsOfDay in an old
  // save making header, prayer, sky and day indicators disagree.
  const secondsOfDay =
    (CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY + totalGameSeconds) %
    CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;

  return { secondsOfDay, totalGameSeconds };
}

export function advanceClock(
  clock: GameClock,
  realSeconds = 1
): { clock: GameClock; daysWrapped: number } {
  const safeTotal =
    typeof clock.totalGameSeconds === 'number' && Number.isFinite(clock.totalGameSeconds)
      ? Math.max(0, Math.floor(clock.totalGameSeconds))
      : 0;
  const safeCurrent =
    (CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY + safeTotal) %
    CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;

  // Mega-audit Tier 3 (E8, RED-15): the offline cap lives INSIDE the
  // function, not only in its honest callers — a direct call with 1e12
  // used to wrap ~33 million days of offline simulation.
  const safeReal =
    typeof realSeconds === 'number' && Number.isFinite(realSeconds) && realSeconds > 0
      ? Math.min(CLOCK_CONSTANTS.MAX_OFFLINE_REAL_SECONDS, Math.floor(realSeconds))
      : 0;

  if (safeReal === 0) {
    return {
      clock: { secondsOfDay: safeCurrent, totalGameSeconds: safeTotal },
      daysWrapped: 0,
    };
  }

  const deltaGameSeconds = safeReal * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK;
  const combined = safeCurrent + deltaGameSeconds;
  const daysWrapped = Math.floor(combined / CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY);
  const nextSecondsOfDay = combined % CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;

  return {
    clock: {
      secondsOfDay: nextSecondsOfDay,
      totalGameSeconds: safeTotal + deltaGameSeconds,
    },
    daysWrapped,
  };
}

export function minuteOfDayOf(
  source: Pick<GameState, 'clock'> | GameClock
): number {
  const clock = 'clock' in source ? source.clock : source;
  const total = clock.totalGameSeconds;
  const secondsOfDay =
    typeof total === 'number' && Number.isFinite(total) && total >= 0
      ? (CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY + Math.floor(total)) %
        CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY
      : clampSecondsOfDay(clock.secondsOfDay);
  return Math.floor(secondsOfDay / 60);
}

/**
 * The ONE shared game-time formatter (R8, owner ruling 2026-12-05 22:17):
 * 12-hour clock; marker Arabic صباحًا/مساءً since V3.718 (Instinct live
 * V3.716: English am/pm on the Arabic face). Every surface that renders a
 * game time of day (header clock, prayer times, inspector timing line,
 * citizen schedule lines, guard range) goes through this function so no
 * surface can drift back to 24-hour. Midnight 12:00 صباحًا, noon 12:00 مساءً.
 * NOTE: src/game/strings.ts has a same-named formatClock that formats a
 * COUNTDOWN DURATION (mm:ss, e.g. "نهاية اليوم بعد 12:34") — that is not
 * a time of day and must stay a duration.
 */
export function formatClock(minuteOfDay: number): string {
  const safeMin =
    typeof minuteOfDay === 'number' && Number.isFinite(minuteOfDay)
      ? ((Math.floor(minuteOfDay) % CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) +
          CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) %
        CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY
      : Math.floor(CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY / 60);
  const hours24 = Math.floor(safeMin / 60);
  const mins = safeMin % 60;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const marker = hours24 < 12 ? 'صباحًا' : 'مساءً';
  return `${hours12}:${String(mins).padStart(2, '0')} ${marker}`;
}

export function isNightMinute(minuteOfDay: number): boolean {
  const safeMin =
    typeof minuteOfDay === 'number' && Number.isFinite(minuteOfDay)
      ? ((Math.floor(minuteOfDay) % CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) +
          CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) %
        CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY
      : Math.floor(CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY / 60);
  return (
    safeMin < CLOCK_CONSTANTS.SUNRISE_MINUTE ||
    safeMin >= CLOCK_CONSTANTS.SUNSET_MINUTE
  );
}

export function sunProgressOf(minuteOfDay: number): number {
  const safeMin =
    typeof minuteOfDay === 'number' && Number.isFinite(minuteOfDay)
      ? ((Math.floor(minuteOfDay) % CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) +
          CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY) %
        CLOCK_CONSTANTS.GAME_MINUTES_PER_DAY
      : Math.floor(CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY / 60);
  const span = CLOCK_CONSTANTS.SUNSET_MINUTE - CLOCK_CONSTANTS.SUNRISE_MINUTE;
  const raw = (safeMin - CLOCK_CONSTANTS.SUNRISE_MINUTE) / span;
  return Math.max(0, Math.min(1, raw));
}

export function sunProgressFromSeconds(secondsOfDay: number): number {
  const s = clampSecondsOfDay(secondsOfDay);
  const span = CLOCK_CONSTANTS.SUNSET_SECONDS - CLOCK_CONSTANTS.SUNRISE_SECONDS;
  const raw = (s - CLOCK_CONSTANTS.SUNRISE_SECONDS) / span;
  return Math.max(0, Math.min(1, raw));
}
