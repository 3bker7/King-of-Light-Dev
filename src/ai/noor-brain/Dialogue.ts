/**
 * Dialogue: what a character means, before any word is chosen, and what a
 * conversation changes afterward.
 *
 * NEW FILE. Imports NoorBrain (trust update, rng, loss aversion), Thinking and
 * Deliberation. Speech.ts turns a Meaning into words; this file never makes text.
 *
 * SHAPE. Meaning first, words second: content is decided from the speaker's
 * state, then realised. That is the two-stage NLG pipeline of Reiter and Dale,
 * "Building Natural Language Generation Systems" (CUP 2000,
 * https://www.cambridge.org/core/books/building-natural-language-generation-systems/0AE70C709A9BFBDC80B349B2D22A78CD):
 * content determination (here) then realisation (Speech.ts).
 *
 * WHAT A LINE CARRIES. act, topic, stance, amount, sincere, and (optionally)
 * what the speaker wants, offers, threatens, or promises. The game acts on
 * these, never on the text. The Meaning is the line.
 *
 * WHAT A CONVERSATION CHANGES (applyMeaning, tickPromises):
 *  - listener's opinion on the topic moves by Deliberation.persuade
 *  - listener's trust moves by NoorBrain.updateTrust (Axelrod tit-for-tat with
 *    forgiveness, already in the model); a promise kept raises it, broken cuts it
 *    at 2.25x the climb (the loss aversion already in the model)
 *  - a promise is written into both ledgers and must be settled by its due month
 *  - grudge and gratitude accumulate and decay slowly
 *  - a feud forms when grudge crosses FEUD_AT; an alliance when two people agree
 *    to a pact and trust each other above ALLY_TRUST
 *
 * AUTHORED (design choice, not a measured result): FEUD_AT, ALLY_TRUST,
 * GRUDGE_DECAY, GRATITUDE_DECAY, LIE_FEAR, the act effect sizes below.
 */
import { updateTrust, makeRng, hashInts, type Traits, type CultureReading } from './NoorBrain';
import { persuade } from './Deliberation';
import { thinkChance } from './Thinking';
import { deferenceOf, PLAYER_STANDING } from './Deference';
import {
  moralOf, newConduct, witness, hearAbout, appraisal, respectFor, fearOf, topicWeight, candorOf, taboo, TABOO_AT, GUILT_RESENTMENT, SOFT_SHRINK, LEGITIMACY,
  futilityOf, learnVoice, fadeVoice, fadeFresh, refreshFresh, FUTILITY_SPREAD,
  type VoiceRecord, type RefreshKind, type Conduct, type MoralWeights, type Candor,
} from './Morals';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number): number => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

export const KING = 0; // the player-king's id in every mind's ledgers

export type Act = 'greet' | 'ask' | 'inform' | 'praise' | 'complain' | 'petition' | 'offer' | 'promise' | 'threaten' | 'refuse' | 'agree' | 'concede' | 'thank' | 'warn' | 'insult';
export type Topic = 'tax' | 'wages' | 'food' | 'safety' | 'justice' | 'trade' | 'land' | 'kin' | 'faith' | 'pact' | 'king' | 'general';
export const TOPICS: readonly Topic[] = ['tax', 'wages', 'food', 'safety', 'justice', 'trade', 'land', 'kin', 'faith', 'pact', 'king', 'general'];

export interface Meaning {
  act: Act;
  topic: Topic;
  /** for or against the topic or the listener, -1..1 */
  stance: number;
  /** size of what is asked, offered or threatened, 0..1 */
  amount: number;
  /** false when the speaker says other than what he believes */
  sincere: boolean;
  wants?: { topic: Topic; amount: number };
  offers?: { topic: Topic; amount: number };
  threatens?: { kind: 'leave' | 'withhold' | 'feud' | 'complain_up' | 'strike'; amount: number };
  promise?: { topic: Topic; amount: number; dueIn: number };
  /** how candidly he said it (Morals.candorOf) and the guilt of a forced pleasing answer */
  candor?: Candor;
  guilt?: number;
  /** he is referring back to something said earlier on this topic */
  recalls?: { month: number; act: Act };
  /** reasons the character chose this, for the log */
  why: string[];
}

