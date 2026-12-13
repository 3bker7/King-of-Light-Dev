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
  /** 0..1 share of market slots controlled by the crown. */
  monopolyShare: number;
  /**
   * 0..1 Herfindahl-Hirschman concentration of market slots across
   * ALL owners (crown = one owner, each private owner separate):
   * sum of squared owner shares. 1 = a single owner holds every
   * slot (crown OR private monopoly), 1/n = n equal owners,
   * 0 = no market. Optional for legacy evidence; absent falls back
   * to monopolyShare so old callers keep their exact behaviour.
   */
  marketHHI?: number;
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

export type EconomicPathKind = 'sustenance' | 'craft' | 'trade';

export interface KingdomPathEffects {
  /** V3.115 (احمد): equal-strength paths, different in kind — like
   *  swordsman/mage/warrior. Shares sum to 1; each path is strong in
   *  its own domain and pays a bounded cost outside it, so no path
   *  dominates. Derived from real stocks, never a chosen class. */
  pathShares: Record<EconomicPathKind, number>;
  dominantPath: EconomicPathKind;
  taxCompliance: number;
  founderThresholdMultiplier: number;
  migrationPull: number;
  satisfactionPull: number;
  tradeDemandMultiplier: number;
  transitionFriction: number;
  productionMultiplier: (resource: TradedResourceKey) => number;
}

/**
 * Crown share of real market slots, from evidence only.
 * No market at all (0 slots) is NO monopoly evidence -> 0, never a
 * fabricated fallback. A single slot is decisive: crown -> 1,
 * private -> 0. (The old `marketSlots > 1 ? share : 0.3` invented
 * 30% monopoly for kingdoms with no/one market slot.)
 */
export function monopolyShareFromSlots(
  crownMarketSlots: number,
  privateMarketSlots: number
): number {
  const crown = Math.max(0, Math.trunc(Number.isFinite(crownMarketSlots) ? crownMarketSlots : 0));
  const priv = Math.max(0, Math.trunc(Number.isFinite(privateMarketSlots) ? privateMarketSlots : 0));
  const total = crown + priv;
  return total > 0 ? crown / total : 0;
}

/**
 * Real market concentration (HHI) from the owner of each market
 * slot. Crown share alone hides a private monopoly: one citizen
 * owning every shop read as monopolyShare 0. HHI counts him.
 * No slots -> 0 (no market, no evidence), never a fallback.
 */
