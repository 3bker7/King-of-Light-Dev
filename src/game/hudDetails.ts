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
import { HUNGER_AVG_SCORE_THRESHOLD, staffedShelfFood, citizenHealthScore } from './needs';
import {
  adultsCountAr, adultsObjectCountAr, bachelorsCountAr, childrenCountAr, citizensCountAr, citizensObjectCountAr,
  contractsCountAr, countedVerbAr, dealsCountAr,
  deceasedCountAr, familiesAtCountAr, familiesCountAr, figuresCountAr, forThemAr,
  livingCitizensCountAr, marriedCountAr, monthsCountAr, patientsCountAr,
  recordsCountAr,
  registeredFromCountAr, retainedRecordsCountAr, staleRecordsCountAr,
  pointsCountAr, pointsObjectCountAr, seatsCountAr, servicesCountAr, servicesObjectCountAr, unemployedCountAr,
  villagesCountAr, visaArrivalsCountAr,
  paidVerbAr, staleNotCountedAr, theirFiguresAr, theirOriginAr, theirRegistrationAr, theirWorkAr, theyNeedHomesAr, workersCountAr, workersObjectCountAr, workingVerbAr,
} from './countNounAr';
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
import { citizenWealthSilver, formatGoldAmountAr, formatSilverAr } from './silver';
import {
  formatPopulationCausesAr,
  POPULATION_LEDGER_CAP,
  populationDeltaOf,
} from './family';
import { computeEmploymentCounts, workingCitizenIds } from './workerCounts';
import { MAX_ETERNAL_RECORD_ENTRIES } from './mortality';
import { citizenHousingLabelAr } from './houses';
import { CLINIC_PATIENTS_PER_MONTH } from './health';
import { marriageFormationView } from './marriageOffice';
import { playerLevelFromState } from './personalGoals';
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

/**
 * V3.678: working-age citizens in a working seat only (V3.611) —
 * a registered seat in a degraded stopped workplace works nothing
 * and is paid no wage, so the satisfaction «الشغل» score/reason
 * and the migration basics never claim its holder as working.
 */
