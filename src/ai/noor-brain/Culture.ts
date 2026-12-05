/**
 * Culture layer for NoorBrain. A culture is a GROWING STATE, not a label.
 *
 *   SEED       authored starting point (NILE, HELLENIC, GULF, LEVANT below).
 *              It says where a kingdom begins and nothing more. It is not an
 *              identity: two kingdoms from one seed drift apart, and either
 *              can end up somewhere its seed would not predict.
 *   STATE      CultureState: current dims, spends, angers, prides, a set of
 *              TRAITS that can die out or be born, and a readable HISTORY of
 *              what shaped it. Updated monthly by stepCulture().
 *   VIEW       view(state) gives the CultureView that decide() reads. decide()
 *              stays one function; culture is data that bends its answers.
 *
 * WHAT MOVES A CULTURE (all slow, years of game time, never days):
 *   1. conditions the people live through (hardship, prosperity, inequality,
 *      stability, trade contact)           -> PUSHES table
 *   2. what the ruler does (taxes, promises kept or broken, generosity,
 *      favouritism, whether people are heard) -> the same PUSHES table. The
 *      ruler's imprint is not a separate system: it is the part of the
 *      pressure whose cause is a ruler action, and the history says so.
 *   3. time itself: copying drift (small random walk), generational
 *      turnover (the heritage anchor slowly follows the living culture)
 *   4. contact with other kingdoms: applyContact(), weighted by their reach
 *      and reputation (see WorldLayer.ts)
 *   5. traits: dispositions with a lifecycle. They die when useless, when the
 *      institution that kept them is gone, when a shock hits a fragile one,
 *      and are born from repeated pressure that nobody decided.
 *
 * ANTI-BRANDING: one event moves a dimension by at most about 0.05 in total
 * and then fades (pressure decays, and dims are pulled gently back toward the
 * heritage anchor). Behaviour that changes lets the culture recover.
 *
 * HONESTY NOTES (also docs/NOOR-BRAIN-RESEARCH.md section E):
 *  - Seeds are game-world ideal types INSPIRED by real research. They are
 *    central tendencies, not people. Egypt is not one thing, nor is Greece.
 *    Individuals still differ through their own traits.
 *  - Numbers marked `measured` come from a published scale; `authored` is
 *    design judgement from the cited descriptive literature.
 *  - Every rate in this file (RATE, PULL, drift, trait speeds) is a design
 *    constant chosen for the time scale, not a fitted value.
 *  - Nothing here touches appearance. `look` only carries keys for rendering.
 */
import type { ActionId } from './NoorBrain';

export type Dim =
  | 'powerDistance' // deference to authority and hierarchy (Hofstede PDI)
  | 'tightness' // strength of norms, low tolerance of deviance (Gelfand)
  | 'collectivism' // duty to the in-group (Hofstede IDV, inverted)
  | 'generalizedTrust' // trust of strangers, not only kin (social capital literature)
  | 'hospitality' // welcome of guests and outsiders (xenia, karam, diyafa)
  | 'uncertaintyAvoidance' // discomfort with the unknown (Hofstede UAI)
  | 'riskTolerance' // appetite for a venture with an uncertain payoff
  | 'workEthic' // how hard people work at it
  | 'reciprocity' // expectation of fair return for effort and loyalty, from employer and ruler
  | 'thrift' // propensity to save and hold reserves
  | 'indulgence' // spending extra on one's own pleasure (Hofstede IVR)
  | 'forgiveness' // how quickly a bad month is let go
  | 'homeAttachment'; // reluctance to leave for elsewhere

export const DIMS: readonly Dim[] = ['powerDistance', 'tightness', 'collectivism', 'generalizedTrust', 'hospitality', 'uncertaintyAvoidance', 'riskTolerance', 'workEthic', 'reciprocity', 'thrift', 'indulgence', 'forgiveness', 'homeAttachment'];

export type Grievance = 'broken_promise' | 'public_shaming' | 'wage_arrears' | 'unequal_treatment' | 'price_gouging' | 'tax_surprise' | 'disrespect_to_faith' | 'foreign_favoritism' | 'ruler_absent';
export type Pride = 'heritage' | 'hosting' | 'piety' | 'craft' | 'education' | 'independence';
export type Spend = 'food_gatherings' | 'gold_jewelry' | 'education' | 'housing' | 'leisure_cafe' | 'religious_giving' | 'travel_goods';
export type VoiceStyle = 'humor' | 'argue' | 'petition' | 'bargain' | 'silent';

/** What decide() reads. Produced from a CultureState by view(). */
export interface CultureView {
  id: string;
  dims: Record<Dim, number>; // each 0..1
  /** what a little extra money goes to; weights sum to 1 */
  spends: Record<Spend, number>;
  /** 0..1 how strongly each grievance angers (absent = ordinary) */
  angers: Partial<Record<Grievance, number>>;
  /** 0..1 how much each source of pride lifts spirits and loyalty */
  prides: Partial<Record<Pride, number>>;
  voice: VoiceStyle;
}

/** An authored starting point. Not an identity. */
export interface Seed extends CultureView {
  nameAr: string;
  nameEn: string;
  /** traits the people start with, strength 0..1 (the share of people who hold them) */
  traits: Record<string, number>;
  /** rendering keys only; behaviour never reads them */
  look: { outfitPackage: string; namePool: string; greetingKey: string };
  /** where the numbers come from */
  basis: string;
}
type Culture = CultureView; // helpers below accept any view

const spends = (s: Partial<Record<Spend, number>>): Record<Spend, number> => {
  const all: Spend[] = ['food_gatherings', 'gold_jewelry', 'education', 'housing', 'leisure_cafe', 'religious_giving', 'travel_goods'];
  const total = all.reduce((t, k) => t + (s[k] ?? 0), 0) || 1;
  const out = {} as Record<Spend, number>;
  for (const k of all) out[k] = (s[k] ?? 0) / total;
  return out;
};

/** A culture with no lean. Used when an actor has none, so culture never changes an answer by accident. */
export const NEUTRAL: Seed = {
  id: 'neutral', nameAr: 'محايد', nameEn: 'Neutral', traits: {},
  dims: Object.fromEntries(DIMS.map((d) => [d, 0.5])) as Record<Dim, number>,
  spends: spends({ food_gatherings: 1, gold_jewelry: 1, education: 1, housing: 1, leisure_cafe: 1, religious_giving: 1, travel_goods: 1 }),
  angers: {}, prides: {}, voice: 'petition',
  look: { outfitPackage: 'base', namePool: 'default', greetingKey: 'default' }, basis: 'no lean',
};

