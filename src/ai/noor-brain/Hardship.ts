/**
 * Bad years that come out of a man's own life and his village's ground.
 *
 * NEW FILE. This is the missing source that makes failure memory and skill fading show up in a town. Nothing here is a scripted shock aimed
 * at a man. Two causes only, and both are real in a village of farmers, fishers and craftsmen:
 *  - SICKNESS, which falls on the weak and the old, and idles him for months (Grossman 1972 on health as a stock that wears with age; the
 *    curve is a design choice). Idle months are the months his skill fades (Craft.ts), and his livelihood falls with them.
 *  - THE SEASON, a bad year on the land and water. It is a fact about a village and a year, the same for every man in it who works the land
 *    or the water, so it is the one shared cause, and it is declared as such. Villages draw their seasons independently, so a bad year
 *    in one is not a bad year in all; and there is a rarer year that falls on every village at once (design choice: 3% of years).
 *    Farming households have always lived by this (Scott 1976, the moral economy of the peasant, on subsistence risk).
 * Every number is a design choice, not a measure. The draws are seeded and one per man or village per year.
 */
import { eraHash, eraRng } from './Era';
import { VILLAGES, tradeOf, type TradeId, type VillageId } from './Life';

export const EXPOSED: readonly TradeId[] = ['farm', 'orchard', 'pasture', 'fish', 'water'];
export const BAD_SEASON = 0.12; // chance a village has a bad year (CHOICE)
export const REGIONAL_YEAR = 0.03; // chance every village does (CHOICE)

export interface Season { bad: boolean; regional: boolean; factor: number }
/** one village's year. The draw belongs to the village and the year, so every man in it meets the same season. */
export function seasonOf(village: VillageId, year: number, seed: number): Season {
  const regional = eraRng(eraHash(777, seed, year))() < REGIONAL_YEAR;
  const v = VILLAGES.findIndex((x) => x.id === village);
  const r = eraRng(eraHash(v + 1, seed, 9000 + year))();
  const bad = regional || r < BAD_SEASON;
  return { bad, regional, factor: bad ? (regional || r < BAD_SEASON * 0.25 ? 0.3 : 0.55) : 1 };
}

/** months he lies ill this year: the weaker and the older, the likelier; a hard trade wears him faster */
export function sickMonthsOf(strength: number, age: number, trade: TradeId, draw1: number, draw2: number): number {
  const hard = tradeOf(trade).pay < 50 ? 1.3 : 1;
  const chance = Math.min(0.9, (0.04 + 0.25 * (1 - strength) + (age > 50 ? 0.1 : 0)) * hard);
  return draw1 < chance ? 1 + Math.floor(draw2 * 5) : 0;
}

export interface Hardship { sickMonths: number; season: Season; incomeFactor: number }
export function hardshipOf(trade: TradeId, village: VillageId, strength: number, age: number, year: number, seed: number, manId: number): Hardship {
  const season = seasonOf(village, year, seed);
  const sick = sickMonthsOf(strength, age, trade, eraRng(eraHash(manId, seed, 3000 + year))(), eraRng(eraHash(manId, seed, 4000 + year))());
  const land = EXPOSED.includes(trade) ? season.factor : 1;
  return { sickMonths: sick, season, incomeFactor: land * ((12 - sick) / 12) };
}