export interface PromiseRec { by: number; to: number; topic: Topic; amount: number; madeAt: number; dueAt: number; settled: null | boolean }

export interface Mind {
  id: number;
  age: number;
  traits: Traits;
  culture: CultureReading;
  /** 0..1 */
  standing: number;
  /** 0..1 */
  stubbornness: number;
  statusDrive: number;
  wealth: number;
  /** -1..1 per person; KING for the player-king */
  trustIn: Record<number, number>;
  grudge: Record<number, number>;
  gratitude: Record<number, number>;
  /** current opinion and the first (innate) opinion, per topic, -1..1 */
  opinion: Record<Topic, number>;
  opinion0: Record<Topic, number>;
  /** what the person wants on each topic, -1..1 (own interest) */
  interest: Record<Topic, number>;
  /** grammatical gender of the speaker, for Arabic first-person forms */
  female: boolean;
  /** moral weights per foundation (Morals.ts), derived from traits and culture plus a personal residual */
  moral: MoralWeights;
  /** 0..1, how much he dares say the true thing to someone above him */
  boldness: number;
  /** what he has seen or been told of each person's conduct, per foundation. His own view of anyone, the king included. */
  conduct: Record<number, Conduct>;
  /** last exchange per topic: when, what was said, with whom, how many times */
  talked: Partial<Record<Topic, { month: number; act: Act; with: number; count: number }>>;
  /** how fresh his respect for each person is, 0..1 (1 = just refreshed). Missing = 1. */
  fresh: Record<number, number>;
  /** per listener: tries at speaking up that were heard or ignored (Morals.learnVoice) */
  voice: Record<number, VoiceRecord>;
  /** a grievance he has voiced and not yet seen answered: topic -> to whom, when */
  voiced: Partial<Record<Topic, { to: number; month: number }>>;
  promises: PromiseRec[];
  bond: Record<number, 'ally' | 'feud'>;
  /** how well he knows each person, 0..1, its own axis (Closeness.ts). Missing means: no history yet. */
  closeness: Record<number, number>;
  /** words heard, for alignment (Speech.ts) */
  heard: Record<string, number>;
  /** words and phrases this person has said, counts */
  said: Record<string, number>;
}

export const FEUD_AT = 0.7;
export const ALLY_TRUST = 0.5;
export const GRUDGE_DECAY = 0.97;
export const GRATITUDE_DECAY = 0.95;
export const LIE_FEAR = 0.5;

const zeroTopics = (): Record<Topic, number> => Object.fromEntries(TOPICS.map((t) => [t, 0])) as Record<Topic, number>;

export function newMind(id: number, seed: number, over: Partial<Mind> = {}): Mind {
  const rng = makeRng(hashInts(seed, id, 9001));
  const sym = () => rng() * 2 - 1;
  const base: Mind = {
    id, age: 30,
    traits: { generosity: sym(), sociability: sym(), ambition: sym(), honesty: sym(), piety: sym() },
    culture: { dims: {} },
    standing: rng(), stubbornness: 0.2 + 0.6 * rng(), statusDrive: rng(), wealth: rng(),
    trustIn: {}, grudge: {}, gratitude: {},
    opinion: zeroTopics(), opinion0: zeroTopics(), interest: zeroTopics(),
    female: rng() < 0.5, moral: undefined as unknown as MoralWeights, boldness: rng(), conduct: {}, talked: {}, fresh: {}, voice: {}, voiced: {},
    promises: [], bond: {}, heard: {}, said: {}, closeness: {},
  };
  for (const t of TOPICS) { const o = sym() * 0.5; base.opinion[t] = o; base.opinion0[t] = o; base.interest[t] = sym(); }
  const merged: Mind = { ...base, ...over };
  if (!over.moral) merged.moral = moralOf(id, seed, merged.traits, merged.culture);
  return merged;
}

