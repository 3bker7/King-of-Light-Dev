import {
  pastureSpecFor,
  CUBE_DISTANCE_PRICE_STEP,
  CUBE_PRICE_ROUND_STEP,
  CUBE_PURCHASE_BASE_COST,
  getStorageHeadroom,
  GRID_SIZE,
  SEA_ADJACENCY_BONUS_MAX,
  SEA_ADJACENCY_BONUS_STEP,
  SEEDED_FOREST_COORDS,
  SEEDED_SEA_COORDS,
  STARTING_PALACE_COL,
  TOTAL_CUBES,
  STARTING_PALACE_ROW,
  THEMES,
  WORKER_PRIORITY_ORDER,
} from './constants';
import {
  combinedPaceFactorForWorkers,
  monthsFromGameMinutes,
} from './health';
import {
  PRAYER_BONUS_POOL_MAX,
  PRAYER_EFFICIENCY_BONUS,
} from './prayer';
import { pathEffects } from './pathMemory';
import { landsObjectCountAr } from './countNounAr';
import type {
  Citizen,
  Cube,
  ShortageReason,
  SlotIndex,
  StaffingStatus,
  ThemeId,
  TradedResourceKey,
  KingdomPathState,
  Warehouse,
} from './types';
import {
  validateFreeSpaceForCandidate,
  type FreeSpaceViolation,
} from '../world3d/freeSpace';
import { computeEmploymentCounts } from './workerCounts';


// V3.113 perf: priority lookup without linear scan per candidate.
const WORKER_PRIORITY_INDEX = new Map<ThemeId, number>(
  WORKER_PRIORITY_ORDER.map((t, i) => [t, i] as [ThemeId, number])
);
// V3.164 cert speed, exact-preserving: dense cube ids reuse the
// same immutable slot-key strings instead of allocating a template
// string on every staffing/chain lookup (profile: makeSlotKey
// ~1.5% self time). Forged/out-of-range ids keep template semantics.
const SLOT_KEYS: string[] = Array.from(
  { length: TOTAL_CUBES * 2 },
  (_, i) => `${Math.floor(i / 2)}:${i % 2}`
);
export function makeSlotKey(cubeId: number, slot: SlotIndex): string {
  if (Number.isInteger(cubeId) && cubeId >= 0 && cubeId < TOTAL_CUBES
    && (slot === 0 || slot === 1)) return SLOT_KEYS[cubeId * 2 + slot];
  return `${cubeId}:${slot}`;
}

export function getOrthogonalNeighbors(
  cubes: Cube[],
  row: number,
  col: number
): Cube[] {
  const result: Cube[] = [];
  const deltas = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
      const neighbor = cubes[nr * GRID_SIZE + nc];
      if (neighbor) result.push(neighbor);
    }
  }

  return result;
}

export function isAdjacentToOwned(cubes: Cube[], cube: Cube): boolean {
  return getOrthogonalNeighbors(cubes, cube.row, cube.col).some(
    (neighbor) => neighbor.owner === 'player'
  );
}

// Neutral cells orthogonally adjacent to owned land (independent villages join free by loyalty, not bought)
export function isPurchasableNeutralCube(cubes: Cube[], cube: Cube): boolean {
  if (cube.owner === 'neutral' && !cube.isVillage) {
    return isAdjacentToOwned(cubes, cube);
  }
  return false;
}

export function findPalaceCube(cubes: Cube[]): Cube | null {
  const palace = cubes.find((c) => c.owner === 'player' && c.themeId === 'palace');
  if (palace) return palace;
  return cubes[STARTING_PALACE_ROW * GRID_SIZE + STARTING_PALACE_COL] ?? null;
}

/** V3.446: the crown must open the palace itself or the kingdom
 *  summary — never the genesis fallback cube when that cube is not
 *  a palace (legacy/corrupt save), which read as a dead crown. */
export function palaceCubeForCrown(cubes: Cube[]): Cube | null {
  return cubes.find((c) => c.owner === 'player' && c.themeId === 'palace') ?? null;
}

export function getManhattanDistanceToPalace(cubes: Cube[], cube: Cube): number {
  const palace = findPalaceCube(cubes);
  if (!palace) return 1;
  return Math.abs(cube.row - palace.row) + Math.abs(cube.col - palace.col);
}

// WP3 exact distance pricing formula:
// 30 * (1 + 0.15 * manhattanDistance(cell, palaceCell)), rounded to nearest 5.
export function getLandEquivalentPrice(cubes: Cube[], cube: Cube): number {
  const dist = getManhattanDistanceToPalace(cubes, cube);
  const raw = CUBE_PURCHASE_BASE_COST * (1 + CUBE_DISTANCE_PRICE_STEP * dist);
  return Math.round(raw / CUBE_PRICE_ROUND_STEP) * CUBE_PRICE_ROUND_STEP;
}

// V2.2 (owner 2026-12-10 13:44): forest/sea use price is exactly
// one quarter of the equivalent land price — land 100 -> 25,
// never rounded up (45 -> 11.25).
export const NATURAL_FEATURE_PRICE_RATIO = 0.25;
export function getNaturalFeaturePrice(landPrice: number): number {
  return landPrice * NATURAL_FEATURE_PRICE_RATIO;
}

export function getCubePurchasePrice(cubes: Cube[], cube: Cube): number {
  const land = getLandEquivalentPrice(cubes, cube);
  return cube.naturalFeature && cube.owner === 'neutral'
    ? getNaturalFeaturePrice(land)
    : land;
}

// Seed ready forest/sea on their fixed coords only. Existing
// kingdoms gain them on load; land already owned/built/village
// there is never converted, and a forged feature elsewhere is
// stripped. No theme is set: nothing works before purchase.
export function seedNaturalFeatures(cubes: Cube[]): Cube[] {
  const forest = new Set(SEEDED_FOREST_COORDS.map(([r, c]) => `${r},${c}`));
  const sea = new Set(SEEDED_SEA_COORDS.map(([r, c]) => `${r},${c}`));
  return cubes.map((cube) => {
    const key = `${cube.row},${cube.col}`;
    const feature = forest.has(key) ? 'forest' : sea.has(key) ? 'sea' : null;
    if (!feature) {
      return cube.naturalFeature ? { ...cube, naturalFeature: null } : cube;
    }
    if (cube.owner === 'player' && cube.themeId === feature) {
      return { ...cube, naturalFeature: feature, isRocky: false };
    }
    if (cube.owner !== 'neutral' || cube.themeId || cube.secondThemeId || cube.isVillage) {
      return cube.naturalFeature ? { ...cube, naturalFeature: null } : cube;
    }
    return { ...cube, naturalFeature: feature, isRocky: false };
  });
}

// Buying a ready forest/sea activates it at once (existing
// workers/production/warehouse do the rest); ordinary land is
// unchanged.
export function activateNaturalFeatureOnPurchase(cube: Cube, now: number): Cube {
  if (!cube.naturalFeature) return { ...cube, owner: 'player' as const };
  return {
    ...cube,
    owner: 'player' as const,
    themeId: cube.naturalFeature,
    builtAt: now,
    progress: 0,
    shortage: null,
  };
}

export const BULK_BUY_MAX_CUBES = 20;

export interface BulkCubePurchaseValidation {
  valid: boolean;
  empty: boolean;
  uniqueIds: number[];
  totalPrice: number;
  workingCubes: Cube[];
  invalidCubeId: number | null;
  reasonAr: string | null;
}

/**
 * Amendment B1(c): Single source of truth for sequential bulk land purchase validation.
 * - Deduplicates repeated cube IDs preserving first-seen order (bought & charged once).
 * - Rejects non-integer / out-of-range IDs, batches exceeding 20 unique cubes, or any cube
 *   that is not a purchasable neutral cube (or carries sea) at its sequential turn.
 * - Allows chaining: a later cube may become orthogonally adjacent because an earlier one
 *   in the batch was already marked player-owned in the evolving map.
 */
