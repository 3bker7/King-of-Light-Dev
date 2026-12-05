// firm_params.py, ported: every number the firm layer adds, with its source.
//
// source:
//   'research'  a figure from the distilled research (ChatGPT's, tagged E/C/J by it, NOT source-checked by us)
//   'derived'   computed from a research figure, with the arithmetic in the note
//   'engine'    read from the kingdom layer's own Config at run time (not set here)
//   'authored'  chosen by hand. `test` names the simulation that would settle it. Where a number is authored it is
//               printed as authored in every report that shows it.
//
// Nothing in this file is measured. It is the list of what was chosen, so that a reader can see the choices in one
// place instead of finding them scattered through the firm layer.

/** Where a number in this layer comes from. */
export type FirmSource = 'research' | 'derived' | 'engine' | 'authored';

/** One registered number: what it is, where it came from, and the run that would settle it. */
export interface FirmNumber {
  value: number;
  source: FirmSource;
  note: string;
  test?: string;
}

export const REG: Record<string, FirmNumber> = {};

function r(name: string, value: number, source: FirmSource, note: string, test = ''): number {
  REG[name] = { value, source, note, ...(test ? { test } : {}) };
  return value;
}

// ---- the world market (not in the kingdom engine; authored) -----------------------------------
export const WORLD_MARKET = {
  persistence: r('world_persistence', 0.90, 'authored', 'yearly persistence of the log demand index abroad',
    "run the same firms with persistence 0.5 and 0.97: do trade firms' failure shares move?"),
  sd: r('world_sd', 0.10, 'authored', 'yearly shock of the log demand index abroad',
    'sweep sd 0.05, 0.10, 0.20 on the tape and watch the export decision and trade-firm exits'),
};
export const EXPORT_PREMIUM = r('export_premium', 1.15, 'authored',
  'price premium on goods sold abroad, before the index',
  'sweep 1.0 to 1.3: does exporting beat staying home at the same traits?');
export const EXPORT_LOSS_MULT = r('export_loss_mult', 2.0, 'authored',
  "exported goods face the engine's trade-loss chance times this", 'sweep 1 to 3');
export const EXPORT_SHARE = r('export_share', 0.5, 'authored',
  'share of output sold abroad when a leader chooses to export');
export const EXPORT_REVIEW = r('export_review_years', 5, 'authored', 'years between reviews of the export decision');

// ---- scale of the build -----------------------------------------------------------------------
export const MAX_FIRMS = r('max_firms', 500, 'authored',
  'the number the user asked for: firms founded over the run, no more');
export const MAX_NEW_PER_YEAR = r('max_new_per_year', 1, 'authored',
  'founding is limited so the 500 are spread over the centuries and not used up in the first boom; set by hand',
  'sweep 1, 2, 4: does the mix of founders change?');

// ---- how hard traits pull on a decision -------------------------------------------------------
export const PULL = r('trait_pull', 0.35, 'authored',
  'score units one SD of a trait moves a decision; situation terms sit near +-0.5',
  'sweep 0.15, 0.35, 0.70 and check which results survive');
export const FOUND_THRESHOLD = r('found_threshold', 0.0, 'authored',
  'a townsman opens a workshop when his score passes this');
export const WINDFALL_ODDS = r('windfall_odds', 2.0, 'research',
  'a gift or inheritance of about 5,000 pounds roughly doubled the chance of starting a business ' +
  '(Blanchflower and Oswald 1990, per ChatGPT)');
export const WINDFALL_TRIGGER = r('windfall_trigger_x_entry', 2.0, 'authored',
  'what counts as a windfall here: inherited wealth of at least this many entry costs. ' +
  'The research gives pounds, not a size in this world');
export const FAMILY_MONEY_SHARE = r('family_money_share', 0.5, 'authored',
  "a founder 'started with family money' if inherited wealth is at least this share of his stake, " +
  'or he was born middle class or rich');