// ---------------------------------------------------- the first four SEEDS (starting points only)

export const NILE: Seed = {
  traits: { gameya_savings: 0.6, guest_right: 0.7, humor_under_hardship: 0.6, philotimo_honor: 0.3 },
  id: 'nile', nameAr: 'وادي النيل', nameEn: 'Nile Valley',
  dims: {
    powerDistance: 0.7, // measured: Hofstede PDI 70 (older dataset) / 80 (current Hofstede Insights page)
    tightness: 0.6, // authored: Egypt is NOT in the 33-nation Gelfand study; inferred from religiosity and norm enforcement literature
    collectivism: 0.75, // measured: IDV 25
    generalizedTrust: 0.35, // authored: kin and neighbourhood trust is strong, strangers earn trust slowly
    hospitality: 0.9, // authored: karam / diyafa, descriptive literature
    uncertaintyAvoidance: 0.8, // measured: UAI 80
    riskTolerance: 0.35, // authored: follows UAI, softened by a large informal sector
    workEthic: 0.6, // authored
    reciprocity: 0.7, // authored: the ruler and employer are expected to look after those who serve them
    thrift: 0.6, // authored, anchored by one fact: the gam'eya rotating savings circle is a standard Egyptian institution
    indulgence: 0.2, // measured: IVR 4 (older dataset), shown mild because gatherings are collective spending, captured in `spends`
    forgiveness: 0.65, // authored: patience with a hard month, "ma'alesh"
    homeAttachment: 0.75, // authored: strong return orientation, remittance culture
  },
  spends: spends({ food_gatherings: 0.28, gold_jewelry: 0.18, housing: 0.2, education: 0.16, religious_giving: 0.1, leisure_cafe: 0.06, travel_goods: 0.02 }),
  angers: { public_shaming: 0.9, broken_promise: 0.8, ruler_absent: 0.7, disrespect_to_faith: 0.8, wage_arrears: 0.7, unequal_treatment: 0.7, price_gouging: 0.6, foreign_favoritism: 0.5, tax_surprise: 0.5 },
  prides: { heritage: 0.9, hosting: 0.8, education: 0.6, piety: 0.6, craft: 0.4, independence: 0.3 },
  voice: 'humor',
  look: { outfitPackage: 'pharaohs', namePool: 'nile', greetingKey: 'nile' },
  basis: 'Hofstede scores; Egyptian gam\'eya literature (Rabie 2020); descriptive hospitality and honour sources',
};

export const HELLENIC: Seed = {
  traits: { philotimo_honor: 0.7, agora_debate: 0.6, seafaring_venture: 0.5, guest_right: 0.6 },
  id: 'hellenic', nameAr: 'الإغريق (الهيلينيون)', nameEn: 'Hellenic',
  dims: {
    powerDistance: 0.6, // measured: PDI 60
    tightness: 0.22, // measured: Gelfand 3.9 on a 1.6 to 12.3 scale, so loose
    collectivism: 0.65, // measured: IDV 35, with a very strong family core
    generalizedTrust: 0.25, // authored from Greek social capital studies: trust is concentrated in family and friends
    hospitality: 0.85, // authored: philoxenia
    uncertaintyAvoidance: 0.95, // measured: UAI 100 (112 in the older dataset)
    riskTolerance: 0.55, // authored: seafaring trade culture despite high UAI, a deliberate tension
    workEthic: 0.6, // authored
    reciprocity: 0.6, // authored
    thrift: 0.35, // authored
    indulgence: 0.5, // measured: IVR 50
    forgiveness: 0.4, // authored: open dispute, long memory of a slight
    homeAttachment: 0.5, // authored: strong ties, but a long emigrant and seafaring history
  },
  spends: spends({ food_gatherings: 0.24, leisure_cafe: 0.24, housing: 0.2, education: 0.2, gold_jewelry: 0.05, religious_giving: 0.05, travel_goods: 0.02 }),
  angers: { public_shaming: 0.9, unequal_treatment: 0.8, broken_promise: 0.7, tax_surprise: 0.6, wage_arrears: 0.6, foreign_favoritism: 0.6, price_gouging: 0.5, disrespect_to_faith: 0.5 },
  prides: { independence: 0.9, heritage: 0.9, hosting: 0.8, education: 0.7, craft: 0.5, piety: 0.4 },
  voice: 'argue',
  look: { outfitPackage: 'hellenic', namePool: 'hellenic', greetingKey: 'hellenic' },
  basis: 'Hofstede scores; Gelfand et al. 2011 tightness; philotimo literature; Greek social capital studies',
};

export const GULF: Seed = {
  traits: { majlis_open_door: 0.7, guest_right: 0.8, pearl_credit: 0.5, waqf_charity: 0.5 },
  id: 'gulf', nameAr: 'الخليج (أهل الغوص والقوافل)', nameEn: 'Gulf merchants',
  dims: {
    powerDistance: 0.95, // measured: Saudi Arabia PDI 95 (used as the nearest published Gulf reference)
    tightness: 0.75, // authored: no Gelfand score for the Gulf states
    collectivism: 0.75, // measured: IDV 25
    generalizedTrust: 0.4, // authored: trust runs through kin, tribe and a merchant's reputation
    hospitality: 0.95, // authored: karam
    uncertaintyAvoidance: 0.8, // measured: UAI 80
    riskTolerance: 0.6, // authored: pearling and long caravans were venture trades
    workEthic: 0.5, // authored
    reciprocity: 0.6, // authored: the ruler's open door (majlis) and generosity are expected
    thrift: 0.45, // authored
    indulgence: 0.5, // measured: IVR 52
    forgiveness: 0.6, // authored
    homeAttachment: 0.75, // authored
  },
  spends: spends({ food_gatherings: 0.3, gold_jewelry: 0.25, religious_giving: 0.15, housing: 0.1, education: 0.1, travel_goods: 0.08, leisure_cafe: 0.02 }),
  angers: { public_shaming: 0.9, disrespect_to_faith: 0.9, broken_promise: 0.8, tax_surprise: 0.6, foreign_favoritism: 0.6, unequal_treatment: 0.5, wage_arrears: 0.5, price_gouging: 0.5 },
  prides: { hosting: 0.95, heritage: 0.9, piety: 0.8, independence: 0.6, craft: 0.5, education: 0.4 },
  voice: 'petition',
  look: { outfitPackage: 'gulf', namePool: 'gulf', greetingKey: 'gulf' },
  basis: 'Hofstede scores for Saudi Arabia and the Arab-countries aggregate; descriptive literature on majlis, pearling and caravan trade',
};

