import {
  ARREARS_PENALTY_MAX,
  ENTERTAINMENT_MOSQUE_BONUS,
  GROWTH_SATISFACTION_MIN,
  HUNGER_SATISFACTION_CAP,
  LEVEL_1_POPULATION_FLOOR,
  MAX_VISIBLE_CITIZEN_FIGURES,
  POPULATION_CHANGE_STEP,
  SHRINK_SATISFACTION_BELOW,
  THEMES,
  WEIGHT_ENTERTAINMENT,
  WEIGHT_FOOD,
  WEIGHT_HOUSING,
  WEIGHT_WATER,
} from './constants';
import { HUNGER_AVG_SCORE_THRESHOLD } from './needs';
import { citizenOriginCounts } from './citizenOrigin';
import { arrearsSatisfactionPenalty, getHouseCapacity } from './people';
import {
  DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH,
  DEFECTION_RECOVER_SCORE,
  DEFECTION_RISK_SCORE,
  DEFECTION_STAGE_AR,
  DEFECTION_STRONG_RECOVER_SCORE,
} from './defection';
import { needComfortBonus } from './humanNeeds';
import { computeTaxMoodDelta } from './taxPolicy';
import { istisnaOverdue } from './construction';
import { computeStaffing, makeSlotKey } from './production';
import { isTreasuryLedgerEntry, ledgerEntrySilver, ledgerMemoSilver } from './goldLedger';
import {
  formatPopulationCausesAr,
  POPULATION_LEDGER_CAP,
  populationDeltaOf,
} from './family';
import { computeEmploymentCounts } from './workerCounts';
import { MAX_ETERNAL_RECORD_ENTRIES } from './mortality';
import type { Citizen, Cube, GameState, LedgerEntry, ThemeId } from './types';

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
  const entries = all.filter((e) => isTreasuryLedgerEntry(e));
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
  | { kind: 'investment' }
  | { kind: 'gold' };

