// S2 — the Mission Fund's ledger BOOK.
//
// KingsCoinState (S1, kingsCoin.ts) owns the fund's MONEY: the
// mission purse (missionFundSilver), its milestone earmark, the
// FIFO queue and the conversion law. This module owns the fund's
// BOOK: one ledger line per real flow, in order, so every silver
// that ever entered or left the mission purse can be audited line
// by line — the same discipline the gold ledger gives the treasury.
//
// The three declared inflow streams (design §1.2):
//   levy    — the mission share (25%) of the wage-deduction stream,
//   fees    — 50% of market/bourse transaction fees,
//   surplus — the conditional treasury-surplus transfer.
// And one outflow stream:
//   payout  — a mission reward actually paid by a conversion,
//             recorded from the conversion's own per-payment
//             records (never re-derived here).
//
// The book is pure bookkeeping: it never moves money and never
// clamps. verifyFundBook asserts the book reconciles EXACTLY with
// the purse and that the running balance never went negative —
// the fund's conversion caps payments at the balance, so a
// negative prefix or a mismatch is a bookkeeping bug, reported,
// not repaired silently.
import { splitLevy } from './kingsCoin';
import type { KingsCoinMissionPaymentRecord } from './kingsCoin';
import type {
  KingsCoinState,
  ScenarioFundLine,
  ScenarioFundLineKind,
  ScenarioMissionId,
  ScenarioState,
} from './types';

const FUND_LINE_KINDS: readonly ScenarioFundLineKind[] = ['levy', 'fees', 'surplus', 'payout'];

function appendLine(
  scn: ScenarioState,
  month: number,
  day: number,
  kind: ScenarioFundLineKind,
  amountSilver: number,
  extra: Partial<ScenarioFundLine> = {}
): ScenarioState {
  const line: ScenarioFundLine = {
    seq: scn.nextLineSeq,
    month: Math.max(0, Math.floor(month) || 0),
    day: Math.max(0, Math.floor(day) || 0),
    kind,
    amountSilver: Math.floor(amountSilver) || 0,
    ...extra,
  };
  return {
    ...scn,
    fundLines: [...scn.fundLines, line],
    nextLineSeq: scn.nextLineSeq + 1,
  };
}

/** Record the mission share of a wage levy. The share is derived
 * by splitLevy itself — the book never re-implements the 75/25
 * split. A levy whose share floors to zero writes no line. */
export function recordLevyLine(
  scn: ScenarioState,
  month: number,
  day: number,
  totalLeviedSilver: number
): ScenarioState {
  const share = splitLevy(Math.max(0, Math.floor(totalLeviedSilver) || 0)).mission;
  if (share <= 0) return scn;
  return appendLine(scn, month, day, 'levy', share);
}

/** Record a fee credit. `creditedSilver` is the amount that was
 * actually credited to the mission purse (already the 50% share,
 * computed by creditFeesToMissionFund at the call site). */
export function recordFeeLine(
  scn: ScenarioState,
  month: number,
  day: number,
  creditedSilver: number
): ScenarioState {
  const amount = Math.max(0, Math.floor(creditedSilver) || 0);
  if (amount <= 0) return scn;
  return appendLine(scn, month, day, 'fees', amount);
}

/** Record a treasury-surplus transfer into the fund (the amount
 * kingsCoinMonthlyBoundary actually transferred). */
export function recordSurplusLine(
  scn: ScenarioState,
  month: number,
  day: number,
  transferSilver: number
): ScenarioState {
  const amount = Math.max(0, Math.floor(transferSilver) || 0);
  if (amount <= 0) return scn;
  return appendLine(scn, month, day, 'surplus', amount);
}

/** Record one payout line per mission payment a conversion made,
 * in payment order, from the conversion's own records. Mission
 * payments not found in `missionIdByPaymentId` still get their
 * line (a payment without a mission is a defect the book shows,
 * not one it conceals). */
export function recordPayoutLines(
  scn: ScenarioState,
  month: number,
  day: number,
  payments: readonly KingsCoinMissionPaymentRecord[],
  missionIdByPaymentId: ReadonlyMap<string, ScenarioMissionId>
): ScenarioState {
  let next = scn;
  for (const p of payments) {
    if (p.transferSilver <= 0) continue;
    const missionId = missionIdByPaymentId.get(p.id);
    next = appendLine(next, month, day, 'payout', -p.transferSilver, {
      paymentId: p.id,
      ...(missionId ? { missionId } : {}),
      coinsCents: p.coinsCents,
      ...(p.milestoneSilver > 0 ? { milestoneSilver: p.milestoneSilver } : {}),
    });
  }
  return next;
}

/** The book's balance: the signed sum of every line. */
export function fundBalanceSilver(lines: readonly ScenarioFundLine[]): number {
  let sum = 0;
  for (const l of lines) sum += l.amountSilver;
  return sum;
}

export interface FundBookVerification {
  ok: boolean;
  balanceSilver: number;
  fundSilver: number;
  problems: string[];
}

/** The book's conservation law: (1) the signed sum of the lines
 * equals the mission purse exactly; (2) the running balance never
 * dips negative at any prefix; (3) sequences are 1..n in order. */
export function verifyFundBook(scn: ScenarioState, coin: KingsCoinState): FundBookVerification {
  const problems: string[] = [];
  let running = 0;
  scn.fundLines.forEach((line, i) => {
    if (line.seq !== i + 1) problems.push(`seq ${line.seq} at position ${i + 1}`);
    running += line.amountSilver;
    if (running < 0) problems.push(`negative running balance ${running} after seq ${line.seq}`);
  });
  if (running !== coin.missionFundSilver) {
    problems.push(`book balance ${running} != mission purse ${coin.missionFundSilver}`);
  }
  return { ok: problems.length === 0, balanceSilver: running, fundSilver: coin.missionFundSilver, problems };
}

/** Hydrate: keep only well-formed lines, re-sequenced in stored
 * order; malformed entries are dropped (a dropped line makes the
 * book disagree with the purse loudly at the next verification,
 * which is the honest failure mode). */
export function sanitizeScenarioFundLinesOnHydrate(raw: unknown): ScenarioFundLine[] {
  if (!Array.isArray(raw)) return [];
  const out: ScenarioFundLine[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const kind = e.kind;
    if (typeof kind !== 'string' || !FUND_LINE_KINDS.includes(kind as ScenarioFundLineKind)) continue;
    const amountSilver = e.amountSilver;
    if (typeof amountSilver !== 'number' || !Number.isFinite(amountSilver)) continue;
    const line: ScenarioFundLine = {
      seq: out.length + 1,
      month: typeof e.month === 'number' && Number.isFinite(e.month) ? Math.max(0, Math.floor(e.month)) : 0,
      day: typeof e.day === 'number' && Number.isFinite(e.day) ? Math.max(0, Math.floor(e.day)) : 0,
      kind: kind as ScenarioFundLineKind,
      amountSilver: Math.floor(amountSilver),
    };
    if (typeof e.paymentId === 'string') line.paymentId = e.paymentId;
    if (typeof e.missionId === 'string') line.missionId = e.missionId as ScenarioMissionId;
    if (typeof e.coinsCents === 'number' && Number.isFinite(e.coinsCents)) {
      line.coinsCents = Math.max(0, Math.floor(e.coinsCents));
    }
    if (typeof e.milestoneSilver === 'number' && Number.isFinite(e.milestoneSilver)) {
      line.milestoneSilver = Math.max(0, Math.floor(e.milestoneSilver));
    }
    out.push(line);
  }
  return out;
}
