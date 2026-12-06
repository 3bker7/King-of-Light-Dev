/**
 * The crown's share of the shop — a market duty on private trade.
 *
 * DESIGN CHOICE, NOT A MEASURED RESULT: the size is ten per cent of the
 * seller's share of a sale (seven per cent of the ticket), anchored on the
 * classical tithe on trade, the ushr. It is named here so it can be argued
 * with, and it is not tuned to any target.
 *
 * WHY THE SELLER'S SHARE: the buyer already pays the thirty per cent palace
 * fee on every retail purchase. A duty on the buyer would raise the price he
 * feels and show up as hunger and dissatisfaction, so the throne would be
 * paid by making its own people hungrier. The seller's margin is where the
 * surplus of the trade sits.
 *
 * WHY PER SALE, NOT A MONTHLY BILL ON THE SHOP: a bill is owed whether or
 * not trade happened, and becomes arrears in a thin month. A duty on the
 * sale is exactly proportional to the trade that happened and can never be
 * owed on trade that did not happen. It recurs with the shop.
 *
 * CONSERVATION: this is a transfer, never a creation. The buyer's money goes
 * to the treasury instead of the owner; the three parts of a sale (palace
 * fee, seller's net, crown duty) always sum to the price paid.
 */
export const CROWN_MARKET_DUTY_PCT = 10;

/** The crown's cut of a seller's share of one sale, in whole gold. */
export function crownDutyOf(sellerShare: number): number {
  const share = Math.max(0, Math.floor(sellerShare));
  if (share <= 0 || CROWN_MARKET_DUTY_PCT <= 0) return 0;
  return Math.floor((share * CROWN_MARKET_DUTY_PCT) / 100);
}
