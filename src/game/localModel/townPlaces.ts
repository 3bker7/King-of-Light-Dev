/**
 * townPlaces — where a man's life takes him, and who is far
 * ahead of whom (Chain Step 5, NB-057 E20 + NB-059 E21).
 *
 * Source: NoorBrain Town.ts (commit bdfdedd), READ, with its
 * test file tests/noor-brain-town-meetings-test.ts read. The
 * source's meeting resolution (meet / monthInTown, NB-058) is
 * NOT linked — it invokes the quarrel, the heart of friction
 * zone 1, and stays in the full-link study. What IS linked
 * here is pure and read-only: the want→place map, the place
 * of a man, who is where, and the "far ahead" test.
 *
 * NB-057 — THE MAP (copied verbatim). Five places, because
 * the game has five: market, mosque, well, road, palace.
 * Where a man goes is read off what he wants, never drawn.
 * A hope is a forward want with a strength; a dream is the
 * want he carries when no live hope speaks.
 *
 * NB-059 — FAR AHEAD (the test shape copied; the floors
 * adapted — see AHEAD_WEALTH_FLOOR). One rule separates a
 * request from a rivalry: a shared want becomes a request
 * only when one man is FAR ahead on it.
 */

/** The five places of the town. */
export type Place = 'market' | 'mosque' | 'well' | 'road' | 'palace';

/** NB-057 (copied verbatim, NoorBrain Town.ts PLACE_OF_WANT,
 *  commit bdfdedd): each want points at its place — trade to
 *  the market, faith and learning to the mosque, family and
 *  health to the well, land to the road, standing to the
 *  palace. */
export const PLACE_OF_WANT: Record<string, Place> = {
  land: 'road',
  trade: 'market',
  learning: 'mosque',
  standing: 'palace',
  household: 'well',
  faith: 'mosque',
  health: 'well',
};

/** One forward want: its kind, how strongly he holds it, and
 *  whether it is alive in him now. The source's Hope shape. */
export interface TownWant {
  kind: string;
  strength: number;
  active: boolean;
}

/** The want he carries when no live hope speaks — with the
 *  progress toward it, when a progress value exists. Our
 *  Citizen carries no dream progress today, so `progress` is
 *  optional: a missing cause leaves nothing (NB-050). */
export interface TownDream {
  kind: string;
  progress?: number;
}

/** A man, as the town layer reads him: his id, his money, the
 *  wants he carries, his dream. This is an EXPLICIT input,
 *  not a Citizen field — our Citizen has no hope/dream fields
 *  (verified: no 'hope'/'dream' in types.ts, citizens.ts,
 *  localModel/, modelWiring.ts), so nothing is invented on
 *  Citizen and no silent default is used. The day the hopes
 *  mechanic exists, it fills this shape. */
export interface WantCarrier {
  id: number;
  wealth: number;
  wants: TownWant[];
  dream: TownDream;
  /** S3 (Life.ts wantFor): the FORMED want, when the carrier
   *  was built on the town path. roundOf reads it FIRST —
   *  Life's layer order: the want he actually carries decides
   *  where he goes; hopes decide only when no want was
   *  formed. Absent = the E20 behaviour exactly. This field
   *  makes townPlaces the SINGLE source of place decisions:
   *  every consumer (the movement seam, the citizen-life
   *  movement layer) resolves places through roundOf. */
  want?: string;
}

/** NB-057 (copied verbatim, NoorBrain Town.ts roundOf): the
 *  place he is most likely to be found in this month — the
 *  place of his strongest LIVING hope, else his dream. A kind
 *  the map does not know falls back to the road (the source's
 *  own fallback). `month` is carried for signature fidelity —
 *  the source takes it and does not use it; the place is read
 *  off the man, never drawn. Equal strengths: the first
 *  listed wins (stable sort, the source's sort). */
export function roundOf(c: WantCarrier, _month: number): Place {
  const live = c.wants.filter((h) => h.active).sort((a, b) => b.strength - a.strength);
  const kind = c.want ?? (live.length ? live[0].kind : c.dream.kind);
  return PLACE_OF_WANT[kind] ?? 'road';
}

/** NB-057 (copied verbatim, NoorBrain Town.ts gather): who is
 *  where this month. Every place key is present, even empty. */
export function gather(people: WantCarrier[], month: number): Record<Place, WantCarrier[]> {
  const out: Record<Place, WantCarrier[]> = { market: [], mosque: [], well: [], road: [], palace: [] };
  for (const c of people) out[roundOf(c, month)].push(c);
  return out;
}

/** NB-057 — THE LIVE ADAPTER (our input, the source's map).
 *  Our Citizen's live want-signal is the snapshot's NEEDS
 *  (snapshots.ts: the strongest unmet need is what a man
 *  wants right now, and the place it points at is where his
 *  life takes him to meet it). The mapping need→want-kind:
 *  food/money/work/clothing→trade (market — he buys, or seeks
 *  work, there); housing/shelter/family→household (well);
 *  health/water→health (well); prayer→faith (mosque). Rest
 *  and leisure map to NOTHING — they are states, not errands
 *  — so a man whose strongest need is one of those falls
 *  through to the source's 'road' fallback, exactly as the
 *  source's code does for a foreign kind. The mechanism is
 *  untouched; only the input is ours. */
