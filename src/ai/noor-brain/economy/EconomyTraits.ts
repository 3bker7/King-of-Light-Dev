// traits.py, ported: the fourteen traits of the people of Noor Al-Shaab.
//
// One module, standing on the kingdom's own world. A man's traits are made from three things and nothing else:
//
//   1. what the world made of him: the engine's own thrift, risk, industry and ability for that person, the class and
//      town he was born into, his schooling, how hard the years of his boyhood were, the trade his father followed;
//   2. whose son he is: a share of his father's traits (the engine's own inherit_trait, 0.55);
//   3. his temperament: a fixed number per person (a hash of who he is), the same every time the model is run, never
//      drawn at the moment he decides.
//
// Nothing in a decision is random. Two men in the same seat differ in their choices only because their traits differ,
// and the traits test shows it by changing one trait and nothing else.
//
// Every coefficient is registered in TRAIT_TABLE with its source: 'research' (a figure in the distilled traits
// research, ChatGPT's, not source-checked by us), 'engine' (a number the kingdom layer already carries) or 'authored'
// (chosen by hand, with the simulation test that would settle it).
//
// The one thing that had to be built rather than translated: Python's hashlib.blake2b(digest_size=8), which fixes a
// person's temperament and keys a firm's luck. Node's own hash cannot produce it - a truncated blake2b512 is a
// different function from blake2b-64, because the digest length sits in the parameter block - so blake2b64() below is
// the reference's own function, checked against values the reference itself produced (tests/fixtures/kingdom-traits.json).

/** The fourteen traits, in the reference's order. */
export const TRAITS = [
  'openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism',
  'risk', 'patience', 'trust', 'greed', 'piety', 'power', 'achievement', 'locus', 'ability',
] as const;
export type Trait = typeof TRAITS[number];
/** A person's traits as standard scores. */
export type TraitScores = Record<Trait, number>;

// openness..neuroticism: the Big Five. risk: appetite for risk. patience: willingness to wait for a return. trust:
// dealing with strangers. greed: the pull of owner's draw over the firm. piety: scruple and observance. power: hunger
// for authority and control. achievement: need for achievement. locus: belief that outcomes follow one's own acts
// (internal control). ability: the engine's own ability, as a z-score.

// ---------------------------------------------------------------------------------------------------------------
// Figures taken from the research (ChatGPT's, tagged by it E/C/J, not source-checked by us).
// ---------------------------------------------------------------------------------------------------------------
/** Vella 2024 meta-analysis, earnings change per +1 SD of the trait. Direction established, size contested. */
export const EARNINGS_PER_SD: Record<string, number> = {
  openness: 0.0192, conscientiousness: 0.0161, extraversion: 0.0030,
  agreeableness: -0.0169, neuroticism: -0.0178,
};
/** Falk et al. 2018: +1 SD patience, about 15% higher chance of having saved. */
export const SAVING_PER_SD_PATIENCE = 0.15;
/** Same source: the baseline share who saved last year. */
export const SAVING_BASELINE = 0.267;
export const LEADER_EMERGENCE_ACTUAL = 0.27;      // intelligence vs emerging as leader
export const LEADER_EMERGENCE_PERCEIVED = 0.60;   // perceived intelligence vs emerging as leader
export const POWER_PERSPECTIVE_EFFECT = 0.0;      // Many Labs 3: estimate about 0.01; power does not rewire a man
export const TRUST_SENT_SHARE = 0.60;             // trust game: senders gave about 60% of the stake
export const TRUST_RETURNED_SHARE = 0.34;         // trustees returned about 34%

/** Where a coefficient comes from. */
export type TraitSource = 'engine' | 'authored' | 'research';
/** One line of the formation table. */
export interface TraitRow {
  trait: Trait;
  feature: keyof ReturnType<typeof features>;
  coef: number;
  source: TraitSource;
  note: string;
}

