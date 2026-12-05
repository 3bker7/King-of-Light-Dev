/**
 * reputation — what a resolved quarrel does to how the town
 * sees the two men (NoorBrain link study S7: Reputation.ts,
 * 2026-12-05).
 *
 * Source: NoorBrain Reputation.ts (dev repo main, read
 * 2026-12-05), copied nearly whole: weightFor (saw 0.12 /
 * heard 0.05, closeness discount ×(1 − close×0.6)), witnessed,
 * heardOf (a story counts only from someone the listener is
 * close to), standingAfter, and spreadStory with its three
 * declared design numbers (TELL_AT 0.3, HOP_SHARE ⅓,
 * WORTH_TELLING 0.005, max 6 hops).
 *
 * The law of this layer, his and ours (§3.1/§3.3): these are
 * PROPOSAL functions. They write no standing, move no gold,
 * and mutate nothing — they say what each witness or hearer
 * WOULD now think, as {viewer, subject, delta, why, saw}
 * records, and the game's own standing reads decide what to
 * do with them. Closeness is the caller's read (NB-019),
 * supplied as a lookup, exactly as in the meeting engine.
 *
 * Inputs are OUR resolution shape (S6's QuarrelResolution:
 * winner + the situation's public flag), not his
 * QuarrelResult — the seam is the resolution record.
 */
import type { QuarrelResolution } from './quarrelResolution';

export interface StandingChange {
  viewer: number;
  subject: number;
  /** -1..1, for the game to apply to whatever scale it keeps */
  delta: number;
  why: string;
  saw: boolean;
}

export type ClosenessLookup = (viewerId: number, subjectId: number) => number;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** How far a view moves: less for a man he is close to, and
 *  less for a story than for the sight of it. */
function weightFor(viewer: number, subject: number, saw: boolean, closenessOf: ClosenessLookup): number {
  const close = clamp01(closenessOf(viewer, subject));
  return Math.max(0, (saw ? 0.12 : 0.05) * (1 - close * 0.6));
}

export interface ResolvedQuarrelView {
  resolution: QuarrelResolution;
  public: boolean;
  aId: number;
  bId: number;
}

function winnerLoser(view: ResolvedQuarrelView): { win: number; lose: number } | null {
  if (view.resolution.winner === 'none' || !view.public) return null;
  return view.resolution.winner === 'a'
    ? { win: view.aId, lose: view.bId }
    : { win: view.bId, lose: view.aId };
}

/** The quarrel as the men standing around it take it. Only a
 *  public quarrel with a winner moves anybody. */
export function witnessed(
  view: ResolvedQuarrelView,
  witnessIds: readonly number[],
  closenessOf: ClosenessLookup,
): StandingChange[] {
  const wl = winnerLoser(view);
  if (!wl) return [];
  const out: StandingChange[] = [];
  for (const w of witnessIds) {
    if (w === view.aId || w === view.bId) continue;
    const up = weightFor(w, wl.win, true, closenessOf);
    const down = weightFor(w, wl.lose, true, closenessOf);
    if (up > 0) out.push({ viewer: w, subject: wl.win, delta: up, why: 'he held to it and was not moved', saw: true });
    if (down > 0) out.push({ viewer: w, subject: wl.lose, delta: -down, why: 'he lost it in front of others', saw: true });
  }
  return out;
}

/** The same quarrel as it reaches a man who was not there. A
 *  story is worth less than the sight of it, and it only
 *  counts when it comes from someone the listener is close
 *  to; a story from a stranger moves nothing. */
export function heardOf(
  view: ResolvedQuarrelView,
  listenerIds: readonly number[],
  teller: number,
  closenessOf: ClosenessLookup,
): StandingChange[] {
  const wl = winnerLoser(view);
  if (!wl) return [];
  const out: StandingChange[] = [];
  for (const l of listenerIds) {
    if (l === view.aId || l === view.bId || l === teller) continue;
    const trust = clamp01(closenessOf(l, teller));
    if (trust <= 0) continue;
    const up = weightFor(l, wl.win, false, closenessOf) * trust;
    const down = weightFor(l, wl.lose, false, closenessOf) * trust;
    if (up > 0) out.push({ viewer: l, subject: wl.win, delta: up, why: `he heard from ${teller} that he held to it`, saw: false });
    if (down > 0) out.push({ viewer: l, subject: wl.lose, delta: -down, why: `he heard from ${teller} that he lost it`, saw: false });
  }
  return out;
}

/** Everything a quarrel did to how the town sees the two
 *  men, seen and heard, added up per viewer and subject. */
export function standingAfter(changes: readonly StandingChange[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of changes) {
    const k = `${c.viewer}->${c.subject}`;
    m.set(k, (m.get(k) ?? 0) + c.delta);
  }
  return m;
}

/** His three declared design numbers, kept as named constants. */
export const TELL_AT = 0.3;
export const HOP_SHARE = 1 / 3;
export const WORTH_TELLING = 0.005;

/** A story walks the closeness chain: each hop reaches only
 *  men the teller is close to (≥ TELL_AT), carries a third of
 *  the last hop, and dies below WORTH_TELLING. */
export function spreadStory(
  view: ResolvedQuarrelView,
  tellerIds: readonly number[],
  townsfolkIds: readonly number[],
  closenessOf: ClosenessLookup,
  firstHand: readonly StandingChange[],
): { changes: StandingChange[]; reached: number[]; hops: number } {
  const out: StandingChange[] = [...firstHand];
  const wl = winnerLoser(view);
  if (!wl) return { changes: out, reached: [], hops: 0 };
  let frontier = tellerIds.filter((t) => t !== view.aId && t !== view.bId);
  const reached = new Set<number>(frontier);
  let hops = 0;
  let weight = (frontier.length ? weightFor(frontier[0], wl.win, false, closenessOf) : 0) * HOP_SHARE;
  while (frontier.length && weight >= WORTH_TELLING && hops < 6) {
    hops++;
    const next: number[] = [];
    for (const teller of frontier) {
      for (const l of townsfolkIds) {
        if (reached.has(l) || l === view.aId || l === view.bId) continue;
        const close = clamp01(closenessOf(l, teller));
        if (close < TELL_AT) continue;
        out.push({ viewer: l, subject: wl.win, delta: weight * close, why: `he heard from ${teller} that he held to it`, saw: false });
        out.push({ viewer: l, subject: wl.lose, delta: -weight * close, why: `he heard from ${teller} that he lost it`, saw: false });
        reached.add(l);
        next.push(l);
      }
    }
    frontier = next;
    weight *= HOP_SHARE;
  }
  return { changes: out, reached: [...reached], hops };
}
