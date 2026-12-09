/**
 * Kingdom path memory — ذاكرة مسار المملكة (احمد, 2026-12-09).
 *
 * A kingdom is not reset by this month's decree. Investment,
 * grants, taxes, monopoly, coercion, openness and trade leave slow
 * institutional and cultural stocks. The stocks move only a few
 * points per month toward the evidence of that month, so two kings
 * who govern differently diverge, and reversing course takes time.
 *
 * This is deliberately NOT a statistical governor: nothing here
 * reads poverty, class shares or any target ratio. Effects are
 * bounded causal channels (specialized production, tax compliance,
 * founder capital threshold, migration pull, satisfaction pull).
 */
import type {
  KingdomPathState,
  TaxPolicyMode,
  TradedResourceKey,
} from './types';

export interface KingdomPathEvidence {
  taxMode: TaxPolicyMode;
  taxPercent: number;
  grantsPaidGold: number;
  taxWithheldGold: number;
  exportUnits: number;
  importUnits: number;
  privateBusinesses: number;
  privateEmployees: number;
  landApprovals: number;
  landRejections: number;
  /** 0..1 share of a market controlled by crown/monopoly channels. */
  monopolyShare: number;
  /** Resource shares of real production/export capacity, 0..1 each. */
  specialization: Partial<Record<TradedResourceKey, number>>;
  welfareBuildings: number;
  coerciveBuildings: number;
  arrearsGold: number;
  satisfaction: number;
  borderOpen: boolean;
}

export interface KingdomPathDecision {
  month: number;
  kind: string;
  labelAr: string;
  /** Real magnitude: percentage points, gold, buildings, or units. */
  magnitude: number;
}

export interface KingdomPathEffects {
  taxCompliance: number;
  founderThresholdMultiplier: number;
  migrationPull: number;
  satisfactionPull: number;
  tradeDemandMultiplier: number;
  transitionFriction: number;
  productionMultiplier: (resource: TradedResourceKey) => number;
}

const clamp = (v: number, lo = 0, hi = 100) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Slow stock movement: at most ~3.5 points/month toward evidence. */
function moveStock(current: number, target: number, rate = 0.09): number {
  const delta = (clamp(target) - clamp(current)) * rate;
  return round1(clamp(current + Math.max(-3.5, Math.min(3.5, delta))));
}

export function createKingdomPathState(): KingdomPathState {
  return {
    month: 0,
    specialization: {},
    institutions: {
      marketTrust: 50,
      welfareCapacity: 35,
      coercion: 20,
      openness: 50,
      monopoly: 15,
      administrativeCapacity: 40,
    },
    culture: { enterprise: 45, solidarity: 45, obedience: 40 },
    taxMorale: 55,
    investmentClimate: 50,
    externalReputation: 50,
    transitionMonths: 0,
    lastReasonAr: 'مسار المملكة يتشكل من قرارات الملك ونتائجها كل شهر.',
    history: [],
  };
}

const RESOURCE_KEYS: TradedResourceKey[] = [
  'fish', 'crops', 'wheat', 'flour', 'bread', 'fruit', 'lamb', 'beef', 'water',
  'wood', 'stone', 'cotton', 'cloth', 'leather', 'oil', 'goldOre', 'gem',
  'jewelry', 'tools', 'iron', 'copper', 'clothes', 'flax', 'hide', 'shoes',
];