export function validateBulkCubePurchase(
  cubes: Cube[],
  cubeIds: readonly number[]
): BulkCubePurchaseValidation {
  if (!Array.isArray(cubeIds) || cubeIds.length === 0) {
    return {
      valid: false,
      empty: true,
      uniqueIds: [],
      totalPrice: 0,
      workingCubes: cubes,
      invalidCubeId: null,
      reasonAr: null,
    };
  }

  const seen = new Set<number>();
  const uniqueIds: number[] = [];
  for (let i = 0; i < cubeIds.length; i++) {
    const rawId = cubeIds[i];
    if (
      typeof rawId !== 'number' ||
      !Number.isInteger(rawId) ||
      rawId < 0 ||
      rawId >= cubes.length
    ) {
      return {
        valid: false,
        empty: false,
        uniqueIds: [],
        totalPrice: 0,
        workingCubes: cubes,
        invalidCubeId: typeof rawId === 'number' ? rawId : null,
        reasonAr: 'ما قدرناش نشتري الكل: أرض من المختارة مش مظبوطة.',
      };
    }
    if (!seen.has(rawId)) {
      seen.add(rawId);
      uniqueIds.push(rawId);
    }
  }

  if (uniqueIds.length > BULK_BUY_MAX_CUBES) {
    return {
      valid: false,
      empty: false,
      uniqueIds,
      totalPrice: 0,
      workingCubes: cubes,
      invalidCubeId: uniqueIds[BULK_BUY_MAX_CUBES],
      reasonAr: `الحد الأقصى للشراء المتعدد هو ${landsObjectCountAr(BULK_BUY_MAX_CUBES)} في المرة الواحدة.`,
    };
  }

  const workingCubes = cubes.slice();
  let totalPrice = 0;

  for (let i = 0; i < uniqueIds.length; i++) {
    const id = uniqueIds[i];
    const cube = workingCubes[id];
    const hasSea = cube ? cube.themeId === 'sea' || cube.secondThemeId === 'sea' : false;
    if (!cube || hasSea || !isPurchasableNeutralCube(workingCubes, cube)) {
      return {
        valid: false,
        empty: false,
        uniqueIds,
        totalPrice: 0,
        workingCubes: cubes,
        invalidCubeId: id,
        reasonAr:
          'تعذّر الشراء المتعدد: إحدى الأراضي المختارة غير متاحة\nللشراء أو غير مجاورة لمملكتك.',
      };
    }
    totalPrice += getCubePurchasePrice(workingCubes, cube);
    workingCubes[id] = activateNaturalFeatureOnPurchase(cube, Date.now());
  }

  return {
    valid: true,
    empty: false,
    uniqueIds,
    totalPrice,
    workingCubes,
    invalidCubeId: null,
    reasonAr: null,
  };
}

export interface BulkSelectionSummary {
  /** Unique, well-formed ids requested (first-seen order). */
  selectedCount: number;
  /** Ids purchasable at their sequential turn (chaining applies). */
  buyableIds: number[];
  /** Ids NOT purchasable at their sequential turn (stale, sea, malformed). */
  blockedIds: number[];
  /** Σ of the real single-buy price of every buyable id, in sequence. */
  totalPrice: number;
  /** True when the unique selection exceeds BULK_BUY_MAX_CUBES. */
  overCap: boolean;
}

/**
 * Multi-buy (owner directive 2026-12-05): the honest live summary the
 * top confirmation bar displays while the player taps plots. Walks the
 * selection in order over an evolving map — a plot is priced ONLY when
 * the sequential buyer (BUY_CUBES_MULTI) would actually buy it at its
 * turn (neutral, no sea, adjacent to owned-or-earlier-selected land),
 * and its price is the exact single-buy price (getCubePurchasePrice).
 * Blocked plots are excluded from the total and named in blockedIds —
 * the bar never quotes a price for a plot that cannot be bought, and
 * never invents a discount. Pure: the input cubes are never mutated.
 */
export function summarizeBulkSelection(
  cubes: Cube[],
  cubeIds: readonly number[]
): BulkSelectionSummary {
  const seen = new Set<number>();
  const uniqueIds: number[] = [];
  const blockedIds: number[] = [];
  if (Array.isArray(cubeIds)) {
    for (const rawId of cubeIds) {
      if (
        typeof rawId !== 'number' ||
        !Number.isInteger(rawId) ||
        rawId < 0 ||
        rawId >= cubes.length
      ) {
        blockedIds.push(typeof rawId === 'number' ? rawId : -1);
        continue;
      }
      if (!seen.has(rawId)) {
        seen.add(rawId);
        uniqueIds.push(rawId);
      }
    }
  }

  const workingCubes = cubes.slice();
  const buyableIds: number[] = [];
  let totalPrice = 0;
  for (const id of uniqueIds) {
    const cube = workingCubes[id];
    const hasSea = cube ? cube.themeId === 'sea' || cube.secondThemeId === 'sea' : false;
    if (!cube || hasSea || !isPurchasableNeutralCube(workingCubes, cube)) {
      blockedIds.push(id);
      continue;
    }
    totalPrice += getCubePurchasePrice(workingCubes, cube);
    buyableIds.push(id);
    workingCubes[id] = { ...cube, owner: 'player' as const };
  }

  return {
    selectedCount: uniqueIds.length,
    buyableIds,
    blockedIds,
    totalPrice,
    overCap: uniqueIds.length > BULK_BUY_MAX_CUBES,
  };
}

export function countAdjacentSeas(cubes: Cube[], cube: Cube): number {
  // V3.574: both slots, standing only — a second-slot sea is a sea
  // (V3.573 objective), a degraded stopped sea grants no bonus.
  return getOrthogonalNeighbors(cubes, cube.row, cube.col).filter(
    (neighbor) =>
      neighbor.owner === 'player' &&
      !neighbor.degraded &&
      (neighbor.themeId === 'sea' || neighbor.secondThemeId === 'sea')
  ).length;
}

export function getSeaFishOutput(cubes: Cube[], cube: Cube): {
  amount: number;
  bonusPercent: number;
  adjacentSeas: number;
} {
  const adjacentSeas = countAdjacentSeas(cubes, cube);
  const bonusRatio = Math.min(
    SEA_ADJACENCY_BONUS_MAX,
    adjacentSeas * SEA_ADJACENCY_BONUS_STEP
  );
  const baseOutput = THEMES.sea.outputAmount ?? 2;
  return {
    amount: Math.floor(baseOutput * (1 + bonusRatio)),
    bonusPercent: Math.round(bonusRatio * 100),
    adjacentSeas,
  };
}

// V5 Prompt 3: Per-cycle service gold mints and gold aura multipliers are removed.
// Income for shops/restaurants/cafes/hotels comes exclusively from citizen spending.

export function checkMaterialCosts(
  warehouse: Warehouse,
  themeId: ThemeId,
  level: 1 | 2 = 2
): { ok: boolean; missing: Array<{ resource: TradedResourceKey; needed: number; have: number }> } {
  if (level < 2) {
    return { ok: true, missing: [] };
  }
  const costs = THEMES[themeId].materialCosts;
  if (!costs) return { ok: true, missing: [] };

  const missing: Array<{ resource: TradedResourceKey; needed: number; have: number }> = [];
  for (const [res, amt] of Object.entries(costs) as Array<[TradedResourceKey, number]>) {
    if (amt <= 0) continue;
    const have = warehouse[res] ?? 0;
    if (have < amt) {
      missing.push({ resource: res, needed: amt, have });
    }
  }
  return { ok: missing.length === 0, missing };
}

// First-session fix S7: a refusal carries its TRUE reason so the player
// hears "locked until level 2" / "wrong terrain" / "site occupied" —
// never one generic sentence for all three.
export type PlacementRefusalReason =
  | 'level_locked'
  | 'rocky_required'
  | 'occupied'
  | 'not_owned'
  | 'private_owned'
  | 'invalid';

export function canPlaceThemeOnCube(
  cube: Cube,
  themeId: ThemeId,
  level: 1 | 2
): { valid: boolean; targetSlot: SlotIndex | null; reason?: PlacementRefusalReason } {
  if (cube.owner !== 'player') {
    return { valid: false, targetSlot: null, reason: 'not_owned' };
  }
  if (cube.privateOwnerId != null) {
    return { valid: false, targetSlot: null, reason: 'private_owned' };
  }
  if (cube.collateralLoanId != null) {
    return { valid: false, targetSlot: null, reason: 'invalid' };
  }
  const theme = THEMES[themeId];
  if (themeId === 'palace' || themeId === 'diamond_shop' || themeId === 'signal_tower') {
    return { valid: false, targetSlot: null, reason: 'invalid' };
  }
  if (theme.unlockLevel > level) {
    return { valid: false, targetSlot: null, reason: 'level_locked' };
  }
  if (theme.rockyOnly && !cube.isRocky) {
    return { valid: false, targetSlot: null, reason: 'rocky_required' };
  }

  if (theme.footprint === 'full') {
    if (cube.themeId === null && cube.secondThemeId === null) {
      return { valid: true, targetSlot: 0 };
    }
    return { valid: false, targetSlot: null, reason: 'occupied' };
  }

  // Half-size theme
  if (cube.themeId === null) {
    return { valid: true, targetSlot: 0 };
  }
  if (THEMES[cube.themeId].footprint === 'half' && cube.secondThemeId === null) {
    return { valid: true, targetSlot: 1 };
  }
  return { valid: false, targetSlot: null, reason: 'occupied' };
}

export type FreeSpacePlacementReason = 'free_space';

/**
 * Placement check WITH the free-space law (owner, 2026-12-05):
 * the classic slot/occupancy check above, plus the corridor validator
 * in freeSpace.ts — the trial building must leave a two-abreast
 * corridor to every neighbour and keep every doorstep/entrance lawful.
 * NOTE (P0 2026-12-09): this is only the occupancy+corridor layer.
 * No surface may judge placement by it alone — preview, highlight,
 * offer and execution all go through evaluatePlacement in
 * placementValidity.ts, which adds clearance, the genesis pair-trap,
 * pledged land and embassy plots on top of this check.
 */
