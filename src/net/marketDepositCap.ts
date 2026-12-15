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
 * are unpublished until Ahmed decides to publish. V3.285 wires
 * the client deposit paths to write this ledger + fee + net in
 * the same transaction (proven against the emulator through the
 * client path itself); the flag flip is a later slice.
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

/** Rules minimum gross per deposit (fee must be >= 1 unit). */
export const MARKET_DEPOSIT_MIN_GROSS = 20;

export interface DepositLedgerDoc extends DepositLedgerState {
  uid: string;
  lastReceiptId: string;
}

/** Smallest gross whose 95% net reaches `net` (buy shortfall top-up). */
export function depositGrossForNet(net: number): number {
  const want = Math.max(0, Math.floor(net));
  let gross = Math.max(MARKET_DEPOSIT_MIN_GROSS, Math.ceil((want * 100) / 95));
  while (depositNet(gross) < want) gross += 1;
  return gross;
}

function isNonNegInt(v: unknown, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
}

/** Parse a stored marketDepositLedger doc; null when corrupt. */
export function normalizeDepositLedger(
  uid: string,
  raw: Record<string, unknown> | null,
): DepositLedgerDoc | null {
  if (!raw) return null;
  if (raw.uid !== uid) return null;
  if (!isNonNegInt(raw.firstSeenDay, 1_000_000)) return null;
  if (!isNonNegInt(raw.lastDepositDay, 1_000_000)) return null;
  if (!isNonNegInt(raw.daySilver, MARKET_DEPOSIT_SILVER_PER_DAY)) return null;
  if (!isNonNegInt(raw.dayStock, MARKET_DEPOSIT_STOCK_PER_DAY)) return null;
  if (!isNonNegInt(raw.totalSilver, 1_000_000_000)) return null;
  if (!isNonNegInt(raw.totalStock, 1_000_000)) return null;
  if (!isNonNegInt(raw.depositCount, 1_000_000)) return null;
  if (typeof raw.lastReceiptId !== 'string' || raw.lastReceiptId.length > 220) return null;
  return {
    uid,
    firstSeenDay: raw.firstSeenDay,
    lastDepositDay: raw.lastDepositDay,
    daySilver: raw.daySilver,
    dayStock: raw.dayStock,
    totalSilver: raw.totalSilver,
    totalStock: raw.totalStock,
    depositCount: raw.depositCount,
    lastReceiptId: raw.lastReceiptId,
  };
}

/**
 * Next deposit-ledger doc for one gross deposit, mirroring
 * depositLedgerDeltaOk exactly: firstSeenDay stamped at creation
 * (server day) and immutable, day totals reset on a new server
 * day, gross counts against day + lifetime caps. Null when the
 * rules would refuse (below minimum, above cap, repeat doubling).
 * `serverDay` is the client's UTC epoch day — the same epoch the
 * rules derive from request.time; a skewed device clock makes
 * the rules refuse, never over-admit.
 */
export function applyDepositToLedger(
  before: DepositLedgerDoc | null,
  uid: string,
  kind: 'silver' | 'stock',
  gross: number,
  serverDay: number,
  receiptId: string,
): DepositLedgerDoc | null {
  if (!Number.isInteger(gross) || gross < MARKET_DEPOSIT_MIN_GROSS) return null;
  if (!depositWithinCap(before, kind, gross, serverDay)) return null;
  const sameDay = before !== null && before.lastDepositDay === serverDay;
  return {
    uid,
    firstSeenDay: before ? before.firstSeenDay : serverDay,
    lastDepositDay: serverDay,
    daySilver: (sameDay ? before.daySilver : 0) + (kind === 'silver' ? gross : 0),
    dayStock: (sameDay ? before.dayStock : 0) + (kind === 'stock' ? gross : 0),
    totalSilver: (before?.totalSilver ?? 0) + (kind === 'silver' ? gross : 0),
    totalStock: (before?.totalStock ?? 0) + (kind === 'stock' ? gross : 0),
    depositCount: (before?.depositCount ?? 0) + 1,
    lastReceiptId: receiptId,
  };
}
