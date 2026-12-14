/**
 * EconomyConfig.ts - every hand-chosen number of the kingdom economy, in one place. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/params.py (Python reference, release 93b32bad). Field names, values and
 * notes are the reference's; nothing here was changed to make a run come out differently. Each number is marked
 * "declared" (a definition fixed before any run: the class bands) or "authored" (a rate or elasticity chosen by hand).
 * Nothing in this file is measured from the world, and no number was moved to reach a target class split.
 *
 * Design choice, not a measured result: the values are the reference layer's. They were not re-derived here.
 */

/**
 * The world's brakes are here, and they are OFF by default. `limits_enabled: false` and `population_ceiling: 0` are the
 * reference's own defaults, and with them the engine does exactly what it did before they existed: the validated run
 * reproduces to the last digit (tests/noor-brain-economy-brakes-test.ts proves it against a stored run). Switch them on
 * and the world pushes back: hunger kills, crowding kills, continuously cropped land tires and rested land recovers, and
 * know-how slows as it approaches what this world can do. Every one of those numbers is authored - chosen by hand, not
 * measured - and the notes below say so.
 *
 * The emergence module's floors are authored the same way. See EconomyEmergence.ts, where they are marked again at the
 * point of use, because a floor that reads like a finding is the easiest kind of number to mistake for one.
 */

export interface EconomyConfig {
  // ---- run control
  seed: number;
  n_founders: number;
  target_pop: number;
  max_years: number;
  // ---- money and the essentials basket
  basket_food_share: number;
  basket_other_share: number;
  food_per_ae: number;
  // ---- class bands (declared before any run, never tuned)
  poor_below: number;
  ordinary_below: number;
  middle_below: number;
  // ---- equivalence scale
  eq_adult: number;
  eq_extra_adult: number;
  eq_child: number;
  // ---- people
  adult_age: number;
  max_age: number;
  founder_ability: number;
  founder_thrift: number;
  founder_risk: number;
  founder_industry: number;
  founder_cash: number;
  founder_land: number;
  sd_log_ability: number;
  sd_log_thrift: number;
  sd_log_risk: number;
  sd_log_industry: number;
  inherit_trait: number;
  // ---- demography
  base_mortality: number;
  mortality_age_slope: number;
  infant_mortality: number;
  fertility_base: number;
  fertility_income_elasticity: number;
  fertility_skill_elasticity: number;
  marriage_rate: number;
  marriage_age_min: number;
  marriage_age_max: number;
  // ---- farms
  farm_tech: number;
  farm_scale: number;
  arable_total: number;
  farm_land_elast: number;
  farm_labor_elast: number;
  farm_labor_per_land: number;
  land_price_years: number;
  // ---- firms
  firm_entry_cost: number;
  firm_alpha: number;
  firm_labor_per_capital: number;
  firm_min_capital: number;
  reinvest_share: number;
  firm_exit_loss_years: number;
  firm_salvage: number;
  max_entry_share: number;
  // ---- prices and wages
  price_adjust: number;
  wage_adjust: number;
  wage_floor_baskets: number;
  /** true: a year with no demand leaves the town wage where it is. false: the reference's arithmetic, which zeroes it. */
  wage_zero_demand_guard: boolean;
  food_price_init: number;
  // ---- technology
  tech_base_growth: number;
  tech_urban_effect: number;
  tech_skill_effect: number;
  tech_capital_effect: number;
  // ---- state
  tax_rate: number;
  tax_threshold: number;
  relief_per_poor_ae: number;
  relief_enabled: boolean;
  relief_treasury_share: number;
  crown_share: number;
  // ---- shocks
  illness_prob: number;
  illness_cost: number;
  illness_health_loss: number;
  harvest_fail_prob: number;
  harvest_fail_loss: number;
  fire_prob: number;
  fire_loss_share: number;
  trade_loss_prob: number;
  trade_loss_share: number;
  epidemic_prob: number;
  epidemic_mortality: number;
  // ---- the world's own brakes, behind limits_enabled (off by default)
  limits_enabled: boolean;
  tech_frontier: number;
  soil_depletion: number;
  soil_recovery: number;
  famine_mortality: number;
  famine_kill: number;
  crowding_mortality: number;
  population_ceiling: number;
  // ---- behaviour
  save_share_low: number;
  save_share_high: number;
  save_income_scale: number;
  entry_min_saving: number;
  migrate_pull: number;
  schooling_cost: number;
  schooling_gain: number;
  home_learning: number;
  school_min_ratio: number;
  // ---- accounting
  record_every: number;
  verbose: boolean;
}

