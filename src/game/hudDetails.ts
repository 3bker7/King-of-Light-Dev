import { computeStaffing, makeSlotKey } from './production';
import { ledgerEntrySilver, ledgerMemoSilver } from './goldLedger';
import type { Cube, GameState, LedgerEntry, ThemeId } from './types';

/**
 * V3.198 (احمد): HUD details — tapping a header vital opens its real
 * details. Gold -> in/out ledger; satisfaction -> the real reasons,
 * each tappable to fix/guide to the required place with advice;
 * population -> civil registry. Stars = the kingdom's impact on the
 * whole world across all aspects of life; every kingdom starts at
 * 0 stars. Everything here is derived from live state only — no
 * invented numbers.
 */

// ── Gold ledger in/out ──────────────────────────────────────────────
export interface GoldLedgerSummary {
  inTotal: number;
  outTotal: number;
  net: number;
  /** V3.256: exact silver cash totals, folded month checkpoints
   * included so the 80-row cap cannot shrink the totals. */
  inSilver: number;
  outSilver: number;
  netSilver: number;
  /** Newest first, cash movements only. */
  recent: LedgerEntry[];
  /** Newest first, explanatory rows that did not move money. */
  memoRecent: LedgerEntry[];
}

export function goldLedgerSummary(
  ledger: readonly LedgerEntry[] | undefined,
  recentLimit = 30
): GoldLedgerSummary {
  const all = Array.isArray(ledger) ? ledger : [];
  // V3.224 (Instinct playtest): this panel is the TREASURY ledger.
  // Opening endowments for palace/bank/citizens and non-treasury
  // transfers (logged at 0) must not inflate treasury in/out totals.
  const entries = all.filter(
    (e) => e && typeof e.labelAr === 'string' && e.labelAr.includes('خزينة المملكة')
  );
  let inSilver = 0;
  let outSilver = 0;
  for (const e of all) {
    if (e?.kind === 'month_total' && e.monthCheckpoint) {
      inSilver += Math.max(0, e.monthCheckpoint.treasuryInSilver ?? e.monthCheckpoint.inSilver ?? 0);
      outSilver += Math.max(0, e.monthCheckpoint.treasuryOutSilver ?? e.monthCheckpoint.outSilver ?? 0);
    }
  }
  for (const e of entries) {
    const cash = ledgerEntrySilver(e);
    if (cash > 0) inSilver += cash;
    else if (cash < 0) outSilver += -cash;
  }
  const cashEntries = entries.filter(
    (e) => e.kind !== 'month_total' && ledgerMemoSilver(e) === 0
  );
  const memoEntries = all.filter((e) => e && ledgerMemoSilver(e) > 0);
  return {
    inTotal: inSilver / 100,
    outTotal: outSilver / 100,
    net: (inSilver - outSilver) / 100,
    inSilver,
    outSilver,
    netSilver: inSilver - outSilver,
    recent: [...cashEntries].reverse().slice(0, recentLimit),
    memoRecent: [...memoEntries].reverse().slice(0, recentLimit),
  };
}

// ── Satisfaction reasons ────────────────────────────────────────────
export type SatisfactionFixTarget =
  | { kind: 'cube'; cubeId: number }
  | { kind: 'build'; themeId: string }
  | { kind: 'advisor' }
  | { kind: 'gold' };

export interface SatisfactionReason {
  id: 'food' | 'water' | 'housing' | 'employment' | 'entertainment' | 'arrears';
  labelAr: string;
  /** Real 0..100 component score from the engine. */
  score: number;
  reasonAr: string;
  adviceAr: string;
  fix: SatisfactionFixTarget;
}

function firstCube(cubes: readonly Cube[], themes: string[]): Cube | undefined {
  return cubes.find(
    (c) =>
      c.owner === 'player' &&
      (themes.includes(c.themeId ?? '') || themes.includes(c.secondThemeId ?? ''))
  );
}

function placeOrBuild(
  cubes: readonly Cube[],
  themes: string[],
  buildTheme: string
): SatisfactionFixTarget {
  const cube = firstCube(cubes, themes);
  return cube ? { kind: 'cube', cubeId: cube.id } : { kind: 'build', themeId: buildTheme };
}

/**
 * The real reasons behind the satisfaction number, weakest first.
 * Scores are the engine's own needs breakdown (state.needs) plus the
 * real employment share and arrears — the same inputs that cap
 * satisfaction in computeNeedsAndSatisfaction (V3.192).
 */
