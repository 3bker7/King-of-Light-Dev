import { GRID_SIZE, THEMES } from './constants';
import { getHousingQueue } from './housingOffice';
import { findPalaceCube } from './production';
import { isSeaCube } from './provinces';
import { citizensCountAr, waitingVerbAr } from './countNounAr';
import type { Bridge } from './bridges';
import type { ArrivalCamp, Citizen, Cube, SlotIndex } from './types';
import { type AnchorPoint, getBuildingAnchors } from '../world3d/anchors';
import {
  buildStreetGrid,
  computeStreetPath,
  type StreetPathResult,
} from '../world3d/streetPathing';
import { cellToWorldCenter } from '../world3d/worldMath';

export const CAMP_CAPACITY = 6;
export const CAMP_CITIZEN_CARD_TEXT_AR = 'في مخيم الوصول ينتظر سكناً';

/** V3.815: arrival-camp advisor card as separate short visual lines
 * (احمد law 2026-12-17: full details under 12 words). The card used
 * to join up to CAMP_CAPACITY resident names into the title line and
 * run a 24+ word guidance paragraph under it. Count comes from the
 * resident ids, names only from citizens actually found — a stale id
 * declares the count and invents no name. */
export function arrivalCampCardLinesAr(
  residentCount: number,
  residentNames: readonly string[]
): string[] {
  return [
    ...(residentNames.length > 0 ? ['السكان:', ...residentNames] : []),
    residentCount === 1
      ? 'أسرة واحدة بلا بيت تنتظر في المخيم.'
      : `${citizensCountAr(residentCount)} من شعبك بلا بيت ${waitingVerbAr(residentCount)} في المخيم.`,
    // V3.932: residentIds holds queue applicants only — the count
    // is not every homeless family member, and tents are a fixed
    // 2-3 visual, not one tent per family. Declare both limits.
    'العدد ده لأصحاب الطلبات بس.',
    'أسرهم مستنية معاهم بلا بيت.',
    'الخيام منظر، مش خيمة لكل أسرة.',
    'ابنِ بيتًا من قائمة البناء.',
    'مكتب الإسكان يخصصه بالترتيب لأول طلب مناسب.',
    'ساكن المخيم يمشي لبيته الجديد في دوره.',
  ];
}

export function borderDistance(cube: Pick<Cube, 'row' | 'col'>): number {
  return Math.min(
    cube.row,
    cube.col,
    GRID_SIZE - 1 - cube.row,
    GRID_SIZE - 1 - cube.col
  );
}

/**
 * Element 3.1 & H3: A valid Arrival Camp cube is a free, unbuilt, king-owned LAND cube
 * (not sea, not palace, not rocky, not private, not mortgaged collateral).
 */
export function isValidCampCube(
  cube: Cube | undefined,
  palaceCubeId: number | null,
  embassyCubeIds?: ReadonlySet<number>
): boolean {
  if (!cube) return false;
  if (cube.owner !== 'player') return false;
  if (isSeaCube(cube)) return false;
  if (cube.themeId !== null || cube.secondThemeId !== null) return false;
  if (cube.privateOwnerId != null) return false;
  if (cube.collateralLoanId != null) return false;
  if (cube.isRocky) return false;
  if (palaceCubeId !== null && cube.id === palaceCubeId) return false;
  if (embassyCubeIds && embassyCubeIds.has(cube.id)) return false;
  return true;
}

/**
 * Element 3.1: Pick the camp cube — free, unbuilt, king-owned land cube closest to the map border
 * (ties -> lowest cube id). Keeps currentCampCubeId while valid and residents exist;
 * frees automatically when camp empties or if cube is built on / sold / lost.
 * Returns null if no free land cube exists.
 */
export function pickCampCubeId(
  cubes: Cube[],
  currentCampCubeId: number | null,
  hasResidents: boolean,
  embassyCubeIds?: ReadonlySet<number>
): number | null {
  if (!hasResidents) return null;

  const palace = findPalaceCube(cubes);
  const palaceCubeId = palace ? palace.id : null;

  if (
    currentCampCubeId !== null &&
    isValidCampCube(cubes[currentCampCubeId], palaceCubeId, embassyCubeIds)
  ) {
    return currentCampCubeId;
  }

  let best: Cube | null = null;
  let bestBorder = Infinity;

  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (!isValidCampCube(c, palaceCubeId, embassyCubeIds)) continue;
    const bd = borderDistance(c);
    if (bd < bestBorder || (bd === bestBorder && (!best || c.id < best.id))) {
      bestBorder = bd;
      best = c;
    }
  }

  return best ? best.id : null;
}