export const LEVANT: Seed = {
  traits: { haggling_networks: 0.6, scholar_respect: 0.5, diaspora_ties: 0.6, guest_right: 0.5 },
  id: 'levant', nameAr: 'الشام (أهل الساحل والجبل)', nameEn: 'Levant',
  dims: {
    powerDistance: 0.75, // measured: Lebanon PDI 75
    tightness: 0.45, // authored: no Gelfand score
    collectivism: 0.6, // measured: Lebanon IDV 40
    generalizedTrust: 0.35, // authored
    hospitality: 0.85, // authored
    uncertaintyAvoidance: 0.5, // measured: Lebanon UAI 50
    riskTolerance: 0.75, // authored: a long mercantile and diaspora tradition
    workEthic: 0.7, // authored
    reciprocity: 0.6, // authored
    thrift: 0.5, // authored
    indulgence: 0.28, // measured: Lebanon IVR 25
    forgiveness: 0.5, // authored
    homeAttachment: 0.35, // authored: emigration and return is an old pattern
  },
  spends: spends({ education: 0.26, food_gatherings: 0.24, housing: 0.2, leisure_cafe: 0.14, gold_jewelry: 0.08, travel_goods: 0.06, religious_giving: 0.02 }),
  angers: { broken_promise: 0.8, unequal_treatment: 0.6, tax_surprise: 0.6, wage_arrears: 0.6, public_shaming: 0.7, foreign_favoritism: 0.4, price_gouging: 0.4, disrespect_to_faith: 0.5 },
  prides: { craft: 0.8, education: 0.8, hosting: 0.7, heritage: 0.7, independence: 0.6, piety: 0.5 },
  voice: 'bargain',
  look: { outfitPackage: 'levant', namePool: 'levant', greetingKey: 'levant' },
  basis: 'Hofstede scores for Lebanon; descriptive literature on Levantine merchant networks and diaspora',
};

export const SEEDS: Readonly<Record<string, Seed>> = { nile: NILE, hellenic: HELLENIC, gulf: GULF, levant: LEVANT };

// ------------------------------------------------------- how culture bends decide()

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);
/** -1..1 from a 0..1 dimension (0.5 = no lean). */
const lean = (c: Culture, d: Dim) => (c.dims[d] - 0.5) * 2;

/**
 * Weight multipliers. Key is `actionId:considerationName` (specific) or just
 * `considerationName` (applies everywhere). Entry is [dimension, gain]: the
 * multiplier is 1 + gain * lean(dimension), multiplied across entries, then
 * clamped to 0.4..2. A neutral culture gives exactly 1.
 */
export const SENSITIVITY: Readonly<Record<string, ReadonlyArray<readonly [Dim, number]>>> = {
  peers_doing: [['tightness', 0.6], ['collectivism', 0.4]],
  'w_voice:discontent': [['powerDistance', -0.5]],
  'c_petition:discontent': [['powerDistance', -0.4]],
  'w_voice:loyalty': [['powerDistance', 0.4], ['collectivism', 0.2]],
  'c_defect:discontent': [['homeAttachment', -0.6]],
  'c_defect:rival_pull': [['homeAttachment', -0.6]],
  'w_switch_job:low_loyalty': [['collectivism', 0.4]],
  'w_ask_raise:boldness': [['powerDistance', -0.6]],
  'w_upskill:ambition': [['workEthic', 0.5]],
  'c_seek_work:livelihood': [['workEthic', 0.4]],
  'c_charity:duty': [['collectivism', 0.4]],
  'c_charity:generosity': [['hospitality', 0.4]],
  'c_start_business:ambition': [['riskTolerance', 0.8]],
  'c_start_business:some_capital': [['uncertaintyAvoidance', 0.5]],
  'b_expand:ambition': [['riskTolerance', 0.6]],
  'b_expand:own_runway_fit': [['uncertaintyAvoidance', 0.6]],
  'b_borrow:still_viable': [['uncertaintyAvoidance', 0.4]],
  'b_raise_price:not_gouging': [['reciprocity', 0.6], ['tightness', 0.3]],
  'b_reduce_crew:keep_people': [['collectivism', 0.6]],
  'c_save:security': [['thrift', 0.7]],
  'c_leisure:can_afford': [['thrift', 0.4]],
  'c_leisure:belonging': [['collectivism', 0.5], ['hospitality', 0.3]],
  'r_cut_tax:discontent': [['powerDistance', -0.5]],
  'r_stipend_floor:zero_wealth': [['collectivism', 0.5]],
  'r_seek_pact:partner_trust': [['generalizedTrust', 0.5]],
  'r_probe:uncertainty': [['uncertaintyAvoidance', 0.6]],
  'r_reserve:surplus_to_use': [['uncertaintyAvoidance', 0.4]],
};

/** Additive nudge on a whole action's score, up to +/-AFFINITY_MAX. */
export const AFFINITY_MAX = 0.12;
export const AFFINITY: Readonly<Partial<Record<ActionId, ReadonlyArray<readonly [Dim, number]>>>> = {
  c_leisure: [['indulgence', 0.8], ['hospitality', 0.3]],
  c_save: [['thrift', 0.8]],
  c_charity: [['collectivism', 0.4], ['hospitality', 0.4]],
  c_defect: [['homeAttachment', -0.8]],
  c_petition: [['powerDistance', -0.7]],
  w_voice: [['powerDistance', -0.6]],
  w_ask_raise: [['powerDistance', -0.6]],
  c_start_business: [['riskTolerance', 0.7], ['collectivism', -0.3]],
  b_borrow: [['uncertaintyAvoidance', -0.5]],
  b_expand: [['riskTolerance', 0.6]],
};