export function satisfactionReasons(
  state: Pick<
    GameState,
    'needs' | 'cubes' | 'citizens' | 'totalMonths' | 'arrears' | 'population' | 'hungerFlag'
  >
): SatisfactionReason[] {
  const reasons: SatisfactionReason[] = [];
  const { needs, cubes } = state;

  reasons.push({
    id: 'food',
    labelAr: 'الأكل',
    score: Math.round(needs.food),
    reasonAr:
      needs.food <= 0
        ? 'مفيش أكل يوصل للناس.'
        : `الأكل واصل ${Math.round(needs.food)} من 100.`,
    adviceAr:
      'ابنِ محل أكل أو مخبز، وخلي القمح والطحين والخبز متوفرين.',
    fix: placeOrBuild(cubes, ['shop', 'grand_market', 'bakery'], 'shop'),
  });
  reasons.push({
    id: 'water',
    labelAr: 'الماء',
    score: Math.round(needs.water),
    reasonAr:
      needs.water <= 0
        ? 'مفيش بئر ماء للناس.'
        : `الماء واصل ${Math.round(needs.water)} من 100.`,
    adviceAr: 'ابنِ بئر قريب من البيوت، وزوّد الآبار مع زيادة السكان.',
    fix: placeOrBuild(cubes, ['well'], 'well'),
  });
  reasons.push({
    id: 'housing',
    labelAr: 'السكن',
    score: Math.round(needs.housing),
    reasonAr: `البيوت تكفي ${Math.round(needs.housing)}% من السكان.`,
    adviceAr: 'ابنِ بيوت جديدة قريبة من الشغل والماء.',
    fix: placeOrBuild(cubes, ['house'], 'house'),
  });

  const adults = (state.citizens ?? []).filter((c) => {
    const ageMonths = state.totalMonths - c.birthMonth;
    return ageMonths >= 14 * 12 && ageMonths < 65 * 12;
  });
  if (adults.length > 0) {
    const employed = adults.filter(
      (c) => c.jobCubeId !== null || typeof c.employerId === 'number'
    ).length;
    const score = Math.round((employed / adults.length) * 100);
    reasons.push({
      id: 'employment',
      labelAr: 'الشغل',
      score,
      reasonAr: `${employed} من ${adults.length} بالغ بيشتغلوا.`,
      adviceAr:
        'افتح مشاريع ومحلات، ووافق على استثمار المواطنين من المستشار.',
      fix: { kind: 'advisor' },
    });
  }

  reasons.push({
    id: 'entertainment',
    labelAr: 'الحياة اليومية',
    score: Math.round(needs.entertainment),
    reasonAr: `الحياة اليومية ${Math.round(needs.entertainment)} من 100.`,
    adviceAr: 'المسجد والسوق والمقهى والمسرح وتنوع الأكل يرفعوا رضا الناس.',
    fix: placeOrBuild(cubes, ['cafe', 'theater', 'restaurant', 'mosque'], 'cafe'),
  });

  if (state.arrears > 0) {
    reasons.push({
      id: 'arrears',
      labelAr: 'أجور متأخرة',
      score: 0,
      reasonAr: `أجور متأخرة: ${Math.round(state.arrears)} ذهب لسه ما اتدفعتش.`,
      adviceAr: 'ادفع الأجور المتأخرة من سجل الذهب.',
      fix: { kind: 'gold' },
    });
  }

  return reasons.sort((a, b) => a.score - b.score);
}

// ── Kingdom stars: impact on the whole world ────────────────────────
export interface KingdomStarsAspect {
  id: 'economy' | 'people' | 'world' | 'culture' | 'stability';
  labelAr: string;
  /** 0..1 real progress in this aspect of life. */
  value: number;
  detailAr: string;
}