/**
 * Element 3.1 & H3: Returns the ordered list of unhoused citizen applicant IDs directly from
 * Prompt 3's frozen housing queue (`getHousingQueue`), never modifying queue priority.
 */
export function getUnhousedQueueApplicantIds(
  citizens: Citizen[],
  totalMonths: number,
  cubes?: Cube[]
): number[] {
  const byId = new Map<number, Citizen>();
  for (let i = 0; i < citizens.length; i++) {
    byId.set(citizens[i].id, citizens[i]);
  }
  const queue = getHousingQueue(citizens, totalMonths, cubes);
  const unhousedIds: number[] = [];
  for (let i = 0; i < queue.length; i++) {
    const applicant = byId.get(queue[i].applicantId);
    const hotelCube = cubes && applicant?.hotelCubeId != null ? cubes[applicant.hotelCubeId] : undefined;
    const inHotel = !!hotelCube && hotelCube.owner === 'player' && !hotelCube.degraded &&
      (hotelCube.themeId === 'hotel' || hotelCube.secondThemeId === 'hotel');
    // V3.721: unhoused reads standing shelter (V3.704 law), not raw
    // homeCubeId — a stale home id on a farm/foreign plot is roofless
    // and belongs in the camp; a standing house (any slot, degraded
    // keeps residents) shelters. Legacy callers without cubes keep
    // the raw-record reading.
    const homeCube = cubes && applicant?.homeCubeId != null
      ? cubes.find((c) => c.id === applicant.homeCubeId) : undefined;
    const inHouse = cubes
      ? !!homeCube && homeCube.owner === 'player' &&
        (homeCube.themeId === 'house' || homeCube.secondThemeId === 'house')
      : applicant?.homeCubeId !== null;
    if (applicant && !inHouse && !inHotel) {
      unhousedIds.push(applicant.id);
    }
  }
  return unhousedIds;
}

/**
 * V3.726: where a camp resident walks when he leaves the camp —
 * standing shelter (V3.704 law), not raw homeCubeId. A standing
 * house (any slot, degraded keeps residents) wins; else a standing
 * non-degraded hotel (any slot); a stale home id on a farm/foreign
 * plot is no destination at all.
 */
export interface CampExitShelterTarget {
  cube: Cube;
  /** Which shelter on the plot he actually leaves for — V3.897:
   * the walk anchor must follow this kind, not whichever building
   * happens to sit in slot 0. */
  themeId: 'house' | 'hotel';
}

export function campExitShelterTarget(
  cubes: readonly Cube[],
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>
): CampExitShelterTarget | null {
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return { cube: home, themeId: 'house' };
  const hotel = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return { cube: hotel, themeId: 'hotel' };
  return null;
}

export function campExitShelterCube(
  cubes: readonly Cube[],
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>
): Cube | null {
  return campExitShelterTarget(cubes, citizen)?.cube ?? null;
}

export interface SyncArrivalCampResult {
  camp: ArrivalCamp;
  pendingArrivals: number;
  citizens: Citizen[];
}

/**
 * Element 3.1, 3.3 & H3:
 * Synchronizes ArrivalCamp and citizen.inCamp strictly from the live Prompt 3 housing queue.
 * - Hard-caps residentIds at CAMP_CAPACITY (6).
 * - If no free land cube exists (cubeId === null), residentIds is [] and all unhoused applicants
 *   wait in pendingArrivals.
 * - Never changes homeCubeId or queue priority; only updates the permitted `inCamp` marker.
 */
