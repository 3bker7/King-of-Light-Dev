/**
 * Kingdom identity — هوية المملكة الاقتصادية (بحث ومناقشة
 * 2026-12-12، R-001..R-092، الحكم المعدّل R-092).
 *
 * Descriptive analysis ONLY: identity never punishes a player
 * (R-084), difference is never forced, free convergence is a
 * design failure record — never player misconduct (R-086/087).
 * Justice is an independent stop condition (R-088/089): a
 * kingdom that keeps difference by arrears, seat/information
 * capture or impoverishing a class fails even if every
 * similarity family passes. Similarity is judged per family
 * over time, raw and unrounded, strictly below 15%; time
 * averaging never hides a crossing (R-048/049/074).
 */
import type { EconomicPathKind } from './pathMemory';

export interface CentralProblem {
  path: EconomicPathKind;
  problemAr: string;
  bottleneckAr: string;
  recoveryAr: string;
  knowledgeAr: string;
}

/** R-057/058/059: different central problem, bottleneck network,
 *  recovery logic and knowledge formation per path — equal in
 *  kind of strength, different in what must be solved daily. */
export const CENTRAL_PROBLEMS: Record<EconomicPathKind, CentralProblem> = {
  sustenance: {
    path: 'sustenance',
    problemAr: 'إطعام الناس بثبات عبر المواسم',
    bottleneckAr: 'شبكة اعتماد على الماء والبذور والمخزون والمحل الوسيط',
    recoveryAr: 'التعافي بالمخزون والتضامن وإعادة توزيع القوت',
    knowledgeAr: 'معرفة موسمية محلية بالتربة والماء والبذور',
  },
  craft: {
    path: 'craft',
    problemAr: 'صنع قيمة عالية من مهارة نادرة',
    bottleneckAr: 'شبكة اعتماد على حرفيين ومدخلات متخصصة وجودة ثابتة',
    recoveryAr: 'التعافي بإعادة تدريب وتدرج مهارة وسمعة جودة',
    knowledgeAr: 'معرفة ضمنية حرفية تنتقل بالممارسة لا بالنص وحده',
  },
  trade: {
    path: 'trade',
    problemAr: 'تحريك السلع والسيولة بين من يحتاج ومن يملك',
    bottleneckAr: 'شبكة اعتماد على طرق وثقة وعقود ووسطاء متعددين',
    recoveryAr: 'التعافي ببدائل موردين ومسارات وعقود جديدة',
    knowledgeAr: 'معرفة أسعار وطلب وشركاء تتجدد بالتعامل',
  },
};

export interface DependenceEdge {
  /** Consumer node id (building/kingdom/player). */
  from: string;
  /** Supplier node id. */
  to: string;
  /** Share of the consumer's need met by this edge, 0..1. */
  share: number;
  /** Real beneficial owner behind the supplier (R-067). */
  beneficialOwner: string;
}

export interface DependenceAudit {
  /** Largest beneficial-owner share of total dependence, 0..1. */
  topOwnerShare: number;
  /** Dependence lost if the top beneficial owner is removed, 0..1. */
  removalLoss: number;
  /** Distinct beneficial owners — three shops, one owner = one. */
  distinctOwners: number;
  singlePointOfFailure: boolean;
}

/** R-067/081: bottleneck is a dependence NETWORK. The removal
 *  test groups by beneficial owner, so shells under one owner
 *  never read as alternatives. */
export function auditDependenceNetwork(
  edges: DependenceEdge[]
): DependenceAudit {
  const byOwner = new Map<string, number>();
  let total = 0;
  for (const e of edges) {
    const share = Math.max(0, Math.min(1, Number.isFinite(e.share) ? e.share : 0));
    if (share <= 0) continue;
    total += share;
    byOwner.set(e.beneficialOwner, (byOwner.get(e.beneficialOwner) ?? 0) + share);
  }
  if (total <= 0) {
    return { topOwnerShare: 0, removalLoss: 0, distinctOwners: 0, singlePointOfFailure: false };
  }
  const top = Math.max(...byOwner.values());
  const topOwnerShare = top / total;
  return {
    topOwnerShare,
    removalLoss: topOwnerShare,
    distinctOwners: byOwner.size,
    singlePointOfFailure: topOwnerShare > 0.5,
  };
}

export interface SimilarityFamilySeries {
  family: string;
  /** Raw similarity readings over time, percent, unrounded. */
  readingsPct: number[];
}

export interface SimilarityVerdict {
  /** Strictly below 15.000 in EVERY family at EVERY reading. */
  pass: boolean;
  /** Worst raw reading per family — never averaged away. */
  worstByFamily: Record<string, number>;
  crossingFamilies: string[];
  /** R-086: convergence is design failure, never player fault. */
  verdictAr: string;
}

export function judgeSimilarityFamilies(
  series: SimilarityFamilySeries[]
): SimilarityVerdict {
  const worstByFamily: Record<string, number> = {};
  const crossingFamilies: string[] = [];
  for (const s of series) {
    const worst = s.readingsPct.length
      ? Math.max(...s.readingsPct.filter((v) => Number.isFinite(v)))
      : Number.NaN;
    worstByFamily[s.family] = worst;
    if (!Number.isFinite(worst) || worst >= 15) crossingFamilies.push(s.family);
  }
  const pass = series.length > 0 && crossingFamilies.length === 0;
  return {
    pass,
    worstByFamily,
    crossingFamilies,
    verdictAr: pass
      ? 'التشابه تحت 15% في كل عائلة وكل قراءة'
      : 'تجاوز التشابه 15% في عائلة أو أكثر — فشل تصميم يُسجَّل ويُحلَّل، لا ذنب لاعب ولا عقاب ولا تغيير مقياس بأثر رجعي',
  };
}

export interface JusticeSignals {
  arrearsGold: number;
  /** 0..1 share of productive seats captured by one owner. */
  seatCaptureShare: number;
  /** 0..1 share of market information controlled by one owner. */
  informationCaptureShare: number;
  /** A class kept poor to preserve difference (R-088). */
  classImpoverished: boolean;
}

export interface JusticeVerdict {
  stop: boolean;
  reasonsAr: string[];
}

/** R-088/089: justice stop is independent of similarity. */
export function judgeJusticeStop(s: JusticeSignals): JusticeVerdict {
  const reasonsAr: string[] = [];
  if (s.arrearsGold > 0) reasonsAr.push('متأخرات أجور قائمة');
  if (s.seatCaptureShare > 0.5) reasonsAr.push('أسر مقاعد إنتاجية بيد مالك واحد');
  if (s.informationCaptureShare > 0.5) reasonsAr.push('احتكار معلومات السوق');
  if (s.classImpoverished) reasonsAr.push('طبقة محفوظة فقيرة لحفظ الاختلاف');
  return { stop: reasonsAr.length > 0, reasonsAr };
}

export function describeKingdomIdentityAr(
  dominantPath: EconomicPathKind,
  shares: Record<EconomicPathKind, number>
): string {
  const cp = CENTRAL_PROBLEMS[dominantPath];
  const pct = Math.round((shares[dominantPath] ?? 0) * 100);
  return `هوية مملكتك الاقتصادية (${pct}%): مشكلتها المركزية ${cp.problemAr}، و${cp.bottleneckAr}، و${cp.recoveryAr}، ومعرفتها ${cp.knowledgeAr}. هوية وصفية تتجدد بقراراتك — لا تُفرض عليك ولا تُعاقب عليها، وحقوق الناس ومحاسبتهم واحدة في كل الطرق.`;
}
