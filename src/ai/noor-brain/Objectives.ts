/**
 * Generated objectives and their consequences, from state.
 *
 * NEW FILE. Research behind it (read for this layer):
 *  - Skyrim's radiant quests (UESP, https://en.uesp.net/wiki/Skyrim:Radiant): "a quest
 *    generator that creates quests from a series of components such as location, enemy type,
 *    and reward", a dozen or so possible locations each, built "to send you to a location that
 *    you have not yet discovered". They fill a quest log; they do not respond to what happened.
 *  - Bethesda's own account (Nesmith 2012, https://gamesbeat.com/bethesdas-nesmith-reflects-on-the-difficult-birth-of-skyrims-radiant-story-system/):
 *    job quests were limited to NPCs who "felt right", dialogue was written per voice type to
 *    reduce repetition, and "if we pass the buck to a system, it's not the same."
 *  - Why players found it shallow (Young 2016, https://www.shamusyoung.com/twentysidedtale/?p=30572):
 *    the quests "follow specific formulae - go somewhere and kill bandits, steal something and
 *    bring it back", the same task again, with "no meaningful difference" from Daggerfall's
 *    generated errands. The pattern behind the complaint: the task is chosen by the place, not by
 *    a cause; nothing remembers it; nobody loses anything if it is ignored.
 *  - What does work: salience-based selection, picking the content most applicable to the current
 *    world state (Short 2016, https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/),
 *    and simulated characters whose actions come from their own state (Evans and Short 2014,
 *    https://doi.org/10.1109/tciaig.2013.2287297).
 *
 * What is done differently (design choices, not measured results):
 *  1. An objective is generated from a cause that already exists in state: an episode somebody
 *     still holds, an open promise, a voiced grievance, a household's books. No cause, no objective.
 *     The cause is carried on the objective, so the text can say who, what, how much, how long ago.
 *  2. Priority is hurt x urgency, both computed from the state. No scripted unlock, no level gate.
 *  3. Chaining is by consequence: finishing or failing an objective changes state (an episode is
 *     recorded, a grievance opens, a rumour is told), and the next scan finds the new situation.
 *     Nothing is "the next quest in the line".
 *  4. One situation yields one objective (deduplicated by kind, owner, about and topic).
 *  5. Only objectives the owner could actually act on are kept (some means is available), and only
 *     those he would actually pursue given his values, courage, learned futility and means. The
 *     rest are counted as shelved, not shown.
 *  6. Failing to act has a cost: failing a promise does what Dialogue.tickPromises does.
 * What is NOT different, honestly: there is a finite list of situation kinds (six), as in any
 * generator. The difference claimed is in cause, stake and memory, not in the number of kinds. Whether
 * a player can tell an objective was generated is a play-test question this repo cannot answer.
 *
 * AUTHORED (design choice, not a measured result): every number below: PROMISE_COST, the hurt formulas,
 * URGENCY_MONTHS, PURSUE_AT, means costs.
 */
import { KING, grievanceOf, ledgerFor, applyMeaning, futilityToward, fear as fearOfMind, type Mind, type Topic, type Meaning } from './Dialogue';
import { witness, appraisal } from './Morals';
import { recordLine, recordDeed, tell, retention, type Book } from './Memory';
import type { SocialCapital } from './Charisma';
import { clamp01 } from './Util';

export interface Household { id: number; head: number; members: number[]; income: number; expenses: number; reserve: number }
export interface World { month: number; seed: number; minds: Map<number, Mind>; book: Book; capital: Map<number, SocialCapital>; households: Household[] }

export type Kind = 'promise_due' | 'redress' | 'amends' | 'grievance_unanswered' | 'rival_move' | 'household_strain';
export type Means = 'keep_promise' | 'borrow' | 'ask_time' | 'petition' | 'confront' | 'ask_ally' | 'leave' | 'make_good' | 'answer' | 'refuse' | 'outbid' | 'cut_costs' | 'work_more';
export interface Objective {
  id: string; kind: Kind; owner: number; about: number; topic: Topic; openedAt: number;
  /** what in the state caused it */
  cause: { episodes: number[]; fields: string[] };
  hurt: number; urgency: number; priority: number; deadline?: number;
  /** means the owner can actually use, and the one he would choose */
  means: { means: Means; cost: number; resolves: boolean }[]; chosen: Means | null;
  parent?: string; why: string[];
}

