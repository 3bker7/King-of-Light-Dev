/**
 * V3.95 — integration audit home (read-only).
 *
 * Connects systems that already exist; it creates no new economy and
 * writes nothing: every function derives a verdict from live state
 * (classes, defection assessment, tax policy, mizan detectors, save
 * slices) so the advisor, the launch gate and the tests read ONE
 * measurement with explicit denominators instead of each surface
 * dividing by a different population.
 *
 * Denominators (the historical bug class): poverty is per HOUSEHOLD,
 * unemployment is per WORKING-AGE citizen (18..64, V3.2575 —
 * pensioners are not unemployed), rich share is per CITIZEN, and every
 * share carries its numerator/denominator so a reader can audit it.
 * An empty denominator yields share=null — never 0%, never NaN.
 */
import { ageYears } from './citizens';
import { computeClassDistribution } from './classes';
import { assessHouseholds, DEFECTION_RISK_SCORE } from './defection';
import { runMizanDetectors } from './mizanDetectors';
import { computeEmploymentCounts } from './workerCounts';
import { computeTaxMoodDelta } from './taxPolicy';
import { citizensCountAr, citizensObjectCountAr, familiesCountAr, familiesObjectCountAr, pointsObjectCountAr, projectsCountAr, requestsCountAr, countedVerbAr } from './countNounAr';
import { formatSilverAr } from './silver';
import { translateQuotedThemeIds } from './strings';
import type { Citizen, Cube, GameState, TaxPolicy } from './types';

export interface Share {
  numerator: number;
  denominator: number;
  /** 0..1, or null when the denominator is empty (declared, not 0). */
  share: number | null;
}

const shareOf = (numerator: number, denominator: number): Share => ({
  numerator,
  denominator,
  share: denominator > 0 ? numerator / denominator : null,
});

export interface KingdomMeasurement {
  citizens: number;
  households: number;
  adults: number;
  /** Poor households (wealth/member < 20, the defection line) / households. */
  poverty: Share;
  /** Rich+investor citizens / all citizens. Owner ceiling: 30%. */
  rich: Share;
  /** Working-age jobless / working age (one employment source). */
  unemployment: Share;
  arrearsGold: number;
  /** V3.1506: exact arrears pool in silver (gold*100 + remainder). */
  arrearsSilver: number;
  treasuryGold: number;
  privateProjects: number;
  pendingInvestmentRequests: number;
  pendingGrantAskGold: number;
  /** Households at/below the defection risk score right now. */
  defectionRiskHouseholds: number;
  linesAr: string[];
}

export type MeasurementState = Pick<
  GameState,
  | 'citizens' | 'cubes' | 'totalMonths' | 'gold' | 'arrears' | 'salarySystem'
  | 'landRequests' | 'taxPolicy' | 'satisfaction' | 'reputation'
> & { investmentContracts?: GameState['investmentContracts'] };

