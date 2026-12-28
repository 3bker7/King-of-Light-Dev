import { MAX_VISA_CARRIED_WEALTH } from './constants';
import { sinceMonthsCountAr } from './countNounAr';
import { syncArrivalCamp } from './arrivalCamp';
import {
  ADULT_AGE_YEARS,
  ageYears,
  countHouseUnitsByCube,
  standingHomeCubeIdByCitizenId,
  reconcileCitizens,
} from './citizens';
import {
  appendDepartureRecords,
  buildDepartureRecord,
} from './mortality';
import { recordPopulationCauses } from './family';
import { citizenWealthSilver, formatSilverAr, purseAdd } from './silver';
import { pathEffects } from './pathMemory';
import { readyDefectionHouseholds } from './defection';
import { cleanupEmigratedPrivateOwners } from './privateJobs';
import { workingCitizenIds } from './workerCounts';
import type { Citizen, CitizenAttrs, CitizenOrigin, GameState } from './types';
import { sanitizeCitizenOrigin } from './citizenOrigin';
import { chebyshevWorldDistance } from '../net/worldSpawn';
import {
  MAX_VISA_APPLICATIONS_PER_MONTH,
  sanitizeDisplayText,
  type CitizenSnapshot,
  type WorldKingdom,
  type WorldPos,
} from '../net/worldTypes';

export const VISA_FEE_GOLD = 20;
export const VISA_COOLDOWN_MONTHS = 12;
export const VISA_MAX_PER_MONTH = MAX_VISA_APPLICATIONS_PER_MONTH; // 3
export const VISA_MAX_CHEBYSHEV_DIST = 6;
export const VISA_MIN_DEST_REPUTATION = 60;
export const VISA_MIN_REP_ADVANTAGE = 15;
export const VISA_UNEMPLOYED_WEALTH_FLOOR = 50;
export const VISA_SATISFACTION_TRIGGER = 45;
export const VISA_CV_WAIT_TRIGGER_MONTHS = 2;

export interface VisaApplicantChoice {
  citizenId: number;
  toUid: string;
  toKingdomNameAr: string;
  reasonAr: string;
}

export interface VisaDeparturePayload {
  citizenId: number;
  citizenName: string;
  snapshot: CitizenSnapshot;
  feeGold: number;
  carriedWealth: number;
  nextState: GameState;
}

function clampVisaAttr(raw: unknown): number {
  const n = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : 50;
  return Math.max(1, Math.min(100, n));
}

/**
 * Harden N3 Security:
 * Clamps all 5 attributes to integer 1..100, wealth >= 0, ageMonths to adult bounds,
 * and strips unsafe control/HTML characters from citizen name.
 */
export function sanitizeCitizenSnapshot(
  raw: Partial<CitizenSnapshot> | null | undefined
): CitizenSnapshot {
  const attrs = (raw?.attributes ?? {}) as Partial<CitizenAttrs>;
  const safeAge =
    typeof raw?.ageMonths === 'number' && Number.isFinite(raw.ageMonths)
      ? Math.max(ADULT_AGE_YEARS, Math.min(85, Math.trunc(raw.ageMonths)))
      : 24;
  // Mega-audit Tier 3 (E1, RED-02 Critical): carried wealth is capped
  // at the travel plausibility bound. A departure snapshot is written
  // by the SENDING client, so an honest-looking document could claim
  // any fortune (the audit measured +10,000,000,000 minted this way);
  // the receiving side now refuses to credit more than a traveller can
  // plausibly carry, and the Firestore rule caps it identically.
  const safeWealth =
    typeof raw?.wealth === 'number' && Number.isFinite(raw.wealth)
      ? Math.min(MAX_VISA_CARRIED_WEALTH, Math.max(0, Math.floor(raw.wealth)))
      : 0;

  // V3.350: only a fully documented origin rides the snapshot;
  // forged/partial origin is dropped (arrival still proceeds and
  // lands as empire origin), never clamped into a fake country.
  const origin = sanitizeCitizenOrigin(raw?.origin);
  return {
    ...(origin.kind === 'documented' ? { origin } : {}),
    name: sanitizeDisplayText(raw?.name, 'مواطن مسافر', 32),
    gender: raw?.gender === 'f' ? 'f' : 'm',
    ageMonths: safeAge,
    attributes: {
      physical: clampVisaAttr(attrs.physical),
      professional: clampVisaAttr(attrs.professional),
      social: clampVisaAttr(attrs.social),
      health: clampVisaAttr(attrs.health),
      intelligence: clampVisaAttr(attrs.intelligence),
    },
    wealth: safeWealth,
  };
}