// ---- production and the market ----------------------------------------------------------------
export const SECTOR_PRICE: Record<number, number> = {
  0: r('price_craft', 1.00, 'authored', 'craft goods price factor'),
  1: r('price_trade', 1.04, 'authored', 'trade price factor; pays for the trade-loss risk the engine imposes'),
  2: r('price_service', 0.95, 'authored', 'service price factor'),
};
/** The engine's own exponent on tech in workshop output (engine.py). */
export const TECH_EXPONENT = 0.30;
export const KNOW_BASE = r('know_base', 0.88, 'authored',
  "a new firm's know-how as a share of the kingdom's tech, no schooling, no family trade");
export const KNOW_PER_SCHOOL_YEAR = r('know_per_school_year', 0.02, 'authored',
  'added per year the founder was schooled, up to 5');
export const KNOW_FAMILY_TRADE = r('know_family_trade', 0.06, 'authored',
  'added when the founder learned the trade at home. Research: founders with relevant experience had 51% ' +
  'five-year survival against 41% (a check, not an input)');
export const ADOPT_COST = r('adopt_cost', 0.15, 'authored', 'cost of taking up a better method, share of capital',
  'sweep 0.05 to 0.40');
export const ADOPT_CATCHUP = r('adopt_catchup', 0.50, 'authored',
  "share of the gap to the kingdom's tech closed by one adoption");
export const ADOPT_HORIZON = r('adopt_horizon', 8, 'authored',
  'years of extra output a leader counts when weighing an adoption');
export const HURDLE = r('hurdle', 0.06, 'authored', 'return on capital below which a leader will not expand');
export const BUFFER_BASE = r('buffer_base', 0.15, 'authored', 'reserve a leader keeps, share of capital');
/** The engine's own Config.reinvest_share (0.55), read at run time. */
export const REINVEST_BASE: number | null = null;

// ---- the state --------------------------------------------------------------------------------
export const ENFORCE: Record<string, number> = {
  just: r('enforce_just', 0.90, 'authored', 'chance a hidden tax is caught under a just king'),
  builder: 0.80, greedy: 0.70, warlike: 0.60, weak: 0.20,
};
for (const k of ['builder', 'greedy', 'warlike', 'weak']) {
  REG['enforce_' + k] = { value: ENFORCE[k], source: 'authored', note: 'chance a hidden tax is caught under this king',
    test: 'sweep enforcement and see whether piety or fear drives evasion' };
}
export const EVADE_FINE = r('evade_fine_x', 2.0, 'authored', 'a caught evader pays this many times the tax he hid');
export const CONNECT_COST = r('connect_cost', 0.05, 'authored',
  "yearly cost of a patron's favour, share of the last year's profit");
export const CONNECT_GAIN = r('connect_gain', 0.0248, 'derived',
  '0.18 extra years of advantage on 7.26 (7.44 vs 7.26) = 2.48% margin; Hawk, Lahiri, Pacheco-de-Almeida 2023, ' +
  'per ChatGPT; applied by analogy to output');
export const PATRON_FALL = r('patron_fall', 0.05, 'authored',
  "output lost for three years after the patron's reign ends. Research: connected firms suffer when the patron " +
  'falls, no size');
export const EXTORT_SCALE = r('extort_scale', 0.10, 'authored',
  'share of profit taken in a year under a king who does not hold property, times (1 - property_rights), ' +
  'unless the firm is connected');
export const TITHE_BASE = r('tithe_base', 0.02, 'authored', 'share of profit given to the poor at average piety');
export const TITHE_PER_SD = r('tithe_per_sd', 0.02, 'authored', 'added per SD of piety');

// ---- leaders ----------------------------------------------------------------------------------
export const RETIRE_BASE = r('retire_age', 62, 'authored', 'age a leader of average power hunger gives up the firm');
export const RETIRE_PER_SD = r('retire_per_sd', 4, 'authored', 'years later per SD of power hunger');
export const HEIR_PROB = r('heir_prob', 0.80, 'authored',
  "a leader has a grown son to hand over to. The research's 62% is firms that transferred or planned to transfer to " +
  'family: an outcome, so it is used as a check');