export function weightMul(c: Culture, actionId: ActionId, consideration: string): number {
  const rules = [...(SENSITIVITY[`${actionId}:${consideration}`] ?? []), ...(SENSITIVITY[consideration] ?? [])];
  let m = 1;
  for (const [d, g] of rules) m *= 1 + g * lean(c, d);
  return clamp(m, 0.4, 2);
}
export function affinity(c: Culture, actionId: ActionId): number {
  let s = 0;
  for (const [d, g] of AFFINITY[actionId] ?? []) s += g * lean(c, d);
  return clamp(0.1 * s, -AFFINITY_MAX, AFFINITY_MAX);
}
/** Satisficing bar: people who expect a lot in return and work hard accept less slack. Range about -0.06..+0.06. */
export const aspirationShift = (c: Culture) => 0.03 * lean(c, 'workEthic') + 0.03 * lean(c, 'reciprocity');
/** High uncertainty avoidance makes choices more predictable (lower temperature). Factor 0.8..1.2. */
export const temperatureFactor = (c: Culture) => 1 - 0.2 * lean(c, 'uncertaintyAvoidance');
/** How strongly a bad mood is felt: forgiving cultures let it pass. Factor 0.6..1.4. */
export const moodSensitivity = (c: Culture) => 1 - 0.4 * lean(c, 'forgiveness');

/**
 * Extra discontent from what this culture is angered by, relief from what it is
 * proud of. `active` are real 0..1 signals the adapter measures (never invented).
 */
export function culturalMood(c: Culture, grievances: Partial<Record<Grievance, number>> | undefined, pride: Partial<Record<Pride, number>> | undefined): { anger: number; relief: number; topGrievance?: Grievance } {
  let anger = 0;
  let top: Grievance | undefined;
  let topV = 0;
  for (const g of Object.keys(grievances ?? {}) as Grievance[]) {
    const v = (c.angers[g] ?? 0.3) * (grievances?.[g] ?? 0);
    anger += v;
    if (v > topV) { topV = v; top = g; }
  }
  let relief = 0;
  for (const p of Object.keys(pride ?? {}) as Pride[]) relief += (c.prides[p] ?? 0.2) * (pride?.[p] ?? 0);
  return { anger: clamp(anger / 2, 0, 1), relief: clamp(relief / 3, 0, 1), topGrievance: top };
}

/** Draw what a little extra money goes to, by the culture's own weights, from a 0..1 roll. */
export function pickSpend(c: Culture, roll: number, exclude?: Spend): Spend {
  const keys = (Object.keys(c.spends) as Spend[]).filter((k) => k !== exclude).sort();
  const total = keys.reduce((t, k) => t + c.spends[k], 0);
  let r = roll * total;
  for (const k of keys) { r -= c.spends[k]; if (r <= 0) return k; }
  return keys[keys.length - 1];
}

// ---------------------------------------------- where two cultures meet (borders)

/** 0..1 weighted distance between two cultures. Dimensions that cause friction between strangers weigh more. */
export function cultureDistance(a: Culture, b: Culture): number {
  const W: Record<Dim, number> = { powerDistance: 1, tightness: 1.2, collectivism: 1, generalizedTrust: 0.6, hospitality: 0.4, uncertaintyAvoidance: 0.8, riskTolerance: 0.6, workEthic: 0.5, reciprocity: 0.7, thrift: 0.5, indulgence: 0.8, forgiveness: 0.5, homeAttachment: 0.3 };
  let s = 0;
  let w = 0;
  for (const d of DIMS) { s += W[d] * Math.abs(a.dims[d] - b.dims[d]); w += W[d]; }
  return clamp(s / w, 0, 1);
}

/**
 * How a host culture receives outsiders, 0..1. Welcome comes from hospitality,
 * wariness from low generalised trust and tight norms. A hospitable but tight
 * and low-trust culture welcomes the guest and still expects him to conform.
 */
export const receptionOf = (host: Culture) => clamp(0.55 * host.dims.hospitality + 0.3 * host.dims.generalizedTrust + 0.15 * (1 - host.dims.tightness), 0, 1);

/**
 * A migrant's effective culture: he keeps his own, drifting toward the host's
 * as months pass. Drift is slower the stronger his home attachment, and
 * faster in a loose host culture. Never fully assimilated (cap 0.8).
 */
export function blendCulture(origin: Culture, host: Culture, monthsAbroad: number): Culture {
  const rate = (0.04 + 0.04 * (1 - host.dims.tightness)) * (1.2 - origin.dims.homeAttachment);
  const t = clamp(1 - Math.exp(-rate * Math.max(0, monthsAbroad)), 0, 0.8);
  const dims = {} as Record<Dim, number>;
  for (const d of DIMS) dims[d] = origin.dims[d] * (1 - t) + host.dims[d] * t;
  const mix = <K extends string>(x: Record<K, number>, y: Record<K, number>) => { const o = {} as Record<K, number>; for (const k of Object.keys(x) as K[]) o[k] = x[k] * (1 - t) + y[k] * t; return o; };
  return { ...origin, id: `${origin.id}+${host.id}@${Math.round(t * 100)}`, dims, spends: mix(origin.spends, host.spends) };
}

// ============================================================ GROWN STATE
//
// Everything below turns a Seed into a culture that lives for years: it is
// pushed by conditions and by the ruler, drifts on its own, keeps a readable
// history of what did it, and gains or loses dispositions as institutions and
// shocks change what is useful. Nothing below invents a number the game does
// not already measure; `Conditions` is filled by the adapter.

export type InstitutionId = 'market' | 'courts' | 'schools' | 'waqf' | 'guilds' | 'roads' | 'records';

/**
 * What the people are living through, 0..1 each. The adapter fills these from
 * real game numbers (mood, unemployment, gini, tax rate, promises, grants,
 * trade volume, migrant share, answered petitions, institution strength).
 */
export interface Conditions {
  hardship: number; // scarcity: shortages, hunger, unemployment stress
  prosperity: number; // plenty: goods available, wages paid, trade moving
  inequality: number; // gini
  stability: number; // calm: no shocks, no arrears, no price spike
  taxBurden: number; // effective rate / cap
  promisesKept: number; // decrees and contracts honoured
  generosity: number; // ruler's grants and relief against need
  tradeContact: number; // openness and volume with other kingdoms
  outsiderShare: number; // migrants and foreign traders present
  voiceHeard: number; // petitions answered, grievances addressed
  institutions: Partial<Record<InstitutionId, number>>;
}

export const NO_CONDITIONS: Conditions = {
  hardship: 0.3, prosperity: 0.4, inequality: 0.4, stability: 0.6, taxBurden: 0.3,
  promisesKept: 0.7, generosity: 0.3, tradeContact: 0.3, outsiderShare: 0.1, voiceHeard: 0.5, institutions: {},
};

const inst = (c: Conditions, id: InstitutionId) => clamp(c.institutions[id] ?? 0.3, 0, 1);

