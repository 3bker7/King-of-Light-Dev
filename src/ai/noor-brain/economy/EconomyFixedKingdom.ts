// The fixed world, wired into the model the game runs.
//
// The food fault was found and proved: the ground wears out because the kingdom crops more than it can carry. The fix has
// two halves, both measured - a worked fallow that puts strength back into rested ground, and a limit that ground is not
// broken past what it can carry. This module is the seam that runs a live kingdom on those rules, so that what the game
// runs is the world that holds its thousand years rather than the world whose price was stopped at 9.0.
//
// The king is still the player. Nothing here decides anything: the rules are the world's, and the advice sheet that comes
// out of it is still readings and options.
import { Economy } from './Economy';
import { yearRecord, worldIndex } from './EconomyWorldTape';
import { answerPrice } from './EconomyLandTenancy';
import { workTheFallow, newRest, PRACTICE, recoveryNeeded } from './EconomySoilPractice';
import { limitGround, carriedShare } from './EconomyGroundLimit';
import { recordLive } from './EconomyAdvisor';
import type { Tape } from './EconomyFirms';

/** What the fixed rules carry from one year to the next: the ground that is resting, and the strength it is meant to reach. */
export interface FixedState { rest: Float64Array; recovery: number }

interface World { n: number; land: Float64Array; soil: number }
interface Seam { k: { year: number; w: World & { p_food: number; n: number }; cfg: { arable_total: number; soil_depletion: number } } }
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/** The state a fresh kingdom starts with under the fixed rules. */
export function newFixedState(eco: Economy, recovery = PRACTICE.recovery_per_rested_share): FixedState {
  return { rest: newRest(seam(eco).k.w), recovery };
}

/** One year of the fixed world: the price answers the shortage, the fallow puts strength back, the ground is not over-broken. */
export function advanceFixed(eco: Economy, state: FixedState): FixedState {
  const s = seam(eco);
  const before = s.k.w.p_food;
  eco.advance(1);
  answerPrice(eco, before);
  const worked = workTheFallow(eco, state.rest, state.recovery);
  limitGround(eco, state.recovery);
  return { rest: worked.rest, recovery: state.recovery };
}

/**
 * The world the firms meet, recorded from a live kingdom running on the fixed rules. Same tape shape as the advisor's own
 * recording, so the firm layer, the diagnostics and the advice sheet all read it unchanged.
 */
export function recordLiveFixed(eco: Economy, years: number, seed: number, state: FixedState):
{ tape: Tape; state: FixedState } {
  const s = seam(eco);
  const k = s.k as unknown as Parameters<typeof yearRecord>[0];
  const widx = worldIndex(seed, years + s.k.year);
  const rows: Tape['rows'] = [];
  const pools: Tape['pools'] = [];
  let carry = state;
  for (let i = 0; i < years; i++) {
    carry = advanceFixed(eco, carry);
    const { row, pool } = yearRecord(k, s.k.year, widx, seed);
    rows.push(row); pools.push(pool);
  }
  const base = recordLive(eco, 0, seed);
  return { tape: { seed, years: rows.length, rows, pools, engine: base.engine }, state: carry };
}

/** What the ground itself says, in the few numbers a king can act on. */
export function groundReading(eco: Economy, recovery: number): Record<string, number> {
  const s = seam(eco);
  const arable = Math.max(s.k.cfg.arable_total, 1);
  let cropped = 0;
  for (let i = 0; i < s.k.w.n; i++) cropped += s.k.w.land[i];
  const share = cropped / arable;
  const depletion = s.k.cfg.soil_depletion ?? 0.03;
  return {
    fertility: s.k.w.soil,
    cropped_share: share,
    carried_share: carriedShare(recovery, depletion),
    recovery_of_the_practice: recovery,
    recovery_this_share_needs: recoveryNeeded(share, depletion),
    acres_carried: arable * carriedShare(recovery, depletion),
    acres_cropped: cropped,
  };
}
