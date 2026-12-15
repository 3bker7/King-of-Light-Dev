/**
 * BIRTHS PER PERSON, NOT A FIXED NUMBER PER DAY.
 *
 * The game's daily counter adds a fixed step of people and stops when the paid seats are full; every construction we
 * measured settled between about fourteen and fifty-five people because of it. This module replaces the fixed step with
 * a rate that belongs to each eligible person and is shaped by the household the child would be born into, so a kingdom
 * with room and food grows faster the larger it gets, and a kingdom without either does not grow at all.
 *
 * THE RULE
 *
 *   births in a year = sum over eligible persons of  F0 x W x S x C x A
 *
 *   W  wealth            the household's net assets against a year of its own keep (bounded 0..1.2)
 *   S  subsistence       food security: what the household can actually eat, not what it can buy (0..1.2)
 *   C  capacity          room for one more dependent: roof, reserve, and the household's own burden (0..1.2)
 *   A  age eligibility   a bell over the reproductive years, zero outside them
 *
 * Every multiplier is clipped, so no single good year can produce a wave, and no household is ever forbidden outright by
 * the rate itself. Whether a birth actually happens is a second decision, in EconomyBirthAuthorisation, where the
 * kingdom's food, housing, services and future work are asked; this module only says how likely a birth would be.
 *
 * DETERMINISM. A birth event is not a coin flipped in loop order. Each eligible person gets a stable uniform number
 * derived from the kingdom, the person, the year and the event kind, so two runs of the same seed produce the same
 * demographic history, and a kingdom cannot receive a synchronised wave of children because a loop happened to run in a
 * different order.
 *
 * PARAMETERS ARE AUTHORED, NOT MEASURED. F0 is the one number the whole demographic curve hangs on. It is set here so
 * that a household in ordinary circumstances produces the crude birth rate a pre-industrial kingdom actually shows -
 * roughly 35 to 45 births a year per thousand people - and it must be swept, with the resulting rate reported, before
 * anyone treats it as settled.
 */

export interface FertilityHousehold {
  householdId: number;
  /** The people in it who could have a child this year, with their own ids. */
  eligible: { personId: number; ageYears: number }[];
  /** Net assets: coin, land and tools the household could sell, less what it owes. */
  netAssets: number;
  /** A year of the household's own keep at its current size. */
  annualKeep: number;
  /** What the household can actually eat this year, 0 (nothing) to 1 (enough for everyone in it). */
  foodSecurity: number;
  /** Rooms free in the dwelling, 0 (full) upward. */
  freeRooms: number;
  /** Months of keep held in reserve. */
  reserveMonths: number;
  /** Dependants per working adult: how heavy the household already is. */
  dependencyRatio: number;
}

export interface FertilityOptions {
  /** Baseline annual probability for one eligible person in ordinary circumstances. Authored, to be swept. */
  baseline: number;
  /** The youngest and oldest age at which a person can have a child. */
  ageFrom: number;
  ageTo: number;
  /** The age at which the age multiplier peaks. */
  agePeak: number;
  /** Upper bound on every multiplier. */
  multiplierCeiling: number;
}

export const FERTILITY: FertilityOptions = {
  baseline: 0.18,
  ageFrom: 16,
  ageTo: 45,
  agePeak: 27,
  multiplierCeiling: 1.2,
};

const clip01 = (x: number, hi: number): number => (Number.isFinite(x) ? Math.max(0, Math.min(hi, x)) : 0);

/** Wealth: a household with a year of its own keep behind it is at 1, twice that is at the ceiling, nothing is at 0. */
export function wealthMultiplier(h: FertilityHousehold, o: FertilityOptions = FERTILITY): number {
  if (h.annualKeep <= 0) return 0;
  return clip01(h.netAssets / h.annualKeep, o.multiplierCeiling);
}

/** Subsistence: food is not bought with coin here; it is what the household can eat. */
export function subsistenceMultiplier(h: FertilityHousehold, o: FertilityOptions = FERTILITY): number {
  return clip01(h.foodSecurity, o.multiplierCeiling);
}

/**
 * Capacity: a free room, a reserve of months, and a household that is not already carrying more dependants than it has
 * hands. Each of the three can hold the multiplier down on its own, which is the point: a rich household with no room
 * does not grow.
 */
export function capacityMultiplier(h: FertilityHousehold, o: FertilityOptions = FERTILITY): number {
  const room = h.freeRooms >= 1 ? 1 : 0;
  const reserve = clip01(h.reserveMonths / 6, 1);
  // Two dependants per working adult is an ordinary household in this world, not a reason to stop; the multiplier only
  // starts to fall past that, and reaches zero at six dependants to one pair of hands. The first version of this curve
  // zeroed every household with more than one and a half dependants per worker, which is nearly every family - it made
  // the rule refuse every birth in the model's own kingdom, and the cause was the curve, not the households.
  const burden = clip01(1 - (h.dependencyRatio - 2) / 4, 1);
  return clip01(Math.min(room, reserve, burden) * o.multiplierCeiling, o.multiplierCeiling);
}

/** Age: a bell over the reproductive years, zero outside them. */
export function ageMultiplier(ageYears: number, o: FertilityOptions = FERTILITY): number {
  if (ageYears < o.ageFrom || ageYears > o.ageTo) return 0;
  const half = (o.ageTo - o.ageFrom) / 2;
  const centre = o.agePeak;
  const z = (ageYears - centre) / half;
  return clip01(Math.exp(-z * z), 1);
}

/** The probability that one eligible person has a child this year. */
export function fertilityProbability(h: FertilityHousehold, ageYears: number, o: FertilityOptions = FERTILITY): number {
  const p = o.baseline * wealthMultiplier(h, o) * subsistenceMultiplier(h, o) * capacityMultiplier(h, o) * ageMultiplier(ageYears, o);
  return clip01(p, 1);
}

/** A stable number in [0,1) for one person, one year, one event kind. FNV-1a over the key, then the top bits. */
export function eventKey(kingdomId: string, personId: number, year: number, kind: string): number {
  const s = `${kingdomId}|${personId}|${year}|${kind}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash / 0x100000000;
}

export interface BirthEvent {
  personId: number;
  householdId: number;
  probability: number;
  /** Why the rate came out where it did: the multipliers, in the model's own words. */
  because: string;
}

/** Every eligible person whose stable number fell under their own probability, this year. */
export function drawBirths(
  kingdomId: string,
  year: number,
  households: FertilityHousehold[],
  o: FertilityOptions = FERTILITY,
): BirthEvent[] {
  const out: BirthEvent[] = [];
  for (const h of households) {
    for (const person of h.eligible) {
      const p = fertilityProbability(h, person.ageYears, o);
      if (p <= 0) continue;
      if (eventKey(kingdomId, person.personId, year, 'birth') < p) {
        out.push({
          personId: person.personId,
          householdId: h.householdId,
          probability: p,
          because:
            `wealth ${wealthMultiplier(h, o).toFixed(2)} x subsistence ${subsistenceMultiplier(h, o).toFixed(2)} ` +
            `x capacity ${capacityMultiplier(h, o).toFixed(2)} x age ${ageMultiplier(person.ageYears, o).toFixed(2)} ` +
            `x baseline ${o.baseline}`,
        });
      }
    }
  }
  return out;
}

/** Births a year per thousand people, the figure a real record would show, so the model can be compared with one. */
export function crudeBirthRate(births: number, population: number): number {
  if (population <= 0) return 0;
  return (births / population) * 1000;
}
