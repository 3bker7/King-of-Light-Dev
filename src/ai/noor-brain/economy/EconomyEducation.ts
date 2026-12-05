/**
 * EconomyEducation.ts - the education seam. NEW FILE.
 *
 * A faithful port of `Education` in economy/kingdom_economy/society.py (release v3). What schooling does to a man, who
 * can reach it, and who pays. Every field defaults to the plain economy - the config's cost, threshold and skill gains,
 * paid by the household, open to boys and girls, no gate on any trade, no extra advantage passed to children - so a
 * neutral education reproduces the reference's numbers exactly.
 *
 * The seam is real, not a label: the reference reads every field except none, and the ported engine reads each one at
 * the same place (KingdomEconomy.demography for the school decision, firmDecisions for the trade and workshop gates,
 * the birth step for what a schooled parent passes on). `tests/noor-brain-economy-education-test.ts` measures each field
 * against the reference's own output rather than trusting this paragraph.
 *
 * Where the numbers come from: the defaults here are the reference's authored numbers, carried unchanged
 * (params.py, AUTHORED: "authored: cost of a year of schooling per child" and its neighbours). Nothing in this file is
 * a measurement of the real world.
 */

/** What a family's schooling does, who may have it, and who pays for it. society.Education. */
export interface Education {
  /** off means nobody learns in a school at all; children still learn at home */
  enabled: boolean;
  /** the first age a child may go */
  start_age: number;
  /** the last age, capped by the config's adult age as the reference caps it */
  end_age: number;
  /** coin per child-year; null takes the config's schooling cost */
  cost_per_child_year: number | null;
  /** the income bar a family must clear; null takes the config's school_min_ratio */
  min_income_ratio: number | null;
  /** skill gained in a schooled year; null takes the config's */
  skill_gain_schooled: number | null;
  /** skill gained in a year without school; null takes the config's */
  skill_gain_home: number | null;
  /** who pays the fee: the family, the crown, or both */
  paid_by: 'household' | 'shared' | 'crown';
  /** of the fee, the share the crown pays when the two share it */
  crown_share: number;
  /** false: only boys are sent */
  girls_allowed: boolean;
  /** school years a man needs before he can enter trade at all; 0 means no gate */
  trade_requires_years: number;
  /** school years a man needs before he can open a workshop; 0 means no gate */
  workshop_requires_years: number;
  /** ability a schooled year adds, on top of skill */
  ability_gain: number;
  /** what a schooled parent passes to a child, as a share of the parents' school years over sixteen */
  inherit_bonus: number;
}

/** Education(): the plain economy. Every field neutral, so the reference's numbers come out unchanged. */
export function neutralEducation(): Education {
  return {
    enabled: true,
    start_age: 6,
    end_age: 16,
    cost_per_child_year: null,
    min_income_ratio: null,
    skill_gain_schooled: null,
    skill_gain_home: null,
    paid_by: 'household',
    crown_share: 0.0,
    girls_allowed: true,
    trade_requires_years: 0.0,
    workshop_requires_years: 0.0,
    ability_gain: 0.0,
    inherit_bonus: 0.0,
  };
}

/** Education.cost(cfg) */
export function educationCost(e: Education, cfg: { schooling_cost: number }): number {
  return e.cost_per_child_year === null ? cfg.schooling_cost : e.cost_per_child_year;
}

/** Education.threshold(cfg) */
export function educationThreshold(e: Education, cfg: { school_min_ratio: number }): number {
  return e.min_income_ratio === null ? cfg.school_min_ratio : e.min_income_ratio;
}

/** Education.gain(cfg) */
export function educationGain(e: Education, cfg: { schooling_gain: number }): number {
  return e.skill_gain_schooled === null ? cfg.schooling_gain : e.skill_gain_schooled;
}

/** Education.home(cfg) */
export function educationHome(e: Education, cfg: { home_learning: number }): number {
  return e.skill_gain_home === null ? cfg.home_learning : e.skill_gain_home;
}

/** How a fee is split between the family and the crown, exactly as the reference splits it. */
export function educationFees(e: Education, cfg: { schooling_cost: number }, basket: number): { household: number; crown: number } {
  const unit = educationCost(e, cfg) * basket;
  if (e.paid_by === 'crown') return { household: 0.0, crown: unit };
  if (e.paid_by === 'shared') return { household: unit * (1.0 - e.crown_share), crown: unit * e.crown_share };
  return { household: unit, crown: 0.0 };
}
