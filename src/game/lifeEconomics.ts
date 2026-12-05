/**
 * lifeEconomics — the harvest-pass-8 batch (NB-062 + NB-071 +
 * NB-066 + NB-063/069 + NB-068), 2026-12-05. Life.ts /
 * Household.ts / Movement.ts mechanisms from the dev repo,
 * read 2026-12-05, under the batch's blanket gate: THEIR
 * SILVER FIGURES ARE NEVER COPIED. Every money figure below
 * is either (a) an input priced in OUR economy by the caller,
 * (b) a dimensionless ratio/shape copied as-is, or (c) a cost
 * re-expressed in months of the man's own livelihood (his
 * ratios preserved, his silver refused). Each is declared
 * at its site.
 *
 * NB-064 (curiosity/boredom) is NOT rebuilt here: the study's
 * S4 already built it into movementDecisions.ts; this batch
 * re-verifies it there (see the suite).
 */
import type { ThemeId } from './types';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ── NB-071 + NB-062: skill, strength, livelihood ────────────

/** How fast a year in the trade teaches it (Life.ts TRADES
 *  `learns`, keyed by our theme ids — the same 15 buildings
 *  S3's TRADE_PULLS maps. Dimensionless rates, copied.) */
export const LEARNS_BY_THEME: Record<string, number> = {
  wheat_farm: 0.06, orchard: 0.07, pasture: 0.05, sea: 0.07,
  well: 0.04, mill: 0.05, bakery: 0.05, blacksmith: 0.09,
  carpenter: 0.09, weaver: 0.06, tannery: 0.06, jeweler: 0.10,
  trade_office: 0.08, school: 0.10, shop: 0.07,
};

/** NB-062 (income side): a trade crowded by men in its
 *  village pays less — factor 1/(1 + 2·share), copied shape
 *  (Smith 1776 I.9 via Life.ts livelihoodOf). RECONCILIATION
 *  with S3: the want-WEIGHT crowding cut (×(1 − 0.75·share))
 *  already lives in movementView's formation; this factor is
 *  the INCOME side only, and livelihoodOf below is the ONLY
 *  place it is applied — never both, never twice. */
export function crowdingFactor(share: number): number {
  return 1 / (1 + 2 * clamp01(share));
}

/** NB-062 (refusal side): a village that does not carry the
 *  trade refuses new men of it — fit 0 means not carried
 *  (our provinces carry a theme when one of its cubes has
 *  it, S4's rule; the caller supplies the fit). */
export function canTakeUpTrade(fit: number): boolean {
  return fit > 0;
}

export interface LifeStanding {
  skill: number;    // 0..1
  strength: number; // 0..1
}

/** One year of the body (Life.ts yearOf, copied shape):
 *  skill grows at the trade's rate (×0.3 after 45); strength
 *  grows to 30, holds, and fades after 50 (harder for a hard
 *  trade). `hard` is the caller's 0..1 hardness of the trade
 *  (his per-trade constant; ours is not tabulated yet, so it
 *  is an input, defaulting to 1 = his average row). */
export function yearOfBody(
  s: LifeStanding,
  input: { age: number; theme: string | null; hard?: number },
): LifeStanding {
  let { skill, strength } = s;
  const learns = input.theme ? (LEARNS_BY_THEME[input.theme] ?? 0.05) : 0;
  if (input.age >= 14 && input.age < 65) {
    skill = clamp01(skill + learns * (input.age < 45 ? 1 : 0.3));
  }
  const hard = input.hard ?? 1;
  strength = clamp01(
    strength + (input.age < 30 ? 0.02 : input.age > 50 ? -0.03 * hard : -0.005),
  );
  return { skill, strength };
}