/** params.py Config(): the reference's defaults, unchanged. */
export const DEFAULT_CONFIG: Readonly<EconomyConfig> = Object.freeze({
  seed: 20261205,
  n_founders: 3,
  target_pop: 100000,
  max_years: 420,

  basket_food_share: 0.65,
  basket_other_share: 0.35,
  food_per_ae: 0.65,

  poor_below: 1.0,
  ordinary_below: 2.0,
  middle_below: 4.5,

  eq_adult: 1.0,
  eq_extra_adult: 0.4,
  eq_child: 0.3,

  adult_age: 16,
  max_age: 95,
  founder_ability: 1.0,
  founder_thrift: 0.12,
  founder_risk: 0.35,
  founder_industry: 1.0,
  founder_cash: 6.0,
  founder_land: 3.0,

  sd_log_ability: 0.22,
  sd_log_thrift: 0.35,
  sd_log_risk: 0.4,
  sd_log_industry: 0.18,
  inherit_trait: 0.55,

  base_mortality: 0.014,
  mortality_age_slope: 0.00075,
  infant_mortality: 0.15,
  fertility_base: 0.45,
  fertility_income_elasticity: -0.28,
  fertility_skill_elasticity: -0.18,
  marriage_rate: 0.55,
  marriage_age_min: 16,
  marriage_age_max: 42,

  farm_tech: 1.0,
  farm_scale: 1.05,
  arable_total: 140000.0,
  farm_land_elast: 0.4,
  farm_labor_elast: 0.6,
  farm_labor_per_land: 1.1,
  land_price_years: 9.0,

  firm_entry_cost: 4.0,
  firm_alpha: 0.34,
  firm_labor_per_capital: 0.3,
  firm_min_capital: 1.0,
  reinvest_share: 0.55,
  firm_exit_loss_years: 2.0,
  firm_salvage: 0.5,
  max_entry_share: 0.05,

  price_adjust: 0.35,
  wage_adjust: 0.25,
  wage_floor_baskets: 0.35,
  wage_zero_demand_guard: true,
  food_price_init: 1.0,

  tech_base_growth: 0.0016,
  tech_urban_effect: 0.016,
  tech_skill_effect: 0.01,
  tech_capital_effect: 0.006,

  tax_rate: 0.06,
  tax_threshold: 2.0,
  relief_per_poor_ae: 0.25,
  relief_enabled: true,
  relief_treasury_share: 0.35,
  crown_share: 0.25,

  illness_prob: 0.055,
  illness_cost: 1.6,
  illness_health_loss: 0.25,
  harvest_fail_prob: 0.1,
  harvest_fail_loss: 0.55,
  fire_prob: 0.012,
  fire_loss_share: 0.45,
  trade_loss_prob: 0.06,
  trade_loss_share: 0.35,
  epidemic_prob: 0.004,
  epidemic_mortality: 0.06,

  limits_enabled: false,
  tech_frontier: 12.0,
  soil_depletion: 0.012,
  soil_recovery: 0.004,
  famine_mortality: 2.0,
  famine_kill: 0.55,
  crowding_mortality: 0.60,
  population_ceiling: 0,

  save_share_low: 0.04,
  save_share_high: 0.42,
  save_income_scale: 4.0,
  entry_min_saving: 3.0,
  migrate_pull: 1.35,
  schooling_cost: 0.08,
  schooling_gain: 0.055,
  home_learning: 0.015,
  school_min_ratio: 1.6,

  record_every: 1,
  verbose: false,
});

