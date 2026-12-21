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
import { countedVerbAr, ownersCountAr } from './countNounAr';
import { formatSilverAr } from './silver';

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
    bottleneckAr: 'اعتماد على الماء والبذور والمخزون والمحل',
    recoveryAr: 'التعافي بالمخزون والتضامن وإعادة توزيع القوت',
    knowledgeAr: 'معرفة موسمية بالتربة والماء والبذور',
  },
  craft: {
    path: 'craft',
    problemAr: 'صنع قيمة عالية من مهارة نادرة',
    bottleneckAr: 'اعتماد على حرفيين وخامات وجودة ثابتة',
    recoveryAr: 'التعافي بإعادة تدريب وتدرج مهارة وسمعة جودة',
    knowledgeAr: 'معرفة ضمنية حرفية تنتقل بالممارسة لا بالنص وحده',
  },
  trade: {
    path: 'trade',
    problemAr: 'تحريك السلع والفلوس بين من يحتاج ومن يملك',
    bottleneckAr: 'اعتماد على طرق وثقة وعقود ووسطاء',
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
  /** B-001..: first reading index at/above 15 per family (-1 none).
   *  Display rounding never decides: 14.999 passes, 15.000 fails. */
  firstCrossingByFamily: Record<string, number>;
  crossingFamilies: string[];
  /** R-086: convergence is design failure, never player fault. */
  verdictAr: string;
}

export function judgeSimilarityFamilies(
  series: SimilarityFamilySeries[]
): SimilarityVerdict {
  const worstByFamily: Record<string, number> = {};
  const firstCrossingByFamily: Record<string, number> = {};
  const crossingFamilies: string[] = [];
  for (const s of series) {
    const worst = s.readingsPct.length
      ? Math.max(...s.readingsPct.filter((v) => Number.isFinite(v)))
      : Number.NaN;
    worstByFamily[s.family] = worst;
    firstCrossingByFamily[s.family] =
      s.readingsPct.findIndex((v) => !Number.isFinite(v) || v >= 15);
    if (!Number.isFinite(worst) || worst >= 15) crossingFamilies.push(s.family);
  }
  const pass = series.length > 0 && crossingFamilies.length === 0;
  return {
    pass,
    worstByFamily,
    firstCrossingByFamily,
    crossingFamilies,
    verdictAr: pass
      ? 'التشابه تحت 15% في كل عائلة وكل قراءة'
      : 'تشابه فوق 15%: فشل تصميم يُحلَّل\nلا عقاب لاعب ولا تغيير مقياس',
  };
}

export interface JusticeSignals {
  arrearsGold: number;
  /** V3.1510: silver remainder (0-99) of the exact arrears pool. */
  arrearsSilver?: number;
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
  // V3.1510: exact arrears pool — silver-only arrears stop too,
  // and the reason names gold and silver. V3.1537: arrears silver
  // settles in half steps to 99.5 — keep the half, forged clamped.
  const arrearsSilverTotal =
    Math.max(0, Math.floor(s.arrearsGold)) * 100 +
    Math.min(99.5, Math.max(0, Math.round((s.arrearsSilver ?? 0) * 2) / 2));
  if (arrearsSilverTotal > 0) {
    reasonsAr.push(`متأخرات أجور مجمعة ${formatSilverAr(arrearsSilverTotal)} قائمة`);
  }
  if (s.seatCaptureShare > 0.5) reasonsAr.push('أسر مقاعد إنتاجية بيد مالك واحد');
  if (s.informationCaptureShare > 0.5) reasonsAr.push('احتكار معلومات السوق');
  if (s.classImpoverished) reasonsAr.push('طبقة محفوظة فقيرة لحفظ الاختلاف');
  return { stop: reasonsAr.length > 0, reasonsAr };
}

/** V3.818: header on its own visual line, each reason on its own —
 *  joining arrears + seat capture reached 13 words in one line,
 *  breaking the under-12-words law (احمد 2026-12-17). */