/** His own ledger of someone's conduct. Created on first use. */
export function ledgerFor(m: Mind, who: number): Conduct { return (m.conduct[who] ??= newConduct()); }
/** How he judges someone's conduct by his own values, -1..1. */
export const appraisalOf = (m: Mind, who: number): number => appraisal(m.moral, m.conduct[who]);
/** His respect for someone, 0..1. Not trust. */
export const respectOf = (m: Mind, who: number, standing: number): number => respectFor(m.moral, m.conduct[who], standing, m.fresh[who] ?? 1);
/** Learned futility toward a listener: his own record with him, plus a share of what he has learned with everyone else. */
export function futilityToward(m: Mind, who: number): number {
  const own = futilityOf(m.voice[who]);
  const others = Object.entries(m.voice).filter(([k]) => Number(k) !== who).map(([, r]) => futilityOf(r));
  const spread = others.length ? others.reduce((a, b) => a + b, 0) / others.length : 0;
  return clamp01(m.voice[who] ? own * (1 - FUTILITY_SPREAD) + spread * FUTILITY_SPREAD : spread * FUTILITY_SPREAD * 2);
}
/** A kind of refreshment reaches his respect for someone. */
export function refreshRespect(m: Mind, who: number, kind: RefreshKind, scale = 1): void { m.fresh[who] = refreshFresh(m.fresh[who] ?? 1, kind, scale); }
/** Someone did a favour to `beneficiary`: everyone who respects the beneficiary gives a little back to the benefactor. */
export function favourTo(minds: Iterable<Mind>, benefactor: number, beneficiary: number, standingOf: (id: number) => number): void {
  for (const m of minds) if (m.id !== benefactor && m.id !== beneficiary) refreshRespect(m, benefactor, 'favour_to_respected', respectOf(m, beneficiary, standingOf(beneficiary)));
}

export const dim = (m: Mind, k: string): number => m.culture.dims[k] ?? 0.5;
export const trustOf = (m: Mind, who: number): number => m.trustIn[who] ?? (dim(m, 'generalizedTrust') * 2 - 1) * 0.5;

/** How much the speaker fears the listener: power distance times the listener's standing. Used by honesty (LIE_FEAR). */
export function fear(m: Mind, listenerStanding: number, listenerId = -1): number { return fearOf(dim(m, 'powerDistance'), listenerStanding, listenerId === -1 ? 0 : trustOf(m, listenerId)); }

export interface Context {
  month: number;
  seed: number;
  /** listener's standing, 0..1 (the player is always the top of the world, Deference.ts) */
  listenerStanding: number;
  /** the listener's standing as the world reports it, when it differs from the one speech uses (the player's does) */
  standingAsIs?: number;
  /** is anyone else watching */
  watched: number;
}

/**
 * What the speaker lets himself say about a topic. Four things decide it, each
 * from a separate mechanism (Morals.ts): what he believes, how far an
 * authority-minded person presumes a ruler right (his authority weight times
 * his respect for the listener), how much he dares (boldness and outrage
 * against fear), and his honesty. The outcome is a candor, never a hidden flag.
 */
