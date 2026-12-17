// Workplace naming law (owner ruling 2026-12-06 08:02): a workplace
// reference must be OWNER-AWARE. The possessive («مزرعته» / «محله» /
// «ورشته») is TRUE only when the workplace is the citizen's OWN private
// project. In every other case the reference names the real owner, the
// workplace type, and the workplace's serial number among that owner's
// workplaces of that type — «مزرعة قمح الملك رقم (4)» for the crown's
// fourth wheat farm, «مزرعة خضروات عمر التاجر رقم (1)» for a farm owned
// by the citizen عمر التاجر.
//
// The serial is a REAL registry index, never decoration: workplaces of
// one owner + one theme are ordered deterministically by (cubeId, slot)
// — cube ids are stable across saves/loads, so the same registry always
// yields the same numbers, including after a serialize/hydrate
// round-trip. This module is pure display logic: it reads the registry
// and writes nothing.
import { STRINGS } from './strings';
import type { Citizen, Cube, ThemeId } from './types';

/** The cube's owner key: a citizen id for a private project, null for the crown. */
export function workplaceOwnerId(cube: Cube): number | null {
  return typeof cube.privateOwnerId === 'number' ? cube.privateOwnerId : null;
}

/** True only when this cube is the citizen's own private project. */
export function isOwnWorkplace(citizen: Citizen, cube: Cube): boolean {
  return workplaceOwnerId(cube) === citizen.id;
}

interface WorkplaceEntry {
  cubeId: number;
  slot: 0 | 1;
}

/** Every (cube, slot) workplace of one owner + one theme, in registry order. */
function ownerWorkplaces(
  cubes: Cube[],
  ownerId: number | null,
  themeId: ThemeId
): WorkplaceEntry[] {
  const entries: WorkplaceEntry[] = [];
  for (const cube of cubes) {
    if (workplaceOwnerId(cube) !== ownerId) continue;
    if (cube.themeId === themeId) entries.push({ cubeId: cube.id, slot: 0 });
    if (cube.secondThemeId === themeId) entries.push({ cubeId: cube.id, slot: 1 });
  }
  entries.sort((a, b) => a.cubeId - b.cubeId || a.slot - b.slot);
  return entries;
}

/** Which slot of the cube this citizen's job sits in (his recorded jobSlot when it matches the theme). */
function slotFor(citizen: Citizen | null, cube: Cube, themeId: ThemeId): 0 | 1 {
  if (citizen && (citizen.jobSlot === 0 || citizen.jobSlot === 1)) {
    const recorded = citizen.jobSlot === 0 ? cube.themeId : cube.secondThemeId;
    if (recorded === themeId) return citizen.jobSlot;
  }
  return cube.themeId === themeId ? 0 : 1;
}

/**
 * The workplace's stable serial: its 1-based index among the owner's
 * workplaces of this theme, in (cubeId, slot) registry order.
 */
export function workplaceSerial(
  cubes: Cube[],
  cube: Cube,
  slot: 0 | 1,
  themeId: ThemeId
): number {
  const entries = ownerWorkplaces(cubes, workplaceOwnerId(cube), themeId);
  const idx = entries.findIndex((e) => e.cubeId === cube.id && e.slot === slot);
  return idx >= 0 ? idx + 1 : 1;
}

// The truthful possessive per workplace theme — used ONLY for the
// citizen's own private project (the owner's own examples: «مزرعته»,
// «محله»). Anything unlisted falls back to «مشروعه».
const POSSESSIVE_BY_THEME: Partial<Record<ThemeId, string>> = {
  farm: 'مزرعته',
  wheat_farm: 'مزرعته',
  cotton_farm: 'مزرعته',
  flax_farm: 'مزرعته',
  orchard: 'بستانه',
  pasture: 'مرعاه',
  tea_farm: 'مزرعة شايه',
  sheep_pasture: 'مرعى صوفه',
  brick_kiln: 'فرن طوبه',
  glass_furnace: 'فرن زجاجه',
  coal_mine: 'منجم فحمه',
  steel_furnace: 'فرن صلبه',
  rubber_grove: 'بستان مطاطه',
  gear_workshop: 'ورشة تروسه',
  shop: 'محله',
  clothing_shop: 'محله',
  grand_market: 'سوقه',
  blacksmith: 'ورشته',
  shoe_workshop: 'ورشته',
  weaver: 'ورشته',
  carpenter: 'ورشته',
  workshop: 'ورشته',
  bakery: 'مخبزه',
  mill: 'طاحونته',
  restaurant: 'مطعمه',
  cafe: 'مقهاه',
  clothing_factory: 'مصنعه',
  tannery: 'دباغته',
  jeweler: 'مشغله',
  hotel: 'فندقه',
  theater: 'مسرحه',
  warehouse_bldg: 'مخزنه',
  trade_office: 'مكتب تجارته',
};