/**
 * Element N3.1 — Pure deterministic visa applicant selection.
 *
 * Citizen qualifies when ALL hold:
 *  - state.borderOpen !== false
 *  - age >= 18 (adult) and departure will not strand a child < 14 alone
 *  - Motivation: state.satisfaction < 45 OR (unemployed & cvFiled & waiting >= 2 months)
 *  - Means: employed at a standing workplace (V3.617) OR wealth >= 50
 *  - Cooldown: lastVisaMonth == null OR (totalMonths - lastVisaMonth >= 12)
 *
 * Destination qualifies when ALL hold:
 *  - uid !== myUid
 *  - Chebyshev distance <= 6 from myPos
 *  - neighbor.reputation >= 60
 *  - neighbor.reputation >= state.reputation + 15
 *
 * Ordering & cap:
 *  - Longest CV wait first (earliest cvFiledMonth ASC, nulls last), tie-break lowest citizen.id ASC.
 *  - At most 3 applicants per month.
 */
/** V3.1782: applicant card face — wealth is whole gold plus the
 *  wageSilver purse, named exact; a missing citizen is unknown,
 *  never a raw id or invented zero. */
export function visaApplicantFaceAr(
  citizen: Pick<Citizen, 'name' | 'wealth' | 'wageSilver'> | undefined
): { nameAr: string; wealthAr: string } {
  if (!citizen) return { nameAr: 'مواطن غير معروف', wealthAr: 'غير معروفة' };
  return {
    nameAr: citizen.name,
    wealthAr: formatSilverAr(citizenWealthSilver([citizen], 0)),
  };
}