export function canPlaceThemeOnCubeChecked(
  cubes: Cube[],
  cube: Cube,
  themeId: ThemeId,
  level: 1 | 2
): {
  valid: boolean;
  targetSlot: SlotIndex | null;
  reason?: PlacementRefusalReason | FreeSpacePlacementReason;
  freeSpaceViolations?: FreeSpaceViolation[];
} {
  const base = canPlaceThemeOnCube(cube, themeId, level);
  if (!base.valid || base.targetSlot === null) return base;
  const freeSpace = validateFreeSpaceForCandidate(
    cubes,
    cube,
    themeId,
    base.targetSlot
  );
  if (!freeSpace.ok) {
    return {
      valid: false,
      targetSlot: null,
      reason: 'free_space',
      freeSpaceViolations: freeSpace.violations,
    };
  }
  return base;
}

interface WorkerCandidate {
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  workersNeeded: number;
  builtAt: number;
  priorityIndex: number;
}

// V3.113 perf: staffing depends only on cube layout (owner/themes/
// builtAt/private owner), population, and the citizens array.
// Production and chain ticks both ask every absence tick with the
// same inputs; cache by citizens identity + layout fingerprint.
// Any layout/citizen-array change misses and recomputes exactly.
// V3.129 perf: citizens array identity changes on every silver
// settlement, so identity-keyed cache missed most ticks. Key by
// the exact staffing-relevant fingerprint instead (bounded map).
const staffingCache = new Map<string, StaffingStatus>();
// V3.114 perf: cached theme codes for the layout fingerprint
// (internal cache key only; staffing result unchanged).
// V3.175 cert speed, exact-preserving: every lawful theme's code is
// precomputed once into a plain record (same FNV values); unknown
// forged theme strings keep the exact cached-hash fallback.
const THEME_CODE_CACHE = new Map<string, number>();
const THEME_CODES: Record<string, number> = {};
for (const themeId of Object.keys(THEMES)) {
  let hit = 2166136261;
  for (let i = 0; i < themeId.length; i++) hit = Math.imul(hit ^ themeId.charCodeAt(i), 16777619);
  THEME_CODES[themeId] = hit;
}
function themeCode(themeId: string | null | undefined): number {
  if (!themeId) return 0;
  const known = THEME_CODES[themeId];
  if (known !== undefined) return known;
  let hit = THEME_CODE_CACHE.get(themeId);
  if (hit === undefined) {
    hit = 2166136261;
    for (let i = 0; i < themeId.length; i++) hit = Math.imul(hit ^ themeId.charCodeAt(i), 16777619);
    THEME_CODE_CACHE.set(themeId, hit);
  }
  return hit;
}

export function computeStaffing(
  cubes: Cube[],
  population: number,
  citizens?: Citizen[]
): StaffingStatus {
  if (citizens && citizens.length > 0) {
    let h = 2166136261;
    for (const c of cubes) {
      if (c.owner !== 'player' && typeof c.privateOwnerId !== 'number') continue;
      h = Math.imul(h ^ c.id, 16777619);
      h = Math.imul(h ^ (c.owner === 'player' ? 1 : 2), 16777619);
      h = Math.imul(h ^ themeCode(c.themeId), 16777619);
      h = Math.imul(h ^ themeCode(c.secondThemeId), 16777619);
      h = Math.imul(h ^ (c.builtAt ?? 0), 16777619);
      h = Math.imul(h ^ (c.secondBuiltAt ?? 0), 16777619);
      h = Math.imul(h ^ (typeof c.privateOwnerId === 'number' ? c.privateOwnerId + 7 : 0), 16777619);
      h = Math.imul(h ^ (c.degraded ? 3 : 0), 16777619);
    }
    let ch = 2166136261;
    for (const c of citizens) {
      ch = Math.imul(ch ^ c.id, 16777619);
      ch = Math.imul(ch ^ (c.jobCubeId ?? -1), 16777619);
      ch = Math.imul(ch ^ (typeof c.employerId === 'number' ? c.employerId + 7 : 0), 16777619);
      // V3.655: private staffing reads the registered seat triple +
      // spouse link, so the fingerprint must see them too.
      ch = Math.imul(ch ^ ((c.jobSlot ?? -1) + 3), 16777619);
      ch = Math.imul(ch ^ themeCode(c.jobThemeId), 16777619);
      ch = Math.imul(ch ^ ((c.spouseId ?? -1) + 11), 16777619);
      ch = Math.imul(ch ^ (c.cvFiled ? 1 : 0), 16777619);
    }
    const key = `${population}|${citizens.length}|${h >>> 0}|${ch >>> 0}`;
    const hit = staffingCache.get(key);
    if (hit) return hit;
    const result = computeStaffingUncached(cubes, population, citizens);
    if (staffingCache.size >= 256) staffingCache.clear();
    staffingCache.set(key, result);
    return result;
  }
  return computeStaffingUncached(cubes, population, citizens);
}