/** A disposition the people hold, with the share of them that holds it. */
export interface TraitState {
  id: string;
  strength: number; // 0..1 share of the population
  bornMonth: number;
  bornCause?: string;
}

export interface TraitDef {
  id: string;
  nameAr: string;
  nameEn: string;
  /** pull this trait exerts on the dimensions while it lives */
  dims: Partial<Record<Dim, number>>;
  spend?: Partial<Record<Spend, number>>;
  voice?: VoiceStyle;
  /** 0..1: how useful the trait is under these conditions right now */
  useful: (c: Conditions) => number;
  /** institution that keeps it alive; absent or weak, it dies */
  needs?: InstitutionId;
  /** 0..1: how easily a single bad shock kills it */
  fragility: number;
}

const T = (t: TraitDef): TraitDef => t;

/**
 * The trait library. Seeds name which ones they start with; the rest can be
 * born later if conditions keep asking for them, and any of them can die.
 * `needs` is the honest part: a disposition held together by an institution
 * fades when the institution does (records, courts, schools, waqf, guilds).
 */
export const TRAITS: readonly TraitDef[] = [
  T({ id: 'gameya_savings', nameAr: 'الجمعية', nameEn: 'rotating savings circle', fragility: 0.2,
    dims: { thrift: 0.25, generalizedTrust: 0.15, collectivism: 0.1 }, spend: { housing: 0.1 },
    useful: (c) => clamp01(0.35 + 0.4 * c.hardship + 0.3 * (1 - inst(c, 'market'))), needs: 'market' }),
  T({ id: 'guest_right', nameAr: 'حق الضيف', nameEn: 'guest right', fragility: 0.2,
    dims: { hospitality: 0.2, reciprocity: 0.1 }, spend: { food_gatherings: 0.15 },
    useful: (c) => clamp01(0.45 + 0.4 * c.tradeContact + 0.15 * c.prosperity) }),
  T({ id: 'humor_under_hardship', nameAr: 'الفكاهة في الضيق', nameEn: 'humour under hardship', fragility: 0.1, voice: 'humor',
    dims: { forgiveness: 0.25, indulgence: 0.1 },
    useful: (c) => clamp01(0.4 + 0.5 * c.hardship) }),
  T({ id: 'philotimo_honor', nameAr: 'الفيلوتيمو', nameEn: 'honour and self-respect', fragility: 0.3,
    dims: { reciprocity: 0.25, workEthic: 0.1 },
    useful: (c) => clamp01(0.4 + 0.4 * c.voiceHeard + 0.2 * c.stability) }),
  T({ id: 'agora_debate', nameAr: 'النقاش في السوق', nameEn: 'open argument in the market', fragility: 0.4, voice: 'argue',
    dims: { powerDistance: -0.15, generalizedTrust: 0.1 },
    useful: (c) => clamp01(0.25 + 0.45 * c.voiceHeard + 0.3 * inst(c, 'courts')), needs: 'courts' }),
  T({ id: 'seafaring_venture', nameAr: 'مخاطرة البحر', nameEn: 'seafaring venture', fragility: 0.4,
    dims: { riskTolerance: 0.25, thrift: -0.1 }, spend: { travel_goods: 0.1 },
    useful: (c) => clamp01(0.3 + 0.55 * c.tradeContact) }),
  T({ id: 'majlis_open_door', nameAr: 'المجلس المفتوح', nameEn: 'the ruler\'s open door', fragility: 0.3,
    dims: { powerDistance: 0.1, hospitality: 0.2, reciprocity: 0.1 },
    useful: (c) => clamp01(0.4 + 0.45 * c.voiceHeard) }),
  T({ id: 'pearl_credit', nameAr: 'دين اللؤلؤ', nameEn: 'advance credit on a venture', fragility: 0.45,
    dims: { generalizedTrust: 0.2, riskTolerance: 0.1 },
    useful: (c) => clamp01(0.3 + 0.45 * c.tradeContact + 0.25 * inst(c, 'courts')), needs: 'courts' }),
  T({ id: 'waqf_charity', nameAr: 'الوقف', nameEn: 'endowed giving', fragility: 0.2,
    dims: { collectivism: 0.15, hospitality: 0.1 }, spend: { religious_giving: 0.2 },
    useful: (c) => clamp01(0.35 + 0.5 * inst(c, 'waqf') + 0.15 * c.generosity), needs: 'waqf' }),
  T({ id: 'haggling_networks', nameAr: 'شبكات السمسرة', nameEn: 'broker networks', fragility: 0.35,
    dims: { generalizedTrust: 0.15, reciprocity: 0.15 },
    useful: (c) => clamp01(0.25 + 0.55 * c.tradeContact + 0.2 * inst(c, 'roads')), needs: 'roads' }),
  T({ id: 'scholar_respect', nameAr: 'تقدير العلم', nameEn: 'respect for learning', fragility: 0.3,
    dims: { workEthic: 0.15, powerDistance: -0.05 }, spend: { education: 0.2 },
    useful: (c) => clamp01(0.25 + 0.55 * inst(c, 'schools') + 0.2 * c.prosperity), needs: 'schools' }),
  T({ id: 'diaspora_ties', nameAr: 'أهل الغربة', nameEn: 'ties to those abroad', fragility: 0.4,
    dims: { homeAttachment: -0.2, riskTolerance: 0.15 }, spend: { travel_goods: 0.1 },
    useful: (c) => clamp01(0.2 + 0.6 * c.tradeContact) }),
  T({ id: 'written_ledger', nameAr: 'الدفتر المكتوب', nameEn: 'the written ledger', fragility: 0.35,
    dims: { generalizedTrust: 0.2, reciprocity: 0.15, uncertaintyAvoidance: 0.1 },
    useful: (c) => clamp01(0.2 + 0.5 * inst(c, 'records') + 0.3 * c.tradeContact), needs: 'records' }),
];

export const TRAITS_BY_ID: Readonly<Record<string, TraitDef>> = Object.fromEntries(TRAITS.map((t) => [t.id, t]));

// ------------------------------------------------------------- state shape

export interface HistoryEntry {
  month: number;
  kind: 'dim' | 'trait_born' | 'trait_died';
  dim?: Dim;
  traitId?: string;
  amount: number; // signed size of the change
  causes: string[]; // cause keys, strongest first
  source: 'ruler' | 'world' | 'time';
  note: string; // plain words for a chronicle or a tooltip; never a bare number
}

