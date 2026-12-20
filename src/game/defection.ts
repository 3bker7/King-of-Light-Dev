/**
 * V3.89 — Gradual defection (انشقاق تدريجي), dev only.
 *
 * The written design (loyalty / warnings / offline shield / exit to the
 * nearest better king, never war) bound into the live monthly loop:
 *
 *  - Every HOUSEHOLD is judged on its own life — its food history, its
 *    adults' work and housing, its wealth, its opinion of the king, its
 *    illness — never on the kingdom average alone. The kingdom
 *    satisfaction and reputation are small shared terms; the king's own
 *    decisions (tax take / grant, wage arrears, land denial) land
 *    differently on a poor household than on a rich one.
 *  - Defection is GRADUAL: a household's stage rises at most one step
 *    per month (1 تذمّر → 2 تحذير → 3 تحذير أخير → 4 جاهزة للانشقاق),
 *    so the king always sees at least three monthly warnings, with the
 *    Arabic reasons, before anyone leaves. Recovery lowers the stage.
 *  - ABSENCE SHIELD (درع الغياب): while the king is away (offline
 *    months) stages freeze and nobody departs; the shielded months are
 *    counted and reported on return. A caretaker-run shadow kingdom is
 *    NOT shielded (its king is present through policy decisions).
 *  - A ready household first seeks the NEAREST better king through the
 *    real visa path (visas.ts reads this book); if it is still ready and
 *    still suffering at the next month boundary, the whole household
 *    leaves together (خروج) — children are never stranded, no war, no
 *    seizure: they take their own wealth with them.
 */
import { ADULT_AGE_YEARS, ageYears } from './citizens';
import { citizenHousingLabelAr } from './houses';
import { meanNeedHistory7 } from './needs';
import { workingCitizenIds } from './workerCounts';
import { formatSilverAr } from './silver';
import { familiesCountAr, monthsObjectCountAr } from './countNounAr';
import type { BriefLine, Citizen, Cube, TaxPolicy } from './types';

export type DefectionStage = 0 | 1 | 2 | 3 | 4;

export interface HouseholdDefection {
  stage: DefectionStage;
  /** Loyalty score 0..100 at the last assessment (higher = stays). */
  score: number;
  /** Arabic reasons from the last assessment, worst first. */
  reasonsAr: string[];
  /** Month the household entered stage 4; null before that. */
  readySinceMonth: number | null;
  lastMonth: number;
}

export interface DefectionDeparture {
  householdId: number;
  month: number;
  members: number;
  reasonsAr: string[];
  destinationAr: string;
}

export interface DefectionBook {
  households: Record<number, HouseholdDefection>;
  /** Last month the stage step ran (idempotency guard). */
  lastMonth: number;
  /** Cumulative months the absence shield froze this book. */
  shieldedMonths: number;
  lastShieldMonth: number | null;
  /** True while a shield report is owed to the returning king. */
  pendingShieldReport: boolean;
  departures: DefectionDeparture[];
}

export const DEFECTION_RISK_SCORE = 45;
export const DEFECTION_RECOVER_SCORE = 55;
export const DEFECTION_STRONG_RECOVER_SCORE = 70;
export const DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH = 2;
export const DEFECTION_DEPARTURE_LOG_CAP = 24;

export const DEFECTION_STAGE_AR: Record<DefectionStage, string> = {
  0: 'راضية',
  1: 'تذمّر الأسرة',
  2: 'تحذير انشقاق',
  3: 'تحذير أخير قبل الانشقاق',
  4: 'الأسرة جاهزة للانشقاق',
};

