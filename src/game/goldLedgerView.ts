// V3.329 — one honest gold-ledger view: movement / balance / reason.
// Every number is derived from the same ledger the panels render
// (goldLedgerSummary treasury totals + the current-month window) —
// never a second description that can drift. It declares the limits
// plainly: this is the TREASURY ledger, not a unified book of every
// citizen/palace/bank balance; the visible ledger is capped and old
// rows fold into saved month totals; memo rows explain money that
// did not move; and opening the ledger moves nothing.
import { MAX_LEDGER_ENTRIES, MONTH_DAYS } from './constants';
import {
  isTreasuryLedgerEntry,
  ledgerEntrySilver,
  ledgerMemoSilver,
  ledgerMonthStart,
} from './goldLedger';
import { goldLedgerSummary } from './hudDetails';
import { roundToCopperStep } from './silver';
import type { GameState, LedgerEntry } from './types';

/** Exact gold+silver text, copper half-steps kept: "12 ذهب و34.5 فضة",
 *  never a bare decimal gold and never a floored-away half silver. */
export function formatExactSilverAr(totalSilver: number): string {
  const v = roundToCopperStep(Math.abs(totalSilver));
  const gold = Math.floor(v / 100);
  const silver = roundToCopperStep(v - gold * 100);
  const silverText = Number.isInteger(silver) ? String(silver) : silver.toFixed(1);
  if (gold > 0 && silver > 0) return `${gold} ذهب و${silverText} فضة`;
  if (gold > 0) return `${gold} ذهب`;
  return `${silverText} فضة`;
}

export interface GoldLedgerRowAr {
  id: string;
  day: number;
  labelAr: string;
  /** Signed exact silver that actually moved (memo rows: 0). */
  signedSilver: number;
  amountAr: string;
}

export interface GoldLedgerMovementBalanceReasonView {
  titleAr: string;
  treasurySilverNow: number;
  inSilver: number;
  outSilver: number;
  netSilver: number;
  /** Treasury balance minus recorded net; named, never explained away. */
  unrecordedSilver: number;
  monthStart: number;
  monthInSilver: number;
  monthOutSilver: number;
  monthNetSilver: number;
  memoDueSilver: number;
  memoTaxSilver: number;
  visibleRows: number;
  checkpointMonths: number;
  recentAr: GoldLedgerRowAr[];
  memoRecentAr: GoldLedgerRowAr[];
  linesAr: string[];
}

type GoldLedgerStateSlice = Pick<
  GameState,
  'gold' | 'treasurySilver' | 'citizenWealth' | 'palaceOfPeople' | 'peoplesBank' | 'ledger' | 'day'
>;

function rowAr(e: LedgerEntry): GoldLedgerRowAr {
  const signedSilver = ledgerEntrySilver(e);
  return {
    id: e.id,
    day: e.day,
    labelAr: e.labelAr,
    signedSilver,
    amountAr: `${signedSilver >= 0 ? '+' : '−'}${formatExactSilverAr(signedSilver)}`,
  };
}