export function describeJusticeStopAr(v: JusticeVerdict): string {
  if (!v.stop || v.reasonsAr.length === 0) return '';
  return ['عدالة موقِفة — أصلحها أولًا.', ...v.reasonsAr].join('\n');
}

export interface PathCellOutcome {
  path: EconomicPathKind;
  /** Worker-without-a-project lens (R-071): the ordinary worker's
   *  employment and income poverty in a kingdom on this path. */
  adultEmploymentPct: number | null;
  adultIncomePoorPct: number | null;
  arrearsGold: number;
}
export interface PathEquivalenceVerdict {
  /** A path dominating every worker outcome, or null. Dominance can
   *  be detected; exact equal strength is never declared (R-085). */
  dominantPath: EconomicPathKind | null;
  verdictAr: string;
}
/** R-068/069/071/085: paths are equivalent in kind only if no path
 *  wins the worker-without-a-project outcomes everywhere. Missing
 *  data never counts as a win. */
export function judgePathEquivalence(cells: PathCellOutcome[]): PathEquivalenceVerdict {
  const usable = cells.filter((c) => c.adultEmploymentPct !== null && c.adultIncomePoorPct !== null);
  if (usable.length < 2) {
    return { dominantPath: null, verdictAr: 'تكافؤ الطرق غير منشور — أخبار العمال بلا مشروع ناقصة' };
  }
  for (const c of usable) {
    const dominates = usable.every((o) => o === c
      || (c.adultEmploymentPct! >= o.adultEmploymentPct!
        && c.adultIncomePoorPct! <= o.adultIncomePoorPct!
        && c.arrearsGold <= o.arrearsGold
        && (c.adultEmploymentPct! > o.adultEmploymentPct!
          || c.adultIncomePoorPct! < o.adultIncomePoorPct!)));
    if (dominates) {
      return { dominantPath: c.path, verdictAr: `طريق مهيمن بلا مشروع: ${c.path}\nفشل تكافؤ يُسجَّل ويُحلَّل` };
    }
  }
  return { dominantPath: null, verdictAr: 'لا طريق مهيمن بلا مشروع\nتكافؤ نوعية لا تساوي نتائج' };
}

export function describeKingdomIdentityAr(
  dominantPath: EconomicPathKind,
  shares: Record<EconomicPathKind, number>
): string {
  const cp = CENTRAL_PROBLEMS[dominantPath];
  const pct = Math.round((shares[dominantPath] ?? 0) * 100);
  return [
    `هوية مملكتك الاقتصادية (${pct}%).`,
    `مشكلتها المركزية: ${cp.problemAr}.`,
    `${cp.bottleneckAr}.`,
    `${cp.recoveryAr}.`,
    `معرفتها: ${cp.knowledgeAr}.`,
    'هوية وصفية تتجدد بقراراتك.',
    'لا تُفرض عليك ولا تُعاقب عليها.',
    'حقوق الناس واحدة بكل الطرق.',
  ].join('\n');
}

/** Minimal structural views so the audit reads REAL kingdom data
 *  (map slice 1) without importing the whole state. */
export interface DependenceCubeView {
  id: number;
  owner: string;
  privateOwnerId?: number | null;
  themeId: string | null;
  secondThemeId: string | null;
  // V3.602: a degraded (stopped, unpaid upkeep) building serves
  // nobody — it is no dependence edge, captured seat or evidence.
  degraded?: boolean;
}
export interface DependenceContractView {
  counterpartyCitizenId: number;
  quantity: number;
  deliveredQuantity: number;
  status: string;
}
const INTERMEDIARY_THEMES = new Set(['shop', 'grand_market', 'clothing_shop']);

/** R-067/081 on real data: every private intermediary slot is a
 *  dependence edge grouped by its real owner; every open supply
 *  contract is an edge weighted by undelivered quantity. Crown
 *  slots are the king's own — dependence on oneself is not a
 *  network risk and is excluded, never counted as an alternative. */