export function createDefectionBook(): DefectionBook {
  return {
    households: {},
    lastMonth: -1,
    shieldedMonths: 0,
    lastShieldMonth: null,
    pendingShieldReport: false,
    departures: [],
  };
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const finite = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export function sanitizeDefectionBookOnHydrate(
  raw: unknown,
  totalMonths?: number
): DefectionBook {
  const book = createDefectionBook();
  if (!raw || typeof raw !== 'object') return book;
  const obj = raw as Partial<DefectionBook>;
  // V3.478: every honest writer stamps these months with the month
  // that just ran (<= totalMonths). A month past the saved total is
  // impossible honestly: a forged guard month (1e9) froze defection
  // forever through the idempotency guard, and a forged ready stamp
  // blocked every exit. Impossible months are dropped (guard to
  // never-ran, stamps to null), never clamped into a free freeze;
  // the honest book survives exact. Without a known total (legacy
  // internal callers) only the shape is cleaned, as before.
  const maxMonth =
    typeof totalMonths === 'number' && Number.isFinite(totalMonths)
      ? Math.max(0, Math.trunc(totalMonths))
      : null;
  const honestMonth = (v: unknown): number | null => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return null;
    const m = Math.trunc(v);
    if (m < 0) return null;
    if (maxMonth !== null && m > maxMonth) return null;
    return m;
  };
  book.lastMonth = honestMonth(obj.lastMonth) ?? -1;
  const shielded = Math.max(0, Math.trunc(finite(obj.shieldedMonths, 0)));
  // One shielded month per month run: more than every month lived
  // is impossible honestly and drops to zero, not a clamped lie.
  book.shieldedMonths =
    maxMonth !== null && shielded > maxMonth + 1 ? 0 : shielded;
  book.lastShieldMonth = honestMonth(obj.lastShieldMonth);
  book.pendingShieldReport = obj.pendingShieldReport === true;
  if (obj.households && typeof obj.households === 'object') {
    for (const [key, value] of Object.entries(obj.households)) {
      const householdId = Number(key);
      if (!Number.isInteger(householdId) || !value || typeof value !== 'object') continue;
      const h = value as Partial<HouseholdDefection>;
      const stage = clamp(Math.trunc(finite(h.stage, 0)), 0, 4) as DefectionStage;
      book.households[householdId] = {
        stage,
        score: clamp(Math.round(finite(h.score, 55)), 0, 100),
        reasonsAr: Array.isArray(h.reasonsAr)
          ? h.reasonsAr.filter((r): r is string => typeof r === 'string').slice(0, 4)
          : [],
        readySinceMonth:
          stage === 4 ? honestMonth(h.readySinceMonth) : null,
        lastMonth: honestMonth(h.lastMonth) ?? book.lastMonth,
      };
    }
  }
  if (Array.isArray(obj.departures)) {
    book.departures = obj.departures
      .filter((d): d is DefectionDeparture => !!d && typeof d === 'object')
      // V3.478: a departure logged in a month not yet lived is
      // impossible honestly; the entry drops whole.
      .filter((d) => honestMonth(d.month) !== null)
      .map((d) => ({
        householdId: Math.trunc(finite(d.householdId, 0)),
        month: honestMonth(d.month) ?? 0,
        members: Math.max(0, Math.trunc(finite(d.members, 0))),
        reasonsAr: Array.isArray(d.reasonsAr)
          ? d.reasonsAr.filter((r): r is string => typeof r === 'string').slice(0, 4)
          : [],
        destinationAr: typeof d.destinationAr === 'string' ? d.destinationAr : 'خروج من المملكة',
      }))
      .slice(-DEFECTION_DEPARTURE_LOG_CAP);
  }
  return book;
}

export interface DefectionContext {
  totalMonths: number;
  satisfaction: number;
  reputation: number;
  taxPolicy: TaxPolicy;
  arrears: number;
  /** V3.1504/V3.1530: silver remainder (0-99.5, half steps). */
  arrearsSilver?: number;
  /**
   * V3.612: live cubes so loyalty reads standing workplaces only.
   * A worker seated in a degraded stopped building (or a
   * demolished/repurposed workplace) produces nothing and is
   * paid no wage, so he is not employed for loyalty either —
   * same law as open-goal employment V3.611. Callers that cannot
   * supply cubes (legacy tests) keep the raw-record reading.
   */
  cubes?: readonly Cube[];
  /**
   * V3.661: every citizen, so loyalty reads registered working
   * seats only (private-seat law needs the living owner). Set by
   * assessHouseholds; direct callers may pass it too.
   */
  citizens?: readonly Citizen[];
}

