/**
 * Openings: what the king can raise before he speaks, built only from what THIS
 * character still remembers, plus the state he is in.
 *
 * NEW FILE. Nothing is padded. The list is the sum of five sources, each a
 * consequence of state, and the code returns the arithmetic with the list:
 *
 *   count = ordinary + memories + promises + grievances + standing
 *
 *  - ordinary: a short fixed number (ORDINARY) of everyday subjects, the ones the
 *    person cares most about. This is all a stranger gets.
 *  - memories: groups of the episodes he still holds (Memory.ts) in which the king
 *    was a party, or which he witnessed the king speak or act in. One option per
 *    (kind, topic, quarter-year): two remarks about the same thing in the same season
 *    are one memory, not two. Below WORTH (retention x salience) it is not worth
 *    raising and is left out.
 *  - promises: a promise still open between them. Settled ones are memories of a deed.
 *  - grievances: a topic where he is aggrieved above GRIEVANCE_AT.
 *  - standing: for someone of standing, the matters of his office that he cares about.
 *
 * AUTHORED (design choice, not a measured result): ORDINARY, WORTH, SALIENT_MIN, GRIEVANCE_AT, the
 * quarter-year grouping, STANDING_AT, STANDING_INTEREST. The Arabic menu labels below
 * are the builder's own and are in the review sheet.
 */
import { TOPICS, grievanceOf, KING, type Mind, type Topic } from './Dialogue';
import { retention, type Book, type Episode, type EpKind } from './Memory';

export const ORDINARY = 3;
export const WORTH = 0.12;
export const SALIENT_MIN = 0.4; // authored: a casual remark, however well remembered, is not something to open a conversation with
export const GRIEVANCE_AT = 0.45;
export const STANDING_AT = 0.6;
export const STANDING_INTEREST = 0.5;

export type OpenKind = 'promise_open' | 'promise_kept' | 'promise_broken' | 'wronged' | 'helped' | 'public_word' | 'earlier_talk' | 'grievance' | 'standing' | 'ordinary';

export interface Opening { kind: OpenKind; topic: Topic; monthsAgo: number; episodes: number[]; worth: number; label: string; why: string }
export interface OpeningList { options: Opening[]; arithmetic: { ordinary: number; memories: number; promises: number; grievances: number; standing: number; total: number; heldEpisodes: number; leftOutBelowWorth: number } }

// Menu labels (Arabic, builder's own, for native review). {T} is the topic noun.
const l = (t: string): string => t;
export const LABEL: Record<OpenKind, string> = {
  promise_open: l('وعدك في {T}'),
  promise_kept: l('ما وفيتَ به في {T}'),
  promise_broken: l('ما أخلفتَ به في {T}'),
  wronged: l('الإساءة في {T}'),
  helped: l('معروفه في {T}'),
  public_word: l('ما قلتَه علناً في {T}'),
  earlier_talk: l('حديثكما السابق في {T}'),
  grievance: l('شكواه في {T}'),
  standing: l('شأنه في {T}'),
  ordinary: l('حديث عادي عن {T}'),
};

function kindOf(e: Episode): OpenKind | null {
  const k: EpKind = e.kind;
  if (k === 'kept') return 'promise_kept';
  if (k === 'broken') return 'promise_broken';
  if (k === 'wronged' || k === 'insulted' || k === 'threatened') return 'wronged';
  if (k === 'helped' || k === 'thanked') return 'helped';
  if (k === 'said' || k === 'promised') return e.to === KING || e.by === KING ? 'earlier_talk' : null;
  return null;
}

export function openingsFor(book: Book, listener: Mind, month: number, seed: number): OpeningList {
  const options: Opening[] = [];
  let held = 0, below = 0;
  // memories
  const groups = new Map<string, Opening>();
  for (const e of book.eps) {
    const kingParty = e.by === KING || e.to === KING;
    if (!kingParty) continue;
    const r = retention(book, e, listener.id, month, seed);
    if (r <= 0) continue; // never had it, or forgot it
    held++;
    if (e.salience < SALIENT_MIN) { below++; continue; }
    if (r * e.salience < WORTH) { below++; continue; }
    // a promise still open is its own option; a settled one is a memory of the deed that settled it
    if (e.kind === 'promised') {
      continue; // an open one is counted under promises; a settled one is a memory of the deed that settled it
    }
    let kind = kindOf(e);
    if (!kind) continue;
    if (kind === 'earlier_talk' && e.present.length > 0 && e.by === KING) kind = 'public_word';
    const key = `${kind}|${e.topic}|${Math.floor(e.month / 3)}`;
    const g = groups.get(key);
    if (g) { g.episodes.push(e.id); g.worth = Math.max(g.worth, r * e.salience); }
    else groups.set(key, { kind, topic: e.topic, monthsAgo: month - e.month, episodes: [e.id], worth: r * e.salience, label: LABEL[kind], why: `he still holds it (retention ${r.toFixed(2)}, mattered ${e.salience.toFixed(2)})` });
  }
  const mem = [...groups.values()];
  options.push(...mem);
  // promises still open
  let promises = 0;
  for (const p of listener.promises) {
    if (p.settled !== null || (p.by !== KING && p.to !== KING)) continue;
    const e = book.eps.find((x) => x.kind === 'promised' && x.topic === p.topic && x.month === p.madeAt && (x.by === p.by));
    if (e && retention(book, e, listener.id, month, seed) <= 0) continue; // he has forgotten it was made
    options.push({ kind: 'promise_open', topic: p.topic, monthsAgo: month - p.madeAt, episodes: e ? [e.id] : [], worth: 0.6 + 0.4 * p.amount, label: LABEL.promise_open, why: `a promise still open, due month ${p.dueAt}${p.dueAt <= month ? ' (overdue)' : ''}` });
    promises++;
  }
  // grievances
  let grievances = 0;
  for (const t of TOPICS) {
    const g = grievanceOf(listener, KING, t);
    if (g > GRIEVANCE_AT) { options.push({ kind: 'grievance', topic: t, monthsAgo: 0, episodes: [], worth: g, label: LABEL.grievance, why: `aggrieved on ${t} (${g.toFixed(2)})` }); grievances++; }
  }
  // standing
  let standing = 0;
  if (listener.standing >= STANDING_AT) {
    for (const t of TOPICS) {
      if (t === 'general' || Math.abs(listener.interest[t]) < STANDING_INTEREST) continue;
      options.push({ kind: 'standing', topic: t, monthsAgo: 0, episodes: [], worth: Math.abs(listener.interest[t]) * listener.standing, label: LABEL.standing, why: `a matter of his office he cares about (${listener.interest[t].toFixed(2)})` });
      standing++;
    }
  }
  // ordinary: what he cares most about, nothing else
  const ord = [...TOPICS].filter((t) => t !== 'king').sort((a, b) => Math.abs(listener.interest[b]) - Math.abs(listener.interest[a])).slice(0, ORDINARY);
  for (const t of ord) options.push({ kind: 'ordinary', topic: t, monthsAgo: 0, episodes: [], worth: 0.1, label: LABEL.ordinary, why: `ordinary talk about what he cares for (${listener.interest[t].toFixed(2)})` });
  options.sort((a, b) => b.worth - a.worth);
  return { options, arithmetic: { ordinary: ORDINARY, memories: mem.length, promises, grievances, standing, total: options.length, heldEpisodes: held, leftOutBelowWorth: below } };
}
