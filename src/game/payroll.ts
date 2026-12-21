import {
  GENESIS_MINIMUM_WAGE_GOLD,
  MINIMUM_WAGE_DECREE_MAX,
  MINIMUM_WAGE_DECREE_MIN,
  SALARY_SWITCH_LOCK_MONTHS,
  THEMES,
  WAGE_BY_THEME,
} from './constants';
import { ambitionSavingProfile } from './ambitionSaving';
import { projectsCountAr } from './countNounAr';
import { purseExactGold } from './investmentFinance';
import { computeCitizenMood } from './decisions';
import { TRAIT_LABELS_AR } from './personality';
import { computeStaffing, makeSlotKey } from './production';
import { dailyWageSilver, formatGoldAmountAr, formatSilverAr, monthlyAdvanceSilver } from './silver';
import { wageFactorFor } from './wagePressure';
import { computeEmploymentCounts, workingCitizenIds } from './workerCounts';
import type {
  Citizen,
  Cube,
  GameState,
  SalarySystemMode,
  SalarySystemState,
  SlotIndex,
  ThemeId,
} from './types';

/**
 * Mizan م4 (sandbox/m4-wage-pressure, board pre-review APPROVED
 * WITH CONDITIONS): the Tier-4 instantaneous wage-pressure
 * foundation that used to live here is SUPERSEDED (decision D6) by
 * the stateful market loop in wagePressure.ts — a per-theme factor
 * derived from the labour office's real queue (vacant seats vs
 * qualified waiters), averaged over 3 months, stepping at most
 * ±0.10 a month inside [0.65, 1.35]. Two divergent pressure
 * formulas would be two truths; the plan's ratified design is the
 * one that survives, and it IS now multiplied into dues through
 * flooredWage's optional factor below (closing P-08's dues-linking
 * remainder). The foundation's difficulty-suite assertions were
 * migrated to the new API with equivalent intent.
 */

export interface MonthlyPayrollBreakdown {
  workers: number;
  /** Gold-rounded projection of the month's dues (settlement itself
   * is silver-exact in wageSettlement.ts; the two agree to <1 gold
   * per slot, and exactly wherever the silver total is whole gold). */
  due: number;
  perTheme: Partial<Record<ThemeId, number>>;
}

/**
 * A worker's wage after the royal floor (before any premium).
 * Mizan م4: the optional market `factor` (wagePressure.ts) prices
 * the post BEFORE the floor — `max(floor, round(base × factor))`,
 * the plan's formula verbatim: the decree is the outer max, so no
 * market pressure can ever push a wage below the king's floor, and
 * a rising market may lift a low-table post above it. Factor 1 (or
 * absent) reproduces the pre-م4 expression exactly.
 */
export function flooredWage(
  baseWage: number,
  minimumWageGold: number,
  factor = 1
): number {
  // Half-gold steps: the indexed floor rises by 0.5 gold a quarter.
  const floor = Math.max(0, Math.floor(minimumWageGold * 2) / 2);
  if (factor === 1) {
    return Math.max(Math.floor(baseWage), floor);
  }
  return Math.max(Math.round(baseWage * factor), floor);
}

/**
 * Board repair V1 — the monthly premium is computed on the CREW
 * TOTAL, in silver, and rounded ONCE per slot (half-up) when a gold
 * projection is needed. Wage 10, crew 2: the crew's advance is
 * 2 x 1,250 silver = 2,500 = exactly 25 gold — never the retired
 * per-worker gold rounding (wageForMode: 10 -> 13 each = 26, a
 * silent 25-30% premium the salary panel caught).
 */
export function crewAdvanceGold(perWorkerWage: number, crewSize: number): number {
  const silverTotal = monthlyAdvanceSilver(perWorkerWage) * Math.max(0, Math.floor(crewSize));
  return Math.floor((silverTotal + 50) / 100);
}

