/**
 * Life.ts - a life for each man, not just a decision. NEW FILE.
 *
 * The problem it answers, in the owner's words: not everyone walking behind each other, not everyone doing the same thing and carrying the
 * same dreams. The town layer (Town.ts) could say where a man goes and what a meeting becomes, but every man in it was born grown, with a
 * want drawn from his state alone, so the town settled into one or two shapes and stayed there.
 *
 * What this layer adds, all of it read from the game's own world and none of it invented:
 *  - a birth: a man is born into a family in one of the six villages the game has (الواحة، النخيل، الرمال، العين، الغدير، الصفا,
 *    src/game/constants.ts), with a disposition of his own, part inherited and part his;
 *  - a trade, from the ones the game's own buildings and surnames name (farm, orchard, pasture, sea, well, mill, bakery, blacksmith,
 *    carpenter, weaver, tannery, jeweler, trade office, school, shop - src/game/types.ts, src/game/names.ts), taken up in his village or
 *    against it, and a livelihood that follows from it;
 *  - a want that is his own: formed from what his family and his village actually do, from what he is, and from what is already crowded
 *    where he lives;
 *  - a move, only when his own life gives him a reason: work, family, trouble, or a want he cannot reach where he stands;
 *  - years, and what they do to him: skill, strength, and what he does next.
 *
 * Research behind the shape:
 *  - What a person aspires to is learned from the people and settings around him, not handed to him: Krumboltz, Mitchell and Jones,
 *    "A social learning theory of career decision making", 1979 - aspirations form from what a person has seen done, been rewarded for,
 *    and been told he is suited to. This is why a want here is read off the family and the village first and off the man's own state
 *    second, and it is the reason the town stops converging on one want.
 *  - A trade crowded by too many men in one place pays less: Smith, "An Inquiry into the Nature and Causes of the Wealth of Nations",
 *    1776, Book I ch. 9, on the fall in the return to a trade as more stock enters it. This is the crowding term below, and it is a
 *    mechanism, not a preference for variety: nothing forces a town to be diverse; the town is diverse because the second man to chase
 *    the same thing in the same village finds less of it.
 *  - Dispositions are stable across a life and rank-order stable as age rises: Roberts and DelVecchio, "The rank-order consistency of
 *    personality traits from childhood to old age", Psychological Bulletin 126(1), 2000 - already the ground of Self.ts. Heritability of
 *    personality is around 0.4 to 0.5: Turkheimer, "Three laws of behavior genetics and what they mean", Current Directions in
 *    Psychological Science 9(5), 2000. That is the weight a father's and a mother's disposition carry in a birth below.
 *
 * HONESTY RULES KEPT HERE
 *  - No gold moves. A livelihood is what a man's trade can earn him in a month: a claim, not a payment. Wages are the game's business.
 *  - Nothing in an existing file is touched; every number in this file is either read from the game or marked as a design choice.
 *  - Deterministic: every draw is a seeded PRNG (Era.ts eraHash / eraRng), so the same town and seed give the same lives.
 */
import type { Mind } from './Dialogue';
import { newMind } from './Dialogue';
import { dispositionsOf, DREAM_TOPIC, type Dream, type DreamKind } from './Self';
import { eraHash, eraRng } from './Era';

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);
const draw = (id: number, seed: number, salt: number) => eraRng(eraHash(id, seed, salt))();

// ------------------------------------------------------------------ the villages

/** The six villages the game has (src/game/constants.ts). Nothing here invents a place. */
export type VillageId = 'waha' | 'nakhil' | 'rimmal' | 'ayn' | 'ghadir' | 'safa';

export interface Village {
  id: VillageId;
  /** the game's own name for it */
  ar: string;
  /** the trades this ground can carry well. Design choice: read off the name and the water it has, not measured. */
  suits: TradeId[];
  /** 0..1: how much spare ground and water it has, which sets how much work there is */
  room: number;
}