export function syncArrivalCamp(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number,
  currentCampCubeId: number | null,
  embassyCubeIds?: ReadonlySet<number>
): SyncArrivalCampResult {
  const unhousedIds = getUnhousedQueueApplicantIds(citizens, totalMonths, cubes);
  const hasUnhoused = unhousedIds.length > 0;
  const cubeId = pickCampCubeId(
    cubes,
    currentCampCubeId,
    hasUnhoused,
    embassyCubeIds
  );

  const residentIds =
    cubeId !== null ? unhousedIds.slice(0, CAMP_CAPACITY) : [];
  const pendingArrivals = Math.max(0, unhousedIds.length - residentIds.length);
  const residentSet = new Set<number>(residentIds);

  let changed = false;
  for (let i = 0; i < citizens.length; i++) {
    const shouldBeInCamp = residentSet.has(citizens[i].id);
    if (Boolean(citizens[i].inCamp) !== shouldBeInCamp) {
      changed = true;
      break;
    }
  }

  const nextCitizens = changed
    ? citizens.map((c) => {
        const shouldBeInCamp = residentSet.has(c.id);
        if (Boolean(c.inCamp) === shouldBeInCamp) return c;
        return { ...c, inCamp: shouldBeInCamp };
      })
    : citizens;

  return {
    camp: { cubeId, residentIds },
    pendingArrivals,
    citizens: nextCitizens,
  };
}

/**
 * H3: On load/hydrate, ignore any tampered residentIds > 6 or invalid cubeId and recompute
 * strictly from live housing queue & live cubes.
 */
export function sanitizeArrivalCampOnHydrate(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number,
  rawCamp: ArrivalCamp | undefined,
  embassyCubeIds?: ReadonlySet<number>
): SyncArrivalCampResult {
  const candidateCubeId =
    rawCamp &&
    typeof rawCamp.cubeId === 'number' &&
    Number.isInteger(rawCamp.cubeId) &&
    rawCamp.cubeId >= 0 &&
    rawCamp.cubeId < cubes.length
      ? rawCamp.cubeId
      : null;

  return syncArrivalCamp(
    citizens,
    cubes,
    totalMonths,
    candidateCubeId,
    embassyCubeIds
  );
}

/**
 * Element 3.2 & 7.2f: Pure street A* walk from the arrival camp cube to a granted house's doorstep.
 * Uses Prompt 1's `buildStreetGrid` + `computeStreetPath` + `getBuildingAnchors` so the walk
 * never enters water or blocked full buildings.
 */
export function computeCampToHouseWalk(
  cubes: Cube[],
  seaCoords: AnchorPoint[],
  campCubeId: number,
  houseCubeId: number,
  bridges: readonly Bridge[] = [],
  shelterThemeId?: 'house' | 'hotel'
): StreetPathResult {
  const campCube = cubes[campCubeId];
  const houseCube = cubes[houseCubeId];
  if (!campCube || !houseCube) {
    return { reachable: false, waypoints: [], cellPath: [] };
  }

  // V3.897: the shelter kind drives slot + anchor. Searching only
  // for 'house' sent a second-slot hotel tenant to the first
  // building's door. Without an explicit kind, infer house first
  // (camp-exit priority), then hotel.
  const wanted: 'house' | 'hotel' =
    shelterThemeId ??
    (houseCube.themeId === 'house' || houseCube.secondThemeId === 'house'
      ? 'house'
      : 'hotel');
  const slot: SlotIndex =
    houseCube.themeId === wanted
      ? 0
      : houseCube.secondThemeId === wanted
        ? 1
        : 0;
  const themeId =
    slot === 0
      ? houseCube.themeId ?? wanted
      : houseCube.secondThemeId ?? wanted;

  const campCenter = cellToWorldCenter(campCube.row, campCube.col);
  const houseCellPos = cellToWorldCenter(houseCube.row, houseCube.col);
  const footprint = THEMES[themeId].footprint;
  const anchors = getBuildingAnchors(themeId, footprint, slot, houseCellPos, {
    cubes,
    seaCoords,
    row: houseCube.row,
    col: houseCube.col,
  });
  const grid = buildStreetGrid(cubes, seaCoords, bridges);

  return computeStreetPath(grid, campCenter.x, campCenter.z, anchors.doorstep, {
    destCubeId: houseCube.id,
    destThemeId: themeId,
    destApproachOffset: anchors.approachOffset,
    respectCorridors: true,
    // Farm law: a camp resident walks to his house on streets and
    // open ground, never across someone's crops.
    respectFields: true,
  });
}