export function pickVisaApplicants(
  state: Pick<
    GameState,
    | 'citizens'
    | 'totalMonths'
    | 'satisfaction'
    | 'reputation'
    | 'borderOpen'
    | 'kingdomPath'
    | 'defection'
  > & {
    /** V3.617: when cubes are known (every real caller passes the
     *  full state), employment reads standing workplaces only. */
    cubes?: GameState['cubes'];
  },
  neighbors: readonly WorldKingdom[],
  myPos: WorldPos = { wx: 0, wy: 0 },
  myUid: string | null = null,
  /** S11 (NB-003): the leaky-integrator motivation hook. When
   *  supplied and it returns a boolean for a citizen, that
   *  boolean REPLACES the flat satisfaction < 45 half of the
   *  motivation test (the study's §3.1 ruling: the integrator
   *  is the sole accumulator feeding visas). Absent (or
   *  undefined per citizen) the flat trigger decides exactly
   *  as before — the replacement is reversible by not
   *  passing the hook. */
  leaveMotivationOf?: (citizen: Citizen) => boolean | undefined
): VisaApplicantChoice[] {
  if (state.borderOpen === false) return [];
  if (state.citizens.length === 0 || neighbors.length === 0) return [];

  const eligibleDestinations = neighbors
    .filter((n) => {
      if (!n || !n.uid) return false;
      if (myUid !== null && n.uid === myUid) return false;
      // A kingdom occupying my own cell is myself even if a caller forgot myUid.
      if (n.wx === myPos.wx && n.wy === myPos.wy) return false;
      if (chebyshevWorldDistance(n, myPos) > VISA_MAX_CHEBYSHEV_DIST) return false;
      if (n.reputation < VISA_MIN_DEST_REPUTATION) return false;
      if (n.reputation < state.reputation + VISA_MIN_REP_ADVANTAGE) return false;
      return true;
    })
    // V3.89: the NEAREST better king, not merely the most reputable —
    // a defecting household goes to the closest kingdom that is
    // genuinely better (reputation gates above), reputation breaking
    // distance ties.
    .sort((a, b) => {
      const da = chebyshevWorldDistance(a, myPos);
      const db = chebyshevWorldDistance(b, myPos);
      if (da !== db) return da - db;
      if (b.reputation !== a.reputation) return b.reputation - a.reputation;
      return a.uid.localeCompare(b.uid);
    });

  if (eligibleDestinations.length === 0) return [];

  // V3.617: employment is a seat in a standing workplace — a
  // degraded stopped building produces nothing and pays no wage,
  // so its worker has no employment means and can be
  // long-unemployed, like V3.611-V3.616. Without cubes the seat
  // cannot be validated, so the bare record is all that can be
  // read; every real caller passes the full state.
  const workingIds = state.cubes
    ? workingCitizenIds(state.cubes, state.citizens, state.totalMonths)
    : null;
  const employed = (c: Citizen): boolean =>
    workingIds ? workingIds.has(c.id) : c.jobCubeId !== null;

  // Track household young children & adult counts so a departure never strands a child < 14 alone
  const hhYoungChild = new Set<number>();
  const hhAdultCount = new Map<number, number>();
  for (const c of state.citizens) {
    const age = ageYears(c, state.totalMonths);
    if (age < 14) {
      hhYoungChild.add(c.householdId);
    } else {
      hhAdultCount.set(c.householdId, (hhAdultCount.get(c.householdId) ?? 0) + 1);
    }
  }

  const eligibleCitizens: Array<{
    citizen: Citizen;
    cvSortKey: number;
    reasonAr: string;
  }> = [];

  for (const c of state.citizens) {
    if (ageYears(c, state.totalMonths) < ADULT_AGE_YEARS) continue;

    // Never strand a child < 14 alone in a household
    if (
      hhYoungChild.has(c.householdId) &&
      (hhAdultCount.get(c.householdId) ?? 0) <= 1
    ) {
      continue;
    }

    // V3.89: once the defection book exists, departure is bound to it —
    // only a household that climbed the graded warnings to stage 4
    // (ready) may seek the nearest better king; the flat kingdom
    // average and the bare unemployment trigger no longer send anyone
    // out unwarned. Before the first monthly assessment (no book)
    // the legacy triggers decide exactly as before.
    const readyHouseholds = state.defection
      ? readyDefectionHouseholds(state.defection)
      : null;
    const householdReady = readyHouseholds?.has(c.householdId) ?? false;
    const lowSatisfaction = readyHouseholds
      ? householdReady
      : leaveMotivationOf?.(c) ?? (state.satisfaction + pathEffects(state.kingdomPath).migrationPull * 10 < VISA_SATISFACTION_TRIGGER);
    const longUnemployed =
      !readyHouseholds &&
      !employed(c) &&
      c.cvFiled &&
      c.cvFiledMonth != null &&
      state.totalMonths - c.cvFiledMonth >= VISA_CV_WAIT_TRIGGER_MONTHS;

    if (!lowSatisfaction && !longUnemployed) continue;

    const hasMeans =
      employed(c) || c.wealth >= VISA_UNEMPLOYED_WEALTH_FLOOR;
    if (!hasMeans) continue;

    const cooldownOk =
      c.lastVisaMonth == null ||
      state.totalMonths - c.lastVisaMonth >= VISA_COOLDOWN_MONTHS;
    if (!cooldownOk) continue;

    const cvSortKey =
      c.cvFiled && c.cvFiledMonth != null ? c.cvFiledMonth : Number.MAX_SAFE_INTEGER;
    const defectionReasons = state.defection?.households[c.householdId]?.reasonsAr;
    const reasonAr = householdReady
      ? `انشقاق تدريجي بعد تحذيرات: ${defectionReasons?.length ? defectionReasons.join('؛ ') : 'تراكم أسباب المعيشة'}`
      : longUnemployed
        ? `يبحث عن عمل منذ ${sinceMonthsCountAr(state.totalMonths - (c.cvFiledMonth ?? state.totalMonths))}`
        : `تراجع الرضا (${Math.round(state.satisfaction)}%)`;

    eligibleCitizens.push({ citizen: c, cvSortKey, reasonAr });
  }

  eligibleCitizens.sort((a, b) => {
    if (a.cvSortKey !== b.cvSortKey) return a.cvSortKey - b.cvSortKey;
    return a.citizen.id - b.citizen.id;
  });

  // Also ensure picking multiple applicants from the same household does not strand a young child
  const chosen: VisaApplicantChoice[] = [];
  const remainingAdultsByHh = new Map(hhAdultCount);
  const topDest = eligibleDestinations[0];

  for (const item of eligibleCitizens) {
    if (chosen.length >= VISA_MAX_PER_MONTH) break;
    const hhId = item.citizen.householdId;
    if (hhYoungChild.has(hhId) && (remainingAdultsByHh.get(hhId) ?? 0) <= 1) {
      continue;
    }
    remainingAdultsByHh.set(hhId, (remainingAdultsByHh.get(hhId) ?? 1) - 1);
    chosen.push({
      citizenId: item.citizen.id,
      toUid: topDest.uid,
      toKingdomNameAr: topDest.nameAr,
      reasonAr: item.reasonAr,
    });
  }

  return chosen;
}