export function buildDependenceEdges(
  cubes: readonly DependenceCubeView[],
  contracts: readonly DependenceContractView[] = []
): DependenceEdge[] {
  const edges: DependenceEdge[] = [];
  for (const c of cubes) {
    if (c.privateOwnerId == null || c.degraded) continue;
    for (const theme of [c.themeId, c.secondThemeId]) {
      if (theme && INTERMEDIARY_THEMES.has(theme)) {
        edges.push({ from: 'kingdom', to: `cube:${c.id}`, share: 1, beneficialOwner: `citizen:${c.privateOwnerId}` });
      }
    }
  }
  for (const k of contracts) {
    if (k.status !== 'promised') continue;
    const open = Math.max(0, k.quantity - k.deliveredQuantity);
    if (open > 0) edges.push({ from: 'kingdom', to: 'contract', share: open, beneficialOwner: `citizen:${k.counterpartyCitizenId}` });
  }
  return edges;
}

/** Share of private productive slots held by the single largest
 *  owner (R-088 seat capture signal, real slots only). */
export function seatCaptureShare(cubes: readonly DependenceCubeView[]): number {
  const byOwner = new Map<number, number>();
  let total = 0;
  for (const c of cubes) {
    if (c.privateOwnerId == null || c.degraded) continue;
    for (const theme of [c.themeId, c.secondThemeId]) {
      if (!theme) continue;
      total++;
      byOwner.set(c.privateOwnerId, (byOwner.get(c.privateOwnerId) ?? 0) + 1);
    }
  }
  if (total === 0) return 0;
  return Math.max(...byOwner.values()) / total;
}

export function describeDependenceAr(audit: DependenceAudit): string {
  if (audit.distinctOwners === 0) {
    return [
      'الاعتماد على غيرك: لا وسطاء بعد.',
      'ولا عقود توريد مفتوحة.',
      'غير منشور، لا يُخترع بديل.',
    ].join('\n');
  }
  const pct = Math.round(audit.topOwnerShare * 100);
  return audit.singlePointOfFailure
    ? [
        `مالك واحد يمسك ${pct}% من الاعتماد.`,
        // V3.1951: owner count names its counted noun.
        // V3.2032: the label agrees with the count too.
        `${countedVerbAr(audit.distinctOwners, 'المالك الحقيقي', 'المالكان الحقيقيان', 'الملاك الحقيقيون')}: ${ownersCountAr(audit.distinctOwners)}.`,
        'نقطة ارتكاز واحدة خطرة.',
        `إزالته تفقد المملكة ${pct}%.`,
        'البديل: مورد بمالك آخر.',
        'لا اسم ثانٍ لنفس المالك.',
      ].join('\n')
    : [
        `الاعتماد على غيرك: ${ownersCountAr(audit.distinctOwners)}.`,
        `أكبرهم يمسك ${pct}%.`,
        'لا نقطة ارتكاز واحدة.',
      ].join('\n');
}

export interface DifferenceStrategyInput {
  similarity: SimilarityFamilySeries[];
  justice: JusticeSignals;
  pathCells: PathCellOutcome[];
  dependence: DependenceAudit;
  /** Design flags: difference must never be forced (R-034/087). */
  forcedDifference: boolean;
  playerPunishedForConvergence: boolean;
}
export interface DifferenceStrategyVerdict {
  pass: boolean;
  /** Each lens separately — a pass in one never hides a fail. */
  lenses: { freedom: boolean; justice: boolean; measurement: boolean; imitation: boolean };
  reasonsAr: string[];
}
/** R-034: test difference against freedom, justice, measurement
 *  and imitation resistance together. Missing data fails closed
 *  (unpublished, never a pass); convergence is design failure. */