/**
 * What a man's trade earns him in a month — A CLAIM in
 * silver, never a payment (Life.ts livelihoodOf, copied
 * shape): pay × (0.35 + 0.65·skill) × village fit ×
 * (0.55 + 0.45·strength) × crowding. `paySilverMonthly` is
 * OUR wage for the theme at full skill, supplied by the
 * caller from our economy — his pay table (30..110 silver)
 * is refused as figures. Age bands copied: a boy of 7–13
 * earns a quarter; a man of 65+ earns 0.4 (he works less).
 * The crowding factor enters HERE and nowhere else.
 */
export function livelihoodOf(
  s: LifeStanding,
  input: { paySilverMonthly: number; fit: number; crowdShare: number; age: number },
): number {
  const base =
    input.paySilverMonthly *
    (0.35 + 0.65 * clamp01(s.skill)) *
    clamp01(input.fit) *
    (0.55 + 0.45 * clamp01(s.strength)) *
    crowdingFactor(input.crowdShare);
  if (input.age >= 7 && input.age < 14) return Math.round(base * 0.25);
  if (input.age >= 65) return Math.round(base * 0.4);
  return Math.round(base);
}

// ── NB-066: movement costs, re-expressed ────────────────────

/** Move locks in years (Movement.ts LOCK_YEARS — already the
 *  values S4 carries as MOVE_LOCK_YEARS; named here as the
 *  batch's cross-check, not a second copy). */
export const MOVE_LOCK_YEARS_CHECK = { village: 5, trade: 5, household: 3 } as const;

/**
 * NB-066 costs as CLAIMS, re-expressed in months of the
 * man's own monthly livelihood (his silver refused; his
 * RATIOS kept, measured against his own table: at farm pay
 * 40 silver/month, village 40 + 25/root-year + 60·skill ≈
 * 1 + 0.625/root-year + 1.5·skill months; trade change =
 * 0.8 of a year's income — already scale-free, kept as-is;
 * leaving work = a year's pay — scale-free; leaving the
 * father's house = 96 silver = 12 × MOUTH_SILVER 8 = a year
 * of one mouth's keep — re-expressed as 12 × OUR mouth
 * cost, an input). Multiply a months-figure by the man's
 * livelihood to price it; nothing here moves gold.
 */
export function moveCostMonths(
  kind: 'village' | 'trade' | 'work' | 'household',
  input: { rootYears?: number; skill?: number },
): number {
  switch (kind) {
    case 'village':
      return 1 + 0.625 * Math.min(10, Math.max(0, input.rootYears ?? 0)) + 1.5 * clamp01(input.skill ?? 0);
    case 'trade':
      return 0.8 * 12;
    case 'work':
      return 12;
    case 'household':
      return 12; // in MOUTH-cost units, not livelihood — see header
  }
}

// ── NB-068: the household purse is a ledger ─────────────────

export interface PurseLine {
  year: number;
  /** silver; negative is a debit. The purse is the SUM. */
  amount: number;
  why: string;
}

export interface HouseholdPurse {
  head: number;
  wife: number | null;
  children: number[];
  /** claims in silver: the sum of the lines, never set directly */
  ledger: PurseLine[];
  /** the bridewealth still owed to her house, a claim */
  owes: number;
  transfers: { year: number; from: number; to: string; amount: number; why: string }[];
}

/** The purse is ALWAYS the sum of its lines (Household.ts
 *  purseOf, copied) — there is no setter, by design. */
export const purseOf = (h: HouseholdPurse): number =>
  h.ledger.reduce((s, l) => s + l.amount, 0);

export const mouthsOf = (h: HouseholdPurse): number =>
  1 + (h.wife !== null ? 1 : 0) + h.children.length;

/** A month of the house: mouths × OUR mouth cost + OUR roof
 *  cost (both inputs — his 8 and 6 silver refused as figures;
 *  the structure is copied). */
export function monthlyCostOf(h: HouseholdPurse, mouthCostSilver: number, roofCostSilver: number): number {
  return mouthCostSilver * mouthsOf(h) + roofCostSilver;
}