function statedStance(m: Mind, topic: Topic, listenerId: number, ctx: Context, why: string[]): { stance: number; sincere: boolean; candor: Candor; guilt: number } {
  let believed = m.opinion[topic];
  const respect = respectOf(m, listenerId, ctx.listenerStanding);
  // legitimacy: the more he holds authority sacred and respects the listener, the more he presumes a ruler's way right (sincerely)
  if (ctx.listenerStanding >= 0.8) {
    const k = clamp01(m.moral.authority * respect);
    believed = (1 - k) * believed + k * LEGITIMACY;
    if (k > 0.3) why.push(`holds authority dear (${m.moral.authority.toFixed(2)}) and respects him (${respect.toFixed(2)}): presumes the ruler right`);
  }
  // fear of the king is what he feels times how much deference he actually gives him: a failing king is answered more frankly
  const f = fear(m, ctx.listenerStanding, listenerId) * (listenerId === KING ? deferenceOf(m, ctx.standingAsIs ?? ctx.listenerStanding) : 1);
  const outrage = clamp01(Math.max(0, -m.opinion[topic]) * topicWeight(m.moral, topic));
  const fut = futilityToward(m, listenerId);
  const c = candorOf({ boldness: m.boldness, honesty: m.traits.honesty, fear: f, outrage, above: ctx.listenerStanding > m.standing, futility: fut });
  if (fut > 0.2) why.push(`has learned speaking up to him is pointless (${fut.toFixed(2)})`);
  why.push(`dare ${c.dare.toFixed(2)} (boldness ${m.boldness.toFixed(2)}, outrage ${outrage.toFixed(2)}, fear ${f.toFixed(2)}, futility ${fut.toFixed(2)}): ${c.kind}`);
  if (c.kind === 'frank') return { stance: believed, sincere: true, candor: c.kind, guilt: 0 };
  if (c.kind === 'softened') return { stance: believed * (1 - SOFT_SHRINK * c.softness), sincere: true, candor: c.kind, guilt: 0 };
  // the pleasing answer: approval of whatever the listener is thought to want
  return { stance: 0.6 * Math.max(0.3, Math.abs(believed)), sincere: false, candor: c.kind, guilt: c.guilt };
}

export function grievanceOf(m: Mind, who: number, topic: Topic): number {
  const base = clamp01(m.grudge[who] ?? 0);
  // a topic grievance: he judges the topic badly (opinion below zero) and cares about it; culture anger raises it
  const ang = m.culture.angers ? Math.max(0, ...Object.values(m.culture.angers)) : 0.5;
  return clamp01(base * 0.6 + Math.max(0, -m.opinion[topic]) * Math.abs(m.interest[topic]) * 0.8 * (0.5 + 0.5 * ang) + Math.max(0, -m.opinion[topic]) * 0.2);
}

/**
 * Decide what to mean. `incoming` is what was just said to this character
 * (null when he speaks first). `listenerId` is who he is speaking to (KING or a
 * person). Everything that moves the decision is written into `why`.
 */