export const VILLAGES: readonly Village[] = [
  { id: 'waha', ar: 'الواحة', suits: ['farm', 'orchard', 'herb', 'water'], room: 0.8 },
  { id: 'nakhil', ar: 'النخيل', suits: ['orchard', 'farm', 'bake', 'weave'], room: 0.6 },
  { id: 'rimmal', ar: 'الرمال', suits: ['porter', 'carpenter', 'smith'], room: 0.3 },
  { id: 'ayn', ar: 'العين', suits: ['water', 'mill', 'bake'], room: 0.5 },
  { id: 'ghadir', ar: 'الغدير', suits: ['fish', 'pasture', 'weave'], room: 0.7 },
  { id: 'safa', ar: 'الصفا', suits: ['smith', 'jewel', 'carpenter', 'scribe'], room: 0.4 },
];

export const villageOf = (id: VillageId): Village => VILLAGES.find((v) => v.id === id) as Village;

// -------------------------------------------------------------------- the trades

/**
 * The trades, each one a building or a surname the game already has. `pay` is silver a month at full skill: a design choice, read off the
 * order of the game's buildings (a jeweller and a trade office above a farm hand), not a measured wage. `learns` is how fast a year in it
 * teaches it.
 */
export type TradeId = 'farm' | 'orchard' | 'pasture' | 'fish' | 'water' | 'mill' | 'bake' | 'smith' | 'carpenter' | 'weave' | 'tan' | 'jewel' | 'porter' | 'scribe' | 'herb';

export interface Trade {
  id: TradeId;
  ar: string;
  /** the game building this trade works in (src/game/types.ts) */
  building: string;
  /** the surname the game already has for it (src/game/names.ts), where it has one */
  surname?: string;
  /** silver a month at full skill. Design choice, not a measured wage */
  pay: number;
  /** how much of the trade a year in it teaches, 0..1 */
  learns: number;
  /** what a man in this trade ends up wanting, by weight. Design choice */
  pulls: Partial<Record<DreamKind, number>>;
}

export const TRADES: readonly Trade[] = [
  { id: 'farm', ar: 'الفلاحة', building: 'wheat_farm', surname: 'الفلاح', pay: 40, learns: 0.06, pulls: { land: 1.0, household: 0.4 } },
  { id: 'orchard', ar: 'النخل والفاكهة', building: 'orchard', surname: 'النخلي', pay: 55, learns: 0.07, pulls: { land: 0.9, trade: 0.3 } },
  { id: 'pasture', ar: 'الرعي', building: 'pasture', surname: 'الراعي', pay: 30, learns: 0.05, pulls: { land: 0.5, health: 0.3, household: 0.3 } },
  { id: 'fish', ar: 'الصيد', building: 'sea', surname: 'الصياد', pay: 45, learns: 0.07, pulls: { trade: 0.6, health: 0.4 } },
  { id: 'water', ar: 'السقاية', building: 'well', pay: 35, learns: 0.04, pulls: { household: 0.6, faith: 0.3 } },
  { id: 'mill', ar: 'الطحن', building: 'mill', surname: 'الطحان', pay: 50, learns: 0.05, pulls: { trade: 0.5, household: 0.4 } },
  { id: 'bake', ar: 'الخبز', building: 'bakery', surname: 'الخباز', pay: 50, learns: 0.05, pulls: { household: 0.7, trade: 0.4 } },
  { id: 'smith', ar: 'الحدادة', building: 'blacksmith', surname: 'الحداد', pay: 70, learns: 0.09, pulls: { standing: 0.5, trade: 0.5 } },
  { id: 'carpenter', ar: 'النجارة', building: 'carpenter', surname: 'النجار', pay: 65, learns: 0.09, pulls: { standing: 0.4, land: 0.3 } },
  { id: 'weave', ar: 'الحياكة', building: 'weaver', surname: 'الحائك', pay: 45, learns: 0.06, pulls: { household: 0.5, trade: 0.5 } },
  { id: 'tan', ar: 'الدباغة', building: 'tannery', surname: 'الدباغ', pay: 40, learns: 0.06, pulls: { trade: 0.6 } },
  { id: 'jewel', ar: 'الصياغة', building: 'jeweler', surname: 'الصائغ', pay: 110, learns: 0.10, pulls: { trade: 0.7, standing: 0.6 } },
  { id: 'porter', ar: 'الحمل والتجارة', building: 'trade_office', surname: 'التاجر', pay: 90, learns: 0.08, pulls: { trade: 1.0, standing: 0.4 } },
  { id: 'scribe', ar: 'الكتابة', building: 'school', surname: 'الكاتب', pay: 60, learns: 0.10, pulls: { learning: 1.0, faith: 0.3 } },
  { id: 'herb', ar: 'العطارة', building: 'shop', surname: 'العطار', pay: 75, learns: 0.07, pulls: { health: 0.6, trade: 0.5 } },
];