// The formation table: (trait, feature, coefficient in SD per unit of the feature, source, note). Features are
// z-scored or 0/1 as stated in features().
export const TRAIT_TABLE: TraitRow[] = [
  { trait: 'patience', feature: 'z_thrift', coef: 0.85, source: 'engine', note: "the engine's own thrift for this person" },
  { trait: 'risk', feature: 'z_risk', coef: 0.85, source: 'engine', note: "the engine's own risk for this person" },
  { trait: 'conscientiousness', feature: 'z_industry', coef: 0.85, source: 'engine', note: "the engine's own industry for this person" },
  { trait: 'ability', feature: 'z_ability', coef: 0.95, source: 'engine', note: "the engine's own ability for this person" },
  { trait: 'conscientiousness', feature: 'school_years', coef: 0.08, source: 'authored', note: 'schooling raises non-cognitive skill; research: about 40% of a wage gain from schooling is non-cognitive, no per-year size. test: vary schooling alone' },
  { trait: 'openness', feature: 'school_years', coef: 0.10, source: 'authored', note: 'as above; test: vary schooling alone and watch openness move' },
  { trait: 'openness', feature: 'urban', coef: 0.25, source: 'authored', note: 'towns select and shape the open; research gives selection (openness +0.8 points of migration per SD in one study), not a shaping size. test: move equal-trait children between town and land' },
  { trait: 'extraversion', feature: 'urban', coef: 0.15, source: 'authored', note: 'town life means more strangers; test: move equal-temperament men between town and land' },
  { trait: 'trust', feature: 'urban', coef: 0.20, source: 'authored', note: "market norms grow with contact (the engine's own emergence rule); test: as above, and watch who deals with strangers" },
  { trait: 'trust', feature: 'norms', coef: 0.50, source: 'authored', note: "the kingdom's market-norm stock when he came of age, 0 to 1; test: raise the stock alone and watch who trusts strangers" },
  { trait: 'risk', feature: 'z_family_wealth', coef: 0.20, source: 'authored', note: 'a buffer lets a man risk more; the research gives no size; test: give two equal-temperament men different inheritances' },
  { trait: 'locus', feature: 'z_family_wealth', coef: 0.20, source: 'authored', note: 'security feeds a sense of control; test: as above' },
  { trait: 'trust', feature: 'z_family_wealth', coef: 0.15, source: 'authored', note: 'as above; test: as above' },
  { trait: 'achievement', feature: 'z_family_wealth', coef: -0.10, source: 'authored', note: 'the hungry-born reach harder; test: as above, and watch who starts a firm' },
  { trait: 'power', feature: 'z_family_wealth', coef: 0.20, source: 'authored', note: 'the great houses raise sons to rule; test: as above, and watch who buys a patron' },
  { trait: 'neuroticism', feature: 'hardship', coef: 1.00, source: 'authored', note: 'boyhood in hungry years (share of households hungry, averaged over the first 16 years, z-scored against the run); research says shocks neither fix nor remake character, so the pull is small. test: let drift depend on shocks and measure class outcomes' },
  { trait: 'trust', feature: 'hardship', coef: -0.60, source: 'authored', note: 'as above; test: compare men whose boyhoods were hungry with men whose were not, at equal temperament' },
  { trait: 'patience', feature: 'hardship', coef: -0.30, source: 'authored', note: 'scarcity shortens the horizon; test: as above, and watch how long a losing firm is kept' },
  { trait: 'conscientiousness', feature: 'family_trade', coef: 0.10, source: 'authored', note: 'raised in the trade; test: sons raised in a trade against sons raised outside one' },
  { trait: 'achievement', feature: 'school_years', coef: 0.05, source: 'authored', note: 'schooling raises aim; test: vary schooling alone and watch what men aim for' },
  { trait: 'piety', feature: 'rural', coef: 0.20, source: 'authored', note: 'the land keeps its observance; test: none the model can run; left small' },
  { trait: 'piety', feature: 'female', coef: 0.10, source: 'authored', note: 'judgment, no research figure. test: none the model can run; left small' },
];

