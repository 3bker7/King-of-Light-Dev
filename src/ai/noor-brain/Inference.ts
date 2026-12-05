/**
 * Inference: conclusions from partial signals, and where they go wrong.
 *
 * NEW FILE. A person does not see the treasury. They see the road, the tax
 * collector at the door and a neighbour's new roof. This file turns what a
 * person can observe into what they conclude, with errors that have causes.
 *
 * MECHANISMS AND SOURCES
 *  1. Each visible signal is a noisy reading of a hidden state, combined by
 *     reliability (precision weighting, same form as Thinking.consult).
 *  2. Availability: what comes to mind easily is judged more common. Tversky and
 *     Kahneman 1973, https://doi.org/10.1016/0010-0285(73)90033-9. Here a vivid
 *     or recent event gets extra weight (VIVID_BOOST, authored).
 *  3. Signalling: people show wealth they want to be believed to have. Veblen
 *     effects, Bagwell and Bernheim, AER 1996,
 *     https://bernheim.people.stanford.edu/publications/veblen-effects-theory-conspicuous-consumption.
 *     So what a neighbour shows is a biased reading of what the neighbour has:
 *     the shown share of wealth is higher for the one who wants status.
 *  4. Bounded attention (Gabaix 2014, Sims 2003 cited in Thinking.ts): a person
 *     attends to few signals, the loudest first, and ignores the rest.
 *
 * AUTHORED (design choice, not a measured result): VIVID_BOOST, ATTENTION_SLOTS,
 * the display share formula.
 */

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

export interface Signal {
  name: string;
  /** what the signal implies about the hidden state, 0..1 */
  implies: number;
  /** how reliable that reading is, 0..1 */
  reliability: number;
  /** how loud it is (a new roof is loud, a ledger is silent) */
  salience: number;
  /** happened lately or vividly */
  vivid?: boolean;
}

export const VIVID_BOOST = 2;
export const ATTENTION_SLOTS = 3;

/**
 * What the person concludes about the hidden state. Only the loudest few
 * signals are attended to. Returns the estimate, which signals were used and
 * which were ignored (so the log can say what the person never looked at).
 */
export function infer(prior: number, priorReliability: number, signals: readonly Signal[]): { estimate: number; used: string[]; ignored: string[] } {
  const ranked = [...signals].sort((a, b) => (b.salience * (b.vivid ? VIVID_BOOST : 1)) - (a.salience * (a.vivid ? VIVID_BOOST : 1)) || a.name.localeCompare(b.name));
  const used = ranked.slice(0, ATTENTION_SLOTS);
  const ignored = ranked.slice(ATTENTION_SLOTS).map((s) => s.name);
  let w = Math.max(1e-6, clamp01(priorReliability)), acc = prior * w;
  for (const s of used) {
    const ww = Math.max(1e-6, clamp01(s.reliability)) * (s.vivid ? VIVID_BOOST : 1);
    w += ww; acc += s.implies * ww;
  }
  return { estimate: clamp01(acc / w), used: used.map((s) => s.name), ignored };
}

/**
 * Share of wealth a person shows. A status-seeker spends visibly, a cautious
 * person hides. Wealth 0..1, statusDrive 0..1. Design choice: shown share
 * between 0.1 and 0.9 of wealth, rising with the drive for status.
 */
export const shownShare = (statusDrive: number): number => 0.1 + 0.8 * clamp01(statusDrive);

/** What an onlooker reads from a neighbour's visible display. */
export function readNeighbour(neighbourWealth: number, neighbourStatusDrive: number): number {
  // Display is a share of true wealth, read by the onlooker as if everyone
  // displayed the same middle share (0.5). So the over or under reading is
  // exactly the gap between the neighbour's share and the assumed one.
  return clamp01(neighbourWealth * shownShare(neighbourStatusDrive) / shownShare(0.5));
}

/**
 * Households guess their standing from the neighbours they can see. The guess
 * is the mean of what is read. Returns the error against the true mean.
 */
export function perceivedMeanWealth(neigh: readonly { wealth: number; statusDrive: number }[]): { perceived: number; truth: number; error: number } {
  if (neigh.length === 0) return { perceived: 0, truth: 0, error: 0 };
  let p = 0, t = 0;
  for (const n of neigh) { p += readNeighbour(n.wealth, n.statusDrive); t += n.wealth; }
  p /= neigh.length; t /= neigh.length;
  return { perceived: p, truth: t, error: p - t };
}

/**
 * What a household concludes about the treasury from the three things it can
 * see. Each is a loose reading. The tax bite is loud and reliable about
 * tax, weak about the treasury. The road is slow and reliable about
 * investment. The neighbour's roof says "the kingdom is doing well" but is
 * biased by the display share.
 */
export function guessTreasury(prior: number, seen: { taxBite: number; roadQuality: number; neighbourShown: number; rulerSeen: boolean }): ReturnType<typeof infer> {
  const signals: Signal[] = [
    { name: 'road', implies: clamp01(seen.roadQuality), reliability: 0.5, salience: 0.5 },
    { name: 'tax_collector', implies: clamp01(1 - seen.taxBite * 3), reliability: 0.3, salience: 0.9 },
    { name: 'neighbour_roof', implies: clamp01(seen.neighbourShown), reliability: 0.25, salience: 0.7, vivid: true },
    { name: 'ruler_seen', implies: seen.rulerSeen ? 0.7 : 0.4, reliability: 0.2, salience: 0.3 },
  ];
  return infer(prior, 0.4, signals);
}