/**
 * V3.661: registered working seat only (workingCitizenIds) — a
 * phantom-employer record, crown claim on a private cube, private
 * second slot, owner-as-employee, spouse or dead employer is not
 * employment for loyalty, same law as V3.611 goals. Legacy callers
 * without cubes keep the raw-record reading.
 */
function workingIdsFor(
  members: readonly Citizen[],
  ctx: DefectionContext
): ReadonlySet<number> | null {
  if (!ctx.cubes) return null;
  return workingCitizenIds(ctx.cubes, ctx.citizens ?? members, ctx.totalMonths);
}

export interface HouseholdAssessment {
  householdId: number;
  members: Citizen[];
  adults: Citizen[];
  score: number;
  reasonsAr: string[];
}

/**
 * One household's loyalty, from its own life. The kingdom average is a
 * small shared term only — two households under the same king score
 * differently when their food, work, housing, wealth or opinion differ,
 * and a tax take hits the poor household harder than the rich one.
 */
export function assessHousehold(
  householdId: number,
  members: Citizen[],
  ctx: DefectionContext
): HouseholdAssessment {
  const adults = members.filter((c) => ageYears(c, ctx.totalMonths) >= ADULT_AGE_YEARS);
  const workingIds = workingIdsFor(members, ctx);
  const isWorker = (c: Citizen): boolean =>
    workingIds ? workingIds.has(c.id) : c.jobCubeId !== null;
  const reasons: Array<{ weight: number; textAr: string }> = [];
  let score = 55;

  // Opinion of the king: the household's own average, with its angriest
  // adult counting extra — one furious father is not averaged away.
  const opinions = adults.map((c) => clamp(finite(c.opinionOfKing, 0), -100, 100));
  const avgOpinion = opinions.length
    ? opinions.reduce((a, b) => a + b, 0) / opinions.length
    : 0;
  const worstOpinion = opinions.length ? Math.min(...opinions) : 0;
  score += (avgOpinion / 100) * 20 + (Math.min(0, worstOpinion) / 100) * 10;
  if (avgOpinion <= -30) {
    reasons.push({ weight: -avgOpinion, textAr: `رأي الأسرة في الملك متدنٍّ (${Math.round(avgOpinion)} على مقياس -100 لـ100)` });
  }

  // Food: each member's own recent food history; the kingdom figure is
  // only the fallback for a household with no recorded history yet.
  const foodScores = members
    .map((c) => meanNeedHistory7(c.needHistory7))
    .filter((v): v is number => v !== null);
  const avgFood = foodScores.length
    ? foodScores.reduce((a, b) => a + b, 0) / foodScores.length
    : clamp(finite(ctx.satisfaction, 55), 0, 100);
  score += clamp(((avgFood - 60) / 40) * 15, -15, 10);
  if (avgFood < 45) {
    reasons.push({ weight: 60 - avgFood, textAr: `غذاء الأسرة ضعيف (متوسط ${Math.round(avgFood)} من ١٠٠)` });
  }

  // Housing: homeless adults of THIS household. V3.708: read the
  // standing building (V3.704 law) — a standing-hotel tenant is
  // roofed, a stale home id on a plot with no house is not.
  // Legacy callers without cubes keep the raw-record reading.
  const isHomeless = (c: Citizen): boolean =>
    ctx.cubes
      ? citizenHousingLabelAr(c, ctx.cubes) === 'بلا سكن'
      : c.homeCubeId === null;
  const homelessShare = adults.length
    ? adults.filter(isHomeless).length / adults.length
    : 0;
  score -= homelessShare * 18;
  if (homelessShare > 0) {
    reasons.push({ weight: 18 * homelessShare, textAr: 'بالغون في الأسرة بلا سكن' });
  }
  if (members.some((c) => c.inCamp)) {
    score -= 6;
    reasons.push({ weight: 8, textAr: 'أفراد من الأسرة في مخيم الوصول' });
  }

  // Work: unemployed adults, and how long they have waited.
  const unemployed = adults.filter((c) => !isWorker(c));
  const unemployedShare = adults.length ? unemployed.length / adults.length : 0;
  score -= unemployedShare * 16;
  const longWait = unemployed.some(
    (c) => c.cvFiled && c.cvFiledMonth != null && ctx.totalMonths - c.cvFiledMonth >= 2
  );
  if (longWait) score -= 6;
  if (unemployedShare > 0) {
    reasons.push({
      weight: 16 * unemployedShare + (longWait ? 6 : 0),
      textAr: longWait ? 'عاطلون في الأسرة ينتظرون عملًا منذ شهرين أو أكثر' : 'عاطلون في الأسرة بلا عمل',
    });
  }

  // Wealth: poverty is this household's own purse per member.
  const wealthPerMember =
    members.reduce((a, c) => a + Math.max(0, finite(c.wealth, 0)), 0) /
    Math.max(1, members.length);
  if (wealthPerMember < 20) {
    score -= 12;
    reasons.push({ weight: 14, textAr: `فقر الأسرة (نحو ${Math.round(wealthPerMember)} ذهب للفرد)` });
  } else if (wealthPerMember < 50) {
    score -= 6;
    reasons.push({ weight: 7, textAr: `دخل الأسرة ضيّق (نحو ${Math.round(wealthPerMember)} ذهب للفرد)` });
  } else if (wealthPerMember > 200) {
    score += 4;
  }

  // The king's decisions, felt per household:
  // wage arrears hurt households that actually work for wages;
  const employedShare = adults.length
    ? adults.filter((c) => isWorker(c)).length / adults.length
    : 0;
  const arrearsSilverTotal =
    Math.max(0, Math.floor(ctx.arrears)) * 100 +
    Math.min(99.5, Math.max(0, Math.round((ctx.arrearsSilver ?? 0) * 2) / 2));
  if (arrearsSilverTotal > 0 && employedShare > 0) {
    score -= 8 * employedShare;
    reasons.push({ weight: 9, textAr: `متأخرات رواتب الملك المجمعة (${formatSilverAr(arrearsSilverTotal)}) تمسّ عمال الأسرة` });
  }
  // a tax take / grant weighs by the household's own means.
  const meansFactor = wealthPerMember < 50 ? 1 : wealthPerMember < 200 ? 0.65 : 0.4;
  if (ctx.taxPolicy.mode === 'take' && ctx.taxPolicy.percent > 0) {
    const hit = ctx.taxPolicy.percent * 0.45 * meansFactor;
    score -= hit;
    reasons.push({ weight: hit + 2, textAr: `اقتطاع الملك ${ctx.taxPolicy.percent}٪ من الأجور يثقل الأسرة` });
  } else if (ctx.taxPolicy.mode === 'grant' && ctx.taxPolicy.percent > 0) {
    score += Math.min(10, ctx.taxPolicy.percent * 0.35 * meansFactor);
  }
  // a recent land denial is remembered by the denied household.
  if (
    adults.some(
      (c) => c.deniedLandMonth != null && ctx.totalMonths - c.deniedLandMonth <= 3
    )
  ) {
    score -= 5;
    reasons.push({ weight: 6, textAr: 'رُفض طلب أرض لأحد أفراد الأسرة مؤخرًا' });
  }

  // Illness in the family.
  const sick = members.filter((c) => c.illness);
  if (sick.length > 0) {
    const severe = sick.some((c) => (c.illness?.stage ?? 1) >= 2);
    score -= severe ? 6 : 3;
    reasons.push({ weight: severe ? 7 : 4, textAr: severe ? 'مرض شديد في الأسرة' : 'مرض في الأسرة' });
  }

  // Shared kingdom terms — deliberately small: satisfaction and the
  // king's reputation colour every household, they do not decide alone.
  score += clamp(((clamp(finite(ctx.satisfaction, 55), 0, 100) - 55) / 45) * 8, -8, 8);
  score += clamp(((clamp(finite(ctx.reputation, 55), 0, 100) - 55) / 45) * 6, -6, 6);
  if (ctx.reputation < 35) {
    reasons.push({ weight: 5, textAr: `سمعة الملك منخفضة (${Math.round(ctx.reputation)} من 100)` });
  }

  reasons.sort((a, b) => b.weight - a.weight);
  return {
    householdId,
    members,
    adults,
    score: clamp(Math.round(score), 0, 100),
    reasonsAr: reasons.slice(0, 4).map((r) => r.textAr),
  };
}

