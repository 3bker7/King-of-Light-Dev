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
import { linesCountAr, monthsCountAr } from './countNounAr';
import { citizenWealthSilver, roundToCopperStep } from './silver';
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
> & { citizens?: GameState['citizens'] };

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

  const linesAr: string[] = [
    `رصيد الخزينة دلوقتي: ${formatExactSilverAr(treasurySilverNow)}.`,
    'الذهب وفضة الخزينة مع بعض.',
    'ده رصيد الخزينة بس.',
    'مش كل فلوس المملكة.',
    `ثروة المواطنين: ${formatExactSilverAr(citizenWealthSilver(state.citizens, state.citizenWealth))}.`,
    `قصر الشعب: ${formatExactSilverAr(Math.max(0, state.palaceOfPeople.gold) * 100 + Math.max(0, state.palaceOfPeople.silver ?? 0))}.`,
    `بنك الشعب: ${formatExactSilverAr(Math.max(0, state.peoplesBank.gold) * 100 + Math.max(0, state.peoplesBank.silver ?? 0))}.`,
    'كل حساب لوحده تمامًا.',
    `الحركة المسجلة: وارد ${formatExactSilverAr(summary.inSilver)}.`,
    `صادر ${formatExactSilverAr(summary.outSilver)}.`,
    `الصافي ${summary.netSilver >= 0 ? '+' : '−'}${formatExactSilverAr(summary.netSilver)}.`,
    'بالفضة الدقيقة، مش ذهب عشري.',
    `الشهر الحالي: يوم ${monthStart}–${state.day}.`,
    `وارد ${formatExactSilverAr(monthInSilver)} · صادر ${formatExactSilverAr(monthOutSilver)}.`,
    `الصافي ${monthNetSilver >= 0 ? '+' : '−'}${formatExactSilverAr(monthNetSilver)}.`,
    'حركات غير الخزينة مش محسوبة هنا.',
    ...(summary.recent.length > 0
      ? [
          'كل حركة تحت مكتوب سببها ويومها.',
          'أحدثها:',
          ...summary.recent[0].labelAr.split(' — '),
          `يوم ${summary.recent[0].day}.`,
        ]
      : [
          'لسه مفيش حركة مسجلة للخزينة.',
          'فمفيش سبب نعرضه دلوقتي.',
        ]),
    'فتح السجل ما بيحركش فلوس.',
    'ولا بيصلح رصيد لوحده.',
    ...(memoDueSilver > 0 || memoTaxSilver > 0
      ? [
          'تفسيري — لا حركة نقدية.',
          `مستحق رواتب الشهر: ${formatExactSilverAr(memoDueSilver)}.`,
          ...(memoTaxSilver > 0
            ? [`ضرائب مرتبات محتجزة: ${formatExactSilverAr(memoTaxSilver)}.`]
            : []),
          'شرح لمبالغ ما اتحركتش بنفسها.',
          'مش داخلين في الوارد والصادر.',
        ]
      : [
          'السطور التفسيرية تشرح مستحقًا أو ضريبة.',
          'هي مش حركة نقدية.',
          'ومش داخلة في الوارد والصادر.',
        ]),
    `حد السجل: آخر ${linesCountAr(MAX_LEDGER_ENTRIES)}.`,
    `الظاهر دلوقتي: ${linesCountAr(ledger.length)}.`,
    ...(checkpointMonths > 0
      ? [
          `الأقدم ملخص بمجاميع ${monthsCountAr(checkpointMonths)}.`,
          'المجاميع محفوظة، ما ضاعتش.',
        ]
      : [
          'الأقدم بيتلخص بمجاميع شهر محفوظة.',
          'المجاميع ما بتضيعش أبدًا.',
        ]),
    'تفاصيل الأقدم سطرًا بسطر مش معروضة.',
    ...(unrecordedSilver === 0
      ? ['الحساب مظبوط: الباقي هو الرصيد بالظبط.']
      : [
          `فرق غير مسجل: ${unrecordedSilver > 0 ? '+' : '−'}${formatExactSilverAr(unrecordedSilver)}.`,
          'سببه غير معروف من السجل وحده.',
        ]),
  ];

  return {
    titleAr: 'سجل ذهب الخزينة — حركة ورصيد وسبب',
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
    linesAr,
  };
}