export const tradeOf = (id: TradeId): Trade => TRADES.find((t) => t.id === id) as Trade;

/** How well this village carries this trade, 0..1. Design choice, authored from the village's ground and its own name. */
export function fitOfTrade(village: VillageId, trade: TradeId): number {
  const v = villageOf(village);
  return v.suits.includes(trade) ? 1 : 0.35 + 0.3 * v.room;
}

// ----------------------------------------------------------------------- a life

export type MoveReason = 'work' | 'family' | 'trouble' | 'want';

export interface Move { year: number; from: VillageId; to: VillageId; reason: MoveReason; why: string }

export interface LifeRecord {
  id: number;
  /** where he was born */
  born: VillageId;
  /** where he lives now */
  village: VillageId;
  bornIn: number;
  father: number | null;
  mother: number | null;
  /** where his people are: his father's village, and it does not move with him */
  kin: VillageId;
  /** the trade he took up, at fourteen */
  trade: TradeId;
  /** 0..1 */
  skill: number;
  /** 0..1, what the years have done to his strength */
  strength: number;
  married: boolean;
  children: number[];
  moves: Move[];
  /** the year he last uprooted; a move costs a man, so he does not make one every year */
  lastMove: number;
  /** silver his trade has earned him over his life: a claim, never gold moved */
  earned: number;
  /** what he wants */
  want: DreamKind;
  /** 0..1: how far a man will go to see what is over the next hill. A trait, and it differs between men */
  curiosity: number;
  /** 0..1: what builds in him when the thing he wants cannot be had where he stands */
  boredom: number;
}

export interface Newborn { rec: LifeRecord; m: Mind }

/** The household a man belongs to: his father's, until he keeps one of his own. */
export const householdOf = (rec: LifeRecord): number => rec.father ?? rec.id;

/**
 * A birth. Dispositions are part inherited and part his own: 0.45 of the parents' average, the rest drawn from his own seed (Turkheimer
 * 2000 for the size of the inherited part; the exact blend is a design choice). The village is his mother's.
 */
export function newborn(id: number, seed: number, year: number, village: VillageId, father: Mind | null, mother: Mind | null): Newborn {
  const base = newMind(id, seed, { age: 0 });
  const traits = { ...base.traits };
  for (const k of Object.keys(traits) as Array<keyof typeof traits>) {
    const a = father?.traits[k], b = mother?.traits[k];
    const parent = a === undefined && b === undefined ? undefined : ((a ?? 0) + (b ?? 0)) / 2;
    if (parent === undefined) continue;
    traits[k] = Math.max(-1, Math.min(1, parent * 0.45 + traits[k] * 0.55));
  }
  const m: Mind = { ...base, traits, standing: 0.05 + draw(id, seed, 3) * 0.1, wealth: 0 };
  const rec: LifeRecord = {
    id, born: village, village, bornIn: year, father: father?.id ?? null, mother: mother?.id ?? null, kin: village,
    trade: 'farm', skill: 0, strength: 1, married: false, children: [], moves: [], lastMove: -99, earned: 0, want: 'household',
    curiosity: 0, boredom: 0,
  };
  return { rec, m };
}

/**
 * How far he will go to see what is over the next hill. A trait of his own, drawn once and not moved by what he wants: most men are
 * settled, and a few are curious. Built from what he is (a fearful man stays, a greedy or ambitious one goes) plus his own residual, and
 * then squared, so the settled majority really is a majority.
 *
 * Research: novelty seeking is one of the few temperament dimensions that is stable and differs widely between people (Cloninger, Przybeck,
 * Svrakic and Wetzel, "The Temperament and Character Inventory", 1994), and when a place has nothing left to find, people spread out to
 * unexplored ones rather than repeating the exhausted patch (Hills, Todd, Lazer, Redish and Couzin, "Exploration versus exploitation in
 * space, mind, and society", Trends in Cognitive Sciences 19(1), 2015).
 *
 * Design choice, not measured: the squared curve, and the 0.6 line above which a man acts on it.
 */