export const PROMISE_COST = 0.3;   // authored: wealth units to deliver on a promise of full size
export const URGENCY_MONTHS = 3;   // authored: urgency halves for every this many months of slack
export const PURSUE_AT = 0.05;     // authored: net value he needs before he acts
export const GRIEVANCE_AT = 0.45;
export const SEEK_REDRESS_AT = -0.2; // authored: his view of the person (by his own values) below which a wrong is a wrong to him

const mind = (w: World, id: number): Mind | undefined => w.minds.get(id);
const wealthOf = (w: World, id: number): number => mind(w, id)?.wealth ?? 0;
const allyOf = (w: World, m: Mind, need: number): Mind | undefined => [...w.minds.values()].filter((x) => x.id !== m.id && (m.trustIn[x.id] ?? 0) > 0.3 && x.wealth >= need).sort((a, b) => (m.trustIn[b.id] ?? 0) - (m.trustIn[a.id] ?? 0))[0];
const urgencyFor = (monthsLeft: number): number => Math.pow(0.5, Math.max(0, monthsLeft) / URGENCY_MONTHS);

const mkId = (k: string, o: number, a: number, t: string) => `${k}:${o}:${a}:${t}`;

/** Scan the world for situations that have a cause. Returns candidates, before the means and pursuit checks. */
function situations(w: World): Omit<Objective, 'means' | 'chosen' | 'priority'>[] {
  const out: Omit<Objective, 'means' | 'chosen' | 'priority'>[] = [];
  const seen = new Set<string>();
  const add = (o: Omit<Objective, 'means' | 'chosen' | 'priority'>) => { if (!seen.has(o.id)) { seen.add(o.id); out.push(o); } };
  // 1. promises: due, or overdue
  for (const m of w.minds.values()) for (const p of m.promises) {
    if (p.settled !== null || p.by !== m.id) continue;
    const left = p.dueAt - w.month;
    if (left > 6) continue; // not yet pressing
    const to = mind(w, p.to);
    const stake = to ? Math.abs(to.interest[p.topic]) : 0.5;
    const pub = w.book.eps.find((e) => e.kind === 'promised' && e.by === p.by && e.to === p.to && e.topic === p.topic && e.month === p.madeAt);
    const heard = pub ? pub.present.length : 0;
    add({ id: mkId('promise_due', m.id, p.to, p.topic + p.madeAt), kind: 'promise_due', owner: m.id, about: p.to, topic: p.topic, openedAt: w.month, cause: { episodes: pub ? [pub.id] : [], fields: ['promises'] },
      hurt: clamp01((0.3 + 0.7 * p.amount) * (0.4 + 0.6 * stake) * (1 + 0.2 * Math.log(1 + heard)) * (left < 0 ? 1.5 : 1)), urgency: urgencyFor(left), deadline: p.dueAt,
      parent: undefined, why: [`promised ${p.topic} to ${p.to} for ${p.amount.toFixed(2)} in month ${p.madeAt}, due month ${p.dueAt}${left < 0 ? `, ${-left} months overdue` : ''}`] });
  }
  // 2. wrongs: a deed or insult someone still holds, by a person against him
  for (const e of w.book.eps) {
    if (!(e.kind === 'broken' || e.kind === 'wronged' || e.kind === 'insulted' || e.kind === 'threatened')) continue;
    const victim = mind(w, e.to), doer = mind(w, e.by);
    if (!victim || !doer || victim.id === doer.id) continue;
    const r = retention(w.book, e, victim.id, w.month, w.seed);
    if (r <= 0) continue; // he has forgotten: nothing to seek
    const view = appraisal(victim.moral, victim.conduct[doer.id]);
    const age = w.month - e.month;
    const hurt = clamp01(e.salience * r * (0.5 + 0.5 * Math.max(0, (victim.grudge[doer.id] ?? 0) + Math.max(0, -view))));
    if (view < SEEK_REDRESS_AT || (victim.grudge[doer.id] ?? 0) > 0.3)
      add({ id: mkId('redress', victim.id, doer.id, e.topic + e.id), kind: 'redress', owner: victim.id, about: doer.id, topic: e.topic, openedAt: w.month, cause: { episodes: [e.id], fields: ['conduct', 'grudge'] }, hurt, urgency: clamp01(1 - Math.exp(-age / 6)), why: [`${doer.id} wronged him on ${e.topic} in month ${e.month} (${e.kind}, ${age} months ago) and he still holds it`] });
    // the doer's side: does his own conscience, or his need of the man, make him want to put it right
    const conscience = doer.moral.care * 0.5 + doer.moral.fairness * 0.5;
    const need = clamp01(victim.standing * 0.5 + (doer.trustIn[victim.id] ?? 0) * 0.2 + 0.2);
    const pull = clamp01(0.6 * conscience + 0.4 * need);
    add({ id: mkId('amends', doer.id, victim.id, e.topic + e.id), kind: 'amends', owner: doer.id, about: victim.id, topic: e.topic, openedAt: w.month, cause: { episodes: [e.id], fields: ['moral'] }, hurt: hurt * pull, urgency: clamp01(1 - Math.exp(-age / 6)), why: [`he wronged ${victim.id} on ${e.topic} in month ${e.month} (${e.kind}); his conscience ${conscience.toFixed(2)}, need of the man ${need.toFixed(2)}`] });
  }
  // 3. a grievance voiced and not yet answered: the one addressed owes an answer
  for (const m of w.minds.values()) for (const [t, v] of Object.entries(m.voiced) as [Topic, { to: number; month: number }][]) {
    const g = grievanceOf(m, v.to, t);
    if (g < GRIEVANCE_AT) continue;
    const wait = w.month - v.month;
    add({ id: mkId('grievance_unanswered', v.to, m.id, t), kind: 'grievance_unanswered', owner: v.to, about: m.id, topic: t, openedAt: w.month, cause: { episodes: [], fields: ['voiced', 'grudge', 'opinion'] }, hurt: clamp01(g * (0.5 + 0.5 * m.standing)), urgency: clamp01(1 - Math.exp(-wait / 4)), why: [`${m.id} spoke up on ${t} ${wait} months ago and has not been answered (grievance ${g.toFixed(2)})`] });
  }
  // 4. a rival's move: a person he feuds with has promised or helped people he trusts, in the last 3 months
  for (const m of w.minds.values()) for (const [k, b] of Object.entries(m.bond)) {
    if (b !== 'feud') continue;
    const rival = Number(k);
    const recent = w.book.eps.filter((e) => e.by === rival && (e.kind === 'promised' || e.kind === 'helped') && w.month - e.month <= 3 && (m.trustIn[e.to] ?? 0) > 0.3);
    if (recent.length === 0) continue;
    add({ id: mkId('rival_move', m.id, rival, 'x'), kind: 'rival_move', owner: m.id, about: rival, topic: recent[0].topic, openedAt: w.month, cause: { episodes: recent.map((e) => e.id), fields: ['bond'] }, hurt: clamp01(0.2 + 0.2 * recent.length + (m.grudge[rival] ?? 0) * 0.4), urgency: 0.6, why: [`${rival}, his rival, has made ${recent.length} approach(es) to people he counts on`] });
  }
  // 5. a household whose reserve will not last
  for (const h of w.households) {
    const gap = h.expenses - h.income;
    if (gap <= 0) continue;
    const months = h.reserve / gap;
    if (months > 8) continue;
    add({ id: mkId('household_strain', h.head, h.id, 'money'), kind: 'household_strain', owner: h.head, about: h.id, topic: 'general', openedAt: w.month, cause: { episodes: [], fields: ['households'] }, hurt: clamp01(0.3 + 0.1 * h.members.length), urgency: urgencyFor(months), deadline: w.month + Math.floor(months), why: [`household ${h.id} spends ${h.expenses.toFixed(2)} and earns ${h.income.toFixed(2)}; reserve lasts ${months.toFixed(1)} months`] });
  }
  return out;
}