export function measureKingdom(state: MeasurementState): KingdomMeasurement {
  const citizens = state.citizens;
  const byHousehold = new Map<number, Citizen[]>();
  for (const c of citizens) {
    const list = byHousehold.get(c.householdId);
    if (list) list.push(c);
    else byHousehold.set(c.householdId, [c]);
  }
  const adults = citizens.filter((c) => ageYears(c, state.totalMonths) >= 18);
  const employment = computeEmploymentCounts(
    state.cubes, citizens, state.totalMonths);
  const poorHouseholds = [...byHousehold.values()].filter((members) => {
    const wealth = members.reduce((a, c) => a + Math.max(0, c.wealth || 0), 0);
    return wealth / Math.max(1, members.length) < 20;
  }).length;
  const dist = computeClassDistribution(
    citizens, state.cubes, state.totalMonths, undefined, state.investmentContracts
  );
  const privateProjects = state.cubes.filter(
    (c) => c.owner === 'player' && typeof c.privateOwnerId === 'number' &&
      (c.themeId !== null || c.secondThemeId !== null)
  ).length;
  const risk = assessHouseholds(citizens, {
    totalMonths: state.totalMonths,
    satisfaction: state.satisfaction,
    reputation: state.reputation,
    taxPolicy: state.taxPolicy,
    arrears: state.arrears,
    arrearsSilver: Math.min(99.5, Math.max(0, Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)),
    cubes: state.cubes, // V3.612 standing workplaces only
  }).filter((a) => a.score <= DEFECTION_RISK_SCORE).length;

  const m: KingdomMeasurement = {
    citizens: citizens.length,
    households: byHousehold.size,
    adults: adults.length,
    poverty: shareOf(poorHouseholds, byHousehold.size),
    rich: shareOf(dist.rich + dist.investor, citizens.length),
    // V3.628: unemployment reads standing workplaces only — a
    // degraded stopped building, a demolished/repurposed seat or a
    // degraded second slot is not employment (V3.611 law).
    // V3.2575: the same working-age source as the advisor
    // briefing/first step — counting every adult put jobless
    // pensioners in the numerator and contradicted the advisor
    // text beside it (relayed 1 vs 2 vs 4).
    unemployment: shareOf(
      employment.unemployed,
      employment.workingAge
    ),
    arrearsGold: Math.max(0, Math.floor(state.arrears || 0)),
    // V3.1540: arrears silver settles in half steps to 99.5 — the
    // measurement keeps the exact half, forged clamped at 99.5.
    arrearsSilver:
      Math.max(0, Math.floor(state.arrears || 0)) * 100 +
      Math.min(99.5, Math.max(0, Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)),
    treasuryGold: Math.max(0, Math.floor(state.gold || 0)),
    privateProjects,
    pendingInvestmentRequests: state.landRequests.length,
    pendingGrantAskGold: state.landRequests.reduce(
      (a, r) => a + Math.max(0, r.grantAsk ?? 0), 0
    ),
    defectionRiskHouseholds: risk,
    linesAr: [],
  };
  // V3.1955: both share sides name their counted noun (oblique
  // dual after «من»); an unmeasured share declares itself alone,
  // no fixed singular dangling after the parenthesis.
  const pct = (s: Share, numAr: (n: number) => string, denAr: (n: number) => string) =>
    s.share === null ? 'غير مقاس (لا مقام)' : `${Math.round(s.share * 100)}٪ (${numAr(s.numerator)} من ${denAr(s.denominator)})`;
  m.linesAr = [
    `الفقر: ${pct(m.poverty, familiesCountAr, familiesObjectCountAr)}`,
    `الأغنياء: ${pct(m.rich, citizensCountAr, citizensObjectCountAr)} (سقف المالك ٣٠٪)`,
    m.unemployment.share === null
      ? 'البطالة: غير مقاس (لا مقام)'
      : `البطالة: ${Math.round(m.unemployment.share * 100)}٪ (${citizensCountAr(m.unemployment.numerator)} من ${citizensObjectCountAr(m.unemployment.denominator)} من سن الشغل)`, 
    `${countedVerbAr(m.privateProjects, 'مشروع خاص قائم', 'مشروعان خاصان قائمان', 'مشاريع خاصة قائمة')}: ${projectsCountAr(m.privateProjects)}\n${countedVerbAr(m.pendingInvestmentRequests, 'طلب استثمار معلق', 'طلبا استثمار معلقان', 'طلبات استثمار معلقة')}: ${requestsCountAr(m.pendingInvestmentRequests)}\nتمويل مطلوب ${m.pendingGrantAskGold} ذهب`,
    `متأخرات رواتب مجمعة: ${formatSilverAr(m.arrearsSilver)} · ${countedVerbAr(m.defectionRiskHouseholds, 'أسرة في خطر', 'أسرتان في خطر', 'أسر في خطر')}\nانشقاق: ${familiesCountAr(m.defectionRiskHouseholds)} من ${familiesObjectCountAr(m.households)}`,
  ];
  return m;
}

/**
 * Extraction gate: taking from wages (or owing arrears) while ZERO
 * private projects exist means extraction with no productive base to
 * extract from — the verdict blocks the policy reading and names the
 * remedy (found projects first). It never edits the policy itself.
 */
