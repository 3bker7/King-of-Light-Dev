/**
 * Era layer: the prevailing current of the world.
 *
 * NEW FILE, imports nothing. The problem it solves is the one a long game
 * always hits: month 200 feels like month 20. A kingdom's economy is not a
 * fixed machine. New things come into the world, and they change what people
 * value, what they spend on, what work is worth, what a ruler can tax, and
 * what a kingdom is afraid of.
 *
 * WHY IT IS NOT "TECHNOLOGY". Noor Al-Shaab is a desert-kingdom economy: farms,
 * water, caravans, crafts, scribes, a market and a ruler's diwan. Dropping
 * modern machines into it would break the world for the sake of a mechanic.
 * The equivalent that fits is a PRACTICE THAT CHANGES HOW THE ECONOMY WORKS:
 * a way of keeping accounts, a way of lifting water, a road that moves. Each
 * is as large an event for this world as a new industry is for ours, and the
 * research behind the shape of it is general purpose technology and diffusion
 * of innovations, not any particular invention (see docs section F).
 *
 * HOW IT SPREADS (the important part):
 *   - nothing switches on globally. Each kingdom has its own adoption number,
 *     0..1, and it moves by the model's own logic: fit to that kingdom, the
 *     culture's resistance, and contagion from neighbours that already took
 *     it up (Rogers; Granovetter thresholds; Bass-style contagion).
 *   - early adopters gain: the effects are read at that kingdom's adoption, so
 *     a kingdom at 0.7 trades at a different price and pays different wages
 *     than its neighbour at 0.1.
 *   - resisters pay: the world price and the world wage drift toward the
 *     adopters' level, so the resister is squeezed between old costs and new
 *     prices instead of being punished by a script.
 *   - it is felt before it is named. `visibility` rises with adoption, and
 *     `named()` stays false until enough of daily life shows it. No popup, no
 *     announcement: the player sees cheaper bread, busier scribes, a new kind
 *     of complaint, and only later hears a name for it.
 *   - it can also die back. If the fit disappears (a road closes, water runs
 *     short), adoption decays, and the practice fades without a ceremony.
 *
 * DETERMINISM: every draw is a seeded PRNG. Same seed, same history.
 */

// ---------------------------------------------------------------- basics

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

/** FNV-1a + mulberry32, the same family as src/game/rng.ts (kept local so this file imports nothing). */
export function eraHash(...ints: number[]): number {
  let h = 0x811c9dc5;
  for (const n of ints) {
    let v = Math.trunc(n) >>> 0;
    for (let i = 0; i < 4; i++) {
      h ^= v & 0xff;
      h = Math.imul(h, 0x01000193);
      v >>>= 8;
    }
  }
  return h >>> 0;
}
export function eraRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------ what it changes

/** Kinds of work in this economy. A current changes what each is worth. */
export type WorkKind = 'farm' | 'water' | 'porter' | 'craft' | 'scribe' | 'trade';

export interface CurrentEffects {
  /** push on the price of the staple basket, -1..1 (negative is cheaper) */
  prices: number;
  /** push on the going wage, -1..1 */
  wages: number;
  /** how the worth of each kind of work shifts, -1..1 */
  workWorth: Partial<Record<WorkKind, number>>;
  /** how much wider the taxable base gets, 0..1 */
  taxBase: number;
  /** push on the conditions Culture.ts reads (these are the real second-order effects) */
  conditions: { trust?: number; inequality?: number; tradeContact?: number; prosperity?: number; hardship?: number };
  /** what a little extra money goes to, added to the culture's own weights */
  spendShift: Partial<Record<string, number>>;
  /** extra demand for hands, 0..1 (a new practice needs people) */
  newJobs: number;
}

/** What a kingdom looks like from here, as far as fit is concerned. All 0..1. */
export interface KingdomReading {
  id: string;
  literacy: number;
  courts: number; // strength of a place where a written claim is settled
  tradeContact: number;
  water: number; // water available for irrigation
  roads: number;
  wealth: number; // mean wealth, normalised against the world median
  culture: { dims: Record<string, number> };
}

const dim = (c: { dims: Record<string, number> }, d: string) => clamp01(c.dims[d] ?? 0.5);
const lean = (c: { dims: Record<string, number> }, d: string) => (dim(c, d) - 0.5) * 2;