// Reuses computeStaffing so ONLY staffed CROWN slots are paid by the treasury.
// Private buildings are paid by their owners (Element 4.5); themes with workers === 0 pay nothing.
// `mode` is the king's wage system — 'monthly' dues carry the 25%
// monthly-system premium (علاوة النظام الشهري) on the crew total;
// 'daily' dues are the plain 100% wage (paid day by day in silver by
// the settlement engine). Default 'daily' keeps legacy callers on
// the plain amounts.
// `minimumWageGold` is the royal wage floor (live from genesis at
// GENESIS_MINIMUM_WAGE_GOLD): every worker's base wage is raised to
// at least the floor BEFORE the cadence premium applies.
export function computeMonthlyPayroll(
  cubes: Cube[],
  population: number,
  mode: SalarySystemMode = 'daily',
  minimumWageGold = 0,
  // Mizan م4: the market factor map (wagePressure.ts). Absent ⇒
  // every factor 1 ⇒ the projection equals the pre-م4 table dues,
  // exactly. Present ⇒ the projection quotes the wage the
  // settlement will actually pay — no UI number without the
  // mechanism behind it.
  wagePressure?: Partial<Record<ThemeId, number>>
): MonthlyPayrollBreakdown {
  const staffing = computeStaffing(cubes, population);
  let workers = 0;
  let due = 0;
  const perTheme: Partial<Record<ThemeId, number>> = {};

  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    if (typeof cube.privateOwnerId === 'number') continue;

    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];

    for (const entry of slots) {
      if (!entry.themeId) continue;
      const def = THEMES[entry.themeId];
      if (def.workers <= 0) continue;
      if (!staffing.staffedSlots.has(makeSlotKey(cube.id, entry.slot))) continue;

      const wage = flooredWage(
        WAGE_BY_THEME[entry.themeId] ?? 0,
        minimumWageGold,
        wageFactorFor(wagePressure, entry.themeId)
      );
      const slotDue =
        mode === 'monthly'
          ? crewAdvanceGold(wage, def.workers)
          : wage * def.workers;
      workers += def.workers;
      due += slotDue;
      perTheme[entry.themeId] = (perTheme[entry.themeId] ?? 0) + slotDue;
    }
  }

  return { workers, due, perTheme };
}

export interface SalaryChoiceFigures {
  workers: number;
  /** What the crew costs over a month on the daily system (100%). */
  dailyMonthTotal: number;
  /** What the same crew's advance costs on the monthly system (125%). */
  monthlyAdvanceTotal: number;
}

/**
 * Board repair V1 — the numbers on the advisor's choice card: the
 * player's OWN crew, priced under both systems from real state.
 */
export function computeSalaryChoiceFigures(
  cubes: Cube[],
  population: number,
  minimumWageGold: number
): SalaryChoiceFigures {
  const daily = computeMonthlyPayroll(cubes, population, 'daily', minimumWageGold);
  const monthly = computeMonthlyPayroll(cubes, population, 'monthly', minimumWageGold);
  return {
    workers: daily.workers,
    dailyMonthTotal: daily.due,
    monthlyAdvanceTotal: monthly.due,
  };
}

/**
 * Board repair V1 — the live floor from any stored value. The floor
 * is LIVE at the genesis default (12) at the current scale: a stored
 * 0/absent/non-numeric value on a legacy save MIGRATES to 12 (the
 * panel proved activation safe: the founding crew's advance moves
 * ~56 -> ~60 against a 1,500 treasury), a stored value inside
 * [12, MAX] is a real decree and is kept, and a forged value above
 * the cap collapses to the genesis default rather than saddling the
 * kingdom with an invented wage bill.
 */
export function migrateMinimumWageGold(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return GENESIS_MINIMUM_WAGE_GOLD;
  }
  const v = Math.floor(raw * 4) / 4;
  if (v < GENESIS_MINIMUM_WAGE_GOLD) return GENESIS_MINIMUM_WAGE_GOLD;
  if (v > MINIMUM_WAGE_DECREE_MAX) return GENESIS_MINIMUM_WAGE_GOLD;
  return v;
}

export type WageFloorDecreeValidation =
  | { ok: true; value: number }
  | { ok: false; errorAr: string };