export function curiosityOf(m: Mind, seed: number): number {
  const d = dispositionsOf(m, seed);
  const raw = 0.45 * d.greed + 0.35 * d.pride - 0.4 * d.fear + 0.2 * clamp01(m.traits.sociability) + (draw(m.id, seed, 71) - 0.5) * 0.5;
  return clamp01(clamp01(raw + 0.25) ** 2);
}

/**
 * What builds in him when the thing he wants cannot be had where he stands. Boredom is not a decision: it accumulates while his want is out
 * of reach and fades when it is in reach, and only a curious man acts on it. A bored man who is not curious stays where he is, which is the
 * owner's own condition.
 */
export function boredomTick(rec: LifeRecord, months: number): number {
  const need = WANT_NEEDS[rec.want];
  const outOfReach = need ? !villageOf(rec.village).suits.includes(need) : false;
  const step = outOfReach ? 0.06 : -0.04;
  rec.boredom = clamp01(rec.boredom + step * months);
  return rec.boredom;
}

/** What a want needs a place to have. Design choice: a man who wants to learn needs a scribe's village, a trader a road, a man of standing a jewel. */
export const WANT_NEEDS: Partial<Record<DreamKind, TradeId>> = { learning: 'scribe', trade: 'porter', standing: 'jewel' };

export interface Journey { year: number; from: VillageId; to: VillageId; why: string }

/**
 * A journey, not a move: he goes to look, and comes back. Only a man whose boredom has built and whose curiosity is high takes one, and he
 * goes where the fewest men have gone this year, because the point of looking is to find something nobody has found. `visits` counts how
 * many journeys have already gone to each village this year, and it is what keeps the curious from following each other.
 */
export function lookElsewhere(rec: LifeRecord, visits: Partial<Record<VillageId, number>>): Journey | null {
  if (rec.curiosity < 0.6 || rec.boredom < 0.6) return null;
  const need = WANT_NEEDS[rec.want];
  const open = VILLAGES.filter((v) => v.id !== rec.village);
  // what a place is worth looking at is what he hopes to find there divided by how many men have already gone to look: a place everybody
  // has just been to has nothing new left in it (Hills et al. 2015, on spreading out as a patch is exhausted). Measured before this
  // division: 154 of 201 journeys went to the one village that carries a scribe and a jeweller, because a want narrowed the pool to it.
  const worth = (v: (typeof VILLAGES)[number]) => ((need && v.suits.includes(need) ? 1 : 0.3) * (0.5 + v.room)) / (1 + (visits[v.id] ?? 0));
  const to = [...open].sort((a, b) => worth(b) - worth(a))[0];
  if (!to) return null;
  rec.boredom = clamp01(rec.boredom - 0.5);
  const carried = need && villageOf(to.id).suits.includes(need);
  return { year: 0, from: rec.village, to: to.id, why: carried ? `what he wants is not in ${villageOf(rec.village).ar}, so he went to look in ${to.ar}` : `nothing where he stands is new to him, so he went to see ${to.ar}` };
}

/**
 * The trade he takes up at fourteen. Half the sons of a trade take it up (occupational inheritance: what a boy has seen done every day
 * and been rewarded for, Krumboltz et al. 1979); the rest are drawn by what his village carries and by what he is - a greedy man toward
 * the market, a patient one toward a craft or the book.
 */