// How far a person moves between 20 and 40, per research direction (Roberts et al.: conscientiousness, emotional
// stability and dominance rise mostly between 20 and 40). Sizes authored.
export const MATURATION: Partial<TraitScores> = { conscientiousness: 0.50, neuroticism: -0.30, power: 0.20 };
export const ENDOWMENT_SD: TraitScores = {
  openness: 0.9, conscientiousness: 0.5, extraversion: 1.0, agreeableness: 1.0,
  neuroticism: 0.95, risk: 0.5, patience: 0.5, trust: 0.9, greed: 1.0,
  piety: 1.0, power: 1.0, achievement: 1.0, locus: 1.0, ability: 0.3,
};
/** The engine's own Config.inherit_trait. */
export const INHERIT = 0.55;
export const ZCLIP = 3.0;

// Engine person values are log-normal around 1 with these sds (engine Config); founders sit at the centre.
export const ENGINE_SD_LOG: Record<string, number> = { ability: 0.22, thrift: 0.35, risk: 0.40, industry: 0.18 };
export const ENGINE_CENTRE: Record<string, number> = { ability: 1.0, thrift: 0.12, risk: 0.35, industry: 1.0 };

// ---------------------------------------------------------------------------------------------------------------
// blake2b-64: the reference's own hash, and the only source of a fixed number per person
// ---------------------------------------------------------------------------------------------------------------
const MASK64 = (1n << 64n) - 1n;
const IV: bigint[] = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];
const SIGMA: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
];

const rotr = (x: bigint, n: bigint): bigint => ((x >> n) | (x << (64n - n))) & MASK64;

/** The G mixing function of blake2b, in place on the working vector v. */
function g(v: bigint[], a: number, b: number, c: number, d: number, x: bigint, y: bigint): void {
  v[a] = (v[a] + v[b] + x) & MASK64;
  v[d] = rotr(v[d] ^ v[a], 32n);
  v[c] = (v[c] + v[d]) & MASK64;
  v[b] = rotr(v[b] ^ v[c], 24n);
  v[a] = (v[a] + v[b] + y) & MASK64;
  v[d] = rotr(v[d] ^ v[a], 16n);
  v[c] = (v[c] + v[d]) & MASK64;
  v[b] = rotr(v[b] ^ v[c], 63n);
}

/** One 128-byte block of blake2b. */
function compress(h: bigint[], block: Uint8Array, t: bigint, last: boolean): void {
  const m: bigint[] = [];
  for (let i = 0; i < 16; i++) {
    let w = 0n;
    for (let j = 7; j >= 0; j--) w = (w << 8n) | BigInt(block[i * 8 + j]);
    m.push(w);
  }
  const v = [...h, ...IV];
  v[12] ^= t & MASK64;
  v[13] ^= (t >> 64n) & MASK64;
  if (last) v[14] = v[14] ^ MASK64;
  for (let r = 0; r < 12; r++) {
    const s = SIGMA[r % 10];
    g(v, 0, 4, 8, 12, m[s[0]], m[s[1]]);
    g(v, 1, 5, 9, 13, m[s[2]], m[s[3]]);
    g(v, 2, 6, 10, 14, m[s[4]], m[s[5]]);
    g(v, 3, 7, 11, 15, m[s[6]], m[s[7]]);
    g(v, 0, 5, 10, 15, m[s[8]], m[s[9]]);
    g(v, 1, 6, 11, 12, m[s[10]], m[s[11]]);
    g(v, 2, 7, 8, 13, m[s[12]], m[s[13]]);
    g(v, 3, 4, 9, 14, m[s[14]], m[s[15]]);
  }
  for (let i = 0; i < 8; i++) h[i] = (h[i] ^ v[i] ^ v[i + 8]) & MASK64;
}