// R7 — wage-floor field (owner ruling 2026-12-05 22:17, decision
// 113): the advisor's «write your own number» option. One pure
// validator shared by the overlay and the tests, checked BEFORE any
// dispatch, so an invalid typed value never reaches the reducer and
// the previous floor stays untouched. Rules, in order: blank; not a
// number; below the 12-gold decree minimum; above the 1,000,000 cap;
// not a raise over the current floor (a decree only ever raises —
// the reducer's own rule, mirrored here so the refusal can speak).
// Arabic-Indic digits (١٧) read as their Latin value; a decimal
// floors to whole gold, and the APPLIED value is what the caller
// dispatches and reports — the typed number is heard exactly, and
// the wage machinery then reads it through state.minimumWageGold
// like any preset (flooredWage / computeMonthlyPayroll / settlement).
export function validateWageFloorDecree(
  raw: string,
  currentFloor: number
): WageFloorDecreeValidation {
  const text = String(raw ?? '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
  if (text === '') {
    return { ok: false, errorAr: 'اكتب رقماً أولاً — لم يتغيّر الحد.' };
  }
  const num = Number(text);
  if (!Number.isFinite(num)) {
    return {
      ok: false,
      errorAr: `«${text}» ليس رقماً — اكتب رقماً\nصحيحاً بالذهب، ولم يتغيّر الحد.`,
    };
  }
  const value = Math.floor(num);
  if (value < MINIMUM_WAGE_DECREE_MIN) {
    return {
      ok: false,
      errorAr: `الحد الأدنى ${MINIMUM_WAGE_DECREE_MIN} ذهباً — الرقم المكتوب أقل\nمن ذلك، ولم يتغيّر الحد.`,
    };
  }
  if (value > MINIMUM_WAGE_DECREE_MAX) {
    return {
      ok: false,
      errorAr: `الحد الأقصى ${MINIMUM_WAGE_DECREE_MAX} ذهب — الرقم المكتوب أكبر\nمن ذلك، ولم يتغيّر الحد.`,
    };
  }
  const current = Math.max(0, Math.floor(currentFloor) || 0);
  if (value <= current) {
    return {
      ok: false,
      errorAr: `المرسوم يرفع فقط — اكتب رقماً أعلى من\nالحد الحالي (${current} ذهباً)، ولم يتغيّر الحد.`,
    };
  }
  return { ok: true, value };
}

/**
 * Board repair V1 — one sanitizer for the wage-system state, shared
 * by hydrate and the offline restore: unknown modes fall back to
 * the pre-choice default 'daily'; a forged far-future lock is
 * clamped to at most one lock period from now; a pending switch
 * survives only as a valid mode with a bounded effective month;
 * every sub-field is rebuilt, nothing is trusted.
 */
export function sanitizeSalarySystemOnHydrate(
  raw: SalarySystemState | undefined | null,
  totalMonths: number
): SalarySystemState {
  const safeMonths = Math.max(0, Math.floor(totalMonths) || 0);
  const clean = (n: unknown, cap: number): number =>
    typeof n === 'number' && Number.isFinite(n)
      ? Math.min(cap, Math.max(0, Math.floor(n)))
      : 0;
  // V3.469: silver records revive on the half-silver (copper) step
  // they were recorded on; flooring rewrote the month on re-entry.
  const cleanSilver = (n: unknown, cap: number): number =>
    typeof n === 'number' && Number.isFinite(n)
      ? Math.min(cap, Math.max(0, Math.round(n * 2) / 2))
      : 0;
  const mode: SalarySystemMode = raw && raw.mode === 'monthly' ? 'monthly' : 'daily';
  const pendingMode: SalarySystemMode | null =
    raw && (raw.pendingMode === 'daily' || raw.pendingMode === 'monthly')
      ? raw.pendingMode
      : null;
  return {
    mode,
    lockedUntilMonth: clean(raw?.lockedUntilMonth, safeMonths + SALARY_SWITCH_LOCK_MONTHS),
    pendingMode,
    pendingEffectiveMonth:
      pendingMode !== null
        ? clean(raw?.pendingEffectiveMonth, safeMonths + 1)
        : 0,
    choiceMade: Boolean(raw?.choiceMade),
    choicePending: Boolean(raw?.choicePending),
    unpaidSilver: cleanSilver(raw?.unpaidSilver, 99.5),
    monthDueSilver: cleanSilver(raw?.monthDueSilver, Number.MAX_SAFE_INTEGER),
    monthPaidSilver: cleanSilver(raw?.monthPaidSilver, Number.MAX_SAFE_INTEGER),
    monthTaxWithheldSilver: cleanSilver(raw?.monthTaxWithheldSilver, Number.MAX_SAFE_INTEGER),
    monthGrantsPaidSilver: cleanSilver(raw?.monthGrantsPaidSilver, Number.MAX_SAFE_INTEGER),
    monthCrewDueSilver: cleanSilver(raw?.monthCrewDueSilver, Number.MAX_SAFE_INTEGER),
    monthCrewPaidSilver: cleanSilver(raw?.monthCrewPaidSilver, Number.MAX_SAFE_INTEGER),
    monthPalaceCoverSilver: cleanSilver(raw?.monthPalaceCoverSilver, Number.MAX_SAFE_INTEGER),
    monthPalaceExhausted: Boolean(raw?.monthPalaceExhausted),
    monthTreasuryBeforeSilver:
      typeof raw?.monthTreasuryBeforeSilver === 'number' &&
      Number.isFinite(raw.monthTreasuryBeforeSilver)
        ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(raw.monthTreasuryBeforeSilver * 2) / 2))
        : undefined,
    palaceWageSilver: cleanSilver(raw?.palaceWageSilver, Number.MAX_SAFE_INTEGER),
  };
}

