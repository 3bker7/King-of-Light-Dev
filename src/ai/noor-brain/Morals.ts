/**
 * Morals, respect, boldness and candor: what a person holds right, whom he
 * respects, how much he dares, and so what he lets himself say.
 *
 * NEW FILE. Imports only types and helpers from NoorBrain. Deterministic.
 *
 * FOUR SEPARATE MECHANISMS (they must not be collapsed into one number)
 *
 *  1. MORAL PROFILE. Five weights, one per foundation: care, fairness,
 *     loyalty, authority, sanctity. Moral Foundations Theory (Graham, Haidt,
 *     Nosek et al., "Mapping the moral domain", J Pers Soc Psych 2011,
 *     https://ncbi.nlm.nih.gov/pmc/articles/PMC3116962/). People differ in how
 *     much each counts, and that difference is what makes two people with the
 *     same trust say opposite things. Each weight is DERIVED from the traits
 *     and culture the person already has, plus a personal residual drawn from
 *     the person's seed, so it is not a second copy of those traits (see the
 *     overlap table in docs/NOOR-BRAIN-MORALS.md). The derivation weights are
 *     AUTHORED (design choice, not a measured result): MFT gives the five
 *     axes, not these mixing weights.
 *
 *  2. RESPECT. A per-listener judgement, separate from trust. Darwall 1977,
 *     "Two Kinds of Respect", Ethics 88(1),
 *     https://public.websites.umich.edu/~sdarwall/Two%20Kinds%20of%20Respect.pdf:
 *     recognition respect (owed to the role) and appraisal respect (earned by
 *     conduct, judged by the observer's own standards). Here
 *        respect = a * standing + (1 - a) * (0.5 + 0.5 * appraisal)
 *     where `a` is the person's own authority weight (how much he respects the
 *     office whatever the man does) and `appraisal` is the conduct he has seen
 *     or heard of, weighed by HIS moral weights. Trust (Axelrod, in NoorBrain)
 *     moves on cooperation outcomes; respect moves on witnessed conduct. They
 *     are different ledgers and the self-check moves each without the other.
 *
 *  3. REPUTATION AS HE KNOWS IT. Not a shared number. A per-person ledger of
 *     conduct he has seen or been told about, per foundation, as a running
 *     weighted mean (so the tenth report moves it less than the first), with
 *     bad conduct counted LOSS_AVERSION (2.25) times as heavily (the loss
 *     aversion already in NoorBrain). Hearsay counts HEARSAY_WEIGHT of a first-
 *     hand sight and scales with trust in the teller.
 *
 *  4. BOLDNESS AND CANDOR. Boldness is how much a person dares to say the
 *     true thing to someone above him. Silence and softening toward superiors
 *     are driven by fear of consequence (Morrison 2014, "Employee voice and
 *     silence", Annu Rev Organ Psychol,
 *     https://doi.org/10.1146/annurev-orgpsych-031413-091328; Detert and
 *     Edmondson 2011, https://doi.org/10.5465/amj.2011.61967925). Moral outrage
 *     pushes the other way. Candor is the outcome:
 *       frank            true, said plainly (bold, or outraged, or safe)
 *       softened         true, said gently and indirectly (honest but timid)
 *       pleasing_guilty  the pleasing thing, against his belief, and he knows it
 *       pleasing_smooth  the pleasing thing, without a pang (low honesty)
 *     Futility (the belief that speaking is pointless) is a second driver in
 *     the sources; it is NOT modelled here, and the doc says so.
 *
 * AUTHORED (design choice, not a measured result): MORAL_MIX, RESIDUAL_SHARE,
 * HEARSAY_WEIGHT, OUTRAGE_PUSH, TRUST_RELIEF, GUILT_RESENTMENT, TABOO_AT,
 * LEGITIMACY, SOFT_SHRINK, the topic-to-foundation table.
 */
import type { Traits, CultureReading } from './NoorBrain';
import { LOSS_AVERSION, hashInts, makeRng } from './NoorBrain';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number): number => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);
const u01 = (v: number) => (v + 1) / 2;

export type Foundation = 'care' | 'fairness' | 'loyalty' | 'authority' | 'sanctity';
export const FOUNDATIONS: readonly Foundation[] = ['care', 'fairness', 'loyalty', 'authority', 'sanctity'];
export type MoralWeights = Record<Foundation, number>;

export const RESIDUAL_SHARE = 0.3; // authored: share of each weight that is the person's own, not derived