export interface CultureState {
  kingdomId: string;
  seedId: string;
  nameAr: string;
  nameEn: string;
  voice: VoiceStyle;
  dims: Record<Dim, number>;
  /** heritage anchor: follows the living culture slowly, one generation behind */
  anchor: Record<Dim, number>;
  spends: Record<Spend, number>;
  angers: Partial<Record<Grievance, number>>;
  prides: Partial<Record<Pride, number>>;
  traits: TraitState[];
  /** pressure building toward a trait that does not exist yet */
  candidates: Record<string, number>;
  /** traces left by traits that died: a small, fading contribution */
  residue: Record<string, number>;
  /** per-dimension pressure, decays every month */
  pressure: Record<Dim, number>;
  /** movement not yet worth a history line */
  pending: Record<Dim, number>;
  pendingCauses: Record<Dim, Record<string, number>>;
  history: HistoryEntry[];
  look: { outfitPackage: string; namePool: string; greetingKey: string };
  monthsLived: number;
}

// ------------------------------------------------------------- rates (design constants)
export const CULTURE_RATE = 0.08; // share of the gap a sustained pressure closes per month
export const PRESSURE_GAIN = 0.12; // how far full pressure can move a dimension
export const PRESSURE_DECAY = 0.85;
export const COPY_DRIFT = 0.004; // random walk, per month
export const ANCHOR_PULL = 0.004; // the heritage pulls back, slowly
export const ANCHOR_FOLLOW = 0.002; // and follows the living culture, slower still
export const MAX_MOVE = 0.012; // hard cap on one dimension in one month
export const HISTORY_MIN = 0.03; // movement worth telling the player about
export const HISTORY_MAX = 60;
export const TRAIT_SPREAD = 0.05;
export const TRAIT_DECAY = 0.06;
export const TRAIT_TURNOVER = 0.004; // holders die and are not replaced, every month
export const TRAIT_BIRTH_RATE = 0.03;

/** What a ruler did that can shape a culture. Used to label the history honestly. */
export const RULER_CAUSES: ReadonlySet<string> = new Set(['taxes', 'tax_relief', 'promises_broken', 'promises_kept', 'generosity', 'favouritism', 'unheard', 'heard', 'shaming', 'arrears']);

interface Push {
  cause: string;
  dim: Dim;
  gain: number;
  when: (c: Conditions) => number;
}

const P = (cause: string, dim: Dim, gain: number, when: (c: Conditions) => number): Push => ({ cause, dim, gain, when });

/**
 * The whole engine of cultural change, in one table. Each row says: this
 * experience, felt at this strength, pushes this dimension this far. Strength
 * 1 means "as strongly as the game can express it". Nothing here is a global
 * switch: the same month of the same conditions moves two cultures
 * differently, because each starts from its own dims and its own traits.
 */
export const PUSHES: readonly Push[] = [
  P('taxes', 'generalizedTrust', -0.9, (c) => c.taxBurden),
  P('taxes', 'thrift', 0.6, (c) => c.taxBurden),
  P('taxes', 'powerDistance', 0.3, (c) => c.taxBurden),
  P('taxes', 'riskTolerance', -0.4, (c) => c.taxBurden * c.hardship),
  P('tax_relief', 'generalizedTrust', 0.5, (c) => clamp01(1 - c.taxBurden) * c.stability),
  P('promises_broken', 'generalizedTrust', -1, (c) => clamp01(1 - c.promisesKept)),
  P('promises_broken', 'reciprocity', -0.5, (c) => clamp01(1 - c.promisesKept)),
  P('promises_kept', 'generalizedTrust', 0.7, (c) => c.promisesKept * c.stability),
  P('promises_kept', 'reciprocity', 0.4, (c) => c.promisesKept),
  P('generosity', 'hospitality', 0.4, (c) => c.generosity),
  P('generosity', 'collectivism', 0.5, (c) => c.generosity),
  P('generosity', 'generalizedTrust', 0.5, (c) => c.generosity),
  P('generosity', 'forgiveness', 0.5, (c) => c.generosity),
  P('hardship', 'thrift', 0.8, (c) => c.hardship),
  P('hardship', 'tightness', 0.6, (c) => c.hardship),
  P('hardship', 'indulgence', -0.6, (c) => c.hardship),
  P('hardship', 'forgiveness', -0.4, (c) => c.hardship),
  P('hardship', 'riskTolerance', -0.5, (c) => c.hardship),
  P('hardship', 'collectivism', 0.3, (c) => c.hardship),
  P('prosperity', 'indulgence', 0.6, (c) => c.prosperity),
  P('prosperity', 'riskTolerance', 0.4, (c) => c.prosperity),
  P('prosperity', 'thrift', -0.6, (c) => c.prosperity),
  P('prosperity', 'tightness', -0.4, (c) => c.prosperity),
  P('prosperity', 'hospitality', 0.3, (c) => c.prosperity),
  P('inequality', 'generalizedTrust', -0.6, (c) => c.inequality),
  P('inequality', 'powerDistance', 0.4, (c) => c.inequality),
  P('inequality', 'tightness', 0.2, (c) => c.inequality),
  P('stability', 'forgiveness', 0.5, (c) => c.stability),
  P('stability', 'uncertaintyAvoidance', -0.3, (c) => c.stability),
  P('stability', 'tightness', -0.3, (c) => c.stability),
  P('trade', 'generalizedTrust', 0.5, (c) => c.tradeContact),
  P('trade', 'riskTolerance', 0.4, (c) => c.tradeContact),
  P('trade', 'homeAttachment', -0.5, (c) => c.tradeContact),
  P('trade', 'hospitality', 0.3, (c) => c.tradeContact),
  P('trade', 'reciprocity', 0.3, (c) => c.tradeContact),
  P('outsiders', 'hospitality', 0.3, (c) => c.outsiderShare),
  P('outsiders', 'tightness', 0.4, (c) => c.outsiderShare),
  P('outsiders', 'generalizedTrust', 0.2, (c) => c.outsiderShare),
  P('heard', 'forgiveness', 0.3, (c) => c.voiceHeard),
  P('heard', 'powerDistance', -0.3, (c) => c.voiceHeard),
  P('unheard', 'powerDistance', 0.4, (c) => clamp01(1 - c.voiceHeard)),
  P('unheard', 'generalizedTrust', -0.3, (c) => clamp01(1 - c.voiceHeard) * c.hardship),
];

