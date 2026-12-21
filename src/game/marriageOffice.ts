import { getHousedHouseholdHeadIds } from './aging';
import {
  MIN_MARRIAGE_AGE_YEARS,
  ageYears,
  createPoliceRecord,
  getNextHouseholdId,
  getOwnedHouseUnits,
} from './citizens';
import { HOUSE_CAPACITY } from './constants';
import { getHousingQueue } from './housingOffice';
import { addCitizenMemory } from './personality';
import type { Citizen, Cube, PoliceRecord } from './types';
import { needEffectPoints } from './humanNeeds';
import { workingCitizenIds } from './workerCounts';
import { isStandingHotelTenant } from './houses';
import {
  citizensCountAr,
  contractsCountAr,
  countedVerbAr,
  forThemAr,
  menCountAr,
  possiblePairsObjectCountAr,
  presentAr,
  preventingThemAr,
  singleAdultsCountAr,
  theirRecordsAr,
  theirCloseRelativesAr,
  womenCountAr,
} from './countNounAr';

export const MAX_MARRIAGES_PER_MONTH = 3;

// V3.615: marriage employment reads standing workplaces only —
// a seat in a degraded stopped building (produces nothing, paid
// no wage) or a demolished/repurposed workplace is not the real
// income the responsibility gate means. Callers that cannot
// supply cubes (legacy tests) keep the raw-record reading.
function employedIds(
  citizens: Citizen[],
  totalMonths: number,
  cubes: readonly Cube[]
): ReadonlySet<number> | null {
  return cubes.length > 0
    ? workingCitizenIds(cubes, citizens, totalMonths)
    : null;
}

function isEmployed(
  citizen: Citizen,
  employed: ReadonlySet<number> | null
): boolean {
  return employed ? employed.has(citizen.id) : citizen.jobCubeId !== null;
}

// V3.746: a spouse counts only while living — a stale spouseId
// (dead/missing spouse, survives hydrate) is no marriage, the same
// law the population panel counts singles by (V3.743).
// V3.754: a self spouseId is no marriage either — the family card
// already reads it as nobody (V3.753, no self-marriage).
function hasLivingSpouse(c: Citizen, livingIds: ReadonlySet<number>): boolean {
  return c.spouseId !== null && c.spouseId !== c.id && livingIds.has(c.spouseId);
}

function areCloseRelatives(a: Citizen, b: Citizen): boolean {
  // Parent-child check
  if (a.parentIds && (a.parentIds[0] === b.id || a.parentIds[1] === b.id)) {
    return true;
  }
  if (b.parentIds && (b.parentIds[0] === a.id || b.parentIds[1] === a.id)) {
    return true;
  }
  // Full/half sibling check (share a parent)
  if (a.parentIds && b.parentIds) {
    if (
      a.parentIds[0] === b.parentIds[0] ||
      a.parentIds[0] === b.parentIds[1] ||
      a.parentIds[1] === b.parentIds[0] ||
      a.parentIds[1] === b.parentIds[1]
    ) {
      return true;
    }
  }
  return false;
}

// Element 5.1: Eligibility gate enforced strictly in logic (never UI-only)
export function canMarry(
  a: Citizen | undefined,
  b: Citizen | undefined,
  citizens: Citizen[],
  totalMonths: number,
  excludedCitizenIds?: ReadonlySet<number>,
  cubes: readonly Cube[] = []
): { ok: boolean; reason?: string } {
  if (!a || !b) return { ok: false, reason: 'missing_citizen' };
  if (excludedCitizenIds && (excludedCitizenIds.has(a.id) || excludedCitizenIds.has(b.id))) {
    return { ok: false, reason: 'bereaved_this_month' };
  }
  if (a.id === b.id) return { ok: false, reason: 'same_person' };
  if (a.gender === b.gender) return { ok: false, reason: 'same_gender' };
  if (areCloseRelatives(a, b)) return { ok: false, reason: 'close_relative' };

  if (ageYears(a, totalMonths) < MIN_MARRIAGE_AGE_YEARS || ageYears(b, totalMonths) < MIN_MARRIAGE_AGE_YEARS) {
    return { ok: false, reason: 'underage' };
  }

  // Bigamy impossible by construction: check direct living spouse AND scan for any living third party pointing to a or b
  const livingIds = new Set(citizens.map((c) => c.id));
  if (hasLivingSpouse(a, livingIds) || hasLivingSpouse(b, livingIds)) {
    return { ok: false, reason: 'already_married' };
  }
  for (const other of citizens) {
    // V3.754: a self claim claims nobody.
    if (other.spouseId === other.id) continue;
    if (other.spouseId === a.id || other.spouseId === b.id) {
      return { ok: false, reason: 'already_married' };
    }
  }

  // Responsibility gate: at least one employed OR both have active CVs
  const employed = employedIds(citizens, totalMonths, cubes);
  const oneEmployed = isEmployed(a, employed) || isEmployed(b, employed);
  const bothActiveCv = a.cvFiled && b.cvFiled;
  if (!oneEmployed && !bothActiveCv) {
    return { ok: false, reason: 'no_work_or_cv' };
  }

  return { ok: true };
}