export function marketHHIFromOwners(
  slotOwners: readonly (string | number)[]
): number {
  if (!slotOwners.length) return 0;
  const counts = new Map<string, number>();
  for (const owner of slotOwners) {
    const key = String(owner);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let hhi = 0;
  for (const count of counts.values()) {
    const share = count / slotOwners.length;
    hhi += share * share;
  }
  return Math.max(0, Math.min(1, hhi));
}

const clamp = (v: number, lo = 0, hi = 100) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** V3.118: institutions form within about a year of consistent
 *  evidence (was ~3.5/mo at 0.09 — after 12 months of opposite
 *  rule kingdoms still read near-identical stocks, measured
 *  overlap 92.86%). Still slow: one decree never flips a kingdom,
 *  reversal takes months, and transition friction remains. */
function moveStock(current: number, target: number, rate = 0.14): number {
  const delta = (clamp(target) - clamp(current)) * rate;
  return round1(clamp(current + Math.max(-5, Math.min(5, delta))));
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
  'fish', 'crops', 'wheat', 'flour', 'bread', 'fruit', 'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb', 'beef', 'water',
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
  // V3.126 institutional-bundle tradeoffs (research R-092/B-088):
  // measured 18mo seed11 path shares all sat near a third
  // (pathSim 89-97%) because every policy raised every stock.
  // Bundles now pay outside their domain: grant rule builds
  // welfare/solidarity and pays openness/enterprise; no-tax
  // builds openness/trade and pays welfare capacity; moderate
  // tax funds administration/craft and pays some openness.
  // Equal strength, different kind — no policy wins everywhere.
  // V3.127: V3.126 bundle (±8..15) was swamped by common
  // evidence raising every stock (exports/private/satisfaction);
  // unit shares stayed 24-45% and no-tax read craft-dominant.
  // Bundle is now material and near zero-sum across domains:
  // each policy wins its field, pays outside it, raw totals stay
  // comparable (equal strength, different kind).
  const bundle = evidence.taxMode === 'grant'
    ? { welfare: 24, openness: -28, enterprise: -22, admin: -4, trust: -10, solidarity: 18, reputation: -12 }
    : evidence.taxMode === 'none'
      ? { welfare: -20, openness: 26, enterprise: -6, admin: -14, trust: 16, solidarity: -14, reputation: 18 }
      : evidence.taxPercent <= 20
        ? { welfare: -8, openness: -14, enterprise: 24, admin: 24, trust: 2, solidarity: -6, reputation: -10 }
        : { welfare: -12, openness: -24, enterprise: -18, admin: 10, trust: -18, solidarity: -10, reputation: -20 };
  const welfareTarget = clamp(24 + evidence.welfareBuildings * 9 + grantStrength * 1.2 + bundle.welfare); // V3.117 decision moves path
  const coercionTarget = clamp(
    8 + taxBurden * 1.35 + evidence.coerciveBuildings * 14 +
    evidence.landRejections * 9 + clamp(evidence.monopolyShare, 0, 1) * 28 +
    (evidence.borderOpen ? 0 : 14)
  );
  // Concentration counts whoever holds the slots (crown share is
  // already inside HHI as one owner); coercion above stays crown-
  // only, because a private monopoly is not state coercion.
  const concentration = Math.max(
    clamp(evidence.monopolyShare, 0, 1),
    clamp(evidence.marketHHI ?? evidence.monopolyShare, 0, 1)
  );
  const monopolyTarget = clamp(8 + concentration * 82 + evidence.landRejections * 5);
  const opennessTarget = clamp((evidence.borderOpen ? 42 : 12) + tradeStrength * 0.48 + bundle.openness);
  const marketTrustTarget = clamp(
    42 + privateStrength * 0.32 + evidence.landApprovals * 7 -
    taxBurden * 0.55 - concentration * 24 - grantStrength * 0.3 -
    Math.min(18, Math.max(0, evidence.arrearsGold) / 25) + bundle.trust
  );
  const adminTarget = clamp(
    34 + Math.min(28, Math.max(0, evidence.taxWithheldGold) / 8) +
    privateStrength * 0.18 - Math.min(20, Math.max(0, evidence.arrearsGold) / 20)
    + bundle.admin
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
    enterprise: moveStock(state.culture.enterprise, clamp(28 + privateStrength * 0.62 + evidence.landApprovals * 8 - evidence.landRejections * 10 + bundle.enterprise)),
    solidarity: moveStock(state.culture.solidarity, clamp(30 + grantStrength * 1.2 + evidence.welfareBuildings * 4 + (evidence.satisfaction - 50) * 0.25 + bundle.solidarity)),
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
    (evidence.satisfaction - 50) * 0.22 - institutions.coercion * 0.18 + bundle.reputation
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

// V3.113 perf: path state is immutable between monthly evolutions;
// cache effects by object identity (production + chain ticks asked
// twice per absence tick). A new state object misses and recomputes.
const pathEffectsCache = new WeakMap<object, KingdomPathEffects>();
let pathEffectsUndefined: KingdomPathEffects | null = null;

export function pathEffects(raw: KingdomPathState | undefined): KingdomPathEffects {
  if (!raw) {
    if (!pathEffectsUndefined) pathEffectsUndefined = computePathEffects(raw);
    return pathEffectsUndefined;
  }
  const hit = pathEffectsCache.get(raw);
  if (hit) return hit;
  const fx = computePathEffects(raw);
  pathEffectsCache.set(raw, fx);
  return fx;
}

const PATH_FAMILY: Record<string, EconomicPathKind> = {
  fish: 'sustenance', crops: 'sustenance', wheat: 'sustenance',
  flour: 'sustenance', bread: 'sustenance', fruit: 'sustenance', dates: 'sustenance', honey: 'sustenance', tea: 'sustenance', wool: 'craft', brick: 'craft', glass: 'craft', coal: 'craft', steel: 'craft', rubber: 'craft', gears: 'craft',
  lamb: 'sustenance', beef: 'sustenance', water: 'sustenance',
  cloth: 'craft', clothes: 'craft', leather: 'craft',
  shoes: 'craft', tools: 'craft', jewelry: 'craft',
  wood: 'trade', stone: 'trade', cotton: 'trade', flax: 'trade',
  hide: 'trade', iron: 'trade', copper: 'trade', oil: 'trade',
  goldOre: 'trade', gem: 'trade',
};

export function rawPathShares(s: KingdomPathState): Record<EconomicPathKind, number> {
  const strongestSpec = Math.max(0, ...Object.values(s.specialization));
  return {
    // Warrior: endurance — welfare, solidarity, low coercion.
    // V3.118 genesis-equal raws (~40 each): earlier coefficients
    // born-converged (sustenance/trade ~41% each, craft 18%) and
    // extractive read trade-dominant at month 6 because coercion
    // never subtracted from trade raw. Coercion/monopoly now tax
    // trade raw directly; enterprise carries craft at genesis.
    sustenance: s.institutions.welfareCapacity * 0.4
      + s.culture.solidarity * 0.25 + (100 - s.institutions.coercion) * 0.2,
    // Mage: value density — specialization depth + enterprise.
    // V3.116 calibration (measured): 0.65/0.35 left craft at 14% at
    // genesis and trade dominant in every pattern (44% flat seed11
    // m1-m18) — convergence, not equal-strength paths. 0.5/0.5 puts
    // typical stocks (spec~30, enterprise~60) level with the other
    // paths (~45 raw each); a pushed craft kingdom still dominates.
    // V3.117: 0.5/0.5 left genesis craft at 18% (enterprise 45,
    // no specialization yet) vs ~41% others — born converged.
    // 0.3/0.75 levels genesis (~25%) while a pushed craft kingdom
    // (spec95/enterprise95) still dominates (~55%).
    craft: strongestSpec * 0.5 + s.culture.enterprise * 0.35 + s.institutions.administrativeCapacity * 0.25,
    // Swordsman: speed/liquidity — openness, trust, reputation.
    trade: s.institutions.openness * 0.35
      + s.institutions.marketTrust * 0.3 + s.externalReputation * 0.2
      - s.institutions.coercion * 0.15 - s.institutions.monopoly * 0.08,
  };
}

export function economicPathShares(
  raw: KingdomPathState | undefined
): Record<EconomicPathKind, number> {
  const s = sanitizeKingdomPathState(raw);
  const rr = rawPathShares(s);
  // A collapsed path reads zero, never negative (coercion tax can
  // drive trade raw below 0; negative shares broke zero-sum).
  const rawShares = {
    sustenance: Math.max(0, rr.sustenance),
    craft: Math.max(0, rr.craft),
    trade: Math.max(0, rr.trade),
  };
  const total = rawShares.sustenance + rawShares.craft + rawShares.trade;
  if (total <= 0) return { sustenance: 1 / 3, craft: 1 / 3, trade: 1 / 3 };
  return {
    sustenance: rawShares.sustenance / total,
    craft: rawShares.craft / total,
    trade: rawShares.trade / total,
  };
}

function computePathEffects(raw: KingdomPathState | undefined): KingdomPathEffects {
  const s = sanitizeKingdomPathState(raw);
  const transitionFriction = Math.min(0.3, s.transitionMonths * 0.05);
  const pathShares = economicPathShares(s);
  const dominantPath = (Object.entries(pathShares)
    .sort((a, b) => b[1] - a[1])[0][0]) as EconomicPathKind;
  // Equal total power: deviation from an even third is the budget.
  const dev = (k: EconomicPathKind) => pathShares[k] - 1 / 3;
  // V3.118 absolute-strength gate on EVERY positive channel (was
  // production only): share normalization hid absolute collapse —
  // extractive month6 read trade 39% like inclusive while its raw
  // stocks were far lower, and earned trade/founder bonuses from
  // relative share alone. Positive deviation now scales by raw
  // strength above 45; costs (negative dev) always apply.
  const raws = rawPathShares(s);
  const gateOf = (k: EconomicPathKind) =>
    Math.max(0, Math.min(1, (Math.max(0, raws[k]) - 45) / 25));
  const devG = (k: EconomicPathKind) => dev(k) > 0 ? dev(k) * gateOf(k) : dev(k);
  return {
    pathShares,
    dominantPath,
    taxCompliance: Math.max(0.45, Math.min(1,
      0.72 + s.taxMorale / 220 + s.institutions.administrativeCapacity / 500 -
      s.institutions.coercion / 450 - transitionFriction * 0.25)),
    // V3.117 (احمد): paths must actually change performance, like
    // swordsman/mage/warrior — equal strength, different kind.
    // Deviation-from-third is a zero-sum budget (deviations sum to
    // 0), so strengthening every channel keeps total power equal:
    // each path wins its domain and pays outside it. V3.115/116
    // coefficients moved production ~2% — kingdoms converged.
    founderThresholdMultiplier: Math.max(0.8, Math.min(1.7,
      1.05 - s.investmentClimate / 260 - s.culture.enterprise / 500 +
      s.institutions.coercion / 360 + s.institutions.monopoly / 420 + transitionFriction
      - devG('trade') * 0.35 - devG('craft') * 0.15 + devG('sustenance') * 0.15)),
    migrationPull: Math.max(-0.7, Math.min(0.9,
      (s.externalReputation - 50) / 110 + (s.institutions.welfareCapacity - 40) / 180 -
      (s.institutions.coercion - 25) / 130
      // V3.118 extractive survival, different in kind not in
      // strength: high obedience under high coercion retains
      // people (exit is controlled) while satisfactionPull below
      // stays deeply negative and enterprise/trust collapse —
      // measured extractive pop fell to 8 survivors, a collapse
      // no ruler path should mean. Retention is not contentment:
      // it buys population at the price of satisfaction, founder
      // threshold and trade demand, so it cannot dominate.
      + Math.max(0, s.culture.obedience - 45) / 160
        * Math.max(0, Math.min(1, (s.institutions.coercion - 40) / 30))
      + devG('sustenance') * 0.7 - devG('trade') * 0.2)),
    satisfactionPull: Math.max(-7, Math.min(7,
      (s.institutions.welfareCapacity - 40) / 14 + (s.culture.solidarity - 45) / 22 -
      (s.institutions.coercion - 25) / 11 - transitionFriction * 8
      + devG('sustenance') * 9 - devG('trade') * 4 + devG('craft') * 2)),
    tradeDemandMultiplier: Math.max(0.65, Math.min(1.4,
      0.79 + s.institutions.openness / 360 + s.externalReputation / 520 -
      s.institutions.monopoly / 650
      + devG('trade') * 0.45 - devG('sustenance') * 0.15)),
    transitionFriction,
    productionMultiplier: (() => {
      const strongest = Math.max(0, ...Object.values(s.specialization));
      return (resource) => {
      const own = s.specialization[resource] ?? 0;
      const focusCost = strongest > own + 35 ? 0.025 : 0;
      const family = PATH_FAMILY[resource];
      // Absolute-strength gate: a collapsed kingdom whose other
      // paths died must not earn a production bonus from relative
      // share alone (extractive sustenance share 51% at raw ~45).
      const rawShares = rawPathShares(s);
      const gate = family
        ? Math.max(0, Math.min(1, (rawShares[family] - 45) / 25)) : 0;
      const familyBonus = family
        ? dev(family) * 0.35 * (dev(family) > 0 ? gate : 1) : 0;
      return Math.max(0.85, Math.min(1.3,
        1 + Math.max(0, own - 25) / 75 * 0.16 - focusCost + familyBonus));
      };
    })(),
  };
}

export function describeKingdomPath(raw: KingdomPathState | undefined): string {
  const s = sanitizeKingdomPathState(raw);
  const top = Object.entries(s.specialization).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0];
  const spec = top && (top[1] ?? 0) >= 35 ? ` التخصص الأقوى ${top[0]} (${Math.round(top[1] ?? 0)}).` : '';
  const fx = pathEffects(s);
  const pathAr = fx.dominantPath === 'sustenance'
    ? 'طريق القوت والثبات: قوي في الغذاء والرعاية وجذب الناس، أبطأ في التجارة'
    : fx.dominantPath === 'craft'
      ? 'طريق الحرفة والقيمة: قوي في الصناعة والتخصص، أضعف في القوت الواسع'
      : 'طريق التجارة والسيولة: قوي في السوق والتأسيس والطلب الخارجي، أضعف في الثبات';
  return `${s.lastReasonAr} ${pathAr} — طرق متكافئة القوة مختلفة النوعية، وقراراتك تنقلك بينها ببطء.${spec} ثقة السوق ${Math.round(s.institutions.marketTrust)}، الرعاية ${Math.round(s.institutions.welfareCapacity)}، الإكراه ${Math.round(s.institutions.coercion)}، أخلاق الضريبة ${Math.round(s.taxMorale)}.`;
}