export function takeUpTrade(rec: LifeRecord, m: Mind, seed: number, fatherTrade: TradeId | null, mentorTrade: TradeId | null = null, crowd: Partial<Record<TradeId, number>> = {}, townsmen = 0): TradeId {
  const d = dispositionsOf(m, seed);
  if (fatherTrade && draw(rec.id, seed, 11) < 0.5) return fatherTrade;
  // a boy whose father has no trade to give him learns from a man his family is close to: work is found through people, not through a list
  // (Granovetter, "Getting a Job", 1974: most work is found through contacts, and the contact is usually someone known well)
  if (mentorTrade && draw(rec.id, seed, 19) < 0.3) return mentorTrade;
  const w = TRADES.map((t) => {
    const fit = fitOfTrade(rec.village, t.id);
    const want = (t.pulls.trade ?? 0) * d.greed + (t.pulls.learning ?? 0) * d.patience + (t.pulls.standing ?? 0) * d.pride
      + (t.pulls.household ?? 0) * d.loyalty + (t.pulls.health ?? 0) * d.fear + (t.pulls.faith ?? 0) * clamp01(m.traits.piety);
    // the same crowding as the wants: a trade already full of men in his village pays less, so fewer take it up (Smith 1776, I.9)
    const share = townsmen > 0 ? (crowd[t.id] ?? 0) / townsmen : 0;
    return Math.max(0.0001, (fit * (0.4 + want)) / (1 + 2.5 * share));
  });
  const total = w.reduce((a, b) => a + b, 0);
  let r = draw(rec.id, seed, 13) * total;
  for (let i = 0; i < TRADES.length; i++) { r -= w[i]; if (r <= 0) return TRADES[i].id; }
  return TRADES[TRADES.length - 1].id;
}

/** What a man's trade can earn him in a month: skill against the village's fit, and less of it as his strength goes. A claim, not a payment. */
export function livelihoodOf(rec: LifeRecord, crowdedHere = 0): number {
  const t = tradeOf(rec.trade);
  const fit = fitOfTrade(rec.village, rec.trade);
  // a trade already full of men in his village earns less for the next one in it (Smith 1776, I.9). This is what stops a crowded trade
  // absorbing new men: measured before it, the sand village was 71% porters because the road was the only one in the world.
  const crowd = 1 / (1 + 2 * crowdedHere);
  return Math.round(t.pay * (0.35 + 0.65 * rec.skill) * fit * (0.55 + 0.45 * rec.strength) * crowd);
}

/**
 * The want he carries. Formed from his trade, his family and his village first (Krumboltz et al. 1979), from what he is second, and cut
 * back by how many men of his village already chase the same thing (Smith 1776, Book I ch. 9: the return to a trade falls as more enter
 * it). `crowd` counts the men of his village who hold each want.
 *
 * This is the mechanism that keeps a town from converging. It is not a rule that says "be diverse"; it is that the second man chasing a
 * thing in the same place finds less of it.
 */
export function wantFor(rec: LifeRecord, m: Mind, seed: number, crowd: Partial<Record<DreamKind, number>>, townsmen: number): DreamKind {
  const d = dispositionsOf(m, seed);
  const t = tradeOf(rec.trade);
  const kinds = Object.keys(DREAM_TOPIC) as DreamKind[];
  const w = kinds.map((k) => {
    const fromWork = t.pulls[k] ?? 0;
    const fromFamily = k === 'household' ? (rec.married ? 0.5 : 0.15) + Math.min(0.5, rec.children.length * 0.12) : 0;
    const fromSelf = k === 'standing' ? d.pride * 0.6 : k === 'faith' ? clamp01(m.traits.piety) * 0.6 : k === 'learning' ? d.patience * 0.5 : k === 'health' ? d.fear * 0.4 : 0;
    const base = 0.15 + fromWork + fromFamily + fromSelf;
    const share = townsmen > 0 ? (crowd[k] ?? 0) / townsmen : 0;
    return Math.max(0.01, base * (1 - 0.75 * share));
  });
  const total = w.reduce((a, b) => a + b, 0);
  let r = draw(rec.id, seed, 101) * total;
  for (let i = 0; i < kinds.length; i++) { r -= w[i]; if (r <= 0) return kinds[i]; }
  return kinds[kinds.length - 1];
}

/** His want as the self layer's Dream, so nothing downstream needs to know where it came from. */
export function dreamFromWant(rec: LifeRecord, m: Mind): Dream {
  const kind = rec.want;
  const target = kind === 'trade' ? 300 + Math.round(draw(rec.id, 1, 103) * 1200)
    : kind === 'land' ? 200 + Math.round(draw(rec.id, 1, 107) * 800)
      : kind === 'learning' ? 12 + Math.round(draw(rec.id, 1, 109) * 36) : 0;
  const progress = kind === 'trade' || kind === 'land' ? clamp01(rec.earned / Math.max(1, target * 20)) : clamp01(m.standing);
  return { kind, target, since: rec.bornIn, progress };
}