export interface MarryResult {
  ok: boolean;
  reason?: string;
  citizens: Citizen[];
  policeRecords: PoliceRecord[];
}

// Element 5.1 & 5.2: Executes a single validated marriage and appends one stamped PoliceRecord.
export function marryCitizens(
  citizens: Citizen[],
  idA: number,
  idB: number,
  totalMonths: number,
  policeRecords: PoliceRecord[],
  cubes: Cube[] = []
): MarryResult {
  const aOrig = citizens.find((c) => c.id === idA);
  const bOrig = citizens.find((c) => c.id === idB);

  const check = canMarry(aOrig, bOrig, citizens, totalMonths, undefined, cubes);
  if (!check.ok) {
    return {
      ok: false,
      reason: check.reason,
      citizens,
      policeRecords,
    };
  }

  const next: Citizen[] = citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));

  const a = next.find((c) => c.id === idA)!;
  const b = next.find((c) => c.id === idB)!;

  const headIds = getHousedHouseholdHeadIds(next, totalMonths, cubes);
  const aIsHousedHead = a.homeCubeId !== null && headIds.has(a.id);
  const bIsHousedHead = b.homeCubeId !== null && headIds.has(b.id);
  const employed = employedIds(next, totalMonths, cubes);
  const aEmployed = isEmployed(a, employed);
  const bEmployed = isEmployed(b, employed);

  // V3.267: the merged party is the couple plus the same dependent
  // children who move with them below. It may only be housed where
  // the FINAL occupancy fits the real house units on that land unit
  // (units × HOUSE_CAPACITY) — marriage no longer merges a family
  // over capacity just because one spouse heads the house.
  const dependentChildren = next.filter((child) => {
    if (child.id === a.id || child.id === b.id) return false;
    if (hasLivingSpouse(child, new Set(next.map((c) => c.id))) || headIds.has(child.id)) return false;
    return !!(
      child.parentIds &&
      (child.parentIds[0] === a.id ||
        child.parentIds[1] === a.id ||
        child.parentIds[0] === b.id ||
        child.parentIds[1] === b.id)
    );
  });
  const mergedParty = [a, b, ...dependentChildren];
  const mergedIds = new Set(mergedParty.map((c) => c.id));

  const unitsByCube = new Map<number, number>();
  for (const unit of getOwnedHouseUnits(cubes)) {
    unitsByCube.set(unit.cubeId, (unitsByCube.get(unit.cubeId) ?? 0) + 1);
  }
  const personsByCube = new Map<number, number>();
  for (const c of next) {
    if (c.homeCubeId !== null) {
      personsByCube.set(c.homeCubeId, (personsByCube.get(c.homeCubeId) ?? 0) + 1);
    }
  }
  const finalPersonsAt = (cubeId: number): number => {
    const alreadyThere = mergedParty.filter((c) => c.homeCubeId === cubeId).length;
    return (personsByCube.get(cubeId) ?? 0) - alreadyThere + mergedParty.length;
  };
  const fitsAt = (cubeId: number | null): cubeId is number => {
    if (cubeId === null) return false;
    const units = unitsByCube.get(cubeId) ?? 0;
    return units > 0 && finalPersonsAt(cubeId) <= units * HOUSE_CAPACITY;
  };

  let targetHouseholdId = getNextHouseholdId(next);
  let targetHomeCubeId: number | null = null;
  let coupleHoused = false;

  // Prefer the old order (employed housed head first), then either
  // spouse's current home — but only when the merged family fits.
  const preferredHomes: Array<number | null> = [];
  if (aEmployed && aIsHousedHead) preferredHomes.push(a.homeCubeId);
  if (bEmployed && bIsHousedHead) preferredHomes.push(b.homeCubeId);
  if (aIsHousedHead && !bEmployed) preferredHomes.push(a.homeCubeId);
  if (bIsHousedHead && !aEmployed) preferredHomes.push(b.homeCubeId);
  preferredHomes.push(a.homeCubeId, b.homeCubeId);

  for (const cubeId of preferredHomes) {
    if (!fitsAt(cubeId)) continue;
    targetHomeCubeId = cubeId;
    coupleHoused = true;
    if (cubeId === a.homeCubeId && aIsHousedHead) {
      targetHouseholdId = a.householdId;
    } else if (cubeId === b.homeCubeId && bIsHousedHead) {
      targetHouseholdId = b.householdId;
    }
    break;
  }

  // No current home fits: a free suitable house houses them now,
  // unless an earlier waiting family can itself fit a free place —
  // that family's turn is never jumped. V3.354: an earlier family
  // that fits nowhere keeps its request and priority in full, but
  // does not leave a place it cannot use empty. Otherwise the
  // couple waits with a shared request and the queue names the
  // measured reason (housingOffice.ts).
  if (!coupleHoused && cubes.length > 0) {
    let largestFree = 0;
    for (const [cubeId, units] of unitsByCube.entries()) {
      const free = units * HOUSE_CAPACITY - (personsByCube.get(cubeId) ?? 0);
      if (free > largestFree) largestFree = free;
    }
    const earlierFittingWaiting = getHousingQueue(next, totalMonths, cubes).some(
      (item) =>
        !mergedIds.has(item.applicantId) &&
        (item.spouseId === null || !mergedIds.has(item.spouseId)) &&
        item.householdSize <= largestFree
    );
    if (!earlierFittingWaiting) {
      // Best fit, as in the housing office: tightest suitable place
      // first, preserving larger free places for larger families.
      const freeCubeId = [...unitsByCube.keys()]
        .filter((cubeId) => fitsAt(cubeId))
        .sort((x, y) => {
          const freeX =
            (unitsByCube.get(x) ?? 0) * HOUSE_CAPACITY - finalPersonsAt(x);
          const freeY =
            (unitsByCube.get(y) ?? 0) * HOUSE_CAPACITY - finalPersonsAt(y);
          return freeX - freeY || x - y;
        })[0];
      if (freeCubeId !== undefined) {
        targetHomeCubeId = freeCubeId;
        coupleHoused = true;
      }
    }
  }

  // Without cube data we cannot prove a house fits; only an already
  // shared home whose occupancy does not grow is kept as-is.
  if (
    !coupleHoused &&
    cubes.length === 0 &&
    a.homeCubeId !== null &&
    mergedParty.every((c) => c.homeCubeId === a.homeCubeId)
  ) {
    targetHomeCubeId = a.homeCubeId;
    targetHouseholdId = a.householdId;
    coupleHoused = true;
  }

  a.spouseId = b.id;
  b.spouseId = a.id;
  a.marriedMonth = totalMonths;
  b.marriedMonth = totalMonths;

  a.householdId = targetHouseholdId;
  b.householdId = targetHouseholdId;
  a.homeCubeId = targetHomeCubeId;
  b.homeCubeId = targetHomeCubeId;

  // Bring any unmarried dependent children of either partner into the merged household
  for (const child of dependentChildren) {
    child.householdId = targetHouseholdId;
    child.homeCubeId = targetHomeCubeId;
  }

  // V3.736: hotel lodging merges with the household, like the
  // home — a tenant who married kept his room alone while spouse
  // and children were «بلا سكن», and a housed couple kept stale
  // hotel links. The whole party shares a standing hotel (either
  // slot, not degraded) only when final occupancy fits its units;
  // otherwise nobody in the party keeps a link (no split family,
  // the housing office re-lodges them together if a place fits).
  {
    let targetHotelCubeId: number | null = null;
    if (!coupleHoused && cubes.length === 0) {
      // Legacy callers without cubes cannot prove the hotel
      // stands; keep the party together on the recorded lodging.
      targetHotelCubeId =
        mergedParty.find((c) => c.hotelCubeId !== null)?.hotelCubeId ?? null;
    } else if (!coupleHoused) {
      const candidates = [...new Set(
        mergedParty.map((c) => c.hotelCubeId).filter((id) => id !== null)
      )] as number[];
      for (const cubeId of candidates) {
        const cube = cubes.find((c) => c.id === cubeId);
        if (!cube || cube.owner !== 'player' || cube.degraded) continue;
        const units = (cube.themeId === 'hotel' ? 1 : 0) +
          (cube.secondThemeId === 'hotel' ? 1 : 0);
        if (units === 0) continue;
        // V3.740: occupancy reads standing shelter — a housed
        // citizen's stale hotel link fills no room.
        const others = next.filter(
          (c) => !mergedIds.has(c.id) && isStandingHotelTenant(cubes, c, cubeId)
        ).length;
        if (others + mergedParty.length <= units * HOUSE_CAPACITY) {
          targetHotelCubeId = cubeId;
          break;
        }
      }
    }
    for (const member of mergedParty) {
      member.hotelCubeId = targetHotelCubeId;
      if (targetHotelCubeId !== null) member.inCamp = false;
    }
  }

  if (coupleHoused) {
    a.housingRequestMonth = null;
    b.housingRequestMonth = null;
  } else {
    // Auto-file ONE shared housing request on the lower-id spouse (preserving earliest wait if already waiting)
    const primary = a.id < b.id ? a : b;
    const secondary = primary.id === a.id ? b : a;
    const earliest =
      a.housingRequestMonth !== null && b.housingRequestMonth !== null
        ? Math.min(a.housingRequestMonth, b.housingRequestMonth)
        : (a.housingRequestMonth ?? b.housingRequestMonth ?? totalMonths);
    primary.housingRequestMonth = earliest;
    secondary.housingRequestMonth = null;
  }

  const husband = a.gender === 'm' ? a : b;
  const wife = a.gender === 'f' ? a : b;

  // V5 Prompt 5 Element 2: Both spouses record 'married' memory
  const marriedMemory = {
    month: totalMonths,
    kind: 'married' as const,
    cubeId: targetHomeCubeId,
    amount: null,
  };
  const aIdx = next.findIndex((c) => c.id === a.id);
  if (aIdx >= 0) next[aIdx] = addCitizenMemory(next[aIdx], marriedMemory);
  const bIdx = next.findIndex((c) => c.id === b.id);
  if (bIdx >= 0) next[bIdx] = addCitizenMemory(next[bIdx], marriedMemory);

  const nextRecords: PoliceRecord[] = [
    ...policeRecords,
    createPoliceRecord(
      totalMonths,
      'marriage',
      `عقد زواج ${husband.name} و${wife.name}`,
      [husband.id, wife.id]
    ),
  ];

  return {
    ok: true,
    citizens: next,
    policeRecords: nextRecords,
  };
}