export interface SatisfactionReason {
  id: 'food' | 'hunger' | 'water' | 'housing' | 'employment' | 'entertainment' | 'arrears';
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
 * V3.277: a fix route must land somewhere that can actually solve
 * the cause. An operating point is standing, non-degraded and its
 * full crew is really seated — the same operating truth as
 * hasRealFoodSource (V3.261). A degraded or unstaffed building is
 * returned separately so the advice can name it stopped instead of
 * presenting a visit to it as the cure.
 */
function operatingCube(
  state: Pick<GameState, 'cubes' | 'citizens' | 'totalMonths'>,
  themes: string[]
): { operating?: Cube; stopped?: Cube } {
  let stopped: Cube | undefined;
  for (const cube of state.cubes) {
    if (cube.owner !== 'player') continue;
    const slots = [
      { slot: 0 as const, themeId: cube.themeId },
      { slot: 1 as const, themeId: cube.secondThemeId },
    ];
    for (const { slot, themeId } of slots) {
      if (!themeId || !themes.includes(themeId)) continue;
      if (cube.degraded) {
        stopped ??= cube;
        continue;
      }
      const crewNeeded = THEMES[themeId]?.workers ?? 0;
      if (crewNeeded <= 0) return { operating: cube, stopped };
      const seated = new Set<number>();
      for (const c of state.citizens ?? []) {
        if (
          c.jobCubeId === cube.id &&
          (c.jobSlot ?? 0) === slot &&
          c.jobThemeId === themeId &&
          Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth) >= 18
        ) seated.add(c.id);
      }
      if (seated.size >= crewNeeded) return { operating: cube, stopped };
      stopped ??= cube;
    }
  }
  return { stopped };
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
    | 'needs' | 'cubes' | 'citizens' | 'totalMonths' | 'arrears'
    | 'population' | 'hungerFlag' | 'constructionIstisna'
  >
): SatisfactionReason[] {
  const reasons: SatisfactionReason[] = [];
  const { needs, cubes } = state;

  // V3.277: route food to an operating point of sale; a stopped one
  // is named stopped with repair advice, never presented as the fix.
  const foodPoint = operatingCube(state, ['shop', 'grand_market', 'bakery']);
  const foodFix: SatisfactionFixTarget = foodPoint.operating
    ? { kind: 'cube', cubeId: foodPoint.operating.id }
    : foodPoint.stopped
      ? { kind: 'cube', cubeId: foodPoint.stopped.id }
      : { kind: 'build', themeId: 'shop' };
  const foodAdvice = !foodPoint.operating && foodPoint.stopped
    ? 'محل الأكل موجود بس واقف ومش شغال — صلّحه وشغّل عماله، أو ابنِ محل أكل أو مخبز جديد.'
    : 'ابنِ محل أكل أو مخبز، وخلي القمح والطحين والخبز متوفرين.';
  reasons.push({
    id: 'food',
    labelAr: 'الأكل',
    score: Math.round(needs.food),
    reasonAr:
      needs.food <= 0
        ? 'مفيش أكل يوصل للناس.'
        : `الأكل واصل ${Math.round(needs.food)} من 100.`,
    adviceAr: foodAdvice,
    fix: foodFix,
  });
  // V3.270: the hunger cap is its own reason. The engine caps
  // satisfaction at HUNGER_SATISFACTION_CAP when hungerFlag is set or
  // the food score is under HUNGER_AVG_SCORE_THRESHOLD
  // (computeNeedsAndSatisfaction) — the food row alone never said so.
  if (
    state.population > 0 &&
    (state.hungerFlag || needs.food < HUNGER_AVG_SCORE_THRESHOLD)
  ) {
    reasons.push({
      id: 'hunger',
      labelAr: 'الجوع',
      score: HUNGER_SATISFACTION_CAP,
      reasonAr: `الجوع قافل الرضا عند ${HUNGER_SATISFACTION_CAP} كحد أقصى لحد ما الأكل يوصل للناس.`,
      adviceAr: foodAdvice,
      fix: foodFix,
    });
  }
  // V3.270: name the real water fault — no well, a stopped well, or
  // an operating well whose stored water does not cover the people
  // are three different problems with three different fixes. A well
  // operates when it stands non-degraded (hasRealWaterSource).
  const wells = cubes.filter(
    (c) =>
      c.owner === 'player' &&
      (c.themeId === 'well' || c.secondThemeId === 'well')
  );
  const operatingWell = wells.find((c) => !c.degraded);
  const waterScore = Math.round(needs.water);
  reasons.push({
    id: 'water',
    labelAr: 'الماء',
    score: waterScore,
    reasonAr:
      wells.length === 0
        ? 'مفيش بئر ماء للناس.'
        : !operatingWell
          ? 'البئر موجود بس واقف ومش شغال.'
          : waterScore <= 0
            ? 'البئر موجود وشغال، بس الماء المخزن مش مكفي الناس.'
            : waterScore < 100
              ? `البئر موجود وشغال، بس الماء واصل ${waterScore} من 100 ومش مكفي كل الناس.`
              : `الماء واصل ${waterScore} من 100.`,
    adviceAr:
      wells.length === 0
        ? 'ابنِ بئر قريب من البيوت، وزوّد الآبار مع زيادة السكان.'
        : !operatingWell
          ? 'صلّح البئر الواقف، أو ابنِ بئر جديد قريب من البيوت.'
          : 'زوّد الآبار مع زيادة السكان عشان الماء المخزن يكفي الناس.',
    fix: operatingWell
      ? { kind: 'cube', cubeId: operatingWell.id }
      : wells.length > 0
        ? { kind: 'cube', cubeId: wells[0].id }
        : { kind: 'build', themeId: 'well' },
  });
  reasons.push({
    id: 'housing',
    labelAr: 'السكن',
    score: Math.round(needs.housing),
    reasonAr: `البيوت تكفي ${Math.round(needs.housing)}% من السكان.`,
    adviceAr: 'ابنِ بيوت جديدة قريبة من الشغل والماء.',
    // V3.277: housing score IS capacity/population, so a shortage is
    // solved by building another house — visiting an existing full
    // house fixes nothing.
    fix: needs.housing < 100
      ? { kind: 'build', themeId: 'house' }
      : placeOrBuild(cubes, ['house'], 'house'),
  });

  const employment = computeEmploymentCounts(
    cubes, state.citizens ?? [], state.totalMonths
  );
  if (employment.workingAge > 0) {
    const employed = employment.registeredWorkingAge;
    const score = Math.round(employment.employmentRate * 100);
    reasons.push({
      id: 'employment',
      labelAr: 'الشغل',
      score,
      reasonAr: `${employed} من ${employment.workingAge} بالغ بيشتغلوا.`,
      adviceAr:
        'افتح مشاريع ومحلات، ووافق على استثمار المواطنين من المستشار.',
      fix: { kind: 'advisor' },
    });
  }

  // V3.273: declare the mosque points for what they are — an
  // existence effect of a standing mosque, not prayer attendance
  // (getEntertainmentBreakdown). No attendance claim is made here.
  const standingMosque = cubes.some(
    (c) =>
      c.owner === 'player' &&
      !c.degraded &&
      (c.themeId === 'mosque' || c.secondThemeId === 'mosque')
  );
  // V3.277: route daily life to a standing venue; a stopped one is
  // named stopped with repair advice, and with none standing the
  // fix builds — a visit to a degraded building solves nothing.
  const venue = operatingCube(state, ['cafe', 'theater', 'restaurant']);
  reasons.push({
    id: 'entertainment',
    labelAr: 'الحياة اليومية',
    score: Math.round(needs.entertainment),
    reasonAr:
      `الحياة اليومية ${Math.round(needs.entertainment)} من 100.` +
      (standingMosque
        ? ` منها +${ENTERTAINMENT_MOSQUE_BONUS} لوجود مسجد قائم، مش لعدد حضور الصلاة.`
        : ''),
    adviceAr: !venue.operating && venue.stopped
      ? 'مكان الحياة اليومية موجود بس واقف ومش شغال — صلّحه وشغّل عماله، أو ابنِ مقهى جديد.'
      : 'المسجد القائم والسوق والمقهى والمسرح وتنوع الأكل يرفعوا رضا الناس.',
    fix: venue.operating
      ? { kind: 'cube', cubeId: venue.operating.id }
      : venue.stopped
        ? { kind: 'cube', cubeId: venue.stopped.id }
        : { kind: 'build', themeId: 'cafe' },
  });

  // V3.277: the arrears deduction is gradual — 8 points per gold
  // owed per citizen, capped at ARREARS_PENALTY_MAX — and overdue
  // istisna feeds the same engine channel (arrearsWithIstisna). The
  // row shows 100 minus that real penalty, never a permanent 0/100.
  const wageArrears = Math.max(0, Math.floor(state.arrears) || 0);
  const istisnaArrears = istisnaOverdue(state.constructionIstisna);
  if (wageArrears > 0 || istisnaArrears > 0) {
    const penalty = arrearsSatisfactionPenalty(
      wageArrears + istisnaArrears, state.population
    );
    const parts: string[] = [];
    if (wageArrears > 0) {
      parts.push(`أجور متأخرة: ${wageArrears} ذهب لسه ما اتدفعتش.`);
    }
    if (istisnaArrears > 0) {
      parts.push(`ومتأخرات استصناع: ${istisnaArrears} ذهب.`);
    }
    parts.push(
      penalty > 0
        ? `المتأخرات بتخصم ${penalty} نقاط من الرضا دلوقتي، وأقصى خصم ${ARREARS_PENALTY_MAX} نقاط.`
        : 'خصمها من الرضا صفر دلوقتي لأنها صغيرة على عدد السكان، وبيكبر كل ما المتأخرات تكبر.'
    );
    reasons.push({
      id: 'arrears',
      labelAr: 'أجور متأخرة',
      score: 100 - penalty,
      reasonAr: parts.join(' '),
      adviceAr: wageArrears > 0
        ? 'ادفع الأجور المتأخرة من سجل الذهب.'
        : 'سدّد متأخرات الاستصناع من البنك عشان الخصم يقف.',
      fix: { kind: 'gold' },
    });
  }

  return reasons.sort((a, b) => a.score - b.score);
}

