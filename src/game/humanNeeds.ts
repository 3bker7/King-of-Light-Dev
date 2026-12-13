/**
 * V3.147 human-needs stage (احمد 2026-12-13): after the 10 resource
 * chains, citizens have SPECIFIC needs with real effects that make
 * them truly buy: a named good, a season/reason, a substitute that
 * is cheaper/slower (never a hostage), and a comfort effect only
 * when the good was actually bought from real shelf stock with real
 * silver. No need -> no purchase; no stock/money -> unmet recorded
 * (which signals the missing specialization producer); absence is
 * graded (lost comfort), never death or fake demand.
 */
import type { ResourceKey, ThemeId } from './types';

export type HumanNeedKind = 'food' | 'drink' | 'clothing' | 'housing' | 'energy' | 'tools';

export interface HumanNeedDef {
  kind: HumanNeedKind;
  good: ResourceKey;
  /** Shelf substitute: real alternative, different effect strength. */
  substitute: ResourceKey;
  producerTheme: ThemeId;
  needAr: string;
  effectAr: string;
  /** Comfort points when preferred good bought (substitute = half). */
  comfort: number;
  /** Months (0-11) the need bites; empty = all year. */
  months: readonly number[];
}

export const HUMAN_NEEDS: readonly HumanNeedDef[] = [
  { kind: 'energy', good: 'coal', substitute: 'wood', producerTheme: 'coal_mine',
    needAr: 'فحم تدفئة وطهي للبيت في البرد', effectAr: 'بيت دافئ وصحة ورضا الأسرة', comfort: 5, months: [10, 11, 0, 1] },
  { kind: 'clothing', good: 'wool', substitute: 'cloth', producerTheme: 'sheep_pasture',
    needAr: 'صوف لملابس شتوية دافئة', effectAr: 'دفء عند الخروج للعمل في البرد', comfort: 4, months: [10, 11, 0, 1] },
  { kind: 'drink', good: 'tea', substitute: 'dates', producerTheme: 'tea_farm',
    needAr: 'شاي ضيافة وتركيز للعامل', effectAr: 'نشاط ورضا وضيافة كريمة', comfort: 3, months: [] },
  { kind: 'food', good: 'honey', substitute: 'fruit', producerTheme: 'apiary',
    needAr: 'عسل غذاء ودواء للأسرة', effectAr: 'طاقة وصحة ورضا', comfort: 4, months: [] },
  { kind: 'food', good: 'dates', substitute: 'crops', producerTheme: 'palm_grove',
    needAr: 'تمر طاقة سريعة للعامل والمسافر', effectAr: 'طاقة ورضا', comfort: 3, months: [5, 6, 7, 8] },
  { kind: 'housing', good: 'brick', substitute: 'stone', producerTheme: 'brick_kiln',
    needAr: 'طوب ترميم وتقوية بيت الأسرة', effectAr: 'بيت أقوى وأدفأ', comfort: 5, months: [2, 3, 8, 9] },
  { kind: 'housing', good: 'glass', substitute: 'wood', producerTheme: 'glass_furnace',
    needAr: 'زجاج نوافذ ضد البرد والغبار', effectAr: 'إضاءة ودفء وصحة', comfort: 4, months: [2, 3, 8, 9] },
  { kind: 'tools', good: 'steel', substitute: 'iron', producerTheme: 'steel_furnace',
    needAr: 'صلب لأداة قوية لا تنكسر', effectAr: 'عمل أسرع وأداة تعيش', comfort: 4, months: [] },
  { kind: 'tools', good: 'rubber', substitute: 'leather', producerTheme: 'rubber_grove',
    needAr: 'مطاط نعال وعجلات أمتن', effectAr: 'مشي ونقل أريح', comfort: 3, months: [] },
  { kind: 'tools', good: 'gears', substitute: 'tools', producerTheme: 'gear_workshop',
    needAr: 'تروس مكنة تخفف العمل اليدوي', effectAr: 'إنتاج أسرع بجهد أقل', comfort: 5, months: [] },
];

/** Deterministic household need this month: season first, then a
 * stable rotation so different households want different goods in
 * the same month (demand diversity, not one synchronized drain). */
export function householdNeedThisMonth(householdId: number, totalMonths: number): HumanNeedDef {
  const month = ((Math.trunc(totalMonths) % 12) + 12) % 12;
  const seasonal = HUMAN_NEEDS.filter((n) => n.months.length > 0 && n.months.includes(month));
  const pool = seasonal.length > 0 && (householdId + totalMonths) % 2 === 0
    ? seasonal
    : HUMAN_NEEDS.filter((n) => n.months.length === 0);
  const idx = Math.abs(Math.trunc(householdId) * 31 + Math.trunc(totalMonths) * 7) % pool.length;
  return pool[idx];
}

export interface NeedChoice {
  good: ResourceKey;
  isSubstitute: boolean;
  comfort: number;
}

/** Buy decision: preferred if stocked and affordable above reserve;
 * else substitute if stocked/affordable; else unmet (null). Price
 * is the live bourse price supplied by the caller. */
export function chooseNeedGood(
  need: HumanNeedDef,
  stockOf: (good: ResourceKey) => number,
  priceOf: (good: ResourceKey) => number,
  purseSilver: number,
  reserveSilver: number,
): NeedChoice | null {
  for (const [good, isSub] of [[need.good, false], [need.substitute, true]] as const) {
    const price = priceOf(good);
    if (!(price > 0) || !Number.isFinite(price)) continue;
    if (stockOf(good) < 1) continue;
    if (purseSilver < price + reserveSilver) continue;
    return { good, isSubstitute: isSub, comfort: isSub ? Math.ceil(need.comfort / 2) : need.comfort };
  }
  return null;
}

/** Satisfaction comfort from real purchases: share of citizens whose
 * household bought a need good this or last month, capped +5. */
export function needComfortBonus(
  citizens: readonly { needComfortMonth?: number; needComfortPoints?: number }[],
  totalMonths: number,
): number {
  if (citizens.length === 0) return 0;
  let pts = 0;
  for (const c of citizens) {
    if (typeof c.needComfortMonth !== 'number') continue;
    if (totalMonths - c.needComfortMonth > 1 || c.needComfortMonth > totalMonths) continue;
    pts += Math.max(0, Math.min(5, c.needComfortPoints ?? 0));
  }
  return Math.min(5, Math.round((pts / citizens.length) * 2));
}