export function judgeDifferenceStrategy(i: DifferenceStrategyInput): DifferenceStrategyVerdict {
  const reasonsAr: string[] = [];
  const freedom = !i.forcedDifference && !i.playerPunishedForConvergence;
  if (!freedom) reasonsAr.push('اختلاف مفروض أو عقاب لاعب على التقارب — مرفوض');
  const justice = !judgeJusticeStop(i.justice).stop;
  if (!justice) reasonsAr.push(...judgeJusticeStop(i.justice).reasonsAr);
  const measurement = judgeSimilarityFamilies(i.similarity).pass;
  if (!measurement) reasonsAr.push(judgeSimilarityFamilies(i.similarity).verdictAr);
  const eq = judgePathEquivalence(i.pathCells);
  const imitation = eq.dominantPath === null && !eq.verdictAr.includes('غير منشور')
    && i.dependence.distinctOwners >= 2 && !i.dependence.singlePointOfFailure;
  if (!imitation) reasonsAr.push('مقاومة التقليد غير مثبتة بعد\nطريق مهيمن أو أخبار ناقصة');
  const lenses = { freedom, justice, measurement, imitation };
  return { pass: freedom && justice && measurement && imitation, lenses, reasonsAr };
}

/** B-088../R-070 name-removal anti-cosmetic test: strip path names;
 *  if every path's worker outcomes are identical, the difference
 *  is a label, not a kind. Missing data = unpublished, not pass. */
export function judgeCosmeticDifference(cells: PathCellOutcome[]): {
  cosmetic: boolean | null; verdictAr: string;
} {
  const usable = cells.filter((c) => c.adultEmploymentPct !== null && c.adultIncomePoorPct !== null);
  if (usable.length < 2) return { cosmetic: null, verdictAr: 'اختبار إزالة الأسماء غير منشور — أخبار ناقصة' };
  const key = (c: PathCellOutcome) => `${c.adultEmploymentPct}|${c.adultIncomePoorPct}|${c.arrearsGold}`;
  const cosmetic = usable.every((c) => key(c) === key(usable[0]));
  return {
    cosmetic,
    verdictAr: cosmetic
      ? 'بعد إزالة الأسماء النتائج متطابقة — اختلاف تجميلي مرفوض'
      : 'النتائج تختلف بلا أسماء\nاختلاف نوعية لا اسم',
  };
}

/** DeepSeek council objection (2026-12-13): composition similarity
 *  counts shared founding constants (houses/palace/mosque/well/sea)
 *  every kingdom must have, inflating similarity regardless of the
 *  king's choices. Decision composition = PRIVATE slots only (what
 *  citizens/king actually chose to found), reported BESIDE the old
 *  families, never replacing them; compliance claimed on neither
 *  alone until احمد approves the official metric. */
export interface PrivateEvidence {
  privateSlots: number;
  privateThemes: Record<string, number>;
  distinctOwners: number;
  /** Largest single owner's share of private slots, 0..1. */
  topOwnerShare: number;
}
export function privateEvidence(cubes: readonly DependenceCubeView[]): PrivateEvidence {
  const themes: Record<string, number> = {};
  const byOwner = new Map<number, number>();
  let slots = 0;
  for (const c of cubes) {
    if (c.privateOwnerId == null || c.degraded) continue;
    for (const t of [c.themeId, c.secondThemeId]) {
      if (!t) continue;
      themes[t] = (themes[t] ?? 0) + 1;
      slots++;
      byOwner.set(c.privateOwnerId, (byOwner.get(c.privateOwnerId) ?? 0) + 1);
    }
  }
  const top = byOwner.size ? Math.max(...byOwner.values()) : 0;
  return {
    privateSlots: slots,
    privateThemes: themes,
    distinctOwners: byOwner.size,
    topOwnerShare: slots > 0 ? top / slots : 0,
  };
}
/** TVD similarity (1 - distance) of two compositions; null when
 *  either side has no slots — unpublished, never 0 or 100. */
export function compositionSimilarity(
  a: Record<string, number>, b: Record<string, number>
): number | null {
  const ta = Object.values(a).reduce((x, v) => x + v, 0);
  const tb = Object.values(b).reduce((x, v) => x + v, 0);
  if (!ta || !tb) return null;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let sum = 0;
  for (const k of keys) sum += Math.abs((a[k] ?? 0) / ta - (b[k] ?? 0) / tb);
  return 1 - sum / 2;
}