export function goldLedgerMovementBalanceReasonView(
  state: GoldLedgerStateSlice
): GoldLedgerMovementBalanceReasonView {
  const ledger = Array.isArray(state.ledger) ? state.ledger : [];
  const summary = goldLedgerSummary(ledger);
  const treasurySilverNow =
    roundToCopperStep(Math.max(0, state.gold) * 100 + Math.max(0, state.treasurySilver ?? 0));
  const unrecordedSilver = roundToCopperStep(treasurySilverNow - summary.netSilver);

  const monthStart = ledgerMonthStart(state.day);
  const monthEnd = monthStart + MONTH_DAYS - 1;
  let monthInSilver = 0;
  let monthOutSilver = 0;
  let memoDueSilver = 0;
  let memoTaxSilver = 0;
  let checkpointMonths = 0;
  for (const e of ledger) {
    if (!e) continue;
    if (e.kind === 'month_total' && e.monthCheckpoint) {
      checkpointMonths += 1;
      if (e.monthCheckpoint.monthStart !== monthStart) continue;
      monthInSilver += Math.max(0, e.monthCheckpoint.treasuryInSilver ?? e.monthCheckpoint.inSilver ?? 0);
      monthOutSilver += Math.max(0, e.monthCheckpoint.treasuryOutSilver ?? e.monthCheckpoint.outSilver ?? 0);
      memoDueSilver += Math.max(0, e.monthCheckpoint.memoDueSilver ?? 0);
      memoTaxSilver += Math.max(0, e.monthCheckpoint.memoTaxSilver ?? 0);
      continue;
    }
    if (e.day < monthStart || e.day > monthEnd) continue;
    // Treasury cash only: a movement between other accounts is not
    // treasury income/expense, however it was logged.
    if (isTreasuryLedgerEntry(e)) {
      const cash = ledgerEntrySilver(e);
      if (cash > 0) monthInSilver += cash;
      else if (cash < 0) monthOutSilver += -cash;
    }
    const memo = ledgerMemoSilver(e);
    if (memo > 0 && e.kind === 'payroll_due') memoDueSilver += memo;
    if (memo > 0 && e.kind === 'payroll_tax') memoTaxSilver += memo;
  }
  const monthNetSilver = monthInSilver - monthOutSilver;

  const balanceLine =
    `الرصيد: خزينة المملكة دلوقتي ${formatExactSilverAr(treasurySilverNow)} ` +
    `(الذهب وفضة الخزينة مع بعض). ده رصيد الخزينة بس، مش كل فلوس المملكة: ` +
    `ثروة المواطنين ${formatExactSilverAr(Math.max(0, state.citizenWealth) * 100)}، ` +
    `وقصر الشعب ${formatExactSilverAr(Math.max(0, state.palaceOfPeople.gold) * 100 + Math.max(0, state.palaceOfPeople.silver ?? 0))}، ` +
    `وبنك الشعب ${formatExactSilverAr(Math.max(0, state.peoplesBank.gold) * 100 + Math.max(0, state.peoplesBank.silver ?? 0))}، وكل حساب لوحده.`;
  const movementLine =
    `الحركة المسجلة للخزينة: وارد ${formatExactSilverAr(summary.inSilver)}، ` +
    `وصادر ${formatExactSilverAr(summary.outSilver)}، ` +
    `والصافي ${summary.netSilver >= 0 ? '+' : '−'}${formatExactSilverAr(summary.netSilver)} بالفضة الدقيقة، مش رقم ذهب عشري.`;
  const monthLine =
    `الشهر الحالي (يوم ${monthStart}–${state.day}): وارد ${formatExactSilverAr(monthInSilver)}، ` +
    `وصادر ${formatExactSilverAr(monthOutSilver)}، ` +
    `والصافي ${monthNetSilver >= 0 ? '+' : '−'}${formatExactSilverAr(monthNetSilver)}. ` +
    `حركات ما لمستش الخزينة مش محسوبة في واردها وصادرها.`;
  const reasonLine = summary.recent.length > 0
    ? `السبب: كل حركة نقدية تحت مكتوب سببها ويومها، وأحدثها «${summary.recent[0].labelAr}» يوم ${summary.recent[0].day}. فتح السجل نفسه ما بيحركش فلوس ولا بيصلح رصيد.`
    : 'السبب: لسه مفيش حركة نقدية مسجلة للخزينة، فمفيش سبب نعرضه. فتح السجل نفسه ما بيحركش فلوس.';
  const memoLine = memoDueSilver > 0 || memoTaxSilver > 0
    ? `تفسيري — لا حركة نقدية: مستحق رواتب الشهر ${formatExactSilverAr(memoDueSilver)}` +
      (memoTaxSilver > 0 ? ` وضرائب مرتبات محتجزة ${formatExactSilverAr(memoTaxSilver)}` : '') +
      '، ودول شرح لمبالغ ما اتحركتش بنفسها فمش داخلين في الوارد والصادر.'
    : 'السطور التفسيرية لو ظهرت بتشرح مستحق أو ضريبة محتجزة، وهي مش حركة نقدية ومش داخلة في الوارد والصادر.';
  const capLine =
    `حد السجل: المعروض آخر ${MAX_LEDGER_ENTRIES} سطر بالكتير (الظاهر دلوقتي ${ledger.length})، ` +
    (checkpointMonths > 0
      ? `والأقدم اتلخص في مجاميع ${checkpointMonths} شهر محفوظة فالمجاميع ما ضاعتش، لكن تفاصيله سطر بسطر مش معروضة.`
      : 'ولو زاد عن كده الأقدم بيتلخص في مجاميع شهر محفوظة فالمجاميع ما بتضيعش، لكن تفاصيله سطر بسطر مش هتتعرض.');
  const reconcileLine = unrecordedSilver === 0
    ? 'المطابقة: صافي الحركة المسجلة بيساوي رصيد الخزينة الحالي بالظبط.'
    : `المطابقة: الفرق بين رصيد الخزينة وصافي الحركة المسجلة ${unrecordedSilver > 0 ? '+' : '−'}${formatExactSilverAr(unrecordedSilver)}، وسببه غير معروف من السجل المرئي وحده فمش هنخترع له سبب.`;

  return {
    titleAr: 'سجل الذهب — حركة ورصيد وسبب',
    treasurySilverNow,
    inSilver: summary.inSilver,
    outSilver: summary.outSilver,
    netSilver: summary.netSilver,
    unrecordedSilver,
    monthStart,
    monthInSilver,
    monthOutSilver,
    monthNetSilver,
    memoDueSilver,
    memoTaxSilver,
    visibleRows: ledger.length,
    checkpointMonths,
    recentAr: summary.recent.map(rowAr),
    memoRecentAr: summary.memoRecent.map((e) => ({
      id: e.id,
      day: e.day,
      labelAr: e.labelAr,
      signedSilver: 0,
      amountAr: formatExactSilverAr(ledgerMemoSilver(e)),
    })),
    linesAr: [balanceLine, movementLine, monthLine, reasonLine, memoLine, capLine, reconcileLine],
  };
}
