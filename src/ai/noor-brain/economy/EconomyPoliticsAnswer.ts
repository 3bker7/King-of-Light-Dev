// EconomyPoliticsAnswer.ts - what happens when the crown answers a conspiracy. NEW FILE.
//
// The advice sheet tells the king that the powerful have turned and what each answer would cost. This is what the
// answer actually does: buy them, break them, set one against the others, or concede and rule through them. It is the
// only place in the politics layer that writes to the kingdom, and it only writes when the player answers.
//
// Every number below is an authored design choice, named here, and each one has a measurement in the politics
// measured document. None of it decides anything for the player: the crown asks, the player answers.
import { Economy } from './Economy';
import type { PoliticsState } from './EconomyPolitics';

// 'lowertax' is not a way of buying the powerful off: it is the only answer that reaches the cause. The king's kind
// sets the tax every year from the kingdom's base rate, so the base rate is what a crown actually changes when it
// decides to tax less. Authored: an answer halves the base rate.
export type Answer = 'buy' | 'break' | 'divide' | 'concede' | 'lowertax';

/** Authored: what each answer costs and what it does. */
export const ANSWER = {
  buy_treasury_share: 0.25, buy_loyalty: 0.30,
  break_ground_share: 0.30, break_plot_threshold: 5.0, break_loyalty: 0.15, break_standing: 0.10,
  divide_loyalty: 0.10, divide_standing: 0.05,
  concede_loyalty: 0.35, concede_standing: 0.12,
  lowertax_share: 0.50, lowertax_floor: 0.02,
  challenge_reset: 0,
};

interface Seam {
  k: {
    year: number; w: { n: number; treasury: number; land: Float64Array; p_food: number };
    cur: Record<string, unknown>;
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export interface AnswerResult {
  choice: Answer; year: number; goldSpent: number; groundTaken: number; loyaltyBefore: number; loyaltyAfter: number;
  standingBefore: number; standingAfter: number; note: string;
}

/**
 * Apply the crown's answer to a conspiracy. Buying and conceding spend or give away what the crown has; breaking takes
 * ground from the great houses and returns it to the crown's own pool; dividing buys one house's friendship with
 * favour shown to it. Every answer resets the streak, because after an answer the conspiracy is no longer the same
 * conspiracy - what follows is measured, not assumed.
 */
export function answerChallenge(eco: Economy, state: PoliticsState, choice: Answer): { result: AnswerResult; state: PoliticsState } {
  const s = seam(eco);
  const loyaltyBefore = state.elite, standingBefore = state.legitimacy;
  let goldSpent = 0, groundTaken = 0, elite = state.elite, legitimacy = state.legitimacy;
  let note = '';
  if (choice === 'buy') {
    goldSpent = Math.max(0, s.k.w.treasury) * ANSWER.buy_treasury_share;
    s.k.w.treasury -= goldSpent;
    elite = clamp01(elite + ANSWER.buy_loyalty);
    note = 'gold moved from the crown to the houses that were turning';
  } else if (choice === 'break') {
    const land = s.k.w.land;
    for (let i = 0; i < land.length; i++) {
      if (land[i] > ANSWER.break_plot_threshold) {
        const cut = land[i] * ANSWER.break_ground_share;
        land[i] -= cut;
        groundTaken += cut;
      }
    }
    elite = clamp01(elite + ANSWER.break_loyalty);
    legitimacy = clamp01(legitimacy - ANSWER.break_standing);
    note = 'the great houses lost their largest plots; the ground returned to the crown\'s own pool, and the crown is feared for it';
  } else if (choice === 'divide') {
    elite = clamp01(elite + ANSWER.divide_loyalty);
    legitimacy = clamp01(legitimacy - ANSWER.divide_standing);
    note = 'one house was raised above the others; favour is a grievance to the rest';
  } else if (choice === 'lowertax') {
    const cfg = (s.k as unknown as { cfg: { tax_rate: number } }).cfg;
    const before = cfg.tax_rate;
    cfg.tax_rate = Math.max(ANSWER.lowertax_floor, cfg.tax_rate * ANSWER.lowertax_share);
    note = `the kingdom's base tax rate halved from ${before.toFixed(3)} to ${cfg.tax_rate.toFixed(3)}; the king's own greed still multiplies it`;
  } else {
    elite = clamp01(elite + ANSWER.concede_loyalty);
    legitimacy = clamp01(legitimacy - ANSWER.concede_standing);
    note = 'the crown yielded and reigns through the houses that turned';
  }
  const result: AnswerResult = { choice, year: s.k.year, goldSpent, groundTaken, loyaltyBefore, loyaltyAfter: elite,
    standingBefore, standingAfter: legitimacy, note };
  return { result, state: { ...state, elite, legitimacy, challengeYears: ANSWER.challenge_reset } };
}
