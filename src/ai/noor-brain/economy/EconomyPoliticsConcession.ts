/**
 * The crown's concession, as a standing thing rather than a gesture. NEW FILE.
 *
 * Measured: when the crown answered a townsmen crisis by halving the base rate, the charge a town actually paid did not
 * move - because the charge is the base rate times the king's own take, and the king's take was untouched. The towns
 * read that as a heavier hand (their loyalty fell 0.427 to 0.258 at year 112 of one kingdom), and once the base reached
 * its floor there was nothing left to halve at all. A concession that leaves the operative number the same is not a
 * concession.
 *
 * So the concession here is a share of the crown's own take given up, and it is standing: it applies to the charge every
 * year until the crown takes it back, and it costs the crown revenue, because the charge is what the kingdom pays. That
 * is the trade the answer was missing.
 *
 * Nothing here decides anything. It is a number the crown holds, and a function that puts it on the kingdom.
 */
import type { Economy } from './Economy';
import { clampConcession, effectiveTaxRate } from './EconomyTax';

export interface ConcessionState {
  /** share of the king's own take the crown has given up, 0 to CONCESSION_MAX */
  share: number;
}

export const newConcession = (): ConcessionState => ({ share: 0 });

/** Authored: one answer gives up a quarter of the crown's own take. */
export const CONCESSION_STEP = 0.25;
/** Authored: a crown cannot give away more than three quarters of its own take and still be a crown. */
export const CONCESSION_MAX = 0.75;

export function concede(state: ConcessionState, step = CONCESSION_STEP): ConcessionState {
  return { share: Math.min(CONCESSION_MAX, state.share + step) };
}

interface Seam { k: { society?: { authority?: { tax_rate?: number | null; tax_concession?: number } }; cfg?: { tax_rate: number } } }

/**
 * Put the concession on the kingdom for this year. The ruler writes his own take at the start of every year, so this has
 * to be called after him and before the year's readings; it scales what he takes without changing the base rate, which is
 * what custom means to the people who pay.
 */
export function applyConcession(eco: Economy, state: ConcessionState): number {
  const s = eco as unknown as Seam;
  const a = s.k.society?.authority;
  if (!a) return 0;
  // V3.129: record the standing share; EconomyTax.effectiveTaxRate
  // applies R_nominal x (1 - C) at every reading. Idempotent and
  // effective even when tax_rate is null (cfg rate is nominal).
  a.tax_concession = clampConcession(state.share);
  return effectiveTaxRate(a, s.k.cfg?.tax_rate ?? 0);
}