function workingAgeWorkingCount(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths: number
): number {
  const workingIds = workingCitizenIds(cubes, citizens, totalMonths);
  let count = 0;
  for (const citizen of citizens) {
    const age = Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth);
    if (age >= 18 && age < 65 && workingIds.has(citizen.id)) count += 1;
  }
  return count;
}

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
  | { kind: 'gold' }
  | { kind: 'bank' }
  | { kind: 'goals' }
  | { kind: 'office'; tab: string };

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
  // V3.653: crew reads registered seats only — a phantom-employer
  // record on a crown shop, a null-slot record, or the private
  // owner seated in his own second slot is not an operating crew
  // (registered-seat law, V3.611), so the route names it stopped.
  const employment = computeEmploymentCounts(
    state.cubes, state.citizens ?? [], state.totalMonths
  );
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
      const seated =
        employment.bySlot.get(makeSlotKey(cube.id, slot))?.length ?? 0;
      if (seated >= crewNeeded) return { operating: cube, stopped };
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
    | 'population' | 'hungerFlag' | 'constructionIstisna' | 'personalGoal'
  > & { chains?: GameState['chains']; level?: number }
): SatisfactionReason[] {
  const reasons: SatisfactionReason[] = [];
  const { needs, cubes } = state;

  // V3.277: route food to an operating point of sale; a stopped one
  // is named stopped with repair advice, never presented as the fix.
  const foodPoint = operatingCube(state, ['shop', 'grand_market', 'bakery']);
  // V3.1410: operatingCube returns a crewless food point and a
  // maintenance-stopped one alike as `stopped`, so a shop with
  // no worker got repair words and build-another advice. The
  // advisor names the crewless shop itself (V3.1309) and opens
  // the stopped one when maintenance is named (V3.1408) — this
  // reason now reads the same truth, degraded first either
  // order, either half, each place by its own name.
  // V3.1414: a grand market with part of its crew seated and
  // paid (V3.422) is not «بلا عامل» — count the short crew from
  // the same staffing truth the advisor reads, and a fully
  // staffed point is working even before seat records catch up.
  const foodStaffing = computeStaffing(
    cubes as Cube[], state.population, state.citizens ?? []);
  // A partial citizen list leaves the rest of the population as
  // an unnamed pool computeStaffing seats anywhere — only a
  // complete list proves who is actually seated at this point.
  const completeCitizens =
    (state.citizens?.length ?? 0) >= state.population;
  const staffedFoodPoint = ((): { cubeId: number; nameAr: string } | null => {
    const names: Record<string, string> = {
      shop: 'المحل', grand_market: 'السوق الكبير', bakery: 'المخبز',
    };
    for (const c of cubes) {
      if (c.owner !== 'player' || c.degraded) continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? c.themeId : c.secondThemeId;
        if (!themeId || !(themeId in names)) continue;
        if (completeCitizens &&
            foodStaffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
          return { cubeId: c.id, nameAr: names[themeId] };
        }
      }
    }
    return null;
  })();
  const idleFoodPoint = ((): {
    cubeId: number; nameAr: string; degraded: boolean;
    partialCrew: number; neededCrew: number;
  } | null => {
    if (foodPoint.operating || staffedFoodPoint) return null;
    const names: Record<string, string> = {
      shop: 'المحل', grand_market: 'السوق الكبير', bakery: 'المخبز',
    };
    let crewless: {
      cubeId: number; nameAr: string;
      partialCrew: number; neededCrew: number;
    } | null = null;
    for (const c of cubes) {
      if (c.owner !== 'player') continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? c.themeId : c.secondThemeId;
        if (!themeId || !(themeId in names)) continue;
        if (c.degraded) {
          return {
            cubeId: c.id, nameAr: names[themeId], degraded: true,
            partialCrew: 0, neededCrew: 0,
          };
        }
        crewless ??= {
          cubeId: c.id, nameAr: names[themeId],
          partialCrew: completeCitizens
            ? foodStaffing.partialSlots?.get(
                makeSlotKey(c.id, slot)) ?? 0
            : 0,
          neededCrew: THEMES[themeId]?.workers ?? 0,
        };
      }
    }
    return crewless ? { ...crewless, degraded: false } : null;
  })();
  const foodFix: SatisfactionFixTarget = foodPoint.operating
    ? { kind: 'cube', cubeId: foodPoint.operating.id }
    : staffedFoodPoint
      ? { kind: 'cube', cubeId: staffedFoodPoint.cubeId }
      : idleFoodPoint
        ? { kind: 'cube', cubeId: idleFoodPoint.cubeId }
        : { kind: 'build', themeId: 'shop' };
  // V3.1367: a staffed food point with an empty shelf sells
  // nobody (advisor law V3.1327) — name the empty shelf and
  // fill it instead of advising another shop. Absent shelf
  // data keeps the old reading.
  const emptyShelf = (!!foodPoint.operating || !!staffedFoodPoint) &&
    needs.food < 100 &&
    !!state.chains?.stores && staffedShelfFood(state) <= 0;
  const foodAdvice = idleFoodPoint
    ? idleFoodPoint.degraded
      ? `${idleFoodPoint.nameAr} واقف صيانة — ادفعها عشان يبيع.`
      : idleFoodPoint.partialCrew > 0
        ? `${idleFoodPoint.nameAr} طاقمه ناقص: ${workersCountAr(idleFoodPoint.partialCrew)} من ${workersObjectCountAr(idleFoodPoint.neededCrew)}.\nزوّد عاملًا.`
        : `${idleFoodPoint.nameAr} بلا عامل — افتحه وشوف مين يشتغل.`
    : emptyShelf
      ? 'محل الأكل شغال بس رفه فاضي — املأه بالأكل.'
      : staffedFoodPoint
        ? `${staffedFoodPoint.nameAr} شغال — افتحه وشوف مخزونه.`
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
      reasonAr: `الجوع قافل الرضا عند ${HUNGER_SATISFACTION_CAP} من 100 كحد أقصى لحد ما\nالأكل يوصل للناس.`,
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
  // V3.1396: a maintenance-stopped well beside a working one
  // draws again once its maintenance is paid — the advisor
  // (V3.1304/V3.1391) opens it first instead of adding wells,
  // so this reason names it the same way while water is short.
  const stoppedWell = waterScore < 100
    ? wells.find((c) => c.degraded)
    : undefined;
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
              ? `البئر موجود وشغال، بس الماء واصل ${waterScore} من 100\nومش مكفي كل الناس.`
              : `الماء واصل ${waterScore} من 100.`,
    adviceAr:
      wells.length === 0
        ? 'ابنِ بئر قريب من البيوت، وزوّد الآبار مع زيادة السكان.'
        : !operatingWell
          // V3.1411: the only well stopped for maintenance is
          // opened and paid, not replaced — same cure this
          // reason names beside a working well (V3.1396) and
          // the advisor's own step (V3.1298/V3.1304).
          ? 'البئر واقف صيانة — ادفعها عشان الماء يوصل.'
          : stoppedWell
            ? 'فيه بئر واقف صيانة — ادفعها عشان الماء يوصل.'
            : 'زوّد الآبار مع زيادة السكان عشان الماء المخزن يكفي الناس.',
    fix: stoppedWell && operatingWell
      ? { kind: 'cube', cubeId: stoppedWell.id }
      : operatingWell
        ? { kind: 'cube', cubeId: operatingWell.id }
        : wells.length > 0
          ? { kind: 'cube', cubeId: wells[0].id }
          : { kind: 'build', themeId: 'well' },
  });
  // V3.1365: a maintenance-stopped house houses nobody until its
  // maintenance is paid, then it houses again — the advisor
  // (V3.1301) and population panel (V3.1363) open it first instead
  // of building another, so this reason names it the same way.
  const stoppedHouse = needs.housing < 100
    ? cubes.find(
        (c) =>
          c.owner === 'player' &&
          c.degraded &&
          (c.themeId === 'house' || c.secondThemeId === 'house')
      )
    : undefined;
  reasons.push({
    id: 'housing',
    labelAr: 'السكن',
    score: Math.round(needs.housing),
    reasonAr: `البيوت تكفي ${Math.round(needs.housing)}% من السكان.`,
    adviceAr: stoppedHouse
      ? 'فيه بيت واقف صيانة — ادفعها عشان الناس تسكن.'
      : 'ابنِ بيوت جديدة قريبة من الشغل والماء.',
    // V3.277: housing score IS capacity/population, so a shortage is
    // solved by building another house — visiting an existing full
    // house fixes nothing. A stopped house is the exception: paying
    // its maintenance restores its capacity (V3.1365).
    fix: stoppedHouse
      ? { kind: 'cube', cubeId: stoppedHouse.id }
      : needs.housing < 100
        ? { kind: 'build', themeId: 'house' }
        : placeOrBuild(cubes, ['house'], 'house'),
  });

  // V3.2963 (Instinct live): satisfaction face carries health —
  // 46 patients of 50 read as no health component at all.
  {
    const citizens = state.citizens ?? [];
    const sick = citizens.filter((c) => c.illness).length;
    const score = citizens.length > 0
      ? Math.round(citizens.reduce(
          (sum, c) => sum + citizenHealthScore(c as never), 0) /
          citizens.length)
      : 100;
    reasons.push({
      id: 'health',
      labelAr: 'الصحة',
      score,
      reasonAr: sick > 0
        ? `فيه ${patientsCountAr(sick)} من ${citizensCountAr(citizens.length)}.`
        : 'مفيش مرضى دلوقتي.',
      adviceAr: sick > 0
        ? 'العيادة والدواء يخففوا المرض عن الناس.'
        : 'حافظ على الأكل والماء والسكن.',
      fix: placeOrBuild(cubes, ['clinic'], 'clinic'),
    });
  }

  const employment = computeEmploymentCounts(
    cubes, state.citizens ?? [], state.totalMonths
  );
  if (employment.workingAge > 0) {
    const employed = workingAgeWorkingCount(
      cubes, state.citizens ?? [], state.totalMonths
    );
    const score = Math.round((employed / employment.workingAge) * 100);
    // V3.1366: a maintenance-stopped workplace employs nobody
    // until its maintenance is paid, then it employs again —
    // the advisor (V3.1303) and population panel (V3.1364)
    // open it first instead of opening new work, so this
    // reason names it the same way while anyone is jobless.
    const stoppedWorkplace = employed < employment.workingAge
      ? cubes.find(
          (c) =>
            c.owner === 'player' &&
            c.degraded &&
            [c.themeId, c.secondThemeId].some(
              (t) => t && (THEMES[t]?.workers ?? 0) > 0
            )
        )
      : undefined;
    reasons.push({
      id: 'employment',
      labelAr: 'الشغل',
      score,
      reasonAr: `${citizensCountAr(employed)} من ${adultsObjectCountAr(employment.workingAge)} ${workingVerbAr(employed)}.`,
      adviceAr: stoppedWorkplace
        ? 'فيه مكان عمل واقف صيانة — ادفعها عشان يشتغلوا.'
        : 'افتح مشاريع ومحلات، ووافق على استثمار المواطنين من المستشار.',
      fix: stoppedWorkplace
        ? { kind: 'cube', cubeId: stoppedWorkplace.id }
        : { kind: 'advisor' },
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
  // V3.1398: a maintenance-stopped mosque grants none of its
  // +30 (degraded is not standing) — the advisor opens it first
  // instead of replacing it (V3.1308), so this reason names it
  // the same way while daily life is short. A standing mosque
  // beside it already grants the bonus and silences it.
  const stoppedMosque = !standingMosque && needs.entertainment < 100
    ? cubes.find(
        (c) =>
          c.owner === 'player' &&
          c.degraded &&
          (c.themeId === 'mosque' || c.secondThemeId === 'mosque')
      )
    : undefined;
  // V3.277: route daily life to a standing venue; a stopped one is
  // named stopped with repair advice, and with none standing the
  // fix builds — a visit to a degraded building solves nothing.
  const venue = operatingCube(state, ['cafe', 'theater', 'restaurant']);
  // V3.1368: a staffed cafe/restaurant with an empty kitchen
  // serves nobody (advisor law V3.1337) — name filling it
  // instead of generic advice. Same staffing/store reading as
  // the advisor; a stocked twin silences its empty one, and
  // absent store data stays unknown.
  const venueStaffing = computeStaffing(
    cubes as Cube[], state.population, state.citizens ?? []);
  const emptyVenue = ((): { cubeId: number; themeId: 'cafe' | 'restaurant' } | null => {
    const stores = state.chains?.stores;
    if (!stores) return null;
    const staffing = venueStaffing;
    const stockedTypes = new Set<string>();
    const empties: { cubeId: number; themeId: 'cafe' | 'restaurant' }[] = [];
    for (const c of cubes) {
      if (c.owner !== 'player' || c.degraded) continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? c.themeId : c.secondThemeId;
        if (themeId !== 'cafe' && themeId !== 'restaurant') continue;
        if (!staffing.staffedSlots.has(makeSlotKey(c.id, slot))) continue;
        const store = stores[makeSlotKey(c.id, slot)];
        const units = themeId === 'cafe' ? store?.drink : store?.meal;
        if ((units ?? 0) > 0) stockedTypes.add(themeId);
        else empties.push({ cubeId: c.id, themeId });
      }
    }
    return empties.find((v) => !stockedTypes.has(v.themeId)) ?? null;
  })();
  // V3.1397: an idle venue of a type nobody is serving is the
  // missing entertainment itself — the advisor opens it beside
  // a working venue instead of passing over it (V3.1335). A
  // duplicate idle type adds no bonus (the breakdown counts
  // each type once), so it is never named as the cure. Below
  // the advisor's enough line it outranks an empty kitchen,
  // exactly as the advisor's own step order does.
  const idleVenue = ((): {
    cubeId: number; nameAr: string; degraded: boolean;
  } | null => {
    if (needs.entertainment >= 100) return null;
    const serving = new Set<string>();
    const idle: Array<{
      cubeId: number; themeId: string; nameAr: string; degraded: boolean;
    }> = [];
    const names: Record<string, string> = {
      theater: 'مسرح', restaurant: 'مطعم', cafe: 'مقهى',
    };
    for (const c of cubes) {
      if (c.owner !== 'player') continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? c.themeId : c.secondThemeId;
        if (!themeId || !(themeId in names)) continue;
        if (!c.degraded &&
            venueStaffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
          serving.add(themeId);
        } else {
          idle.push({
            cubeId: c.id, themeId, nameAr: names[themeId],
            degraded: !!c.degraded,
          });
        }
      }
    }
    const missing = idle.filter((v) => !serving.has(v.themeId));
    for (const themeId of ['theater', 'restaurant', 'cafe']) {
      const found = missing.find((v) => v.themeId === themeId);
      if (found) return found;
    }
    return null;
  })();
  const showIdleVenue = !!idleVenue &&
    (needs.entertainment < 60 || !emptyVenue);
  // V3.1399: a staffed shop/market grants +15 entertainment
  // (getEntertainmentBreakdown, V3.1316 staff law) — an idle
  // one grants nothing, and the advisor names the workerless
  // shop itself (V3.1309). While no shop/market is staffed and
  // daily life is short, this reason names the idle one (either
  // half, crewless or maintenance-stopped) and routes to it
  // instead of generic advice. A staffed twin already grants
  // the bonus and silences it.
  const idleShopMarket = ((): {
    cubeId: number; nameAr: string; degraded: boolean;
    partialCrew: number; neededCrew: number;
  } | null => {
    if (needs.entertainment >= 100) return null;
    type Idle = {
      cubeId: number; nameAr: string; degraded: boolean;
      partialCrew: number; neededCrew: number;
    };
    let idle: Idle | null = null;
    let stopped: Idle | null = null;
    for (const c of cubes) {
      if (c.owner !== 'player') continue;
      for (const slot of [0, 1] as const) {
        const themeId = slot === 0 ? c.themeId : c.secondThemeId;
        if (themeId !== 'shop' && themeId !== 'grand_market') continue;
        if (!c.degraded &&
            venueStaffing.staffedSlots.has(makeSlotKey(c.id, slot))) {
          return null;
        }
        const entry: Idle = {
          cubeId: c.id,
          nameAr: themeId === 'shop' ? 'المحل' : 'السوق الكبير',
          degraded: !!c.degraded,
          // V3.1414: part of the crew seated is not «بلا عامل».
          partialCrew: c.degraded || !completeCitizens ? 0
            : venueStaffing.partialSlots?.get(
                makeSlotKey(c.id, slot)) ?? 0,
          neededCrew: c.degraded ? 0 : THEMES[themeId]?.workers ?? 0,
        };
        if (c.degraded) stopped ??= entry;
        else idle ??= entry;
      }
    }
    // Maintenance words open the stopped one (advisor law).
    return stopped ?? idle;
  })();
  // V3.1459: mosque/cafe/theater all unlock at level 2 — at
  // level 1 the generic cure named locked places and the
  // press armed a locked cafe. Name the opening level and
  // route to the advisor (goals path) instead (AUD-11).
  // V3.1466: effective level (higher of kingdom/XP) — a
  // kingdom-1 / XP-2 king can already build the cafe, so
  // reading kingdom level alone called it locked.
  const entertainmentLocked =
    playerLevelFromState({
      level: state.level ?? 2, personalGoal: state.personalGoal,
    }) < THEMES.cafe.unlockLevel &&
    !stoppedMosque && !showIdleVenue && !idleShopMarket &&
    !emptyVenue && !venue.operating && !venue.stopped;
  reasons.push({
    id: 'entertainment',
    labelAr: 'الحياة اليومية',
    score: Math.round(needs.entertainment),
    reasonAr:
      `الحياة اليومية ${Math.round(needs.entertainment)} من 100.` +
      (standingMosque
        ? `\nمنها +${ENTERTAINMENT_MOSQUE_BONUS} نقطة لوجود مسجد قائم، مش لعدد حضور الصلاة.`
        : ''),
    adviceAr: stoppedMosque
      ? 'فيه مسجد واقف صيانة — ادفعها عشان يرجع يخدم الناس.'
      : showIdleVenue && idleVenue
      ? idleVenue.degraded
        ? `فيه ${idleVenue.nameAr} واقف صيانة — ادفعها عشان يشتغل.`
        : `فيه ${idleVenue.nameAr} بلا طاقم — افتحه وشوف مين يشتغل.`
      : idleShopMarket
        ? idleShopMarket.degraded
          ? `${idleShopMarket.nameAr} واقف صيانة — ادفعها عشان يشتغل.`
          : idleShopMarket.partialCrew > 0
            ? `${idleShopMarket.nameAr} طاقمه ناقص: ${workersCountAr(idleShopMarket.partialCrew)} من ${workersObjectCountAr(idleShopMarket.neededCrew)}.\nزوّد عاملًا.`
            : `${idleShopMarket.nameAr} بلا عامل — افتحه وشوف مين يشتغل.`
      : emptyVenue
        ? emptyVenue.themeId === 'cafe'
          ? 'المقهى فاضي — افتحه وشوف مخزونه.'
          : 'المطعم فاضي — افتحه وشوف مخزونه.'
        : !venue.operating && venue.stopped
          ? 'مكان الحياة اليومية موجود بس واقف ومش شغال —\nصلّحه وشغّل عماله، أو ابنِ مقهى جديد.'
          : entertainmentLocked
            ? `المقهى والمسجد يفتح في المستوى ${THEMES.cafe.unlockLevel} — كمّل أهدافك.`
            : 'المسجد القائم والسوق والمقهى والمسرح وتنوع الأكل يرفعوا رضا الناس.',
    fix: stoppedMosque
      ? { kind: 'cube', cubeId: stoppedMosque.id }
      : showIdleVenue && idleVenue
        ? { kind: 'cube', cubeId: idleVenue.cubeId }
      : idleShopMarket
        ? { kind: 'cube', cubeId: idleShopMarket.cubeId }
      : emptyVenue
        ? { kind: 'cube', cubeId: emptyVenue.cubeId }
        : venue.operating
          ? { kind: 'cube', cubeId: venue.operating.id }
          : venue.stopped
            ? { kind: 'cube', cubeId: venue.stopped.id }
            : entertainmentLocked
              ? { kind: 'advisor' }
              : { kind: 'build', themeId: 'cafe' },
  });

  // V3.277: the arrears deduction is gradual — 8 points per gold
  // owed per citizen, capped at ARREARS_PENALTY_MAX — and overdue
  // istisna feeds the same engine channel (arrearsWithIstisna). The
  // row shows 100 minus that real penalty, never a permanent 0/100.
  // V3.1502: exact pool — whole gold plus the silver remainder,
  // so silver-only arrears are never silent here. V3.1528: the
  // remainder settles in half-silver steps, so keep the half
  // (forged clamped at 99.5) instead of flooring it away.
  const wageArrearsSilver =
    Math.max(0, Math.floor(state.arrears) || 0) * 100 +
    Math.min(99.5, Math.max(0,
      Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2));
  const wageArrears = wageArrearsSilver / 100;
  const istisnaArrears = istisnaOverdue(state.constructionIstisna);
  if (wageArrears > 0 || istisnaArrears > 0) {
    const penalty = arrearsSatisfactionPenalty(
      wageArrears + istisnaArrears, state.population
    );
    const parts: string[] = [];
    if (wageArrears > 0) {
      parts.push(`أجور متأخرة: ${formatGoldAmountAr(wageArrears)} لسه ما اتدفعتش.`);
      // V3.928: crown arrears are one aggregate pool, never a
      // recorded debt owed to one named worker.
      parts.push('دي متأخرات المملكة كلها مجمعة.');
      parts.push('مش دين مسجل لكل عامل لوحده.');
    }
    if (istisnaArrears > 0) {
      parts.push(`ومتأخرات استصناع مجمعة: ${formatGoldAmountAr(istisnaArrears)}.`);
    }
    parts.push(
      penalty > 0
        ? `المتأخرات بتخصم ${pointsObjectCountAr(penalty)} من الرضا دلوقتي، وأقصى خصم ${pointsCountAr(ARREARS_PENALTY_MAX)}.`
        : 'خصمها من الرضا صفر دلوقتي لأنها صغيرة على عدد\nالسكان، وبيكبر كل ما المتأخرات تكبر.'
    );
    reasons.push({
      id: 'arrears',
      labelAr: 'أجور متأخرة',
      score: 100 - penalty,
      reasonAr: parts.join('\n'),
      // V3.967: wage arrears settle with payroll, never by a
      // payment from the gold ledger (opening it moves nothing);
      // istisna arrears are repaid at the bank, so the press
      // routes there whenever an istisna part exists.
      adviceAr: wageArrears > 0 && istisnaArrears > 0
        ? 'الأجور تتسوى مع الرواتب تلقائيًا.\nومتأخرات الاستصناع سدّدها من البنك.'
        : wageArrears > 0
          ? 'راجعها في سجل ذهب الخزينة؛\nتتسوى مع الرواتب، مش من السجل.'
          : 'سدّد متأخرات الاستصناع من البنك عشان الخصم يقف.',
      fix: istisnaArrears > 0 ? { kind: 'bank' } : { kind: 'gold' },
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
      score: Math.round(
        (workingAgeWorkingCount(
          state.cubes, state.citizens ?? [], state.totalMonths
        ) / employment.workingAge) * 100
      ),
    });
  }
  const weakest = basics.reduce((a, b) => (b.score < a.score ? b : a));
  const hungerActive =
    state.population > 0 &&
    (state.hungerFlag || state.needs.food < HUNGER_AVG_SCORE_THRESHOLD);
  // V3.1531: arrears silver settles in half-silver steps — keep
  // the half (forged clamped at 99.5) so this penalty matches
  // the arrears reason row instead of flooring it away.
  const arrearsTotal =
    Math.max(0, Math.floor(state.arrears) || 0) +
    Math.min(99.5, Math.max(0,
      Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)) / 100 +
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
  // V3.561: same standing-seats definition as the growth engine —
  // a degraded workplace promises no seats.
  const jobSeats = state.cubes.reduce((sum, cube) => {
    if (cube.owner !== 'player' || cube.degraded) return sum;
    return sum + [cube.themeId, cube.secondThemeId].reduce(
      (a, t) => a + (t ? (THEMES[t]?.workers ?? 0) : 0), 0
    );
  }, 0);
  // V3.677: holders compared against those standing seats are
  // working seats only, like the growth engine — a registered
  // holder in a degraded stopped workplace is not seated in one.
  const workingWorkers = workingCitizenIds(
    state.cubes, state.citizens ?? [], state.totalMonths
  ).size;
  // V3.1313: only a staffed clinic halves decline — the face
  // promises exactly what the engine does.
  const staffing = computeStaffing(
    state.cubes, state.population, state.citizens ?? []);
  const clinicStanding = state.cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      ((cube.themeId === 'clinic' &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, 0))) ||
        (cube.secondThemeId === 'clinic' &&
          staffing.staffedSlots.has(makeSlotKey(cube.id, 1))))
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
    `الرضا دلوقتي ${satisfaction} من 100.\nمكوناته قبل الحدود: أكل ${Math.round(state.needs.food)} من 100 بوزن ${Math.round(WEIGHT_FOOD * 100)}٪،\nوماء ${Math.round(state.needs.water)} من 100 بوزن ${Math.round(WEIGHT_WATER * 100)}٪،\nوسكن ${Math.round(state.needs.housing)} من 100 بوزن ${Math.round(WEIGHT_HOUSING * 100)}٪،\nوحياة يومية ${Math.round(state.needs.entertainment)} من 100 بوزن ${Math.round(WEIGHT_ENTERTAINMENT * 100)}٪.`,
    `أضعف أساسي دلوقتي ${weakest.labelAr} (${weakest.score} من 100)،\nوهو بيحد الرضا؛ الحياة اليومية ما تعوّضش أكل أو\nماء أو سكن أو شغل واقع.`,
    hungerActive
      ? `الجوع شغال وبيقفل الرضا عند ${HUNGER_SATISFACTION_CAP} من 100 كحد أقصى لحد\nما الأكل يوصل للناس.`
      : 'الجوع مش شغال دلوقتي، فمفيش قفل جوع على الرضا.',
    `أثر سياسة الأجور على المزاج ${taxMoodDelta > 0 ? '+' : ''}${pointsObjectCountAr(taxMoodDelta)}،\nوراحة مشتريات الاحتياجات +${pointsObjectCountAr(comfortBonus)}، وخصم المتأخرات ${pointsObjectCountAr(arrearsPenalty)} من\nأقصى ${pointsCountAr(ARREARS_PENALTY_MAX)}. دي حدود وخصومات،\nفجمع المكونات لوحده مش لازم يساوي الرقم النهائي.`,
    `الهجرة تُحسم نهاية اليوم بعد الأكل والشرب.\nلو رضا نهاية اليوم أقل من ${SHRINK_SATISFACTION_BELOW} من 100\nبينقص السكان ${citizensObjectCountAr(dailyLoss)} في اليوم${clinicStanding ? ' لأن فيه عيادة شغالة\nبتقلل النقص للنص' : ''}${state.level === 1 ? `،\nومش بينزلوا بالحكم ده تحت ${citizensObjectCountAr(LEVEL_1_POPULATION_FLOOR)} في المستوى 1` : ''}${shieldActive ? `،\nودرع الغياب مانع النزول تحت ${citizensObjectCountAr(Math.floor(state.absenceShieldFloor ?? 0))} لحد يوم ${state.absenceShieldUntilDay}،\nبس ما بيمنعش الوفيات والمرض والجوع` : ''}.`,
    `الناس الجداد بييجوا بالحكم اليومي بس لو رضا نهاية\nاليوم ${GROWTH_SATISFACTION_MIN} من 100 أو أكتر، وفيه سعة سكن فاضية،\nومكان شغل شاغر؛ وقتها بيزيدوا ${citizensObjectCountAr(POPULATION_CHANGE_STEP)}.\nدلوقتي سعة البيوت ${citizensCountAr(houseCapacity)} والسكان ${citizensCountAr(state.population)}،\nوأماكن الشغل ${seatsCountAr(jobSeats)} والشغالين فعلًا ${workersCountAr(workingWorkers)}.`,
    defectionAssessed
      ? `انشقاق الأسر الشهري مسجل دلوقتي:\n${DEFECTION_STAGE_AR[1]}: ${familiesCountAr(stageCounts[1])}، و${DEFECTION_STAGE_AR[2]}: ${familiesCountAr(stageCounts[2])}،\nو${DEFECTION_STAGE_AR[3]}: ${familiesCountAr(stageCounts[3])}،\nو${DEFECTION_STAGE_AR[4]}: ${familiesCountAr(stageCounts[4])}،\nورحيل مسجل ${familiesCountAr(recordedDepartures)} في آخر سجل.`
      : 'انشقاق الأسر الشهري لسه ما اتقيّمش في المملكة دي،\nفغياب التحذير مش معناه إن كل أسرة راضية.',
    `كل أسرة بتتقيّم على حياتها هي — أكلها وسكنها\nوشغلها وفلوسها ورأيها ومرضها — ورضا المملكة جزء صغير\nبس. لو ولاؤها أقل من ${DEFECTION_RISK_SCORE} من 100 بتطلع درجة واحدة\nفي الشهر، ولو ${DEFECTION_RECOVER_SCORE} من 100 أو أكتر بتنزل درجة،\nولو ${DEFECTION_STRONG_RECOVER_SCORE} من 100 أو أكتر بتنزل درجتين.\nالجاهزة من شهر فات ولسه بتعاني ممكن تخرج كلها،\nبحد أقصى ${familiesAtCountAr(DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH)} في الشهر،\nودرع الغياب بيجمّد الدرجات والخروج،\nبس ما بيمنعش الوفيات والمرض والجوع.`,
    'الطريق من أزرار الأسباب تحت:\nالضغطة بتوديك للمبنى أو البناء أو المستشار أو\nسجل ذهب الخزينة، لكنها مش بتبني ولا تدفع ولا تشغّل عمال\nولا ترجّع اللي مشي. الرضا والهجرة بيتحسنوا لما السبب\nنفسه يتصلح ويعدي حكم اليوم أو الشهر.',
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
    seatedWorkers: workingWorkers,
    clinicStanding,
    defectionAssessed,
    defectionStageCounts: stageCounts,
    recordedDepartures,
    linesAr: linesAr.flatMap((l) => l.split('\n')),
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
  // V3.1505: exact arrears pool — whole gold plus the silver
  // remainder, so silver-only arrears deduct and are named here.
  // V3.1529: the remainder settles in half-silver steps, so keep
  // the half (forged clamped at 99.5) instead of flooring it away.
  const arrearsExact =
    Math.max(0, Math.floor(state.arrears) || 0) +
    Math.min(99.5, Math.max(0,
      Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)) / 100;
  const arrearsPenalty = arrearsExact > 0
    ? clamp01(arrearsExact / Math.max(1, pop * 10))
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
      detailAr: `ثروة المواطنين ${formatSilverAr(citizenWealthSilver(state.citizens, state.citizenWealth))}، والتشغيل ${Math.round(employment * 100)}%.`,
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
      detailAr: `السكان ${citizensCountAr(pop)}، والرضا ${Math.round(state.satisfaction)} من 100.`,
    },
    {
      id: 'world',
      labelAr: 'التأثير في العالم',
      value: clamp01(
        0.5 * clamp01(tradeDeals / 100) +
          0.3 * clamp01(contracts / 10) +
          0.2 * clamp01(villages / 5)
      ),
      detailAr: `بورصة ${dealsCountAr(tradeDeals)}، توريد مسوّى ${contractsCountAr(contracts)}،\n${countedVerbAr(villages, 'قرية انضمت', 'قريتان انضمتا', 'قرى انضمت')} ${villagesCountAr(villages)}.`,
    },
    {
      id: 'culture',
      labelAr: 'الثقافة والخدمات',
      value: clamp01(services / earnedServiceThemes.length),
      detailAr: `${servicesCountAr(services)} من ${servicesObjectCountAr(earnedServiceThemes.length)} ${countedVerbAr(services, 'تعمل', 'تعملان', 'تعمل')} فعلًا (عيادة/مقهى/مسرح/مطعم/سوق كبير) —\nالمبنى الواقف أو المتدهور لا يُحسب،\nومسجد التأسيس لا يمنح نقاطًا وحده.`,
    },
    {
      id: 'stability',
      labelAr: 'الثقة المكتسبة والاستقرار المالي',
      value: clamp01(earnedTrust * (1 - arrearsPenalty)),
      detailAr: `الثقة المكتسبة ${Math.round(earnedTrust * 100)} % من سمعة ${Math.round(state.reputation)} من 100 فوق بداية\n50. ${arrearsExact > 0 ?`متأخرات مجمعة ${formatGoldAmountAr(arrearsExact)} تخصم من الثقة` : 'لا متأخرات — ولا تمنح نقاطًا وحدها'}.`,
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
    `الحساب: خمسة جوانب بوزن متساوٍ — اقتصاد وناس وتأثير\nفي العالم وثقافة وخدمات وثقة — وكل جانب من\nصفر لمية. النجوم هي متوسطهم مضروب في خمسة ومقرب\nلأقرب نص نجمة. دلوقتي المتوسط ${Math.round(average * 100)}٪ والنجوم ${stars}\n، فممكن جانب يتحرك والنجوم تفضل زي ما هي\nلحد ما المتوسط يعبر خطوة نص نجمة.`,
    'حد كل جانب: الاقتصاد ثروة المواطنين للفرد لحد 60\nذهب مضروبة في جودة التشغيل،\nوالناس نمو السكان فوق عشرة التأسيس لحد مية ساكن\nمضروب في الرضا، والثقافة خمس خدمات شغالة بطاقمها ومش\nمتدهورة ومسجد التأسيس وحده صفر.',
    `التأثير في العالم: صفقات البورصة نص الجانب لحد 100\nصفقة، وعقود التوريد المسوّاة 30٪ لحد 10 عقود،\nوالقرى المنضمة 20٪ لحد 5 قرى.\nدلوقتي بورصة ${dealsCountAr(tradeDeals)} وتوريد مسوّى ${contractsCountAr(settledContracts)}\nو${countedVerbAr(villagesJoined, 'قرية انضمت', 'قريتان انضمتا', 'قرى انضمت')} ${villagesCountAr(villagesJoined)}.\nالعقد الموعود أو المسلّم أو المخلف صفر،\nالمسوّى بس اللي بيتحسب.`,
    'حد عدّاد الصفقات: هو عدّاد إيصالات البورصة،\nوصفقات سلاسل الإنتاج والمحلات بتتسجل فيه كمان،\nمش صفقات شرائك وبيعك اليدوية بس،\nفممكن يزيد من غير ما تضغط شراء أو بيع.',
    `الثقة: السمعة دلوقتي ${Math.round(state.reputation)} من 100 وبدايتها 50،\nوجزء الثقة في حساب النجوم هو اللي فوق الخمسين بس\n(${earnedTrustPercent}٪). المتأخرات المجمعة ${formatGoldAmountAr(Math.max(0, Math.floor(state.arrears) || 0) + Math.min(99.5, Math.max(0, Math.round((state.salarySystem?.unpaidSilver ?? 0) * 2) / 2)) / 100)} بتخصم من الثقة على قد\nحجمها، وعدم وجود متأخرات وحده ما بيمنحش نقاط.`,
    'السمعة بتتحرك كل يوم ناحية رضا الناس،\nوببطء أكتر ناحية رأي المواطنين في الملك مرجح بنفوذ\nكل واحد — طبقته ومنصبه وثروته وعيلته وأحداث حياته\nالمسجلة. نفوذ المواطن ده مكانته هو ووزن رأيه،\nمش نجوم المملكة.',
    'حد الأثر: النجوم نفسها تقييم معروض بس — ما\nبتفتحش مبنى ولا بتدي جائزة ولا بتغير سعر ولا\nبتجذب ناس لوحدها. السمعة منفصلة عنها ولها آثارها:\nبتأثر في انشقاق الأسر، وانضمام القرى محتاج سمعة 55 من 100\nعلى الأقل، وطلبات التأشيرة بتقارن سمعة الجار بسمعتك.',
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
    linesAr: linesAr.flatMap((l) => l.split('\n')),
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
  return `شهر المملكة ${entry + 1}`; // V3.2380 coordinate -> player label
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
      ? `المسجل: ${livingCitizensCountAr(registered)} في السجل،\nوعدد السكان المخزن هو نفس الرقم.\nكل واحد فيهم له بطاقة،\nوفتح اللوحة دي ما بيخلقش حد ولا بيمشي حد.`
      : `المسجل: ${livingCitizensCountAr(registered)} في السجل،\nلكن عدد السكان المخزن (${citizensCountAr(storedPopulation)}) مش زيه؛\nاللوحة بتعد الأحياء نفسهم والفرق ده مش هنخترع له\nسبب.`,
    `المتوفون مش داخلين في عدد الأحياء:\nالمحفوظ منهم دلوقتي ${recordsCountAr(deceasedRetained)} في سجل منفصل بيحتفظ\nبآخر ${MAX_ETERNAL_RECORD_ENTRIES} قيد بس، فهو مش عدد كل من\nمات من أول المملكة.`,
    registered > visibleFigureCeiling
      ? `الظاهر: أشكال الشارع والشغل مرسومة بسقف ${figuresCountAr(MAX_VISIBLE_CITIZEN_FIGURES)}،\nوسقفها دلوقتي ${figuresCountAr(visibleFigureCeiling)} من ${registeredFromCountAr(registered)}.\nاللي مش مرسوم مش محذوف:\nلسه في السجل وبيتحسب في الأكل والشغل والرضا،\nوممكن الشكل المرسوم نفسه يكون جوه مبنى فمش باين\nفي اللحظة دي.`
      : `الظاهر: أشكال الشارع والشغل مرسومة بسقف ${figuresCountAr(MAX_VISIBLE_CITIZEN_FIGURES)}،\nوسقفها دلوقتي ${figuresCountAr(visibleFigureCeiling)} وهو كل المسجلين.\nالشكل المرسوم ممكن يكون جوه مبنى فمش باين في\nاللحظة دي، وغيابه عن عينك مش حذف من السجل.`,
    campResidents > 0
      ? `${countedVerbAr(campResidents, 'ساكن مخيم الوصول', 'ساكنا مخيم الوصول', 'سكان مخيم الوصول')}: ${citizensCountAr(campResidents)}.\n${theirRegistrationAr(campResidents)} أصلًا قائم و${forThemAr(campResidents)} ${theirFiguresAr(campResidents)} في المخيم\nبره سقف الشارع والشغل، وشكل المستشار\nمش مواطن ومش داخل في عدد السكان.`
      : 'مفيش سكان مخيم وصول دلوقتي،\nوشكل المستشار اللي بتشوفه مش مواطن ومش داخل في\nعدد السكان.',
    latest
      ? `الانتقال: آخر حركة مسجلة في ${latestMonthLabelAr}.\n${formatPopulationCausesAr(latest)}\nالمواليد والوافدون بيزيدوا، والوفيات والمغادرون بينقصوا،\nوالصافي هو الفرق بينهم.`
      : 'الانتقال: لسه مفيش حركة سكان مسجلة في الدفتر،\nوسكان التأسيس مش وافدين ومش بيتحسبوا حركة.',
    `حد الدفتر: بيحتفظ بآخر ${POPULATION_LEDGER_CAP} شهر حركة بس،\nوالمحفوظ دلوقتي ${monthsCountAr(ledger.length)}.\nالأقدم من كده بيتمسح من الدفتر،\nفمش هنعرضه كأنه معروف.`,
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
    linesAr: linesAr.flatMap((l) => l.split('\n')),
  };
}