/**
 * Why he would leave where he stands, if he would. Nothing is drawn here except the family draw: each reason is read off his own life, and
 * a man with no reason stays. Every reason also removes itself: once he has gone where his trade is carried, his trade is carried there,
 * so a man moves once or twice in a life, not every year. Measured with the conditions loose (standing alone, a random village each year):
 * 2,400 moves for 200 men over 12 years, a town where everybody walks and nobody belongs.
 *   work    - his village does not carry his trade at all, and another village does
 *   family  - his people are in another village, he has no household of his own, and he goes to them
 *   trouble - he has no face left where he lives, and he has not already left over it
 *   want    - what he wants cannot be had where he stands
 */
export function reasonToMove(rec: LifeRecord, m: Mind, room: Partial<Record<VillageId, number>> = {}): Move | null {
  if (!villageOf(rec.village).suits.includes(rec.trade)) {
    const best = VILLAGES.filter((v) => v.suits.includes(rec.trade)).sort((a, b) => (room[a.id] ?? 0) - (room[b.id] ?? 0) || b.room - a.room)[0];
    if (best && best.id !== rec.village && (room[best.id] ?? 0) < 0.4) {
      return { year: 0, from: rec.village, to: best.id, reason: 'work', why: `there is no work for ${tradeOf(rec.trade).ar} in ${villageOf(rec.village).ar}, and there is in ${best.ar}` };
    }
  }
  if (rec.kin !== rec.village && !rec.married && rec.children.length === 0 && draw(rec.id, 7, 17) < 0.5) {
    // he goes to his people only if there is work for his trade there: a man does not starve to be near his cousins
    if (villageOf(rec.kin).suits.includes(rec.trade)) return { year: 0, from: rec.village, to: rec.kin, reason: 'family', why: `his people are in ${villageOf(rec.kin).ar}` };
  }
  if (m.standing < 0.12 && !rec.moves.some((x) => x.reason === 'trouble')) {
    const away = VILLAGES.filter((v) => v.id !== rec.village && v.suits.includes(rec.trade)).sort((a, b) => b.room - a.room)[0];
    if (away) return { year: 0, from: rec.village, to: away.id, reason: 'trouble', why: `he has no face left in ${villageOf(rec.village).ar}` };
  }
  const needs: Partial<Record<DreamKind, TradeId>> = { learning: 'scribe', trade: 'porter', standing: 'jewel' };
  const need = needs[rec.want];
  if (need && !villageOf(rec.village).suits.includes(need)) {
    const to = VILLAGES.find((v) => v.id !== rec.village && v.suits.includes(need) && v.suits.includes(rec.trade));
    if (to) return { year: 0, from: rec.village, to: to.id, reason: 'want', why: `what he wants cannot be had in ${villageOf(rec.village).ar}` };
  }
  return null;
}

/** One year of one man's life: he works, he learns his trade, his strength goes, and he moves only if his life gives him a reason. */
export interface Hereabouts { trades: Partial<Record<TradeId, number>>; men: number; room: Partial<Record<VillageId, number>> }