export function respond(m: Mind, listenerId: number, incoming: Meaning | null, ctx0: Context, skipGreet = false): Meaning {
  // the player is the highest standing in the world, whatever the kingdom's own standing reads (Deference.ts)
  const ctx: Context = listenerId === KING ? { ...ctx0, listenerStanding: PLAYER_STANDING, standingAsIs: ctx0.listenerStanding } : ctx0;
  const why: string[] = [];
  const trust = trustOf(m, listenerId);
  const grat = clamp01(m.gratitude[listenerId] ?? 0);
  const grudge = clamp01(m.grudge[listenerId] ?? 0);
  const rep = (appraisalOf(m, listenerId) + 1) / 2; // his own view of the listener, from what he has seen and heard
  const respect = respectOf(m, listenerId, ctx.listenerStanding);
  const topic: Topic = incoming ? incoming.topic : pickTopic(m, listenerId, ctx);
  const interestHere = m.interest[topic];
  why.push(`trust ${trust.toFixed(2)}, respect ${respect.toFixed(2)}, gratitude ${grat.toFixed(2)}, grudge ${grudge.toFixed(2)}, repute as he knows it ${rep.toFixed(2)}, own interest on ${topic} ${interestHere.toFixed(2)}`);
  const warmth = clamp((trust + 1) / 2 * 0.5 + grat * 0.3 + rep * 0.2 - grudge * 0.6, -1, 1);
  const st = statedStance(m, topic, listenerId, ctx, why);
  const prior = m.talked[topic];
  const mk = (act0: Act, extra: Partial<Meaning> = {}): Meaning => {
    let act = act0;
    const tb = taboo(m.moral, act, topic, ctx.listenerStanding, m.standing, listenerId === KING);
    if (tb) { why.push(tb.why); act = tb.instead as Act; }
    // V3.1067: a softened act must be actually milder — drop the
    // threat payload it carried (insult->complain kept feud). The
    // same holds for a hostile payload aimed at the king by an
    // authority-minded man under a non-taboo act (refuse kept
    // feud/complain_up). Complaint pressure (leave) is untouched.
    const hostileToKing = listenerId === KING && m.moral.authority >= TABOO_AT
      && (extra.threatens?.kind === 'feud' || extra.threatens?.kind === 'complain_up');
    const { threatens, ...rest } = extra;
    return { act, topic, stance: st.stance, amount: 0.3, sincere: st.sincere, candor: st.candor, guilt: st.guilt, recalls: prior && ctx.month - prior.month <= 6 && prior.with === listenerId ? { month: prior.month, act: prior.act } : undefined, why, ...rest, ...(threatens && !tb && !hostileToKing ? { threatens } : {}) };
  };

  if (!incoming) {
    const g = grievanceOf(m, listenerId, topic);
    // a man who gives the king little deference complains to him sooner: contempt shows as the act, not as the register
    const gate = 0.45 * (listenerId === KING ? deferenceOf(m, ctx.standingAsIs ?? ctx.listenerStanding) : 1);
    if (g > gate && trust > -0.5) return mk('petition', { stance: -g, amount: g, wants: { topic, amount: g }, sincere: true });
    if (g > gate) return mk('complain', { stance: -g, amount: g, threatens: g > 0.7 ? { kind: 'leave', amount: g } : undefined, sincere: true });
    if (grat > 0.3) return mk('thank', { stance: grat, amount: grat, sincere: true });
    if (!skipGreet && warmth > 0.3 && m.traits.sociability > 0) return mk('greet', { stance: warmth });
    return mk('inform', { stance: m.opinion[topic] });
  }

  switch (incoming.act) {
    case 'greet': if (!skipGreet) return respond(m, listenerId, null, ctx, true); // the greeting is answered by getting to the point
    // falls through for a greeting answered twice
    case 'praise': {
      // praise from someone distrusted is read as flattery
      const flatter = incoming.act === 'praise' && trust < 0;
      if (flatter) why.push('distrusts the speaker: reads the praise as flattery');
      return flatter ? mk('inform', { stance: -0.2 }) : mk(warmth > 0 ? 'greet' : 'inform', { stance: warmth });
    }
    case 'ask': {
      // a character who distrusts the king and has a grievance does not just answer: he airs it (and may say he will leave)
      const g = grievanceOf(m, listenerId, topic);
      if (g > 0.45 && trust < 0 && st.sincere) return mk('complain', { stance: -g, amount: g, sincere: true, threatens: g > 0.7 ? { kind: 'leave', amount: g } : undefined });
      return mk('inform', { amount: 0.5 });
    }
    case 'offer': case 'promise': {
      // interest is the direction he wants on this topic; the offer's stance is the direction it moves it
      const value = incoming.amount * interestHere * (incoming.stance < 0 ? -1 : 1);
      // a promise from a person with a record of broken ones is discounted
      const broken = m.promises.filter((p) => p.by === listenerId && p.settled === false).length;
      const kept = m.promises.filter((p) => p.by === listenerId && p.settled === true).length;
      const credit = incoming.act === 'promise' ? clamp01((kept + 1) / (kept + broken * 2.25 + 1)) : 1; // broken counts 2.25x: the model's loss aversion
      const score = value * credit + 0.3 * trust - 0.4 * grudge;
      why.push(`worth to him ${value.toFixed(2)} x credit ${credit.toFixed(2)}, trust ${trust.toFixed(2)}`);
      if (score > 0.2) return mk('thank', { stance: clamp01(score), amount: incoming.amount, sincere: true });
      if (score > -0.05) return mk('concede', { stance: 0, amount: incoming.amount * 0.5, wants: { topic, amount: Math.min(1, incoming.amount * 1.5) } });
      return mk('refuse', { stance: score, amount: incoming.amount });
    }
    case 'threaten': case 'warn': {
      const yields = clamp01(fear(m, ctx.listenerStanding) * (1 - m.stubbornness));
      why.push(`yield pull ${yields.toFixed(2)} (fear x pliancy)`);
      if (yields > 0.35) return mk('agree', { stance: -0.2, sincere: false, amount: incoming.amount });
      return mk('refuse', { stance: -0.8, amount: incoming.amount, threatens: m.traits.honesty > 0 ? { kind: 'complain_up', amount: 0.4 } : { kind: 'feud', amount: 0.5 } });
    }
    case 'insult': return mk('insult', { stance: -0.8, amount: 0.6, threatens: { kind: 'feud', amount: 0.4 } });
    case 'thank': return mk('greet', { stance: warmth });
    case 'complain': case 'petition': {
      return mk(m.traits.generosity > 0 && trust > 0 ? 'concede' : 'inform', { amount: 0.4 });
    }
    case 'refuse': return mk(m.stubbornness > 0.5 ? 'refuse' : 'concede', { amount: 0.4 });
    case 'agree': case 'concede': return mk('thank', { stance: 0.3, amount: 0.3 });
    case 'inform': {
      // the persuasion route: does this move his opinion; he answers in kind
      const near = Math.abs(incoming.stance - m.opinion[topic]);
      return mk(near < 0.3 ? 'agree' : 'inform', { stance: m.opinion[topic] });
    }
  }
}