/** params.py NOTES, unchanged: what each hand-chosen number is for. */
export const CONFIG_NOTES: Readonly<Record<string, string>> = Object.freeze({
  poor_below: 'declared band: below one essentials basket a household cannot reliably eat',
  ordinary_below: 'declared band: covers essentials with little over',
  middle_below: 'declared band: comfortable, holds some savings',
  food_per_ae: 'authored: 0.65 baskets of food per adult-equivalent per year',
  basket_food_share: 'authored: essentials are 65% food and 35% other by cost',
  basket_other_share: 'authored: see above',
  fertility_base: 'authored: tuned only so the kingdom reaches 100k inside a plausible span',
  base_mortality: 'authored: adult mortality before age and health effects',
  infant_mortality: 'authored: extra risk in the first years of life',
  marriage_rate: 'authored: share of possible pairs that marry in a year',
  farm_scale: 'authored: level of farm output per holding',
  farm_land_elast: 'authored: 0.40 land share in farm output',
  farm_labor_elast: 'authored: 0.60 labour share in farm output',
  farm_labor_per_land: 'authored: adults a hectare can carry',
  arable_total: "authored: the kingdom's total ground",
  firm_alpha: 'authored: 0.34 capital share in workshop output',
  firm_labor_per_capital: 'authored: workers one unit of workshop capital employs',
  reinvest_share: 'authored: share of profit put back into the workshop',
  tax_rate: "authored: the crown's rate above the threshold",
  tax_threshold: 'authored: income above this many baskets is taxed',
  relief_per_poor_ae: 'authored: base relief per poor adult-equivalent',
  relief_treasury_share: 'authored: share of the crown purse spent on the poor each year',
  illness_prob: 'authored: yearly chance of a costly illness',
  harvest_fail_prob: 'authored: yearly chance a harvest fails',
  fire_prob: 'authored: yearly chance a workshop burns',
  trade_loss_prob: 'authored: yearly chance a trading venture is lost',
  epidemic_prob: 'authored: yearly chance of an epidemic year',
  save_share_low: 'authored: saving out of income above essentials, at low income',
  save_share_high: 'authored: saving out of income above essentials, at high income',
  schooling_cost: 'authored: cost of a year of schooling per child',
  schooling_gain: 'authored: skill gained in a schooled year',
  home_learning: 'authored: skill gained in a year without school',
  entry_min_saving: 'authored: savings a man needs before he tries his own trade',
  migrate_pull: 'authored: how much better the town must pay before a family moves',
  price_adjust: 'authored: how fast the food price answers a shortage',
  wage_adjust: 'authored: how fast the wage answers a labour shortage',
  wage_zero_demand_guard: 'the one deliberate deviation from the reference: the reference multiplies the wage by a zero demand and never recovers, this leaves it where it is',
  tech_base_growth: 'authored: base yearly gain in know-how',
  tech_urban_effect: 'authored: extra know-how from living close together',
  tech_skill_effect: 'authored: extra know-how from a learned population',
  tech_capital_effect: 'authored: extra know-how from capital per head',
  population_ceiling: 'authored: a stand-in for the famine and epidemic the model does not model',
  limits_enabled: 'switch: off keeps the validated 100,000-person run reproducible',
  tech_frontier: 'authored: the frontier of what this world can do',
  soil_depletion: 'authored: how fast continuous cropping tires land',
  soil_recovery: 'authored: how fast rested land recovers',
  famine_mortality: 'authored: what hunger did to the death rate before the reference changed the rule; kept, not read',
  famine_kill: 'authored: starvation deaths when a household cannot buy a basket at all',
  crowding_mortality: 'authored: what crowding does to the death rate',
});

export interface AuthoredNumber { value: number | boolean; source: 'declared' | 'authored'; note: string }

/**
 * params.AUTHORED: every field, marked. `source` is "declared" only for the three class bands (a definition fixed
 * before any run); everything else is "authored" - chosen by hand, not measured.
 */
export const AUTHORED: Readonly<Record<string, AuthoredNumber>> = Object.freeze(
  Object.fromEntries(Object.entries(DEFAULT_CONFIG).map(([name, value]) => [name, {
    value,
    source: (name.endsWith('_below') ? 'declared' : 'authored') as 'declared' | 'authored',
    note: CONFIG_NOTES[name] ?? 'authored: chosen by hand, not measured',
  }])),
);

/** params.authored_report(): every hand-chosen number with its note, for a reviewer to check. */
export function authoredReport(): string {
  const rows = ['field                      value       source    note'];
  for (const [k, v] of Object.entries(AUTHORED)) {
    rows.push(`${k.padEnd(26)} ${String(v.value).padStart(10)}  ${v.source.padEnd(8)}  ${v.note}`);
  }
  return rows.join('\n');
}

/** A config from the defaults with a few fields changed, the way the reference takes **overrides. */
export function makeConfig(overrides: Partial<EconomyConfig> = {}): EconomyConfig {
  return { ...DEFAULT_CONFIG, ...overrides };
}