function computeStaffingUncached(
  cubes: Cube[],
  population: number,
  citizens?: Citizen[]
): StaffingStatus {
  const candidates: WorkerCandidate[] = [];
  const staffedSlots = new Set<string>();
  let totalWorkersNeeded = 0;
  let totalWorkersEmployed = 0;

  // Element 4.4: Pre-count living private workers per cube+owner for O(N) lookup
  // V3.180 cert speed, exact-preserving: nested numeric maps instead
  // of a template-string key per private worker / private slot, and
  // the two slots are walked by index instead of allocating a slots
  // array with two entry objects per player cube. Same counts, same
  // slot order (0 then 1), same candidates.
  const privateWorkersByCube = new Map<number, Map<number, number>>();
  if (citizens && citizens.length > 0) {
    // V3.655: registered private seats only — slot 0, theme matching
    // the slot, employer naming the cube's living owner, never the
    // owner or his spouse (computeEmploymentCounts law, V3.611).
    // A repurposed/null-slot/second-slot/self/dead-owner record is
    // not crew: the private building does not run on it. Age is not
    // gated here — computeStaffing has no kingdom month (same
    // fallback as computeEmploymentCounts without totalMonths).
    const cubeById = new Map<number, Cube>();
    for (const cube of cubes) cubeById.set(cube.id, cube);
    const citizenById = new Map<number, Citizen>();
    for (const c of citizens) {
      if (!citizenById.has(c.id)) citizenById.set(c.id, c);
    }
    const seen = new Set<number>();
    for (const c of citizens) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      if (c.jobCubeId === null || typeof c.employerId !== 'number') continue;
      if (c.jobSlot !== 0) continue;
      const cube = cubeById.get(c.jobCubeId);
      if (!cube || cube.owner !== 'player' || cube.degraded) continue;
      if (cube.privateOwnerId !== c.employerId) continue;
      if (!cube.themeId || c.jobThemeId !== cube.themeId) continue;
      const owner = citizenById.get(c.employerId);
      if (!owner) continue;
      if (c.id === c.employerId || c.spouseId === c.employerId) continue;
      if (owner.spouseId === c.id) continue;
      let byOwner = privateWorkersByCube.get(c.jobCubeId);
      if (!byOwner) {
        byOwner = new Map<number, number>();
        privateWorkersByCube.set(c.jobCubeId, byOwner);
      }
      byOwner.set(c.employerId, (byOwner.get(c.employerId) ?? 0) + 1);
    }
  }

  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    // V3.576: a degraded stopped building produces nothing, so it
    // makes no labour demand — it must not consume the worker pool
    // ahead of standing buildings or read as staffed/employed.
    if (cube.degraded) continue;
    const isPrivate = typeof cube.privateOwnerId === 'number';

    for (let slotIndex = 0; slotIndex < 2; slotIndex++) {
      const slot = slotIndex as SlotIndex;
      const themeId = slotIndex === 0 ? cube.themeId : cube.secondThemeId;
      if (!themeId) continue;
      const def = THEMES[themeId];
      if (def.workers === 0) {
        staffedSlots.add(makeSlotKey(cube.id, slot));
        continue;
      }

      totalWorkersNeeded += def.workers;

      if (isPrivate) {
        // Permitted amendment (Element 4.4): private buildings are staffed ONLY by living ad-filled holders
        // V3.655: a private seat is slot 0 only — the same employee
        // never staffs a second private slot as well.
        const filled = slotIndex === 0
          ? privateWorkersByCube.get(cube.id)?.get(cube.privateOwnerId as number) ?? 0
          : 0;
        totalWorkersEmployed += Math.min(def.workers, filled);
        if (filled >= def.workers) {
          staffedSlots.add(makeSlotKey(cube.id, slot));
        }
      } else {
        // Frozen crown priority staffing
        const idx = WORKER_PRIORITY_INDEX.get(themeId) ?? -1;
        candidates.push({
          cubeId: cube.id,
          slot,
          themeId,
          workersNeeded: def.workers,
          builtAt: (slotIndex === 0 ? cube.builtAt : cube.secondBuiltAt) ?? 0,
          priorityIndex: idx === -1 ? 999 : idx,
        });
      }
    }
  }

  candidates.sort((a, b) => {
    if (a.priorityIndex !== b.priorityIndex) return a.priorityIndex - b.priorityIndex;
    if (a.builtAt !== b.builtAt) return a.builtAt - b.builtAt;
    if (a.cubeId !== b.cubeId) return a.cubeId - b.cubeId;
    return a.slot - b.slot;
  });

  // Honest labor pool: when citizens are known, crown slots are
  // staffed only by people who can actually sit in them — adults with
  // a filed CV or already seated in a crown post, excluding private
  // employees and private owners. Counting total population staffed
  // slots with children/private workers and then paid unheld-slot
  // wages to the palace for workers who did not exist.
  let remainingWorkers = Math.max(0, population);
  if (citizens && citizens.length > 0) {
    const privateOwners = new Set<number>();
    for (const c of cubes) {
      if (typeof c.privateOwnerId === 'number') privateOwners.add(c.privateOwnerId);
    }
    // V3.669: a job record alone is not eligibility — the seat must
    // be registered (standing non-degraded crown cube, slot/theme
    // match, crew within THEMES workers, one count per citizen;
    // workerCounts law V3.611). A demolished/repurposed/degraded/
    // private-cube/slotless record, or the same citizen twice, no
    // longer staffs a crown building. Age is not gated here —
    // computeStaffing has no kingdom month (same fallback as
    // computeEmploymentCounts without totalMonths).
    const cubeById = new Map<number, Cube>();
    for (const cube of cubes) cubeById.set(cube.id, cube);
    const citizenById = new Map<number, Citizen>();
    for (const c of citizens) {
      if (!citizenById.has(c.id)) citizenById.set(c.id, c);
    }
    const seatedPerSlot = new Map<string, number>();
    const countedIds = new Set<number>();
    let eligibleWorkers = 0;
    for (const c of citizens) {
      if (countedIds.has(c.id)) continue;
      countedIds.add(c.id);
      if (privateOwners.has(c.id)) continue;
      // V3.685: private-employee protection reads a registered
      // working private seat only (workerCounts law, V3.611) — a
      // fake-employer, private-second-slot, owner-as-own-employee,
      // owner's-wife or dead-employer record, or a seat in a
      // degraded stopped private workplace, earns no wage and sits
      // in the active CV queue (V3.670), so its CV holder stays
      // eligible for the crown pool like crown matching V3.672.
      // Only the real private employee is protected from poaching.
      if (c.employerId != null) {
        const cube = c.jobCubeId === null
          ? undefined : cubeById.get(c.jobCubeId);
        const owner = cube && typeof cube.privateOwnerId === 'number'
          ? citizenById.get(cube.privateOwnerId) : undefined;
        const crewSize = c.jobThemeId
          ? THEMES[c.jobThemeId]?.workers ?? 0 : 0;
        let realPrivateSeat = false;
        if (cube && owner && cube.owner === 'player' && !cube.degraded &&
            cube.privateOwnerId === c.employerId && c.jobSlot === 0 &&
            c.jobThemeId !== null && cube.themeId === c.jobThemeId &&
            crewSize > 0 && c.id !== cube.privateOwnerId &&
            c.spouseId !== cube.privateOwnerId &&
            owner.spouseId !== c.id) {
          const key = makeSlotKey(cube.id, 0);
          const seated = seatedPerSlot.get(key) ?? 0;
          if (seated < crewSize) {
            seatedPerSlot.set(key, seated + 1);
            realPrivateSeat = true;
          }
        }
        if (realPrivateSeat) continue;
      }
      // A valid seat consumes crew capacity even when the holder
      // also has a CV on file, so excess claimants cannot ride in.
      let seatedValid = false;
      if (c.employerId == null && c.jobCubeId !== null && c.jobThemeId !== null &&
          (c.jobSlot === 0 || c.jobSlot === 1)) {
        const cube = cubeById.get(c.jobCubeId);
        const slotTheme = cube
          ? (c.jobSlot === 0 ? cube.themeId : cube.secondThemeId) : null;
        const crewSize = THEMES[c.jobThemeId]?.workers ?? 0;
        if (cube && cube.owner === 'player' && !cube.degraded &&
            typeof cube.privateOwnerId !== 'number' &&
            slotTheme === c.jobThemeId && crewSize > 0) {
          const key = makeSlotKey(cube.id, c.jobSlot);
          const seated = seatedPerSlot.get(key) ?? 0;
          if (seated < crewSize) {
            seatedPerSlot.set(key, seated + 1);
            seatedValid = true;
          }
        }
      }
      if (seatedValid || c.cvFiled) eligibleWorkers++;
    }
    remainingWorkers =
      eligibleWorkers +
      // Callers with a partial citizen list still describe the rest
      // of the population; in live state the list is complete, so
      // this term is zero and the pool is exactly the eligible people.
      Math.max(0, Math.floor(population) - citizens.length);
  }

  for (const c of candidates) {
    if (remainingWorkers >= c.workersNeeded) {
      remainingWorkers -= c.workersNeeded;
      totalWorkersEmployed += c.workersNeeded;
      staffedSlots.add(makeSlotKey(c.cubeId, c.slot));
    }
  }

  // V3.422 owner defect: all-or-nothing left citizens unemployed
  // beside a vacant workplace (needs 3, only 2 free = nobody seated).
  // The remainder now forms a partial crew in the highest-priority
  // unstaffed slot: seated and paid as real workers, while production
  // still requires the full crew (staffedSlots unchanged).
  const partialSlots = new Map<string, number>();
  if (remainingWorkers > 0) {
    const target = candidates.find(
      (c) => !staffedSlots.has(makeSlotKey(c.cubeId, c.slot))
    );
    if (target) {
      const crew = Math.min(remainingWorkers, target.workersNeeded);
      partialSlots.set(makeSlotKey(target.cubeId, target.slot), crew);
      totalWorkersEmployed += crew;
      remainingWorkers -= crew;
    }
  }

  return {
    totalWorkersNeeded,
    totalWorkersEmployed,
    staffedSlots,
    partialSlots,
  };
}

/**
 * V5 Prompt 7: these themes are produced EXCLUSIVELY by the chain engine
 * (src/game/chains.ts) with per-building stores and physical transport.
 * advanceProductionTick must never touch them — otherwise goods would be
 * created/teleported through the old global-warehouse path.
 */
export const CHAIN_MANAGED_THEMES: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'wheat_farm',
  'mill',
  'bakery',
  // V5 Prompt 8: chains 2 + clothing run through the same engine.
  'cotton_farm',
  // Chain Step 3, chain-plan element 4 (flax): the flax farm is a
  // chain theme — WITHOUT this entry production.ts ALSO ran its cycle
  // (burning 1 water and producing nothing, since the THEMES entry
  // carries no outputResource) while the chain tick produced the
  // flax — a silent 2-water-per-3-flax leak in live play. Every chain
  // theme must be listed here, exactly once, when its recipe lands.
  'flax_farm',
  'weaver',
  'clothing_factory',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
  // and the shoe workshop are chain themes — their recipes live in
  // CHAIN_RECIPES and their inputs/outputs are chain stores.
  'tannery',
  'shoe_workshop',
  // Chain Step 3, chain-plan element 6 (iron/tools): the smith and the
  // carpenter joined this set in the SAME commit as their recipes —
  // the flax lesson above is why this line is not optional.
  'blacksmith',
  'carpenter',
  'cafe',
  'restaurant',
]);

function getShortageForTheme(themeId: ThemeId): ShortageReason {
  switch (themeId) {
    case 'farm':
    case 'wheat_farm':
    case 'cafe':
      return 'no_water';
    case 'pasture':
      return 'no_crops';
    case 'bakery':
      return 'no_flour';
    case 'restaurant':
      return 'no_bread_protein';
    case 'workshop':
      return 'no_iron_wood';
    case 'jeweler':
      return 'no_gold_gem';
    case 'shop':
      return 'no_surplus_food';
    default:
      return null;
  }
}

function hasInputsForTheme(
  themeId: ThemeId,
  warehouse: Warehouse,
  cube?: Cube
): boolean {
  if (themeId === 'pasture') {
    return (warehouse.crops ?? 0) >= pastureSpecFor(cube).inputCrops;
  }
  const inputs = THEMES[themeId].inputs;
  if (!inputs || inputs.length === 0) return true;
  return inputs.every((inp) => (warehouse[inp.resource] ?? 0) >= inp.amount);
}

/** Arabic nouns for the goods a production cycle can be short of (the
 * panel's named operating conditions). Shared with the chain engine. */
