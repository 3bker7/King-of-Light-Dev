/**
 * HOUSING THAT FOLLOWS PEOPLE, RATHER THAN PEOPLE FOLLOWING HOUSING.
 *
 * Today the player builds every dwelling by hand, so the number of roofs is a decision made outside the simulation and
 * population can only ever be as large as the last building spree allowed. This module gives the kingdom its own supply
 * answer: when occupancy stays high, dwellings are built - if the land, the materials, the hands and the money are there.
 *
 * THE BANDS ARE A FORECAST, NOT A THERMOSTAT. One crowded year is not a reason to build; sustained pressure is. The
 * module therefore answers with a number of dwellings to start this year, and the caller carries the pressure forward.
 * A kingdom that builds because a single year was crowded ends up with empty houses in the next one.
 *
 * BUILDING IS PAID FOR. A dwelling costs materials, hands and coin, and the coin comes from the treasury or from private
 * builders who expect a return. Nothing here creates a house out of nothing, and a kingdom with no money builds nothing
 * however crowded it is - that is the shortage being real, not a defect.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the bands, the reserve and the cost are authored and must be swept.
 */

export interface HousingState {
  population: number;
  /** Dwellings standing, each holding `peoplePerDwelling`. */
  dwellings: number;
  peoplePerDwelling: number;
  /** Ground that can still be built on. */
  freeLand: number;
  /** Ground one dwelling takes. */
  landPerDwelling: number;
  /** Building material in store, and what one dwelling needs. */
  materials: number;
  materialPerDwelling: number;
  /** Hands free to build, and how many one dwelling takes for a year. */
  freeHands: number;
  handsPerDwelling: number;
  /** Coin available for building this year (treasury plus what private builders will put in). */
  coin: number;
  coinPerDwelling: number;
}

export interface HousingOptions {
  /** Occupancy below this builds nothing: the kingdom is not short of roofs. */
  idleBelow: number;
  /** Occupancy from which the kingdom starts building. */
  buildFrom: number;
  /** Occupancy that makes housing the first call on the kingdom's resources. */
  priorityFrom: number;
  /** Dwellings kept empty as a reserve, so a household can always form. */
  reserveDwellings: number;
}

export const HOUSING: HousingOptions = {
  idleBelow: 0.7,
  buildFrom: 0.85,
  priorityFrom: 0.95,
  reserveDwellings: 1,
};

export interface HousingPlan {
  occupancy: number;
  /** Dwellings to start this year. */
  toBuild: number;
  /** What stopped more being built, in words; empty when nothing did. */
  limitedBy: string;
  because: string;
}

export function occupancyOf(s: HousingState): number {
  const capacity = s.dwellings * s.peoplePerDwelling;
  if (capacity <= 0) return s.population > 0 ? 1 : 0;
  return s.population / capacity;
}

export function planHousing(s: HousingState, o: HousingOptions = HOUSING): HousingPlan {
  const occupancy = occupancyOf(s);
  if (occupancy < o.buildFrom) {
    return {
      occupancy,
      toBuild: 0,
      limitedBy: '',
      because: `occupancy ${occupancy.toFixed(2)} is below the ${o.buildFrom} at which the kingdom builds`,
    };
  }

  // How many dwellings would bring occupancy back to the build threshold, plus the reserve.
  const wanted = Math.max(
    0,
    Math.ceil(s.population / (s.peoplePerDwelling * o.buildFrom)) - s.dwellings + o.reserveDwellings,
  );
  if (wanted <= 0) return { occupancy, toBuild: 0, limitedBy: '', because: 'no shortage to answer' };

  const byLand = Math.floor(s.freeLand / (s.landPerDwelling || 1));
  const byMaterials = Math.floor(s.materials / (s.materialPerDwelling || 1));
  const byHands = Math.floor(s.freeHands / (s.handsPerDwelling || 1));
  const byCoin = Math.floor(s.coin / (s.coinPerDwelling || 1));

  const limits: { name: string; value: number }[] = [
    { name: 'land', value: byLand },
    { name: 'materials', value: byMaterials },
    { name: 'hands', value: byHands },
    { name: 'coin', value: byCoin },
  ];
  const binding = limits.reduce((a, b) => (b.value < a.value ? b : a));
  const toBuild = Math.max(0, Math.min(wanted, binding.value));

  const priority = occupancy >= o.priorityFrom;
  return {
    occupancy,
    toBuild,
    limitedBy: toBuild < wanted ? binding.name : '',
    because:
      `occupancy ${occupancy.toFixed(2)}${priority ? ' (priority)' : ''}, ${wanted} dwellings wanted, ` +
      `${toBuild} can be built; the limit is ${binding.name} at ${binding.value}`,
  };
}