export interface Current {
  id: string;
  nameAr: string;
  nameEn: string;
  /** what it is, in the world's own words */
  what: string;
  /** 0..1 how well it fits a kingdom as it is now */
  fit: (k: KingdomReading) => number;
  /** 0..1 how much this culture pushes back */
  resistance: (c: { dims: Record<string, number> }) => number;
  /** effects at full adoption; everything is read scaled by that kingdom's adoption */
  effects: CurrentEffects;
  /** what a subject notices first, in order, as adoption grows */
  signs: string[];
  /** what it opens for a ruler */
  rulerOptions: string[];
  /** what people start to fear once it is common */
  fears: string[];
}

/**
 * The first three currents. They are deliberately of different kinds, so the
 * world does not have "one technology tree": one is a way of knowing (records),
 * one is a way of getting more from the land (water), one is a way of moving
 * goods (a road). Each changes a different part of the economy, and each is
 * resisted by a different kind of culture.
 */
export const CURRENTS: readonly Current[] = [
  {
    id: 'written_ledger',
    nameAr: 'الدفتر المكتوب',
    nameEn: 'the written ledger',
    what: 'Accounts, receipts and claims kept in writing, and a diwan that can read them. A promise no longer needs a witness who remembers it.',
    fit: (k) => clamp01(0.45 * k.literacy + 0.35 * k.courts + 0.2 * k.tradeContact),
    // Writing down what is owed makes strangers accountable, which is exactly what a
    // tight, low-trust culture is uneasy about (Gelfand tightness; Hofstede UAI).
    resistance: (c) => clamp01(0.5 * dim(c, 'uncertaintyAvoidance') + 0.3 * (1 - dim(c, 'generalizedTrust')) + 0.2 * dim(c, 'tightness')),
    effects: {
      prices: -0.06, wages: 0.08, workWorth: { scribe: 0.7, trade: 0.25, craft: 0.05, porter: -0.15, water: -0.05, farm: 0 },
      taxBase: 0.45, conditions: { trust: 0.12, tradeContact: 0.15, prosperity: 0.06 }, spendShift: { education: 0.2 }, newJobs: 0.3,
    },
    signs: [
      'a few merchants keep a written book instead of calling a witness',
      'the diwan starts asking for a receipt, not an oath',
      'scribes are busy and charge more',
      'a dispute is settled by showing a page',
      'people who cannot read start paying someone to read for them',
    ],
    rulerOptions: ['tax what the books show instead of counting heads', 'keep a register of land and debts', 'settle disputes by document'],
    fears: ['those who cannot read are quietly pushed out of the market', 'a ruler who keeps the only book knows too much'],
  },
  {
    id: 'saqiya',
    nameAr: 'الساقية',
    nameEn: 'the water wheel',
    what: 'A wheel turned by an animal lifts water into a channel, so a field that needed four hands now needs one and an ox.',
    fit: (k) => clamp01(0.55 * k.water + 0.25 * k.wealth + 0.2 * (k.culture.dims.workEthic ?? 0.5)),
    // It costs capital up front and pays back over years: uneasy and impatient cultures resist.
    resistance: (c) => clamp01(0.45 * dim(c, 'uncertaintyAvoidance') + 0.3 * (1 - dim(c, 'riskTolerance')) + 0.25 * (1 - dim(c, 'workEthic'))),
    effects: {
      prices: -0.12, wages: 0.02, workWorth: { farm: 0.45, water: -0.6, craft: 0.2, porter: 0.05, trade: 0.05, scribe: 0 },
      taxBase: 0.2, conditions: { prosperity: 0.18, inequality: 0.15, hardship: -0.12 }, spendShift: { housing: 0.1 }, newJobs: 0.15,
    },
    signs: [
      'one farmer waters a field that used to take a whole family',
      'an ox and a wheel cost more than a family can gather alone',
      'water carriers look for other work',
      'grain is cheaper at the market, and the smallholder is in debt for the wheel',
    ],
    rulerOptions: ['lend for a wheel and take a share of the crop', 'tax land by what it yields, not by its size', 'dig a channel to make more land worth a wheel'],
    fears: ['the smallholder ends up owing the man who owns the wheel', 'a dry year ruins everyone who borrowed for one'],
  },
  {
    id: 'new_road',
    nameAr: 'درب القوافل',
    nameEn: 'the shifted caravan road',
    what: 'A caravan road now runs through this kingdom instead of the next one. Goods, strangers and news arrive without anyone deciding to trade more.',
    fit: (k) => clamp01(0.5 * k.roads + 0.3 * k.tradeContact + 0.2 * (1 - Math.abs(0.5 - k.wealth) * 2)),
    // A road brings outsiders, and tight cultures dislike what outsiders do to the street.
    resistance: (c) => clamp01(0.4 * dim(c, 'tightness') + 0.35 * (1 - dim(c, 'hospitality')) + 0.25 * dim(c, 'homeAttachment')),
    effects: {
      prices: -0.1, wages: 0.1, workWorth: { porter: 0.5, trade: 0.6, craft: 0.25, farm: -0.1, water: 0, scribe: 0.1 },
      taxBase: 0.35, conditions: { tradeContact: 0.3, prosperity: 0.1, trust: 0.05 }, spendShift: { travel_goods: 0.25 }, newJobs: 0.4,
    },
    signs: [
      'more strangers in the market, and a few stay',
      'porters and brokers are in demand and their pay rises',
      'imported goods are cheaper than last year',
      'the toll gate earns more than the fields around it',
      'people complain that the young copy the strangers',
    ],
    rulerOptions: ['charge a toll', 'build a rest house and a market at the gate', 'send a caravan of your own'],
    fears: ['if the road moves again the whole kingdom is poorer overnight', 'too many strangers, too fast'],
  },
];