const NEED_TO_WANT: Record<string, string> = {
  food: 'trade',
  money: 'trade',
  work: 'trade',
  clothing: 'trade',
  housing: 'household',
  shelter: 'household',
  family: 'household',
  health: 'health',
  water: 'health',
  prayer: 'faith',
};

export function placeOfNeeds(needs: readonly { key: string; level: number }[]): Place {
  if (needs.length === 0) return 'road';
  const top = [...needs].sort((a, b) => b.level - a.level)[0];
  const kind = NEED_TO_WANT[top.key];
  return kind !== undefined ? PLACE_OF_WANT[kind] ?? 'road' : 'road';
}

/**
 * NB-059 — THE MONEY FLOOR (adapted, measured — the source's
 * 60 gold is REFUSED). Our town's wealth runs 0..12 gold
 * (30 genesis kingdoms, 300 citizens, measured 2026-12-05:
 * mean 4.35, p50 4, p75 8, p90 10, max 12; 92/300 at zero).
 * A 60-gold floor fires for 0% of pairs — a dead rule. The
 * floor is 10: the town's p90 (the top decile), just under
 * one day's minimum wage (12 gold — the salary floor), so
 * "far ahead" means a gap a man can see in a day's work.
 * Measured firing rates on random genesis pairs: floor 5 →
 * 31.4% (too common — that IS the NB-058 defect: every
 * market meeting becomes a request); floor 10 → 8.7% (the
 * request stays the exception); floor 20 → 0% (dead). Honest
 * limit, also measured: after 12 months of monthly-only
 * driving citizens' wealth drains to ~0 (max 2), so the
 * money test fires for 0% there — that is the monthly-driving
 * economy (the daily earning layer never runs), not the
 * floor; in live play citizens earn wages and the spread
 * returns.
 */
export const AHEAD_WEALTH_FLOOR = 10;

/** NB-059 — THE PROGRESS FLOOR (the source's 0.2, kept as
 *  the named provisional on a 0..1 progress scale). No
 *  dream-progress value exists on our Citizen today, so the
 *  progress test is inert until the dream mechanic supplies
 *  one. Mapping progress to standing or to a prior weight
 *  was REFUSED: neither is progress toward a dream. */
export const AHEAD_PROGRESS_FLOOR = 0.2;

/** NB-059 (copied shape, NoorBrain Town.ts aheadOf): a man is
 *  "far ahead" of another on a shared want when his money is
 *  more than twice the other's (and over the floor) OR his
 *  dream progress is more than twice the other's (and over
 *  its floor). Strictly more than twice: exactly twice is
 *  NOT far ahead. The progress half fires only when BOTH men
 *  carry a progress value — a missing cause leaves nothing
 *  (NB-050), so the money half decides alone until the dream
 *  mechanic exists. */
export function aheadOf(a: WantCarrier, b: WantCarrier): boolean {
  if (a.wealth > Math.max(AHEAD_WEALTH_FLOOR, b.wealth * 2)) return true;
  const ap = a.dream.progress;
  const bp = b.dream.progress;
  if (ap === undefined || bp === undefined) return false;
  return ap > Math.max(AHEAD_PROGRESS_FLOOR, bp * 2);
}

/** NB-059 (copied shape, NoorBrain Town.ts wantBetween): what
 *  two men want, and what that makes of them. The shared want
 *  is both men's strongest kind when they match, else one
 *  man's strongest kind when it lives among the other's
 *  active wants; no shared want is null. `ahead` is the man
 *  far enough ahead to be asked — or null, when neither is:
 *  then the two are rivals over the want, not a request.
 *  The NB-058 defect guard lives HERE: a shared want alone
 *  never makes a request — without `ahead`, the meeting is
 *  a rivalry (the meeting layer, NB-058, decides what a
 *  rivalry becomes; it is not linked). */
export function wantBetween(
  a: WantCarrier,
  b: WantCarrier,
): { want: string; ahead: WantCarrier | null } | null {
  const strongest = (c: WantCarrier) =>
    c.wants.filter((h) => h.active).sort((x, y) => y.strength - x.strength)[0];
  const aWant = strongest(a);
  const bWant = strongest(b);
  const shared = aWant && bWant && aWant.kind === bWant.kind ? aWant.kind : null;
  const wanted =
    shared ??
    (aWant && b.wants.some((h) => h.active && h.kind === aWant.kind)
      ? aWant.kind
      : bWant && a.wants.some((h) => h.active && h.kind === bWant.kind)
        ? bWant.kind
        : null);
  if (!wanted) return null;
  const ahead = aheadOf(a, b) ? a : aheadOf(b, a) ? b : null;
  return { want: wanted, ahead };
}
