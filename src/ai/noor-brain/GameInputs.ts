/**
 * The contract between the game and the model.
 *
 * NEW FILE, imports nothing. This is the answer to one question: what exactly
 * does the game have to hand NoorBrain, in what unit, read from where, and what
 * happens when it is not there yet. It exists so that the first integration
 * task is mechanical: fill a `GameInputs`, call `checkInputs`, and the missing
 * pieces are named before a single decision is made.
 *
 * TWO RULES THAT KEEP THIS HONEST
 *   1. Every number has a unit and a source. A number with no source is a
 *      placeholder, and it says so in its own row rather than quietly sitting
 *      in the middle of the model.
 *   2. A missing input has a stated fallback, so an old save or a half-built
 *      feature degrades in a way somebody chose, not in a way nobody noticed.
 *
 * `checkInputs` is the machine-readable half: give it what the game can supply
 * and it returns what is missing, what is standing in for it, and whether the
 * kingdom is being judged on real numbers at all.
 */

// --------------------------------------------------------------- vocabulary

/**
 * Where a number comes from today.
 *   main-valid  exists on `main` and can be read now
 *   stack-only  exists only on `feat/king-revenue`; on `main` the fallback runs
 *   missing     no such reading exists anywhere yet; the fallback is all there is
 */
export type Availability = 'main-valid' | 'stack-only' | 'missing';

/** The three things this contract was written for, plus the readings they stand on. */
export type InputGroup = 'world' | 'ruler' | 'presence' | 'leaving';

export interface InputSpec {
  /** the field on GameInputs */
  key: keyof GameInputs;
  group: InputGroup;
  /** the unit a human reads, e.g. "gold", "0..1 share", "percent" */
  unit: string;
  /** the inclusive range the model clamps to */
  range: string;
  /** exactly where it comes from, by file and symbol */
  source: string;
  availability: Availability;
  /** what the adapter uses when this is absent, and why that is the honest choice */
  fallback: string;
  /** who reads it, so a change can be traced to its consumers */
  usedBy: string;
}

// ------------------------------------------------------------------ the shape

/**
 * Everything the model is allowed to know about the game.
 *
 * Flat on purpose: one level, no nested objects, so that a missing reading is a
 * missing key and never an empty sub-object that looks present.
 */
export interface GameInputs {
  /** month counter of the save, 1-based */
  month: number;
  /** heads alive in the kingdom */
  population: number;
  /** share of adults without work, 0..1 */
  unemployment: number;
  /** share of households at zero silver, 0..1 */
  zeroWealth: number;
  /** gini of household wealth, 0..1 */
  gini: number;
  /** the game's own satisfaction reading, 0..1 (approval in the model) */
  approval: number;
  /** change in the staple basket against last month, -1..1 */
  priceChange: number;
  /** unmet share of the staple need, 0..1 */
  shortage: number;
  /** surplus share above need, 0..1 */
  surplus: number;
  /** private businesses trading */
  businessCount: number;
  /** what the model thinks the kingdom should carry, for the gap reading */
  businessTarget: number;
  /** gold in the ruler's treasury */
  treasuryGold: number;
  /** gold the treasury takes in a month */
  monthlyIncome: number;
  /** gold the treasury is committed to spend in a month */
  monthlyCommitments: number;
  /** the wage tax actually charged, percent 0..50 */
  taxTakePct: number;
  /** the highest tax the game allows, percent */
  taxCapPct: number;
  /** how attractive a neighbouring kingdom looks, 0..1 */
  rivalAttraction: number;
  /** candidates a concession could go to, count */
  grantCandidates: number;
  /** how well a pact partner fits, 0..1 */
  partnerFit: number;
  /** the ruler's standing in the world, 0..100 */
  reputation: number;
  /** the ruler gave an advisor briefing this month */
  advisorBriefingGiven: boolean;
  /** gold the ruler actually spent on the kingdom this month */
  ledgerSpendThisMonth: number;
  /** a fax was acted on in the last two months */
  faxActedWithinTwoMonths: boolean;
  /** trust in the ruler, 0..1, carried by the model between months */
  rulerTrust: number;
  /** how well this kingdom knows the best place a citizen could go, 0..1 */
  knownElsewhere: number;
  /** one household's silver in hand */
  citizenWealth: number;
  /** the same household's monthly expenses in silver */
  citizenExpenses: number;
  /** monthly income of the median household, gold. Sets the relative poverty line (60% of it). Absent: the household's own cost of living alone. */
  medianIncome: number;
  /** the kingdom's own recent average approval, 0..1, carried by the model (ADAPTATION_RATE, from Di Tella et al.). Derives the dissatisfaction line. */
  approvalNorm: number;
  /** cost of living as a share of typical household income, 0..1. Sets how hard a tax bites. */
  livingShare: number;
  /** true when the game's satisfaction already contains the wage tax, so the model must not count it again */
  approvalIncludesTax: boolean;
  /** how strongly the culture holds people to home, 0..1 */
  homeAttachment: number;
  /**
   * Move a whole household to another kingdom. A CAPABILITY, not a number: it
   * is `undefined` on `main`, because visas.ts and provinces.ts only exist on
   * the stack. Without it the model still decides that somebody wants to leave
   * and the adapter logs that decision without applying it.
   */
  moveHousehold?: (householdId: number, toKingdomId: string) => void;
}

