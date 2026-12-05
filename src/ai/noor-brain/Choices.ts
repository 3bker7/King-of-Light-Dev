/**
 * The king's choice list: 2 to 5 lines for the moment, generated from who the
 * listener is and what the king has already said, and what picking one does.
 *
 * NEW FILE. Free typing stays as the fallback (Speech.kingSpeaks); this is the
 * primary interface.
 *
 * How options are made. Candidates come from the listener's state, not a template list:
 *  - side with him (his own opinion, as the king's stance)
 *  - promise him what he wants (direction taken from his opinion)
 *  - defend the opposite
 *  - refuse
 *  - ask what he wants (neutral)
 *  - threaten (only when the king's standing makes it a real threat)
 *  - repeat, and reverse, a position the king has himself taken on this topic and the
 *    listener still holds (from the Book). The reverse is a contradiction because it
 *    goes against that record, not because anything is marked.
 * Each candidate is then scored against the record (Charisma.contradictions) and the
 * set is chosen to be a real choice: the one he would like best, the one he would
 * like least, a promise, the repeat of his own word, the reversal of it, and a neutral
 * one. Duplicates by (act, topic, direction) are dropped. The count is whatever that
 * leaves, between 2 and 5.
 *
 * Picking: `choose` writes the king's line into the Book, settles charisma against
 * his record, and lands a Reaction on each listener present, built from that
 * listener's own values, respect and grievances (Charisma.reaction). Impressions
 * decay on their own terms (Charisma.fadeImpressions).
 *
 * Limit stated: the effect sizes are authored (Charisma.ts) and the options' Arabic
 * is produced by Speech.say, so it carries the review caveat from the language doc.
 */
import { applyMeaning, pickTopic, KING, trustOf, type Mind, type Meaning, type Context, type Topic } from './Dialogue';
import { say } from './Speech';
import { recordLine, type Book } from './Memory';
import { contradictions, consistency, settleCharisma, reaction, type Conflict, type SocialCapital } from './Charisma';

export interface Option { meaning: Meaning; text: string; conflicts: Conflict[]; repeatsRecord: boolean; role: string }
export interface Choice { topic: Topic; options: Option[]; opposed: [number, number][] }

const sign = (n: number) => (n > 0.05 ? 1 : n < -0.05 ? -1 : 0);
const M = (act: Meaning['act'], topic: Topic, stance: number, amount: number, why: string, extra: Partial<Meaning> = {}): Meaning => ({ act, topic, stance, amount, sincere: true, why: [why], ...extra });

/** Do two lines pull against each other? Same topic, opposite directions, or a promise against a refusal. */
export function opposed(a: Meaning, b: Meaning): boolean {
  if (a.topic !== b.topic) return false;
  if ((a.act === 'promise' && (b.act === 'refuse' || b.act === 'threaten')) || (b.act === 'promise' && (a.act === 'refuse' || a.act === 'threaten'))) return true;
  return sign(a.stance) !== 0 && sign(b.stance) !== 0 && sign(a.stance) !== sign(b.stance);
}

