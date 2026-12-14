import type { Cube, GameState, LedgerEntry } from './types';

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
  /** Newest first. */
  recent: LedgerEntry[];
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
  let inTotal = 0;
  let outTotal = 0;
  for (const e of entries) {
    if (!e || typeof e.amount !== 'number' || !Number.isFinite(e.amount)) continue;
    if (e.amount > 0) inTotal += e.amount;
    else outTotal += -e.amount;
  }
  return {
    inTotal: Math.round(inTotal * 100) / 100,
    outTotal: Math.round(outTotal * 100) / 100,
    net: Math.round((inTotal - outTotal) * 100) / 100,
    recent: [...entries].reverse().slice(0, recentLimit),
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
        ? 'مفيش مصدر أكل حقيقي يوصل للناس (محل/سوق/مخبز بمخزون).'
        : `الأكل واصل للناس بدرجة ${Math.round(needs.food)} من 100.`,
    adviceAr:
      'ابنِ محلًا يبيع الأكل أو مخبزًا، وخلّي سلسلة القمح والطحين والخبز شغالة عشان الرف ما يفضاش.',
    fix: placeOrBuild(cubes, ['shop', 'grand_market', 'bakery'], 'shop'),
  });
  reasons.push({
    id: 'water',
    labelAr: 'الماء',
    score: Math.round(needs.water),
    reasonAr:
      needs.water <= 0
        ? 'مفيش بئر أو مصدر ماء حقيقي الناس تسحب منه.'
        : `الماء واصل بدرجة ${Math.round(needs.water)} من 100.`,
    adviceAr: 'ابنِ بئرًا قريبًا من البيوت، وزوّد الآبار كل ما السكان يزيدوا.',
    fix: placeOrBuild(cubes, ['well'], 'well'),
  });
  reasons.push({
    id: 'housing',
    labelAr: 'السكن',
    score: Math.round(needs.housing),
    reasonAr: `سعة البيوت تغطي ${Math.round(needs.housing)}% من السكان.`,
    adviceAr: 'ابنِ بيوتًا جديدة قبل ما السكان يزيدوا عن السعة، وقرّبها من الشغل والماء.',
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
      reasonAr: `${employed} من ${adults.length} بالغ عندهم شغل حقيقي.`,
      adviceAr:
        'افتح مشاريع ومحلات تخلق مقاعد شغل، ووافق على طلبات استثمار المواطنين من المستشار.',
      fix: { kind: 'advisor' },
    });
  }

  reasons.push({
    id: 'entertainment',
    labelAr: 'الحياة والترفيه',
    score: Math.round(needs.entertainment),
    reasonAr: `درجة الحياة والترفيه ${Math.round(needs.entertainment)} من 100 (مسجد/سوق/مسرح/مقهى/تنوع أكل).`,
    adviceAr: 'المسجد والسوق والمقهى والمسرح وتنوع الأكل بيرفعوا حياة الناس اليومية.',
    fix: placeOrBuild(cubes, ['cafe', 'theater', 'restaurant', 'mosque'], 'cafe'),
  });

  if (state.arrears > 0) {
    reasons.push({
      id: 'arrears',
      labelAr: 'أجور متأخرة',
      score: 0,
      reasonAr: `فيه أجور متأخرة ${Math.round(state.arrears)} ذهب لم تُدفع للناس.`,
      adviceAr: 'راجع سجل الذهب وادفع المتأخرات؛ الأجر المتأخر بيكسر الرضا والثقة.',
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
  const adults = (state.citizens ?? []).filter((c) => {
    const ageMonths = state.totalMonths - c.birthMonth;
    return ageMonths >= 14 * 12 && ageMonths < 65 * 12;
  });
  const employed = adults.filter(
    (c) => c.jobCubeId !== null || typeof c.employerId === 'number'
  ).length;
  const employment = adults.length > 0 ? employed / adults.length : 0;
  const builtThemes = new Set<string>();
  for (const c of state.cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId) builtThemes.add(c.themeId);
    if (c.secondThemeId) builtThemes.add(c.secondThemeId);
  }
  const serviceThemes = ['mosque', 'clinic', 'cafe', 'theater', 'restaurant', 'grand_market'];
  const services = serviceThemes.filter((t) => builtThemes.has(t)).length;
  const tradeDeals = state.bourseReceipts?.seq ?? 0;
  const contracts = (state.supplyContracts ?? []).length;
  const villages = state.villagesJoined ?? 0;

  const aspects: KingdomStarsAspect[] = [
    {
      id: 'economy',
      labelAr: 'الاقتصاد',
      // Genesis citizen wealth per head is the baseline; impact grows
      // with real wealth in people's hands and people actually working.
      value: clamp01(
        0.6 * clamp01((pop > 0 ? state.citizenWealth / pop : 0) / 60) +
          0.4 * clamp01(employment)
      ),
      detailAr: `ثروة المواطنين ${Math.round(state.citizenWealth)} ذهب، والتشغيل ${Math.round(employment * 100)}%.`,
    },
    {
      id: 'people',
      labelAr: 'الناس',
      value: clamp01(
        0.5 * clamp01((pop - 10) / 90) + 0.5 * clamp01(state.satisfaction / 100)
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
      detailAr: `صفقات بورصة ${tradeDeals}، عقود توريد ${contracts}، قرى انضمت ${villages}.`,
    },
    {
      id: 'culture',
      labelAr: 'الثقافة والخدمات',
      value: clamp01(services / serviceThemes.length),
      detailAr: `${services} من ${serviceThemes.length} خدمات حية (مسجد/عيادة/مقهى/مسرح/مطعم/سوق كبير).`,
    },
    {
      id: 'stability',
      labelAr: 'الثقة والاستقرار',
      // Reputation starts at 50: only trust earned ABOVE genesis counts.
      value: clamp01(
        0.7 * clamp01((state.reputation - 50) / 50) +
          0.3 * (state.arrears > 0 ? 0 : pop > 10 ? 1 : 0)
      ),
      detailAr: `السمعة ${Math.round(state.reputation)}، والمتأخرات ${Math.round(state.arrears)} ذهب.`,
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
    { id: 'total', labelAr: 'إجمالي السكان', value: citizens.length },
    { id: 'workers', labelAr: 'العمال', value: workers },
    {
      id: 'unemployed',
      labelAr: 'العاطلون',
      value: unemployed,
      adviceAr: unemployed > 0 ? 'افتح مشاريع ومحلات تخلق مقاعد شغل، ووافق على استثمار المواطنين.' : undefined,
      fix: unemployed > 0 ? { kind: 'advisor' } : undefined,
    },
    { id: 'children', labelAr: 'الأطفال', value: children },
    { id: 'pensioners', labelAr: 'أصحاب المعاشات (65+)', value: pensioners },
    { id: 'deceased', labelAr: 'المتوفون (السجل الأبدي)', value: deceased },
    {
      id: 'homeless',
      labelAr: 'بلا سكن',
      value: homeless,
      adviceAr: homeless > 0 ? 'ابنِ بيوتًا جديدة؛ السكن أساس الرضا وبقاء الناس.' : undefined,
      fix: homeless > 0 ? placeOrBuild(state.cubes, ['house'], 'house') : undefined,
    },
    { id: 'households', labelAr: 'الأسر', value: households },
    { id: 'married', labelAr: 'المتزوجون', value: married },
    { id: 'singles', labelAr: 'العزّاب (بالغون بلا زواج)', value: singles },
    {
      id: 'sick',
      labelAr: 'المرضى',
      value: sick,
      adviceAr: sick > 0 ? 'العيادة تعالج المرضى قبل ما يتحول المرض لوفيات.' : undefined,
      fix: sick > 0 ? placeOrBuild(state.cubes, ['clinic'], 'clinic') : undefined,
    },
  ];

  const adviceAr =
    homeless > 0
      ? `فيه ${homeless} بلا سكن — البيوت أولوية قبل أي توسع.`
      : unemployed > 0
        ? `فيه ${unemployed} عاطل — مقاعد الشغل هترفع الرضا والاقتصاد معًا.`
        : sick > 0
          ? `فيه ${sick} مريض — تابع العيادة والعلاج.`
          : 'الناس مسكنة وبتشتغل — حافظ على الأكل والماء والسكن مع نمو السكان.';

  return { stats, adviceAr };
}