export const OPERATING_GOOD_AR: Record<string, string> = {
  seeds: 'بذور قمح',
  wheat: 'قمح',
  flour: 'دقيق',
  bread: 'خبز',
  cotton: 'قطن',
  flax: 'كتان',
  cloth: 'قماش',
  clothes: 'ملابس',
  hide: 'جلد خام',
  leather: 'جلد مدبوغ',
  shoes: 'أحذية',
  tools: 'أدوات',
  meal: 'وجبة',
  drink: 'مشروب',
  fish: 'سمك',
  crops: 'خضروات',
  fruit: 'فاكهة',
  dates: 'تمر',
  honey: 'عسل',
  tea: 'شاي',
  wool: 'صوف',
  brick: 'طوب',
  glass: 'زجاج',
  coal: 'فحم',
  steel: 'صلب',
  rubber: 'مطاط',
  gears: 'تروس',
  lamb: 'لحم ضأن',
  beef: 'لحم بقر',
  iron: 'حديد',
  wood: 'خشب',
  // V3.1070: stone/copper were missing, so brick kiln / glass
  // furnace / gear workshop shortage lines fell back to the raw
  // English key on the player face («stone في مخزن المملكة»).
  stone: 'حجر',
  copper: 'نحاس',
  water: 'مياه',
  goldOre: 'خام ذهب',
  gem: 'أحجار كريمة',
  jewelry: 'مجوهرات',
  oil: 'نفط/غاز',
};

/**
 * Production-cycle truth (owner play 2026-12-05 22:23, universal law
 * 22:25) for NON-chain buildings: the unmet operating conditions, named
 * (empty while the building may run). The tick gate AND the panel read
 * this one function, so the displayed cycle and the real state cannot
 * disagree: upkeep paid, staffed, every input present in the warehouse,
 * and room for the whole output batch (plus the pasture's hide batch).
 * Mirrors resolveCycleOutput's own pre-checks exactly — a run the gate
 * lets through is a run that will actually produce.
 */
export function getProductionOperatingConditions(
  themeId: ThemeId,
  cube: Cube,
  allCubes: Cube[],
  warehouse: Warehouse,
  staffed: boolean
): string[] {
  const def = THEMES[themeId];
  const conditions: string[] = [];
  if (cube.degraded) conditions.push('صيانة مدفوعة');
  if (!staffed && def.workers > 0) conditions.push('عمّال يعملون في المبنى');
  if (!hasInputsForTheme(themeId, warehouse, cube)) {
    if (themeId === 'pasture') {
      conditions.push('خضروات في مخزن المملكة');
    } else {
      for (const inp of def.inputs ?? []) {
        if ((warehouse[inp.resource] ?? 0) < inp.amount) {
          conditions.push(
            `${OPERATING_GOOD_AR[inp.resource] ?? inp.resource} في مخزن المملكة`
          );
        }
      }
    }
  }
  // Output room: the whole batch must fit (all-or-nothing, as
  // resolveCycleOutput enforces). The sea's real catch varies with
  // adjacency, so it is measured, not taken from the theme default;
  // the pasture's hide batch must fit beside the meat.
  const effOutputResource =
    themeId === 'pasture'
      ? pastureSpecFor(cube).outputResource
      : def.outputResource;
  const effOutputAmount =
    themeId === 'pasture'
      ? pastureSpecFor(cube).outputAmount
      : def.outputAmount;
  if (effOutputResource && effOutputAmount) {
    if (themeId === 'sea') {
      const amount = getSeaFishOutput(allCubes, cube).amount;
      if (
        amount > 0 &&
        getStorageHeadroom(allCubes, warehouse, 'fish') < amount
      ) {
        conditions.push('مساحة في مخزن السمك — المخزن ممتلئ');
      }
    } else if (
      getStorageHeadroom(allCubes, warehouse, effOutputResource) <
      effOutputAmount
    ) {
      conditions.push(
        `مخزن ${OPERATING_GOOD_AR[effOutputResource] ?? effOutputResource} ممتلئ`
      );
    }
    if (themeId === 'pasture') {
      const hidePerCycle = pastureSpecFor(cube).hidePerCycle;
      if (
        hidePerCycle > 0 &&
        getStorageHeadroom(allCubes, warehouse, 'hide') < hidePerCycle
      ) {
        conditions.push('مساحة في مخزن الجلد الخام — المخزن ممتلئ');
      }
    }
  }
  return conditions;
}

export function resolveCycleOutput(
  themeId: ThemeId,
  cube: Cube,
  allCubes: Cube[],
  warehouse: Warehouse,
  gold: number,
  _population: number
): {
  gold: number;
  shortage: ShortageReason;
  resourceProduced?: { resource: TradedResourceKey; amount: number } | null;
  /** Chain Step 3, chain-plan element 5 (leather → shoes): the animal
   * kind of a completed pasture cycle — the TICK reducer counts it
   * into the chain ledger's slaughter-cycle counters, the sole source
   * for creating hide. Null for every non-pasture theme. */
  pastureCycle?: 'sheep' | 'cattle' | null;
} {
  const def = THEMES[themeId];
  // Chain element 0: a pasture's real spec comes from its animal kind.
  const pastureSpec = themeId === 'pasture' ? pastureSpecFor(cube) : null;
  const effInputs = pastureSpec
    ? [{ resource: 'crops' as TradedResourceKey, amount: pastureSpec.inputCrops }]
    : def.inputs;
  const effOutputResource = pastureSpec ? pastureSpec.outputResource : def.outputResource;
  const effOutputAmount = pastureSpec ? pastureSpec.outputAmount : def.outputAmount;

  if (themeId === 'sea') {
    const seaOut = getSeaFishOutput(allCubes, cube);
    // Tier 4 (D3): a full batch that does not fit in storage is not
    // produced at all — the fish stay in the sea. Production pauses
    // at the storage cap instead of overflowing it.
    const amount =
      seaOut.amount > 0 &&
      getStorageHeadroom(allCubes, warehouse, 'fish') >= seaOut.amount
        ? seaOut.amount
        : 0;
    warehouse.fish += amount;
    return {
      gold,
      shortage: null,
      resourceProduced:
        amount > 0 ? { resource: 'fish', amount } : null,
    };
  }

  // Tier 4 (D3): same all-or-nothing storage rule for produced
  // goods — when the store cannot take a full batch the cycle
  // produces nothing and consumes nothing (inputs are not burned
  // for goods that would have nowhere to go).
  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // part of the SAME pasture cycle as the meat — if the warehouse
  // cannot take the hide batch, the whole cycle waits (the meat stays
  // in the pasture too). The two products of one animal never desync.
  if (
    effOutputResource &&
    effOutputAmount &&
    getStorageHeadroom(allCubes, warehouse, effOutputResource) <
      effOutputAmount
  ) {
    return { gold, shortage: null, resourceProduced: null, pastureCycle: null };
  }
  if (
    pastureSpec &&
    pastureSpec.hidePerCycle > 0 &&
    getStorageHeadroom(allCubes, warehouse, 'hide') < pastureSpec.hidePerCycle
  ) {
    return { gold, shortage: null, resourceProduced: null, pastureCycle: null };
  }

  // Check required inputs
  if (effInputs && effInputs.length > 0) {
    const canPay = effInputs.every((inp) => (warehouse[inp.resource] ?? 0) >= inp.amount);
    if (!canPay) {
      return {
        gold,
        shortage: getShortageForTheme(themeId),
        resourceProduced: null,
      };
    }
    for (const inp of effInputs) {
      warehouse[inp.resource] = Math.max(0, (warehouse[inp.resource] ?? 0) - inp.amount);
    }
  }

  let resourceProduced: { resource: TradedResourceKey; amount: number } | null = null;
  if (effOutputResource && effOutputAmount) {
    warehouse[effOutputResource] = (warehouse[effOutputResource] ?? 0) + effOutputAmount;
    if (effOutputAmount > 0) {
      resourceProduced = {
        resource: effOutputResource as TradedResourceKey,
        amount: effOutputAmount,
      };
    }
  }

  // Chain Step 3, chain-plan element 5 (leather → shoes): the hide is
  // the slaughter byproduct of THIS cycle — it lands in the warehouse
  // beside the meat, in the same atomic deposit. No prayer bonus on
  // the hide: the bonus blesses the meat (the resourceProduced the
  // caller feeds to applyPrayerResourceBonus); the hide is a fixed
  // count per animal, not a yield to bless.
  let pastureCycle: 'sheep' | 'cattle' | null = null;
  if (pastureSpec && resourceProduced) {
    warehouse.hide = (warehouse.hide ?? 0) + pastureSpec.hidePerCycle;
    pastureCycle = cube.pastureAnimal === 'cattle' ? 'cattle' : 'sheep';
  }

  return { gold, shortage: null, resourceProduced, pastureCycle };
}

/**
 * Shared prayer-bonus accounting (V5 Prompt 2, single math site): +28%
 * efficiency on RESOURCE outputs only, proportional to the share of the
 * building's workers carrying an active prayer buff, with the fractional
 * remainder pooled per cube. Used by advanceProductionTick and by the
 * Prompt 7 chain engine so chain buildings keep the exact same bonus —
 * and every bonus unit is returned explicitly so callers can ledger it.
 */