export function sanitizeKingdomPathState(raw: unknown): KingdomPathState {
  const base = createKingdomPathState();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Partial<KingdomPathState>;
  const inst = (o.institutions ?? {}) as Partial<KingdomPathState['institutions']>;
  const culture = (o.culture ?? {}) as Partial<KingdomPathState['culture']>;
  const specialization: KingdomPathState['specialization'] = {};
  if (o.specialization && typeof o.specialization === 'object') {
    for (const key of RESOURCE_KEYS) {
      const v = o.specialization[key];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        specialization[key] = round1(clamp(v));
      }
    }
  }
  const specSum = Object.values(specialization).reduce((a, b) => a + (b ?? 0), 0);
  if (specSum > 150) {
    for (const k of Object.keys(specialization) as TradedResourceKey[]) {
      specialization[k] = round1((specialization[k] ?? 0) * 150 / specSum);
    }
  }
  const history = Array.isArray(o.history)
    ? o.history.slice(-36)
        .filter((h) => h && typeof h === 'object')
        .map((h) => ({
          month: Math.max(0, Math.trunc(Number(h.month) || 0)),
          kind: String(h.kind ?? '').slice(0, 40),
          labelAr: String(h.labelAr ?? '').slice(0, 180),
          reasonAr: String(h.reasonAr ?? '').slice(0, 240),
        }))
        .filter((h) => h.kind && h.labelAr)
        .slice(-36)
    : [];
  return {
    month: Math.min(1200, Math.max(0, Math.trunc(Number(o.month) || 0))),
    specialization,
    institutions: {
      marketTrust: round1(clamp(Number(inst.marketTrust ?? base.institutions.marketTrust))),
      welfareCapacity: round1(clamp(Number(inst.welfareCapacity ?? base.institutions.welfareCapacity))),
      coercion: round1(clamp(Number(inst.coercion ?? base.institutions.coercion))),
      openness: round1(clamp(Number(inst.openness ?? base.institutions.openness))),
      monopoly: round1(clamp(Number(inst.monopoly ?? base.institutions.monopoly))),
      administrativeCapacity: round1(clamp(Number(inst.administrativeCapacity ?? base.institutions.administrativeCapacity))),
    },
    culture: {
      enterprise: round1(clamp(Number(culture.enterprise ?? base.culture.enterprise))),
      solidarity: round1(clamp(Number(culture.solidarity ?? base.culture.solidarity))),
      obedience: round1(clamp(Number(culture.obedience ?? base.culture.obedience))),
    },
    taxMorale: round1(clamp(Number(o.taxMorale ?? base.taxMorale))),
    investmentClimate: round1(clamp(Number(o.investmentClimate ?? base.investmentClimate))),
    externalReputation: round1(clamp(Number(o.externalReputation ?? base.externalReputation))),
    transitionMonths: Math.max(0, Math.min(12, Math.trunc(Number(o.transitionMonths) || 0))),
    lastReasonAr: typeof o.lastReasonAr === 'string' && o.lastReasonAr
      ? o.lastReasonAr.slice(0, 240)
      : base.lastReasonAr,
    history,
  };
}

function decisionReason(d: KingdomPathDecision): string {
  switch (d.kind) {
    case 'tax_raised':
      return `قرار ضريبي أثقل: ${d.labelAr}. أثره يتراكم في أخلاق الضريبة وثقة السوق، ولا يختفي بتغيير واحد.`;
    case 'tax_eased':
    case 'grant_policy':
      return `قرار داعم للشعب: ${d.labelAr}. أثره يتراكم في التضامن والثقة إذا استمر ودُفع فعلًا.`;
    case 'land_approved':
      return `فتح باب مشروع خاص: ${d.labelAr}. خبرة التأسيس والمهارات تتراكم مع استمرار المشروع.`;
    case 'land_rejected':
      return `إغلاق باب مشروع خاص: ${d.labelAr}. تكرار الرفض يضعف روح المبادرة وثقة المستثمرين.`;
    case 'border_closed':
      return 'إغلاق الحدود يضعف الانفتاح والسمعة الخارجية تدريجيًا، وإعادة فتحها لا تمحو الأثر فورًا.';
    case 'border_opened':
      return 'فتح الحدود يقوي الانفتاح والتجارة تدريجيًا إذا استمرت الحركة الحقيقية.';
    case 'investment_building':
      return `استثمار إنتاجي: ${d.labelAr}. التخصص والمهارة يتراكمان مع التشغيل والتصدير، لا بمجرد البناء.`;
    case 'welfare_building':
      return `استثمار رعائي: ${d.labelAr}. قدرة الرعاية تتراكم مع التشغيل والتمويل المستمر.`;
    case 'wage_floor_raised':
      return `رفع الحد الأدنى للأجر: ${d.labelAr}. أثره يظهر في الدخل والطلب وتكلفة التشغيل مع الوقت.`;
    case 'trade':
      return `حركة تجارية حقيقية: ${d.labelAr}. تكرارها يبني سمعة وطلبًا خارجيًا.`;
    default:
      return `قرار ملكي: ${d.labelAr}. أثره يدخل ذاكرة مسار المملكة ويتراكم مع النتائج.`;
  }
}

/**
 * Record one important player decision immediately. The stock nudge
 * is tiny; the durable change comes from monthly evidence. A sharp
 * policy reversal starts transition friction (uncertainty), it does
 * not erase the accumulated stocks.
 */
