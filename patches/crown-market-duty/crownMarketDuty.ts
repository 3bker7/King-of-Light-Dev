/**
 * The crown's share of the shop — a market duty on private trade.
 *
 * DESIGN CHOICE, NOT A MEASURED RESULT: ten per cent of the seller's share
 * (seven per cent of the ticket), anchored on the classical tithe on trade,
 * the ushr. Not tuned to any target.
 *
 * WHY SILVER: measured on a small kingdom, a tenth of a two-gold sale is a
 * fifth of a gold, and a duty counted in whole gold rounds to nothing. The
 * game already settles wages to the exact silver, so the duty accrues in
 * silver and is paid into the treasury in gold only when the silver fills a
 * coin. A tenth stays a tenth; the coin stops swallowing it.
 *
 * KNOWN LIMITATION OF THIS PATCH: the silver remainder lives in memory,
 * keyed by the shop. It is not yet in the save, so a save mid-accrual loses
 * the unpaid fraction. Wiring it into the saved state is the next step.
 */
export const CROWN_MARKET_DUTY_PCT = 10;

const owedSilver = new Map<string, number>();

/** Silver the crown is owed on a seller's share of one sale. */
export function dutySilverOf(sellerShareGold: number): number {
  const share = Math.max(0, Math.floor(sellerShareGold));
  if (share <= 0 || CROWN_MARKET_DUTY_PCT <= 0) return 0;
  return Math.floor((share * 100 * CROWN_MARKET_DUTY_PCT) / 100);
}

/**
 * Accrue one sale's duty for `key` and return the whole gold to pay now,
 * leaving the sub-gold remainder owed to the next sale.
 */
export function crownDutyOf(sellerShareGold: number, key: string): number {
  const add = dutySilverOf(sellerShareGold);
  if (add <= 0) return 0;
  const total = (owedSilver.get(key) ?? 0) + add;
  const gold = Math.floor(total / 100);
  owedSilver.set(key, total - gold * 100);
  return gold;
}

/** For measurement and for a save that carries the remainder later. */
export function dutyRemainderSilver(key: string): number {
  return owedSilver.get(key) ?? 0;
}
