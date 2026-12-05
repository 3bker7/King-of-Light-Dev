// Rest the ground when its strength falls.
//
// The corrected world starves because the kingdom crops its ground faster than the ground recovers: fertility slides to its
// floor and the harvest falls by more than half while fields and hands both grow. Holding fertility where it stood makes
// the same world grow to 216,136 people instead of falling to 127, so fertility is the binding constraint. A bigger
// recovery number would be a number; this module is the rule instead: while the ground is weak, part of it is rested.
//
// Ground that is rested leaves the household's holding and comes back when the ground has recovered. Nothing is created
// and nothing is destroyed: what is rested is remembered, per person, and returned. The two authored numbers are how weak
// the ground must be before resting starts, and how much of it is rested at the weakest; the measurement that settles them
// is whether the kingdom stops falling with the rule on and falls with it off, on its own thousand years.
import { Economy } from './Economy';

/** Authored: when resting starts and how far it goes. */
export const FALLOW = {
  start_below: 0.40,
  rest_at_weakest: 0.50,
  note: 'authored: two numbers, both about the ground rather than about the outcome. The measurement that settles them is '
    + 'the kingdom with the rule against the kingdom without it, on the same history',
};

interface World { n: number; land: Float64Array; soil: number }
interface Seam { k: { year: number; w: World; cfg: { arable_total: number } } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

export interface FallowYear { year: number; rested: number; cropped: number; soil: number; people: number }

/** What is rested, per person, so it can be given back. One array lives for the whole run. */
export function newRest(w: World): Float64Array { return new Float64Array(w.n); }

/** Rest a share of the ground while it is weak, and give back what has recovered. Called after the year has advanced. */
export function restGround(eco: Economy, held: Float64Array): { year: FallowYear; rest: Float64Array } {
  const s = seam(eco);
  const w = s.k.w;
  let rest = held;
  if (rest.length !== w.n) {
    // the kingdom's people change; what was rested by people who are gone stays rested
    const grown = new Float64Array(w.n);
    grown.set(rest.subarray(0, Math.min(rest.length, w.n)));
    rest = grown;
  }
  const share = w.soil >= FALLOW.start_below
    ? 0.0
    : Math.min(FALLOW.rest_at_weakest, FALLOW.rest_at_weakest * (FALLOW.start_below - w.soil) / FALLOW.start_below);
  let rested = 0, cropped = 0;
  for (let i = 0; i < w.n; i++) {
    const held = w.land[i];
    if (share <= 0) {
      if (rest[i] > 0) { w.land[i] += rest[i]; rest[i] = 0; }
    } else {
      const want = (held + rest[i]) * share;
      const move = want - rest[i];
      if (move > 0) { const take = Math.min(move, held); w.land[i] -= take; rest[i] += take; }
      else if (move < 0) { const back = Math.min(-move, rest[i]); w.land[i] += back; rest[i] -= back; }
    }
    rested += rest[i]; cropped += w.land[i];
  }
  return { rest, year: { year: s.k.year, rested, cropped, soil: w.soil, people: w.n } };
}

/** The share of the ground the rule would rest at a given fertility, for a reader who wants the arithmetic. */
export function restShare(soil: number): number {
  if (soil >= FALLOW.start_below) return 0;
  return Math.min(FALLOW.rest_at_weakest, FALLOW.rest_at_weakest * (FALLOW.start_below - soil) / FALLOW.start_below);
}
