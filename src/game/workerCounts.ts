// Single source of truth for every worker number the player sees
// (playtest fix, 2026-12-09).
//
// The playtest found three different «worker» counts on three
// screens, each computed its own way:
//   - Palace labor office counted citizens by jobThemeId alone, so a
//     stale theme on a demolished/repurposed building still counted.
//   - The Inspector header showed computeStaffing's abstract
//     all-or-nothing slot capacity («employed» even when no named
//     citizen was seated yet, 0 for a half-crewed slot).
//   - The building card listed the strict registry triple
//     (jobCubeId + jobSlot + jobThemeId).
// All three now read THIS module, which names each quantity for
// what it is instead of calling all of them «العمال»:
//   - needed:           seats the standing buildings require
//                       (THEMES[theme].workers, player-owned slots).
//   - registered:       named citizens actually seated, validated
//                       against the live cube/slot/theme triple.
//   - staffedCapacity:  seats in slots the production engine counts
//                       as staffed (computeStaffing) — an engine
//                       truth, labelled as capacity, never as people.
//   - vacant:           needed - seated in standing buildings
//                       (V3.603), floored at 0.
// Pure and deterministic: no Date.now, no randomness, no mutation.

import { MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE, THEMES } from './constants';
import { computeStaffing, makeSlotKey } from './production';
import type { Citizen, Cube, SlotIndex, ThemeId } from './types';

export interface EmploymentCounts {
  /** Named citizens in a real, currently valid seat. */
  registered: number;
  registeredIds: ReadonlySet<number>;
  /** Registered holders aged 18..64 (the employment denominator). */
  registeredWorkingAge: number;
  /** Unique citizens aged 18..64. */
  workingAge: number;
  /**
   * Working-age citizens without a working seat (V3.680): a
   * registered seat in a degraded stopped workplace is no work
   * and no wage, so its holder is unemployed here exactly as in
   * the labor office (V3.679).
   */
  unemployed: number;
  /** Working-seat holders aged 18..64 / workingAge, 0 when nobody is working-age. */
  employmentRate: number;
  /** Job records that do not describe a real current seat. */
  staleRecords: number;
}

export interface WorkerCounts extends EmploymentCounts {
  /** Appointed citizens actually working (standing workplace). */
  working: number;
  /** Working citizens per theme (standing workplace only), descending. */
  workingByTheme: Array<[ThemeId, number]>;
  needed: number;
  staffedCapacity: number;
  vacant: number;
  /** Registered workers per theme (live triple only), descending. */
  byTheme: Array<[ThemeId, number]>;
  /** Registered workers per slot key (`${cubeId}:${slot}`). */
  bySlot: Map<string, Citizen[]>;
}

function slotThemeOf(cube: Cube, slot: SlotIndex): ThemeId | null {
  return slot === 0 ? cube.themeId : cube.secondThemeId;
}

const WORKING_AGE_MIN = 18;
const WORKING_AGE_MAX_EXCLUSIVE = MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE;

/**
 * V3.258: the one employment source for the population panel, civil
 * registry, satisfaction and stars. Presence of jobCubeId or
 * employerId alone is not work: the building must still be the
 * player's, the slot/specialty must match, a private seat must name
 * its living owner (never the holder or the owner's spouse), a
 * crown seat must not claim a private employer, the holder must be
 * an adult, and a crew cannot exceed THEMES[theme].workers.
 * totalMonths is the state's month counter; age in this game is
 * totalMonths - birthMonth years despite the field name. Callers
 * that cannot supply it (legacy tests) skip only the age gate.
 */