export function assessHouseholds(
  citizens: readonly Citizen[],
  ctx: DefectionContext
): HouseholdAssessment[] {
  const byHousehold = new Map<number, Citizen[]>();
  for (const c of citizens) {
    const list = byHousehold.get(c.householdId);
    if (list) list.push(c);
    else byHousehold.set(c.householdId, [c]);
  }
  const out: HouseholdAssessment[] = [];
  for (const [householdId, members] of byHousehold) {
    const assessment = assessHousehold(householdId, members, { ...ctx, citizens });
    // A household with no adult never defects: children are protected,
    // and there is nobody who could decide to leave.
    if (assessment.adults.length === 0) continue;
    out.push(assessment);
  }
  out.sort((a, b) => a.score - b.score || a.householdId - b.householdId);
  return out;
}

export interface DefectionMonthResult {
  book: DefectionBook;
  /** Advisor lines for this month (stage warnings + shield report). */
  lines: BriefLine[];
  warnedHouseholds: number;
  readyHouseholds: number;
  shielded: boolean;
}

function headNameAr(assessment: HouseholdAssessment): string {
  const head = [...assessment.adults].sort((a, b) => a.id - b.id)[0];
  return head ? head.name : 'أسرة';
}

/**
 * The monthly stage step. One step up at most, recovery steps down,
 * hysteresis in between. Under the absence shield nothing rises and
 * nobody becomes ready — the book only records the shielded month.
 */
