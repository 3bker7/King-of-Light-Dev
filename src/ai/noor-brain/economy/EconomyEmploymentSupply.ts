/**
 * WORK THAT IS WORTH DOING, NOT SEATS THAT ABSORB PEOPLE.
 *
 * The old growth rule demanded a vacant paid seat before a child could be born, and the seat became the kingdom's real
 * ceiling. The opposite mistake is just as bad: inventing a job for every unemployed hand, which produces firms that
 * exist only to pay wages and a crown payroll that grows until the treasury cannot carry it.
 *
 * So work is created only when it is economically justified, by three routes, each measured apart:
 *
 *   PRIVATE   a firm opens when expected revenue beats its costs, and it closes when it does not.
 *   CROWN     the crown employs for services private firms will not supply - water, roads, upkeep, schooling - and only
 *             up to a share of the treasury it can actually afford.
 *   LAND      agricultural work follows the ground, the water and the yield, not the number of hands available.
 *
 * The module answers with how many paid places this year's economy can honestly carry, and names which route limited it.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the crown's share and the firm's margin are authored and must be swept.
 */

export interface EmploymentState {
  /** Adults looking for work. */
  workingAge: number;
  /** Paid places standing open now. */
  openJobs: number;
  /** What a private firm expects to take in a year, and what it must pay to open. */
  expectedRevenuePerFirm: number;
  costPerFirm: number;
  /** Capital standing available to founders, and the entry cost of one firm. */
  capital: number;
  entryCost: number;
  /** Places one firm carries. */
  placesPerFirm: number;
  /** Crown services the kingdom needs and private firms will not supply. */
  neededPublicPlaces: number;
  /** What one public place costs a year, and what the treasury can spend on it. */
  publicCostPerPlace: number;
  treasuryForPublicWork: number;
  /** Ground, water and yield: how many hands the land can carry productively. */
  landPlaces: number;
}

export interface EmploymentOptions {
  /** A firm opens only if its expected revenue clears its cost by this margin. */
  firmMargin: number;
  /** The share of the treasury the crown may spend on public work in a year. */
  crownShareOfTreasury: number;
}

export const EMPLOYMENT: EmploymentOptions = { firmMargin: 0.05, crownShareOfTreasury: 0.1 };

export interface EmploymentPlan {
  privatePlaces: number;
  publicPlaces: number;
  landPlaces: number;
  total: number;
  /** Paid places per adult of working age. */
  coverage: number;
  limitedBy: string;
  because: string;
}

export function planEmployment(s: EmploymentState, o: EmploymentOptions = EMPLOYMENT): EmploymentPlan {
  const firmsWorthOpening =
    s.expectedRevenuePerFirm > 0 && s.expectedRevenuePerFirm >= s.costPerFirm * (1 + o.firmMargin)
      ? Math.floor(s.capital / (s.entryCost || 1))
      : 0;
  const privatePlaces = Math.max(0, firmsWorthOpening * s.placesPerFirm);

  const affordablePublic = Math.floor(
    Math.min(s.treasuryForPublicWork * o.crownShareOfTreasury, s.neededPublicPlaces * s.publicCostPerPlace) /
      (s.publicCostPerPlace || 1),
  );
  const publicPlaces = Math.max(0, Math.min(s.neededPublicPlaces, affordablePublic));

  const landPlaces = Math.max(0, s.landPlaces);

  const total = s.openJobs + privatePlaces + publicPlaces + landPlaces;
  const coverage = s.workingAge > 0 ? total / s.workingAge : 1;

  const parts: { name: string; value: number }[] = [
    { name: 'private firms worth opening', value: privatePlaces },
    { name: 'crown services the treasury can carry', value: publicPlaces },
    { name: 'work the land can carry', value: landPlaces },
  ];
  const smallest = parts.reduce((a, b) => (b.value < a.value ? b : a));

  return {
    privatePlaces,
    publicPlaces,
    landPlaces,
    total,
    coverage,
    limitedBy: total < s.workingAge ? smallest.name : '',
    because:
      `${privatePlaces} private, ${publicPlaces} public, ${landPlaces} on the land, against ${s.workingAge} adults ` +
      `= ${coverage.toFixed(2)} places per adult` +
      (total < s.workingAge ? `; the smallest contribution is ${smallest.name}` : ''),
  };
}