export const CURRENTS_BY_ID: Readonly<Record<string, Current>> = Object.fromEntries(CURRENTS.map((c) => [c.id, c]));

// ---------------------------------------------------------------- state

export interface EraState {
  month: number;
  /** the current the world is moving toward right now */
  currentId: string;
  /** months since it first appeared */
  age: number;
  /** 0..1 how much of daily life already shows it (mean adoption, damped by age) */
  visibility: number;
  /** per kingdom adoption, 0..1; a missing kingdom is 0 */
  adoption: Record<string, number>;
  /** currents already used up, so the world does not repeat itself */
  spent: string[];
  /** month it got a name in the world; undefined while it is only felt */
  namedMonth?: number;
}

export const ERA_NAMING_VISIBILITY = 0.35;
export const ERA_MIN_AGE = 60; // months before the world can move to the next current
export const ERA_SATURATION = 0.6;

export function startEra(currentId = CURRENTS[0].id, month = 0): EraState {
  return { month, currentId, age: 0, visibility: 0, adoption: {}, spent: [], namedMonth: undefined };
}

/** Mean adoption across the kingdoms that have a reading, 0..1. */
export function meanAdoption(s: EraState, ids?: readonly string[]): number {
  const keys = ids ?? Object.keys(s.adoption);
  if (!keys.length) return 0;
  let sum = 0;
  for (const k of keys) sum += clamp01(s.adoption[k] ?? 0);
  return sum / keys.length;
}

/** True once enough of daily life shows the practice that people have a name for it. */
export function named(s: EraState): boolean {
  return s.namedMonth !== undefined;
}

/**
 * One month of the world's current for one kingdom. Pure: the same reading,
 * state and seed give the same next adoption.
 *
 *   dA/dt ~ (fit, discounted by resistance, plus contagion) * A * (1 - A)
 * which is the classic S-curve. The floor term is what starts it: a very good
 * fit produces the first few adopters without anybody deciding for the world.
 * A practice with no fit and no adopters stays at zero for ever, and one whose
 * fit disappears decays instead of snapping off.
 */
export function adoptionStep(a: number, fit: number, resistance: number, contagion: number, rng: () => number, rateScale = 1): number {
  const useful = clamp01(fit * (1 - 0.8 * clamp01(resistance)));
  const cur = clamp01(a);
  if (useful < 0.1 && cur < 0.05) return cur;
  // Early adopters are not a switch: any kingdom where the practice is not
  // useless produces a few curious ones at a rate that rises with how useful
  // it looks. A kingdom where it is useless (or its culture refuses it) stays
  // at zero for ever, which is the honest outcome for a resister.
  const seedChance = clamp01((useful - 0.1) / 0.5) * 0.02;
  const seed = cur < 0.02 ? seedChance * (0.5 + rng()) : 0;
  const rate = (0.05 + 0.3 * useful + 0.18 * clamp01(contagion)) * clamp(rateScale, 0.05, 5);
  const logistic = rate * cur * (1 - cur);
  const decay = useful < 0.12 ? -0.02 * cur : 0;
  return clamp01(cur + seed + logistic + decay);
}

export interface EraStepInput {
  month: number;
  seed: number;
  kingdoms: readonly KingdomReading[];
  /** contagion: for each kingdom id, the mean adoption of the kingdoms it is in contact with */
  contacts: Readonly<Record<string, number>>;
  /** measurement dial only: 1 is the shipped rate, used to compare diffusion speeds. Never set by the game. */
  rateScale?: number;
}

