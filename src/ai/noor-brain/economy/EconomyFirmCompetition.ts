// Competition instead of a share restriction: a firm keeps the custom its efficiency earns it, and no more.
//
// The capital ceiling this replaces was a fixed share of the kingdom's firm capital, and it bound in a quarter of all
// years. The outside analysis of this model made the point plainly: if the rule stands for competition, competition
// should come from prices, demand and efficiency, not from a number in a config; if it stands for an institution, it
// should be modelled as one.
//
// What replaces it here is a market rule with one authored number and no arbitrary total: each year the tracked firms'
// capital is shared out by efficiency - a firm's know-how against the best firm's - and a firm holding more than its
// share has the excess turned into cash it cannot reinvest. Nothing caps the cohort as a whole: a firm that is better
// than its rivals is allowed to grow without limit, which is the difference between this rule and the ceiling.
//
// Authored: the elasticity of a firm's share to its relative know-how (1.0: share is proportional to relative know-how).
// The measurement that would settle it is whether the resulting concentration matches the concentration the kingdom's
// own firm population shows; until then it is a choice, not a result.
import type { Firm } from './EconomyFirms';
import { r4 } from './EconomyFirms';

/** Authored: how strongly a firm's share of the market follows its know-how against the best firm's. */
export const COMPETITION = {
  elasticity: 1.0,
  note: 'authored: share proportional to relative know-how; the test that would settle it is the concentration of the '
    + 'kingdom\'s own firm population',
};

/**
 * Share the tracked market out by efficiency. Returns the capital moved out of firms that were holding more custom than
 * their efficiency earns, and records it on each firm's last year of books exactly as the ceiling did, so the
 * diagnostics read either rule the same way.
 */
export function compete(firms: Firm[], y: number): number {
  const live = firms.filter((f) => f.alive);
  if (live.length < 2) return 0.0;
  let best = 0.0;
  for (const f of live) if (f.know > best) best = f.know;
  if (!(best > 0)) return 0.0;
  const w = live.map((f) => Math.pow(Math.max(f.know, 0) / best, COMPETITION.elasticity));
  const sw = w.reduce((a, b) => a + b, 0);
  const tot = live.reduce((a, f) => a + f.K, 0);
  if (!(sw > 0) || !(tot > 0)) return 0.0;
  let moved = 0.0;
  for (let i = 0; i < live.length; i++) {
    const f = live[i];
    const cap = tot * (w[i] / sw);
    if (f.K > cap) {
      const m = f.K - cap;
      f.K -= m;
      f.R += m;
      moved += m;
      if (f.rows.length) {
        const last = f.rows[f.rows.length - 1];
        last.crowded_out = r4((last.crowded_out ?? 0) + m);
        last.K = r4(f.K);
        last.R = r4(f.R);
      }
    }
  }
  return moved;
}