export interface SatisfactionMigrationView {
  satisfaction: number;
  weakestBasicAr: string;
  weakestBasicScore: number;
  hungerActive: boolean;
  arrearsPenalty: number;
  taxMoodDelta: number;
  comfortBonus: number;
  houseCapacity: number;
  jobSeats: number;
  seatedWorkers: number;
  clinicStanding: boolean;
  defectionAssessed: boolean;
  defectionStageCounts: Record<1 | 2 | 3 | 4, number>;
  recordedDepartures: number;
  linesAr: string[];
}

/**
 * V3.318: one honest satisfaction/migration view. Satisfaction is
 * the engine's weighted needs score, then hunger/weakest-basic caps
 * and the arrears deduction. Daily shrink/growth and monthly
 * household defection are different paths with different clocks;
 * neither is promised from the number currently on screen. The
 * reason buttons below only route the player to the place that can
 * fix a cause — they do not build, pay, staff or reverse migration.
 */
export function satisfactionMigrationView(
  state: Pick<
    GameState,
    | 'satisfaction' | 'needs' | 'cubes' | 'citizens' | 'totalMonths'
    | 'arrears' | 'population' | 'hungerFlag' | 'constructionIstisna'
    | 'citizenWealth' | 'taxPolicy' | 'level' | 'day' | 'defection'
    | 'absenceShieldFloor' | 'absenceShieldUntilDay'
  >
): SatisfactionMigrationView {
  const satisfaction = Math.round(state.satisfaction);
  const employment = computeEmploymentCounts(
    state.cubes, state.citizens ?? [], state.totalMonths
  );
  const basics: Array<{ labelAr: string; score: number }> = [
    { labelAr: 'الأكل', score: Math.round(state.needs.food) },
    { labelAr: 'الماء', score: Math.round(state.needs.water) },
    { labelAr: 'السكن', score: Math.round(state.needs.housing) },
  ];
  if (employment.workingAge > 0) {
    basics.push({
      labelAr: 'الشغل',
      score: Math.round(employment.employmentRate * 100),
    });
  }
  const weakest = basics.reduce((a, b) => (b.score < a.score ? b : a));
  const hungerActive =
    state.population > 0 &&
    (state.hungerFlag || state.needs.food < HUNGER_AVG_SCORE_THRESHOLD);
  const arrearsTotal =
    Math.max(0, Math.floor(state.arrears) || 0) +
    istisnaOverdue(state.constructionIstisna);
  const arrearsPenalty = arrearsSatisfactionPenalty(
    arrearsTotal, state.population
  );
  const taxMoodDelta = computeTaxMoodDelta(
    state.taxPolicy, state.citizenWealth, state.population
  );
  const comfortBonus = needComfortBonus(
    state.citizens ?? [], state.totalMonths
  );
  const houseCapacity = getHouseCapacity(state.cubes);
  const jobSeats = state.cubes.reduce((sum, cube) => {
    if (cube.owner !== 'player') return sum;
    return sum + [cube.themeId, cube.secondThemeId].reduce(
      (a, t) => a + (t ? (THEMES[t]?.workers ?? 0) : 0), 0
    );
  }, 0);
  const clinicStanding = state.cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      (cube.themeId === 'clinic' || cube.secondThemeId === 'clinic')
  );
  const stageCounts: Record<1 | 2 | 3 | 4, number> = {
    1: 0, 2: 0, 3: 0, 4: 0,
  };
  for (const household of Object.values(state.defection?.households ?? {})) {
    const stage = Math.trunc(household?.stage ?? 0);
    if (stage >= 1 && stage <= 4) {
      stageCounts[stage as 1 | 2 | 3 | 4] += 1;
    }
  }
  const defectionAssessed = state.defection !== undefined;
  const recordedDepartures = state.defection?.departures?.length ?? 0;
  const dailyLoss = clinicStanding
    ? Math.floor(POPULATION_CHANGE_STEP / 2)
    : POPULATION_CHANGE_STEP;
  const shieldActive =
    (state.absenceShieldUntilDay ?? 0) >= state.day &&
    typeof state.absenceShieldFloor === 'number';

  const linesAr = [
    `الرضا دلوقتي ${satisfaction} من 100. مكوناته قبل الحدود: أكل ${Math.round(state.needs.food)} بوزن ${Math.round(WEIGHT_FOOD * 100)}٪، وماء ${Math.round(state.needs.water)} بوزن ${Math.round(WEIGHT_WATER * 100)}٪، وسكن ${Math.round(state.needs.housing)} بوزن ${Math.round(WEIGHT_HOUSING * 100)}٪، وحياة يومية ${Math.round(state.needs.entertainment)} بوزن ${Math.round(WEIGHT_ENTERTAINMENT * 100)}٪.`,
    `أضعف أساسي دلوقتي ${weakest.labelAr} (${weakest.score} من 100)، وهو بيحد الرضا؛ الحياة اليومية ما تعوّضش أكل أو ماء أو سكن أو شغل واقع.`,
    hungerActive
      ? `الجوع شغال وبيقفل الرضا عند ${HUNGER_SATISFACTION_CAP} كحد أقصى لحد ما الأكل يوصل للناس.`
      : 'الجوع مش شغال دلوقتي، فمفيش قفل جوع على الرضا.',
    `أثر سياسة الأجور على المزاج ${taxMoodDelta > 0 ? '+' : ''}${taxMoodDelta}، وراحة مشتريات الاحتياجات +${comfortBonus}، وخصم المتأخرات ${arrearsPenalty} نقطة من أقصى ${ARREARS_PENALTY_MAX}. دي حدود وخصومات، فجمع المكونات لوحده مش لازم يساوي الرقم النهائي.`,
    `الهجرة تُحسم نهاية اليوم بعد الأكل والشرب. لو رضا نهاية اليوم أقل من ${SHRINK_SATISFACTION_BELOW} بينقص السكان ${dailyLoss} في اليوم${clinicStanding ? ' لأن فيه عيادة قائمة بتقلل النقص للنص' : ''}${state.level === 1 ? `، ومش بينزلوا بالحكم ده تحت ${LEVEL_1_POPULATION_FLOOR} في المستوى 1` : ''}${shieldActive ? `، ودرع الغياب مانع النزول تحت ${Math.floor(state.absenceShieldFloor ?? 0)} لحد يوم ${state.absenceShieldUntilDay}` : ''}.`,
    `الناس الجداد بييجوا بالحكم اليومي بس لو رضا نهاية اليوم ${GROWTH_SATISFACTION_MIN} أو أكتر، وفيه سعة سكن فاضية، ومكان شغل شاغر؛ وقتها بيزيدوا ${POPULATION_CHANGE_STEP}. دلوقتي سعة البيوت ${houseCapacity} والسكان ${state.population}، وأماكن الشغل ${jobSeats} والمعيّنين فعلًا ${employment.registered}.`,
    defectionAssessed
      ? `انشقاق الأسر الشهري مسجل دلوقتي: ${DEFECTION_STAGE_AR[1]} ${stageCounts[1]}، و${DEFECTION_STAGE_AR[2]} ${stageCounts[2]}، و${DEFECTION_STAGE_AR[3]} ${stageCounts[3]}، و${DEFECTION_STAGE_AR[4]} ${stageCounts[4]}، ورحيل مسجل ${recordedDepartures} أسرة في آخر سجل.`
      : 'انشقاق الأسر الشهري لسه ما اتقيّمش في المملكة دي، فغياب التحذير مش إثبات إن كل أسرة راضية.',
    `كل أسرة بتتقيّم على حياتها هي — أكلها وسكنها وشغلها وفلوسها ورأيها ومرضها — ورضا المملكة جزء صغير بس. لو ولاؤها أقل من ${DEFECTION_RISK_SCORE} بتطلع درجة واحدة في الشهر، ولو ${DEFECTION_RECOVER_SCORE} أو أكتر بتنزل درجة، ولو ${DEFECTION_STRONG_RECOVER_SCORE} أو أكتر بتنزل درجتين. الجاهزة من شهر فات ولسه بتعاني ممكن تخرج كلها، بحد أقصى ${DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH} أسر في الشهر، ودرع الغياب بيجمّد الدرجات والخروج.`,
    'الحل من أزرار الأسباب تحت: الضغطة بتوديك للمبنى أو البناء أو المستشار أو سجل الذهب، لكنها مش بتبني ولا تدفع ولا تشغّل عمال ولا ترجّع اللي مشي. الرضا والهجرة بيتحسنوا لما السبب نفسه يتصلح ويعدي حكم اليوم أو الشهر.',
  ];

  return {
    satisfaction,
    weakestBasicAr: weakest.labelAr,
    weakestBasicScore: weakest.score,
    hungerActive,
    arrearsPenalty,
    taxMoodDelta,
    comfortBonus,
    houseCapacity,
    jobSeats,
    seatedWorkers: employment.registered,
    clinicStanding,
    defectionAssessed,
    defectionStageCounts: stageCounts,
    recordedDepartures,
    linesAr,
  };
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
  const employment = computeEmploymentCounts(
    state.cubes, state.citizens ?? [], state.totalMonths
  ).employmentRate;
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

