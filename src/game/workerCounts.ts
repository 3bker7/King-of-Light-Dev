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
//   - vacant:           needed - registered, floored at 0.
// Pure and deterministic: no Date.now, no randomness, no mutation.

import { THEMES } from './constants';
import { computeStaffing, makeSlotKey } from './production';
import type { Citizen, Cube, SlotIndex, ThemeId } from './types';

export interface WorkerCounts {
  needed: number;
  registered: number;
  staffedCapacity: number;
  vacant: number;
  /** Registered workers per theme (live triple only), descending. */
  byTheme: Array<[ThemeId, number]>;
  /** Registered workers per slot key (`${cubeId}:${slot}`). */
  bySlot: Map<string, Citizen[]>;
  /** Citizens whose job record points at a cube/slot/theme that no
   *  longer exists — counted nowhere above, named here so a screen
   *  can explain a gap instead of silently disagreeing. */
  staleRecords: number;
}

function slotThemeOf(cube: Cube, slot: SlotIndex): ThemeId | null {
  return slot === 0 ? cube.themeId : cube.secondThemeId;
}

export function computeWorkerCounts(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  population: number
): WorkerCounts {
  const cubeById = new Map<number, Cube>();
  for (const cube of cubes) cubeById.set(cube.id, cube);

  let needed = 0;
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as const) {
      const themeId = slotThemeOf(cube, slot);
      if (themeId) needed += THEMES[themeId]?.workers ?? 0;
    }
  }

  const bySlot = new Map<string, Citizen[]>();
  const byThemeMap = new Map<ThemeId, number>();
  const seenCitizens = new Set<number>();
  let registered = 0;
  let staleRecords = 0;

  for (const citizen of citizens) {
    if (citizen.jobCubeId === null || !citizen.jobThemeId) continue;
    if (seenCitizens.has(citizen.id)) continue;
    seenCitizens.add(citizen.id);
    const slot = (citizen.jobSlot ?? 0) as SlotIndex;
    const cube = cubeById.get(citizen.jobCubeId);
    const live =
      cube !== undefined &&
      cube.owner === 'player' &&
      slotThemeOf(cube, slot) === citizen.jobThemeId;
    if (!live) {
      staleRecords += 1;
      continue;
    }
    registered += 1;
    const key = makeSlotKey(cube.id, slot);
    const list = bySlot.get(key);
    if (list) list.push(citizen);
    else bySlot.set(key, [citizen]);
    byThemeMap.set(
      citizen.jobThemeId,
      (byThemeMap.get(citizen.jobThemeId) ?? 0) + 1
    );
  }

  const staffing = computeStaffing(
    [...cubes],
    population,
    [...citizens]
  );

  return {
    needed,
    registered,
    staffedCapacity: staffing.totalWorkersEmployed,
    vacant: Math.max(0, needed - registered),
    byTheme: Array.from(byThemeMap.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    ),
    bySlot,
    staleRecords,
  };
}

/** The strict slot roster every building card must show. */
export function workersAtSlot(
  counts: WorkerCounts,
  cubeId: number,
  slot: SlotIndex
): Citizen[] {
  return counts.bySlot.get(makeSlotKey(cubeId, slot)) ?? [];
}