export interface ExtractionGate {
  blocked: boolean;
  reasonAr: string;
}
export function extractionGate(
  taxPolicy: TaxPolicy,
  arrearsGold: number,
  privateProjects: number,
  arrearsSilverRemainder = 0
): ExtractionGate {
  const extracting = taxPolicy.mode === 'take' && taxPolicy.percent > 0;
  // V3.1506: silver-only arrears block too — the exact pool decides.
  // V3.1540: half-silver arrears block too, forged clamped at 99.5.
  const arrearsSilver =
    Math.max(0, Math.floor(arrearsGold)) * 100 +
    Math.min(99.5, Math.max(0, Math.round(arrearsSilverRemainder * 2) / 2));
  if (privateProjects <= 0 && (extracting || arrearsSilver > 0)) {
    return {
      blocked: true,
      reasonAr: extracting
        ? `بوابة الاستخلاص مغلقة: اقتطاع ${taxPolicy.percent}٪ من الأجور\nولا مشروع خاص واحد قائم — ابنِ/موّل مشاريع\nأولًا ثم اقتطع من دخل حقيقي.`
        : `بوابة الاستخلاص مغلقة: متأخرات رواتب مجمعة ${formatSilverAr(arrearsSilver)} ولا\nمشروع خاص واحد قائم — سدّد وموّل مشاريع\nقبل أي اقتطاع.`,
    };
  }
  return { blocked: false, reasonAr: 'بوابة الاستخلاص مفتوحة: يوجد قاعدة مشاريع أو لا اقتطاع ولا متأخرات.' };
}

/**
 * Causal policy chain, read from the same functions the engine runs:
 * decision (tax/arrears) -> mood/opinion pressure -> reputation is a
 * drift toward satisfaction+standing (people.ts), never a level gift
 * -> household defection risk (defection.ts assessment).
 */
export interface PolicyChain {
  taxMoodDelta: number;
  defectionRiskHouseholds: number;
  households: number;
  lineAr: string;
}
export function policyChain(state: MeasurementState): PolicyChain {
  const citizenWealth = state.citizens.reduce((a, c) => a + Math.max(0, c.wealth || 0), 0);
  const taxMoodDelta = computeTaxMoodDelta(
    state.taxPolicy, citizenWealth, Math.max(1, state.citizens.length)
  );
  const m = measureKingdom(state);
  const decisionAr =
    state.taxPolicy.mode === 'take' && state.taxPolicy.percent > 0
      ? `اقتطاع ${state.taxPolicy.percent}٪`
      : state.taxPolicy.mode === 'grant' && state.taxPolicy.percent > 0
        ? `منحة أجر ${state.taxPolicy.percent}٪`
        : 'لا اقتطاع ولا منحة أجر';
  return {
    taxMoodDelta,
    defectionRiskHouseholds: m.defectionRiskHouseholds,
    households: m.households,
    lineAr: `سلسلة القرار: ${decisionAr}\nومتأخرات مجمعة ${formatSilverAr(m.arrearsSilver)} ← أثر مزاج ${pointsObjectCountAr(taxMoodDelta)}\n← سمعة ${Math.round(state.reputation)} من 100 تتحرك بالرضا ورأي الناس\nلا بالمستويات ← ${countedVerbAr(m.defectionRiskHouseholds, 'أسرة في خطر', 'أسرتان في خطر', 'أسر في خطر')} انشقاق\n${familiesCountAr(m.defectionRiskHouseholds)} من ${familiesObjectCountAr(m.households)}.`,
  };
}

/**
 * Citizen investment decision — the five real outcomes, in order.
 * Pure: the caller (privateLand generation / advisor outlook) acts.
 *  proceed: reserve intact and financing inside the grant cap/slot
 *  partner: deficit beyond the treasury cap but a rich partner covers it
 *  smaller: a smaller plan fits his own funds + cap
 *  wait:    temporary block (grant slot/cap this month, small reserve gap)
 *  decline: self-contribution below the stake gate, or no path at all
 */