/** What a topic touches morally, per foundation (each row sums to 1). Authored. */
export const TOPIC_MORAL: Record<string, Partial<MoralWeights>> = {
  tax: { fairness: 0.6, authority: 0.2, care: 0.2 },
  wages: { fairness: 0.7, care: 0.3 },
  food: { care: 0.8, fairness: 0.2 },
  safety: { care: 0.5, authority: 0.5 },
  justice: { fairness: 0.8, authority: 0.2 },
  trade: { fairness: 0.7, loyalty: 0.3 },
  land: { loyalty: 0.5, fairness: 0.5 },
  kin: { loyalty: 0.6, care: 0.4 },
  faith: { sanctity: 0.8, authority: 0.2 },
  pact: { loyalty: 0.8, fairness: 0.2 },
  king: { authority: 0.6, fairness: 0.4 },
  general: { care: 0.2, fairness: 0.2, loyalty: 0.2, authority: 0.2, sanctity: 0.2 },
};

/**
 * Derive the weights. care <- generosity, hospitality; fairness <- reciprocity;
 * loyalty <- collectivism, sociability; authority <- tightness, a little piety;
 * sanctity <- piety, tightness. Culture power-distance is deliberately NOT
 * used here: it already governs fear and speech formality, and counting it
 * twice would make a hierarchical culture produce both fear and conviction.
 */
export function moralOf(id: number, seed: number, traits: Traits, culture: CultureReading): MoralWeights {
  const d = (k: string) => culture.dims[k] ?? 0.5;
  const rng = makeRng(hashInts(seed, id, 4242));
  const own = () => rng();
  const mix = (derived: number) => clamp01((1 - RESIDUAL_SHARE) * derived + RESIDUAL_SHARE * own());
  return {
    care: mix(0.6 * u01(traits.generosity) + 0.4 * d('hospitality')),
    fairness: mix(d('reciprocity')),
    loyalty: mix(0.7 * d('collectivism') + 0.3 * u01(traits.sociability)),
    authority: mix(0.75 * d('tightness') + 0.25 * u01(traits.piety)),
    sanctity: mix(0.7 * u01(traits.piety) + 0.3 * d('tightness')),
  };
}

// ----------------------------------------------------------- reputation ledger

export interface ConductEntry { v: number; n: number }
export type Conduct = Record<Foundation, ConductEntry>;
export const newConduct = (): Conduct => ({ care: { v: 0, n: 0 }, fairness: { v: 0, n: 0 }, loyalty: { v: 0, n: 0 }, authority: { v: 0, n: 0 }, sanctity: { v: 0, n: 0 } });

/** Authored: one unit of doubt in every ledger, so the first report never settles a view outright. */
export const PRIOR_N = 1;
export const HEARSAY_WEIGHT = 0.3; // authored: a report counts this much of a first-hand sight, before trust in the teller

/**
 * Add one observation of someone's conduct (each foundation -1 wronged .. +1 honoured)
 * to a ledger. `weight` is 1 for something he saw. Bad counts 2.25x. Running weighted mean:
 * the more evidence already held, the less one more observation moves it.
 */
export function witness(ledger: Conduct, seen: Partial<Record<Foundation, number>>, weight = 1): void {
  for (const f of FOUNDATIONS) {
    const c = seen[f];
    if (c === undefined) continue;
    const w = weight * (c < 0 ? LOSS_AVERSION : 1);
    const e = ledger[f];
    e.v += ((c - e.v) * w) / (e.n + PRIOR_N + w);
    e.n += w;
  }
}

/** Hearsay: the same, scaled by how far the teller is trusted (-1..1; below 0 counts as nothing). */
export function hearAbout(ledger: Conduct, told: Partial<Record<Foundation, number>>, trustInTeller: number): void {
  witness(ledger, told, HEARSAY_WEIGHT * clamp01(trustInTeller));
}

/** How he judges the person, weighed by his own values, -1..1 (0 when he knows nothing). */
export function appraisal(w: MoralWeights, ledger: Conduct | undefined): number {
  if (!ledger) return 0;
  let tot = 0, acc = 0;
  for (const f of FOUNDATIONS) { if (ledger[f].n <= 0) continue; tot += w[f]; acc += w[f] * ledger[f].v; }
  return tot > 0 ? acc / tot : 0;
}
export const knownness = (ledger: Conduct | undefined): number => (ledger ? FOUNDATIONS.reduce((a, f) => a + ledger[f].n, 0) : 0);

