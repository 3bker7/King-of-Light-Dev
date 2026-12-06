/**
 * The daily advisor — a note for every day, from the day's own records.
 *
 * WHAT IT IS: a pure function over records the game already keeps. It invents
 * nothing: every line names a number that exists in the state it was given,
 * and the line carries that number in `fact` so a reader can check it.
 *
 * WHY PURE AND STATELESS: the monthly briefing is stored on the save once a
 * month. This note needs no new saved field - it is computed from the ledger
 * (which is already day-stamped), the treasury, arrears, food, arrivals and
 * the last month's books. So wiring it is one call wherever the day is drawn,
 * and there is no migration and no new save field to sanitize.
 *
 * WHAT IT DOES NOT DO: it does not decide anything, does not advise the player
 * to act on anything it has not measured, and never speaks when it has nothing
 * real to say beyond the day's own money.
 */
import type { LedgerEntry } from './types';

export type DailySeverity = 'critical' | 'high' | 'info';

export interface DailyLine {
  severity: DailySeverity;
  textAr: string;
  /** The number this line rests on, so nothing here is unsourced. */
  fact: string;
}

export interface DailyNote {
  day: number;
  lines: DailyLine[];
}

export interface DailyNoteInput {
  day: number;
  ledger: readonly LedgerEntry[];
  gold: number;
  arrears: number;
  population: number;
  hungerFlag: boolean;
  pendingArrivals?: number;
  /** The month's books, so a day inside a bad month can say so. */
  lastMonthStats?: {
    unmetFood?: number;
    upkeepPaid?: number;
    payrollPaid?: number;
  } | null;
}

const money = (n: number): string => String(Math.round(n * 100) / 100);

/** Every ledger line stamped with this day, grouped by kind. */
function todayByKind(ledger: readonly LedgerEntry[], day: number): Array<{ kind: string; amount: number; count: number }> {
  const byKind = new Map<string, { amount: number; count: number }>();
  for (const e of ledger) {
    if (e.day !== day) continue;
    const cur = byKind.get(e.kind) ?? { amount: 0, count: 0 };
    cur.amount += e.amount;
    cur.count += 1;
    byKind.set(e.kind, cur);
  }
  return [...byKind.entries()]
    .map(([kind, v]) => ({ kind, amount: v.amount, count: v.count }))
    .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

const KIND_AR: Record<string, string> = {
  shop: 'المتاجر',
  payroll: 'الرواتب',
  upkeep: 'الصيانة',
  tax: 'الضرائب',
  bank: 'البنك',
  build: 'البناء',
  decree: 'الفرمانات',
  trade: 'التجارة',
  inheritance: 'الميراث',
};

export function computeDailyNote(input: DailyNoteInput): DailyNote {
  const lines: DailyLine[] = [];
  const today = todayByKind(input.ledger, input.day);

  // 1. The day's own money, named by where it came from or went.
  if (today.length === 0) {
    lines.push({
      severity: 'info',
      textAr: `لا حركة مال اليوم. الخزينة عند ${money(input.gold)} ذهب.`,
      fact: `gold=${money(input.gold)} ledgerToday=0`,
    });
  } else {
    for (const t of today.slice(0, 3)) {
      const name = KIND_AR[t.kind] ?? t.kind;
      const direction = t.amount >= 0 ? 'دخل' : 'خرج';
      lines.push({
        severity: 'info',
        textAr: `${direction} ${name}: ${money(Math.abs(t.amount))} ذهب في ${t.count} قيد.`,
        fact: `kind=${t.kind} amount=${money(t.amount)} entries=${t.count}`,
      });
    }
    if (today.length > 3) {
      lines.push({
        severity: 'info',
        textAr: `و${today.length - 3} أنواع أخرى من الحركة اليوم. الخزينة عند ${money(input.gold)} ذهب.`,
        fact: `kinds=${today.length} gold=${money(input.gold)}`,
      });
    }
  }

  // 2. Arrears are owed money, and they are the one thing that quietly rots.
  if (input.arrears > 0) {
    lines.push({
      severity: input.arrears >= 500 ? 'critical' : 'high',
      textAr: `متأخرات رواتب قائمة: ${money(input.arrears)} ذهب لم تُدفع بعد.`,
      fact: `arrears=${money(input.arrears)}`,
    });
  }

  // 3. Hunger, from the flag the engine already sets.
  if (input.hungerFlag) {
    lines.push({
      severity: 'critical',
      textAr: `الجوع قائم في المملكة اليوم — الرفوف لا تكفي.`,
      fact: 'hungerFlag=true',
    });
  }

  // 4. People on the way in, if any are recorded.
  if ((input.pendingArrivals ?? 0) > 0) {
    lines.push({
      severity: 'info',
      textAr: `${input.pendingArrivals} في الطريق إلى المملكة.`,
      fact: `pendingArrivals=${input.pendingArrivals} population=${input.population}`,
    });
  }

  // 5. The month that just ended, so a quiet day inside a bad month still says so.
  const st = input.lastMonthStats;
  if (st && (st.unmetFood ?? 0) > 0) {
    lines.push({
      severity: 'high',
      textAr: `الشهر الماضي: ${st.unmetFood} حصة غذاء لم تُشترَ.`,
      fact: `unmetFood=${st.unmetFood}`,
    });
  }

  return { day: input.day, lines };
}