/** What the owner can actually do about it, each with its cost and whether it settles the matter. */
function meansFor(w: World, o: Omit<Objective, 'means' | 'chosen' | 'priority'>): { means: Means; cost: number; resolves: boolean }[] {
  const m = mind(w, o.owner); if (!m) return [];
  const r: { means: Means; cost: number; resolves: boolean }[] = [];
  const ep = o.cause.episodes.length ? w.book.eps.find((e) => e.id === o.cause.episodes[0]) : undefined;
  const amount = ep ? Math.max(0.3, ep.amount) : 0.4;
  const target = mind(w, o.about);
  const futile = target ? futilityToward(m, o.about) : 0;
  const fear = target ? fearOfMind(m, target.standing, o.about) : 0;
  switch (o.kind) {
    case 'promise_due': {
      const cost = PROMISE_COST * amount;
      if (m.wealth >= cost) r.push({ means: 'keep_promise', cost, resolves: true });
      const a = allyOf(w, m, cost); if (a) r.push({ means: 'borrow', cost: cost * 0.4, resolves: true });
      if (target && (target.trustIn[m.id] ?? 0) > -0.2) r.push({ means: 'ask_time', cost: 0.1 + 0.2 * (1 - (target.trustIn[m.id] ?? 0)), resolves: false });
      break;
    }
    case 'redress': {
      r.push({ means: 'petition', cost: 0.1 + 0.4 * fear + 0.5 * futile, resolves: false });
      if (m.boldness >= 0.5) r.push({ means: 'confront', cost: 0.2 + 0.6 * fear, resolves: false });
      if (allyOf(w, m, 0)) r.push({ means: 'ask_ally', cost: 0.15, resolves: false });
      // leaving settles nothing: a wronged man who walks away is still wronged, so a wrong has to be answered by speaking to someone.
      // What leaving costs him is what he actually loses (leaveCost: standing, household, people who trust him).
      if (m.wealth >= 0.2) r.push({ means: 'leave', cost: leaveCost(w, m), resolves: false });
      break;
    }
    case 'amends': if (m.wealth >= PROMISE_COST * amount * 0.5) r.push({ means: 'make_good', cost: PROMISE_COST * amount * 0.5, resolves: true }); r.push({ means: 'answer', cost: 0.05, resolves: false }); break;
    case 'grievance_unanswered': r.push({ means: 'answer', cost: 0.1, resolves: true }, { means: 'refuse', cost: 0.02, resolves: true }); break;
    case 'rival_move': if (m.wealth >= 0.2) r.push({ means: 'outbid', cost: 0.2, resolves: false }); if (allyOf(w, m, 0)) r.push({ means: 'ask_ally', cost: 0.1, resolves: false }); if (m.boldness >= 0.5) r.push({ means: 'confront', cost: 0.3, resolves: false }); break;
    case 'household_strain': {
      const h = w.households.find((x) => x.id === o.about)!;
      const gap = h.expenses - h.income;
      if (gap <= 0.3 * h.expenses) r.push({ means: 'cut_costs', cost: 0.2, resolves: true });
      if (m.traits.ambition > -0.3) r.push({ means: 'work_more', cost: 0.25, resolves: gap <= 0.15 * h.expenses });
      const a = allyOf(w, m, gap * 3); if (a) r.push({ means: 'borrow', cost: 0.15, resolves: true });
      break;
    }
  }
  return r;
}

