/**
 * Charisma, impressions and contradiction. Shared by players and NPCs: every speaker
 * has a SocialCapital, and every contradiction is detected from that speaker's own
 * record in a Book (Memory.ts), never from a flag.
 *
 * NEW FILE. Three separate things, deliberately not one number:
 *  - CHARISMA is a stock, 0..1, starting at 0.5. It is not a running average of
 *    praise: praise never adds to it. Keeping a word (a line consistent with what he
 *    said before, a promise kept) adds a little; a contradiction takes away more, and
 *    takes away more the more public the earlier word was. A contradiction costs
 *    LOSS_AVERSION (2.25, the model's existing asymmetry) times the gain from a
 *    consistency of the same size and publicity (at charisma 0.5 the two are exactly
 *    LOSS_AVERSION apart; away from 0.5 the stock is harder to raise when high and
 *    easier to lose when high, so it saturates both ways). Sources: Hollander 1958, idiosyncrasy
 *    credit, https://doi.org/10.1037/h0042501 (standing earned by conforming, spent
 *    by deviating); cognitive consistency, Festinger 1957 (cited in Dialogue.ts).
 *  - IMPRESSION is per listener, -1..1. It decays on its own terms: good impressions
 *    fade like thanks (GRATITUDE_DECAY), bad ones like grudges (GRUDGE_DECAY, slower).
 *  - TRUST is the existing ledger in Dialogue.ts; a line moves it a little here and
 *    not at all for insults and threats, which applyMeaning already handles.
 *
 * What a contradiction needs (stated honestly): a line has a direction only if it
 * has a stance. "I will help the farmers" and "I will raise the tax" are comparable
 * only because both carry a stance on a topic. A promise made with no stated
 * direction cannot be contradicted by this layer, and a line whose direction the
 * parser could not read (parseKing gives stance 0) is never counted as a
 * contradiction. A real game needs each promise to carry what was promised (an
 * amount and a direction on a named quantity); `Meaning.promise` has the amount but
 * not the direction, so the direction is taken from the stance of the same line.
 *
 * AUTHORED (design choice, not a measured result): START, GAIN, LOSS_BASE, PUBLIC_REF,
 * the reaction weights below.
 */
import { clamp01 } from './Util';
import type { Meaning, Mind, Topic } from './Dialogue';
import { trustOf, grievanceOf, respectOf, GRUDGE_DECAY, GRATITUDE_DECAY } from './Dialogue';
import { topicWeight } from './Morals';
import { holds, type Book, type Episode } from './Memory';

export const LOSS_AVERSION = 2.25;
export const START = 0.5;
export const GAIN = 0.04;       // authored: charisma gained for a fully public, full-size consistency
export const PUBLIC_REF = 30;   // authored: audience size that counts as fully public
export const MIN_DIRECTION = 0.1;

export interface SocialCapital { charisma: number; kept: number; contradicted: number; impression: Record<number, number>; /** earlier words already credited for being kept, so repeating one cannot farm charisma */ credited: number[] }
export const newCapital = (): SocialCapital => ({ charisma: START, kept: 0, contradicted: 0, impression: {}, credited: [] });
/** Acts that take a position on a topic. Praise, thanks and greetings take none, so they neither contradict nor keep a word. */
const POSITIONAL = new Set(['inform', 'petition', 'complain', 'agree', 'warn', 'promise', 'refuse', 'threaten']);

export const publicity = (audience: number): number => clamp01(Math.log(1 + audience) / Math.log(1 + PUBLIC_REF));

export interface Conflict { with: Episode; severity: number; publicity: number; cost: number; why: string }

/** Does `line` go against something this speaker said or promised earlier? Reads his own record only. */
export function contradictions(book: Book, speaker: number, line: Meaning, month: number, seed: number, population: Iterable<number>): Conflict[] {
  const out: Conflict[] = [];
  const pop = [...population];
  for (const e of book.eps) {
    if (e.by !== speaker || e.topic !== line.topic) continue;
    if (e.kind !== 'said' && e.kind !== 'promised') continue;
    if (e.kind === 'said' && !(e.act && POSITIONAL.has(e.act))) continue;
    const audience = pop.filter((p) => p !== speaker && (p === e.to || e.present.includes(p)) && holds(book, e, p, month, seed)).length;
    if (audience === 0) continue; // nobody who still holds it: it costs nothing
    let severity = 0, why = '';
    if (Math.abs(e.stance) >= MIN_DIRECTION && Math.abs(line.stance) >= MIN_DIRECTION && Math.sign(e.stance) !== Math.sign(line.stance)) {
      severity = Math.min(1, Math.abs(line.stance - e.stance) / 1.5);
      why = e.kind === 'promised' ? 'goes against what he promised' : 'goes against what he said';
    } else if (e.kind === 'promised' && (line.act === 'refuse' || line.act === 'threaten') && e.amount > 0) {
      severity = Math.min(1, 0.5 + 0.5 * e.amount);
      why = 'refuses what he promised';
    }
    if (severity <= 0) continue;
    const pub = publicity(audience);
    out.push({ with: e, severity, publicity: pub, cost: severity * pub, why });
  }
  return out;
}