export function kingOptions(king: Mind, listener: Mind, book: Book, ctx: Context, population: Iterable<number>, topic?: Topic): Choice {
  const pop = [...population];
  const t = topic ?? pickTopic(listener, KING, ctx);
  const opin = listener.opinion[t];
  const dir = sign(opin) || (sign(listener.interest[t]) || 1);
  const cands: { m: Meaning; role: string; repeats?: boolean }[] = [
    { m: M('agree', t, 0.5 * dir, 0.4, 'sides with him'), role: 'side with him' },
    { m: M('promise', t, 0.5 * dir, 0.4, 'promises what he wants', { promise: { topic: t, amount: 0.4, dueIn: 3 } }), role: 'promise him what he wants' },
    { m: M('inform', t, -0.6 * dir, 0.4, 'defends the opposite'), role: 'defend the opposite' },
    { m: M('refuse', t, -0.5 * dir, 0.4, 'refuses'), role: 'refuse' },
    { m: M('ask', t, 0, 0.3, 'asks what he wants'), role: 'ask what he wants' },
  ];
  if (king.standing >= 0.8 && listener.standing < king.standing) cands.push({ m: M('threaten', t, -0.7 * dir, 0.5, 'threatens', { threatens: { kind: 'withhold', amount: 0.5 } }), role: 'threaten' });
  // the king's own held positions on this topic: repeat and reverse
  for (const e of book.eps) {
    if (e.by !== KING || e.topic !== t || (e.kind !== 'said' && e.kind !== 'promised') || Math.abs(e.stance) < 0.1) continue;
    cands.push({ m: M(e.kind === 'promised' ? 'promise' : 'inform', t, e.stance, Math.max(0.3, e.amount), 'repeats what he said before', e.kind === 'promised' ? { promise: { topic: t, amount: e.amount, dueIn: 3 } } : {}), role: 'stand by what he said before', repeats: true });
    cands.push({ m: M('inform', t, -e.stance, 0.4, 'reverses what he said before'), role: 'say the opposite of what he said before' });
  }
  const scored = cands.map((c) => ({ ...c, conflicts: contradictions(book, KING, c.m, ctx.month, ctx.seed, pop) }));
  // like score: his reaction to each, before charisma (neutral capital)
  const neutral = { charisma: 0.5, kept: 0, contradicted: 0, impression: {}, credited: [] };
  const like = (m: Meaning) => reaction(listener, king, m, neutral).impression;
  const byLike = [...scored].sort((a, b) => like(b.m) - like(a.m));
  const picked: typeof scored = [];
  const take = (c?: (typeof scored)[number]) => { if (c && !picked.some((p) => p.m.act === c.m.act && sign(p.m.stance) === sign(c.m.stance) && p.m.topic === c.m.topic)) picked.push(c); };
  take(byLike[0]); take(byLike[byLike.length - 1]);
  take(scored.find((c) => c.m.act === 'promise' && !c.repeats));
  take(scored.find((c) => c.repeats));
  take(scored.find((c) => c.role === 'say the opposite of what he said before'));
  take(scored.find((c) => c.m.act === 'ask'));
  const options: Option[] = picked.slice(0, 5).map((c) => ({ meaning: c.m, text: say(king, listener.id, listener.standing, c.m, ctx, 0).text, conflicts: c.conflicts, repeatsRecord: !!c.repeats, role: c.role }));
  const pairs: [number, number][] = [];
  for (let i = 0; i < options.length; i++) for (let j = i + 1; j < options.length; j++) if (opposed(options[i].meaning, options[j].meaning)) pairs.push([i, j]);
  return { topic: t, options, opposed: pairs };
}

export interface Landed { listener: number; impression: number; trust: number; why: string[] }
export interface ChoiceResult { charismaChange: number; conflicts: Conflict[]; landed: Landed[]; changes: string[] }

/**
 * The king picks an option. `audience` are the minds who hear it (the listener first). Records the line,
 * settles charisma against his own record, lands a per-listener reaction.
 */
export function choose(opt: Option, king: Mind, audience: Mind[], book: Book, cap: SocialCapital, ctx: Context, population: Iterable<number>): ChoiceResult {
  const pop = [...population];
  const listener = audience[0];
  const present = audience.slice(1).map((m) => m.id);
  const conflicts = contradictions(book, KING, opt.meaning, ctx.month, ctx.seed, pop); // against the record as it stood before this line
  const cons = consistency(book, KING, opt.meaning, ctx.month, ctx.seed, pop, cap.credited);
  const delta = settleCharisma(cap, conflicts, cons);
  recordLine(book, opt.meaning, KING, listener.id, present, ctx.month);
  const changes: string[] = [];
  const landed: Landed[] = [];
  for (const m of audience) {
    if (m === listener) changes.push(...applyMeaning(king, m, opt.meaning, { ...ctx, watched: present.length > 0 ? 1 : 0 }));
    const r = reaction(m, king, opt.meaning, cap);
    cap.impression[m.id] = Math.max(-1, Math.min(1, (cap.impression[m.id] ?? 0) + r.impression));
    m.trustIn[KING] = Math.max(-1, Math.min(1, trustOf(m, KING) + r.trust));
    landed.push({ listener: m.id, impression: r.impression, trust: r.trust, why: r.parts });
  }
  return { charismaChange: delta, conflicts, landed, changes };
}