/**
 * The owner-aware Arabic name of the workplace a citizen works at.
 * Own private project → the possessive. Anything else → theme name +
 * owner («الملك» for the crown, the owning citizen's name otherwise) +
 * «رقم (N)» with the real registry serial. The palace is unique, so it
 * keeps its plain name with no serial.
 */
export function formatWorkplaceNameAr(
  citizen: Citizen,
  cube: Cube,
  cubes: Cube[],
  citizens: Citizen[]
): string {
  const themeId = (citizen.jobThemeId ?? cube.themeId) as ThemeId | null;
  if (!themeId) return 'مكان عمله';
  if (isOwnWorkplace(citizen, cube)) {
    return POSSESSIVE_BY_THEME[themeId] ?? 'مشروعه';
  }
  const themeName = STRINGS.themes[themeId]?.name ?? themeId;
  if (themeId === 'palace') return themeName;
  const ownerId = workplaceOwnerId(cube);
  const ownerAr =
    ownerId === null
      ? 'الملك'
      : (citizens.find((c) => c.id === ownerId)?.name ?? 'أحد المواطنين');
  const serial = workplaceSerial(cubes, cube, slotFor(citizen, cube, themeId), themeId);
  return `${themeName} ${ownerAr} رقم (${serial})`;
}

/**
 * The reference to a citizen's home: «منزله» only for his OWN recorded
 * home; a citizen with no home on record gets no possessive at all.
 */
export function formatHomeRefAr(citizen: Citizen): string {
  return citizen.homeCubeId !== null && citizen.homeCubeId !== undefined
    ? 'منزله'
    : 'بلا منزل مسجل';
}

import { computeEmploymentCounts } from './workerCounts';

export interface CitizenWorkplaceView {
  professionAr: string;
  workplaceAr: string;
  employerAr: string;
}

/**
 * V3.638: the citizen card's workplace section reads registered
 * seats only (workerCounts law, V3.611) — a demolished/repurposed
 * seat or a child holder has no workplace section, and a degraded
 * registered seat is named stopped instead of plain work.
 */
export function citizenWorkplaceView(
  citizen: Citizen,
  cubes: Cube[],
  citizens: Citizen[],
  totalMonths?: number
): CitizenWorkplaceView | null {
  if (citizen.jobCubeId === null || citizen.jobThemeId === null) return null;
  const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
  if (!employment.registeredIds.has(citizen.id)) return null;
  const cube = cubes.find((c) => c.id === citizen.jobCubeId);
  if (!cube) return null;
  const employer =
    citizen.employerId !== null && citizen.employerId !== undefined
      ? citizens.find((c) => c.id === citizen.employerId)
      : null;
  const name = formatWorkplaceNameAr(citizen, cube, cubes, citizens);
  return {
    professionAr: STRINGS.themes[citizen.jobThemeId]?.name ?? citizen.jobThemeId,
    workplaceAr: cube.degraded ? `${name} — واقف صيانة` : name,
    employerAr:
      citizen.employerId === null || citizen.employerId === undefined
        ? 'القصر (عمل ملكي)'
        : employer
          ? `مشروع خاص — ${employer.name}`
          : 'مشروع خاص',
  };
}

/**
 * V3.646: the land-request applicant's job label reads registered
 * seats only (workerCounts law, V3.611) — a degraded stopped seat is
 * named stopped, and a demolished/repurposed seat or a child holder
 * is a job seeker / minor, never shown with a job name.
 */
export function landApplicantJobLabelAr(
  citizen: Citizen | null | undefined,
  cubes: Cube[],
  citizens: Citizen[],
  totalMonths?: number
): string {
  if (!citizen) return 'باحث عن عمل';
  const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
  if (employment.registeredIds.has(citizen.id) && citizen.jobThemeId) {
    const cube = cubes.find((c) => c.id === citizen.jobCubeId);
    if (cube?.degraded) return 'شغله واقف صيانة';
    return STRINGS.themes[citizen.jobThemeId]?.name ?? citizen.jobThemeId;
  }
  const age = typeof totalMonths === 'number' && Number.isFinite(totalMonths)
    ? Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth)
    : null;
  return age !== null && age < 18 ? 'قاصر — لا يبحث عن عمل' : 'باحث عن عمل';
}