/** What walking away costs him (authored weights, 0.3 floor for the journey itself): his standing here, a household he belongs to, the people who trust him. */
function leaveCost(w: World, m: Mind): number {
  const home = w.households.some((h) => h.members.includes(m.id)) ? 1 : 0;
  let trusted = 0; for (const o of w.minds.values()) if (o.id !== m.id && (o.trustIn[m.id] ?? 0) > 0.3) trusted++;
  return 0.3 + 0.7 * (0.4 * m.standing + 0.3 * home + 0.3 * Math.min(1, trusted / 3));
}

/** The means he would choose and whether he would act at all: benefit less his own cost, shaped by his values, courage and learned futility. */
function pursue(w: World, o: Omit<Objective, 'chosen' | 'priority'>): Means | null {
  const m = mind(w, o.owner); if (!m) return null;
  let best: Means | null = null, bv = PURSUE_AT;
  for (const c of o.means) {
    // fear is already charged in what petition and confrontation cost him, so it is not charged a second time here as a courage factor
    const net = o.hurt * (c.resolves ? 1 : 0.5) * (0.5 + 0.5 * o.urgency) - c.cost * 0.5;
    if (net > bv) { bv = net; best = c.means; }
  }
  return best;
}

export interface Scan { objectives: Objective[]; shelved: { id: string; why: string }[]; dropped: { id: string; why: string }[] }