/** blake2b with an 8-byte digest: the reference's hashlib.blake2b(data, digest_size=8).digest(), as a big integer. */
export function blake2b64(data: Uint8Array): bigint {
  const h = [...IV];
  h[0] ^= 0x01010000n ^ 8n;              // sequential, fanout 1, depth 1, digest length 8
  let t = 0n;
  const blocks = Math.max(1, Math.ceil(data.length / 128));
  for (let i = 0; i < blocks; i++) {
    const block = new Uint8Array(128);
    const from = i * 128;
    const chunk = data.subarray(from, Math.min(from + 128, data.length));
    block.set(chunk);
    t += BigInt(chunk.length);
    compress(h, block, t, i === blocks - 1);
  }
  // the digest is the first 8 bytes of h[0] little-endian, and the reference reads those bytes as a big integer
  // (int.from_bytes(digest, 'big')), so the number that comes back is h[0] with its bytes reversed
  const lo = h[0];
  let out = 0n;
  for (let i = 0; i < 8; i++) out = (out << 8n) | ((lo >> BigInt(8 * i)) & 0xffn);
  return out;
}

const encoder = new TextEncoder();

/** A fixed number in (0,1) from a name. The same key always gives the same number. */
export function unit(...key: (string | number)[]): number {
  const bytes = encoder.encode(key.map((k) => String(k)).join('|'));
  return (Number(blake2b64(bytes)) + 0.5) / 2 ** 64;
}

