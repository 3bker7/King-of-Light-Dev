import { HOUSE_CAPACITY } from './constants';
import { MIN_WORK_SEEKING_AGE_YEARS, ageYears } from './citizens';
import type { Citizen, Cube } from './types';

// V3.720: housed = standing house (any slot, player land; a
// degraded house keeps its residents, V3.702 law) — a stale home
// id on a farm/foreign plot no longer makes a housed head who is
// skipped by the housing queue and loses his request. A hotel
// tenant is sheltered but NOT a housed head: his housing request
// is preserved by design. Legacy callers without cubes keep the
// raw-record reading.
// Derived helper (never stored separately): identifies which citizens currently head a housed household.
// In a housed household (standing house):
// - If a married couple lives in the household, the founding married couple (lowest id pair) are co-heads.
// - Otherwise, the eldest adult (age >= 15, tie-break lowest id) is the head.
export function getHousedHouseholdHeadIds(
  citizens: Citizen[],
  totalMonths: number,
  cubes?: Cube[]
): Set<number> {
  const cubeById = cubes ? new Map(cubes.map((c) => [c.id, c])) : null;
  const isHoused = (c: Citizen): boolean => {
    if (c.homeCubeId === null) return false;
    if (!cubeById) return true;
    const home = cubeById.get(c.homeCubeId);
    return !!home && home.owner === 'player' &&
      (home.themeId === 'house' || home.secondThemeId === 'house');
  };
  const byHousehold = new Map<number, Citizen[]>();
  const byId = new Map<number, Citizen>();

  for (const c of citizens) {
    byId.set(c.id, c);
    if (!isHoused(c)) continue;
    const arr = byHousehold.get(c.householdId);
    if (arr) arr.push(c);
    else byHousehold.set(c.householdId, [c]);
  }

  const headIds = new Set<number>();

  for (const [, members] of byHousehold.entries()) {
    // Check for married couples inside this housed household
    const couples: Array<[Citizen, Citizen]> = [];
    const seen = new Set<number>();
    for (const m of members) {
      // V3.762: a self spouseId is no marriage (V3.753 law) — he
      // must not pair with himself and strip the elder housed
      // member of headship into the housing queue.
      if (seen.has(m.id) || m.spouseId === null || m.spouseId === m.id) continue;
      const spouse = byId.get(m.spouseId);
      if (
        spouse &&
        spouse.spouseId === m.id &&
        spouse.householdId === m.householdId &&
        isHoused(spouse)
      ) {
        seen.add(m.id);
        seen.add(spouse.id);
        couples.push(m.id < spouse.id ? [m, spouse] : [spouse, m]);
      }
    }

    if (couples.length > 0) {
      couples.sort((a, b) => a[0].id - b[0].id);
      headIds.add(couples[0][0].id);
      headIds.add(couples[0][1].id);
      continue;
    }

    // Single-adult housed household: eldest member aged >= 15 (fallback eldest member)
    const adults = members.filter((m) => ageYears(m, totalMonths) >= 15);
    const pool = adults.length > 0 ? adults : members;
    pool.sort((a, b) => {
      const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
      return ageDiff !== 0 ? ageDiff : a.id - b.id;
    });
    if (pool.length > 0) {
      headIds.add(pool[0].id);
    }
  }

  return headIds;
}

// Derived count of housed households (Element 4 / H4: always derived from citizens)
export function countHousedHouseholds(
  citizens: Citizen[],
  totalMonths: number,
  cubes?: Cube[]
): number {
  const headIds = getHousedHouseholdHeadIds(citizens, totalMonths, cubes);
  const hhIds = new Set<number>();
  for (const c of citizens) {
    if (headIds.has(c.id)) {
      hhIds.add(c.householdId);
    }
  }
  return hhIds.size;
}

export interface AgingMilestonesResult {
  citizens: Citizen[];
  cvsFiled: number;
  housingRequestsFiled: number;
}