export type CitizenDecisionKind = 'proceed' | 'partner' | 'smaller' | 'wait' | 'decline';
export interface CitizenDecision {
  kind: CitizenDecisionKind;
  reasonAr: string;
}
export function decideCitizenInvestment(input: {
  selfContributionGold: number;
  stakeGateGold: number;
  grantAskGold: number;
  grantCapGold: number;
  grantSlotFree: boolean;
  reserveShortfallGold: number;
  richPartnerCovers: boolean;
  smallerPlanGrantAskGold?: number | null;
}): CitizenDecision {
  const ask = Math.max(0, input.grantAskGold);
  if (input.selfContributionGold < input.stakeGateGold) {
    return { kind: 'decline', reasonAr: `يمتنع: مساهمته ${Math.floor(input.selfContributionGold)} دون بوابة المساهمة الذاتية ${Math.ceil(input.stakeGateGold)} ذهب.` };
  }
  if (input.reserveShortfallGold <= 0 && (ask <= 0 || (input.grantSlotFree && ask <= input.grantCapGold))) {
    return { kind: 'proceed', reasonAr: ask > 0 ? `يمضي: احتياطيه سليم وتمويله ${ask} ذهب داخل سقف الشهر.` : 'يمضي: يموّل مشروعه كاملًا من ماله واحتياطيه سليم.' };
  }
  if (ask > 0 && input.richPartnerCovers) {
    return { kind: 'partner', reasonAr: `يشارك: عجزه ${ask} ذهب فوق سقف الخزينة، ومواطن\nغني يغطيه شراكةً والخزينة تدفع صفرًا.` };
  }
  const smaller = input.smallerPlanGrantAskGold;
  if (typeof smaller === 'number' && smaller >= 0 && smaller < ask &&
      input.reserveShortfallGold <= 0 && input.grantSlotFree && smaller <= input.grantCapGold) {
    return { kind: 'smaller', reasonAr: `يصغّر: مشروع أصغر بعجز ${smaller} ذهب داخل السقف بدل ${ask}.` };
  }
  if (input.reserveShortfallGold > 0 || !input.grantSlotFree || ask > input.grantCapGold) {
    return { kind: 'wait', reasonAr: input.reserveShortfallGold > 0
      ? `ينتظر: احتياطيه ناقص ${Math.ceil(input.reserveShortfallGold)} ذهب — يدّخر ثم\nيعود، لا يُرفض نهائيًا.`
      : `ينتظر: عجزه ${ask} ذهب فوق سقف/خانة منحة هذا\nالشهر — يعاد النظر الشهر القادم.` };
  }
  return { kind: 'decline', reasonAr: 'يمتنع: لا مسار تمويل ولا شريك ولا مشروع أصغر الآن.' };
}

/**
 * Self-purchase teaching (never a ban): buying from your own shop is
 * lawful and full-price; the lesson names where the money actually
 * went (palace fee leaves, owner share stays) so the citizen/king
 * learns instead of being blocked.
 */
export function selfPurchaseLessonAr(input: {
  buyerNameAr: string;
  dueSilver: number;
  palaceFeeSilver: number;
}): string {
  const stays = Math.max(0, input.dueSilver - input.palaceFeeSilver);
  return `${input.buyerNameAr} اشترى من محله بسعر كامل بلا خصم\nقرابة: رسم القصر ${input.palaceFeeSilver} فضة خرج، وحصة المالك\n${stays} فضة بقيت في محفظة أسرته — الشراء\nالذاتي مسموح ويُعلَّم لا يُحظر.`;
}

/**
 * NoorBrain observatory — READ ONLY by construction: mizan detectors
 * + kingdom measurement, deep-frozen input safe, no writer imported.
 */
export function observatorySnapshot(state: GameState): {
  measurement: KingdomMeasurement;
  activeDetectorsAr: string[];
  extraction: ExtractionGate;
  policy: PolicyChain;
} {
  const measurement = measureKingdom(state);
  return {
    measurement,
    // V3.1982: detector detailAr embeds raw theme ids («bakery»);
    // translate at read like the Bourse face, ring stays raw.
    activeDetectorsAr: runMizanDetectors(state.mizanSnapshots ?? [])
      .filter((d) => d.active)
      .map((d) => translateQuotedThemeIds(d.detailAr)),
    extraction: extractionGate(state.taxPolicy, state.arrears, measurement.privateProjects, state.salarySystem?.unpaidSilver ?? 0),
    policy: policyChain(state),
  };
}

/**
 * Save-migration audit: one read over the slices that must survive a
 * save/load round-trip together — material batches, applied market
 * receipts, chain stock vs shop/warehouse capacity, land requests.
 * Reports declared gaps; the hydrate sanitizers remain the writers.
 */