/**
 * V3.305: one honest wage/ambition/saving view for the citizen card,
 * read from the same sources settlement and spending actually use —
 * flooredWage + wage pressure for a crown post, the filled private
 * ad's own wage for a private post, the king's cadence, and
 * ambitionSavingProfile with the exact context spending.ts builds.
 * Nothing here invents a promotion ladder or a savings account:
 * ambition only protects a reserve from discretionary spending;
 * essentials are never gated, and the surplus above the reserve is
 * what he may spend. The 25% monthly premium is crown-only — a
 * private monthly wage is the wage itself (privateJobs.ts).
 */
export interface CitizenWageAmbitionView {
  wageGold: number | null;
  employerKind: 'crown' | 'private' | 'none';
  arrearsGold: number;
  reserveGold: number;
  saving: boolean;
  linesAr: string[];
}

/** The recorded crown workplace cube, only while its slot still
 * holds the recorded job theme on a player (non-private) plot. */
function crownWorkplaceCube(citizen: Citizen, cubes: Cube[]): Cube | null {
  if (citizen.jobThemeId === null || citizen.jobCubeId === null) return null;
  const cube = cubes.find((c) => c.id === citizen.jobCubeId);
  if (!cube || cube.owner !== 'player') return null;
  if (typeof cube.privateOwnerId === 'number') return null;
  const slotTheme =
    citizen.jobSlot === 1 ? cube.secondThemeId
    : citizen.jobSlot === 0 ? cube.themeId
    : (cube.themeId === citizen.jobThemeId || cube.secondThemeId === citizen.jobThemeId)
      ? citizen.jobThemeId : null;
  return slotTheme === citizen.jobThemeId ? cube : null;
}

function crownWorkplaceStanding(citizen: Citizen, cubes: Cube[]): boolean {
  const cube = crownWorkplaceCube(citizen, cubes);
  return cube !== null && !cube.degraded;
}

function crownWorkplaceDegraded(citizen: Citizen, cubes: Cube[]): boolean {
  const cube = crownWorkplaceCube(citizen, cubes);
  return cube !== null && Boolean(cube.degraded);
}