// ------------------------------------------------------------------- the rows

export const INPUT_SPECS: readonly InputSpec[] = [
  { key: 'month', group: 'world', unit: 'month count, 1-based', range: '>= 1', source: 'GameState.month', availability: 'main-valid', fallback: 'required, never defaulted', usedBy: 'buildWorldView, every seeded draw' },
  { key: 'population', group: 'world', unit: 'heads', range: '>= 1', source: 'GameState citizens length (citizenSlice)', availability: 'main-valid', fallback: 'required', usedBy: 'buildWorldView, WorldLayer migration' },
  { key: 'unemployment', group: 'world', unit: '0..1 share of adults', range: '0..1', source: 'getStaffedWorkplaceSlots against adult citizens', availability: 'main-valid', fallback: 'required', usedBy: 'needsOf (livelihood), WorldLayer attractiveness' },
  { key: 'zeroWealth', group: 'world', unit: '0..1 share of households', range: '0..1', source: 'citizens with wealth <= 0', availability: 'main-valid', fallback: 'required', usedBy: 'needsOf (security), WorldLayer attractiveness' },
  { key: 'gini', group: 'world', unit: '0..1 index', range: '0..1', source: 'computed over citizen wealth', availability: 'main-valid', fallback: 'required', usedBy: 'buildConditions (inequality), WorldLayer' },
  { key: 'approval', group: 'world', unit: '0..1', range: '0..1', source: 'GameState.satisfaction normalised (0..100 -> 0..1)', availability: 'main-valid', fallback: 'required', usedBy: 'the dissatisfaction line, c_petition, w_voice' },
  { key: 'priceChange', group: 'world', unit: 'ratio change vs last month, -1..1', range: '-1..1', source: 'priceIndex against its previous month', availability: 'main-valid', fallback: '0 (no move), which reads as a stable month', usedBy: 'needsOf (price shock), culture stability' },
  { key: 'shortage', group: 'world', unit: '0..1 unmet share', range: '0..1', source: 'staple need against staple supply in the market', availability: 'main-valid', fallback: '0, and the blackboard marks it unknown', usedBy: 'needsOf (food), b_raise_price, culture hardship' },
  { key: 'surplus', group: 'world', unit: '0..1 share above need', range: '0..1', source: 'same reading as shortage, other side', availability: 'main-valid', fallback: '0', usedBy: 'r_reserve, b_stock_up' },
  { key: 'businessCount', group: 'world', unit: 'count', range: '>= 0', source: 'private businesses with staff', availability: 'main-valid', fallback: '0', usedBy: 'c_start_business gap, culture institutions.market' },
  { key: 'businessTarget', group: 'world', unit: 'count', range: '>= 1', source: 'population / 10, a design choice, not a measurement', availability: 'main-valid', fallback: 'population / 10', usedBy: 'c_start_business gap' },
  { key: 'treasuryGold', group: 'ruler', unit: 'gold', range: '>= 0', source: 'GameState treasury', availability: 'main-valid', fallback: 'required', usedBy: 'ruler runwayFit, r_stipend_floor, r_invest_place' },
  { key: 'monthlyIncome', group: 'ruler', unit: 'gold / month', range: '>= 0', source: 'computeMonthLedgerSummary (income line)', availability: 'main-valid', fallback: 'required', usedBy: 'runwayFit' },
  { key: 'monthlyCommitments', group: 'ruler', unit: 'gold / month', range: '>= 0', source: 'computeMonthLedgerSummary (expense line)', availability: 'main-valid', fallback: 'required', usedBy: 'runwayFit' },
  { key: 'taxTakePct', group: 'ruler', unit: 'percent 0..50', range: '0..50', source: 'GameState.taxPolicy (mode take) via normalizeTaxPolicy', availability: 'main-valid', fallback: '0', usedBy: 'the tax bite, r_cut_tax, r_raise_tax' },
  { key: 'taxCapPct', group: 'ruler', unit: 'percent', range: '0..50', source: 'TAX_POLICY_MAX_PERCENT', availability: 'main-valid', fallback: '50', usedBy: 'r_raise_tax headroom' },
  { key: 'rivalAttraction', group: 'ruler', unit: '0..1', range: '0..1', source: 'WorldLayer stepWorld rivalAttraction[player], stored by runWorldMonth in AdapterMemory.rivalAttraction. Needs m.kingdoms (summaries of other kingdoms) which offline main does not have', availability: 'stack-only', fallback: '0, so nobody is tempted by a kingdom nobody has described (correct offline: there is no rival)', usedBy: 'c_defect rival_pull, r_seek_pact' },
  { key: 'grantCandidates', group: 'ruler', unit: 'count', range: '>= 0', source: 'citizens without work and without a business', availability: 'main-valid', fallback: '0', usedBy: 'r_grant_concession' },
  { key: 'partnerFit', group: 'ruler', unit: '0..1', range: '0..1', source: 'embassy and trade-contact readings on src/net', availability: 'main-valid', fallback: '0.2, a stranger', usedBy: 'r_seek_pact, b_seek_pact' },
  { key: 'reputation', group: 'ruler', unit: '0..100', range: '0..100', source: 'GameState.reputation, and the embassy data on src/net for other kingdoms', availability: 'main-valid', fallback: '50, the neutral stranger', usedBy: 'trust seed, WorldLayer reputation' },
  { key: 'advisorBriefingGiven', group: 'presence', unit: 'boolean, this month', range: 'true | false', source: 'advisorBriefing(state) returning a non-empty brief', availability: 'main-valid', fallback: 'false', usedBy: 'measurePresence (weight 0.4)' },
  { key: 'ledgerSpendThisMonth', group: 'presence', unit: 'gold', range: '>= 0', source: 'computeMonthLedgerSummary (money actually spent on the kingdom)', availability: 'main-valid', fallback: '0', usedBy: 'measurePresence (weight 0.4, scaled against commitments)' },
  { key: 'faxActedWithinTwoMonths', group: 'presence', unit: 'boolean', range: 'true | false', source: "OfficeFax.status === 'acted' with month >= current - 2", availability: 'main-valid', fallback: 'false', usedBy: 'measurePresence (weight 0.2)' },
  { key: 'rulerTrust', group: 'leaving', unit: '0..1', range: '0..1', source: 'AdapterMemory.standing.trust, carried by the model between months', availability: 'main-valid', fallback: 'reputation / 100 on the first month of a save that has never run the model', usedBy: 'leavePressure (weight 0.45), c_defect trust_gap' },
  { key: 'knownElsewhere', group: 'leaving', unit: '0..1', range: '0..1', source: 'AdapterMemory.knownness[home][best neighbour]', availability: 'main-valid', fallback: '0.5, a rumour rather than nothing', usedBy: 'leavePressure (weight 0.20), c_defect somewhere_to_go' },
  { key: 'citizenWealth', group: 'leaving', unit: 'gold per household', range: '>= 0', source: 'the citizen record the model is deciding for', availability: 'main-valid', fallback: 'required', usedBy: 'the poverty line, means_to_move (weight 0.10)' },
  { key: 'citizenExpenses', group: 'leaving', unit: 'gold / month', range: '>= 1', source: 'the household rent and basket cost, floored at 1', availability: 'main-valid', fallback: '1, so the line cannot divide by zero', usedBy: 'the poverty line (1 month of expenses), means_to_move' },
  { key: 'homeAttachment', group: 'leaving', unit: '0..1', range: '0..1', source: 'Culture dimensions (homeAttachment), grown not authored', availability: 'main-valid', fallback: '0.5, the neutral middle', usedBy: 'leavePressure (up to -50%)' },
  { key: 'medianIncome', group: 'leaving', unit: 'gold / month', range: '>= 0', source: 'median of household monthly income (citizen wage records)', availability: 'main-valid', fallback: 'absent or 0: the poverty line is the household cost of living alone. Wired by the adapter as the median over adults, unemployed counted at 0, every employed adult at the minimum wage until per-job wages (minimum x wagePressure.ts wageFactorFor) are read', usedBy: 'povertyLineOf (60% of median, the at-risk-of-poverty convention)' },
  { key: 'approvalNorm', group: 'leaving', unit: '0..1', range: '0..1', source: 'AdapterMemory.approvalNorm, a monthly average (ADAPTATION_RATE, Di Tella et al.) of approval', availability: 'main-valid', fallback: '0.583, which puts the line at 0.35 on the first month', usedBy: 'dissatisfactionLineOf (60% of the norm)' },
  { key: 'livingShare', group: 'leaving', unit: '0..1 of income', range: '0.1..0.9', source: 'household expenses over household income. NOT WIRED: the game exposes no per-household monthly spend. The game must hand over one number per household, silver spent per month on staples (spending.ts computeFoodUnitCost x meals per month) plus rent where it exists', availability: 'missing', fallback: '0.7 (a design choice, not a measurement: the tax bite on a household with a thinner margin is understated until it is supplied)', usedBy: 'taxApprovalPenalty (thin margin, harder bite)' },
  { key: 'approvalIncludesTax', group: 'leaving', unit: 'boolean', range: 'true | false', source: 'src/game/people.ts computeNeedsAndSatisfaction adds taxMoodDelta (src/game/taxPolicy.ts computeTaxMoodDelta, called from gameState.ts and monthlyProcessor.ts); verified in the repo, the adapter sets it true', availability: 'main-valid', fallback: 'false: the model applies the bite itself (only for a game whose satisfaction lacks the tax)', usedBy: 'taxApprovalPenalty (avoids double counting)' },
  { key: 'moveHousehold', group: 'leaving', unit: 'capability, not a number', range: 'present | absent', source: 'src/game/visas.ts: pickVisaApplicants chooses who applies, applyVisaDepartureLocally moves them, reducer action APPLY_VISA_DEPARTURE (all on main). It needs neighbouring kingdoms from src/net, so it is dormant offline, and its triggers are fixed (satisfaction under 45, a destination 15 reputation points higher, 3 a month)', availability: 'main-valid', fallback: 'absent offline: the decision is computed and logged and nobody moves', usedBy: 'c_defect, WorldLayer migration' },
];

