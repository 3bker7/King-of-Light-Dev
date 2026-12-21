/**
 * B23 food channel (Chain Step 3, chain-plan element 7): the kingdom's
 * food reaches mouths ONLY through points of sale with real shelf
 * stock — a bakery's bread store, a shop's / grand market's shelf.
 * The central warehouse is wholesale-only: it feeds shelves through
 * the chain engine's paid restock legs, never a household directly.
 *
 * This module owns the two honest questions of the channel:
 *  1. Where can food be bought right now? (staffed, standing points
 *     of sale and what physically sits on their shelves)
 *  2. When a household could not eat, WHY — as a composite cause
 *     chain walked backwards from the shelf to the root link
 *     (plan §7-6): shelf ← transport ← warehouse ← producer ← its
 *     own input. No bare «الأكل خلص» exists anywhere in the system:
 *     every unmet unit carries its broken link, and the 100%-causality
 *     gate in the suites proves a cause exists for every shortage the
 *     month reports.
 */
import { getChainBuildingStatus } from './chains';
import { unitsCountAr } from './countNounAr';
import { makeSlotKey } from './production';
import type {
  BuildingStore,
  ChainState,
  Cube,
  SlotIndex,
  ThemeId,
  Warehouse,
} from './types';

/** The raw foods a shop shelf stocks (V3.76: bread too — bakery sells to the shop, shop sells to people). */
export const SHELF_FOOD_KEYS = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef'] as const;
export type ShelfFoodKey = (typeof SHELF_FOOD_KEYS)[number];
export type RetailFoodKey = ShelfFoodKey | 'bread';

export const RETAIL_FOOD_AR: Record<RetailFoodKey, string> = {
  fish: 'سمك',
  crops: 'خضروات',
  fruit: 'فاكهة',
  dates: 'تمر',
  honey: 'عسل',
  lamb: 'لحم ضأن',
  beef: 'لحم بقر',
  bread: 'خبز',
};

export interface FoodPointOfSale {
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  /** Owning citizen for a private shop/bakery, else null (crown). */
  ownerId: number | null;
  storeKey: string;
}

/**
 * Every staffed, standing point of sale. A degraded building sells
 * nothing (the audit's rule), an unstaffed one has no seller, and a
 * slot with no store record simply has an empty shelf.
 */
export function listFoodPointsOfSale(
  cubes: readonly Cube[],
  staffedSlots: ReadonlySet<string>,
  citizenIds: ReadonlySet<number>
): FoodPointOfSale[] {
  const out: FoodPointOfSale[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    const slots: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
      { slot: 0, themeId: cube.themeId },
      { slot: 1, themeId: cube.secondThemeId },
    ];
    for (const s of slots) {
      if (s.themeId !== 'shop' && s.themeId !== 'grand_market' && s.themeId !== 'bakery') {
        continue;
      }
      if (!staffedSlots.has(makeSlotKey(cube.id, s.slot))) continue;
      const ownerId =
        typeof cube.privateOwnerId === 'number' && citizenIds.has(cube.privateOwnerId)
          ? cube.privateOwnerId
          : null;
      out.push({
        cubeId: cube.id,
        slot: s.slot,
        themeId: s.themeId,
        ownerId,
        storeKey: makeSlotKey(cube.id, s.slot),
      });
    }
  }
  return out;
}

/** What a point of sale sells: the bakery sells its bread; shops sell
 * the five raw foods plus bread (V3.76 broker chain). */
export function posGoods(pos: FoodPointOfSale): readonly RetailFoodKey[] {
  return pos.themeId === 'bakery' ? ['bread'] : [...SHELF_FOOD_KEYS, 'bread'];
}

export function shelfStockOf(
  chains: ChainState | undefined,
  pos: FoodPointOfSale,
  good: RetailFoodKey
): number {
  if (!chains) return 0;
  const store: BuildingStore | undefined = chains.stores[pos.storeKey];
  return store ? Math.max(0, store[good] ?? 0) : 0;
}