export interface KingdomStars {
  /** 0..5, half-star steps. A fresh kingdom is exactly 0. */
  stars: number;
  aspects: KingdomStarsAspect[];
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

/**
 * Stars = the kingdom's impact on the whole world across all aspects
 * of life (احمد). Every aspect is measured from real state above the
 * genesis baseline, so a brand-new kingdom starts at exactly
 * 0 stars and earns them only by real growth: a living economy,
 * fed/housed/employed people, trade and ties with the world,
 * culture/services, and stability/trust.
 */
export function kingdomStars(state: GameState): KingdomStars {
  const pop = Math.max(0, state.population);
  // ageYears semantics (citizens.ts): totalMonths - birthMonth IS the
  // age in years. The old 14*12..65*12 month window matched nobody.
  const adults = (state.citizens ?? []).filter((c) => {
    const age = state.totalMonths - c.birthMonth;
    return age >= 14 && age < 65;
  });
  const employed = adults.filter(
    (c) => c.jobCubeId !== null || typeof c.employerId === 'number'
  ).length;
  const employment = adults.length > 0 ? employed / adults.length : 0;
  // V3.253 stars without inflation: a service counts only when it
  // actually operates — staffed per the engine's own computeStaffing
  // and not degraded. The founding mosque is a genesis gift and
  // grants no points alone, so earned services are the other five.
  const earnedServiceThemes: ThemeId[] = [
    'clinic', 'cafe', 'theater', 'restaurant', 'grand_market',
  ];
  const staffedSlots = computeStaffing(
    state.cubes, state.population, state.citizens
  ).staffedSlots;
  const operatingServices = new Set<ThemeId>();
  for (const cube of state.cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    const slots = [
      { slot: 0 as const, themeId: cube.themeId },
      { slot: 1 as const, themeId: cube.secondThemeId },
    ];
    for (const s of slots) {
      if (!s.themeId || !earnedServiceThemes.includes(s.themeId)) continue;
      if (staffedSlots.has(makeSlotKey(cube.id, s.slot))) {
        operatingServices.add(s.themeId);
      }
    }
  }
  const services = operatingServices.size;
  const tradeDeals = state.bourseReceipts?.seq ?? 0;
  // Only settled contracts are completed world impact; promised,
  // delivered and breached records grant nothing.
  const contracts = (state.supplyContracts ?? []).filter(
    (c) => c?.status === 'settled'
  ).length;
  const villages = state.villagesJoined ?? 0;
  // Earned trust is reputation above the genesis 50 only. Financial
  // stability (no arrears) grants no points by itself — arrears only
  // deduct from earned trust, proportionally to their size.
  const earnedTrust = clamp01((state.reputation - 50) / 50);
  const arrearsPenalty = state.arrears > 0
    ? clamp01(state.arrears / Math.max(1, pop * 10))
    : 0;

  const aspects: KingdomStarsAspect[] = [
    {
      id: 'economy',
      labelAr: 'الاقتصاد',
      // Wealth in people's hands is the impact; employment is its
      // quality multiplier, so founding jobs alone grant nothing.
      value: clamp01(
        clamp01((pop > 0 ? state.citizenWealth / pop : 0) / 60) *
          (0.6 + 0.4 * clamp01(employment))
      ),
      detailAr: `ثروة المواطنين ${Math.round(state.citizenWealth)} ذهب، والتشغيل ${Math.round(employment * 100)}%.`,
    },
    {
      id: 'people',
      labelAr: 'الناس',
      // Growth beyond the founding ten, weighted by satisfaction:
      // founding population and founding satisfaction grant nothing.
      value: clamp01(
        clamp01((pop - 10) / 90) *
          (0.5 + 0.5 * clamp01(state.satisfaction / 100))
      ),
      detailAr: `السكان ${pop}، والرضا ${Math.round(state.satisfaction)}.`,
    },
    {
      id: 'world',
      labelAr: 'التأثير في العالم',
      value: clamp01(
        0.5 * clamp01(tradeDeals / 100) +
          0.3 * clamp01(contracts / 10) +
          0.2 * clamp01(villages / 5)
      ),
      detailAr: `صفقات بورصة ${tradeDeals}، عقود توريد مسوّاة ${contracts}، قرى انضمت ${villages}.`,
    },
    {
      id: 'culture',
      labelAr: 'الثقافة والخدمات',
      value: clamp01(services / earnedServiceThemes.length),
      detailAr: `${services} من ${earnedServiceThemes.length} خدمات تعمل فعلًا (عيادة/مقهى/مسرح/مطعم/سوق كبير) — المبنى الواقف أو المتدهور لا يُحسب، ومسجد التأسيس لا يمنح نقاطًا وحده.`,
    },
    {
      id: 'stability',
      labelAr: 'الثقة المكتسبة والاستقرار المالي',
      value: clamp01(earnedTrust * (1 - arrearsPenalty)),
      detailAr: `الثقة المكتسبة ${Math.round(earnedTrust * 100)}% من سمعة ${Math.round(state.reputation)} فوق بداية 50. الاستقرار المالي: ${state.arrears > 0 ? `متأخرات ${Math.round(state.arrears)} ذهب تخصم من الثقة` : 'لا متأخرات — ولا تمنح نقاطًا وحدها'}.`,
    },
  ];

  const avg = aspects.reduce((s, a) => s + a.value, 0) / aspects.length;
  const stars = Math.round(avg * 5 * 2) / 2;
  return { stars, aspects };
}

// ── Population dashboard (before civil registry) ────────────────────
export interface PopulationStat {
  id: string;
  labelAr: string;
  value: number;
  adviceAr?: string;
  fix?: SatisfactionFixTarget;
}

export interface PopulationDashboard {
  stats: PopulationStat[];
  adviceAr: string;
}

/**
 * V3.199 (احمد): tapping population opens a dashboard first; the
 * civil registry is a choice inside it. Real counts from the citizen
 * registry: workers, unemployed, children, pensioners, deceased,
 * homeless, households, married, sick — with short advice and a
 * guide to the required place when a stat needs action.
 */
export function populationDashboard(state: GameState): PopulationDashboard {
  const citizens = state.citizens ?? [];
  const age = (c: (typeof citizens)[number]) =>
    Math.floor((Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth)) / 12);
  const workers = citizens.filter(
    (c) => c.jobCubeId !== null || typeof c.employerId === 'number'
  ).length;
  const unemployed = citizens.filter(
    (c) => age(c) >= 18 && age(c) < 65 && c.jobCubeId === null && typeof c.employerId !== 'number'
  ).length;
  const children = citizens.filter((c) => age(c) < 18).length;
  const pensioners = citizens.filter((c) => age(c) >= 65).length;
  const deceased = state.eternalRecord?.length ?? 0;
  const homeless = citizens.filter((c) => c.homeCubeId === null).length;
  const households = new Set(citizens.map((c) => c.householdId)).size;
  const married = citizens.filter((c) => c.spouseId !== null).length;
  const singles = citizens.filter((c) => age(c) >= 18 && c.spouseId === null).length;
  const sick = citizens.filter((c) => c.illness).length;

