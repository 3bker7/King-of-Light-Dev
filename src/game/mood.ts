// Citizen mood from real memories — extracted V3.1077 so satisfaction
// (people.ts) and decisions share one mood truth without a cycle.
import type { Citizen, CitizenMemoryKind } from './types';

/**
 * Mood weight per memory kind. Signs follow the event's real meaning in
 * the citizen's life; magnitudes are bounded so one ordinary month can
 * never swing a citizen from ecstasy to despair. Prayer scales with the
 * citizen's own piety trait (a devout citizen is genuinely lifted by
 * attending; a less devout one only mildly).
 */
export const MOOD_MEMORY_WEIGHTS: Record<CitizenMemoryKind, number> = {
  married: 25,
  child_born: 20,
  got_housing: 20,
  job_gained: 15,
  land_bought: 15,
  prayer_attended: 5,
  job_lost: -20,
  land_denied: -12,
  investment_grant: 18,
  death_in_family: -40,
  // V5 Prompt 12: falling ill weighs on the mood; recovery lifts it.
  fell_ill: -15,
  recovered: 12,
};

/** Mood halves every month of memory age (memories are monthly grain). */
export const MOOD_DECAY_PER_MONTH = 0.5;

export const MOOD_MIN = -100;
export const MOOD_MAX = 100;

/** Below this, a citizen is in mourning and skips monthly leisure. */
export const MOOD_MOURNING_THRESHOLD = -50;
/** At or above this, a citizen celebrates (favourite-venue guarantee). */
export const MOOD_CELEBRATION_THRESHOLD = 60;
/** Max opinion pull mood may apply per month (applied after Prompt 5 drift). */
export const MOOD_OPINION_PULL_MAX = 4;

function moodWeightFor(
  citizen: Pick<Citizen, 'traits'>,
  kind: CitizenMemoryKind
): number {
  if (kind === 'prayer_attended') {
    // S2: the lift scales with the citizen's own piety step — the devout
    // are lifted most, the observant somewhat, everyone else the base.
    if (citizen.traits.piety === 'devout') return 10;
    if (citizen.traits.piety === 'observant') return 7;
    return MOOD_MEMORY_WEIGHTS[kind];
  }
  return MOOD_MEMORY_WEIGHTS[kind];
}

/**
 * THE mood function — pure in (citizen.memories, citizen.traits,
 * totalMonths). No randomness, no hidden state, no other citizen's data.
 * With no memories the mood is exactly 0 (neutral), and any single
 * memory's contribution decays toward 0 as months pass.
 */
export function computeCitizenMood(
  citizen: Pick<Citizen, 'memories' | 'traits'>,
  totalMonths: number
): number {
  const month = Math.max(0, Math.trunc(totalMonths));
  let sum = 0;
  for (const memory of citizen.memories) {
    const ageMonths = Math.max(0, month - memory.month);
    const decay = Math.pow(MOOD_DECAY_PER_MONTH, ageMonths);
    sum += moodWeightFor(citizen, memory.kind) * decay;
  }
  const rounded = Math.round(sum);
  return Math.max(MOOD_MIN, Math.min(MOOD_MAX, rounded));
}

export function moodBandAr(mood: number): string {
  if (mood >= 40) return 'سعيد';
  if (mood >= 15) return 'راضٍ';
  if (mood > -15) return 'عادي';
  if (mood > -40) return 'متضايق';
  return 'حزين';
}

/** Bounded opinion pull for a mood value: round(mood / 25), clamped ±4. */
export function moodOpinionPull(mood: number): number {
  const pull = Math.round(mood / 25);
  return Math.max(-MOOD_OPINION_PULL_MAX, Math.min(MOOD_OPINION_PULL_MAX, pull));
}