// ── Stars / trust / influence honesty (V3.319) ─────────────────────
/**
 * One honest view of how the stars are calculated, what trust
 * (reputation) actually does, and what influence means — derived
 * from the same kingdomStars() the panel reads, plus the raw counts
 * behind it. Declared limits, as the engine really is:
 * - The five aspects weigh equally; stars are their average × 5,
 *   rounded to half stars, so an aspect can move while the stars
 *   stay put until the average crosses a half-star step.
 * - The bourse-deal counter is the receipt book sequence: chain and
 *   shop simulation deals mint receipts too, not only the player's
 *   own buy/sell presses, so it can rise without the player trading.
 * - The stars themselves are a displayed rating only: they unlock
 *   nothing, pay nothing, change no price and attract nobody alone.
 *   Reputation is separate and does have effects (household
 *   defection, village joining, visa comparison); a citizen's
 *   influence is his own standing weighting his opinion of the king,
 *   not the kingdom's stars.
 */
export interface StarsTrustInfluenceView {
  stars: number;
  averagePercent: number;
  reputation: number;
  earnedTrustPercent: number;
  arrears: number;
  tradeDeals: number;
  settledContracts: number;
  villagesJoined: number;
  linesAr: string[];
}

export function starsTrustInfluenceView(
  state: GameState
): StarsTrustInfluenceView {
  const { stars, aspects } = kingdomStars(state);
  const average =
    aspects.reduce((s, a) => s + a.value, 0) / aspects.length;
  const tradeDeals = state.bourseReceipts?.seq ?? 0;
  const settledContracts = (state.supplyContracts ?? []).filter(
    (c) => c?.status === 'settled'
  ).length;
  const villagesJoined = state.villagesJoined ?? 0;
  const earnedTrustPercent = Math.round(
    clamp01((state.reputation - 50) / 50) * 100
  );

  const linesAr = [
    `الحساب: خمسة جوانب بوزن متساوٍ — اقتصاد وناس وتأثير في العالم وثقافة وخدمات وثقة — وكل جانب من صفر لمية. النجوم هي متوسطهم مضروب في خمسة ومقرب لأقرب نص نجمة. دلوقتي المتوسط ${Math.round(average * 100)}٪ والنجوم ${stars}، فممكن جانب يتحرك والنجوم تفضل زي ما هي لحد ما المتوسط يعبر خطوة نص نجمة.`,
    'حد كل جانب: الاقتصاد ثروة المواطنين للفرد لحد 60 ذهب مضروبة في جودة التشغيل، والناس نمو السكان فوق عشرة التأسيس لحد مية ساكن مضروب في الرضا، والثقافة خمس خدمات شغالة بطاقمها ومش متدهورة ومسجد التأسيس وحده صفر.',
    `التأثير في العالم: صفقات البورصة نص الجانب لحد 100 صفقة، وعقود التوريد المسوّاة 30٪ لحد 10 عقود، والقرى المنضمة 20٪ لحد 5 قرى. دلوقتي صفقات ${tradeDeals} وعقود مسوّاة ${settledContracts} وقرى ${villagesJoined}. العقد الموعود أو المسلّم أو المخلف صفر، المسوّى بس اللي بيتحسب.`,
    'حد عدّاد الصفقات: هو عدّاد إيصالات البورصة، وصفقات سلاسل الإنتاج والمحلات في المحاكاة بتتسجل فيه كمان، مش صفقات شرائك وبيعك اليدوية بس، فممكن يزيد من غير ما تضغط شراء أو بيع.',
    `الثقة: السمعة دلوقتي ${Math.round(state.reputation)} من 100 وبدايتها 50، والثقة المكتسبة في النجوم هي اللي فوق الخمسين بس (${earnedTrustPercent}٪). المتأخرات ${Math.round(state.arrears)} ذهب بتخصم من الثقة على قد حجمها، وعدم وجود متأخرات وحده ما بيمنحش نقاط.`,
    'السمعة بتتحرك كل يوم ناحية رضا الناس، وببطء أكتر ناحية رأي المواطنين في الملك مرجح بنفوذ كل واحد — طبقته ومنصبه وثروته وعيلته وأحداث حياته المسجلة. نفوذ المواطن ده مكانته هو ووزن رأيه، مش نجوم المملكة.',
    'حد الأثر: النجوم نفسها تقييم معروض بس — ما بتفتحش مبنى ولا بتدي جائزة ولا بتغير سعر ولا بتجذب ناس لوحدها. السمعة منفصلة عنها ولها آثارها: بتأثر في انشقاق الأسر، وانضمام القرى محتاج سمعة 55 على الأقل، وطلبات التأشيرة بتقارن سمعة الجار بسمعتك.',
  ];

  return {
    stars,
    averagePercent: Math.round(average * 100),
    reputation: Math.round(state.reputation),
    earnedTrustPercent,
    arrears: state.arrears,
    tradeDeals,
    settledContracts,
    villagesJoined,
    linesAr,
  };
}