export const SON_GAP = r('son_gap', 26, 'authored', 'years between a man and his eldest son');
export const MANAGER_AGE = r('manager_age', 38, 'authored', 'age of a hired manager');
export const MANAGER_POOL = r('manager_pool', 3, 'authored', 'candidates a board weighs for an outside manager');
export const MORT_EPIDEMIC = r('mort_epidemic', 0.06, 'authored', 'added death chance for a leader in an epidemic year');
export const MORT_HUNGER = r('mort_hunger', 0.05, 'authored', 'added death chance per unit of hungry share');
export const RETURN_ROE_MIN_YEARS = r('leader_min_years', 3, 'authored',
  'a leader needs this many years to be ranked');

// ---- how a firm's story is sorted ------------------------------------------------------------
export const LOST_BELOW = r('lost_below', 0.5, 'authored',
  "final capital under this share of founding capital: 'lost ground'");
export const GREW_ABOVE = r('grew_above', 2.0, 'authored',
  "final capital at or above this multiple of founding capital: 'grew'");
export const SURPASS_X = r('surpass_x', 1.25, 'authored',
  "'surpassed itself': capital at the end at least this multiple of the best the first leader reached, " +
  'after at least one succession');

// ---- research figures used as checks, not inputs ----------------------------------------------
export const CHECKS = {
  us_establishment_survival: { 1: 0.796, 5: 0.506, 10: 0.347,
    source: 'BLS BED Jan 2024, per ChatGPT; establishments, not firms' },
  annual_survival_young_mature: { young: 0.885, mature: 0.95, source: 'NY Fed, per ChatGPT' },
  founder_experience_5y: { with: 0.51, without: 0.41, source: 'EC business statistics manual 2025, per ChatGPT' },
  ceo_variance_range: { low: 0.087, high: 0.177, contested: 0.385,
    source: 'Weiner 1978 ... Fitza 2014; Hambrick and Quigley 2014; per ChatGPT' },
  family_transfer: { transferred_or_planned: 0.62, second_gen_after_23y: 0.16,
    source: 'Schlomer-Laufen and Rauch 2022, per ChatGPT' },
};

export const EPIDEMIC_OUTPUT = r('epidemic_output_loss', 0.06, 'authored',
  'output lost by a firm in an epidemic year', 'sweep 0.02 to 0.15');
export const OWNER_SON_SCHOOL = r('owner_son_school_mult', 1.5, 'authored',
  "a firm owner's son gets this multiple of the kingdom's mean schooling of his boyhood years, up to 6",
  'vary 1.0 to 2.0 and look at heir quality');
export const ADOPT_REVIEW = r('adopt_review_years', 2, 'authored',
  "years between a leader's looks at a better method");
export const CONNECT_REVIEW = r('connect_review_years', 5, 'authored',
  "years between a leader's reconsidering a patron (and at once on a new king)");
export const COHORT_SHARE = r('cohort_share', 0.5, 'authored',
  "the tracked firms may hold at most this share of the capital of all the kingdom's firms (the engine's own firm " +
  "capital that year); the rest of the world's firms are the engine's",
  'sweep 0.25, 0.5, 1.0 and watch survival and the size of the biggest house');

/** The registry as a person reads it: every number, its source, its note, and its test where it has one. */
export function report(): string {
  const rows = [`${'name'.padEnd(26)} ${'value'.padStart(10)}  ${'source'.padEnd(9)} note`];
  for (const [k, v] of Object.entries(REG)) {
    rows.push(`${k.padEnd(26)} ${String(v.value).padStart(10)}  ${v.source.padEnd(9)} ${v.note}`
      + (v.test ? `  [test: ${v.test}]` : ''));
  }
  return rows.join('\n');
}