export function totalShelfStock(
  chains: ChainState | undefined,
  posList: readonly FoodPointOfSale[],
  good: RetailFoodKey
): number {
  let sum = 0;
  for (const pos of posList) {
    if (posGoods(pos).includes(good)) sum += shelfStockOf(chains, pos, good);
  }
  return sum;
}

export interface FoodShopStatus {
  /** Units physically on this shelf, per good (bread included:
   *  posGoods sells it from the shop shelf, V3.334). */
  shelf: Record<RetailFoodKey, number>;
  /** Units on restock legs heading to this shelf, per good. */
  inbound: Record<RetailFoodKey, number>;
  totalOnShelf: number;
}

/** The food shop's own truthful panel data (retail endpoint). */
export function getFoodShopStatus(
  chains: ChainState,
  cubeId: number,
  slot: SlotIndex
): FoodShopStatus {
  const key = makeSlotKey(cubeId, slot);
  const store = chains.stores[key];
  const shelf = {} as Record<RetailFoodKey, number>;
  const inbound = {} as Record<RetailFoodKey, number>;
  let totalOnShelf = 0;
  // V3.334: bread sits on the shop shelf and sells from it
  // (posGoods), so the shelf truth must count it — before, a
  // bread-only shelf read as «مفيش أكل» while citizens bought it.
  for (const good of [...SHELF_FOOD_KEYS, 'bread'] as const) {
    shelf[good] = store ? Math.max(0, store[good] ?? 0) : 0;
    totalOnShelf += shelf[good];
    inbound[good] = 0;
  }
  for (const job of chains.jobs) {
    if (job.toKey !== key) continue;
    if (
      (SHELF_FOOD_KEYS as readonly string[]).includes(job.resource) ||
      job.resource === 'bread'
    ) {
      inbound[job.resource as RetailFoodKey] += job.amount;
    }
  }
  return { shelf, inbound, totalOnShelf };
}

/** Producer theme that puts each retail good into the warehouse. */
const PRODUCER_THEME: Record<RetailFoodKey, ThemeId> = {
  fish: 'sea',
  crops: 'farm',
  fruit: 'orchard',
  dates: 'palm_grove',
  honey: 'apiary',
  lamb: 'pasture',
  beef: 'pasture',
  bread: 'bakery',
};

const PRODUCER_AR: Record<RetailFoodKey, string> = {
  fish: 'المنطقة البحرية',
  crops: 'المزرعة',
  fruit: 'البستان',
  dates: 'بستان النخيل',
  honey: 'المنحل',
  lamb: 'المرعى',
  beef: 'المرعى',
  bread: 'المخبز',
};

export interface FoodShortageCause {
  good: RetailFoodKey;
  /** The full composite sentence: shelf state ← its cause ← root. */
  sentenceAr: string;
  /** The theme whose state is the root link, when one exists. */
  rootThemeId: ThemeId | null;
}

function findProducerCube(
  cubes: readonly Cube[],
  themeId: ThemeId
): { cube: Cube; slot: SlotIndex } | null {
  // V3.577: a standing producer is the one read — a degraded stopped
  // producer listed first must not hide it. The degraded one is only
  // the fallback, so its maintenance stop can be named as the cause.
  let stopped: { cube: Cube; slot: SlotIndex } | null = null;
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const slot: SlotIndex | null =
      cube.themeId === themeId ? 0 : cube.secondThemeId === themeId ? 1 : null;
    if (slot === null) continue;
    if (!cube.degraded) return { cube, slot };
    if (!stopped) stopped = { cube, slot };
  }
  return stopped;
}

/**
 * The composite cause for one good that could not be bought. Walks
 * backwards from the shelf:
 *   shelf empty → is a restock leg already carrying it? → does the
 *   warehouse hold it (transport link broken) → is a producer
 *   standing, and what does ITS status say (recursing one link into
 *   the bread chain: bakery ← mill ← wheat farm)?
 * Always returns a sentence; «unknown» is not an allowed output.
 */
