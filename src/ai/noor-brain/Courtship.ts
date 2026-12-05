/**
 * Courtship.ts - a household that was actually formed. NEW FILE.
 *
 * The owner's rule, in his own words: marriage is not a flag that flips. It is a sequence with real gates.
 *
 *   1. THE ASK. The man goes to the girl's household to ask for her, and he goes with his father and his mother only, nobody else. It is a
 *      visit to a house: it costs him something in standing, and her household answers.
 *   2. THE PAPERS. If they say yes, there is a marriage permit from the police office and from the population registry. The police office
 *      is the owner's own naming and is part of the world because he said it; nothing else is added.
 *   3. THE HOUSEHOLD. Then the two of them carry on with their ordinary life. No ceremony, no separate wedding event: the household exists
 *      and life continues.
 *
 * What the layer reads: what he actually has (Life.ts: his trade, what it brings, his skill, his village), what his house stands for, and
 * what her house and she herself weigh in him. What it writes: the record of a household formed, and the bridewealth agreed between the
 * two houses as a claim. It moves no gold: the transfer is the game's `transferGold` and nobody else's.
 *
 * Research behind the shape:
 *  - Marriage is a two-sided bargain over a household, not a lottery: each side brings what it has and weighs what the other brings, and
 *    the terms include a transfer between the households (Becker, "A Theory of Marriage: Part I", Journal of Political Economy 81(4),
 *    1973).
 *  - In an agrarian society that transfer is bridewealth, paid by the groom's people to the bride's, and its size follows the standing of
 *    the two houses rather than a fixed sum (Goody and Tambiah, "Bridewealth and Dowry", 1973).
 *  - The ask is made by the family, not by the man alone, because a marriage joins two houses and the people who answer for him are the
 *    ones who will answer for the bargain (Radcliffe-Brown, "African Systems of Kinship and Marriage", 1950, on the corporate kin group as
 *    the party to a marriage).
 *  - Where a couple lives after it is a real decision: a bride joining the husband's village is the common pattern of settled farming
 *    societies, and it is what moves women between villages (Murdock, "Social Structure", 1949).
 *
 * HONESTY RULES
 *  - No gold moves here; a bridewealth is a claim the game settles with transferGold.
 *  - Nothing existing is touched. Every number is a design choice and says so, unless it is read from the game (villages, trades).
 *  - Deterministic: every draw is a seeded PRNG, so the same town and seed give the same asks and the same answers.
 */
import type { Mind } from './Dialogue';
import { eraHash, eraRng } from './Era';
import { decideMove, type MoveDecision, type OwnLife } from './Movement';
import { fitOfTrade, livelihoodOf, tradeOf, villageOf, VILLAGES, type LifeRecord, type VillageId } from './Life';

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);
const draw = (id: number, seed: number, salt: number) => eraRng(eraHash(id, seed, salt))();

/** What a wife costs a household a month to keep, in the same silver as a mouth in Life.ts. Design choice. */
export const WIFE_SILVER = 8;

export interface Ask {
  accepted: boolean;
  why: string;
  /** what the visit costs him in standing whether or not it is answered well: his name is now in front of a house */
  costInStanding: number;
  bridewealth: number;
}

export interface Papers {
  granted: boolean;
  police: boolean;
  registry: boolean;
  why: string;
}

export interface Wedding {
  year: number;
  husband: number;
  wife: number;
  /** silver the groom's people owe the bride's: a claim the game moves with transferGold */
  bridewealth: number;
  home: VillageId;
  why: string;
}

/** Whether he is in a position to go and ask at all: his own house, a living that carries a wife as well as himself, and the years. */
export function readyToCourt(rec: LifeRecord, m: Mind, wives: number): { ready: boolean; why: string } {
  if (m.age < 18 || m.age > 55) return { ready: false, why: 'not the years for it' };
  if (wives > 0) return { ready: false, why: 'he has a wife' };
  if (rec.father !== null && rec.father !== rec.id && m.age < 22) return { ready: false, why: 'still in his father house' };
  const income = livelihoodOf(rec);
  const cost = WIFE_SILVER * 3; // himself, a wife, and the roof over them
  if (income < cost) return { ready: false, why: `his trade brings ${income} and a household of two would cost ${cost}` };
  return { ready: true, why: `his trade brings ${income} against ${cost} for a household` };
}

/** What the three of them are worth as a house: him, his father and his mother, because those are the ones who go. */
export function houseStanding(sm: Mind, father: Mind | null, mother: Mind | null): number {
  const all = [sm.standing, father?.standing, mother?.standing].filter((x): x is number => typeof x === 'number');
  return all.reduce((a, b) => a + b, 0) / Math.max(1, all.length);
}

/** What her people weigh in him, 0..1. Read off what he actually is: what his trade brings, what his house stands for, his trade's worth. */
export function suitorFit(suitor: LifeRecord, sm: Mind, father: Mind | null, mother: Mind | null, closenessOfFamilies: number): number {
  const trade = tradeOf(suitor.trade);
  const income = livelihoodOf(suitor);
  return clamp01(0.4 * clamp01(income / 120) + 0.3 * houseStanding(sm, father, mother) + 0.15 * clamp01(trade.pay / 110) + 0.15 * closenessOfFamilies);
}

/**
 * What she weighs in him, 0..1: her own reading, which is not her family's. A woman with more of her own say weighs more for herself, and
 * a man in his years with a straight manner and a family hers knows weighs more than one who is neither.
 */