export function accumulatePrayerBonus(
  pool: Record<number, number>,
  cubeId: number,
  slot: SlotIndex,
  citizens: Citizen[] | undefined,
  producedAmount: number,
  nowTotalGameMinutes: number | undefined
): { extraUnits: number; pool: Record<number, number> } {
  const nextPool: Record<number, number> = { ...pool };
  const canApply =
    typeof nowTotalGameMinutes === 'number' &&
    Number.isFinite(nowTotalGameMinutes) &&
    Array.isArray(citizens) &&
    citizens.length > 0;
  if (!canApply || producedAmount <= 0) return { extraUnits: 0, pool: nextPool };

  let totalWorkers = 0;
  let buffedWorkers = 0;
  for (let i = 0; i < citizens!.length; i++) {
    const c = citizens![i];
    if (c.jobCubeId !== cubeId) continue;
    if (c.jobSlot !== undefined && c.jobSlot !== null && c.jobSlot !== slot) {
      continue;
    }
    totalWorkers += 1;
    if (
      typeof c.prayerBuffUntil === 'number' &&
      Number.isFinite(c.prayerBuffUntil) &&
      c.prayerBuffUntil > nowTotalGameMinutes!
    ) {
      buffedWorkers += 1;
    }
  }
  if (totalWorkers === 0 || buffedWorkers === 0) return { extraUnits: 0, pool: nextPool };

  const buffedRatio = buffedWorkers / totalWorkers;
  const bonus = producedAmount * PRAYER_EFFICIENCY_BONUS * buffedRatio;
  if (!Number.isFinite(bonus) || bonus <= 0) return { extraUnits: 0, pool: nextPool };

  const prevRaw = nextPool[cubeId];
  const prevPool =
    typeof prevRaw === 'number' && Number.isFinite(prevRaw) && prevRaw > 0
      ? prevRaw
      : 0;
  const accumulated = Math.round((prevPool + bonus) * 1e6) / 1e6;
  const extraUnits = Math.floor(accumulated);
  const remainder = Math.min(
    PRAYER_BONUS_POOL_MAX,
    Math.max(0, Math.round((accumulated - extraUnits) * 1e6) / 1e6)
  );
  if (remainder > 0) {
    nextPool[cubeId] = remainder;
  } else {
    delete nextPool[cubeId];
  }
  return { extraUnits, pool: nextPool };
}

export interface ProductionTickResult {
  cubes: Cube[];
  warehouse: Warehouse;
  gold: number;
  prayerBonusPool: Record<number, number>;
  /** Chain Step 3, chain-plan element 5 (leather → shoes): the pasture
   * cycles completed on this tick, by animal — the TICK reducer counts
   * them into the chain ledger's slaughter-cycle counters. */
  pastureCycles: { sheep: number; cattle: number };
  /** Gross units completed this tick, prayer bonus included. The
   * absence report aggregates this; it is never inferred from net
   * warehouse movement (inputs consumed in the same tick would hide
   * real production). */
  producedByResource: Partial<Record<TradedResourceKey, number>>;
}

/**
 * V3.652: registered sea crew only — an adult seat (jobCubeId +
 * jobSlot + jobThemeId triple) in a standing, non-degraded,
 * player-owned sea slot, employer matching the seat (crown seat
 * claims no private employer; private seat names its living owner,
 * never self/spouse), capped at the boat's crew size. A minor's
 * record or a phantom-employer record is not crew: the boat does
 * not fish on it. Mirrors computeEmploymentCounts (workerCounts
 * imports this module, so the seat law is restated, not imported).
 * Age gate applies only when totalMonths is known.
 */
export function registeredSeaCrewCount(
  cubes: readonly Cube[],
  citizens: readonly Citizen[],
  cubeId: number,
  slot: SlotIndex,
  totalMonths?: number
): number {
  const cube = cubes.find((c) => c.id === cubeId);
  if (!cube || cube.owner !== 'player' || cube.degraded) return 0;
  const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
  if (themeId !== 'sea') return 0;
  const crewSize = THEMES.sea.workers;
  const byId = new Map<number, Citizen>();
  for (const c of citizens) if (!byId.has(c.id)) byId.set(c.id, c);
  const seen = new Set<number>();
  let seated = 0;
  for (const c of citizens) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    if (c.jobCubeId !== cubeId || (c.jobSlot ?? 0) !== slot) continue;
    if (c.jobThemeId !== 'sea') continue;
    if (
      typeof totalMonths === 'number' && Number.isFinite(totalMonths) &&
      Math.trunc(totalMonths) - Math.trunc(c.birthMonth) < 18
    ) continue;
    if (typeof cube.privateOwnerId === 'number') {
      const owner = byId.get(cube.privateOwnerId);
      if (
        slot !== 0 || !owner || c.employerId !== cube.privateOwnerId ||
        c.id === cube.privateOwnerId || c.spouseId === cube.privateOwnerId ||
        owner.spouseId === c.id
      ) continue;
    } else if (c.employerId != null) {
      continue;
    }
    seated += 1;
    if (seated >= crewSize) break;
  }
  return Math.min(seated, crewSize);
}

/**
 * V3.474: the pace one general-production slot's progress advances
 * by per 1-second tick — crew living/health/skill factor x kingdom
 * path multiplier, and for the sea the seated-crew share. This is
 * the SAME product advanceProductionTick adds to progress below;
 * the inspector divides remaining cycle units by it so «ثانية
 * متبقية» falls one per real second. V3.472 gave chain buildings
 * this honest ETA, but general themes (forest, mines, sea) still
 * printed raw units while pace bent them (Instinct live: forest
 * counter fell ~0.47/s labelled seconds).
 */
export function cyclePaceForSlot(input: {
  cubes: Cube[];
  citizens?: readonly Citizen[];
  totalMonths?: number;
  kingdomPath?: KingdomPathState;
  cubeId: number;
  slot: SlotIndex;
}): number {
  const { cubes, citizens, cubeId, slot } = input;
  const cube = cubes.find((c) => c.id === cubeId);
  const themeId = cube ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
  if (!themeId || !citizens || citizens.length === 0) return 1;
  // V3.689: registered working crew only, never raw slot records
  // (workerCounts law, V3.611; chain pace fixed V3.663) — the
  // owner's spouse, a dead-employer record, the owner as his own
  // employee, a crown record claiming a private employer, or a
  // private second-slot record bends no pace and no Inspector ETA.
  const workers = computeEmploymentCounts(
    cubes, citizens, input.totalMonths
  ).bySlot.get(makeSlotKey(cubeId, slot)) ?? [];
  let pace = 1;
  if (workers.length > 0) {
    const resource = THEMES[themeId]?.outputResource;
    const pathFactor = resource
      ? pathEffects(input.kingdomPath).productionMultiplier(resource as never)
      : 1;
    pace =
      combinedPaceFactorForWorkers(
        workers,
        Math.max(0, Math.trunc(input.totalMonths ?? 0)),
        themeId
      ) * pathFactor;
  }
  if (themeId === 'sea') {
    // V3.652: any job record means matching has run — a phantom-
    // employer record must not keep the sea on abstract pace.
    const anyJobRecord = citizens.some((c) => c.jobCubeId !== null);
    if (anyJobRecord) {
      // V3.652: registered adult crew only (see registeredSeaCrewCount).
      const seated = registeredSeaCrewCount(
        cubes, citizens, cubeId, slot, input.totalMonths);
      pace *= Math.min(1, seated / Math.max(1, THEMES.sea.workers));
    }
  }
  return Number.isFinite(pace) && pace > 0 ? pace : 1;
}