// ── Civil registry honesty (V3.313) ────────────────────────────────
/** Row status in the registry list: a child or a pensioner without a
 *  seat is NOT «بلا عمل» — unemployment in this engine is a working-
 *  age (18..64) citizen with no real seat. A seated pensioner still
 *  works and reads «يعمل».
 *  V3.675: «يعمل» reads working seats only (V3.611) — a registered
 *  seat in a degraded stopped building works nothing and is paid
 *  no wage, so the row names the stop like the People House
 *  (V3.637). Without the working set (legacy callers) the
 *  registered seat is all that can be read. */
export function citizenRegistryStatusAr(
  citizen: Pick<Citizen, 'id' | 'birthMonth'>,
  registeredIds: ReadonlySet<number>,
  totalMonths: number,
  workingIds?: ReadonlySet<number>
): string {
  if (workingIds ? workingIds.has(citizen.id) : registeredIds.has(citizen.id)) return 'يعمل';
  if (registeredIds.has(citizen.id)) return 'شغله واقف صيانة';
  const age = Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth);
  if (age < 18) return 'طفل';
  if (age >= 65) return 'كبير سن';
  return 'بلا عمل';
}

export type PeoplePanelFilterId = 'all' | 'workers' | 'jobless' | 'sick' | 'families';

/** V3.700 (Instinct V3.694): real people-panel filters. Workers
 *  read working seats only (V3.611); jobless is working-age adults
 *  without a working seat; families groups by household. */