/** Respect, 0..1 (Darwall). Role part and conduct part, mixed by his own authority weight. */
export function respectFor(w: MoralWeights, ledger: Conduct | undefined, listenerStanding: number, fresh = 1): number {
  const a = clamp01(w.authority);
  const raw = clamp01(a * clamp01(listenerStanding) + (1 - a) * (0.5 + 0.5 * appraisal(w, ledger)));
  // respect not refreshed fades toward a floor, never below it (design choice, see RESPECT_FLOOR)
  return RESPECT_FLOOR + (raw - RESPECT_FLOOR) * clamp01(fresh);
}

// --------------------------------------------------------------- respect fades unless refreshed
// Design choice, not a measured result: the literature on reputation and status says standing is
// kept up by being seen to act well (Hollander 1958, idiosyncrasy credit, https://doi.org/10.1037/h0042501),
// but gives no month-scale decay constant, so these are authored and labelled so.
export const RESPECT_FLOOR = 0.2;        // authored: regard for an office-holder nobody has seen act in years
export const RESPECT_TAU_MONTHS = 12;    // authored: months for unrefreshed respect to fall by 1/e
export const VIOLATION_FADE = 3;         // authored: how much faster it fades per unit of violated values
export const REFRESH_GAIN = { presence: 0.1, fair_act: 0.25, public_word: 0.15, favour_to_respected: 0.2 } as const;
export type RefreshKind = keyof typeof REFRESH_GAIN;

/** How far the listener's own values have been visibly violated by this person, 0..1 (weighted by what he holds dear). */
export function violationOf(w: MoralWeights, ledger: Conduct | undefined): number {
  if (!ledger) return 0;
  let tot = 0, acc = 0;
  for (const f of FOUNDATIONS) { tot += w[f]; if (ledger[f].n > 0) acc += w[f] * Math.max(0, -ledger[f].v); }
  return tot > 0 ? clamp01(acc / tot) : 0;
}
/** One month with nothing to refresh it. */
export function fadeFresh(fresh: number, w: MoralWeights, ledger: Conduct | undefined): number {
  const rate = (1 + VIOLATION_FADE * violationOf(w, ledger)) / RESPECT_TAU_MONTHS;
  return clamp01(fresh) * Math.exp(-rate);
}
/** Something refreshed it: presence, a fair act, a public word, a favour to someone he respects (scaled by how much he respects that person). */
export function refreshFresh(fresh: number, kind: RefreshKind, scale = 1): number {
  return clamp01(fresh + REFRESH_GAIN[kind] * clamp01(scale));
}

// --------------------------------------------------------------- futility: speaking up is pointless
// Hirschman 1970 (Exit, Voice and Loyalty, https://www.hup.harvard.edu/books/9780674276604): voice is used
// while it can work; when it is ignored the member goes quiet or leaves. Milliken, Morrison and Hewlin 2003
// (https://onlinelibrary.wiley.com/doi/10.1111/1467-6486.00387): people name "it would make no difference"
// as a main reason they do not say things upward. Seligman and Maier 1967 (https://doi.org/10.1037/h0024514):
// uncontrollable outcomes teach passivity; Maier and Seligman 2016 (https://pmc.ncbi.nlm.nih.gov/articles/PMC4920136/):
// passivity is the default and detecting control is what is learned, so being heard again undoes it.
export interface VoiceRecord { heard: number; ignored: number }
export const FUTILITY_PRIOR = 2;      // authored: two units of doubt, so one ignored try does not settle it
export const FUTILITY_WEIGHT = 1.5;   // authored: how much a fully learned futility takes off daring (boldness is not a shield)
export const FUTILITY_SPREAD = 0.3;   // authored: share of futility that carries to others above him (generalisation)
export const FUTILITY_DECAY = 0.98;   // authored: monthly, so being left alone slowly lets hope return
/** Learned futility toward one listener, 0..1: the share of his tries that went unheard, with doubt. */
export const futilityOf = (r: VoiceRecord | undefined): number => (r ? r.ignored / (r.ignored + r.heard + FUTILITY_PRIOR) : 0);
export function learnVoice(r: VoiceRecord | undefined, heard: boolean): VoiceRecord {
  const x = r ?? { heard: 0, ignored: 0 };
  return heard ? { heard: x.heard + 1, ignored: x.ignored } : { heard: x.heard, ignored: x.ignored + 1 };
}
export const fadeVoice = (r: VoiceRecord): VoiceRecord => ({ heard: r.heard * FUTILITY_DECAY, ignored: r.ignored * FUTILITY_DECAY });