export function countMarriageEligibleSingles(
  citizens: Citizen[],
  totalMonths: number,
  cubes: readonly Cube[] = []
): number {
  const employed = employedIds(citizens, totalMonths, cubes);
  const livingIds = new Set(citizens.map((c) => c.id));
  let count = 0;
  for (const c of citizens) {
    if (hasLivingSpouse(c, livingIds)) continue;
    if (ageYears(c, totalMonths) < MIN_MARRIAGE_AGE_YEARS) continue;
    if (isEmployed(c, employed) || c.cvFiled) count += 1;
  }
  return count;
}

export interface MarriageOfficeResult {
  citizens: Citizen[];
  policeRecords: PoliceRecord[];
  marriagesCount: number;
}

// Element 5.2: Monthly matching — minimize age gap, tie-break higher combined social, max 3/month
export function runMarriageOffice(
  citizens: Citizen[],
  totalMonths: number,
  policeRecords: PoliceRecord[],
  excludedCitizenIds?: ReadonlySet<number>,
  cubes: Cube[] = []
): MarriageOfficeResult {
  let currentCitizens = citizens;
  let currentRecords = policeRecords;

  // V3.349: the candidate pool is every single adult — canMarry is
  // the one responsibility gate (one employed OR both CVs filed).
  // The old per-person prefilter (each must be employed or have a
  // CV) was stricter than canMarry, so a pair the gate accepts —
  // employed groom, bride with neither job nor CV — could never be
  // matched by the office at all.
  const livingIds = new Set(currentCitizens.map((c) => c.id));
  const males = currentCitizens.filter(
    (c) =>
      c.gender === 'm' &&
      !hasLivingSpouse(c, livingIds) &&
      !(excludedCitizenIds?.has(c.id)) &&
      ageYears(c, totalMonths) >= MIN_MARRIAGE_AGE_YEARS
  );
  const females = currentCitizens.filter(
    (c) =>
      c.gender === 'f' &&
      !hasLivingSpouse(c, livingIds) &&
      !(excludedCitizenIds?.has(c.id)) &&
      ageYears(c, totalMonths) >= MIN_MARRIAGE_AGE_YEARS
  );

  interface PairCandidate {
    maleId: number;
    femaleId: number;
    ageGap: number;
    combinedSocial: number;
    minId: number;
    maxId: number;
  }

  const candidates: PairCandidate[] = [];
  for (const m of males) {
    const mAge = ageYears(m, totalMonths);
    for (const f of females) {
      if (!canMarry(m, f, currentCitizens, totalMonths, excludedCitizenIds, cubes).ok) continue;
      const fAge = ageYears(f, totalMonths);
      candidates.push({
        maleId: m.id,
        femaleId: f.id,
        ageGap: Math.abs(mAge - fAge),
        combinedSocial: m.attrs.social + f.attrs.social
          + needEffectPoints(m, totalMonths, 'social_marriage')
          + needEffectPoints(f, totalMonths, 'social_marriage'), // V3.148 wool clothing -> social/marriage, capped recent purchase
        minId: Math.min(m.id, f.id),
        maxId: Math.max(m.id, f.id),
      });
    }
  }

  candidates.sort((a, b) => {
    if (a.ageGap !== b.ageGap) return a.ageGap - b.ageGap;
    if (b.combinedSocial !== a.combinedSocial) {
      return b.combinedSocial - a.combinedSocial;
    }
    if (a.minId !== b.minId) return a.minId - b.minId;
    return a.maxId - b.maxId;
  });

  const marriedThisPass = new Set<number>();
  let marriagesCount = 0;

  for (const pair of candidates) {
    if (marriagesCount >= MAX_MARRIAGES_PER_MONTH) break;
    if (marriedThisPass.has(pair.maleId) || marriedThisPass.has(pair.femaleId)) {
      continue;
    }
    const res = marryCitizens(
      currentCitizens,
      pair.maleId,
      pair.femaleId,
      totalMonths,
      currentRecords,
      cubes
    );
    if (res.ok) {
      currentCitizens = res.citizens;
      currentRecords = res.policeRecords;
      marriedThisPass.add(pair.maleId);
      marriedThisPass.add(pair.femaleId);
      marriagesCount += 1;
    }
  }

  return {
    citizens: currentCitizens,
    policeRecords: currentRecords,
    marriagesCount,
  };
}

