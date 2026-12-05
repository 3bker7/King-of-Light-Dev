/**
 * Shadow Kingdoms — configuration (DESIGN.md §1, Elements 1–3).
 *
 * Every number here carries its cause. Persona parameters are posture
 * thresholds a king chooses — NEVER world-law constants: visa fee,
 * reputation bars, wage-decree bounds and the B22 price law are read
 * from their owning modules, unmodified, and no value in this file may
 * shadow them.
 */
import { GENESIS_MINIMUM_WAGE_GOLD } from '../constants';
import type { ThemeId } from '../types';

/** Ring size at world genesis (DESIGN §1.1): the smallest ring in
 *  which reputations can rank and citizens can compare destinations. */
export const SHADOW_RING_AT_GENESIS = 3;
/** Ring grows by one when the player's kingdom reaches these levels —
 *  each new shadow arrives when a mechanic exists that makes it
 *  legible (bourse at 3, embassies at 5). */
export const SHADOW_RING_GROWTH_LEVELS = [3, 5] as const;
/** Hard cap (DESIGN §1.1): 5 full-engine kingdoms is the largest load
 *  with a measured conservation + performance record (Chain-3 battery,
 *  P-12 frame contract). A 6th shadow is a new measurement. */
export const SHADOW_RING_CAP = 5;

/** Genesis `now` base for shadow states: a fixed constant so a
 *  shadow's whole reign replays bit-for-bit from (worldSeed, index).
 *  Matches the batteries' canonical base instant. */
export const SHADOW_TIME_BASE_MS = 1_700_000_000_000;
/** One game month of real-time milliseconds on the battery drive path
 *  (30 game days × 1 real hour per game day — DECISIONS §1). */
export const SHADOW_MONTH_MS = 30 * 3600 * 1000;

/** Runner stagger (DESIGN Element 2): shadow k processes its monthly
 *  rollup at hour k×5 of the month, so shadow CPU never collides with
 *  the player's month-boundary spike. A scheduling offset only — all
 *  results are timestamped to the same game month. */
export const SHADOW_STAGGER_HOURS_PER_INDEX = 5;

/** Persona posture jitter (DESIGN Element 3, exploit lens): seeded
 *  ±10% on posture thresholds, applied once at genesis, so published
 *  "collapse calendars" stay approximate while behaviour stays in the
 *  persona's declared character. Applies to thresholds only — never
 *  to law constants, never to the wage floor a persona decrees. */
export const PERSONA_JITTER_BAND = 0.1;

/** Retirement season length in game months (DESIGN §1.6): long
 *  enough for the 3/month visa cap to drain a kingdom without a
 *  flood, short enough to stage as one visible season. */
export const RETIREMENT_SEASON_MONTHS = 6;
/** Interaction-score window (DESIGN §1.6): trailing 12 months of
 *  visas + market volume + embassies decide which shadow yields. */
export const INTERACTION_WINDOW_MONTHS = 12;

/** Persona ids — the five archetypes of DESIGN §1.5. */
export type PersonaId = 'steward' | 'builder' | 'merchant' | 'miser' | 'negligent';

export const PERSONA_NAME_AR: Record<PersonaId, string> = {
  steward: 'الراعي',
  builder: 'البنّاء',
  merchant: 'التاجر',
  miser: 'الشحيح',
  negligent: 'المهمل',
};

/**
 * Governance-quality rank (DESIGN §1.5 spread rule + §1.7): a declared
 * ordering of expected governance quality, used ONLY by genesis
 * assignment (every ring holds a threat and an opportunity) and by
 * nothing else — it never feeds back into a running kingdom.
 */
export const PERSONA_QUALITY_RANK: Record<PersonaId, number> = {
  steward: 5,
  merchant: 4,
  builder: 3,
  miser: 2,
  negligent: 1,
};
export const PERSONAS_ABOVE_MEDIAN: readonly PersonaId[] = ['steward', 'merchant'];
export const PERSONAS_BELOW_MEDIAN: readonly PersonaId[] = ['miser', 'negligent'];
export const PERSONAS_ALL: readonly PersonaId[] = [
  'steward',
  'builder',
  'merchant',
  'miser',
  'negligent',
];

/** A persona's posture: the thresholds its decide() reads. Every field
 *  is a king's choice with a cause, parameterised per archetype. */
