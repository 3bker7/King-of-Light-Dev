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
 * THE REMAINDER TRAVELS IN THE SAVE (duty-save.patch): the map below is
 * still memory while the game runs, but every save writes it out and every
 * load reads it back, so a save taken mid-accrual loses nothing. Proven by
 * sandbox-tests/duty-remainder-proof.ts: an interrupted run and an
 * uninterrupted one collect the same coins to the last silver.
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

/**
 * The whole remainder map, for the save. Plain numbers so it survives JSON.
 */
export function exportDutyRemainders(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, silver] of owedSilver) {
    if (silver > 0) out[key] = silver;
  }
  return out;
}

/**
 * Read the remainder map back on load. Clears first, so a load is never
 * mixed with whatever the running process happened to hold. Anything that
 * is not a sane silver fraction is dropped rather than trusted.
 */
export function importDutyRemainders(saved: Record<string, number> | undefined | null): void {
  owedSilver.clear();
  if (!saved) return;
  for (const [key, silver] of Object.entries(saved)) {
    if (typeof silver === 'number' && Number.isFinite(silver) && silver > 0) {
      owedSilver.set(key, Math.min(99, Math.floor(silver)));
    }
  }
}