// ---------------------------------------------------------------------------
// V3.349: family-formation honesty view. The marriage tab used to show
// only countMarriageEligibleSingles — single adults who individually
// pass the age + work/CV gate — as «المؤهلون للزواج حالياً», even when
// none of them could actually marry anyone (only siblings available,
// no single of the other gender, or the responsibility gate failing
// for every pair), and it never declared that marriages happen in
// month-end processing, at most MAX_MARRIAGES_PER_MONTH per month.
// This view counts possible pairs through the same canMarry gate the
// office matches with, and names why each single without a possible
// partner is still waiting. Numbers unchanged: age 18+, one employed
// or both CVs, max 3 marriages/month.
// ---------------------------------------------------------------------------

export interface MarriageFormationView {
  singleAdults: number;
  singleMales: number;
  singleFemales: number;
  /** Single adults passing the individual age + work/CV gate. */
  individuallyEligible: number;
  /** Pairs canMarry actually accepts right now. */
  possiblePairs: number;
  /** Singles with at least one possible partner. */
  withPossiblePartner: number;
  withoutPossiblePartner: number;
  /** No single adult of the other gender at all. */
  noOppositeSingle: number;
  /** Every single of the other gender is a close relative. */
  onlyRelatives: number;
  /** Non-relative singles exist but the work/CV gate fails each pair. */
  responsibilityBlocked: number;
  /** Blocked for another recorded reason (e.g. stale spouse link). */
  blockedOther: number;
  maxPerMonth: number;
  linesAr: string[];
}