export function citizenWageAmbitionView(
  citizen: Citizen,
  state: Pick<
    GameState,
    'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'
  >
): CitizenWageAmbitionView {
  const monthly = state.salarySystem.mode === 'monthly';
  const ad = state.privateAds.find((a) => a.filledBy === citizen.id) ?? null;
  const linesAr: string[] = [];
  let wageGold: number | null = null;
  let employerKind: CitizenWageAmbitionView['employerKind'] = 'none';

  // V3.642: a private wage is shown only for a registered seat in
  // a standing private workplace (V3.611 law) — a degraded stopped
  // building releases its employees unpaid (V3.580), and a
  // demolished/repurposed seat or a child record pays nobody.
  // V3.666: the crown branch reads the same registered seat — a
  // fake-employer, child or slotless record on a standing crown
  // cube earns no wage, and only a registered degraded seat
  // names the stoppage.
  const employment = computeEmploymentCounts(
    state.cubes, state.citizens, state.totalMonths
  );
  const workingIds = workingCitizenIds(
    state.cubes, state.citizens, state.totalMonths
  );
  const privateStanding =
    ad !== null &&
    citizen.employerId === ad.ownerId &&
    citizen.jobCubeId === ad.cubeId &&
    citizen.jobThemeId === ad.themeId &&
    workingIds.has(citizen.id);
  const privateDegraded =
    !privateStanding &&
    typeof citizen.employerId === 'number' &&
    employment.registeredIds.has(citizen.id) &&
    state.cubes.some(
      (cube) =>
        cube.id === citizen.jobCubeId &&
        cube.privateOwnerId === citizen.employerId &&
        Boolean(cube.degraded)
    );

  if (ad && privateStanding) {
    employerKind = 'private';
    wageGold = Math.max(0, Math.floor(ad.wage));
    const owner = state.citizens.find((c) => c.id === ad.ownerId);
    linesAr.push(`راتبه ${wageGold} ذهب شهريًا.`);
    linesAr.push(owner ? `من صاحب المشروع (${owner.name}).` : 'من صاحب المشروع.');
    linesAr.push(monthly ? 'مقدم أول الشهر، بلا علاوة.' : 'بيوصله يوم بيوم فضة.');
    if (!monthly) linesAr.push(`يوميًا نحو ${formatSilverAr(dailyWageSilver(wageGold, 15))}.`);
  } else if (
    citizen.jobThemeId !== null &&
    workingIds.has(citizen.id) &&
    crownWorkplaceStanding(citizen, state.cubes)
  ) {
    employerKind = 'crown';
    const base = WAGE_BY_THEME[citizen.jobThemeId] ?? 0;
    wageGold = flooredWage(
      base,
      state.minimumWageGold,
      wageFactorFor(state.wagePressure?.factors, citizen.jobThemeId)
    );
    linesAr.push(`راتبه ${formatGoldAmountAr(wageGold)} شهريًا.`);
    linesAr.push('من خزينة المملكة، عمل ملكي.');
    if (wageGold > Math.floor(base))
      linesAr.push(`الحد الأدنى رافعه: ${formatGoldAmountAr(state.minimumWageGold)}.`);
    if (monthly) {
      linesAr.push('مقدم أول الشهر بعلاوة 25%.');
      linesAr.push(`يبقى ${formatGoldAmountAr(monthlyAdvanceSilver(wageGold) / 100)}.`);
    } else {
      linesAr.push('بيوصله يوم بيوم فضة.');
      linesAr.push(`يوميًا نحو ${formatSilverAr(dailyWageSilver(wageGold, 15))}.`);
    }
  } else if (
    privateDegraded ||
    (citizen.jobThemeId !== null &&
      employment.registeredIds.has(citizen.id) &&
      crownWorkplaceDegraded(citizen, state.cubes))
  ) {
    // V3.610/V3.642: seated in a degraded stopped workplace — staffing
    // excludes it and no wage is paid, so the card names the
    // stoppage instead of a wage that never reaches him.
    linesAr.push('شغله واقف صيانة دلوقتي.','فمفيش راتب بيوصله.','ادفع صيانة مكانه يرجع يقبض.');
  } else {
    linesAr.push('مالوش شغل دلوقتي.','فمفيش راتب بيوصله.','اللي معاه هو ماله بس.');
  }

  // Recorded private wage arrears owed TO this citizen (the ad keeps
  // the creditor's id); crown arrears are an aggregate pool, never
  // attributed to one citizen here.
  let arrearsSilver = 0;
  for (const a of state.privateAds) {
    if (a.unpaidWorkerId === citizen.id) {
      arrearsSilver +=
        Math.max(0, Math.floor(a.unpaidWage ?? 0)) * 100 +
        Math.min(99.5, Math.max(0, Math.round((a.unpaidWageSilver ?? 0) * 2) / 2));
    }
  }
  const arrearsGold = arrearsSilver / 100;
  if (arrearsSilver > 0) {
    linesAr.push(`أجور متأخرة: ${formatGoldAmountAr(arrearsGold)}.`);
    linesAr.push('تتسدد قبل ربح صاحب المشروع.');
  }

  if (wageGold !== null) {
    linesAr.push('الفضة كسور الذهب بمحفظته.');
    linesAr.push('كل 100 فضة تبقى ذهبًا.');
    linesAr.push('الأكل واللبس ينقصان منها شهريًا.');
  }
  const ownedProjects = state.cubes.filter(
    (cube) => cube.owner === 'player' && cube.privateOwnerId === citizen.id
  ).length;
  const householdSize = Math.max(
    1,
    state.citizens.filter((c) => c.householdId === citizen.householdId).length
  );
  const profile = ambitionSavingProfile(citizen.traits, ownedProjects, {
    citizenId: citizen.id,
    householdSize,
    // V3.747: married means a living spouse (V3.743 law), not a stale link.
    // V3.756: a self spouseId is no marriage either (V3.753 law).
    married: citizen.spouseId !== null && citizen.spouseId !== citizen.id && state.citizens.some((c) => c.id === citizen.spouseId),
    intelligence: citizen.attrs.intelligence,
    mood: computeCitizenMood(citizen, state.totalMonths),
    recentEvents: (citizen.memories ?? []).map((m) => m.kind),
    eventMonths: (citizen.memories ?? []).map((m) => m.month),
    currentMonth: state.totalMonths,
  });
  const traitAr = TRAIT_LABELS_AR.ambition[citizen.traits?.ambition ?? 'balanced'];
  if (profile.saving) {
    // V3.1929: name the counted noun on both counts («هدفه
    // 2 مشروعان وعنده 1 مشروع»), like the reached-goal line
    // below; the owned count stood bare and the target dual
    // oblique. Display only.
    const targetAr = Number.isFinite(profile.targetProjects)
      ? `هدفه ${projectsCountAr(profile.targetProjects)} وعنده ${projectsCountAr(ownedProjects)}`
      : `بيكرر مشروع ورا مشروع وعنده ${projectsCountAr(ownedProjects)} دلوقتي`;
    // V3.908: spending also protects the employer wage reserve
    // (filled ad wage + unpaid) — the card surplus must match.
    // V3.1609: the card names money exactly — the wage reserve
    // carries unpaidWageSilver and the spendable surplus carries
    // the saver's wageSilver purse (half-silver steps, forged
    // clamped at the 99.5 fraction cap). Whole-gold display hid
    // up to 99.5 silver on both lines. Display only: reserve and
    // spending gates are untouched.
    const wageReserve = state.privateAds
      .filter((a) => a.ownerId === citizen.id)
      .reduce(
        (sum, a) =>
          sum + (a.filledBy != null ? Math.max(0, a.wage) : 0) +
          Math.max(0, a.unpaidWage ?? 0) +
          Math.min(99.5, Math.max(0,
            Math.round((typeof a.unpaidWageSilver === 'number' &&
              Number.isFinite(a.unpaidWageSilver)
              ? a.unpaidWageSilver : 0) * 2) / 2)) / 100,
        0
      );
    const surplus = Math.max(
      0, purseExactGold(citizen) - profile.reserveGold - wageReserve);
    linesAr.push(`طموحه «${traitAr}».`);
    linesAr.push(`${targetAr}.`);
    linesAr.push(`بيحمي ${profile.reserveGold} ذهب للادخار.`);
    // V3.928: saving is a protected reserve inside his own wealth,
    // not an independent bank account and it earns no return.
    linesAr.push('الادخار جزء محمي من ماله نفسه.');
    linesAr.push('مش حساب بنكي مستقل ولا عائد.');
    if (wageReserve > 0) linesAr.push(`أجور عماله محجوزة ${formatGoldAmountAr(wageReserve)}.`);
    linesAr.push('مش بيصرفها على الترفيه.');
    linesAr.push(`يقدر يصرف فوقها ${surplus > 0 ? formatGoldAmountAr(surplus) : '0 ذهب'}.`);
    linesAr.push('الأكل واللبس الأساسي لا يُمنعان.');
  } else {
    // V3.946: split under the under-12-words law (was a
    // 14-word segment); same facts, no numbers changed.
    linesAr.push(`طموحه «${traitAr}».`);
    linesAr.push('مش بيحمي احتياطي ادخار دلوقتي.');
    if (ownedProjects > 0)
      linesAr.push(`بعد ما وصل لهدفه (${projectsCountAr(ownedProjects)}).`);
    linesAr.push('فبيصرف من ماله عادي.');
    linesAr.push('الطموح هنا بيحكم الادخار والصرف.');
    linesAr.push('مش ترقية ولا وظيفة أعلى.');
  }

  return {
    wageGold,
    employerKind,
    arrearsGold,
    reserveGold: profile.reserveGold,
    saving: profile.saving,
    linesAr,
  };
}
