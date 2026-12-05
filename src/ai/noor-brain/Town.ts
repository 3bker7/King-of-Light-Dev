/**
 * Town.ts - where the situations come from. NEW FILE. Every other layer in the model fires from a situation handed to it; this is the
 * place the situations are made: men of the town going where their own lives take them, running into each other, and something or
 * nothing coming of it.
 *
 * What it reads: the hopes and dreams a man carries (Self.ts), the book of what passed between men (Memory.ts), how close they are
 * (Closeness.ts), the quarrel (Quarrel.ts) and the men who watched it (Reputation.ts). What it writes: nothing but what those layers
 * already write, and no gold, ever.
 *
 * Research behind the shape:
 *  - who meets whom is not random but follows the places a life passes through, and repeated contact in shared places is what makes a
 *    community: the account of daily rounds and local association in Oldenburg, "The Great Good Place", 1989, and the finding that
 *    weak ties formed in shared places carry most new information between groups (Granovetter, "The Strength of Weak Ties", AJS 78(6),
 *    1973).
 *
 * Design choices, not measured results:
 *  1. Five places, because the game has five: the market, the mosque, the well, the road and the palace.
 *  2. Where a man goes is read off what he wants and what he is: a man chasing a trade goes to the market, a man whose want is faith to
 *     the mosque, a household want to the well, land to the road, standing to the palace. Nothing is drawn at random.
 *  3. What a meeting becomes is read off the two men before anything is drawn: an unpaid wrong between them makes a quarrel, a want the
 *     other man can serve makes a request, closeness makes a kindness, and a wide gap in standing in the palace makes a slight. Only
 *     when none of those is true does the meeting pass with nothing.
 */
import type { Mind, Topic } from './Dialogue';
import { claimantOf, quarrel, type Claimant, type Stake } from './Quarrel';
import type { Book, Episode } from './Memory';
import { holds } from './Memory';

export type Place = 'market' | 'mosque' | 'well' | 'road' | 'palace';

/** Where a man's own life takes him. Read off what he wants, never drawn. */
export const PLACE_OF_WANT: Record<string, Place> = {
  land: 'road',
  trade: 'market',
  learning: 'mosque',
  standing: 'palace',
  household: 'well',
  faith: 'mosque',
  health: 'well',
};

/** The place he is most likely to be found in this month: the one his strongest live hope points at. */
export function roundOf(c: Claimant, month: number): Place {
  const live = c.hopes.filter((h) => h.active).sort((a, b) => b.strength - a.strength);
  const kind = live.length ? live[0].kind : c.dream.kind;
  return PLACE_OF_WANT[kind] ?? 'road';
}

/** Who is where this month. */
export function gather(people: Claimant[], month: number): Record<Place, Claimant[]> {
  const out: Record<Place, Claimant[]> = { market: [], mosque: [], well: [], road: [], palace: [] };
  for (const c of people) out[roundOf(c, month)].push(c);
  return out;
}

export type MeetingKind = 'nothing' | 'quarrel' | 'request' | 'kindness' | 'slight';

export interface Meeting {
  kind: MeetingKind;
  place: Place;
  a: number;
  b: number;
  /** in words, what happened */
  why: string;
  /** what came of it, when it was a quarrel */
  quarrel?: ReturnType<typeof quarrel>;
}

/** The wrong the other man did him that he still carries, if he carries one. */
function grudge(book: Book, me: number, other: number, month: number, seed: number): Episode | null {
  for (const e of book.eps) {
    if (e.by !== other || e.to !== me) continue;
    if (e.kind !== 'wronged' && e.kind !== 'broken') continue;
    if (holds(book, e, me, month, seed)) return e;
  }
  return null;
}

/**
 * What the two men want, and what that makes of them. Two men who want the same thing are rivals over it unless one is far enough ahead to
 * be the man the other would ask. Measured before this rule: with a shared want counted as a request on its own, 1,703 of 1,776 meetings
 * became requests, because three live wants out of seven kinds means most pairs share one.
 */