/** Build the living state of a kingdom's culture from its seed. */
export function makeCulture(seed: Seed, kingdomId: string, month: number): CultureState {
  const zero = () => Object.fromEntries(DIMS.map((d) => [d, 0])) as Record<Dim, number>;
  const traits: TraitState[] = Object.keys(seed.traits).map((id) => ({ id, strength: clamp01(seed.traits[id]), bornMonth: month, bornCause: 'seed' }));
  return {
    kingdomId, seedId: seed.id, nameAr: seed.nameAr, nameEn: seed.nameEn, voice: seed.voice,
    dims: { ...seed.dims }, anchor: { ...seed.dims }, spends: { ...seed.spends },
    angers: { ...seed.angers }, prides: { ...seed.prides },
    traits, candidates: {}, residue: {}, pressure: zero(), pending: zero(),
    pendingCauses: Object.fromEntries(DIMS.map((d) => [d, {}])) as Record<Dim, Record<string, number>>,
    history: [], look: { ...seed.look }, monthsLived: 0,
  };
}

/** The culture as decide() reads it: living dims plus the small pull of traits and of dead traits' traces. */
export function view(s: CultureState): CultureView {
  const dims = { ...s.dims };
  for (const t of s.traits) {
    const def = TRAITS_BY_ID[t.id];
    if (!def) continue;
    for (const d of DIMS) dims[d] += (def.dims[d] ?? 0) * t.strength * 0.6;
  }
  for (const id of Object.keys(s.residue)) {
    const def = TRAITS_BY_ID[id];
    if (!def) continue;
    for (const d of DIMS) dims[d] += (def.dims[d] ?? 0) * (s.residue[id] ?? 0) * 0.2;
  }
  for (const d of DIMS) dims[d] = clamp01(dims[d]);
  const spend: Partial<Record<Spend, number>> = { ...s.spends };
  for (const t of s.traits) {
    const def = TRAITS_BY_ID[t.id];
    if (!def?.spend) continue;
    for (const k of Object.keys(def.spend) as Spend[]) spend[k] = (spend[k] ?? 0) + (def.spend[k] ?? 0) * t.strength;
  }
  let voice = s.voice;
  let best = 0.4;
  for (const t of s.traits) {
    const def = TRAITS_BY_ID[t.id];
    if (def?.voice && t.strength > best) { best = t.strength; voice = def.voice; }
  }
  return { id: `${s.seedId}#${s.kingdomId}`, dims, spends: spends(spend), angers: s.angers, prides: s.prides, voice };
}

/** One other kingdom's culture reaching this one. */
export interface Contact {
  view: CultureView;
  /** 0..1 how far this kingdom's example carries (see influenceReach) */
  reach: number;
  /** 0..100 how it is thought of here: admired pulls you toward it, despised pushes you away */
  reputation: number;
  /** 0..1 how much of this one's life is actually in contact with it */
  exposure: number;
}

/**
 * How far a kingdom's example travels: 0..1. Reputation and wealth are
 * SEPARATE variables, and both are needed for wide reach.
 *   - admired but poor: people copy its manners, not its markets (a little)
 *   - rich but despised: people take its money, not its customs (a little)
 *   - both: it becomes the example others drift toward
 * Wealth has diminishing returns (log), so the richest kingdom cannot simply
 * buy cultural reach, and the squared sum means a weak side shrinks it hard.
 */
export function influenceReach(reputation: number, wealth: number, referenceWealth: number): number {
  const rep = clamp01(reputation / 100);
  const w = clamp01(Math.log1p(Math.max(0, wealth)) / Math.log1p(Math.max(1, referenceWealth)));
  const raw = 0.6 * rep + 0.4 * w;
  return clamp01(raw * raw);
}

const noteFor = (dim: Dim, cause: string, up: boolean): string => {
  const subject: Record<Dim, string> = {
    powerDistance: 'deference to rank', tightness: 'strictness about how people behave', collectivism: 'duty to family and neighbours',
    generalizedTrust: 'trust in strangers', hospitality: 'openness to guests', uncertaintyAvoidance: 'dislike of the unknown',
    riskTolerance: 'appetite for a venture', workEthic: 'how hard people work at it', reciprocity: 'expectation of fair return',
    thrift: 'saving before spending', indulgence: 'spending on their own pleasure', forgiveness: 'how fast a bad month is forgotten',
    homeAttachment: 'reluctance to leave',
  };
  const why: Record<string, string> = {
    taxes: 'the tax bite', tax_relief: 'lighter taxes', promises_broken: 'a promise that was not kept', promises_kept: 'a promise kept',
    generosity: 'the ruler giving when it was needed', hardship: 'a hard stretch', prosperity: 'good years', inequality: 'the gap between rich and poor',
    stability: 'calm months', trade: 'trade with other kingdoms', outsiders: 'outsiders living among them', heard: 'being listened to',
    unheard: 'not being listened to', contact: 'contact with a neighbouring kingdom', time: 'time itself',
  };
  return `${subject[dim]} ${up ? 'rose' : 'fell'}: ${why[cause] ?? cause}`;
};

/**
 * One month of a culture's life. Pure: same state, same conditions, same rng
 * seed give the same next state. Nothing here reads a clock or a global.
 */
