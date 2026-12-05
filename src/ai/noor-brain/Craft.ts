/**
 * A trade is learned and it is forgotten.
 *
 * NEW FILE, imports nothing. Life only lets skill climb; here it moves both ways. A year in the trade teaches him what the trade teaches
 * (the Life figure, passed in), less as he gets near the top (the power law of practice: Newell & Rosenbloom 1981, "Mechanisms of skill
 * acquisition and the law of practice"), faster under a master (apprenticeship: Lave & Wenger 1991, and Smith 1776 on the long
 * apprenticeships of the trades), and a man long away from it loses some (skill decay with the interval of not using it: Arthur, Bennett,
 * Stanush & McNelly 1998, Human Performance 11) but never all of it, because relearning is faster than learning (Ebbinghaus 1885, savings).
 *
 * Design choices, not measured results (starting values to test): an apprentice learns 1.6 times as fast; the climb slows as
 * (1 - skill)^0.7; a man away from his trade fades 0.10 of his skill per idle year, in proportion to months idle; what has been
 * learned never fades below 40% of the peak he reached; a man past forty-five learns 0.3 as fast (the Life rule, kept).
 */
export interface CraftState { skill: number; peak: number }
export const APPRENTICE_FACTOR = 1.6;
export const CLIMB_SLOWING = 0.7;
export const FADE_PER_IDLE_YEAR = 0.10;
export const FADE_FLOOR = 0.4;

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

export function craftYear(s: CraftState, learns: number, age: number, monthsIn: number, apprenticed: boolean): CraftState {
  const monthsIdle = Math.max(0, 12 - monthsIn);
  let skill = s.skill;
  const rate = learns * (age < 45 ? 1 : 0.3) * (apprenticed ? APPRENTICE_FACTOR : 1) * (monthsIn / 12);
  skill += rate * Math.pow(1 - skill, CLIMB_SLOWING);
  const peak = Math.max(s.peak, skill);
  if (monthsIdle > 0) skill = Math.max(skill - FADE_PER_IDLE_YEAR * (monthsIdle / 12) * skill, peak * FADE_FLOOR);
  return { skill: clamp01(skill), peak: clamp01(peak) };
}
