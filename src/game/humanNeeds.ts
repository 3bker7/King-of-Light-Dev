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

export type HumanNeedKind = 'food' | 'drink' | 'clothing' | 'housing' | 'energy' | 'tools' | 'occasion';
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
  // V3.200 (احمد: «البترول والغاز لفرن المخبز وبيوت الناس طبخ وتدفئة
  // ويشتروه كغاز»): household cooking/heating gas, bought monthly
  // from a real shop shelf above a purse reserve, coal the declared
  // substitute — comfort only on delivery, never a basic gate: a
  // hungry or poor household simply does not buy and loses nothing
  // but the comfort. Bakery ovens and blacksmith forges burn the
  // same oil as monthly fuel in spending.ts.
  { kind: 'energy', good: 'oil', substitute: 'coal', producerTheme: 'oil_well',
    needAr: 'غاز/نفط طبخ وتدفئة للبيت', effectAr: 'طبخ أسرع وبيت دافئ بلا دخان فحم', effectKind: 'warmth', comfort: 4, months: [] },
  // V3.200 jewelry real use: occasion/mahr purchase in season months
  // only, at the real rare-good price above the same reserve — in
  // practice only households with means buy; clothes are the honest
  // substitute occasion good. No magical marriage bonus: the same
  // bounded social_marriage comfort wool/clothing already carry.
  { kind: 'occasion', good: 'jewelry', substitute: 'clothes', producerTheme: 'jeweler',
    needAr: 'مجوهرات مناسبة ومهر لمن يقدر', effectAr: 'حضور اجتماعي في المناسبات باختيار الطرفين', effectKind: 'social_marriage', comfort: 5, months: [3, 9] },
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
  opts?: { substituteOnly?: boolean },
): NeedChoice | null {
  // V3.206 ambition saving: a citizen saving for his future/project
  // does not buy the best food/drink — the cheaper substitute only.
  const options = opts?.substituteOnly
    ? [[need.substitute, true]] as const
    : [[need.good, false], [need.substitute, true]] as const;
  for (const [good, isSub] of options) {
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

/** V3.149 wider full-product loops (احمد): every delivered need
 * unit eventually leaves a real remainder that returns to the
 * warehouse for another chain — ash to soil seeds, steel/gear
 * scrap to iron for maintenance, broken brick/glass to stone,
 * worn wool/cloth to repair cloth, food/drink packaging to wood.
 * Mass always lost (3-4 consumed -> 1 returned), never created,
 * no money. Unknown/forged goods return nothing. */
export const LOOP_RETURN_RULES: readonly { goods: readonly ResourceKey[]; returns: ResourceKey; per: number; ar: string }[] = [
  { goods: ['coal', 'wood', 'oil'], returns: 'seeds', per: 4, ar: 'رماد تدفئة وغاز يرجع سماد بذور للتربة' },
  { goods: ['steel', 'gears', 'iron', 'tools'], returns: 'iron', per: 3, ar: 'خردة صلب وتروس ترجع حديد صيانة' },
  { goods: ['brick', 'glass', 'stone'], returns: 'stone', per: 3, ar: 'كسر طوب وزجاج يرجع حجر بناء' },
  { goods: ['wool', 'cloth', 'leather', 'rubber'], returns: 'cloth', per: 4, ar: 'ملبس ونعال بالية ترجع قماش إصلاح' },
  { goods: ['tea', 'honey', 'dates', 'fruit', 'crops', 'lamb', 'fish'], returns: 'wood', per: 4, ar: 'تغليف أكل وشرب يرجع خشب' },
];
export function loopReturnsFromConsumption(
  consumedByGood: Readonly<Record<string, number>>,
): Partial<Record<ResourceKey, number>> {
  const out: Partial<Record<ResourceKey, number>> = {};
  for (const rule of LOOP_RETURN_RULES) {
    let units = 0;
    for (const g of rule.goods) {
      const n = consumedByGood[g];
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) units += Math.floor(n);
    }
    const back = Math.floor(units / rule.per);
    if (back > 0) out[rule.returns] = (out[rule.returns] ?? 0) + back;
  }
  return out;
}

/** V3.149 production-wheel guarantee (احمد >70%): every specialist
 * good is tied into the wheel twice — recurring household need
 * (registered demand before any purchase) AND a downstream
 * production/maintenance consumer that consumes it as input.
 * Nothing here is an unguaranteed luxury: demand exists whether
 * or not a player speculates, contracts escrow real silver, and
 * substitutes keep any single supplier from hostage monopoly. */
export const PRODUCTION_WHEEL_LINKS: Readonly<Record<string, string>> = {
  coal: 'فرن صلب وحدادة وطهي متكرر', wool: 'نساج ملابس دافئة ومناسبات',
  tea: 'مقهى ضيافة وجلسات تعلم وعمل', honey: 'مقهى وضيافة ورعاية أسرة',
  dates: 'طاقة عمال ومسافرين ومقهى', lamb: 'مطعم بروتين عمال نشطين',
  brick: 'ترميم وبناء بيوت متكرر', glass: 'نوافذ وصيانة بيوت ومحال',
  steel: 'حدادة أدوات وورشة تروس', rubber: 'ورشة أحذية ونعال وعجلات',
  gears: 'منجرة ومكن طحن ورفع ماء',
  oil: 'غاز بيوت وفرن مخبز ونار حدادة كل شهر',
  jewelry: 'مناسبات ومهر أسر تقدر، وصياغة تستهلك خام الذهب والأحجار',
};
export function productionWheelCoverage(): { covered: number; total: number; share: number } {
  const total = HUMAN_NEEDS.length;
  const covered = HUMAN_NEEDS.filter((n) => !!PRODUCTION_WHEEL_LINKS[n.good]).length;
  return { covered, total, share: total ? covered / total : 0 };
}
/** Share of registered demand that is recurring wheel demand
 * (delivered + honestly unmet) vs observed; luxury/speculative
 * demand is never registered here, so share is measured, and
 * >70% is the owner's guarantee gate. */
export function wheelDemandShare(observed: number, delivered: number, unmet: number): number {
  const o = Math.max(0, Math.floor(observed));
  if (!o) return 0;
  return Math.min(1, (Math.max(0, Math.floor(delivered)) + Math.max(0, Math.floor(unmet))) / o);
}

/** V3.149 Happy-Farm reciprocal wheel (احمد): EVERY resource,
 * existing or future, is genuinely needed to develop a kingdom —
 * water and wood traded with love like Happy Farm, each kingdom
 * completing the other, none isolated. A future resource added
 * to ResourceKey fails TypeScript here until its wheel consumer
 * is named (no orphan luxury can ship silently). */
export const EVERY_RESOURCE_WHEEL_LINKS: Readonly<Record<ResourceKey, string>> = {
  fish: 'غذاء وبروتين ومطعم', crops: 'غذاء وعلف ومقهى', wheat: 'مطحنة ودقيق',
  flour: 'مخبز وخبز', fruit: 'غذاء ومنحل عسل', dates: 'طاقة وضيافة',
  honey: 'ضيافة واستعداد أسرة', tea: 'يقظة وضيافة', wool: 'نسج ملابس',
  brick: 'بناء وترميم بيوت', glass: 'نوافذ وصيانة', coal: 'تدفئة وأفران',
  steel: 'أدوات وتروس', rubber: 'نعال وعجلات', gears: 'مكن ومنجرة',
  lamb: 'بروتين ومطعم', beef: 'بروتين ومطعم', bread: 'غذاء يومي',
  wood: 'بناء ووقود ومنجرة وتغليف', water: 'شرب وزراعة وصناعة',
  stone: 'بناء وطوب وزجاج', iron: 'حدادة وصلب وصيانة',
  copper: 'تروس وأدوات دقيقة', goldOre: 'صياغة مجوهرات تباع للمناسبات', gem: 'صياغة مجوهرات تباع للمناسبات',
  tools: 'عمل كل ورشة ومزرعة', jewelry: 'مناسبات ومهر من رف المحل بلا رهينة',
  oil: 'غاز طبخ وتدفئة بيوت وفرن مخبز ونار حدادة', cotton: 'نسج قماش', cloth: 'ملابس وإصلاح',
  clothes: 'لبس وزواج وحضور', flax: 'نسج قماش بديل', hide: 'دباغة جلد',
  leather: 'أحذية ونعال بديلة', shoes: 'مشي وعمل', seeds: 'زراعة الموسم التالي',
};
export function everyResourceWheelCoverage(): { covered: number; total: number; share: number } {
  const keys = Object.keys(EVERY_RESOURCE_WHEEL_LINKS);
  const covered = keys.filter((k) => EVERY_RESOURCE_WHEEL_LINKS[k as ResourceKey].length > 0).length;
  return { covered, total: keys.length, share: keys.length ? covered / keys.length : 0 };
}
