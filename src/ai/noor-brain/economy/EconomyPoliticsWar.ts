// EconomyPoliticsWar.ts - a war the crown has to pay for. NEW FILE.
//
// The model's own rulers never tax past about ten per cent, so a conspiracy can only arise from a policy the player
// picks. A war is the other way it arises: a crown that is raided has to raise the tax to pay for men, and a tax
// raised to pay for a war is exactly what turns the powerful. This module adds that one link and nothing else - the
// king's kind still sets the tax, and the war multiplies it while the war lasts.
import { Economy } from './Economy';

/** Authored: a war lasts this many years, raises the crown's tax by this factor while it does, and leaves a debt that
 * keeps the tax above peace levels until it is paid - a war is not over when the fighting stops. */
export const WAR = { years: 3, tax_multiplier: 3.0, debt_per_war_year: 1.0, debt_tax_multiplier: 1.8 };

/** What a war leaves behind: years of extra tax still to be paid. */
export interface WarState { debt: number }

interface Seam {
  k: { year: number; w: { treasury: number }; society: { authority: { tax_rate: number | null } }; cfg: { tax_rate: number } };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/**
 * Apply the war tax for this year: if the crown is at war, the tax the king set is multiplied. Returns the rate the
 * crown actually collects, so the politics layer reads what happened rather than what the king intended.
 */
export function warTax(eco: Economy, yearsAtWar: number, state: WarState): { rate: number; state: WarState } {
  const s = seam(eco);
  const auth = s.k.society.authority;
  const base = auth.tax_rate ?? s.k.cfg.tax_rate;
  let debt = state.debt;
  let rate = base;
  if (yearsAtWar > 0) {
    rate = Math.min(0.60, base * WAR.tax_multiplier);
    debt += WAR.debt_per_war_year;
  } else if (debt > 0) {
    // the war is over and the crown is still paying for it: the tax stays above peace levels until the debt is cleared
    rate = Math.min(0.60, base * WAR.debt_tax_multiplier);
    debt = Math.max(0, debt - 1);
  }
  if (rate !== base) auth.tax_rate = rate;
  return { rate, state: { debt } };
}
