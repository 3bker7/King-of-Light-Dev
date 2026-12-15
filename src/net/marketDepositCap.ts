/**
 * Capped market ingress (staged, V3.284) — pure mirror of the
 * marketDepositLedger rules in firestore.rules.
 *
 * Derivation, no invented economy numbers:
 * - Silver/day = 7,500 = 10% of STARTING_GOLD (750 gold x 100
 *   silver, src/game/constants.ts): a new kingdom cannot move more
 *   than a tenth of its founding treasury into the shared market
 *   per server day, and a forger is bounded by the same.
 * - Stock/day = 240 units = CENTRAL_OVERFLOW_CAP_PER_GOOD
 *   (src/game/chains.ts): one central-warehouse overflow cap of
 *   one good per server day, across all resources combined.
 * - Fee = 5%, the existing palace market share on a non-allied
 *   buy (seller keeps 95%); silver fee lands in worldPalace,
 *   stock fee units are burned at the gate.
 * - Cumulative allowance grows only with server-observed account
 *   age: capPerDay x (serverDay - firstSeenDay + 1). firstSeenDay
 *   is stamped by rules from request.time at ledger creation;
 *   nothing here reads the local save.
 *
 * STAGED: SHARED_MARKET_INGRESS_CLOSED stays true and the rules
 * are unpublished until an emulator two-account test passes and
 * Ahmed decides to publish. This module authorizes nothing.
 */
export const MARKET_DEPOSIT_SILVER_PER_DAY = 7_500;
export const MARKET_DEPOSIT_STOCK_PER_DAY = 240;
export const MARKET_DEPOSIT_FEE_PERCENT = 5;

export interface DepositLedgerState {
  firstSeenDay: number;
  lastDepositDay: number;
  daySilver: number;
  dayStock: number;
  totalSilver: number;
  totalStock: number;
  depositCount: number;
}

export function depositAllowance(perDay: number, firstSeenDay: number, serverDay: number): number {
  const ageDays = Math.max(0, Math.floor(serverDay) - Math.floor(firstSeenDay));
  return perDay * (ageDays + 1);
}

/** Net credited after the 5% gate fee (floor, like seller 95%). */
export function depositNet(gross: number): number {
  return Math.floor((Math.floor(gross) * (100 - MARKET_DEPOSIT_FEE_PERCENT)) / 100);
}
export function depositFee(gross: number): number {
  return Math.floor(gross) - depositNet(gross);
}

/**
 * Would rules accept this gross deposit today? Mirrors the
 * marketDepositLedger delta: same-day totals and lifetime totals
 * both bounded, day totals reset on a new server day.
 */
export function depositWithinCap(
  state: DepositLedgerState | null,
  kind: 'silver' | 'stock',
  gross: number,
  serverDay: number,
): boolean {
  if (!Number.isInteger(gross) || gross < 1) return false;
  const perDay = kind === 'silver' ? MARKET_DEPOSIT_SILVER_PER_DAY : MARKET_DEPOSIT_STOCK_PER_DAY;
  if (gross > perDay) return false;
  if (!state) return true; // firstSeenDay = today, allowance = one day
  const sameDay = state.lastDepositDay === serverDay;
  const daySoFar = sameDay ? (kind === 'silver' ? state.daySilver : state.dayStock) : 0;
  if (daySoFar + gross > perDay) return false;
  const totalSoFar = kind === 'silver' ? state.totalSilver : state.totalStock;
  return totalSoFar + gross <= depositAllowance(perDay, state.firstSeenDay, serverDay);
}