export function computeEmploymentCounts(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): EmploymentCounts & {
  byTheme: Array<[ThemeId, number]>;
  bySlot: Map<string, Citizen[]>;
} {
  const cubeById = new Map<number, Cube>();
  for (const cube of cubes) cubeById.set(cube.id, cube);
  const citizenById = new Map<number, Citizen>();
  for (const citizen of citizens) {
    if (!citizenById.has(citizen.id)) citizenById.set(citizen.id, citizen);
  }
  const ageOf = (citizen: Citizen): number | null =>
    typeof totalMonths === 'number' && Number.isFinite(totalMonths)
      ? Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth)
      : null;
  const isWorkingAge = (citizen: Citizen): boolean => {
    const age = ageOf(citizen);
    return age === null ||
      (age >= WORKING_AGE_MIN && age < WORKING_AGE_MAX_EXCLUSIVE);
  };

  const bySlot = new Map<string, Citizen[]>();
  const byThemeMap = new Map<ThemeId, number>();
  const registeredIds = new Set<number>();
  const seenJobIds = new Set<number>();
  let staleRecords = 0;

  for (const citizen of citizens) {
    const hasRecord =
      citizen.jobCubeId !== null ||
      citizen.jobThemeId !== null ||
      typeof citizen.employerId === 'number';
    if (!hasRecord) continue;
    if (seenJobIds.has(citizen.id)) {
      staleRecords += 1;
      continue;
    }
    seenJobIds.add(citizen.id);

    const age = ageOf(citizen);
    const slot = citizen.jobSlot;
    const cube =
      citizen.jobCubeId === null ? undefined : cubeById.get(citizen.jobCubeId);
    const themeId = citizen.jobThemeId;
    let live =
      (age === null || (age >= WORKING_AGE_MIN && age < WORKING_AGE_MAX_EXCLUSIVE)) &&
      cube !== undefined &&
      cube.owner === 'player' &&
      (slot === 0 || slot === 1) &&
      themeId !== null &&
      slotThemeOf(cube, slot) === themeId &&
      (THEMES[themeId]?.workers ?? 0) > 0;
    if (live && cube && themeId && (slot === 0 || slot === 1)) {
      if (typeof cube.privateOwnerId === 'number') {
        const owner = citizenById.get(cube.privateOwnerId);
        live =
          slot === 0 &&
          owner !== undefined &&
          citizen.employerId === cube.privateOwnerId &&
          citizen.id !== cube.privateOwnerId &&
          citizen.spouseId !== cube.privateOwnerId &&
          owner.spouseId !== citizen.id;
      } else {
        live = citizen.employerId == null;
      }
      if (live) {
        const key = makeSlotKey(cube.id, slot);
        const seated = bySlot.get(key)?.length ?? 0;
        live = seated < THEMES[themeId].workers;
      }
    }
    if (!live || !cube || !themeId || (slot !== 0 && slot !== 1)) {
      staleRecords += 1;
      continue;
    }
    registeredIds.add(citizen.id);
    const key = makeSlotKey(cube.id, slot);
    const list = bySlot.get(key);
    if (list) list.push(citizen);
    else bySlot.set(key, [citizen]);
    byThemeMap.set(themeId, (byThemeMap.get(themeId) ?? 0) + 1);
  }

  const workingAgeIds = new Set<number>();
  for (const citizen of citizens) {
    if (isWorkingAge(citizen)) workingAgeIds.add(citizen.id);
  }
  let registeredWorkingAge = 0;
  for (const id of registeredIds) {
    if (workingAgeIds.has(id)) registeredWorkingAge += 1;
  }
  const workingAge = workingAgeIds.size;
  // V3.680: unemployment and the employment rate read working
  // seats only (registered seat in a standing non-degraded
  // workplace, V3.611 law) — a stopped holder produces nothing
  // and is paid no wage, so he must not inflate the rate that
  // feeds the registry, dashboard, advisor, stars and the
  // satisfaction weakest-basic cap.
  let workingWorkingAge = 0;
  for (const [key, seated] of bySlot) {
    const cube = cubeById.get(Number(key.split(':')[0]));
    if (!cube || cube.owner !== 'player' || cube.degraded) continue;
    for (const citizen of seated) {
      if (workingAgeIds.has(citizen.id)) workingWorkingAge += 1;
    }
  }

  return {
    registered: registeredIds.size,
    registeredIds,
    registeredWorkingAge,
    workingAge,
    unemployed: Math.max(0, workingAge - workingWorkingAge),
    employmentRate: workingAge > 0 ? workingWorkingAge / workingAge : 0,
    staleRecords,
    byTheme: Array.from(byThemeMap.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    ),
    bySlot,
  };
}

/**
 * V3.611: citizens actually working — a registered seat in a
 * standing (non-degraded) workplace. Open-goal employment reads
 * this, never raw job records: a degraded stopped building, a
 * demolished workplace or a child holder is not employment.
 */
export function workingCitizenIds(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): ReadonlySet<number> {
  const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
  const cubeById = new Map(cubes.map((c) => [c.id, c]));
  const working = new Set<number>();
  for (const [key, seated] of employment.bySlot) {
    const cube = cubeById.get(Number(key.split(':')[0]));
    if (cube && cube.owner === 'player' && !cube.degraded) {
      for (const citizen of seated) working.add(citizen.id);
    }
  }
  return working;
}

export function countWorkingCitizens(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): number {
  return workingCitizenIds(cubes, citizens, totalMonths).size;
}

/**
 * V3.641: private employees actually working — a registered seat
 * (live owner, slot/theme match, adult) in a standing non-degraded
 * private workplace. Kingdom-path evidence reads this, never raw
 * employerId: a degraded stopped building, a demolished or
 * repurposed workplace, or a child holder is not private-sector
 * strength.
 */
export function countWorkingPrivateEmployees(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): number {
  const working = workingCitizenIds(cubes, citizens, totalMonths);
  let n = 0;
  for (const citizen of citizens) {
    if (working.has(citizen.id) && typeof citizen.employerId === 'number') {
      n += 1;
    }
  }
  return n;
}

/**
 * V3.656: private employees actually working at one project cube —
 * the per-employee activity tax reads this, never raw employer
 * records: a degraded stopped project, a child holder, a
 * repurposed-theme or second-slot record, or the owner seated as
 * his own employee carries no taxed activity.
 */