export function herFit(suitor: LifeRecord, sm: Mind, bm: Mind, closeness: number): number {
  const age = sm.age < 20 ? 0.45 : sm.age > 45 ? 0.5 : 0.85;
  const temper = clamp01(0.5 + 0.5 * sm.traits.honesty) * 0.6 + clamp01(0.5 + 0.5 * sm.traits.sociability) * 0.4;
  const base = 0.4 * age + 0.4 * temper + 0.2 * closeness;
  const herOwnSay = 0.2 + 0.4 * bm.boldness; // how much her own reading moves the answer
  return clamp01(herOwnSay * base + (1 - herOwnSay) * 0.35);
}

/** The bridewealth the two houses agree: a base against what his house brings and what hers stands for. Design choice, not a measured sum. */
export function bridewealthFor(suitor: LifeRecord, sm: Mind, bride: LifeRecord, bm: Mind): number {
  const his = 1 + clamp01(sm.standing + suitor.skill) * 0.8 + clamp01(livelihoodOf(suitor) / 120) * 0.6;
  const hers = 1 + clamp01(bm.standing) * 0.6;
  return Math.round(120 * his * hers);
}

/**
 * The ask: he goes to her house with his father and his mother, nobody else. Her household answers on what he brings and what his house
 * stands for; she answers for herself. The visit costs him standing either way, and more when the answer is no, because a refusal is known
 * in a town.
 */
export function askForHer(suitor: LifeRecord, sm: Mind, father: Mind | null, mother: Mind | null, bride: LifeRecord, bm: Mind, closenessOfFamilies: number, seed: number): Ask {
  const bw = bridewealthFor(suitor, sm, bride, bm);
  const family = suitorFit(suitor, sm, father, mother, closenessOfFamilies);
  const her = herFit(suitor, sm, bm, closenessOfFamilies);
  const canPromise = livelihoodOf(suitor) * 6 >= bw; // no house promises more than half a year of what it brings
  if (!canPromise) return { accepted: false, why: `his house could not promise a bridewealth of ${bw}`, costInStanding: 0.03, bridewealth: bw };
  if (family < 0.45) return { accepted: false, why: 'her people did not think he brought enough', costInStanding: 0.05, bridewealth: bw };
  if (her < 0.4) return { accepted: false, why: 'she did not want him', costInStanding: 0.05, bridewealth: bw };
  return { accepted: true, why: `he brought ${livelihoodOf(suitor)} a month and a house worth ${family.toFixed(2)}, and she was willing`, costInStanding: 0.02, bridewealth: bw };
}

/**
 * The papers, after a yes: a marriage permit from the police office and from the population registry. Two gates, and each can refuse for a
 * reason the man can see.
 *   police   - a man with no face left in his village, or with an open feud, is not given the permit
 *   registry - the registry wants a household with an address and a trade that carries it
 */
export function papersFor(suitor: LifeRecord, sm: Mind): Papers {
  const feud = Object.values(sm.bond ?? {}).includes('feud');
  const police = sm.standing >= 0.12 && !feud;
  const registry = livelihoodOf(suitor) >= WIFE_SILVER * 3 && VILLAGES.some((v) => v.id === suitor.village);
  const why = !police ? 'the police office would not give the permit' : !registry ? 'the registry would not register a household it could not see carried' : 'both offices gave their paper';
  return { granted: police && registry, police, registry, why };
}

/**
 * Where the couple lives after it. A bride joins the husband's village where his trade is carried there; where it is not, and hers is, they
 * go to hers, because a household cannot live on a trade with no work in it. Design choice, in the shape of the common residence rule of
 * settled farming societies (Murdock 1949).
 */
export function homeAfterWedding(suitor: LifeRecord, bride: LifeRecord): { home: VillageId; why: string } {
  const hisFit = fitOfTrade(suitor.village, suitor.trade);
  const herFitHere = fitOfTrade(bride.village, suitor.trade);
  if (herFitHere > hisFit + 0.1) return { home: bride.village, why: `they stayed in ${villageOf(bride.village).ar} because there is more work for ${tradeOf(suitor.trade).ar} there` };
  return { home: suitor.village, why: `she came to ${villageOf(suitor.village).ar}, where his trade is` };
}

export type EntryStage = 'no reason' | 'refused at the ask' | 'refused at the papers' | 'entered';
export interface Entry { stage: EntryStage; decision: MoveDecision; ask?: Ask; papers?: Papers }

/**
 * Entering a household as a MOVE under the Movement Standard, not a path of its own. The standard's household rule has to say he moves
 * (a reason in his own life, a recorded cost, the three-year lock) before he may go to the house at all; only then do the ask and the papers
 * run, and they are the means by which that move is made or refused. A refusal still costs him the visit, and the lock starts either way.
 */
export function enterHousehold(L: OwnLife, suitor: LifeRecord, sm: Mind, father: Mind | null, mother: Mind | null, bride: LifeRecord, bm: Mind, closeness: number, seed: number): Entry {
  const decision = decideMove('household', L);
  if (!decision.moves) return { stage: 'no reason', decision };
  const ask = askForHer(suitor, sm, father, mother, bride, bm, closeness, seed);
  if (!ask.accepted) return { stage: 'refused at the ask', decision, ask };
  const papers = papersFor(suitor, sm);
  if (!papers.granted) return { stage: 'refused at the papers', decision, ask, papers };
  return { stage: 'entered', decision, ask, papers };
}