/** One scan of the world. Objectives are ordered by priority = hurt x urgency, nothing else. */
export function scan(w: World, open: Objective[] = []): Scan {
  const have = new Set(open.map((o) => o.id));
  const objectives: Objective[] = [], shelved: Scan['shelved'] = [], dropped: Scan['dropped'] = [];
  for (const s of situations(w)) {
    if (have.has(s.id)) continue; // one situation, one objective
    const means = meansFor(w, s);
    if (means.length === 0) { dropped.push({ id: s.id, why: 'nothing the owner can do could settle it' }); continue; }
    const chosen = pursue(w, { ...s, means });
    if (!chosen) { shelved.push({ id: s.id, why: 'he would not pursue it: cost, courage or futility outweigh what it is worth to him' }); continue; }
    objectives.push({ ...s, means, chosen, priority: s.hurt * s.urgency });
  }
  objectives.sort((a, b) => b.priority - a.priority);
  return { objectives, shelved, dropped };
}

export interface Outcome { resolved: boolean; consequences: string[]; episodes: number[] }

/** Carry out the objective by its chosen (or given) means. Changes state; the next scan finds whatever it opened. */
/**
 * A line that lands as a wrong is also a deed, not only an episode of speech: the man on the receiving end now has a wrong to answer.
 * That is how one objective opens the next. His own values decide whether he seeks redress; the scan decides the rest.
 */
function wrong(w: World, by: Mind, to: Mind, o: Objective, out: Outcome): void {
  witness(ledgerFor(to, by.id), { fairness: -1, care: -0.5 });
  out.episodes.push(recordDeed(w.book, 'wronged', by.id, to.id, o.topic, Math.max(0.2, o.hurt), [], w.month, 0.6).id);
  out.consequences.push(`${to.id} was wronged by it and now has that to answer`);
}