export function countWorkingPrivateEmployeesAtCube(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  cubeId: number,
  totalMonths?: number
): number {
  const working = workingCitizenIds(cubes, citizens, totalMonths);
  let n = 0;
  for (const citizen of citizens) {
    if (
      working.has(citizen.id) &&
      citizen.jobCubeId === cubeId &&
      typeof citizen.employerId === 'number'
    ) {
      n += 1;
    }
  }
  return n;
}

/**
 * V3.645: palace guards actually on duty — a registered seat in a
 * standing non-degraded palace. «حرس القصر» counts read this, never
 * raw jobThemeId: a degraded stopped palace, a demolished or
 * repurposed workplace, or a child holder is not guard duty.
 */
export function countWorkingPalaceGuards(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): number {
  const working = workingCitizenIds(cubes, citizens, totalMonths);
  let n = 0;
  for (const citizen of citizens) {
    if (working.has(citizen.id) && citizen.jobThemeId === 'palace') {
      n += 1;
    }
  }
  return n;
}

export function computeWorkerCounts(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  population: number,
  totalMonths?: number
): WorkerCounts {
  let needed = 0;
  for (const cube of cubes) {
    // V3.581: a degraded stopped building hires nobody, so its
    // crew posts are not needed/vacant seats (staffing V3.576,
    // newcomer seats V3.561, wage market V3.579 read standing only).
    if (cube.owner !== 'player' || cube.degraded) continue;
    for (const slot of [0, 1] as const) {
      const themeId = slotThemeOf(cube, slot);
      if (themeId) needed += THEMES[themeId]?.workers ?? 0;
    }
  }

  const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
  const staffing = computeStaffing(
    [...cubes],
    population,
    [...citizens]
  );
  // V3.603: vacant is a standing-seat quantity — a worker seated
  // in a degraded stopped building keeps his registered job, but
  // he fills no standing seat, so he must not hide a standing
  // building's real vacancy (needed already reads standing only).
  const cubeById = new Map(cubes.map((c) => [c.id, c]));
  let seatedStanding = 0;
  // V3.681: appointed and holders-by-theme read working seats only
  // (V3.611 law) — a registered holder in a degraded stopped
  // workplace works nothing and is paid no wage, so «المعيّنون»
  // against needed (standing only) must not count him, exactly as
  // the labor office counts appointed (V3.679).
  const workingByThemeMap = new Map<ThemeId, number>();
  for (const [key, seated] of employment.bySlot) {
    const cube = cubeById.get(Number(key.split(':')[0]));
    if (cube && cube.owner === 'player' && !cube.degraded) {
      seatedStanding += seated.length;
      for (const citizen of seated) {
        if (citizen.jobThemeId) {
          workingByThemeMap.set(
            citizen.jobThemeId,
            (workingByThemeMap.get(citizen.jobThemeId) ?? 0) + 1
          );
        }
      }
    }
  }

  return {
    ...employment,
    working: seatedStanding,
    workingByTheme: Array.from(workingByThemeMap.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    ),
    needed,
    staffedCapacity: staffing.totalWorkersEmployed,
    vacant: Math.max(0, needed - seatedStanding),
  };
}

/**
 * V3.682: the slot roster heading names the stop — registered
 * holders in a degraded building work nothing and are paid no
 * wage (V3.611 law), so «العاملون هنا» must not claim them.
 */
export function slotCrewLabelAr(degraded: boolean): string {
  return degraded ? 'شغلهم واقف صيانة هنا' : 'العاملون هنا';
}

/**
 * V3.683: who may show as visible townsfolk reads working seats
 * only — a registered holder in a degraded stopped workplace is
 * bound as no worker body (V3.664), so preferring jobCubeId===null
 * also deprioritised him as townsfolk and he could vanish from
 * the street. Anyone not actually working is a candidate; working
 * citizens keep their worker bodies.
 */
export function isTownsfolkCandidate(
  citizen: { id: number },
  workingIds: ReadonlySet<number>
): boolean {
  return !workingIds.has(citizen.id);
}

/** The strict slot roster every building card must show. */
export function workersAtSlot(
  counts: WorkerCounts,
  cubeId: number,
  slot: SlotIndex
): Citizen[] {
  return counts.bySlot.get(makeSlotKey(cubeId, slot)) ?? [];
}

/**
 * V3.663: registered crew actually working one slot — chain pace
 * reads this, never raw slot records: the private owner's spouse,
 * a dead-employer record, the owner as his own employee, or a
 * crown record claiming a private employer bends no pace.
 */
export function registeredWorkersAtSlot(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  cubeId: number,
  slot: SlotIndex,
  totalMonths?: number
): Citizen[] {
  const cube = cubes.find((c) => c.id === cubeId);
  if (!cube || cube.owner !== 'player' || cube.degraded) return [];
  const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
  return employment.bySlot.get(makeSlotKey(cubeId, slot)) ?? [];
}