export function runDefectionMonth(
  bookIn: DefectionBook | undefined,
  citizens: readonly Citizen[],
  ctx: DefectionContext,
  absenceShield: boolean
): DefectionMonthResult {
  const book = sanitizeDefectionBookOnHydrate(bookIn ?? createDefectionBook(), ctx.totalMonths);
  const month = Math.trunc(ctx.totalMonths);
  if (book.lastMonth >= month) {
    return { book, lines: [], warnedHouseholds: 0, readyHouseholds: 0, shielded: false };
  }
  const assessments = assessHouseholds(citizens, ctx);
  const liveIds = new Set(assessments.map((a) => a.householdId));
  for (const key of Object.keys(book.households)) {
    if (!liveIds.has(Number(key))) delete book.households[Number(key)];
  }

  if (absenceShield) {
    book.shieldedMonths += 1;
    book.lastShieldMonth = month;
    book.pendingShieldReport = true;
    book.lastMonth = month;
    // Refresh the recorded reasons so the returning king reads the
    // current truth, but stages and readiness stay frozen.
    for (const a of assessments) {
      const prev = book.households[a.householdId];
      if (prev && prev.stage > 0) {
        book.households[a.householdId] = { ...prev, score: a.score, reasonsAr: a.reasonsAr, lastMonth: month };
      }
    }
    return {
      book,
      lines: defectionAdvisorLines(book, assessments, true),
      warnedHouseholds: countStage(book, 1),
      readyHouseholds: countStage(book, 4),
      shielded: true,
    };
  }

  for (const a of assessments) {
    const prev = book.households[a.householdId];
    const prevStage: DefectionStage = prev?.stage ?? 0;
    let stage = prevStage;
    if (a.score < DEFECTION_RISK_SCORE) {
      stage = clamp(prevStage + 1, 0, 4) as DefectionStage;
    } else if (a.score >= DEFECTION_STRONG_RECOVER_SCORE) {
      stage = clamp(prevStage - 2, 0, 4) as DefectionStage;
    } else if (a.score >= DEFECTION_RECOVER_SCORE) {
      stage = clamp(prevStage - 1, 0, 4) as DefectionStage;
    }
    if (stage === 0) {
      delete book.households[a.householdId];
      continue;
    }
    book.households[a.householdId] = {
      stage,
      score: a.score,
      reasonsAr: a.reasonsAr,
      readySinceMonth:
        stage === 4 ? (prevStage === 4 ? prev?.readySinceMonth ?? month : month) : null,
      lastMonth: month,
    };
  }
  book.lastMonth = month;
  const lines = defectionAdvisorLines(book, assessments, false);
  if (book.pendingShieldReport) {
    book.pendingShieldReport = false;
  }
  return {
    book,
    lines,
    warnedHouseholds: countStage(book, 1),
    readyHouseholds: countStage(book, 4),
    shielded: false,
  };
}