export function recordKingdomPathDecision(
  raw: KingdomPathState | undefined,
  decision: KingdomPathDecision
): KingdomPathState {
  const state = sanitizeKingdomPathState(raw);
  const month = Math.max(0, Math.trunc(decision.month || 0));
  const labelAr = String(decision.labelAr ?? '').slice(0, 180);
  if (!labelAr) return state;
  if (state.history.some((h) => h.month === month && h.kind === decision.kind && (decision.kind === 'trade' || h.labelAr === labelAr))) {
    return state;
  }
  const magnitude = Math.max(0, Math.min(100, Math.abs(Number(decision.magnitude) || 0)));
  const sharp = magnitude >= 20 && ['tax_raised','tax_eased','grant_policy','border_closed','border_opened','wage_floor_raised'].includes(decision.kind);
  const reasonAr = decisionReason(decision);
  return {
    ...state,
    transitionMonths: sharp
      ? Math.max(state.transitionMonths, Math.min(6, Math.ceil(magnitude / 15)))
      : state.transitionMonths,
    lastReasonAr: reasonAr,
    history: [...state.history, { month, kind: decision.kind, labelAr, reasonAr }].slice(-36),
  };
}

export function evolveKingdomPathMonth(
  raw: KingdomPathState | undefined,
  evidence: KingdomPathEvidence,
  month: number
): KingdomPathState {
  const state = sanitizeKingdomPathState(raw);
  const m = Math.max(0, Math.trunc(month || 0));
  if (m <= state.month && state.month > 0) return state;

  const taxBurden = evidence.taxMode === 'take' ? clamp(evidence.taxPercent, 0, 50) : 0;
  const grantStrength = evidence.taxMode === 'grant'
    ? clamp(evidence.taxPercent, 0, 50) + Math.min(25, Math.max(0, evidence.grantsPaidGold) / 4)
    : Math.min(20, Math.max(0, evidence.grantsPaidGold) / 5);
  const tradeVolume = Math.max(0, evidence.exportUnits) + Math.max(0, evidence.importUnits);
  const tradeStrength = Math.min(100, tradeVolume / 30);
  const privateStrength = Math.min(100, evidence.privateBusinesses * 9 + evidence.privateEmployees * 2.2);
  const welfareTarget = clamp(18 + evidence.welfareBuildings * 9 + grantStrength * 0.55);
  const coercionTarget = clamp(
    8 + taxBurden * 1.35 + evidence.coerciveBuildings * 14 +
    evidence.landRejections * 9 + clamp(evidence.monopolyShare, 0, 1) * 28 +
    (evidence.borderOpen ? 0 : 14)
  );
  const monopolyTarget = clamp(8 + clamp(evidence.monopolyShare, 0, 1) * 82 + evidence.landRejections * 5);
  const opennessTarget = clamp((evidence.borderOpen ? 42 : 12) + tradeStrength * 0.48);
  const marketTrustTarget = clamp(
    42 + privateStrength * 0.32 + evidence.landApprovals * 7 -
    taxBurden * 0.55 - clamp(evidence.monopolyShare, 0, 1) * 24 -
    Math.min(18, Math.max(0, evidence.arrearsGold) / 25)
  );
  const adminTarget = clamp(
    34 + Math.min(28, Math.max(0, evidence.taxWithheldGold) / 8) +
    privateStrength * 0.18 - Math.min(20, Math.max(0, evidence.arrearsGold) / 20)
  );

  const institutions = {
    marketTrust: moveStock(state.institutions.marketTrust, marketTrustTarget),
    welfareCapacity: moveStock(state.institutions.welfareCapacity, welfareTarget),
    coercion: moveStock(state.institutions.coercion, coercionTarget),
    openness: moveStock(state.institutions.openness, opennessTarget),
    monopoly: moveStock(state.institutions.monopoly, monopolyTarget),
    administrativeCapacity: moveStock(state.institutions.administrativeCapacity, adminTarget),
  };
  const culture = {
    enterprise: moveStock(state.culture.enterprise, clamp(28 + privateStrength * 0.62 + evidence.landApprovals * 8 - evidence.landRejections * 10)),
    solidarity: moveStock(state.culture.solidarity, clamp(30 + grantStrength * 0.8 + evidence.welfareBuildings * 4 + (evidence.satisfaction - 50) * 0.25)),
    obedience: moveStock(state.culture.obedience, clamp(24 + institutions.coercion * 0.72 - grantStrength * 0.18)),
  };
  const taxMorale = moveStock(state.taxMorale, clamp(
    58 + institutions.marketTrust * 0.28 + culture.solidarity * 0.18 -
    taxBurden * 0.85 - institutions.coercion * 0.28 - institutions.monopoly * 0.16
  ));
  const investmentClimate = moveStock(state.investmentClimate, clamp(
    24 + institutions.marketTrust * 0.42 + culture.enterprise * 0.28 +
    institutions.openness * 0.18 - institutions.coercion * 0.3 -
    institutions.monopoly * 0.22 - state.transitionMonths * 3
  ));
  const externalReputation = moveStock(state.externalReputation, clamp(
    34 + institutions.openness * 0.42 + tradeStrength * 0.3 +
    (evidence.satisfaction - 50) * 0.22 - institutions.coercion * 0.18
  ));

  const specialization: KingdomPathState['specialization'] = {};
  for (const key of RESOURCE_KEYS) {
    const share = clamp(evidence.specialization[key] ?? 0, 0, 1);
    const target = share > 0 ? clamp(12 + share * 105) : 0;
    const next = moveStock(state.specialization[key] ?? 0, target, share > 0 ? 0.1 : 0.045);
    if (next >= 1) specialization[key] = next;
  }

  const dominant =
    institutions.coercion >= 55 ? 'مسار استخراجي يتراكم: الإكراه والاحتكار يضعفان الثقة والتهرب يزيد.'
    : institutions.welfareCapacity >= 60 ? 'مسار رعائي يتراكم: قدرة الرعاية والتضامن تقويان مع استمرار الدعم.'
    : Math.max(0, ...Object.values(specialization)) >= 55 ? 'تخصص إنتاجي يتراكم: خبرة المورد وطلب الخارج يقويان مع التشغيل والتصدير.'
    : institutions.marketTrust >= 60 ? 'مسار شامل يتراكم: ثقة السوق وروح المبادرة تقويان مع فتح الفرص.'
    : 'مسار المملكة ما زال يتشكل من قرارات الملك ونتائجها الشهرية.';

  return {
    month: m,
    specialization,
    institutions,
    culture,
    taxMorale,
    investmentClimate,
    externalReputation,
    transitionMonths: Math.max(0, state.transitionMonths - 1),
    lastReasonAr: dominant,
    history: state.history,
  };
}