export function marriageFormationView(
  citizens: Citizen[],
  totalMonths: number,
  cubes: readonly Cube[] = []
): MarriageFormationView {
  const livingIds = new Set(citizens.map((c) => c.id));
  const singles = citizens.filter(
    (c) =>
      !hasLivingSpouse(c, livingIds) &&
      ageYears(c, totalMonths) >= MIN_MARRIAGE_AGE_YEARS
  );
  const males = singles.filter((c) => c.gender === 'm');
  const females = singles.filter((c) => c.gender === 'f');

  let possiblePairs = 0;
  const partnerIds = new Set<number>();
  const reasonsBySingle = new Map<number, string[]>();
  for (const m of males) {
    for (const f of females) {
      const check = canMarry(m, f, citizens, totalMonths, undefined, cubes);
      if (check.ok) {
        possiblePairs += 1;
        partnerIds.add(m.id);
        partnerIds.add(f.id);
      } else {
        const reason = check.reason ?? 'unknown';
        for (const id of [m.id, f.id]) {
          const arr = reasonsBySingle.get(id);
          if (arr) arr.push(reason);
          else reasonsBySingle.set(id, [reason]);
        }
      }
    }
  }

  let noOppositeSingle = 0;
  let onlyRelatives = 0;
  let responsibilityBlocked = 0;
  let blockedOther = 0;
  for (const single of singles) {
    if (partnerIds.has(single.id)) continue;
    const opposite = single.gender === 'm' ? females : males;
    if (opposite.length === 0) {
      noOppositeSingle += 1;
      continue;
    }
    const reasons = reasonsBySingle.get(single.id) ?? [];
    if (reasons.length > 0 && reasons.every((r) => r === 'close_relative')) {
      onlyRelatives += 1;
    } else if (reasons.includes('no_work_or_cv')) {
      responsibilityBlocked += 1;
    } else {
      blockedOther += 1;
    }
  }

  const withPossiblePartner = partnerIds.size;
  const withoutPossiblePartner = singles.length - withPossiblePartner;
  const individuallyEligible = countMarriageEligibleSingles(
    citizens,
    totalMonths,
    cubes
  );

  const linesAr = [
    // V3.2007: total counts single adults directly («2 أعزبان
    // بالغان»), not a fixed plural predicate before citizens.
    `${singleAdultsCountAr(singles.length)} (${menCountAr(males.length)} و${womenCountAr(females.length)})`,
    // V3.1988: pronoun agrees with the count («لهما شريك ممكن 2
    // مواطنان»); zero keeps the plural («لهم … 0 مواطن»).
    `${withPossiblePartner === 0 ? 'لهم' : forThemAr(withPossiblePartner)} شريك ممكن ${citizensCountAr(withPossiblePartner)} من ${possiblePairsObjectCountAr(possiblePairs)}.`,
    `الزواج آخر الشهر، بحد أقصى ${contractsCountAr(MAX_MARRIAGES_PER_MONTH)}.`,
    'مش كل الشركاء يتزوجون بشهر واحد، بلا معاد مضمون.',
    `الشرط: سن ${MIN_MARRIAGE_AGE_YEARS}+ وشغل أو سيرتان نشطتان.`,
    'القرايب القريبون ما يتجوزوش.',
  ];
  if (withoutPossiblePartner > 0) {
    const parts: string[] = [];
    if (noOppositeSingle > 0) {
      parts.push(`${citizensCountAr(noOppositeSingle)} مفيش أعزب بالغ من الجنس التاني ${forThemAr(noOppositeSingle)}`);
    }
    if (onlyRelatives > 0) {
      // V3.2020: «اللي موجود/موجودان/موجودين» agrees with the
      // count, like the tail pronoun (V3.1980).
      parts.push(`${citizensCountAr(onlyRelatives)} اللي ${presentAr(onlyRelatives)} من الجنس التاني ${theirCloseRelativesAr(onlyRelatives)}`);
    }
    if (responsibilityBlocked > 0) {
      parts.push(
        `${citizensCountAr(responsibilityBlocked)} شرط الشغل أو السيرة الذاتية غير متوفر`
      );
    }
    if (blockedOther > 0) {
      parts.push(`${citizensCountAr(blockedOther)} ${preventingThemAr(blockedOther)} سبب مسجل تاني في ${theirRecordsAr(blockedOther)}`);
    }
    // V3.2008: eligible predicate agrees with its count
    // («مؤهلان فرديًا 2 مواطنان»), not a fixed plural.
    linesAr.push(
      `بلا شريك ممكن ${citizensCountAr(withoutPossiblePartner)}، ${countedVerbAr(individuallyEligible, 'مؤهل', 'مؤهلان', 'مؤهلون')} فرديًا ${citizensCountAr(individuallyEligible)}.`
    );
    for (const part of parts) linesAr.push(part);
  }

  return {
    singleAdults: singles.length,
    singleMales: males.length,
    singleFemales: females.length,
    individuallyEligible,
    possiblePairs,
    withPossiblePartner,
    withoutPossiblePartner,
    noOppositeSingle,
    onlyRelatives,
    responsibilityBlocked,
    blockedOther,
    maxPerMonth: MAX_MARRIAGES_PER_MONTH,
    linesAr,
  };
}