/** The topic he raises when he speaks first: what he cares about most and has most to say on. */
export function pickTopic(m: Mind, listenerId: number, ctx: Context): Topic {
  let best: Topic = 'general', bv = -1;
  for (const t of TOPICS) {
    const v = Math.abs(m.interest[t]) * (0.5 + Math.abs(m.opinion[t])) + grievanceOf(m, listenerId, t) * 0.5 + 1e-6 * ((hashInts(ctx.seed, m.id, TOPICS.indexOf(t), ctx.month) % 1000) / 1000);
    if (v > bv) { bv = v; best = t; }
  }
  return best;
}

/**
 * Apply a line to the listener's mind, and to the speaker's ledgers. Returns
 * a list of what changed, for the log and the UI.
 */
export function applyMeaning(speaker: Mind, listener: Mind, line: Meaning, ctx: Context): string[] {
  const out: string[] = [];
  const rng = makeRng(hashInts(ctx.seed, speaker.id, listener.id, ctx.month, 5));
  // 0. his own record of the exchange, by topic; and the cost of a pleasing lie to an honest man
  speaker.talked[line.topic] = { month: ctx.month, act: line.act, with: listener.id, count: (speaker.talked[line.topic]?.count ?? 0) + 1 };
  listener.talked[line.topic] = { month: ctx.month, act: line.act, with: speaker.id, count: (listener.talked[line.topic]?.count ?? 0) + 1 };
  // 0a. voice: the listener spoke up to this speaker earlier and is now answered, or his words are noted as unanswered
  const pending = listener.voiced[line.topic];
  if (pending && pending.to === speaker.id) {
    const heard = line.act === 'concede' || line.act === 'promise' || line.act === 'agree' || line.act === 'offer' || line.act === 'thank';
    const ignored = line.act === 'refuse' || line.act === 'insult' || line.act === 'threaten';
    if (heard || ignored) { listener.voice[speaker.id] = learnVoice(listener.voice[speaker.id], heard); delete listener.voiced[line.topic]; out.push(heard ? 'he was heard, and speaking up seems worth it again' : 'he spoke up and was brushed off'); }
  }
  if ((line.act === 'complain' || line.act === 'petition' || line.act === 'warn') && line.candor !== 'pleasing_guilty' && line.candor !== 'pleasing_smooth') speaker.voiced[line.topic] = { to: listener.id, month: ctx.month };
  // 0a'. he saw this person, so his respect is refreshed a little: presence, and a public word when others watched
  refreshRespect(listener, speaker.id, 'presence');
  if (ctx.watched > 0.5 && (line.act === 'inform' || line.act === 'promise' || line.act === 'praise')) refreshRespect(listener, speaker.id, 'public_word', ctx.watched);
  if (line.guilt && line.guilt > 0) {
    speaker.grudge[listener.id] = clamp01((speaker.grudge[listener.id] ?? 0) + GUILT_RESENTMENT * line.guilt);
    out.push('he said it against his own belief, and it sits badly');
  }
  // 0b. talk about the king is hearsay about his conduct, weighed by how far the listener trusts the speaker
  if (line.topic === 'king' && (line.act === 'inform' || line.act === 'complain' || line.act === 'praise' || line.act === 'warn')) {
    hearAbout(ledgerFor(listener, KING), { authority: line.stance * 0.5, fairness: line.stance }, trustOf(listener, speaker.id));
    out.push('what he has heard of the king has changed');
  }
  // 1. opinion: persuasion
  if (line.act === 'inform' || line.act === 'petition' || line.act === 'complain' || line.act === 'warn' || line.act === 'agree' || line.act === 'offer') {
    const thinks = thinkChance({ stakes: Math.abs(listener.interest[line.topic]), surprise: Math.abs(line.stance - listener.opinion[line.topic]) / 2, slack: 0.5, needForClosure: dim(listener, 'uncertaintyAvoidance') });
    const before = listener.opinion[line.topic];
    const r = persuade(
      { thinks, stubbornness: listener.stubbornness, powerDistance: dim(listener, 'powerDistance'), opinion: before },
      { position: line.stance, quality: 0.5 + 0.3 * (line.sincere ? 1 : -1), interestFit: listener.interest[line.topic] * Math.sign(line.stance || 1), identityFit: line.topic === 'faith' ? listener.traits.piety * Math.sign(line.stance || 1) : 0, speakerStanding: speaker.standing, trust: trustOf(listener, speaker.id) },
    );
    listener.opinion[line.topic] = r.opinion;
    if (Math.abs(r.opinion - before) > 1e-6) out.push(`opinion on ${line.topic} ${before.toFixed(2)} -> ${r.opinion.toFixed(2)}`);
    if (r.reactance) out.push('pushed back harder (it clashed with who he is)');
  }
  // 2. promises are written into both ledgers
  if (line.act === 'promise' && line.promise) {
    const rec: PromiseRec = { by: speaker.id, to: listener.id, topic: line.promise.topic, amount: line.promise.amount, madeAt: ctx.month, dueAt: ctx.month + line.promise.dueIn, settled: null };
    speaker.promises.push(rec); listener.promises.push(rec);
    out.push(`promise on ${rec.topic}, due month ${rec.dueAt}`);
  }
  // 3. thanks and insults move gratitude and grudge
  if (line.act === 'thank') { listener.gratitude[speaker.id] = clamp01((listener.gratitude[speaker.id] ?? 0) + 0.05 * line.amount); }
  if (line.act === 'insult' || (line.act === 'threaten' && line.threatens)) {
    const g = (listener.grudge[speaker.id] ?? 0) + 0.25 * (line.threatens?.amount ?? 0.5) * (1 + dim(listener, 'reciprocity') * 0.5);
    listener.grudge[speaker.id] = clamp01(g);
    listener.trustIn[speaker.id] = updateTrust(trustOf(listener, speaker.id), false, rng, 0);
    out.push(`grudge ${listener.grudge[speaker.id].toFixed(2)}`);
  }
  // 4. a refused petition is a grievance against the one who refused
  if (line.act === 'refuse') {
    speaker.grudge[listener.id] = clamp01((speaker.grudge[listener.id] ?? 0) + 0.08 * Math.max(0.2, line.amount));
  }
  // 5. agreement to a pact, both trusting: alliance. Both ways.
  if (line.topic === 'pact' && (line.act === 'agree' || line.act === 'thank' || line.act === 'concede')) {
    if (trustOf(listener, speaker.id) > ALLY_TRUST && trustOf(speaker, listener.id) > ALLY_TRUST) {
      speaker.bond[listener.id] = 'ally'; listener.bond[speaker.id] = 'ally'; out.push('alliance formed');
    }
  }
  // 6. feud
  for (const [a, b] of [[speaker, listener], [listener, speaker]] as const) {
    if ((a.grudge[b.id] ?? 0) >= FEUD_AT && a.bond[b.id] !== 'feud') { a.bond[b.id] = 'feud'; out.push(`${a.id} now feuds with ${b.id}`); }
  }
  // 7. what he hears he starts to say (alignment, Speech.ts reads `heard`)
  return out;
}

