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
/** V3.148 distinct effect of each specific good (احمد): food/drink/
 * clothing are not one generic comfort — honey family readiness (never guaranteed fertility), dates work
 * energy, tea bounded alertness in a learning/work session, protein
 * + activity muscles, wool occasion clothing social/marriage,
 * housing health/light, steel/gears production, rubber mobility,
 * coal warmth. Effects are capped, recent-purchase only, and read
 * by marriage/birth/education/production/founding — never a stat
 * fountain and never from a promise or unmet need. */
export type HumanNeedEffectKind =
  | 'warmth' | 'social_marriage' | 'alertness_learning'
  | 'family_readiness' | 'work_energy' | 'protein_muscles' | 'housing_health'
  | 'housing_light' | 'production_tools' | 'mobility'
  | 'production_machine';
export const HUMAN_NEED_EFFECT_KINDS: readonly HumanNeedEffectKind[] = [
  'warmth','social_marriage','alertness_learning','family_readiness',
  'work_energy','protein_muscles','housing_health','housing_light','production_tools',
  'mobility','production_machine',
];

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
  effectKind: HumanNeedEffectKind;
  /** Months (0-11) the need bites; empty = all year. */
  months: readonly number[];
}

export const HUMAN_NEEDS: readonly HumanNeedDef[] = [
  { kind: 'energy', good: 'coal', substitute: 'wood', producerTheme: 'coal_mine',
    needAr: 'فحم تدفئة وطهي للبيت في البرد', effectAr: 'بيت دافئ وصحة ورضا الأسرة', effectKind: 'warmth', comfort: 5, months: [10, 11, 0, 1] },
  { kind: 'clothing', good: 'wool', substitute: 'cloth', producerTheme: 'sheep_pasture',
    needAr: 'صوف لملابس مناسبة ودافئة', effectAr: 'حضور اجتماعي وفرصة تعارف وزواج باختيار الطرفين', effectKind: 'social_marriage', comfort: 4, months: [10, 11, 0, 1] },
  { kind: 'drink', good: 'tea', substitute: 'dates', producerTheme: 'tea_farm',
    needAr: 'شاي ضيافة وتركيز للعامل', effectAr: 'يقظة محدودة لجلسة تعلم أو عمل وضيافة', effectKind: 'alertness_learning', comfort: 3, months: [] },
  { kind: 'food', good: 'honey', substitute: 'fruit', producerTheme: 'apiary',
    needAr: 'عسل ضيافة ورعاية أسرة', effectAr: 'استعداد واستقرار أسري بلا ضمان إنجاب', effectKind: 'family_readiness', comfort: 4, months: [] },
  { kind: 'food', good: 'dates', substitute: 'crops', producerTheme: 'palm_grove',
    needAr: 'تمر طاقة سريعة للعامل والمسافر', effectAr: 'طاقة عمل لفترة قريبة', effectKind: 'work_energy', comfort: 3, months: [5, 6, 7, 8] },
  { kind: 'food', good: 'lamb', substitute: 'fish', producerTheme: 'pasture',
    needAr: 'لحم أو سمك بروتين للعامل النشط', effectAr: 'عضلات تدريجيًا مع نشاط وراحة، لا من وجبة واحدة', effectKind: 'protein_muscles', comfort: 4, months: [] },
  { kind: 'housing', good: 'brick', substitute: 'stone', producerTheme: 'brick_kiln',
    needAr: 'طوب ترميم وتقوية بيت الأسرة', effectAr: 'بيت أقوى وأدفأ', effectKind: 'housing_health', comfort: 5, months: [2, 3, 8, 9] },
  { kind: 'housing', good: 'glass', substitute: 'wood', producerTheme: 'glass_furnace',
    needAr: 'زجاج نوافذ ضد البرد والغبار', effectAr: 'إضاءة ودفء وصحة', effectKind: 'housing_light', comfort: 4, months: [2, 3, 8, 9] },
  { kind: 'tools', good: 'steel', substitute: 'iron', producerTheme: 'steel_furnace',
    needAr: 'صلب لأداة قوية لا تنكسر', effectAr: 'عمل أسرع وأداة تعيش', effectKind: 'production_tools', comfort: 4, months: [] },
  { kind: 'tools', good: 'rubber', substitute: 'leather', producerTheme: 'rubber_grove',
    needAr: 'مطاط نعال وعجلات أمتن', effectAr: 'مشي ونقل أريح', effectKind: 'mobility', comfort: 3, months: [] },
  { kind: 'tools', good: 'gears', substitute: 'tools', producerTheme: 'gear_workshop',
    needAr: 'تروس مكنة تخفف العمل اليدوي', effectAr: 'إنتاج أسرع بجهد أقل', effectKind: 'production_machine', comfort: 5, months: [] },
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

/** Cooperative group buying (احمد anti-inflation, limited): when at
 * least 3 households need the same specific good in one month they
 * buy as one cooperative contract — a capped 10% bulk price, seller
 * receives the agreed price in full, stock still moves unit by
 * unit and demand volume stays honest. No minted discount, no
 * price freeze, no hiding demand from the bourse. */
export const GROUP_BUY_MIN_HOUSEHOLDS = 3;
export const GROUP_BUY_DISCOUNT = 0.10;
export function groupBuyPrice(priceSilver: number, householdsNeeding: number): number {
  const price = Math.max(0, Math.round(priceSilver));
  if (price <= 1 || householdsNeeding < GROUP_BUY_MIN_HOUSEHOLDS) return price;
  return Math.max(1, Math.floor(price * (1 - GROUP_BUY_DISCOUNT)));
}

/** Recent distinct-effect points for one citizen (0 when stale,
 * forged or a different effect). Window: bought this or last
 * month; capped at 5 so one purchase can never dominate a system. */
export function needEffectPoints(
  citizen: { needComfortMonth?: number; needComfortPoints?: number; needEffectKind?: string },
  totalMonths: number,
  kind: HumanNeedEffectKind,
): number {
  if (citizen.needEffectKind !== kind) return 0;
  if (typeof citizen.needComfortMonth !== 'number' || !Number.isFinite(citizen.needComfortMonth)) return 0;
  const age = Math.trunc(totalMonths) - Math.trunc(citizen.needComfortMonth);
  if (age < 0 || age > 1) return 0;
  const pts = citizen.needComfortPoints;
  return typeof pts === 'number' && Number.isFinite(pts)
    ? Math.max(0, Math.min(5, Math.floor(pts))) : 0;
}

/** Full product loop (meeting): food/drink consumption leaves real
 * household scraps; every 3 consumed need units compost into ONE
 * seed unit returned to the warehouse. Mass is lost, never created:
 * 3 in -> 1 out, no money, no free goods. */
export const COMPOST_UNITS_PER_SEED = 3;
export function compostSeedsFromConsumption(consumedUnits: number): number {
  return Math.floor(Math.max(0, Math.floor(consumedUnits)) / COMPOST_UNITS_PER_SEED);
}