// --------------------------------------------------------------- boldness, candor

export const TRUST_RELIEF = 0.5;   // authored: full trust halves the fear of consequence
export const OUTRAGE_PUSH = 0.5;   // authored: how much moral outrage adds to daring
export const GUILT_RESENTMENT = 0.1; // authored: grudge added per unit of guilt after a forced lie (dissonance, Festinger 1957)
export const SOFT_SHRINK = 0.6;    // authored: how far a softened statement shrinks toward zero at full softness
export const LEGITIMACY = 0.5;     // authored: what an authority-minded person presumes of a ruler's decision (stance +0.5)

export type Candor = 'frank' | 'softened' | 'pleasing_guilty' | 'pleasing_smooth';

/** Fear of consequence: culture power distance x the listener's standing, eased by trust (-1..1). */
export function fearOf(powerDistance: number, listenerStanding: number, trust: number): number {
  return clamp01(powerDistance * clamp01(listenerStanding) * (1 - TRUST_RELIEF * clamp01(u01(trust))));
}

/** Moral weight a person puts on a topic, 0..1: sum of his weights over what the topic touches. */
export function topicWeight(w: MoralWeights, topic: string): number {
  const t = TOPIC_MORAL[topic] ?? TOPIC_MORAL.general;
  let s = 0;
  for (const f of FOUNDATIONS) s += (t[f] ?? 0) * w[f];
  return clamp01(s);
}

export interface CandorIn {
  boldness: number; // 0..1
  honesty: number;  // -1..1 trait
  fear: number;     // 0..1
  /** how wronged he feels on this topic: (dislike of it) x (how much it matters morally), 0..1 */
  outrage: number;
  /** is the listener above him (standing greater than his own) */
  above: boolean;
  /** learned futility toward this listener, 0..1 (Morals.futilityOf, with spread) */
  futility?: number;
}

export function candorOf(c: CandorIn): { kind: Candor; dare: number; softness: number; guilt: number } {
  const dare = clamp(c.boldness + OUTRAGE_PUSH * clamp01(c.outrage) - c.fear - FUTILITY_WEIGHT * clamp01(c.futility ?? 0), -1, 1);
  const honest = u01(c.honesty);
  if (honest < 0.35 && c.above) return { kind: 'pleasing_smooth', dare, softness: 1, guilt: 0 };
  if (dare >= 0) return { kind: 'frank', dare, softness: 0, guilt: 0 };
  const softness = clamp01(-dare * 2);
  if (honest >= 0.5) {
    if (softness < 0.5) return { kind: 'softened', dare, softness, guilt: 0 };
    return { kind: 'pleasing_guilty', dare, softness, guilt: honest * softness };
  }
  return { kind: 'pleasing_smooth', dare, softness, guilt: 0 };
}

// ----------------------------------------------------------------------- taboo

export const TABOO_AT = 0.7; // authored: a weight at or above this makes the matching thing unsayable

export type TabooAct = 'insult' | 'threaten' | 'refuse' | 'complain' | 'warn';

/**
 * What he will not say. An authority-minded person will not insult or threaten a
 * ruler; a person to whom faith is sacred will not mock it; a caring person
 * will not threaten someone weaker. Returns the milder act he says instead,
 * and why, or null when nothing is forbidden. `weaker` is the listener having less standing.
 */
export function taboo(w: MoralWeights, act: string, topic: string, listenerStanding: number, ownStanding: number, listenerIsRuler = listenerStanding >= 0.8): { instead: string; why: string } | null {
  // V3.1067: the ruler fact is who the listener IS (respond passes
  // listenerId===KING), not merely high standing — an ordinary
  // notable at 0.95 does not get the king's protection. The default
  // keeps direct callers' old standing reading.
  const ruler = listenerIsRuler;
  if ((act === 'insult' || act === 'threaten') && w.authority >= TABOO_AT && ruler) return { instead: act === 'insult' ? 'complain' : 'warn', why: 'will not insult or threaten a ruler (authority)' };
  if (act === 'insult' && topic === 'faith' && w.sanctity >= TABOO_AT) return { instead: 'refuse', why: 'will not mock what is sacred (sanctity)' };
  if (act === 'threaten' && w.care >= TABOO_AT && listenerStanding < ownStanding) return { instead: 'warn', why: 'will not threaten someone weaker (care)' };
  return null;
}