  const stats: PopulationStat[] = [
    { id: 'total', labelAr: 'كل السكان', value: citizens.length },
    { id: 'workers', labelAr: 'العمال', value: workers },
    {
      id: 'unemployed',
      labelAr: 'العاطلون',
      value: unemployed,
      adviceAr: unemployed > 0 ? 'افتح شغل جديد ووافق على استثمار المواطنين.' : undefined,
      fix: unemployed > 0 ? { kind: 'advisor' } : undefined,
    },
    { id: 'children', labelAr: 'الأطفال', value: children },
    { id: 'pensioners', labelAr: 'كبار السن', value: pensioners },
    { id: 'deceased', labelAr: 'المتوفون', value: deceased },
    {
      id: 'homeless',
      labelAr: 'بلا سكن',
      value: homeless,
      adviceAr: homeless > 0 ? 'ابنِ بيوت جديدة عشان الناس تسكن.' : undefined,
      fix: homeless > 0 ? placeOrBuild(state.cubes, ['house'], 'house') : undefined,
    },
    { id: 'households', labelAr: 'الأسر', value: households },
    { id: 'married', labelAr: 'المتزوجون', value: married },
    { id: 'singles', labelAr: 'عزّاب بالغون', value: singles },
    {
      id: 'sick',
      labelAr: 'المرضى',
      value: sick,
      adviceAr: sick > 0 ? 'العيادة تعالج المرضى بدري.' : undefined,
      fix: sick > 0 ? placeOrBuild(state.cubes, ['clinic'], 'clinic') : undefined,
    },
  ];

  const adviceAr =
    homeless > 0
      ? `فيه ${homeless} بلا سكن — ابنِ بيوت الأول.`
      : unemployed > 0
        ? `فيه ${unemployed} عاطل — افتح شغل جديد.`
        : sick > 0
          ? `فيه ${sick} مريض — تابع العيادة.`
          : 'الناس ساكنة وبتشتغل — حافظ على الأكل والماء والسكن.';

  return { stats, adviceAr };
}