export function perform(w: World, o: Objective, how: Means = o.chosen as Means): Outcome {
  const m = mind(w, o.owner)!, t = mind(w, o.about);
  const c = o.means.find((x) => x.means === how);
  const out: Outcome = { resolved: !!c?.resolves, consequences: [], episodes: [] };
  if (!c) { out.consequences.push('not a means he has'); return out; }
  m.wealth = Math.max(0, m.wealth - (how === 'keep_promise' || how === 'make_good' ? c.cost : 0));
  const say = (meaning: Meaning, from: Mind, to: Mind) => { out.consequences.push(...applyMeaning(from, to, meaning, { month: w.month, seed: w.seed, listenerStanding: to.standing, watched: 0 })); const ep = recordLine(w.book, meaning, from.id, to.id, [], w.month); out.episodes.push(ep.id); };
  switch (how) {
    case 'keep_promise': case 'borrow': {
      const p = m.promises.find((x) => x.settled === null && x.topic === o.topic && x.to === o.about);
      if (p && t) {
        p.settled = true;
        if (how === 'borrow') { const a = allyOf(w, m, c.cost / 0.4); if (a) { a.wealth -= c.cost / 0.4; m.gratitude[a.id] = clamp01((m.gratitude[a.id] ?? 0) + 0.2); out.consequences.push(`${a.id} lent it and is owed thanks`); } }
        t.trustIn[m.id] = Math.min(1, (t.trustIn[m.id] ?? 0) + 0.15); t.gratitude[m.id] = clamp01((t.gratitude[m.id] ?? 0) + 0.15);
        witness(ledgerFor(t, m.id), { loyalty: 1, fairness: 0.5 }); out.episodes.push(recordDeed(w.book, 'kept', m.id, t.id, o.topic, p.amount, [], w.month).id);
        out.consequences.push('kept: his word is worth more to the one it was given to');
      }
      break;
    }
    case 'ask_time': { const p = m.promises.find((x) => x.settled === null && x.topic === o.topic && x.to === o.about); if (p) { p.dueAt += 3; out.consequences.push('given three more months; the promise stands'); } break; }
    case 'make_good': if (t) { t.grudge[m.id] = (t.grudge[m.id] ?? 0) * 0.5; witness(ledgerFor(t, m.id), { fairness: 1, care: 1 }); out.episodes.push(recordDeed(w.book, 'helped', m.id, t.id, o.topic, 0.5, [], w.month).id); out.consequences.push('made good: his grudge halves, and he saw a fair act'); } break;
    case 'petition': if (t) say({ act: 'petition', topic: o.topic, stance: -0.6, amount: o.hurt, sincere: true, candor: 'frank', why: ['seeks redress'] }, m, t); break;
    case 'confront': if (t) { say({ act: 'complain', topic: o.topic, stance: -0.8, amount: o.hurt, sincere: true, candor: 'frank', why: ['confronts him'] }, m, t); wrong(w, m, t, o, out); } break;
    case 'ask_ally': { const a = allyOf(w, m, 0); if (a && o.cause.episodes[0] && tell(w.book, o.cause.episodes[0], m.id, a.id, w.month, w.seed)) out.consequences.push(`${a.id} has been told, and now holds it`); break; }
    case 'leave': {
      for (const pr of m.promises.filter((x) => x.settled === null)) {
        out.episodes.push(recordDeed(w.book, 'wronged', m.id, pr.to, pr.topic, pr.amount, [], w.month, 0.7).id);
        const other = w.minds.get(pr.to);
        if (other) { witness(ledgerFor(other, m.id), { loyalty: -1, fairness: -0.5 }); other.trustIn[m.id] = Math.max(-1, (other.trustIn[m.id] ?? 0) - 0.25); }
        out.consequences.push(`${pr.to} is left with a promise he will not get`);
      }
      out.consequences.push('he has left'); w.minds.delete(m.id); break;
    }
    case 'answer': if (t) say({ act: 'concede', topic: o.topic, stance: 0.3, amount: 0.4, sincere: true, why: ['answers him'] }, m, t); delete t?.voiced[o.topic]; break;
    case 'refuse': if (t) { say({ act: 'refuse', topic: o.topic, stance: -0.3, amount: 0.4, sincere: true, why: ['brushes him off'] }, m, t); wrong(w, m, t, o, out); } break;
    case 'outbid': {
      // a favour to the person the rival approached, so the rival's gain is answered where it was made
      const approached = o.cause.episodes.map((id) => w.book.eps.find((e) => e.id === id)?.to).find((x) => x !== undefined);
      if (approached !== undefined) { m.wealth = Math.max(0, m.wealth - c.cost); out.episodes.push(recordDeed(w.book, 'helped', m.id, approached, o.topic, 0.4, [], w.month).id); out.consequences.push('he answered the rival with a favour to the man the rival had approached'); }
      break;
    }
    case 'cut_costs': { const h = w.households.find((x) => x.id === o.about)!; h.expenses *= 0.75; out.consequences.push('the household spends a quarter less'); break; }
    case 'work_more': { const h = w.households.find((x) => x.id === o.about)!; h.income *= 1.15; out.consequences.push('more work, more income'); break; }
  }
  return out;
}