/** Inverse standard normal (Acklam's rational approximation), as the reference uses it. */
export function normPpf(p: number): number {
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
    1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
    6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
    -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** A person's fixed temperament for one trait, standard normal. Not drawn at decision time. */
export function endowment(key: string, trait: Trait): number {
  return normPpf(unit('temperament', key, trait));
}

// ---------------------------------------------------------------------------------------------------------------
// Origin and formation
// ---------------------------------------------------------------------------------------------------------------

/** Everything the world made of a person before he sat in a seat. */
export interface Origin {
  /** who he is; fixes his temperament */
  key: string;
  birth_year: number;
  female?: boolean;
  urban?: boolean;
  school_years?: number;
  /** 0 poor, 1 ordinary, 2 middle, 3 rich (the engine's bands) */
  born_class?: number;
  /** household income per adult-equivalent over a basket, at birth */
  family_wealth_ratio?: number;
  /** z-score of the hungry share over his first 16 years */
  hardship?: number;
  /** the market-norm stock when he came of age */
  norms?: number;
  /** father's sector (0 craft, 1 trade, 2 service) or -1 */
  family_trade?: number;
  /** the engine's own values for him (null for a man the engine did not produce) */
  ability?: number | null;
  thrift?: number | null;
  risk?: number | null;
  industry?: number | null;
  /** his father's traits at the father's prime, if known */
  father?: Traits | null;
}

/** The features the formation table reads, one number each. */
export interface Features {
  z_thrift: number; z_risk: number; z_industry: number; z_ability: number;
  school_years: number; urban: number; rural: number; female: number;
  norms: number; hardship: number; z_family_wealth: number; family_trade: number;
}

const clip = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

function zlog(v: number | null | undefined, name: string): number {
  if (v === null || v === undefined) return 0.0;
  return Math.log(Math.max(v, 1e-9) / ENGINE_CENTRE[name]) / ENGINE_SD_LOG[name];
}

/** The features a formation reads from an origin. */
export function features(o: Origin): Features {
  return {
    z_thrift: zlog(o.thrift, 'thrift'), z_risk: zlog(o.risk, 'risk'),
    z_industry: zlog(o.industry, 'industry'), z_ability: zlog(o.ability, 'ability'),
    school_years: Math.min(o.school_years ?? 0, 6.0), urban: o.urban ? 1.0 : 0.0,
    rural: o.urban ? 0.0 : 1.0, female: o.female ? 1.0 : 0.0,
    norms: o.norms ?? 0.0, hardship: o.hardship ?? 0.0,
    z_family_wealth: clip(Math.log(Math.max(o.family_wealth_ratio ?? 1.0, 0.05)) / 0.8, -2.0, 2.0),
    family_trade: (o.family_trade ?? -1) >= 0 ? 1.0 : 0.0,
  };
}

/** A person's traits in the prime of life (age 40). `at(age)` applies maturation. */
export class Traits {
  z: TraitScores;
  origin: Origin | null;

  constructor(z: TraitScores, origin: Origin | null = null) {
    this.z = z;
    this.origin = origin;
  }

  /** The same traits at an age: maturation moves three of them, the rest stand. */
  at(age: number): TraitScores {
    const t = clip((age - 20.0) / 20.0, 0.0, 1.0) - 1.0;   // 0 at 40, -1 at 20 or younger
    const out = {} as TraitScores;
    for (const k of TRAITS) out[k] = clip(this.z[k] + (MATURATION[k] ?? 0.0) * t, -ZCLIP, ZCLIP);
    return out;
  }

  /** The few traits that stand out, largest first: what a report shows. */
  top(age = 40.0, n = 3, floor = 0.6): [Trait, number][] {
    const z = this.at(age);
    const pick = TRAITS.map((k): [Trait, number] => [k, z[k]]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
    return pick.filter(([, v]) => Math.abs(v) >= floor).slice(0, n)
      .map(([k, v]): [Trait, number] => [k, Math.round(v * 100) / 100]);
  }
}

/** Options for formation, all of them the reference's test hooks. */
export interface FormOptions {
  trait_table?: TraitRow[];
  endow_scale?: number;
  neutral?: boolean;
}

/**
 * Build a person's traits from his origin. `neutral` gives every man the same average traits: the placebo used to test
 * whether the men matter.
 */
export function form(origin: Origin, opts: FormOptions = {}): Traits {
  if (opts.neutral) return new Traits(zeroTraits(), origin);
  const table = opts.trait_table ?? TRAIT_TABLE;
  const f = features(origin);
  const scale = opts.endow_scale ?? 1.0;
  let own = {} as TraitScores;
  for (const t of TRAITS) {
    let s = 0.0;
    for (const row of table) if (row.trait === t) s += row.coef * f[row.feature];
    s += ENDOWMENT_SD[t] * scale * endowment(origin.key, t);
    own[t] = s;
  }
  if (origin.father) {
    const r = INHERIT;
    const k = Math.sqrt(1 - r * r);
    const next = {} as TraitScores;
    for (const t of TRAITS) next[t] = r * origin.father.z[t] + k * own[t];
    own = next;
  }
  const out = {} as TraitScores;
  for (const t of TRAITS) out[t] = clip(own[t], -ZCLIP, ZCLIP);
  return new Traits(out, origin);
}

/** Every trait at zero: the average man. */
export function zeroTraits(): TraitScores {
  const z = {} as TraitScores;
  for (const t of TRAITS) z[t] = 0.0;
  return z;
}

/**
 * What a board or a family sees. Research: perceived intelligence tracks emergence at r=0.60, actual at 0.27. The mix
 * of what is perceived is authored: ability plus how forceful he is.
 */
export function perceivedAbility(z: TraitScores): number {
  return 0.40 * z.ability + 0.35 * z.extraversion + 0.25 * z.power;
}

/** How strongly a man's traits recommend him for a seat: the research's two emergence figures, applied. */
export function selectionScore(z: TraitScores): number {
  return LEADER_EMERGENCE_ACTUAL * z.ability + LEADER_EMERGENCE_PERCEIVED * perceivedAbility(z);
}

/**
 * Output multiplier from the man at the head. Earnings-per-SD figures from the research, applied to a firm's output by
 * analogy (an authored transfer: the research measured wages, not firms).
 */
export function managementEffect(z: TraitScores): number {
  let s = 0.0;
  for (const k of Object.keys(EARNINGS_PER_SD)) s += EARNINGS_PER_SD[k] * z[k as Trait];
  return 1.0 + s;
}

/** Share who save, from the Falk et al. figures: baseline 26.7%, +15% (relative) per SD. */
export function savingOdds(zPatience: number): number {
  return Math.min(0.99, SAVING_BASELINE * (1.0 + SAVING_PER_SD_PATIENCE * zPatience));
}