// ── Population registered / visible / transition (V3.330) ─────────
/** Honest month label for a population-ledger entry: daily and
 *  monthly causes are recorded under the month in progress
 *  (nextTotalMonths), so an entry stamped with the current
 *  totalMonths is THIS month — never «الشهر الماضي». */
export function populationLedgerMonthLabelAr(
  entryMonth: number,
  totalMonths: number
): string {
  const entry = Math.trunc(entryMonth);
  const now = Math.trunc(totalMonths);
  if (entry === now) return 'الشهر الحالي';
  if (entry === now - 1) return 'الشهر الماضي';
  return `شهر المملكة ${entry}`;
}

export interface PopulationRegisteredVisibleTransitionView {
  titleAr: string;
  registered: number;
  storedPopulation: number;
  deceasedRetained: number;
  visibleFigureCap: number;
  visibleFigureCeiling: number;
  campResidents: number;
  ledgerMonthsRetained: number;
  latestMonth: number | null;
  latestMonthLabelAr: string | null;
  latestBirths: number;
  latestArrivals: number;
  latestDeaths: number;
  latestEmigrated: number;
  latestNet: number;
  linesAr: string[];
}

/**
 * V3.330: one honest population view — registered, visible and
 * transition exactly as the engine records them. Registered IS the
 * living citizen list (state.population is kept equal to it,
 * V3.243; a stored difference is named, never papered over).
 * Visible is a renderer ceiling, not a second population: street/
 * work figures are capped (MAX_VISIBLE_CITIZEN_FIGURES, the same
 * constant peopleAgents draws with), camp residents get their own
 * figures, and the advisor figure is not a citizen. Transition is
 * the population-cause ledger (births + arrivals - deaths -
 * emigrated = net), retained for the last POPULATION_LEDGER_CAP
 * months; founding citizens are not arrivals. No population rule
 * or number changed.
 */