export function advanceProductionTick(
  cubes: Cube[],
  warehouse: Warehouse,
  gold: number,
  population: number,
  citizens?: Citizen[],
  prayerBonusPool?: Record<number, number>,
  nowTotalGameMinutes?: number,
  totalMonths?: number,
  kingdomPath?: KingdomPathState
): ProductionTickResult {
  const staffing = computeStaffing(cubes, population, citizens);
  // Path effects are fixed for this tick: sanitize/derive once and
  // reuse each resource multiplier instead of rebuilding per slot.
  const pathFx = pathEffects(kingdomPath);
  const pathMultiplierByResource = new Map<string, number>();
  const pathMultiplier = (resource: string): number => {
    let value = pathMultiplierByResource.get(resource);
    if (value === undefined) {
      value = pathFx.productionMultiplier(resource as never);
      pathMultiplierByResource.set(resource, value);
    }
    return value;
  };
  const nextWarehouse: Warehouse = { ...warehouse };
  let nextPrayerBonusPool: Record<number, number> = prayerBonusPool
    ? { ...prayerBonusPool }
    : {};
  // Chain Step 3, chain-plan element 5 (leather → shoes): the pasture
  // cycles completed on this tick, by animal — counted here (both
  // slots) and adopted into the chain ledger by the TICK reducer.
  const pastureCycles = { sheep: 0, cattle: 0 };
  const producedByResource: Partial<Record<TradedResourceKey, number>> = {};
  const recordProduced = (
    produced: { resource: TradedResourceKey; amount: number } | null | undefined,
    extraUnits = 0
  ) => {
    if (!produced || produced.amount <= 0) return;
    producedByResource[produced.resource] =
      (producedByResource[produced.resource] ?? 0) +
      produced.amount +
      Math.max(0, extraUnits);
  };

  // V5 Prompt 2 Element 3 (Single buff application site): +28% efficiency on resource outputs ONLY
  // Never touches gold. Accumulates fractional remainder per cube.
  // Prompt 7: the math lives in accumulatePrayerBonus so the chain engine
  // applies the identical bonus to chain buildings.
  const applyPrayerResourceBonus = (
    cubeId: number,
    slot: SlotIndex,
    produced: { resource: TradedResourceKey; amount: number } | null | undefined
  ) => {
    if (!produced || produced.amount <= 0) return 0;
    const res = accumulatePrayerBonus(
      nextPrayerBonusPool,
      cubeId,
      slot,
      citizens,
      produced.amount,
      nowTotalGameMinutes
    );
    nextPrayerBonusPool = res.pool;
    if (res.extraUnits > 0) {
      nextWarehouse[produced.resource] =
        (nextWarehouse[produced.resource] ?? 0) + res.extraUnits;
    }
    return res.extraUnits;
  };

  // V5 Prompt 9 (plan §3: productivity ↔ living standard): a slot's pace
  // is bent by its own workers' recent lived food history. Exactly 1
  // when no worker has history — legacy scenarios are bit-for-bit kept.
  // V5 Prompt 12: the SAME factor now also carries the workers' illness
  // (combinedPaceFactorForWorkers = living x sickness; a healthy crew
  // keeps the Prompt 9 pace bit-for-bit).
  const paceMonths =
    typeof totalMonths === 'number' && Number.isFinite(totalMonths)
      ? Math.max(0, Math.trunc(totalMonths))
      : monthsFromGameMinutes(nowTotalGameMinutes ?? 0);
  // V3.151 perf: workers indexed by slot once per tick (was a full
  // citizen scan per slot per tick); order preserved, exact result.
  let workersBySlot: Map<string, Citizen[]> | null = null;
  let anyCrownJobCache: boolean | null = null;
  const livingFactor = (cubeId: number, slot: SlotIndex): number => {
    if (!citizens || citizens.length === 0) return 1;
    if (!workersBySlot) {
      // V3.689: registered crew index, built once per tick — raw
      // slot records (spouse/dead-employer/owner-self/fake-employer/
      // private-second-slot) bend no pace. Degraded slots never
      // reach here (the tick skips degraded cubes).
      workersBySlot = computeEmploymentCounts(
        cubes, citizens, paceMonths
      ).bySlot;
    }
    const workers = workersBySlot.get(makeSlotKey(cubeId, slot)) ?? [];
    if (workers.length === 0) return 1;
    // Mega-audit Tier 6 (F1): the slot's own theme names the trade the
    // crew's earned skill is measured in.
    const cube = cubes[cubeId];
    const themeId = cube
      ? slot === 0
        ? cube.themeId
        : cube.secondThemeId
      : null;
    const resource = themeId ? THEMES[themeId]?.outputResource : null;
    const pathFactor = resource ? pathMultiplier(resource) : 1;
    return combinedPaceFactorForWorkers(workers, paceMonths, themeId) * pathFactor;
  };

  // Mega-audit Tier 2-C: fish is caught by people, not by water. A sea
  // slot's pace is scaled by the share of its crew actually seated —
  // full crew fishes at full pace, half a crew at half pace, and an
  // uncrewed sea produces NOTHING (livingFactor alone returns 1 for an
  // empty slot, which is the legacy convention for abstract-staffed
  // buildings; the sea is the first theme whose output is bound to its
  // real crew). Callers that pass no citizens (legacy/test paths) keep
  // the abstract behaviour: computeStaffing already gated the slot on
  // the population budget, so the factor is 1 there.
  // One convention is inherited from the rest of the engine: labor
  // matching runs ONLY at month boundaries, so before the labor office
  // has EVER seated a crown worker (a new kingdom's first month), no
  // building's output is bound to real seats — chain buildings fish
  // their fields abstractly too, and their pace factor is likewise 1
  // with no workers seated. The sea follows the same rule: while no
  // citizen holds any crown job, the abstract staffing gate alone
  // decides; from the first matching onward, the boat's real crew —
  // or its absence — decides. (Without this, a kingdom's first month
  // would starve on a technicality: its fishermen cannot be seated
  // before the first month-end matching exists.)
  const seaCrewPaceFactor = (cubeId: number, slot: SlotIndex): number => {
    if (!citizens || citizens.length === 0) return 1;
    const crewSize = THEMES.sea.workers;
    if (crewSize <= 0) return 1;
    if (anyCrownJobCache === null) {
      // V3.652: any job record means matching has run (see above).
      anyCrownJobCache = citizens.some((c) => c.jobCubeId !== null);
    }
    const anyJobRecord = anyCrownJobCache;
    if (!anyJobRecord) return 1;
    // V3.652: registered adult crew only — a minor's or
    // phantom-employer record does not make the boat fish.
    const seated = registeredSeaCrewCount(
      cubes, citizens, cubeId, slot, paceMonths);
    return Math.min(1, seated / crewSize);
  };

  const nextCubes = cubes.map((cube) => {
    if (cube.owner !== 'player') return cube;
    // V5 Prompt 9 (A2): a degraded building (unpaid upkeep) produces
    // nothing at all until maintenance is paid again.
    if (cube.degraded) return cube;
    if (!cube.themeId && !cube.secondThemeId) return cube;

    let progress = cube.progress;
    let secondProgress = cube.secondProgress;
    let shortage = cube.shortage;
    let secondShortage = cube.secondShortage;
    let mutated = false;

    if (cube.themeId && !CHAIN_MANAGED_THEMES.has(cube.themeId)) {
      const def = THEMES[cube.themeId];
      const cycleSeconds =
        cube.themeId === 'pasture'
          ? pastureSpecFor(cube).cycleSeconds
          : def.cycleSeconds;
      if (cycleSeconds !== null) {
        const isStaffed = staffing.staffedSlots.has(makeSlotKey(cube.id, 0));
        if (isStaffed) {
          // Production-cycle truth (owner play 2026-12-05 22:23,
          // universal law 22:25): the bar advances ONLY while the run
          // can actually produce — the same check the panel reads. A
          // starved building's cycle freezes instead of advancing
          // toward a completion that silently fails.
          if (
            getProductionOperatingConditions(
              cube.themeId,
              cube,
              cubes,
              nextWarehouse,
              true
            ).length === 0
          ) {
            mutated = true;
            progress +=
              livingFactor(cube.id, 0) *
              (cube.themeId === 'sea' ? seaCrewPaceFactor(cube.id, 0) : 1);
            if (progress >= cycleSeconds) {
              const res = resolveCycleOutput(
                cube.themeId,
                cube,
                cubes,
                nextWarehouse,
                0,
                population
              );
              if (res.pastureCycle) pastureCycles[res.pastureCycle] += 1;
              recordProduced(res.resourceProduced, applyPrayerResourceBonus(cube.id, 0, res.resourceProduced));
              if (res.pastureCycle) recordProduced({ resource: 'hide', amount: pastureSpecFor(cube).hidePerCycle });
              // A completion that produced nothing because its inputs
              // or its output room vanished mid-tick is NOT a spent
              // cycle — hold at completion (chain semantics) so it
              // finishes the moment the condition returns.
              if (
                res.shortage !== null ||
                (def.outputResource &&
                  def.outputAmount &&
                  !res.resourceProduced)
              ) {
                progress = cycleSeconds;
              } else {
                progress = 0;
              }
              shortage = res.shortage;
            } else if (shortage && hasInputsForTheme(cube.themeId, nextWarehouse, cube)) {
              shortage = null;
            }
          }
        }
      }
    }

    if (cube.secondThemeId && !CHAIN_MANAGED_THEMES.has(cube.secondThemeId)) {
      const def = THEMES[cube.secondThemeId];
      const cycleSeconds2 =
        cube.secondThemeId === 'pasture'
          ? pastureSpecFor(cube).cycleSeconds
          : def.cycleSeconds;
      if (cycleSeconds2 !== null) {
        const isStaffed = staffing.staffedSlots.has(makeSlotKey(cube.id, 1));
        if (isStaffed) {
          // Production-cycle truth: same gate as slot 0 (see above).
          if (
            getProductionOperatingConditions(
              cube.secondThemeId,
              cube,
              cubes,
              nextWarehouse,
              true
            ).length === 0
          ) {
            mutated = true;
            secondProgress +=
              livingFactor(cube.id, 1) *
              (cube.secondThemeId === 'sea' ? seaCrewPaceFactor(cube.id, 1) : 1);
            if (secondProgress >= cycleSeconds2) {
              const res = resolveCycleOutput(
                cube.secondThemeId,
                cube,
                cubes,
                nextWarehouse,
                0,
                population
              );
              if (res.pastureCycle) pastureCycles[res.pastureCycle] += 1;
              recordProduced(res.resourceProduced, applyPrayerResourceBonus(cube.id, 1, res.resourceProduced));
              if (res.pastureCycle) recordProduced({ resource: 'hide', amount: pastureSpecFor(cube).hidePerCycle });
              // A completion that produced nothing holds at completion
              // (chain semantics) instead of silently burning a cycle.
              if (
                res.shortage !== null ||
                (def.outputResource &&
                  def.outputAmount &&
                  !res.resourceProduced)
              ) {
                secondProgress = cycleSeconds2;
              } else {
                secondProgress = 0;
              }
              secondShortage = res.shortage;
            } else if (
              secondShortage &&
              hasInputsForTheme(cube.secondThemeId, nextWarehouse, cube)
            ) {
              secondShortage = null;
            }
          }
        }
      }
    }

    if (!mutated) return cube;
    return {
      ...cube,
      progress,
      secondProgress,
      shortage,
      secondShortage,
    };
  });

  return {
    cubes: nextCubes,
    warehouse: nextWarehouse,
    gold,
    prayerBonusPool: nextPrayerBonusPool,
    pastureCycles,
    producedByResource,
  };
}

