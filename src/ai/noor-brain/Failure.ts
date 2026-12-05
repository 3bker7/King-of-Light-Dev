/**
 * What a man remembers of his own failures.
 *
 * NEW FILE, imports nothing. A short rolling record per man of what failed FOR HIM: a place, a trade or a road. It is his own memory of
 * his own life, so no neighbour's failure ever enters it (the Movement Standard's rule that nothing can carry another man's move holds
 * here too). A failure weighs most the day it happens and fades after, so a man does not go straight back to what hurt him but can
 * try again once things may have changed. The danger is a man avoiding something that has since got better; the fading is what answers it.
 *
 * Research: aversive outcomes are weighted more than equal gains and are what a man learns from first (Kahneman & Tversky 1979, prospect
 * theory); memory fades with time since the event, roughly as a decay (Ebbinghaus 1885; Wixted & Ebbesen 1991, power-law forgetting). I use
 * an exponential in days because it is the simplest shape with one number.
 *
 * Design choices, not measured results (to be tested, not trusted): a failure's half-life is 2 years for a man of middle curiosity,
 * longer for a cautious man (1.5x at curiosity 0) and shorter for a curious one (0.5x at curiosity 1); the record holds at most 8
 * failures; a man avoids a thing once its remembered weight reaches 0.9, and three fresh failures of the same thing (three thirds, a few days apart) reach it. The suggestion
 * to change approach after three failures is where the 1.0 comes from.
 */
export type FailureKind = 'place' | 'trade' | 'road' | 'person';
export interface Failure { kind: FailureKind; key: string; day: number; weight: number }
export interface FailureMemory { items: Failure[] }

export const MAX_FAILURES = 8;
export const BASE_HALF_LIFE_DAYS = 730;
export const AVOID_AT = 0.9;
export const FAILURE_WEIGHT = 1 / 3;

export const newMemory = (): FailureMemory => ({ items: [] });

export const halfLifeOf = (curiosity: number): number => BASE_HALF_LIFE_DAYS * (1.5 - Math.max(0, Math.min(1, curiosity)));

/** he writes down that this failed for him today. The oldest is forgotten first when the record is full. */
export function rememberFailure(mem: FailureMemory, kind: FailureKind, key: string, day: number, weight = FAILURE_WEIGHT): void {
  mem.items.push({ kind, key, day, weight });
  if (mem.items.length > MAX_FAILURES) mem.items.sort((a, b) => a.day - b.day).shift();
}

/** how much of it he still carries today */
export function weightOf(mem: FailureMemory, kind: FailureKind, key: string, day: number, curiosity: number): number {
  const h = halfLifeOf(curiosity);
  let w = 0;
  for (const f of mem.items) if (f.kind === kind && f.key === key && day >= f.day) w += f.weight * Math.pow(0.5, (day - f.day) / h);
  return w;
}

/** whether he steers clear of it today: his own memory only, never a neighbour's */
export const avoids = (mem: FailureMemory, kind: FailureKind, key: string, day: number, curiosity: number): boolean =>
  weightOf(mem, kind, key, day, curiosity) >= AVOID_AT;