// Element 2.2: Exact integer milestone checks.
// Also clears stale homeCubeId if a house cube was demolished so homeless families enter the queue.
export function runAgingAndMilestones(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number
): AgingMilestonesResult {
  const houseSlotsByCube = new Map<number, number>();
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    let count = 0;
    if (cube.themeId === 'house') count += 1;
    if (cube.secondThemeId === 'house') count += 1;
    if (count > 0) houseSlotsByCube.set(cube.id, count);
  }

  // FIX 2 companion (complaints bundle): the eviction cap follows the
  // SAME person-capacity the housing office grants by — a cube with U
  // house units holds U × HOUSE_CAPACITY persons, counted across
  // households in householdId order. The old rule cut at U households
  // and would have evicted every multi-household grant the office had
  // just made. One documented deviation from the literal spec wording:
  // the FIRST household on a real house cube is always kept, even if
  // it grew past the cap by births in place — a family is never thrown
  // out for having a baby; the cube is simply full after them. A cube
  // with zero house units (demolished / never a house) keeps nobody,
  // exactly as before.
  const householdsByCube = new Map<number, Map<number, number>>();
  for (const c of citizens) {
    if (c.homeCubeId === null) continue;
    let perHousehold = householdsByCube.get(c.homeCubeId);
    if (!perHousehold) {
      perHousehold = new Map<number, number>();
      householdsByCube.set(c.homeCubeId, perHousehold);
    }
    perHousehold.set(
      c.householdId,
      (perHousehold.get(c.householdId) ?? 0) + 1
    );
  }
  const allowedHouseholdsByCube = new Map<number, Set<number>>();
  for (const [cubeId, perHousehold] of householdsByCube.entries()) {
    const cap = (houseSlotsByCube.get(cubeId) ?? 0) * HOUSE_CAPACITY;
    const sorted = [...perHousehold.entries()].sort((a, b) => a[0] - b[0]);
    const allowed = new Set<number>();
    let persons = 0;
    for (const [hhId, count] of sorted) {
      if (persons + count <= cap) {
        allowed.add(hhId);
        persons += count;
      } else if (allowed.size === 0 && cap > 0) {
        // Incumbent household that grew in place past the cap.
        allowed.add(hhId);
        persons += count;
      }
    }
    allowedHouseholdsByCube.set(cubeId, allowed);
  }

  const next: Citizen[] = citizens.map((c) => {
    const allowed =
      c.homeCubeId !== null
        ? allowedHouseholdsByCube.get(c.homeCubeId)?.has(c.householdId) ?? false
        : false;
    return {
      ...c,
      homeCubeId: allowed ? c.homeCubeId : null,
      attrs: { ...c.attrs },
      parentIds: c.parentIds
        ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
        : null,
    };
  });

  const headIds = getHousedHouseholdHeadIds(next, totalMonths);
  const byId = new Map<number, Citizen>();
  for (const c of next) byId.set(c.id, c);

  let cvsFiled = 0;
  let housingRequestsFiled = 0;

  for (const c of next) {
    const age = ageYears(c, totalMonths);

    // Milestone 1: Reaching adulthood -> file CV once (Labor Office)
    if (age >= MIN_WORK_SEEKING_AGE_YEARS && !c.cvFiled) {
      c.cvFiled = true;
      c.cvFiledMonth = totalMonths;
      cvsFiled += 1;
    }

    // Milestone 2: Reaching age 15 -> eligible for independent housing request if not a housed head
    if (age >= 15 && c.housingRequestMonth === null && !headIds.has(c.id)) {
      // If married, ensure only ONE spouse carries the couple's housing request
      const spouse = c.spouseId !== null ? byId.get(c.spouseId) : undefined;
      if (spouse && spouse.spouseId === c.id) {
        if (spouse.housingRequestMonth !== null) continue;
        // Let the lower-id spouse hold the shared request so couples never double-file
        if (c.id > spouse.id && ageYears(spouse, totalMonths) >= 15 && !headIds.has(spouse.id)) {
          continue;
        }
      }
      c.housingRequestMonth = totalMonths;
      housingRequestsFiled += 1;
    }
  }

  return {
    citizens: next,
    cvsFiled,
    housingRequestsFiled,
  };
}