function countStage(book: DefectionBook, minStage: DefectionStage): number {
  return Object.values(book.households).filter((h) =>
    minStage === 4 ? h.stage === 4 : h.stage >= minStage
  ).length;
}

/** Graded Arabic warnings for the advisor briefing, worst stage first. */
export function defectionAdvisorLines(
  book: DefectionBook,
  assessments: readonly HouseholdAssessment[],
  shielded: boolean
): BriefLine[] {
  const lines: BriefLine[] = [];
  const byId = new Map(assessments.map((a) => [a.householdId, a]));
  for (const stage of [4, 3, 2, 1] as DefectionStage[]) {
    const entries = Object.entries(book.households)
      .filter(([, h]) => h.stage === stage)
      .sort((a, b) => a[1].score - b[1].score || Number(a[0]) - Number(b[0]));
    if (entries.length === 0) continue;
    const [worstId, worst] = entries[0];
    const worstAssessment = byId.get(Number(worstId));
    const nameAr = worstAssessment ? headNameAr(worstAssessment) : 'أسرة';
    // V3.793: each reason on its own visual line (under-12-words law);
    // joining up to 4 reasons made one 25+ word line.
    const reasonsAr = worst.reasonsAr.length
      ? worst.reasonsAr.join('\n')
      : 'تراكم أسباب المعيشة';
    const countAr = entries.length === 1
      ? 'أسرة واحدة'
      : familiesCountAr(entries.length);
    const shieldAr = shielded
      ? '\nدرع الغياب يجمّد الانشقاق حتى عودتك،\nبس ما بيمنعش الوفيات والمرض والجوع'
      : '';
    const tailAr =
      stage === 4
        ? 'ستطلب أقرب ملك أفضل أو تخرج من المملكة إن استمرت الأسباب'
        : stage === 3
          ? 'إن استمرت الأسباب شهرًا آخر تصبح جاهزة للانشقاق'
          : 'عالج الأسباب قبل أن يتدرج التحذير';
    lines.push({
      severity: stage >= 3 ? 'critical' : stage === 2 ? 'high' : 'medium',
      textAr: `${DEFECTION_STAGE_AR[stage]}: ${countAr} (أشدّها أسرة ${nameAr}، ولاؤها\n${worst.score} من 100)\nالأسباب:\n${reasonsAr}\n${tailAr}${shieldAr}`,
      action: { type: 'open_kingdom' },
    });
  }
  if (book.pendingShieldReport && book.shieldedMonths > 0 && lines.length > 0) {
    lines.push({
      severity: 'info',
      textAr: `درع الغياب: جُمّد انشقاق الأسر ${monthsObjectCountAr(book.shieldedMonths)} أثناء\nغيابك فلم ترحل أسرة بالانشقاق،\nبس ما بيمنعش الوفيات والمرض والجوع؛\nوالتحذيرات أعلاه تنتظر قرارك الآن`,
      action: { type: 'open_kingdom' },
    });
  }
  return lines;
}

