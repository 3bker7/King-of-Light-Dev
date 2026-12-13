/**
 * EconomyTax — the ONE tax-rate reference (V3.129, council 3/5:
 * fix the tax source first).
 *
 * Root measured by Instinct (4143e3b): the crown concession
 * multiplied authority.tax_rate, which is null by default, while
 * the kingdom actually paid cfg.tax_rate — so a quarter of the
 * crown's take given up yearly for sixty years changed nothing.
 * Readers also disagreed: KingdomEconomy and EconomyWorldTape
 * each resolved `authority ?? cfg` privately.
 *
 * Law: R_effective = R_nominal x (1 - C), where R_nominal is
 * authority.tax_rate when set else cfg.tax_rate, and C is the
 * standing concession share (authority.tax_concession, optional
 * so old saves load unchanged). The concession is a fixed share
 * each year, never compounded: applying it twice is idempotent.
 * Every reader of "the rate the kingdom pays" goes through here.
 */
/** structural: full Authority or any seam carrying the two fields */
export interface TaxAuthority { tax_rate?: number | null; tax_concession?: number }

export const TAX_CONCESSION_MAX = 0.75;

export function clampConcession(c: unknown): number {
  if (typeof c !== 'number' || !Number.isFinite(c)) return 0;
  return Math.max(0, Math.min(TAX_CONCESSION_MAX, c));
}

/** The rate before concession: king's take if written, else config. */
export function nominalTaxRate(authority: TaxAuthority, cfgRate: number): number {
  const r = authority.tax_rate === null || authority.tax_rate === undefined
    ? cfgRate
    : authority.tax_rate;
  return Number.isFinite(r) ? Math.max(0, r) : 0;
}

/** The rate the kingdom actually pays. Single source of truth. */
export function effectiveTaxRate(authority: TaxAuthority, cfgRate: number): number {
  return nominalTaxRate(authority, cfgRate) * (1 - clampConcession(authority.tax_concession));
}