export function explainFoodShortage(input: {
  good: RetailFoodKey;
  cubes: readonly Cube[];
  warehouse: Warehouse;
  chains?: ChainState;
  posList: readonly FoodPointOfSale[];
  staffedSlots?: ReadonlySet<string>;
}): FoodShortageCause {
  const { good, cubes, warehouse, chains, posList } = input;
  const staffed = input.staffedSlots
    ? new Set(input.staffedSlots)
    : new Set<string>();
  const goodAr = RETAIL_FOOD_AR[good];
  const shelf = totalShelfStock(chains, posList, good);
  if (shelf > 0) {
    return {
      good,
      sentenceAr: `«${goodAr}» متوفر على الرفوف (${unitsCountAr(shelf)}) — النقص عند هذه\nالأسرة مالي لا مخزوني.`,
      rootThemeId: null,
    };
  }
  // Transport link: stock exists upstream, the shelf is empty.
  const inbound = (chains?.jobs ?? []).some(
    (j) => j.resource === good && posList.some((p) => p.storeKey === j.toKey)
  );
  const inWarehouse = Math.max(0, warehouse[good as keyof Warehouse] as number ?? 0);
  if (inWarehouse > 0) {
    return {
      good,
      sentenceAr: inbound
        ? `لا ${goodAr} على الرفوف بعد:\n${unitsCountAr(inWarehouse)} في مخزن المملكة وحمّال في الطريق بها إلى\nالرف — النقص حلقة نقل لم تكتمل.\nومش وصول مضمون بتاريخ.`
        : `لا ${goodAr} على الرفوف: ${unitsCountAr(inWarehouse)} في مخزن المملكة لكن\nلا طلب نقل وصل بالرف بعد — حلقة النقل\nهي المكسورة.`,
      rootThemeId: null,
    };
  }
  // Producer link: the warehouse itself is empty of the good.
  const producerTheme = PRODUCER_THEME[good];
  const found = findProducerCube(cubes, producerTheme);
  if (!found) {
    return {
      good,
      sentenceAr: `لا ${goodAr} : مخزن المملكة فارغ ولا يوجد ${PRODUCER_AR[good]}\nفي المملكة أصلًا — ابنِ واحدًا أو استورد.`,
      rootThemeId: producerTheme,
    };
  }
  // V3.577: the only producer is stopped for unpaid maintenance —
  // name that root, never missing workers (staffing excludes it).
  if (found.cube.degraded) {
    return {
      good,
      sentenceAr: `لا ${goodAr}: المخزن فارغ و${PRODUCER_AR[good]} واقف صيانة — ادفعها يرجع ينتج.`,
      rootThemeId: producerTheme,
    };
  }
  if (chains && (producerTheme === 'bakery')) {
    const status = getChainBuildingStatus(
      cubes as Cube[],
      chains,
      warehouse,
      found.cube.id,
      found.slot,
      staffed
    );
    if (status && status.state === 'no_input') {
      // One link deeper: the bakery's flour comes from the mill,
      // whose wheat comes from the wheat farm.
      const mill = findProducerCube(cubes, 'mill');
      if (mill) {
        const millStatus = getChainBuildingStatus(cubes as Cube[], chains, warehouse, mill.cube.id, mill.slot, staffed);
        if (millStatus && millStatus.state === 'no_input') {
          const wheatFarm = findProducerCube(cubes, 'wheat_farm');
          if (!wheatFarm) {
            return {
              good,
              sentenceAr: `لا خبز اليوم: المخبز بلا دقيق لأن الطاحونة بلا\nقمح — ولا مزرعة قمح في المملكة (ابنِ مزرعة\nقمح).`,
              rootThemeId: 'wheat_farm',
            };
          }
          const farmStatus = getChainBuildingStatus(cubes as Cube[], chains, warehouse, wheatFarm.cube.id, wheatFarm.slot, staffed);
          return {
            good,
            sentenceAr: `لا خبز اليوم: المخبز بلا دقيق\nالطاحونة بلا قمح — ${farmStatus?.blockerAr ?? 'مزرعة القمح واقفة.'}`,
            rootThemeId: 'wheat_farm',
          };
        }
        return {
          good,
          sentenceAr: `لا خبز اليوم: المخبز بلا دقيق — ${millStatus?.blockerAr ?? 'الطاحونة واقفة.'}`,
          rootThemeId: 'mill',
        };
      }
    }
    if (status && status.state !== 'working') {
      return {
        good,
        sentenceAr: `لا خبز اليوم: ${status.blockerAr}`,
        rootThemeId: 'bakery',
      };
    }
  }
  // General (non-chain) producer: unstaffed first (a building with no
  // crew produces nothing and says so), then the cube's shortage flag.
  if (
    input.staffedSlots &&
    !staffed.has(makeSlotKey(found.cube.id, found.slot))
  ) {
    return {
      good,
      sentenceAr: `لا ${goodAr}: المخزن فارغ و${PRODUCER_AR[good]} بلا عمال — زوّد السكان يشتغل.`,
      rootThemeId: producerTheme,
    };
  }
  const shortage = found.slot === 0 ? found.cube.shortage : found.cube.secondShortage;
  if (shortage === 'no_water') {
    // V3.1369: a maintenance-stopped well with no operating well
    // beside it is the root — stored water reaches nobody without
    // a standing well (V3.1324) and the advisor opens the stopped
    // well first (V3.1304), so name it instead of advising
    // another well. An operating well keeps the build advice:
    // then the shortage is amount, not a locked supply.
    const wells = cubes.filter(
      (c) => c.owner === 'player' &&
        (c.themeId === 'well' || c.secondThemeId === 'well')
    );
    if (wells.length > 0 && wells.every((c) => c.degraded)) {
      return {
        good,
        sentenceAr: `لا ${goodAr}: المخزن فارغ و${PRODUCER_AR[good]} واقف لنقص الماء —\nالبئر واقف صيانة، ادفعها يوصل الماء.`,
        rootThemeId: 'well',
      };
    }
    return {
      good,
      sentenceAr: `لا ${goodAr} : مخزن المملكة فارغ و${PRODUCER_AR[good]} واقف لنقص\nالماء — ابنِ بئرًا.`,
      rootThemeId: 'well',
    };
  }
  if (shortage) {
    // V3.1406: the missing input is named in Arabic and is the
    // root — the raw shortage code (no_crops) reached the
    // player's face, and the producer root armed another
    // pasture instead of the farm whose crops it waits for.
    const INPUT_ROOT: Partial<Record<string, { inputAr: string; root: ThemeId; rootAr: string }>> = {
      no_crops: { inputAr: 'خضروات', root: 'farm', rootAr: 'مزرعة الخضروات' },
      no_flour: { inputAr: 'دقيق', root: 'mill', rootAr: 'الطاحونة' },
      no_wheat: { inputAr: 'قمح', root: 'wheat_farm', rootAr: 'مزرعة القمح' },
    };
    const input = INPUT_ROOT[shortage];
    if (input) {
      const rootCubes = cubes.filter(
        (c) => c.owner === 'player' &&
          (c.themeId === input.root || c.secondThemeId === input.root)
      );
      if (rootCubes.length > 0 && rootCubes.every((c) => c.degraded)) {
        return {
          good,
          sentenceAr: `لا ${goodAr}: المخزن فارغ و${PRODUCER_AR[good]} واقف بلا ${input.inputAr} —\n${input.rootAr} واقفة صيانة، ادفعها.`,
          rootThemeId: input.root,
        };
      }
      return {
        good,
        sentenceAr: `لا ${goodAr}: المخزن فارغ و${PRODUCER_AR[good]} واقف بلا ${input.inputAr} —\nابنِ ${input.rootAr} تغذّيه.`,
        rootThemeId: input.root,
      };
    }
    return {
      good,
      sentenceAr: `لا ${goodAr} : مخزن المملكة فارغ و${PRODUCER_AR[good]} واقف لنقص\nمدخلاته — أكمِل سلسلته.`,
      rootThemeId: producerTheme,
    };
  }
  return {
    good,
    sentenceAr: `لا ${goodAr} : مخزن المملكة فارغ و${PRODUCER_AR[good]} لم يُنتج\nما يكفي هذا الموسم — النقص في الإنتاج نفسه.`,
    rootThemeId: producerTheme,
  };
}