/** Consistency: a line that repeats the direction of something remembered. Returns the publicity of the strongest such earlier word, or 0. */
export function consistency(book: Book, speaker: number, line: Meaning, month: number, seed: number, population: Iterable<number>, credited: number[] = []): { publicity: number; ep: number } {
  const pop = [...population];
  let best = 0, ep = 0;
  if (!POSITIONAL.has(line.act)) return { publicity: 0, ep: 0 };
  for (const e of book.eps) {
    if (e.by !== speaker || e.topic !== line.topic || (e.kind !== 'said' && e.kind !== 'promised') || credited.includes(e.id)) continue;
    if (e.kind === 'said' && !(e.act && POSITIONAL.has(e.act))) continue;
    if (Math.abs(e.stance) < MIN_DIRECTION || Math.abs(line.stance) < MIN_DIRECTION || Math.sign(e.stance) !== Math.sign(line.stance)) continue;
    const audience = pop.filter((p) => p !== speaker && (p === e.to || e.present.includes(p)) && holds(book, e, p, month, seed)).length;
    if (audience > 0 && publicity(audience) > best) { best = publicity(audience); ep = e.id; }
  }
  return { publicity: best, ep };
}

/** Apply a line to the speaker's charisma. Returns the change. */
export function settleCharisma(cap: SocialCapital, conflicts: Conflict[], consistent: { publicity: number; ep: number }): number {
  const consistentPublicity = consistent.publicity;
  const before = cap.charisma;
  const cost = conflicts.reduce((a, c) => a + c.cost, 0);
  if (cost > 0) { cap.charisma = clamp01(cap.charisma - LOSS_AVERSION * GAIN * Math.min(cost, 2) * 2 * cap.charisma); cap.contradicted++; }
  else if (consistentPublicity > 0) { cap.charisma = clamp01(cap.charisma + GAIN * consistentPublicity * (1 - cap.charisma) * 2); cap.kept++; cap.credited.push(consistent.ep); }
  return cap.charisma - before;
}
/** A promise kept in public is consistency of the largest kind. */
export function promiseKept(cap: SocialCapital, audience: number): void { cap.charisma = clamp01(cap.charisma + 2 * GAIN * publicity(audience) * (1 - cap.charisma)); cap.kept++; }

/** One month: impressions fade, good faster than bad. Charisma is a stock and does not fade on its own. */
export function fadeImpressions(cap: SocialCapital): void {
  for (const k of Object.keys(cap.impression)) {
    const v = cap.impression[Number(k)];
    cap.impression[Number(k)] = v * (v >= 0 ? GRATITUDE_DECAY : GRUDGE_DECAY);
  }
}

// ---------------------------------------------------------------- how one listener takes a line
const DIRECT_ACT: Partial<Record<Meaning['act'], number>> = {
  insult: -0.8, threaten: -0.6, refuse: -0.3, warn: -0.1, concede: 0.3, agree: 0.3, thank: 0.3, praise: 0.2, offer: 0.3, promise: 0.3,
};
export interface Reaction { impression: number; trust: number; parts: string[] }

/**
 * What this line does to this listener's impression and trust. Differs by listener because it is built from
 * his own opinion and interest, his own values (topicWeight), his own grievance, and his respect for the speaker:
 *  - agreement: the line's stance against his own opinion, weighted by how much he cares (interest) and how much it touches his values
 *  - the manner of the act (an insult stings, a concession soothes)
 *  - a grievance on the topic: being addressed helps, being brushed off hurts, in proportion to the grievance
 *  - respect: a refusal, warning or threat lands harder from someone he does not respect, softer from someone he does
 * Trust moves a third as far as impression, and only for acts applyMeaning does not already treat (not insult or threat).
 */
export function reaction(listener: Mind, speaker: Mind, line: Meaning, cap: SocialCapital): Reaction {
  const parts: string[] = [];
  const care = Math.abs(listener.interest[line.topic]) * (0.5 + 0.5 * topicWeight(listener.moral, line.topic));
  const agree = line.stance * listener.opinion[line.topic] * care;
  let v = 0.6 * agree;
  if (Math.abs(agree) > 0.05) parts.push(`${agree > 0 ? 'agrees' : 'disagrees'} with his view on ${line.topic} (${agree.toFixed(2)})`);
  const gift = line.act === 'promise' || line.act === 'offer';
  // a gift is worth what it is worth to him: the same promise is good news to one man and bad news to another (as in Dialogue.respond)
  const manner = gift ? line.amount * listener.interest[line.topic] * (line.stance < 0 ? -1 : 1) : (DIRECT_ACT[line.act] ?? 0);
  v += manner;
  const g = grievanceOf(listener, speaker.id, line.topic);
  const addresses = line.act === 'concede' || line.act === 'promise' || line.act === 'offer' || line.act === 'agree';
  const dismisses = line.act === 'refuse' || line.act === 'threaten' || line.act === 'insult' || (line.act === 'inform' && line.stance * listener.opinion[line.topic] < 0);
  if (g > 0.3 && addresses) { v += 0.5 * g; parts.push(`his grievance is answered (${g.toFixed(2)})`); }
  if (g > 0.3 && dismisses) { v -= 0.5 * g; parts.push(`his grievance is brushed off (${g.toFixed(2)})`); }
  const respect = respectOf(listener, speaker.id, speaker.standing);
  if (line.act === 'refuse' || line.act === 'warn' || line.act === 'threaten') v *= respect < 0.4 ? 1.5 : respect > 0.7 ? 0.7 : 1;
  if (!line.sincere) v *= 0.5;
  // charisma sets how far any line carries, not which way
  v *= 0.5 + cap.charisma;
  v = Math.max(-1, Math.min(1, v));
  const trust = line.act === 'insult' || line.act === 'threaten' ? 0 : (v * 0.33) * (trustOf(listener, speaker.id) > 0 && v < 0 ? LOSS_AVERSION / 2 : 1);
  return { impression: v, trust, parts };
}
export type { Topic };