export function stepCulture(s: CultureState, input: CultureStepInput): CultureState {
  const { month, cond, rng } = input;
  const dims = { ...s.dims };
  const anchor = { ...s.anchor };
  const pressure = { ...s.pressure };
  const pending = { ...s.pending };
  const pendingCauses: Record<Dim, Record<string, number>> = Object.fromEntries(DIMS.map((d) => [d, { ...s.pendingCauses[d] }])) as Record<Dim, Record<string, number>>;
  const history = [...s.history];

  for (const d of DIMS) {
    const contrib: Record<string, number> = {};
    let total = 0;
    for (const p of PUSHES) {
      if (p.dim !== d) continue;
      const w = clamp01(p.when(cond));
      if (w <= 0) continue;
      const v = p.gain * w;
      contrib[p.cause] = (contrib[p.cause] ?? 0) + v;
      total += v;
    }
    pressure[d] = clamp(pressure[d] * PRESSURE_DECAY + total, -3, 3);
    const target = clamp01(dims[d] + PRESSURE_GAIN * Math.tanh(pressure[d]));
    const settle = (target - dims[d]) * CULTURE_RATE * clamp(input.rateScale ?? 1, 0.05, 5);
    const home = (anchor[d] - dims[d]) * ANCHOR_PULL;
    const drift = (rng() - 0.5) * COPY_DRIFT;
    const move = clamp(settle + home + drift, -MAX_MOVE, MAX_MOVE);
    dims[d] = clamp01(dims[d] + move);
    anchor[d] = clamp01(anchor[d] + (dims[d] - anchor[d]) * ANCHOR_FOLLOW);

    pending[d] += move;
    for (const k of Object.keys(contrib)) pendingCauses[d][k] = (pendingCauses[d][k] ?? 0) + contrib[k] * CULTURE_RATE;
    pendingCauses[d].time = (pendingCauses[d].time ?? 0) + drift;

    if (Math.abs(pending[d]) >= HISTORY_MIN) {
      const ranked = Object.keys(pendingCauses[d]).sort((a, b) => Math.abs(pendingCauses[d][b]) - Math.abs(pendingCauses[d][a]));
      const causes = ranked.slice(0, 2);
      const source: HistoryEntry['source'] = causes.some((c) => RULER_CAUSES.has(c)) ? 'ruler' : causes[0] === 'time' ? 'time' : 'world';
      history.push({ month, kind: 'dim', dim: d, amount: pending[d], causes, source, note: noteFor(d, causes[0] ?? 'time', pending[d] > 0) });
      pending[d] = 0;
      pendingCauses[d] = {};
    }
  }

  // ---- traits: they spread while useful, fade while not, and can die or be born
  const traits: TraitState[] = [];
  const residue = { ...s.residue };
  for (const t of s.traits) {
    const def = TRAITS_BY_ID[t.id];
    if (!def) continue;
    let u = clamp01(def.useful(cond));
    if (def.needs) u *= clamp01(0.4 + 0.9 * inst(cond, def.needs)); // the institution holds it up
    if (cond.hardship > 0.75) u *= 1 - 0.4 * def.fragility; // a shock hits a fragile disposition
    const pull = u > 0.5 ? TRAIT_SPREAD * (u - 0.5) * 2 * (1 - t.strength) : -TRAIT_DECAY * (0.5 - u) * 2 * t.strength;
    const next = clamp01(t.strength + pull - TRAIT_TURNOVER * t.strength);
    if (next < 0.02) {
      residue[t.id] = Math.max(residue[t.id] ?? 0, Math.min(0.5, t.strength));
      history.push({ month, kind: 'trait_died', traitId: t.id, amount: -t.strength, causes: def.needs && inst(cond, def.needs) < 0.4 ? [`no_${def.needs}`] : ['useless'], source: 'world', note: `${def.nameEn} died out: ${def.needs && inst(cond, def.needs) < 0.4 ? 'the institution behind it is gone' : 'nothing in daily life asked for it any more'}` });
      continue;
    }
    traits.push({ ...t, strength: next });
  }
  for (const id of Object.keys(residue)) residue[id] = (residue[id] ?? 0) * 0.995;
  for (const id of Object.keys(residue)) if ((residue[id] ?? 0) < 0.005) delete residue[id];

  const candidates = { ...s.candidates };
  const living = new Set(traits.map((t) => t.id));
  for (const def of TRAITS) {
    if (living.has(def.id)) { delete candidates[def.id]; continue; }
    let u = clamp01(def.useful(cond));
    if (def.needs) u *= clamp01(0.4 + 0.9 * inst(cond, def.needs));
    if (u > 0.65) candidates[def.id] = (candidates[def.id] ?? 0) + TRAIT_BIRTH_RATE * ((u - 0.65) / 0.35);
    else candidates[def.id] = (candidates[def.id] ?? 0) * 0.97;
    if ((candidates[def.id] ?? 0) >= 1) {
      delete candidates[def.id];
      traits.push({ id: def.id, strength: 0.05, bornMonth: month, bornCause: 'conditions' });
      history.push({ month, kind: 'trait_born', traitId: def.id, amount: 0.05, causes: ['conditions'], source: 'world', note: `${def.nameEn} took hold: daily life kept asking for it` });
    }
  }

  // ---- contact with other kingdoms: admire it and drift toward it, despise it and drift away
  const contacts = input.contacts ?? [];
  if (contacts.length) {
    const shift: Record<Dim, number> = Object.fromEntries(DIMS.map((d) => [d, 0])) as Record<Dim, number>;
    for (const c of contacts) {
      const pull = clamp01(c.exposure) * clamp01(c.reach) * 0.02;
      if (pull <= 0) continue;
      const signed = clamp((c.reputation - 50) / 50, -1, 1);
      for (const d of DIMS) shift[d] += (c.view.dims[d] - dims[d]) * pull * signed;
    }
    for (const d of DIMS) {
      const mv = clamp(shift[d], -0.008, 0.008);
      dims[d] = clamp01(dims[d] + mv);
      pending[d] += mv;
      pendingCauses[d].contact = (pendingCauses[d].contact ?? 0) + mv;
      if (Math.abs(pending[d]) >= HISTORY_MIN) {
        history.push({ month, kind: 'dim', dim: d, amount: pending[d], causes: ['contact'], source: 'world', note: noteFor(d, 'contact', pending[d] > 0) });
        pending[d] = 0;
        pendingCauses[d] = {};
      }
    }
  }

  const trimmed = history.length > HISTORY_MAX ? history.slice(history.length - HISTORY_MAX) : history;
  return { ...s, dims, anchor, pressure, pending, pendingCauses, traits, candidates, residue, history: trimmed, monthsLived: s.monthsLived + 1 };
}

export interface CultureStepInput {
  month: number;
  cond: Conditions;
  rng: () => number;
  contacts?: readonly Contact[];
  /** measurement dial only: 1 is the shipped rate. */
  rateScale?: number;
}

/** The last few things that shaped this culture, newest last. Plain words, for a chronicle panel. */
export function chronicle(s: CultureState, n = 5): string[] {
  return s.history.slice(Math.max(0, s.history.length - n)).map((h) => `month ${h.month}: ${h.note}`);
}

/** A one-line reading for the debug panel: the two dimensions furthest from the middle, and the living traits. */
export function cultureSummary(s: CultureState): string {
  const v = view(s);
  const far = [...DIMS].sort((a, b) => Math.abs(v.dims[b] - 0.5) - Math.abs(v.dims[a] - 0.5)).slice(0, 2);
  const traits = s.traits.sort((a, b) => b.strength - a.strength).slice(0, 3).map((t) => `${t.id} ${t.strength.toFixed(2)}`).join(', ');
  return `${s.nameEn}: ${far.map((d) => `${d} ${v.dims[d].toFixed(2)}`).join(', ')} | ${traits || 'no strong traits'} | ${s.history.length} entries`;
}