/**
 * Settle promises due by `month`. `delivered(p)` is the game's answer to
 * "was it kept". Kept: trust climbs and gratitude rises. Broken: trust
 * falls at 2.25x, the promisee's grudge grows, and the king's repute drops
 * in every mind that knew (reputation is carried by the caller).
 */
export function tickPromises(minds: ReadonlyMap<number, Mind>, month: number, delivered: (p: PromiseRec) => boolean, seed: number): { kept: number; broken: number; log: string[] } {
  let kept = 0, broken = 0;
  const log: string[] = [];
  const done = new Set<PromiseRec>();
  for (const m of minds.values()) {
    for (const p of m.promises) {
      if (p.settled !== null || p.dueAt > month || done.has(p)) continue;
      done.add(p);
      const ok = delivered(p);
      p.settled = ok;
      const to = minds.get(p.to);
      const by = minds.get(p.by);
      if (to) {
        const rng = makeRng(hashInts(seed, p.by, p.to, month, 6));
        to.trustIn[p.by] = updateTrust(trustOf(to, p.by), ok, rng, 0.1);
        if (ok) to.gratitude[p.by] = clamp01((to.gratitude[p.by] ?? 0) + 0.15 * (0.5 + p.amount));
        else { to.grudge[p.by] = clamp01((to.grudge[p.by] ?? 0) + 0.3); }
        // he saw it: a kept word honours loyalty and fairness, a broken one wrongs both (counted 2.25x inside witness)
        witness(ledgerFor(to, p.by), ok ? { loyalty: 1, fairness: 0.5 } : { loyalty: -1, fairness: -1 });
        if (ok) refreshRespect(to, p.by, 'fair_act');
      }
      void by;
      if (ok) kept++; else broken++;
      log.push(`promise by ${p.by} to ${p.to} on ${p.topic}: ${ok ? 'kept' : 'broken'}`);
    }
  }
  return { kept, broken, log };
}

/** Monthly fade. Grudges and thanks fade, slowly; they never fade to a hard zero in one step. */
export function fadeFeelings(m: Mind): void {
  for (const k of Object.keys(m.grudge)) m.grudge[Number(k)] *= GRUDGE_DECAY;
  for (const k of Object.keys(m.gratitude)) m.gratitude[Number(k)] *= GRATITUDE_DECAY;
  for (const k of Object.keys(m.conduct)) m.fresh[Number(k)] = fadeFresh(m.fresh[Number(k)] ?? 1, m.moral, m.conduct[Number(k)]);
  for (const k of Object.keys(m.voice)) m.voice[Number(k)] = fadeVoice(m.voice[Number(k)]);
}
