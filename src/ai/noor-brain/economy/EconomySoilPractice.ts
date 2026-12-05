// A named practice that puts strength back into rested ground.
//
// The ground as the world has it recovers 0.005 for every share left alone and loses 0.03 for every share cropped, so it
// only holds while under 14.3 per cent of the arable is farmed. Resting ground alone made the kingdom worse, because
// resting takes food out of this year's harvest and the base recovery is too slow to pay it back. This module adds the
// practice the base has no room for: ground that is rested comes back stronger than it went, by a named amount.
//
// The rule does not touch the kingdom's own files. It rests ground through the fallow rule and then credits the ground
// with the practice's recovery on exactly the share that was rested, so the books stay honest: nothing is created, the
// rested ground simply recovers faster because someone worked at it.
import { Economy } from './Economy';
import { restGround, newRest, restShare, type FallowYear } from './EconomyFallow';

/** Authored: what the practice puts back into rested ground, per share rested, each year. */
export const PRACTICE = {
  recovery_per_rested_share: 0.020,
  note: 'authored: one number, and it is the whole question. The base ground recovers 0.005 per share rested and needs '
    + '0.038 to hold at the share the kingdom farms; this says a worked fallow recovers 0.020. The measurement that '
    + 'settles it is the kingdom with the practice against the kingdom without it, on the same history, and the arithmetic '
    + 'that says how much recovery the share farmed actually needs',
};

interface World { n: number; land: Float64Array; soil: number }
interface Seam { k: { year: number; w: World; cfg: { arable_total: number } } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

export interface PracticeYear extends FallowYear { cropped_share: number; credited: number; soil_after: number }

/** Rest the ground while it is weak and credit the practice's recovery to the share that was rested. */
export function workTheFallow(eco: Economy, held: Float64Array, recovery = PRACTICE.recovery_per_rested_share):
{ year: PracticeYear; rest: Float64Array } {
  const out = restGround(eco, held);
  const s = seam(eco);
  const w = s.k.w;
  const arable = Math.max(s.k.cfg.arable_total, 1);
  const croppedShare = out.year.cropped / arable;
  const restedShare = Math.max(0, 1 - croppedShare);
  const credited = restedShare * recovery;
  w.soil = Math.min(1.0, w.soil + credited);
  return { rest: out.rest, year: { ...out.year, cropped_share: croppedShare, credited, soil_after: w.soil } };
}

/** The recovery the ground would need to hold its strength at a given cropped share, for a reader who wants the test. */
export function recoveryNeeded(croppedShare: number, depletion = 0.03): number {
  if (croppedShare <= 0) return 0;
  return (depletion * croppedShare) / Math.max(1 - croppedShare, 1e-9);
}

/** What the fallow rule alone would rest at a given fertility, re-exported so one file describes the whole rule. */
export { restShare, newRest };