/**
 * Element N3.3 — Pure local settlement of a granted visa departure.
 * - Citizen pays 20 gold fee out of `citizen.wealth`.
 * - If citizen.wealth < 20, the visa lapses silently (returns null — NO debt, NO departure).
 * - Otherwise removes the citizen through `reconcileCitizens` (keeping citizens.length === population),
 *   syncs arrival camp, and returns the exact sanitized CitizenSnapshot with carried wealth = wealth - 20.
 *
 * Exact conservation:
 *   before citizenWealth = W
 *   after citizenWealth  = W - (carriedWealth + 20)
 *   receiver gains       = carriedWealth
 *   worldPalace gains    = 20
 *   total                = W (exact to the piece)
 */
export function applyVisaDepartureLocally(
  state: GameState,
  citizenId: number,
  totalMonths: number = state.totalMonths
): VisaDeparturePayload | null {
  const citizen = state.citizens.find((c) => c.id === citizenId);
  if (!citizen) return null;

  const safeWealth = Math.max(0, Math.floor(citizen.wealth));
  if (safeWealth < VISA_FEE_GOLD) {
    return null;
  }

  const carriedWealth = safeWealth - VISA_FEE_GOLD;
  // V3.350: the snapshot carries the mother-kingdom origin. A citizen
  // with a documented origin keeps it across moves (historical
  // snapshot); a citizen born here departing from this kingdom
  // carries THIS kingdom as his documented origin — only when her
  // real name, king and coordinates are on record, never invented
  // defaults. V3.2817: unknown origin stays unknown (empire); it
  // is never converted into this kingdom's nationality.
  const priorOrigin = sanitizeCitizenOrigin(citizen.origin, {
    expectedBirthMonth: citizen.birthMonth,
    arrivedDay: citizen.arrivedDay ?? null,
  });
  const senderOrigin: CitizenOrigin | undefined =
    priorOrigin.kind === 'documented'
      ? priorOrigin
      : priorOrigin.kind === 'born_here' && state.kingdomNameAr && state.rulerName && state.myWorldPos
        ? sanitizeCitizenOrigin({
            kind: 'documented',
            countryNameAr: state.kingdomNameAr,
            kingNameAr: state.rulerName,
            wx: state.myWorldPos.wx,
            wy: state.myWorldPos.wy,
            enteredDay: null,
            entryMethod: 'visa',
          })
        : undefined;
  const snapshot = sanitizeCitizenSnapshot({
    ...(senderOrigin?.kind === 'documented' ? { origin: senderOrigin } : {}),
    name: citizen.name,
    gender: citizen.gender,
    ageMonths: ageYears(citizen, totalMonths),
    attributes: citizen.attrs,
    wealth: carriedWealth,
  });

  // V3.243 population invariant: base the target on the actual
  // citizen list, not state.population — a prior difference made
  // reconcile invent a replacement citizen for the departed one.
  const nextPopulation = Math.max(0, state.citizens.length - 1);
  const reconciled = reconcileCitizens({
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    population: nextPopulation,
    totalMonths,
    citizenWealth: state.citizenWealth,
    policeRecords: state.policeRecords,
    forcedEmigrateIds: new Set([citizenId]),
    houseUnitsByCube: countHouseUnitsByCube(state.cubes),
    standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId(state.cubes, state.citizens),
    workingIds: workingCitizenIds(state.cubes, state.citizens, totalMonths),
  });

  const embassyCubeIds = new Set(state.embassyPlots.map((p) => p.cubeId));
  const campSync = syncArrivalCamp(
    reconciled.citizens,
    state.cubes,
    totalMonths,
    state.camp.cubeId,
    embassyCubeIds
  );

  // V3.2265: a visa emigrant who owned a private plot
  // leaves it behind exactly like a daily/monthly
  // emigrant — plot reverts to the crown, his ads
  // close, and his employees are released in this same
  // settlement. Without this the Inspector read
  // «المالك: مواطن» over a zombie plot until a later
  // population-changing cleanup or reload.
  const emigCleanup = cleanupEmigratedPrivateOwners({
    cubes: state.cubes,
    previousCitizens: state.citizens,
    citizens: campSync.citizens,
    privateAds: state.privateAds,
    policeRecords: reconciled.policeRecords,
    totalMonths,
    shareOffers: state.shareOffers,
    assetShares: state.assetShares,
  });

  // Board repair V1 (mint rule): the departing citizen's held
  // silver fraction settles back into the treasury purse — his gold
  // travels with his snapshot; the sub-gold fraction is a kingdom
  // mint instrument and stays with the mint.
  const sweptPurse = purseAdd(
    { gold: state.gold, silver: state.treasurySilver ?? 0 },
    Math.max(0, Math.round((citizen.wageSilver ?? 0) * 2) / 2)
  );

  const nextState: GameState = {
    ...state,
    gold: sweptPurse.gold,
    treasurySilver: sweptPurse.silver,
    population: nextPopulation,
    cubes: emigCleanup.cubes,
    citizens: emigCleanup.citizens,
    privateAds: emigCleanup.privateAds,
    shareOffers: emigCleanup.shareOffers,
    assetShares: emigCleanup.assetShares,
    nextCitizenId: reconciled.nextCitizenId,
    citizenWealth: reconciled.citizenWealth,
    policeRecords: emigCleanup.policeRecords,
    camp: campSync.camp,
    pendingArrivals: campSync.pendingArrivals,
    // V5 Prompt 10 (E3): a visa departure is a named emigration.
    populationLedger: recordPopulationCauses(state.populationLedger, totalMonths, {
      emigrated: reconciled.emigratedCount,
    }),
    // First-session fix S3: and a RECORDED one — the departing citizen
    // is frozen into the permanent departure record with the 'visa'
    // why-band, built from the pre-departure citizen list.
    departureRecord: appendDepartureRecords(
      state.departureRecord,
      reconciled.departedCitizens.map((c) =>
        buildDepartureRecord(c, state.citizens, totalMonths, 'visa')
      )
    ),
  };

  return {
    citizenId,
    citizenName: citizen.name,
    snapshot,
    feeGold: VISA_FEE_GOLD,
    carriedWealth,
    nextState,
  };
}