export function peoplePanelFilter(
  citizens: Array<Pick<Citizen, 'id' | 'birthMonth' | 'illness' | 'householdId'>>,
  filter: PeoplePanelFilterId,
  workingIds: ReadonlySet<number>,
  totalMonths: number
) {
  const age = (c: (typeof citizens)[number]) =>
    Math.trunc(totalMonths) - Math.trunc(c.birthMonth);
  switch (filter) {
    case 'workers':
      return citizens.filter((c) => workingIds.has(c.id));
    case 'jobless':
      return citizens.filter(
        (c) => age(c) >= 18 && age(c) < 65 && !workingIds.has(c.id)
      );
    case 'sick':
      return citizens.filter((c) => c.illness);
    case 'families':
      return [...citizens].sort(
        (a, b) => a.householdId - b.householdId || a.id - b.id
      );
    default:
      return [...citizens];
  }
}

/** V3.713 (Instinct live V3.703): the families filter groups by
 *  household — sorting all citizens read as no filtering (card 8,
 *  list 29). Group count is the same distinct-household count the
 *  families card shows; every citizen sits in exactly one group. */
export function peoplePanelFamilies<T extends Pick<Citizen, 'id' | 'householdId'>>(
  citizens: readonly T[]
): Array<{ householdId: number; members: T[] }> {
  const byHousehold = new Map<number, T[]>();
  for (const c of citizens) {
    const members = byHousehold.get(c.householdId);
    if (members) members.push(c);
    else byHousehold.set(c.householdId, [c]);
  }
  return [...byHousehold.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([householdId, members]) => ({
      householdId,
      members: [...members].sort((a, b) => a.id - b.id),
    }));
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
  // V3.675: workers فعلًا are working seats only (V3.611); a
  // registered seat in a degraded stopped building is named
  // stopped, never counted as working.
  const workingCount = workingCitizenIds(
    state.cubes, citizens, state.totalMonths
  ).size;
  const stoppedCount = employment.registered - workingCount;
  const livingIds = new Set(citizens.map((c) => c.id));
  const living = citizens.length;
  const households = new Set(citizens.map((c) => c.householdId)).size;
  // V3.755: a self spouseId is no marriage (V3.753 law) — his own
  // id is living, so it counted him married to himself.
  const married = citizens.filter(
    (c) => c.spouseId !== null && c.spouseId !== c.id && livingIds.has(c.spouseId)
  ).length;
  const children = citizens.filter((c) => age(c) < 18).length;
  const pensioners = citizens.filter((c) => age(c) >= 65).length;
  // V3.709: homeless reads the standing building (V3.704 law) —
  // a standing-hotel tenant is lodged, not «بلا سكن»; a stale home
  // id on a plot with no house is roofless.
  const homeless = citizens.filter(
    (c) => citizenHousingLabelAr(c, state.cubes) === 'بلا سكن'
  ).length;
  const deceasedRetained = state.eternalRecord?.length ?? 0;
  const originCounts = citizenOriginCounts(citizens);
  const linesAr = [
    `السجل فيه ${livingCitizensCountAr(living)}،\nوكل واحد له اسم وعمر وعيلة وسكن وحالة عمل\nفي بطاقته. عدد السكان اللي فوق هو نفس عدد\nالأحياء دول، مش رقم لوحده.`,
    `العيلة: ${familiesCountAr(households)}، ${marriedCountAr(married)} من شريك حي،\nو${childrenCountAr(children)} تحت ١٨ سنة.\nبطاقة المواطن بتوري الزوج أو الزوجة والأب والأم والأولاد\nبروابط حقيقية، والوالد أو الابن المتوفى بيظهر من سجل\nالمتوفين.`,
    `العمل: ${workersCountAr(workingCount)} ${workingVerbAr(workingCount)} فعلًا في أماكن عمل حقيقية،\nو${unemployedCountAr(employment.unemployed)} من سن الشغل (١٨ لـ٦٤ سنة) مش\n${workingVerbAr(employment.unemployed)}.${stoppedCount > 0 ? `\nو${citizensCountAr(stoppedCount)} ${theirWorkAr(stoppedCount)} واقف صيانة، مش ${workingVerbAr(stoppedCount)} ولا ${paidVerbAr(stoppedCount)}.\n` : ' '}الأطفال وكبار السن (${citizensCountAr(pensioners)}) مش بيتحسبوا عاطلين،\nوكبير السن اللي لسه قاعد في مكان عمل بيتحسب\nبيشتغل.`,
    homeless > 0
      ? `السكن: ${citizensCountAr(homeless)} بلا سكن مسجل،\n${theyNeedHomesAr(homeless)}؛ الباقي مسجل لهم سكن في بطاقتهم.`
      : 'السكن: كل الأحياء مسجل لهم سكن في بطاقتهم.',
    `الأصل والجنسية: ${citizensCountAr(originCounts.bornHere)} من مواليد مملكتنا،\nو${visaArrivalsCountAr(originCounts.documented)} بتأشيرة من دولة أم مسجلة باسمها وملكها\nومكانها في بطاقته، و${citizensCountAr(originCounts.empire)} من الإمبراطورية (${theirOriginAr(originCounts.empire)} الأول مش\nمسجل عندنا، فمش بننسب ${forThemAr(originCounts.empire)} دولة من عندنا).\nالتلاتة مجموعهم ${citizensCountAr(originCounts.total)} وهو عدد الأحياء نفسه.`,
    `المتوفون مش في قائمة الأحياء:\nلهم سجل منفصل فيه ${retainedRecordsCountAr(deceasedRetained)} دلوقتي،\nوبيحتفظ بآخر ${MAX_ETERNAL_RECORD_ENTRIES} قيد بس،\nفالأقدم من كده بيتمسح ومش بيتحسب في الرقم.`,
    // V3.978: deceased monthsWorked is always written 0 and
    // never displayed — lifetime work duration is unrecorded,
    // so the face must not imply service years exist.
    'مدة عمل العمر كلها مش مسجلة عندنا.\nآخر عمل معروف بس، مش سنين خدمة.',
    'حدود السجل: ده سجل اللعبة للمواطنين،\nمش بطاقة رقم قومي ولا وثيقة حكومية.\nوشخصيات طاقم القصر اللي بتشوفها ممكن ما يكونش لها\nقيد مواطن، فمش داخلة في عدد الأحياء.',
  ];
  if (employment.staleRecords > 0) {
    linesAr.push(
      `فيه ${staleRecordsCountAr(employment.staleRecords)} مش مكان عمل\nحقيقي، ${staleNotCountedAr(employment.staleRecords)}.`
    );
  }
  if (state.population !== living) {
    linesAr.push(
      `تنبيه: عدد السكان المخزن (${citizensCountAr(state.population)}) مش زي عدد الأحياء\nفي السجل (${citizensCountAr(living)})، والسجل بيعد الأحياء نفسهم.`
    );
  }
  return {
    living,
    households,
    married,
    children,
    workingAge: employment.workingAge,
    pensioners,
    workers: workingCount,
    unemployed: employment.unemployed,
    staleJobRecords: employment.staleRecords,
    homeless,
    deceasedRetained,
    originBornHere: originCounts.bornHere,
    originDocumented: originCounts.documented,
    originEmpire: originCounts.empire,
    linesAr: linesAr.flatMap((l) => l.split('\n')),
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
  // V3.1458: clinic and school unlock at level 2 — at level 1
  // the sick/children advice named building them now, which
  // the player cannot do (AUD-11, same law as V3.1457). Name
  // the opening level instead; level 2 keeps build advice.
  const playerLevel = playerLevelFromState(state);
  const clinicLocked = THEMES.clinic.unlockLevel > playerLevel;
  const schoolLocked = THEMES.school.unlockLevel > playerLevel;
  // Age semantics (citizens.ts): totalMonths - birthMonth IS age in
  // years despite the field name; dividing by 12 made adults children.
  const age = (c: (typeof citizens)[number]) =>
    Math.trunc(state.totalMonths) - Math.trunc(c.birthMonth);
  const employment = computeEmploymentCounts(
    state.cubes, citizens, state.totalMonths
  );
  // V3.675: العمال are working seats only (V3.611), as in the
  // civil registry — a degraded stopped seat is not a worker.
  const workers = workingCitizenIds(
    state.cubes, citizens, state.totalMonths
  ).size;
  const unemployed = employment.unemployed;
  const children = citizens.filter((c) => age(c) < 18).length;
  const pensioners = citizens.filter((c) => age(c) >= 65).length;
  const deceased = state.eternalRecord?.length ?? 0;
  // V3.709: homeless reads the standing building (V3.704 law) —
  // a standing-hotel tenant is lodged, not «بلا سكن»; a stale home
  // id on a plot with no house is roofless.
  const homeless = citizens.filter(
    (c) => citizenHousingLabelAr(c, state.cubes) === 'بلا سكن'
  ).length;
  const households = new Set(citizens.map((c) => c.householdId)).size;
  // V3.330: married means a LIVING spouse in the registry, exactly
  // as the civil-registry view counts it — a stale spouseId pointing
  // at nobody living must not inflate the dashboard.
  const livingIds = new Set(citizens.map((c) => c.id));
  // V3.755: a self spouseId is no marriage (V3.753 law) — his own
  // id is living, so it counted him married to himself.
  const married = citizens.filter(
    (c) => c.spouseId !== null && c.spouseId !== c.id && livingIds.has(c.spouseId)
  ).length;
  // V3.743: single means no LIVING spouse, same law as married
  // above — a widowed/stale spouse record vanished from both counts.
  const singles = citizens.filter((c) => age(c) >= 18 && (c.spouseId === null || c.spouseId === c.id || !livingIds.has(c.spouseId))).length;
  const sick = citizens.filter((c) => c.illness).length;
  // V3.591: a degraded clinic is stopped and treats nobody, so
  // sick advice names it stopped (repair) instead of presenting
  // it as a treating clinic; a standing clinic keeps the
  // treatment advice and route.
  // V3.1361: a doctorless clinic treats nobody either (V3.1251
  // staff-truth) — only a clinic with its doctor seated keeps
  // the treatment advice; a standing doctorless one is named
  // doctorless, ahead of a maintenance-stopped one.
  const clinicCubes = state.cubes.filter(
    (c) =>
      c.owner === 'player' &&
      (c.themeId === 'clinic' || c.secondThemeId === 'clinic')
  );
  const clinicStaffing = computeStaffing(
    state.cubes, state.population, citizens
  );
  const treatingClinic = clinicCubes.find((c) =>
    !c.degraded &&
    ((c.themeId === 'clinic' &&
      clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 0))) ||
      (c.secondThemeId === 'clinic' &&
        clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 1)))));
  const doctorlessClinic = treatingClinic
    ? undefined
    : clinicCubes.find((c) => !c.degraded);
  const stoppedClinic = treatingClinic || doctorlessClinic
    ? undefined
    : clinicCubes[0];
  // V3.1400: sick beyond the treating clinics' monthly capacity
  // (12 per staffed clinic) wait untreated — the advisor
  // reopens the stopped clinic first in exactly that case
  // (V3.1307), so this advice names the real overflow cure
  // instead of «تابع العلاج»: pay the stopped clinic, staff
  // the doctorless one, or build another. Within capacity
  // the treating advice is unchanged.
  const treatingSlots = clinicCubes.reduce((n, c) => n + (c.degraded ? 0 :
    (c.themeId === 'clinic' &&
      clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 0)) ? 1 : 0) +
    (c.secondThemeId === 'clinic' &&
      clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 1)) ? 1 : 0)), 0);
  const clinicOverflow = !!treatingClinic &&
    sick > treatingSlots * CLINIC_PATIENTS_PER_MONTH;
  const overflowStoppedClinic = clinicOverflow
    ? clinicCubes.find((c) => c.degraded)
    : undefined;
  const overflowDoctorlessClinic = clinicOverflow && !overflowStoppedClinic
    ? clinicCubes.find((c) => !c.degraded && (
        (c.themeId === 'clinic' &&
          !clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 0))) ||
        (c.secondThemeId === 'clinic' &&
          !clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 1)))))
    : undefined;
  // V3.1363: a maintenance-stopped house houses nobody until
  // its maintenance is paid, and the advisor opens it first
  // instead of building another (V3.1301) — the homeless
  // advice and summary name it the same way.
  const stoppedHouse = state.cubes.find(
    (c) =>
      c.owner === 'player' && c.degraded &&
      (c.themeId === 'house' || c.secondThemeId === 'house')
  );
  // V3.1364: a maintenance-stopped workplace employs nobody
  // until its maintenance is paid, and the advisor opens it
  // first instead of building new work (V3.1303) — the
  // unemployed advice and summary name it the same way. A
  // workplace is any player building whose theme seats
  // workers, exactly the advisor's reading.
  const stoppedWorkplace = state.cubes.find(
    (c) =>
      c.owner === 'player' && c.degraded &&
      [c.themeId, c.secondThemeId].some(
        (t) => t && (THEMES[t]?.workers ?? 0) > 0
      )
  );
  // V3.1401: children aged 6-13 learn only from a staffed
  // standing school (institutions.ts) — the advisor names the
  // school step itself (V3.1319), but this dashboard's
  // children stat carried no advice and its summary stayed
  // calm. Name the real cure the same way: a stopped or
  // teacherless school is opened, not replaced.
  const schoolAge = citizens.filter(
    (c) => !c.inCamp && age(c) >= 6 && age(c) <= 13
  ).length;
  const schoolCubes = state.cubes.filter(
    (c) =>
      c.owner === 'player' &&
      (c.themeId === 'school' || c.secondThemeId === 'school')
  );
  const workingSchool = schoolCubes.some((c) =>
    !c.degraded &&
    ((c.themeId === 'school' &&
      clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 0))) ||
      (c.secondThemeId === 'school' &&
        clinicStaffing.staffedSlots.has(makeSlotKey(c.id, 1)))));
  const stoppedSchool = workingSchool
    ? undefined
    : schoolCubes.find((c) => c.degraded);
  const teacherlessSchool = workingSchool || stoppedSchool
    ? undefined
    : schoolCubes[0];
  const unschooled = schoolAge > 0 && !workingSchool;
  // V3.1402: unburied dead with no cemetery space are named
  // by the advisor itself (V3.1300: a stopped cemetery is
  // opened, not replaced; V3.1306: even beside a full
  // working one) — the deceased stat carried no advice and
  // the summary stayed calm. Same reading as the advisor:
  // queued graves beyond 30 per standing plot lack space;
  // space waiting for the burial pass is not a defect.
  const graves = state.cemetery?.graves ?? [];
  const unburied = graves.filter((g) => g.cubeId === null).length;
  const standingCemeteryIds = new Set(
    state.cubes
      .filter(
        (c) =>
          c.owner === 'player' && !c.degraded &&
          (c.themeId === 'cemetery' || c.secondThemeId === 'cemetery')
      )
      .map((c) => c.id)
  );
  const buriedStanding = graves.filter(
    (g) => g.cubeId !== null && standingCemeteryIds.has(g.cubeId)
  ).length;
  const cemeteryLacksSpace =
    unburied > standingCemeteryIds.size * 30 - buriedStanding;
  const stoppedCemetery = cemeteryLacksSpace
    ? state.cubes.find(
        (c) =>
          c.owner === 'player' && c.degraded &&
          (c.themeId === 'cemetery' || c.secondThemeId === 'cemetery')
      )
    : undefined;
  const unburiedNeedsCemetery = unburied > 0 && cemeteryLacksSpace;
  // V3.1403: adult singles carried no advice and the summary
  // stayed calm even with a possible partner waiting, or
  // blocked only by the work/CV gate — the marriage office
  // itself names exactly that truth (marriageFormationView),
  // so the stat and summary name it and route to the office.
  // No possible partner for reasons the player cannot cure
  // (no opposite single, only relatives) stays honest in the
  // stat and calm in the summary.
  const marriage = singles > 0
    ? marriageFormationView(citizens, state.totalMonths, state.cubes)
    : null;

  const stats: PopulationStat[] = [
    { id: 'total', labelAr: 'كل السكان', value: citizens.length },
    { id: 'workers', labelAr: 'العمال', value: workers },
    {
      id: 'unemployed',
      labelAr: 'العاطلون',
      value: unemployed,
      adviceAr: unemployed > 0 ? (stoppedWorkplace ? 'فيه مكان عمل واقف صيانة — ادفعها عشان يشتغلوا.' : 'افتح شغل جديد ووافق على استثمار المواطنين.') : undefined,
      fix: unemployed > 0 ? (stoppedWorkplace ? { kind: 'cube', cubeId: stoppedWorkplace.id } : { kind: 'investment' }) : undefined,
    },
    {
      id: 'children',
      labelAr: 'الأطفال',
      value: children,
      adviceAr: unschooled ? (stoppedSchool ? 'المدرسة واقفة صيانة — ادفع صيانتها عشان تعلّم.' : teacherlessSchool ? 'المدرسة بلا معلم — شغّل معلمًا عشان تعلّم.' : schoolLocked ? `المدرسة تفتح في المستوى ${THEMES.school.unlockLevel} — كمّل أهدافك.` : 'فيه أطفال بلا مدرسة — ابنِ مدرسة عشان يتعلموا.') : undefined,
      // V3.1465: locked-school advice says «كمّل أهدافك», so
      // the button routes to goals — not a locked build.
      fix: unschooled ? (stoppedSchool ? { kind: 'cube', cubeId: stoppedSchool.id } : teacherlessSchool ? { kind: 'cube', cubeId: teacherlessSchool.id } : schoolLocked ? { kind: 'goals' } : { kind: 'build', themeId: 'school' }) : undefined,
    },
    { id: 'pensioners', labelAr: 'كبار السن', value: pensioners },
    // V3.330: retained records only (last MAX_ETERNAL_RECORD_ENTRIES),
    // never every death since founding.
    {
      id: 'deceased',
      labelAr: 'المتوفون المحفوظون',
      value: deceased,
      adviceAr: unburiedNeedsCemetery ? (stoppedCemetery ? 'المقبرة واقفة صيانة — ادفعها عشان تستقبل الدفن.' : 'فيه متوفون بلا قبر — ابنِ مقبرة تليق بهم.') : undefined,
      fix: unburiedNeedsCemetery ? (stoppedCemetery ? { kind: 'cube', cubeId: stoppedCemetery.id } : { kind: 'build', themeId: 'cemetery' }) : undefined,
    },
    {
      id: 'homeless',
      labelAr: 'بلا سكن',
      value: homeless,
      adviceAr: homeless > 0 ? (stoppedHouse ? 'فيه بيت واقف صيانة — ادفعها عشان الناس تسكن.' : 'ابنِ بيوت جديدة عشان الناس تسكن.') : undefined,
      // V3.592: same law as the satisfaction housing reason
      // (V3.277) — a shortage is solved by building another
      // house; visiting an existing full house fixes nothing.
      // V3.1363: a maintenance-stopped house is the exception
      // (V3.1301) — reopening it houses people first.
      fix: homeless > 0 ? (stoppedHouse ? { kind: 'cube', cubeId: stoppedHouse.id } : { kind: 'build', themeId: 'house' }) : undefined,
    },
    { id: 'households', labelAr: 'الأسر', value: households },
    { id: 'married', labelAr: 'المتزوجون', value: married },
    {
      id: 'singles',
      labelAr: 'عزّاب بالغون',
      value: singles,
      adviceAr: marriage
        ? marriage.withPossiblePartner > 0
          ? 'فيه عزّاب لهم شريك ممكن — شوف مكتب الزواج.'
          : marriage.responsibilityBlocked > 0
            ? 'الزواج واقف على شغل أو سيرة ذاتية.'
            : 'مفيش شريك ممكن للعزّاب دلوقتي — شوف مكتب الزواج.'
        : undefined,
      fix: marriage
        ? marriage.withPossiblePartner === 0 &&
          marriage.responsibilityBlocked > 0
          ? { kind: 'office', tab: 'labor' }
          : { kind: 'office', tab: 'marriage' }
        : undefined,
    },
    {
      id: 'sick',
      labelAr: 'المرضى',
      value: sick,
      adviceAr: sick > 0 ? (overflowStoppedClinic ? 'المرضى فوق طاقة العيادة — العيادة الواقفة صيانة، ادفعها.' : overflowDoctorlessClinic ? 'المرضى فوق طاقة العيادة — عيادة بلا طبيب، شغّل طبيبًا.' : clinicOverflow ? 'المرضى فوق طاقة العيادة — ابنِ عيادة تانية.' : treatingClinic ? 'افتح العيادة الموجودة وتابع العلاج.' : doctorlessClinic ? 'العيادة بلا طبيب — شغّل طبيبًا عشان تعالج.' : stoppedClinic ? 'العيادة واقفة صيانة — ادفع صيانتها عشان تعالج.' : clinicLocked ? `العيادة تفتح في المستوى ${THEMES.clinic.unlockLevel} — كمّل أهدافك.` : 'ابنِ عيادة عشان المرضى يتعالجوا.') : undefined,
      // V3.1465: locked-clinic advice says «كمّل أهدافك», so
      // the button routes to goals — not a locked build.
      fix: sick > 0 ? (overflowStoppedClinic ? { kind: 'cube', cubeId: overflowStoppedClinic.id } : overflowDoctorlessClinic ? { kind: 'cube', cubeId: overflowDoctorlessClinic.id } : clinicOverflow ? { kind: 'build', themeId: 'clinic' } : treatingClinic ? { kind: 'cube', cubeId: treatingClinic.id } : doctorlessClinic ? { kind: 'cube', cubeId: doctorlessClinic.id } : stoppedClinic ? { kind: 'cube', cubeId: stoppedClinic.id } : clinicLocked ? { kind: 'goals' } : { kind: 'build', themeId: 'clinic' }) : undefined,
    },
  ];

  // V3.1362: the summary names the same clinic truth as the
  // sick stat (V3.1361) — «تابع العيادة» only when a staffed
  // clinic really treats; absent/doctorless/stopped are named.
  const adviceAr =
    homeless > 0
      ? stoppedHouse
        ? `فيه ${citizensCountAr(homeless)} بلا سكن — بيت واقف صيانة، ادفعها.`
        : `فيه ${citizensCountAr(homeless)} بلا سكن — ابنِ بيوت الأول.`
      : unemployed > 0
        ? stoppedWorkplace
          ? `فيه ${unemployedCountAr(unemployed)} — مكان عمل واقف صيانة، ادفعها.`
          : `فيه ${unemployedCountAr(unemployed)} — افتح شغل جديد.`
        : sick > 0
          ? overflowStoppedClinic
            ? `فيه ${patientsCountAr(sick)} — فوق طاقة العيادة، ادفع صيانة الواقفة.`
            : overflowDoctorlessClinic
              ? `فيه ${patientsCountAr(sick)} — فوق الطاقة، عيادة بلا طبيب.`
              : clinicOverflow
                ? `فيه ${patientsCountAr(sick)} — فوق طاقة العيادة، ابنِ عيادة تانية.`
          : treatingClinic
            ? `فيه ${patientsCountAr(sick)} — تابع العيادة.`
            : doctorlessClinic
              ? `فيه ${patientsCountAr(sick)} — العيادة بلا طبيب، شغّل طبيبًا.`
              : stoppedClinic
                ? `فيه ${patientsCountAr(sick)} — العيادة واقفة صيانة، ادفعها.`
                : clinicLocked ? `فيه ${patientsCountAr(sick)} — العيادة تفتح في المستوى ${THEMES.clinic.unlockLevel}.` : `فيه ${patientsCountAr(sick)} — ابنِ عيادة عشان ${countedVerbAr(sick, 'يتعالج', 'يتعالجا', 'يتعالجوا')}.`
          : unburiedNeedsCemetery
            ? stoppedCemetery
              ? `فيه ${deceasedCountAr(unburied)} بلا قبر — المقبرة واقفة صيانة، ادفعها.`
              : `فيه ${deceasedCountAr(unburied)} بلا قبر — ابنِ مقبرة.`
            : unschooled
            ? stoppedSchool
              ? `فيه ${childrenCountAr(schoolAge)} — المدرسة واقفة صيانة، ادفعها.`
              : teacherlessSchool
                ? `فيه ${childrenCountAr(schoolAge)} — المدرسة بلا معلم، شغّل معلمًا.`
                : schoolLocked ? `فيه ${childrenCountAr(schoolAge)} — المدرسة تفتح في المستوى ${THEMES.school.unlockLevel}.` : `فيه ${childrenCountAr(schoolAge)} بلا مدرسة — ابنِ مدرسة.`
            : marriage && marriage.withPossiblePartner > 0
              ? `فيه ${bachelorsCountAr(marriage.withPossiblePartner)} ${forThemAr(marriage.withPossiblePartner)} شريك ممكن — مكتب الزواج.`
              : marriage && marriage.responsibilityBlocked > 0
                ? `فيه ${bachelorsCountAr(marriage.responsibilityBlocked)} — الزواج واقف على شغل أو سيرة.`
                : 'الناس ساكنة وبتشتغل — حافظ على الأكل والماء والسكن.';

  return { stats, adviceAr };
}