export interface PersonaParams {
  /** Tax policy decreed monthly (the king's real lever). */
  taxMode: 'none' | 'grant' | 'take';
  taxPercent: number;
  /** Wage-floor decree. The Miser's is the legal minimum itself
   *  (GENESIS_MINIMUM_WAGE_GOLD = MINIMUM_WAGE_DECREE_MIN) — a cause,
   *  not an arbitrary fraction. */
  wageFloorGold: number;
  /** Build order — attempted in sequence, one placement per theme. */
  buildPriority: readonly ThemeId[];
  /** Max land cubes bought per month (0 = never expands by purchase). */
  landPerMonth: number;
  /** Treasury gold that must remain before land/material spending. */
  reserveGold: number;
  /** Buy food (crops) when total food falls below this many units. */
  buyFoodBelow: number;
  /** Sell crops when total food exceeds this and crops stock > 10. */
  sellFoodAbove: number;
  /** Spend on materials (wood/stone) when treasury is comfortable. */
  materialSpend: boolean;
  /** Steward's food-first rule: expansion (land + non-food builds) is
   *  allowed only while food covers at least this many days. null =
   *  the persona has no such discipline. */
  foodCoverDaysBeforeExpansion: number | null;
  /** Merchant posture: list surplus on the world market and seek
   *  embassies (Element 4). Others trade only on their own bourse. */
  seeksMarketAndEmbassies: boolean;
  /** Negligent lapse: probability (seeded) that a whole monthly
   *  decision round is skipped. Declared, measurable, in config —
   *  0 for every attentive persona. */
  lapseRate: number;
}

const BALANCED_BUILD: readonly ThemeId[] = [
  'farm', 'well', 'sea', 'house', 'clinic', 'mosque', 'shop', 'school',
];

export const PERSONA_PARAMS: Record<PersonaId, PersonaParams> = {
  // The Steward: wages at the Scale's genesis equilibrium, food cover
  // before any expansion — the ceiling rival of the first ring.
  steward: {
    taxMode: 'take', taxPercent: 15,
    wageFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    buildPriority: BALANCED_BUILD,
    landPerMonth: 2, reserveGold: 150,
    buyFoodBelow: 30, sellFoodAbove: 120,
    materialSpend: true,
    foodCoverDaysBeforeExpansion: 10,
    seeksMarketAndEmbassies: false,
    lapseRate: 0,
  },
  // The Builder: expansion-first, lean treasury, boom-or-thin.
  builder: {
    taxMode: 'take', taxPercent: 20,
    wageFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    buildPriority: ['farm', 'house', 'warehouse_bldg', 'well', 'sea', 'shop', 'clinic', 'school'],
    landPerMonth: 4, reserveGold: 100,
    buyFoodBelow: 15, sellFoodAbove: 90,
    materialSpend: true,
    foodCoverDaysBeforeExpansion: null,
    seeksMarketAndEmbassies: false,
    lapseRate: 0,
  },
  // The Merchant: trade-first, imports food early, embassy-seeker.
  merchant: {
    taxMode: 'take', taxPercent: 15,
    wageFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    buildPriority: ['shop', 'grand_market', 'farm', 'sea', 'house', 'well', 'clinic', 'mosque'],
    landPerMonth: 2, reserveGold: 150,
    buyFoodBelow: 40, sellFoodAbove: 60,
    materialSpend: true,
    foodCoverDaysBeforeExpansion: null,
    seeksMarketAndEmbassies: true,
    lapseRate: 0,
  },
  // The Miser: wage floor at the legal minimum, fat treasury, bleeds
  // citizens slowly. Hoarding is his character, not a subsidy: every
  // consequence lands on him through the same engine.
  miser: {
    taxMode: 'take', taxPercent: 35,
    wageFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    buildPriority: ['farm', 'house'],
    landPerMonth: 0, reserveGold: 800,
    buyFoodBelow: 5, sellFoodAbove: 9999,
    materialSpend: false,
    foodCoverDaysBeforeExpansion: null,
    seeksMarketAndEmbassies: false,
    lapseRate: 0,
  },
  // The Negligent: decisions lapse stochastically (seeded 1-in-5) —
  // the defection source. When he does decide, he is merely minimal.
  negligent: {
    taxMode: 'take', taxPercent: 15,
    wageFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    buildPriority: ['farm', 'well', 'house'],
    landPerMonth: 1, reserveGold: 150,
    buyFoodBelow: 10, sellFoodAbove: 9999,
    materialSpend: false,
    foodCoverDaysBeforeExpansion: null,
    seeksMarketAndEmbassies: false,
    lapseRate: 0.2,
  },
};

/** Kingdom name pool (seeded pick at genesis; a retired kingdom's
 *  name is NEVER reused — DESIGN §1.6.5). */
export const SHADOW_KINGDOM_NAMES_AR: readonly string[] = [
  'مملكة الرمال الذهبية',
  'مملكة الواحة',
  'مملكة النخيل',
  'مملكة السهول',
  'مملكة الميناء',
  'مملكة الجبل',
  'مملكة النهرين',
  'مملكة البادية',
  'مملكة القمر',
  'مملكة الصحراء الخضراء',
  'مملكة المراعي',
  'مملكة الحصاد',
];
