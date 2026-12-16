/**
 * EconomyPoliticsFeedback.ts - what a crown's standing does to the terms people decide under. NEW FILE.
 *
 * THE LINE THIS FILE MUST NOT CROSS. Politics does not subtract from the harvest, set a price, or move a wage. It changes
 * the terms a man weighs before he acts: how dear it is to open a shop, how much of a profit a firm puts back, how much of
 * his income a household keeps back from spending, and how hard the pull is to leave. The firm layer and the household
 * layer then do what they always did, with worse or better terms. That is the review's own instruction, and it is the only
 * way a political fact can be honest in an economy that is supposed to be arithmetic.
 *
 * WHERE THE NUMBERS COME FROM. Every weight is `POLITICS` in EconomyPolitics.ts - the declared design choices - and the
 * memory of what the crown did comes from that module's own record, fading by half every `memory_halflife` years. Nothing
 * new is authored here; this file only reads what is already declared and turns it into terms.
 */
import { POLITICS, remember, type PoliticalEvent, type PoliticsYear } from './EconomyPolitics';

/**
 * A SCAR IS NOT A MEMORY. A grievance asked as a weight fades: thirty years and half of it is gone, a century and it is
 * nothing, and that is right - nobody carries a grudge four hundred years. But a crown that seizes a family's ground does
 * not leave that family merely angry; it leaves it behaving differently for good. It holds its wealth where the crown
 * cannot see it, it puts less into a business it may lose, and it stops marrying into the crown's household. That is a
 * changed condition, not a weight, and it does not decay.
 *
 * The three numbers below are authored design choices, declared once, and each is a term on the same four levers the
 * feedback already moves. They are not findings about any real kingdom.
 */
export const SCAR = {
  /** how many seizures' worth of scar the terms will carry; past this, more seizures change nothing */
  cap: 2,
  /** a scar makes founding dearer by this much per unit of scar */
  entry_cost: 0.35,
  /** and puts a floor under how little a scarred household will put into a business, per unit */
  reinvest_cut: 0.25,
  /** and a ceiling under what it will keep back from its income, per unit */
  save_cut: 0.15,
  note: 'authored: a seizure leaves a permanent condition, not a fading weight. Declared here so a later run can be checked against it',
} as const;

/** Record a seizure of property: the one kind of grievance that leaves a scar as well as a memory. */
export function recordSeizure(record: PoliticalEvent[], year: number, weight = 1): PoliticalEvent[] {
  return record.concat([{ year, kind: 'property', target: 'a household', weight }]);
}

/** What the crown's seizures have permanently done to the terms: no decay, capped. */
export function propertyScarOf(record: PoliticalEvent[]): number {
  let scar = 0;
  for (const e of record) if (e.kind === 'property') scar += e.weight;
  return Math.min(SCAR.cap, scar);
}

export interface InvestmentTerms {
  /** a multiplier on the cost of founding a firm */
  entryCostScale: number;
  /** a multiplier on the share of profit a firm puts back */
  reinvestScale: number;
  /** a multiplier on what a household keeps back from its income */
  saveScale: number;
  /** a multiplier on the pull to leave the kingdom */
  flightPull: number;
  /** what the record still says the crown did to property, decayed: the memory */
  breach: number;
  /** what the seizures have permanently done to the terms: the scar, which does not decay */
  scar: number;
  because: string;
}

const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

/**
 * The terms a year's politics hands the economy. A crown the people do not accept and the powerful do not trust makes
 * property dearer to hold and founding dearer to attempt; a crown that has taken property and is still remembered makes it
 * dearer still. Nothing here can be negative: the worst a crown can do is make a man hesitate.
 */
export function investmentTermsOf(year: PoliticsYear, record: PoliticalEvent[]): InvestmentTerms {
  const breach = remember(record, year.year, 'property');
  const scar = propertyScarOf(record);
  const unsettled = Math.max(0, 1 - year.legitimacy);
  const distrusted = Math.max(0, 1 - year.elite);
  const entryCostScale = 1 + POLITICS.legitimacy_property * unsettled + POLITICS.elite_property_gain * distrusted
    + breach + SCAR.entry_cost * scar;
  const reinvestScale = clamp(0.55 + 0.45 * year.elite - 0.30 * breach - SCAR.reinvest_cut * scar, 0.2, 1.2);
  const saveScale = clamp(0.60 + 0.40 * year.legitimacy - SCAR.save_cut * scar, 0.2, 1.2);
  const flightPull = 1 + POLITICS.legitimacy_pull * unsettled + POLITICS.elite_pull * distrusted
    + POLITICS.landless_flight * year.currents.landless;
  return {
    entryCostScale, reinvestScale, saveScale, flightPull, breach, scar,
    because: `legitimacy ${year.legitimacy.toFixed(2)}, elite ${year.elite.toFixed(2)}, property breach still remembered ${breach.toFixed(3)}, permanent scar ${scar.toFixed(2)}`,
  };
}

/** The economy configuration under those terms. Only the four terms move; every other number is the caller's. */
export function configUnderTerms<T extends Record<string, any>>(cfg: T, terms: InvestmentTerms): T {
  return {
    ...cfg,
    firm_entry_cost: cfg.firm_entry_cost * terms.entryCostScale,
    reinvest_share: cfg.reinvest_share * terms.reinvestScale,
    save_share_low: cfg.save_share_low * terms.saveScale,
    save_share_high: cfg.save_share_high * terms.saveScale,
    migrate_pull: cfg.migrate_pull * terms.flightPull,
  };
}

/** How far into the future one grievance still moves a decision, in years, at the declared half-life. */
export function reachOfAGrievance(weight = 1, floor = 0.05, halfLife: number = POLITICS.memory_halflife): number {
  return halfLife * Math.log2(weight / floor);
}