// ----------------------------------------------------------------- the check

export interface ContractCheck {
  /** true when every input the model needs is real, not a fallback */
  complete: boolean;
  /** keys with no value supplied at all */
  missing: Array<keyof GameInputs>;
  /** keys supplied from a fallback because the game cannot read them yet */
  degraded: Array<keyof GameInputs>;
  /** keys whose only source is on the stack branch */
  stackOnly: Array<keyof GameInputs>;
  /** one line a log can carry */
  summary: string;
}

const FALLBACKS: Partial<Record<keyof GameInputs, unknown>> = {
  priceChange: 0, shortage: 0, surplus: 0, businessCount: 0, grantCandidates: 0,
  partnerFit: 0.2, reputation: 50, advisorBriefingGiven: false, ledgerSpendThisMonth: 0,
  faxActedWithinTwoMonths: false, rulerTrust: 0.5, medianIncome: 0, approvalNorm: 0.583, livingShare: 0.7, approvalIncludesTax: false, knownElsewhere: 0.5, homeAttachment: 0.5,
  rivalAttraction: 0,
};

/**
 * What the game can supply, against what the contract asks for. Give it a
 * partial object; it names what is absent and what is standing in.
 */
export function checkInputs(supplied: Partial<GameInputs>): ContractCheck {
  const missing: Array<keyof GameInputs> = [];
  const degraded: Array<keyof GameInputs> = [];
  const stackOnly: Array<keyof GameInputs> = [];
  for (const spec of INPUT_SPECS) {
    const v = supplied[spec.key];
    if (v === undefined || v === null || (typeof v === 'number' && !Number.isFinite(v))) {
      if (spec.key in FALLBACKS) degraded.push(spec.key);
      else missing.push(spec.key);
    }
    if (spec.availability !== 'main-valid') stackOnly.push(spec.key);
  }
  const complete = missing.length === 0 && degraded.length === 0 && stackOnly.length === 0;
  const summary = complete
    ? 'inputs: every reading is real'
    : 'inputs: ' + (missing.length ? missing.length + ' missing (' + missing.join(', ') + ')' : 'nothing missing') +
      ', ' + degraded.length + ' standing on a fallback' +
      (stackOnly.length ? ', ' + stackOnly.length + ' stack-only (' + stackOnly.join(', ') + ')' : '');
  return { complete, missing, degraded, stackOnly, summary };
}