export function populationRegisteredVisibleTransitionView(
  state: Pick<
    GameState,
    | 'citizens'
    | 'population'
    | 'totalMonths'
    | 'eternalRecord'
    | 'populationLedger'
    | 'camp'
  >
): PopulationRegisteredVisibleTransitionView {
  const citizens = state.citizens ?? [];
  const registered = citizens.length;
  const storedPopulation = state.population;
  const deceasedRetained = state.eternalRecord?.length ?? 0;
  const livingIds = new Set(citizens.map((c) => c.id));
  const campResidents = (state.camp?.residentIds ?? []).filter((id) =>
    livingIds.has(id)
  ).length;
  const visibleFigureCeiling = Math.min(
    MAX_VISIBLE_CITIZEN_FIGURES,
    Math.max(0, Math.min(Math.floor(storedPopulation), registered))
  );
  const ledger = state.populationLedger ?? [];
  const latest = ledger.length > 0 ? ledger[ledger.length - 1] : null;
  const latestNet = latest ? populationDeltaOf(latest) : 0;
  const latestMonthLabelAr = latest
    ? populationLedgerMonthLabelAr(latest.month, state.totalMonths)
    : null;

  const linesAr = [
    storedPopulation === registered
      ? `المسجل: ${registered} مواطن حي في السجل، وعدد السكان المخزن هو نفس الرقم. كل واحد فيهم له بطاقة، وفتح اللوحة دي ما بيخلقش حد ولا بيمشي حد.`
      : `المسجل: ${registered} مواطن حي في السجل، لكن عدد السكان المخزن (${storedPopulation}) مش زيه؛ اللوحة بتعد الأحياء نفسهم والفرق ده مش هنخترع له سبب.`,
    `المتوفون مش داخلين في عدد الأحياء: المحفوظ منهم دلوقتي ${deceasedRetained} قيد في سجل منفصل بيحتفظ بآخر ${MAX_ETERNAL_RECORD_ENTRIES} قيد بس، فهو مش عدد كل من مات من أول المملكة.`,
    registered > visibleFigureCeiling
      ? `الظاهر: أشكال الشارع والشغل مرسومة بسقف ${MAX_VISIBLE_CITIZEN_FIGURES} شكل، وسقفها دلوقتي ${visibleFigureCeiling} من ${registered} مسجل. اللي مش مرسوم مش محذوف: لسه في السجل وبيتحسب في الأكل والشغل والرضا، وممكن الشكل المرسوم نفسه يكون جوه مبنى فمش باين في اللحظة دي.`
      : `الظاهر: أشكال الشارع والشغل مرسومة بسقف ${MAX_VISIBLE_CITIZEN_FIGURES} شكل، وسقفها دلوقتي ${visibleFigureCeiling} وهو كل المسجلين. الشكل المرسوم ممكن يكون جوه مبنى فمش باين في اللحظة دي، وغيابه عن عينك مش حذف من السجل.`,
    campResidents > 0
      ? `سكان مخيم الوصول (${campResidents}) مسجلين أصلًا ولهم أشكالهم في المخيم بره سقف الشارع والشغل، وشكل المستشار اللي بتشوفه مش مواطن ومش داخل في عدد السكان.`
      : 'مفيش سكان مخيم وصول دلوقتي، وشكل المستشار اللي بتشوفه مش مواطن ومش داخل في عدد السكان.',
    latest
      ? `الانتقال: آخر حركة مسجلة في ${latestMonthLabelAr} — ${formatPopulationCausesAr(latest)}. المواليد والوافدون بيزيدوا، والوفيات والمغادرون بينقصوا، والصافي هو الفرق بينهم.`
      : 'الانتقال: لسه مفيش حركة سكان مسجلة في الدفتر، وسكان التأسيس مش وافدين ومش بيتحسبوا حركة.',
    `حد الدفتر: بيحتفظ بآخر ${POPULATION_LEDGER_CAP} شهر حركة بس (المحفوظ دلوقتي ${ledger.length})، والأقدم من كده بيتمسح من الدفتر فمش هنعرضه كأنه معروف.`,
  ];

  return {
    titleAr: 'السكان — مسجل وظاهر وانتقال',
    registered,
    storedPopulation,
    deceasedRetained,
    visibleFigureCap: MAX_VISIBLE_CITIZEN_FIGURES,
    visibleFigureCeiling,
    campResidents,
    ledgerMonthsRetained: ledger.length,
    latestMonth: latest ? latest.month : null,
    latestMonthLabelAr,
    latestBirths: latest?.births ?? 0,
    latestArrivals: latest?.arrivals ?? 0,
    latestDeaths: latest?.deaths ?? 0,
    latestEmigrated: latest?.emigrated ?? 0,
    latestNet,
    linesAr,
  };
}