/**
 * Mega-audit Tier 3 (E3, RED-04 High): the board itself used to pass
 * hydrate completely unvalidated — a forged save returned 144/144
 * cubes player-owned with grand markets built, and every downstream
 * system (citizens' homes/jobs, provinces, production) trusted it.
 * This sanitizer rebuilds the board's identity from its structure:
 *  - id/row/col are FORCED from the array index (the board is a fixed
 *    GRID_SIZE x GRID_SIZE grid; position is not the save's to claim);
 *  - owner must be one of player/neutral/bank, else neutral;
 *  - theme ids must exist in THEMES, else the slot is empty;
 *  - at most ONE palace, on a player cube (the first carrier keeps it);
 *  - build timestamps must be finite and not in the future;
 *  - CONNECTIVITY: owned territory (player + bank cubes) must form a
 *    single connected region containing the palace. The founding
 *    layout is a connected block and land is only ever bought adjacent
 *    to owned land, so honest saves always satisfy this; cubes in any
 *    other component revert to neutral wilderness with their buildings
 *    cleared. (A forged FULL-map save is trivially connected — the
 *    save-integrity stamp is the defense there; this stops partial
 *    forgery and scattered-land claims.)
 */
export function sanitizeCubesOnHydrate(rawCubes: unknown, now: number): Cube[] {
  const list = Array.isArray(rawCubes) ? rawCubes : [];
  const out: Cube[] = [];
  let palaceClaimed = false;
  let shopClaimed = false;
  let signalClaimed = false;

  for (let i = 0; i < TOTAL_CUBES; i++) {
    const raw =
      list[i] && typeof list[i] === 'object'
        ? (list[i] as Partial<Cube>)
        : {};
    const owner: Cube['owner'] =
      raw.owner === 'player' || raw.owner === 'bank' ? raw.owner : 'neutral';
    let themeId: Cube['themeId'] =
      typeof raw.themeId === 'string' &&
      (raw.themeId as string) in THEMES
        ? (raw.themeId as ThemeId)
        : null;
    let secondThemeId: Cube['secondThemeId'] =
      typeof raw.secondThemeId === 'string' &&
      (raw.secondThemeId as string) in THEMES
        ? (raw.secondThemeId as ThemeId)
        : null;

    // Single palace, player-owned only.
    const carriesPalace = themeId === 'palace' || secondThemeId === 'palace';
    if (carriesPalace) {
      if (owner !== 'player' || palaceClaimed) {
        if (themeId === 'palace') themeId = null;
        if (secondThemeId === 'palace') secondThemeId = null;
      } else {
        palaceClaimed = true;
      }
    }

    // World-placement fix (2026-12-05): the same crown-building rule
    // for the Diamond & Designs Store — at most ONE, on a player cube,
    // in slot 0 only (it is a full-footprint genesis building; a forged
    // second slot or duplicate is stripped like a forged palace).
    const carriesShop =
      themeId === 'diamond_shop' || secondThemeId === 'diamond_shop';
    if (carriesShop) {
      if (secondThemeId === 'diamond_shop') secondThemeId = null;
      if (themeId === 'diamond_shop') {
        if (owner !== 'player' || shopClaimed) {
          themeId = null;
        } else {
          shopClaimed = true;
        }
      }
    }

    // Signal tower (2026-12-09): same crown rule — at most ONE, player
    // cube, slot 0 only; forged duplicates/second slots are stripped.
    const carriesSignal =
      themeId === 'signal_tower' || secondThemeId === 'signal_tower';
    if (carriesSignal) {
      if (secondThemeId === 'signal_tower') secondThemeId = null;
      if (themeId === 'signal_tower') {
        if (owner !== 'player' || signalClaimed) {
          themeId = null;
        } else {
          signalClaimed = true;
        }
      }
    }

    const cleanBuiltAt = (v: unknown, theme: ThemeId | null): number | null => {
      if (theme === null) return null;
      return typeof v === 'number' && Number.isFinite(v)
        ? Math.max(0, Math.min(now + 300_000, v))
        : now;
    };

    out.push({
      ...(raw as Cube),
      id: i,
      row: Math.floor(i / GRID_SIZE),
      col: i % GRID_SIZE,
      owner,
      themeId,
      secondThemeId,
      builtAt: cleanBuiltAt(raw.builtAt, themeId),
      secondBuiltAt: cleanBuiltAt(raw.secondBuiltAt, secondThemeId),
      // Chain element 0: the pasture's animal kind is the save's to
      // claim only within its two honest values; anything else is a
      // sheep pasture (the legacy default).
      pastureAnimal:
        raw.pastureAnimal === 'cattle'
          ? 'cattle'
          : raw.pastureAnimal === 'sheep'
            ? 'sheep'
            : undefined,
    });
  }

  const seeded = seedNaturalFeatures(out);
  out.splice(0, out.length, ...seeded);

  // Connectivity over owned territory (player + bank), orthogonal.
  const owned = out.map((c) => c.owner === 'player' || c.owner === 'bank');
  const visited = new Array<boolean>(TOTAL_CUBES).fill(false);
  const components: number[][] = [];
  for (let i = 0; i < TOTAL_CUBES; i++) {
    if (!owned[i] || visited[i]) continue;
    const comp: number[] = [];
    const stack = [i];
    visited[i] = true;
    while (stack.length > 0) {
      const cur = stack.pop() as number;
      comp.push(cur);
      const r = Math.floor(cur / GRID_SIZE);
      const c = cur % GRID_SIZE;
      const neighbors = [
        r > 0 ? cur - GRID_SIZE : -1,
        r < GRID_SIZE - 1 ? cur + GRID_SIZE : -1,
        c > 0 ? cur - 1 : -1,
        c < GRID_SIZE - 1 ? cur + 1 : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && owned[n] && !visited[n]) {
          visited[n] = true;
          stack.push(n);
        }
      }
    }
    components.push(comp);
  }
  if (components.length > 1) {
    const palaceIdx = out.findIndex(
      (c) => c.themeId === 'palace' || c.secondThemeId === 'palace'
    );
    let keep = components.find((comp) => comp.includes(palaceIdx));
    if (!keep) {
      keep = components.reduce((a, b) => (b.length > a.length ? b : a));
    }
    const keepSet = new Set(keep);
    // V3.102: a citizen's approved private plot touching the kingdom
    // even only at a corner is part of the kingdom (frontier law);
    // orthogonal-only connectivity stripped it on hydrate and erased
    // every approved private project. Crown/bank land still needs
    // orthogonal connection; a forged private plot not touching the
    // kept component (8-neighbour) is still stripped below.
    let grew = true;
    while (grew) {
      grew = false;
      for (const cube of out) {
        // V3.116: an empty owned plot is frontier bridge land even
        // after its private owner emigrated and the plot reverted
        // (measured seed11: empty plot 5,8 bridged mill 4,8 to the
        // kingdom; owner loss broke the chain and hydrate stripped
        // the solvent mill). Built crown cubes still need orthogonal
        // connection or a private owner — forgery strip unchanged.
        const bridgeLand = typeof cube.privateOwnerId === 'number'
          || (cube.themeId === null && cube.secondThemeId === null);
        if (keepSet.has(cube.id) || cube.owner !== 'player' || !bridgeLand) continue;
        const touches = [...keepSet].some((id) => {
          const k = out[id];
          return Math.max(Math.abs(k.row - cube.row), Math.abs(k.col - cube.col)) === 1;
        });
        if (touches) { keepSet.add(cube.id); grew = true; }
      }
    }
    for (const cube of out) {
      if ((cube.owner === 'player' || cube.owner === 'bank') && !keepSet.has(cube.id)) {
        cube.owner = 'neutral';
        cube.themeId = null;
        cube.secondThemeId = null;
        cube.builtAt = null;
        cube.secondBuiltAt = null;
        cube.privateOwnerId = null;
        cube.collateralLoanId = null;
        cube.bankAskPrice = null;
        cube.bankSeizedMonth = null;
      }
    }
  }
  return out;
}