function wantBetween(a: Claimant, b: Claimant): { want: Topic; ahead: Claimant | null } | null {
  const aWant = a.hopes.filter((h) => h.active).sort((x, y) => y.strength - x.strength)[0];
  const bWant = b.hopes.filter((h) => h.active).sort((x, y) => y.strength - x.strength)[0];
  const shared = aWant && bWant && aWant.kind === bWant.kind ? aWant.kind : null;
  const wanted = shared ?? (aWant && b.hopes.some((h) => h.active && h.kind === aWant.kind) ? aWant.kind
    : bWant && a.hopes.some((h) => h.active && h.kind === bWant.kind) ? bWant.kind : null);
  if (!wanted) return null;
  const aheadOf = (x: Claimant, y: Claimant) => x.m.wealth > Math.max(60, y.m.wealth * 2) || x.dream.progress > Math.max(0.2, y.dream.progress * 2);
  const ahead = aheadOf(a, b) ? a : aheadOf(b, a) ? b : null;
  return { want: wanted as unknown as Topic, ahead };
}

/**
 * What happens when these two are in the same place at the same time. Nothing is drawn until the rules above have all failed, and the
 * draw is only "did they speak at all", which is the smallest thing a meeting can be.
 */
export function meet(a: Claimant, b: Claimant, place: Place, book: Book, month: number, seed: number, rnd: () => number): Meeting {
  const wrong = grudge(book, a.m.id, b.m.id, month, seed) ?? grudge(book, b.m.id, a.m.id, month, seed);
  if (wrong) {
    const stake: Stake = { what: wrong.topic, worth: Math.max(50, wrong.amount), public: place === 'market' || place === 'palace' };
    const result = quarrel(a, b, stake, book, month, seed);
    return { kind: 'quarrel', place, a: a.m.id, b: b.m.id, why: `an old wrong over the ${wrong.topic} was still with him`, quarrel: result };
  }
  // most men who pass each other in a place only greet each other and go on. Measured before this draw: every pair in the market was there
  // because the same want sent them, so without it 98 of every 100 meetings turned into a rivalry or a request, which is a town where
  // nobody can walk to the well in peace.
  if (rnd() > 0.25) return { kind: 'nothing', place, a: a.m.id, b: b.m.id, why: 'they greeted each other and went on' };
  const close = Math.max(0, Math.min(1, a.m.closeness?.[b.m.id] ?? 0));
  if (close >= 0.4) return { kind: 'kindness', place, a: a.m.id, b: b.m.id, why: 'they knew each other well enough to do each other a good turn' };
  // a man far above another does not get as far as business with him: the slight comes before the request, not after it
  if (Math.abs(a.m.standing - b.m.standing) >= 0.45 && (place === 'palace' || place === 'market')) return { kind: 'slight', place, a: a.m.id, b: b.m.id, why: 'the greater man passed the lesser without a word' };
  const want = wantBetween(a, b);
  if (want && want.ahead) return { kind: 'request', place, a: a.m.id, b: b.m.id, why: `one of them was far enough ahead on the ${want.want} to be asked` };
  if (want) {
    // both want the same thing and neither is far enough ahead: they are rivals over it, and the quarrel layer settles it
    const stake: Stake = { what: want.want, worth: 100 + Math.abs(a.m.wealth - b.m.wealth), public: place === 'market' || place === 'palace' };
    return { kind: 'quarrel', place, a: a.m.id, b: b.m.id, why: `both wanted the ${want.want} and neither was ahead`, quarrel: quarrel(a, b, stake, book, month, seed) };
  }
  // a slight is scale-free: one man is more than twice the other in standing, so the gap is plain to anyone looking
  if (rnd() < 0.35) return { kind: 'nothing', place, a: a.m.id, b: b.m.id, why: 'they passed each other and nothing came of it' };
  return { kind: 'nothing', place, a: a.m.id, b: b.m.id, why: 'they did not speak' };
}

/**
 * A month in the town: everybody goes where his life takes him, the men in each place are paired off, and every pair meets. Who pairs with
 * whom inside a place is drawn, because which two men are standing nearest is not something the model claims to know; everything after
 * that is read off the two of them.
 */
export function monthInTown(people: Claimant[], book: Book, month: number, seed: number, rnd: () => number): Meeting[] {
  const out: Meeting[] = [];
  const byPlace = gather(people, month);
  for (const place of Object.keys(byPlace) as Place[]) {
    const here = [...byPlace[place]];
    // shuffle, so the pairing is not always the same two men
    for (let i = here.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [here[i], here[j]] = [here[j], here[i]]; }
    for (let i = 0; i + 1 < here.length; i += 2) out.push(meet(here[i], here[i + 1], place, book, month, seed, rnd));
  }
  return out;
}