// ── Civil registry honesty (V3.313) ────────────────────────────────
/** Row status in the registry list: a child or a pensioner without a
 *  seat is NOT «بلا عمل» — unemployment in this engine is a working-
 *  age (18..64) citizen with no real seat. A seated pensioner still
 *  works and reads «يعمل». */
export function citizenRegistryStatusAr(
  citizen: Pick<Citizen, 'id' | 'birthMonth'>,
  registeredIds: ReadonlySet<number>,
  totalMonths: number
): string {
  if (registeredIds.has(citizen.id)) return 'يعمل';
  const age = Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth);
  if (age < 18) return 'طفل';
  if (age >= 65) return 'كبير سن';
  return 'بلا عمل';
}

export interface CivilRegistryView {
  living: number;
  households: number;
  married: number;
  children: number;
  workingAge: number;
  pensioners: number;
  workers: number;
  unemployed: number;
  staleJobRecords: number;
  homeless: number;
  deceasedRetained: number;
  /** V3.350 origin statistics; the three sum exactly to living. */
  originBornHere: number;
  originDocumented: number;
  originEmpire: number;
  linesAr: string[];
}

/**
 * V3.313: one honest civil-registry view — citizen, family and work
 * exactly as the engine records them. The living count IS the
 * citizen list (state.population is kept equal to it, V3.243);
 * family links resolve against the living registry and the eternal
 * record; work means a real currently valid seat, never a stale job
 * record. Limits declared: deceased are a separate retained record
 * (oldest trimmed past the cap), court staff figures may hold no
 * registry record, and this is an in-game record — no national ID
 * or government document exists.
 */