/**
 * One year of the household's books (Household.ts
 * householdYear, copied): the head's monthly livelihood ×12
 * is credited, the mouths and the roof ×12 debited, and 30%
 * of any surplus is set against the bridewealth owed and
 * emitted as a transfer. The ledger reconciles exactly with
 * the transfers: every instalment is a line AND a transfer
 * of the same amount.
 */
export function householdYear(
  h: HouseholdPurse,
  input: { headMonthlyLivelihood: number; mouthCostSilver: number; roofCostSilver: number; year: number },
): { surplus: number } {
  const income = input.headMonthlyLivelihood * 12;
  const cost = monthlyCostOf(h, input.mouthCostSilver, input.roofCostSilver) * 12;
  h.ledger.push({ year: input.year, amount: income, why: "the head's trade" });
  h.ledger.push({ year: input.year, amount: -cost, why: `${mouthsOf(h)} mouths and the roof` });
  const surplus = income - cost;
  if (h.owes > 0 && surplus > 0) {
    const pay = Math.min(h.owes, Math.round(surplus * 0.3));
    if (pay > 0) {
      h.owes -= pay;
      h.ledger.push({ year: input.year, amount: -pay, why: 'bridewealth instalment' });
      h.transfers.push({ year: input.year, from: h.head, to: 'her house', amount: pay, why: 'bridewealth instalment' });
    }
  }
  return { surplus };
}

// ── NB-063 + NB-069: the child gate, one function ───────────

export const RESERVE_MONTHS = 6; // a count of months (Household.ts CHOICE, kept)
export const CHILD_HEADROOM = 1.3; // Life.ts mayHaveChild, kept

export interface ChildCall {
  take: boolean;
  why: string;
  reserve: number;
  headroom: number;
}

/**
 * The child step, NB-063's gates with NB-069's reserve, in
 * his order (Household.ts mayHaveChildIn, copied): a wife in
 * the house; the years 17–48; his strength ≥ 0.5; his trade
 * carried where the roof is (fit ≥ 0.6); his income covers
 * one more mouth at 1.3× (headroom); and the purse holds
 * RESERVE_MONTHS of the costs WITH the new mouth. Past the
 * gates the chance rises with the room: draw <
 * min(0.85, (headroom − 1.3) × 0.9). All money inputs are
 * OUR silver (mouth/roof costs and livelihood supplied by
 * the caller); the draw is the caller's seeded unit.
 */
export function mayHaveChildIn(
  h: HouseholdPurse,
  input: {
    age: number;
    strength: number;
    fit: number;
    headMonthlyLivelihood: number;
    mouthCostSilver: number;
    roofCostSilver: number;
    draw: number; // 0..1, seeded by the caller
  },
): ChildCall {
  const costWith = input.mouthCostSilver * (mouthsOf(h) + 1) + input.roofCostSilver;
  const headroom = input.headMonthlyLivelihood / Math.max(1, costWith);
  const reserve = purseOf(h) / Math.max(1, costWith * RESERVE_MONTHS);
  const call = (take: boolean, why: string): ChildCall => ({ take, why, reserve, headroom });
  if (h.wife === null) return call(false, 'no wife in the house');
  if (input.age < 17 || input.age > 48) return call(false, 'past the years he would take the step');
  if (input.strength < 0.5) return call(false, 'his strength is going and he cannot promise the years');
  if (input.fit < 0.6) return call(false, 'his trade is thin where the roof is');
  if (headroom < CHILD_HEADROOM) return call(false, `his trade brings ${input.headMonthlyLivelihood} and another mouth would bring the house to ${costWith}`);
  if (reserve < 1) return call(false, `the purse holds ${Math.round(purseOf(h))} and ${RESERVE_MONTHS} months of the new costs is ${costWith * RESERVE_MONTHS}`);
  const take = input.draw < Math.min(0.85, (headroom - CHILD_HEADROOM) * 0.9);
  return call(take, take ? 'the house could carry another mouth and he took the step' : 'the house could carry another, and this year he did not');
}