export interface SaveAudit {
  materialBatches: number | null;
  appliedMarketReceipts: number;
  landRequests: number;
  investmentContracts: number;
  gapsAr: string[];
}
export function auditSaveSlices(state: GameState): SaveAudit {
  const gaps: string[] = [];
  const ledger = state.materialLedger;
  const materialBatches = ledger
    ? ledger.batches && typeof ledger.batches === 'object'
      ? Object.keys(ledger.batches).length : null
    : null;
  if (ledger && materialBatches === null) {
    gaps.push('دفتر دفعات الخامات موجود بلا دفعات قابلة للقراءة\n— يُسقَط عند الترحيل ولا يُخترع بديل.');
  }
  if (!Array.isArray(state.appliedMarketReceiptIds)) {
    gaps.push('إيصالات السوق المطبقة غير مقروءة — خطر تنفيذ\nمزدوج عند إعادة المحاولة.');
  }
  if (!Array.isArray(state.landRequests)) gaps.push('طلبات الاستثمار غير مقروءة في الحفظ.');
  return {
    materialBatches,
    appliedMarketReceipts: Array.isArray(state.appliedMarketReceiptIds)
      ? state.appliedMarketReceiptIds.length : 0,
    landRequests: Array.isArray(state.landRequests) ? state.landRequests.length : 0,
    investmentContracts: state.investmentContracts?.length ?? 0,
    gapsAr: gaps,
  };
}

/**
 * Launch manifest + gates. A manifest is only sealed when every gate
 * is green with evidence; an unverified manifest is refused, never
 * stamped (the baseline-work lesson). Public stays owner-gated.
 */
export interface LaunchGate {
  id: string;
  labelAr: string;
  green: boolean;
  evidenceAr: string;
}
export interface LaunchManifest {
  version: string;
  commit: string;
  gates: LaunchGate[];
  sealed: boolean;
  refusalAr: string | null;
}
export function buildLaunchManifest(input: {
  version: string;
  commit: string;
  gates: LaunchGate[];
}): LaunchManifest {
  const red = input.gates.filter((g) => !g.green);
  const sealed = red.length === 0 && input.gates.length > 0 &&
    /^[0-9a-f]{7,40}$/i.test(input.commit) && /^V\d+\.\d+$/.test(input.version);
  return {
    version: input.version,
    commit: input.commit,
    gates: input.gates,
    sealed,
    refusalAr: sealed
      ? null
      : `رفض ختم manifest: ${red.length ? `بوابات حمراء (${red.map((g) => g.id).join('، ')})` : 'نسخة/commit غير صالحين'} — لا إطلاق بلا دليل.`,
  };
}

/**
 * V3.96 — complete save fingerprint. Canonical JSON (sorted keys at
 * every depth, arrays in order) over the WHOLE persisted save —
 * material ledger, kingsCoin, decrees, receipts included — so key
 * order can never fake a difference and no slice can hide from the
 * same-seed rerun/resume proof. `firstSaveDifference` names the first
 * differing path instead of a bare mismatch.
 */
export function canonicalSaveJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalSaveJson).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalSaveJson(v)}`)
    .join(',')}}`;
}

export function saveFingerprint(save: unknown): string {
  const json = canonicalSaveJson(save);
  let hash = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    hash ^= json.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function firstSaveDifference(
  a: unknown, b: unknown, path = '$',
): string | null {
  if (Object.is(a, b)) return null;
  if (typeof a !== typeof b || a === null || b === null
    || typeof a !== 'object') {
    return `${path}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return `${path}: array !== object`;
    if (a.length !== b.length) return `${path}.length: ${a.length} !== ${b.length}`;
    for (let i = 0; i < a.length; i++) {
      const diff = firstSaveDifference(a[i], b[i], `${path}[${i}]`);
      if (diff) return diff;
    }
    return null;
  }
  const keys = [...new Set([
    ...Object.keys(a as object), ...Object.keys(b as object),
  ])].sort();
  for (const key of keys) {
    const diff = firstSaveDifference(
      (a as Record<string, unknown>)[key],
      (b as Record<string, unknown>)[key],
      `${path}.${key}`);
    if (diff) return diff;
  }
  return null;
}