export interface DefectionExitResult {
  book: DefectionBook;
  departed: Citizen[];
  departedHouseholds: Array<{ householdId: number; members: number; reasonsAr: string[] }>;
  /** V3.898: ready households the absence shield froze this month
   * (same selection/cap as a real exit) — the away report counts
   * their citizens as departures the shield prevented. */
  shieldedHouseholds: Array<{ householdId: number; members: number }>;
  remaining: Citizen[];
  reputationDelta: number;
}

/**
 * Exit execution at a month boundary: households that became ready in
 * an EARLIER month (so the visa path to a better king had its chance)
 * and are still suffering leave together. Shielded months never execute.
 * At most two households a month — gradual even at the end.
 */
export function executeReadyDefectionExits(
  bookIn: DefectionBook | undefined,
  citizens: readonly Citizen[],
  ctx: DefectionContext,
  absenceShield: boolean
): DefectionExitResult {
  const book = sanitizeDefectionBookOnHydrate(bookIn ?? createDefectionBook(), ctx.totalMonths);
  const month = Math.trunc(ctx.totalMonths);
  const none: DefectionExitResult = {
    book,
    departed: [],
    departedHouseholds: [],
    shieldedHouseholds: [],
    remaining: [...citizens],
    reputationDelta: 0,
  };
  const assessments = new Map(assessHouseholds(citizens, ctx).map((a) => [a.householdId, a]));
  const ready = Object.entries(book.households)
    .filter(([, h]) => h.stage === 4 && h.readySinceMonth !== null && h.readySinceMonth < month)
    .map(([id, h]) => ({ householdId: Number(id), entry: h, assessment: assessments.get(Number(id)) }))
    .filter((r) => r.assessment && r.assessment.score < DEFECTION_RECOVER_SCORE)
    .sort((a, b) => (a.assessment!.score - b.assessment!.score) || a.householdId - b.householdId)
    .slice(0, DEFECTION_MAX_HOUSEHOLDS_EXIT_PER_MONTH);
  if (absenceShield) {
    return {
      ...none,
      shieldedHouseholds: ready.map((r) => ({
        householdId: r.householdId,
        members: r.assessment!.members.length,
      })),
    };
  }
  if (ready.length === 0) return none;

  const departedIds = new Set<number>();
  const departed: Citizen[] = [];
  const departedHouseholds: DefectionExitResult['departedHouseholds'] = [];
  for (const r of ready) {
    const members = r.assessment!.members;
    for (const c of members) {
      departedIds.add(c.id);
      departed.push(c);
    }
    departedHouseholds.push({
      householdId: r.householdId,
      members: members.length,
      reasonsAr: r.entry.reasonsAr,
    });
    book.departures.push({
      householdId: r.householdId,
      month,
      members: members.length,
      reasonsAr: r.entry.reasonsAr,
      destinationAr: 'خروج من المملكة بعد تحذيرات متدرجة',
    });
    delete book.households[r.householdId];
  }
  book.departures = book.departures.slice(-DEFECTION_DEPARTURE_LOG_CAP);
  const remaining = citizens
    .filter((c) => !departedIds.has(c.id))
    .map((c) =>
      c.spouseId !== null && departedIds.has(c.spouseId) ? { ...c, spouseId: null } : c
    );
  return {
    book,
    departed,
    departedHouseholds,
    shieldedHouseholds: [],
    remaining,
    reputationDelta: -Math.min(6, departedHouseholds.length * 2),
  };
}

/** Household ids currently ready to defect (stage 4) — the visa gate. */
export function readyDefectionHouseholds(
  book: DefectionBook | undefined
): Set<number> {
  const out = new Set<number>();
  if (!book) return out;
  for (const [id, h] of Object.entries(book.households)) {
    if (h.stage === 4) out.add(Number(id));
  }
  return out;
}