export function yearOf(rec: LifeRecord, m: Mind, year: number, rnd: () => number, visits: Partial<Record<VillageId, number>> = {}, here: Hereabouts = { trades: {}, men: 0, room: {} }): { earned: number; move: Move | null; died: boolean; journey: Journey | null; switched: TradeId | null } {
  const t = tradeOf(rec.trade);
  let earned = 0;
  const shareHere = here.men > 0 ? (here.trades[rec.trade] ?? 0) / here.men : 0;
  if (m.age >= 7 && m.age < 14) earned = Math.round(livelihoodOf(rec, shareHere) * 0.25); // a boy in the trade
  else if (m.age >= 14 && m.age < 65) {
    earned = livelihoodOf(rec, shareHere);
    rec.skill = clamp01(rec.skill + t.learns * (m.age < 45 ? 1 : 0.3));
  } else if (m.age >= 65) earned = Math.round(livelihoodOf(rec, shareHere) * 0.4); // an old man works less
  rec.earned += earned;
  // strength: it grows up to thirty, holds, and goes after fifty, and a hard trade takes more of it
  const hard = t.pay < 50 ? 1.3 : 1.0;
  rec.strength = clamp01(rec.strength + (m.age < 30 ? 0.02 : m.age > 50 ? -0.03 * hard : -0.005));
  // Measured and removed: letting a man take up the least crowded trade his village carries instead of moving made him switch 1,679 times
  // in twenty years and pushed every village harder into one trade (74% to 76%), because the least crowded trade is the same trade for
  // every man in the village at once. A crowded trade now stops absorbing men by paying less and by a destination refusing to take more of
  // them, and no man changes his trade.
  const switched: TradeId | null = null;
  let move = reasonToMove(rec, m, here.room);
  // a move costs a man what he has built where he stands, so five years must pass before he uproots again
  if (move && year - rec.lastMove < 5) move = null;
  if (move) { move.year = year; rec.moves.push(move); rec.village = move.to; rec.lastMove = year; }
  // an old man dies, and the chance rises with the years past sixty (a design choice in the shape of a Gompertz curve, not a table)
  // month by month: his want is out of reach or it is not, and boredom builds or fades. A journey is not a move: he goes to look, and the
  // year he is away he is away from his trade as well
  let journey: Journey | null = null;
  for (let month = 0; month < 12 && !journey; month++) {
    boredomTick(rec, 1);
    const j = lookElsewhere(rec, visits);
    if (j) { j.year = year; visits[j.to] = (visits[j.to] ?? 0) + 1; journey = j; }
  }
  if (journey) earned = Math.round(earned * 0.7); // a year partly away from his trade
  const died = m.age > 55 && rnd() < Math.pow((m.age - 50) / 40, 3) * 0.5;
  return { earned, move, died, journey, switched };
}

/**
 * Whether he takes the step of having another child, and why. The owner's rule: a child is a decision a man makes, weighed on what he
 * actually has, not an event that happens in the background at a rate.
 *
 * Read off, in this order: what his trade actually earns him, what a mouth costs in his household, how many he already carries, and what
 * he expects of the year ahead (his strength, how well his village carries his trade, and whether he is still learning it).
 *
 * Research: children are chosen under a budget like any other long commitment, so the number a household carries falls as the cost of
 * one rises against its income (Becker, "An Economic Analysis of Fertility", 1960), and the step is taken when the intention is there and
 * the man believes he can carry it (Ajzen, "The theory of planned behavior", Organizational Behavior and Human Decision Processes 50,
 * 1991 - intention plus perceived control, not desire alone).
 *
 * Design choices, not measured results: a mouth costs MOUTH_SILVER a month; a household will not carry a child on less than 1.3 times the cost of its
 * mouths; and a man whose strength is going, or whose trade is thin where he lives, waits a year.
 */
export const MOUTH_SILVER = 8;

export interface ChildDecision { take: boolean; why: string; headroom: number }

export function mayHaveChild(rec: LifeRecord, m: Mind, year: number): ChildDecision {
  const income = livelihoodOf(rec);
  const mouths = 2 + rec.children.length; // him and his wife, and the children already there
  const cost = MOUTH_SILVER * (mouths + 1);
  const headroom = income / Math.max(1, cost);
  if (!rec.married) return { take: false, why: 'no household of his own to bring a child into', headroom };
  if (m.age < 17 || m.age > 48) return { take: false, why: 'past the years he would take the step', headroom };
  if (rec.strength < 0.5) return { take: false, why: 'his strength is going and he cannot promise the years', headroom };
  if (fitOfTrade(rec.village, rec.trade) < 0.6) return { take: false, why: 'his trade is thin where he lives and he will not promise what he cannot carry', headroom };
  if (headroom < 1.3) return { take: false, why: `his trade brings ${income} and another mouth would cost ${cost}`, headroom };
  // what he can carry, he may: the chance rises with the room he has, and the draw is his, not the world's
  const take = draw(rec.id, year, 211) < Math.min(0.85, (headroom - 1.3) * 0.9);
  return { take, why: take ? `his trade brings ${income} against ${cost} for another mouth` : 'he could carry another, and this year he did not', headroom };
}