export function pathEffects(raw: KingdomPathState | undefined): KingdomPathEffects {
  const s = sanitizeKingdomPathState(raw);
  const transitionFriction = Math.min(0.3, s.transitionMonths * 0.05);
  return {
    taxCompliance: Math.max(0.45, Math.min(1,
      0.72 + s.taxMorale / 220 + s.institutions.administrativeCapacity / 500 -
      s.institutions.coercion / 450 - transitionFriction * 0.25)),
    founderThresholdMultiplier: Math.max(0.85, Math.min(1.6,
      1.05 - s.investmentClimate / 260 - s.culture.enterprise / 500 +
      s.institutions.coercion / 360 + s.institutions.monopoly / 420 + transitionFriction)),
    migrationPull: Math.max(-0.6, Math.min(0.8,
      (s.externalReputation - 50) / 110 + (s.institutions.welfareCapacity - 40) / 180 -
      (s.institutions.coercion - 25) / 130)),
    satisfactionPull: Math.max(-6, Math.min(6,
      (s.institutions.welfareCapacity - 40) / 14 + (s.culture.solidarity - 45) / 22 -
      (s.institutions.coercion - 25) / 11 - transitionFriction * 8)),
    tradeDemandMultiplier: Math.max(0.72, Math.min(1.28,
      0.79 + s.institutions.openness / 360 + s.externalReputation / 520 -
      s.institutions.monopoly / 650)),
    transitionFriction,
    productionMultiplier: (() => {
      const strongest = Math.max(0, ...Object.values(s.specialization));
      return (resource) => {
      const own = s.specialization[resource] ?? 0;
      const focusCost = strongest > own + 35 ? 0.025 : 0;
      return Math.max(0.97, Math.min(1.16, 1 + Math.max(0, own - 25) / 75 * 0.16 - focusCost));
      };
    })(),
  };
}

export function describeKingdomPath(raw: KingdomPathState | undefined): string {
  const s = sanitizeKingdomPathState(raw);
  const top = Object.entries(s.specialization).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
  const spec = top && (top[1] ?? 0) >= 35 ? ` التخصص الأقوى ${top[0]} (${Math.round(top[1] ?? 0)}).` : '';
  return `${s.lastReasonAr}${spec} ثقة السوق ${Math.round(s.institutions.marketTrust)}، الرعاية ${Math.round(s.institutions.welfareCapacity)}، الإكراه ${Math.round(s.institutions.coercion)}، أخلاق الضريبة ${Math.round(s.taxMorale)}.`;
}