/**
 * Element N3.4 — Pure local settlement of received granted visas.
 * - Sanitizes each incoming snapshot (attrs clamped 1..100, wealth >= 0).
 * - Adds citizens strictly through `reconcileCitizens` (keeping citizens.length === population).
 * - Sets `lastVisaMonth = totalMonths`, `homeCubeId = null`, `housingRequestMonth = totalMonths`.
 * - Syncs arrival camp so unhoused arrivals enter the Prompt 7 camp via existing queue rules.
 */
export function applyVisaArrivalsLocally(
  state: GameState,
  snapshots: ReadonlyArray<Partial<CitizenSnapshot>>,
  totalMonths: number = state.totalMonths
): { nextState: GameState; addedCount: number; addedWealth: number } {
  if (snapshots.length === 0) {
    // V3.243: even a no-op return restates the invariant.
    return {
      nextState:
        state.population === state.citizens.length
          ? state
          : { ...state, population: state.citizens.length },
      addedCount: 0,
      addedWealth: 0,
    };
  }

  const sanitized = snapshots.map((raw) => sanitizeCitizenSnapshot(raw));
  // V3.243 population invariant: base the target on the actual
  // citizen list, not state.population — a prior difference made
  // reconcile invent a compensatory citizen beside the arrival.
  const nextPopulation = state.citizens.length + sanitized.length;

  const reconciled = reconcileCitizens({
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    population: nextPopulation,
    totalMonths,
    citizenWealth: state.citizenWealth,
    policeRecords: state.policeRecords,
    // Board repair V1: visa arrivals are stamped with their entry
    // day, so their first wage advance is pro-rated by presence.
    currentDay: state.day,
    houseUnitsByCube: countHouseUnitsByCube(state.cubes),
    standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId(state.cubes, state.citizens),
    workingIds: workingCitizenIds(state.cubes, state.citizens, totalMonths),
    visaArrivals: sanitized.map((s) => ({
      name: s.name,
      origin: s.origin,
      gender: s.gender,
      ageMonths: s.ageMonths,
      attributes: s.attributes,
      wealth: s.wealth,
      lastVisaMonth: totalMonths,
    })),
  });

  const embassyCubeIds = new Set(state.embassyPlots.map((p) => p.cubeId));
  const campSync = syncArrivalCamp(
    reconciled.citizens,
    state.cubes,
    totalMonths,
    state.camp.cubeId,
    embassyCubeIds
  );

  const addedWealth = sanitized.reduce((sum, s) => sum + s.wealth, 0);

  return {
    nextState: {
      ...state,
      population: nextPopulation,
      citizens: campSync.citizens,
      nextCitizenId: reconciled.nextCitizenId,
      citizenWealth: reconciled.citizenWealth,
      policeRecords: reconciled.policeRecords,
      camp: campSync.camp,
      pendingArrivals: campSync.pendingArrivals,
      // V5 Prompt 10 (E3): visa arrivals are named arrivals.
      populationLedger: recordPopulationCauses(state.populationLedger, totalMonths, {
        arrivals: reconciled.arrivalsCount,
      }),
    },
    addedCount: sanitized.length,
    addedWealth,
  };
}