/**
 * What the game must provide that it does not have anywhere yet.
 *
 * This is the list the leaving decision forced, kept next to the contract so it
 * cannot become a footnote: the model can decide that a household wants to go
 * before the game can move one, and that gap belongs on the work list, not in
 * an apology.
 */
export interface GameRequirement {
  id: string;
  need: string;
  why: string;
  blocks: string;
  where: Availability;
  /** the contract rows this requirement is the answer to */
  covers: Array<keyof GameInputs>;
}

export const GAME_REQUIREMENTS: readonly GameRequirement[] = [
  {
    id: 'R1-move-household',
    need: 'The mover exists on main (visas.ts applyVisaDepartureLocally, reducer APPLY_VISA_DEPARTURE), so nothing new has to be built to move a person. What the game must add: (a) a way to hand it the model\'s chosen citizen instead of pickVisaApplicants\' fixed triggers, and (b) neighbouring kingdoms to move to, which offline play does not have. It moves one citizen with carried wealth capped by MAX_VISA_CARRIED_WEALTH, not a whole household.',
    why: 'Without (a) the game decides who leaves by its own fixed rule and the model only explains it; without (b) a kingdom can want to empty and stay full.',
    blocks: 'c_defect applied for real; WorldLayer migration applied for real',
    where: 'main-valid',
    covers: ['moveHousehold'],
  },
  {
    id: 'R2-rival-attraction',
    need: 'A real attractiveness reading per neighbouring kingdom, from wages, prices, work and knownness.',
    why: 'Nobody leaves for a kingdom that looks no better, so the pull is half of what makes leaving happen at all.',
    blocks: 'c_defect at full strength; r_seek_pact',
    where: 'main-valid',
    covers: ['rivalAttraction'],
  },
  {
    id: 'R3-petition-sink',
    need: 'A place where a petition or a spoken complaint lands as something the ruler can read (an office fax or a conversation entry).',
    why: 'Voice that lands nowhere is a number with no consequence, and the model would be inventing a response.',
    blocks: 'c_petition, w_voice at full strength (they currently produce a shadow proposal)',
    where: 'stack-only',
    covers: [],
  },
  {
    id: 'R4-trust-field',
    need: 'A saved field for trust in the ruler, separate from satisfaction, defaulted absent so the default save hash is unchanged.',
    why: 'Trust is the main spring of leaving and it moves on a different clock from mood; folding it into satisfaction would delete the distinction the model exists to make.',
    blocks: 'rulerTrust between months (the model can carry it in AdapterMemory, but a save must keep it)',
    where: 'missing',
    covers: ['rulerTrust'],
  },
  {
    id: 'R5-relief-floor',
    need: 'A poor-relief path (zakat or waqf) that can lift a household back over the poverty line.',
    why: 'Without any floor a kingdom has one destination for the poor, and the poverty line stops being a threshold and becomes a sentence.',
    blocks: 'c_charity as an effect; the far side of the poverty line in a real game',
    where: 'stack-only',
    covers: [],
  },
];
