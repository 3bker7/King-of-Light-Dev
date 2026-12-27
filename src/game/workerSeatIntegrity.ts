// Worker Seat Integrity (V3.2751, slice 10).
//
// One pure audit of every job record against the seat law
// the rest of the game already applies (hydrate sanitizer,
// laborOffice crew extraction, workerCounts, payroll):
//   - a seat is (jobCubeId, jobSlot); jobSlot 0 reads the
//     cube's themeId, jobSlot 1 reads secondThemeId — a
//     shop worker on a signal_tower cube at slot 1 is
//     seated on the shop, not mismatched;
//   - a seat holds a CREW of up to THEMES[theme].workers
//     citizens (farm/wheat_farm/palace: 2) — two citizens
//     on one seat is a full crew, not a duplicate; only a
//     claimant beyond crew capacity is over-crew;
//   - private seats are slot 0 with employerId naming the
//     living owner; crown seats carry no employer;
//   - holders are working age (18..64) when the kingdom
//     month is supplied.
// The 2026-12-25 measurement that opened this slice read
// neither rule: it counted secondTheme seats as wrong
// theme (2/10) and full crews as duplicate seats (3).
// Corrected: wrong 0/10, duplicates 0 — id2/id5 stay, the
// 117/140/130 crews stay. This audit exists so the next
// measurement cannot repeat that: window.__noorWorkerSeats
// (App) returns it for the live state. Pure, deterministic,
// no mutation, no economy/save effect.
import { MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE, THEMES } from './constants';
import type { Citizen, Cube, SlotIndex, ThemeId } from './types';

export interface SeatViolation {
  citizenId: number;
  cubeId: number | null;
  slot: SlotIndex | null;
  jobThemeId: ThemeId | null;
  slotThemeId: ThemeId | null;
  detail: string;
}

export interface SeatCrew {
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  crewIds: number[];
  crewCapacity: number;
  full: boolean;
}

export interface WorkerSeatAudit {
  seated: number;
  seats: SeatCrew[];
  wrongTheme: SeatViolation[];
  emptyCube: SeatViolation[];
  overCrew: SeatViolation[];
  dangling: SeatViolation[];
}

const WORKING_AGE_MIN = 18;

export function auditWorkerSeats(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  totalMonths?: number
): WorkerSeatAudit {
  const cubeById = new Map<number, Cube>();
  for (const cube of cubes) cubeById.set(cube.id, cube);
  const citizenById = new Map<number, Citizen>();
  for (const citizen of citizens) {
    if (!citizenById.has(citizen.id)) citizenById.set(citizen.id, citizen);
  }

  const wrongTheme: SeatViolation[] = [];
  const emptyCube: SeatViolation[] = [];
  const overCrew: SeatViolation[] = [];
  const dangling: SeatViolation[] = [];
  const crewByKey = new Map<string, SeatCrew>();
  const seenIds = new Set<number>();
  let seated = 0;

  const ordered = [...citizens].sort((a, b) => a.id - b.id);
  for (const citizen of ordered) {
    const hasRecord =
      citizen.jobCubeId !== null ||
      citizen.jobThemeId !== null ||
      citizen.jobSlot != null ||
      typeof citizen.employerId === 'number';
    if (!hasRecord) continue; // explicit unemployment is lawful

    const slot: SlotIndex | null =
      citizen.jobSlot === 0 || citizen.jobSlot === 1
        ? citizen.jobSlot
        : null;
    const cube =
      citizen.jobCubeId === null
        ? undefined
        : cubeById.get(citizen.jobCubeId);
    const slotThemeId: ThemeId | null =
      cube && slot !== null
        ? slot === 0
          ? cube.themeId
          : cube.secondThemeId
        : null;
    const base = {
      citizenId: citizen.id,
      cubeId: citizen.jobCubeId,
      slot,
      jobThemeId: citizen.jobThemeId,
      slotThemeId,
    };

    if (seenIds.has(citizen.id)) {
      dangling.push({ ...base, detail: 'duplicate citizen record' });
      continue;
    }
    seenIds.add(citizen.id);

    if (
      citizen.jobCubeId === null ||
      citizen.jobThemeId === null ||
      slot === null ||
      !cube
    ) {
      dangling.push({
        ...base,
        detail: !cube && citizen.jobCubeId !== null
          ? 'job cube missing'
          : 'partial job record (cube/slot/theme)',
      });
      continue;
    }
    if (cube.owner !== 'player') {
      dangling.push({ ...base, detail: 'job cube not player-owned' });
      continue;
    }
    if (
      typeof totalMonths === 'number' &&
      Number.isFinite(totalMonths)
    ) {
      const age = Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth);
      if (age < WORKING_AGE_MIN || age >= MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE) {
        dangling.push({ ...base, detail: `holder age ${age} outside working age` });
        continue;
      }
    }
    if (slotThemeId === null) {
      emptyCube.push({
        ...base,
        detail: `slot ${slot} of cube ${cube.id} has no theme`,
      });
      continue;
    }
    if (slotThemeId !== citizen.jobThemeId) {
      wrongTheme.push({
        ...base,
        detail: `job ${citizen.jobThemeId} on slot theme ${slotThemeId}`,
      });
      continue;
    }
    const capacity = THEMES[citizen.jobThemeId]?.workers ?? 0;
    if (capacity <= 0) {
      dangling.push({ ...base, detail: 'theme employs nobody' });
      continue;
    }
    if (typeof cube.privateOwnerId === 'number') {
      const owner = citizenById.get(cube.privateOwnerId);
      if (
        slot !== 0 ||
        !owner ||
        citizen.employerId !== cube.privateOwnerId ||
        citizen.id === cube.privateOwnerId ||
        citizen.spouseId === cube.privateOwnerId ||
        owner.spouseId === citizen.id
      ) {
        dangling.push({ ...base, detail: 'private seat employer mismatch' });
        continue;
      }
    } else if (citizen.employerId != null) {
      dangling.push({ ...base, detail: 'crown seat claims an employer' });
      continue;
    }

    const key = `${cube.id}:${slot}`;
    let crew = crewByKey.get(key);
    if (!crew) {
      crew = {
        cubeId: cube.id,
        slot,
        themeId: slotThemeId,
        crewIds: [],
        crewCapacity: capacity,
        full: false,
      };
      crewByKey.set(key, crew);
    }
    if (crew.crewIds.length >= capacity) {
      overCrew.push({
        ...base,
        detail: `seat ${key} crew ${crew.crewIds.join('+')} already at capacity ${capacity}`,
      });
      continue;
    }
    crew.crewIds.push(citizen.id);
    crew.full = crew.crewIds.length >= capacity;
    seated += 1;
  }

  const seats = [...crewByKey.values()].sort(
    (a, b) => a.cubeId - b.cubeId || a.slot - b.slot
  );
  return { seated, seats, wrongTheme, emptyCube, overCrew, dangling };
}

declare global {
  interface Window {
    __noorWorkerSeats?: () => WorkerSeatAudit;
  }
}

/** Debug measurement path for live sessions (Instinct /
 *  owner device): window.__noorWorkerSeats() audits the
 *  current state. Idempotent; no player-visible effect. */
export function installWorkerSeatDiagnostic(
  getState: () => {
    cubes: readonly Cube[];
    citizens: readonly Citizen[];
    totalMonths: number;
  }
): void {
  if (typeof window === 'undefined') return;
  window.__noorWorkerSeats = () => {
    const s = getState();
    return auditWorkerSeats(s.cubes, s.citizens, s.totalMonths);
  };
}