export function civilRegistryView(
  state: Pick<
    GameState,
    'citizens' | 'cubes' | 'totalMonths' | 'eternalRecord' | 'population'
  >
): CivilRegistryView {
  const citizens = state.citizens ?? [];
  const age = (c: Citizen) =>
    Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth);
  const employment = computeEmploymentCounts(
    state.cubes, citizens, state.totalMonths
  );
  const livingIds = new Set(citizens.map((c) => c.id));
  const living = citizens.length;
  const households = new Set(citizens.map((c) => c.householdId)).size;
  const married = citizens.filter(
    (c) => c.spouseId !== null && livingIds.has(c.spouseId)
  ).length;
  const children = citizens.filter((c) => age(c) < 18).length;
  const pensioners = citizens.filter((c) => age(c) >= 65).length;
  const homeless = citizens.filter((c) => c.homeCubeId === null).length;
  const deceasedRetained = state.eternalRecord?.length ?? 0;
  const originCounts = citizenOriginCounts(citizens);
  const linesAr = [
    `السجل فيه ${living} مواطن حي، وكل واحد له اسم وعمر وعيلة وسكن وحالة عمل في بطاقته. عدد السكان اللي فوق هو نفس عدد الأحياء دول، مش رقم لوحده.`,
    `العيلة: ${households} أسرة، ${married} متزوج من شريك حي، و${children} طفل تحت ١٨ سنة. بطاقة المواطن بتوري الزوج أو الزوجة والأب والأم والأولاد بروابط حقيقية، والوالد أو الابن المتوفى بيظهر من سجل المتوفين.`,
    `العمل: ${employment.registered} بيشتغلوا فعلًا في أماكن عمل حقيقية، و${employment.unemployed} عاطل من سن الشغل (١٨ لـ٦٤ سنة) بلا مكان عمل. الأطفال وكبار السن (${pensioners}) مش بيتحسبوا عاطلين، وكبير السن اللي لسه قاعد في مكان عمل بيتحسب بيشتغل.`,
    homeless > 0
      ? `السكن: ${homeless} بلا سكن مسجل، ودول محتاجين بيوت؛ الباقي مسجل لهم سكن في بطاقتهم.`
      : 'السكن: كل الأحياء مسجل لهم سكن في بطاقتهم.',
    `الأصل والجنسية: ${originCounts.bornHere} من مواليد مملكتنا، و${originCounts.documented} وافد بتأشيرة من دولة أم مسجلة باسمها وملكها وإحداثياتها في بطاقته، و${originCounts.empire} من الإمبراطورية (أصلهم الأول مش مسجل عندنا، فمش بننسب لهم دولة من عندنا). التلاتة مجموعهم ${originCounts.total} وهو عدد الأحياء نفسه.`,
    `المتوفون مش في قائمة الأحياء: لهم سجل منفصل فيه ${deceasedRetained} قيد محفوظ دلوقتي، وبيحتفظ بآخر ${MAX_ETERNAL_RECORD_ENTRIES} قيد بس، فالأقدم من كده بيتمسح ومش بيتحسب في الرقم.`,
    'حدود السجل: ده سجل اللعبة للمواطنين، مش بطاقة رقم قومي ولا وثيقة حكومية. وشخصيات طاقم القصر اللي بتشوفها ممكن ما يكونش لها قيد مواطن، فمش داخلة في عدد الأحياء.',
  ];
  if (employment.staleRecords > 0) {
    linesAr.push(
      `فيه ${employment.staleRecords} قيد عمل قديم ما عادش مكان عمل حقيقي، ودول مش بيتحسبوا شغل في السجل.`
    );
  }
  if (state.population !== living) {
    linesAr.push(
      `تنبيه: عدد السكان المخزن (${state.population}) مش زي عدد الأحياء في السجل (${living})، والسجل بيعد الأحياء نفسهم.`
    );
  }
  return {
    living,
    households,
    married,
    children,
    workingAge: employment.workingAge,
    pensioners,
    workers: employment.registered,
    unemployed: employment.unemployed,
    staleJobRecords: employment.staleRecords,
    homeless,
    deceasedRetained,
    originBornHere: originCounts.bornHere,
    originDocumented: originCounts.documented,
    originEmpire: originCounts.empire,
    linesAr,
  };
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
  // Age semantics (citizens.ts): totalMonths - birthMonth IS age in
  // years despite the field name; dividing by 12 made adults children.
  const age = (c: (typeof citizens)[number]) =>
    Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth);
  const employment = computeEmploymentCounts(
    state.cubes, citizens, state.totalMonths
  );
  const workers = employment.registered;
  const unemployed = employment.unemployed;
  const children = citizens.filter((c) => age(c) < 18).length;
  const pensioners = citizens.filter((c) => age(c) >= 65).length;
  const deceased = state.eternalRecord?.length ?? 0;
  const homeless = citizens.filter((c) => c.homeCubeId === null).length;
  const households = new Set(citizens.map((c) => c.householdId)).size;
  // V3.330: married means a LIVING spouse in the registry, exactly
  // as the civil-registry view counts it — a stale spouseId pointing
  // at nobody living must not inflate the dashboard.
  const livingIds = new Set(citizens.map((c) => c.id));
  const married = citizens.filter(
    (c) => c.spouseId !== null && livingIds.has(c.spouseId)
  ).length;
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
      fix: unemployed > 0 ? { kind: 'investment' } : undefined,
    },
    { id: 'children', labelAr: 'الأطفال', value: children },
    { id: 'pensioners', labelAr: 'كبار السن', value: pensioners },
    // V3.330: retained records only (last MAX_ETERNAL_RECORD_ENTRIES),
    // never every death since founding.
    { id: 'deceased', labelAr: 'المتوفون المحفوظون', value: deceased },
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
      adviceAr: sick > 0 ? (firstCube(state.cubes, ['clinic']) ? 'افتح العيادة الموجودة وتابع العلاج.' : 'ابنِ عيادة عشان المرضى يتعالجوا.') : undefined,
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