/** Advance the world's current by one month. Returns a new state; never mutates the input. */
export function stepEra(s: EraState, input: EraStepInput): EraState {
  const cur = CURRENTS_BY_ID[s.currentId];
  if (!cur) return { ...s, month: input.month };
  const adoption = { ...s.adoption };
  for (const k of input.kingdoms) {
    const rng = eraRng(eraHash(input.seed, input.month, k.id.length, Math.round(k.literacy * 1000)));
    const fit = clamp01(cur.fit(k));
    adoption[k.id] = adoptionStep(adoption[k.id] ?? 0, fit, clamp01(cur.resistance(k.culture)), input.contacts[k.id] ?? 0, rng, input.rateScale ?? 1);
  }
  const vis = meanAdoption({ ...s, adoption });
  const age = s.age + 1;
  const namedMonth = s.namedMonth ?? (vis >= ERA_NAMING_VISIBILITY ? input.month : undefined);
  return { ...s, month: input.month, age, adoption, visibility: clamp01(vis * (1 - Math.exp(-age / 6))), namedMonth };
}

/**
 * Whether the world is ready to move to the next current, and which one. The
 * order is fixed and the choice is deterministic: this is world history, not a
 * dice roll the player can reload. A current only retires once it is old and
 * widespread, so the world never stacks novelties faster than people can live
 * through them.
 */
export function nextCurrent(s: EraState): Current | undefined {
  if (s.age < ERA_MIN_AGE) return undefined;
  if (meanAdoption(s) < ERA_SATURATION) return undefined;
  return CURRENTS.find((c) => c.id !== s.currentId && !s.spent.includes(c.id));
}

/** Move to the next current: the old one is retired into `spent`, adoption starts again from zero. */
export function retireInto(s: EraState, next: Current, month: number): EraState {
  return { month, currentId: next.id, age: 0, visibility: 0, adoption: {}, spent: [...s.spent, s.currentId], namedMonth: undefined };
}

// ------------------------------------------------------- reading the effects

/** Effects of the current at one kingdom's adoption, everything scaled 0..1 by that adoption. */
export function effectsAt(currentId: string, adoption: number): CurrentEffects {
  const cur = CURRENTS_BY_ID[currentId];
  const a = clamp01(adoption);
  const zero: CurrentEffects = { prices: 0, wages: 0, workWorth: {}, taxBase: 0, conditions: {}, spendShift: {}, newJobs: 0 };
  if (!cur) return zero;
  const e = cur.effects;
  const workWorth: Partial<Record<WorkKind, number>> = {};
  for (const k of Object.keys(e.workWorth) as WorkKind[]) workWorth[k] = (e.workWorth[k] ?? 0) * a;
  const conditions: CurrentEffects['conditions'] = {};
  for (const k of Object.keys(e.conditions) as (keyof CurrentEffects['conditions'])[]) conditions[k] = (e.conditions[k] ?? 0) * a;
  const spendShift: Record<string, number> = {};
  for (const k of Object.keys(e.spendShift)) spendShift[k] = (e.spendShift[k] ?? 0) * a;
  return { prices: e.prices * a, wages: e.wages * a, workWorth, taxBase: e.taxBase * a, conditions, spendShift, newJobs: e.newJobs * a };
}

/** The signs a subject can actually see at this adoption, in the order they appear. */
export function visibleSigns(currentId: string, adoption: number): string[] {
  const cur = CURRENTS_BY_ID[currentId];
  if (!cur) return [];
  const a = clamp01(adoption);
  const n = Math.floor(a * cur.signs.length + 1e-9);
  return cur.signs.slice(0, n);
}

/**
 * What the resister pays. The world's price and wage drift toward the adopters'
 * level, so a kingdom that ignores a current is squeezed rather than punished
 * by script: `worldLevel` is the adoption-weighted mean across kingdoms.
 */
export function resisterSqueeze(worldLevel: number, ownAdoption: number): { priceGap: number; wageGap: number } {
  const gap = clamp01(worldLevel) - clamp01(ownAdoption);
  return { priceGap: gap * 0.12, wageGap: -gap * 0.1 };
}

/** Plain reading for a debug panel: the current, how far it has gone, and whether it has a name yet. */
export function eraSummary(s: EraState): string {
  const cur = CURRENTS_BY_ID[s.currentId];
  const name = named(s) ? cur?.nameEn ?? s.currentId : 'an unnamed change';
  return `${name} | age ${s.age}m | visible ${s.visibility.toFixed(2)} | mean adoption ${meanAdoption(s).toFixed(2)}`;
}
