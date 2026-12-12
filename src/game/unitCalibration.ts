/**
 * V3.82 — Gemini unit-calibration draft, audited (development only).
 *
 * Accepted: packages are a SEPARATE layer over the existing base
 * units, and migration never deletes stock. A 100 g seed packet is
 * 4 x 25 g base seed units; a 1 kg wheat/bread pack is an integer
 * multiple of the base unit. Packing/unpacking conserves base units
 * exactly, so recipes (unit counts) and prices (silver per base
 * unit) do not move.
 *
 * Rejected for now: redefining most base units to 1 kg (or seeds to
 * a 100 g BASE unit) and raising test volume 40/80 L to 45/90 L.
 * A base-unit change without rescaling every recipe amount, stock,
 * target and price silently reprices goods per kilogram (wheat
 * 9 silver/500 g = 18/kg would become 9/kg; seeds 6/25 g = 240/kg
 * would become 60/kg at 100 g). The draft baskets (shop 17 kg/33 L,
 * warehouse 39 kg/84.98 L) arrive without composition, so they are
 * proposal evidence, not a real play basket; baskets derived from
 * the game's own priority minimums fit 20 kg/40 L and 40 kg/80 L.
 * Owner weight law is untouched: shop 20 kg, warehouse 40 kg.
 */
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY, maxAdditionalUnits,
  remainingCapacity, signedCapacityAr, storageUsage, validateStockMap,
  type StockMap, type StorageCapacity, type StorageGood,
} from './storageDistribution';
import { BASE_BUY_PRICES } from './constants';

export interface CanonicalPackage {
  good: StorageGood;
  /** Base units inside one package — always a positive integer. */
  baseUnitsPerPackage: number;
  labelAr: string;
}

/**
 * Exact packages only: seeds 4x25 g = 100 g packet; wheat 2x500 g,
 * bread 4x250 g, water 1x1000 g, hide 1x1000 g, cotton/flax
 * 5x200 g = 1 kg packs. Goods with no exact integer pack to a round
 * mass get none here rather than an invented fractional package.
 */
export const CANONICAL_PACKAGES: readonly CanonicalPackage[] = [
  { good: 'seeds', baseUnitsPerPackage: 4, labelAr: 'كيس بذور 100 جم' },
  { good: 'wheat', baseUnitsPerPackage: 2, labelAr: 'عبوة قمح 1 كجم' },
  { good: 'bread', baseUnitsPerPackage: 4, labelAr: 'عبوة عيش 1 كجم' },
  { good: 'water', baseUnitsPerPackage: 1, labelAr: 'عبوة ماء 1 كجم' },
  { good: 'hide', baseUnitsPerPackage: 1, labelAr: 'جلد خام 1 كجم' },
  { good: 'cotton', baseUnitsPerPackage: 5, labelAr: 'بالة قطن 1 كجم' },
  { good: 'flax', baseUnitsPerPackage: 5, labelAr: 'بالة كتان 1 كجم' },
];

export function canonicalPackage(good: StorageGood): CanonicalPackage | null {
  return CANONICAL_PACKAGES.find(p => p.good === good) ?? null;
}

export interface PackagePhysical {
  good: StorageGood;
  packages: number;
  baseUnits: number;
  weightGrams: number;
  volumeMl: number;
  /** Silver for the whole package at the base-unit anchor; null when
   *  the good has no bourse anchor (meal/drink are prepared goods). */
  anchorPriceSilver: number | null;
}

/** Package physics is DERIVED from the base unit, never redeclared. */
export function packagePhysical(
  good: StorageGood, packages: number,
): { ok: boolean; errorsAr: string[]; physical: PackagePhysical | null } {
  const errorsAr: string[] = [];
  const phys = GOOD_PHYSICAL[good];
  const pack = canonicalPackage(good);
  if (!phys) errorsAr.push(`سلعة مجهولة «${String(good)}»`);
  if (!pack) errorsAr.push(`لا عبوة قياسية معلنة لـ${phys?.nameAr ?? String(good)} — الوحدة الأساسية كما هي`);
  if (!Number.isInteger(packages) || packages <= 0)
    errorsAr.push('عدد العبوات يجب أن يكون عددًا صحيحًا موجبًا');
  if (errorsAr.length > 0 || !phys || !pack) return { ok: false, errorsAr, physical: null };
  const baseUnits = packages * pack.baseUnitsPerPackage;
  const anchor = (BASE_BUY_PRICES as Partial<Record<StorageGood, number>>)[good];
  return {
    ok: true, errorsAr,
    physical: {
      good, packages, baseUnits,
      weightGrams: baseUnits * phys.weightGrams,
      volumeMl: baseUnits * phys.volumeMl,
      anchorPriceSilver: anchor === undefined ? null : baseUnits * anchor,
    },
  };
}

export interface PackResult {
  ok: boolean;
  errorsAr: string[];
  /** Loose base units after the operation (input never mutated). */
  stock: StockMap;
  packages: number;
  baseUnitsMoved: number;
}

function validLooseQty(stock: StockMap, good: StorageGood): number | null {
  const qty = stock?.[good] ?? 0;
  return typeof qty === 'number' && Number.isFinite(qty) && qty >= 0 ? qty : null;
}

/** Pack loose base units into packages. Conserves base units exactly;
 *  insufficient/corrupt stock refuses and moves nothing. */
export function packBaseUnits(stock: StockMap, good: StorageGood, packages: number): PackResult {
  const checked = packagePhysical(good, packages);
  const have = validLooseQty(stock, good);
  if (!checked.ok || !checked.physical || have === null || have < checked.physical.baseUnits) {
    return {
      ok: false, stock: { ...stock }, packages: 0, baseUnitsMoved: 0,
      errorsAr: checked.errorsAr.length > 0 ? checked.errorsAr
        : [`مخزون ${GOOD_PHYSICAL[good].nameAr} الحر لا يكفي لتعبئة ${packages} عبوة — لا شيء تحرك`],
    };
  }
  return {
    ok: true, errorsAr: [], packages, baseUnitsMoved: checked.physical.baseUnits,
    stock: { ...stock, [good]: have - checked.physical.baseUnits },
  };
}

/** Unpack packages back to loose base units — the exact inverse. */
export function unpackPackages(stock: StockMap, good: StorageGood, packages: number): PackResult {
  const checked = packagePhysical(good, packages);
  const have = validLooseQty(stock, good);
  if (!checked.ok || !checked.physical || have === null) {
    return {
      ok: false, stock: { ...stock }, packages: 0, baseUnitsMoved: 0,
      errorsAr: checked.errorsAr.length > 0 ? checked.errorsAr : ['مخزون حر فاسد — لا شيء تحرك'],
    };
  }
  return {
    ok: true, errorsAr: [], packages, baseUnitsMoved: checked.physical.baseUnits,
    stock: { ...stock, [good]: have + checked.physical.baseUnits },
  };
}

export interface MigrationPlan {
  ok: boolean;
  errorsAr: string[];
  /** The migrated stock: identical quantities, nothing deleted. */
  stock: StockMap;
  deletedQty: 0;
  usage: StorageCapacity;
  /** Signed remainder for UI: negative = declared surplus. */
  remaining: StorageCapacity;
  surplus: StorageCapacity;
  labelAr: string;
  /** Over capacity: stock drains by sale/use; new inflow is bounded
   *  by inflowRoom (0 while surplus lasts). Never seized. */
  drainOnly: boolean;
  inflowRoom: Partial<Record<StorageGood, number>>;
}

/**
 * Migration to any (re)calibrated capacity without deleting stock:
 * quantities carry over verbatim, surplus is declared signed, and
 * only future inflow is bounded. Corrupt stock is refused as-is —
 * reported, never silently cleaned away.
 */
export function planUnitMigration(stock: StockMap, capacity: StorageCapacity): MigrationPlan {
  const carried: StockMap = { ...stock };
  const validation = validateStockMap(stock);
  const capacityOk = !!capacity
    && Number.isFinite(capacity.weightGrams) && capacity.weightGrams > 0
    && Number.isFinite(capacity.volumeMl) && capacity.volumeMl > 0;
  const errorsAr = [...validation.errorsAr];
  if (!capacityOk) errorsAr.push('سعة فاسدة — الترحيل مرفوض والمخزون كما هو');
  const usage = validation.ok ? storageUsage(carried) : { weightGrams: 0, volumeMl: 0 };
  const remaining = capacityOk && validation.ok
    ? remainingCapacity(carried, capacity)
    : { weightGrams: 0, volumeMl: 0 };
  const surplus = {
    weightGrams: Math.max(0, -remaining.weightGrams),
    volumeMl: Math.max(0, -remaining.volumeMl),
  };
  const inflowRoom: Partial<Record<StorageGood, number>> = {};
  if (capacityOk && validation.ok) {
    for (const good of Object.keys(GOOD_PHYSICAL) as StorageGood[])
      inflowRoom[good] = maxAdditionalUnits(carried, good, capacity);
  }
  return {
    ok: errorsAr.length === 0, errorsAr, stock: carried, deletedQty: 0,
    usage, remaining, surplus, labelAr: signedCapacityAr(remaining),
    drainOnly: surplus.weightGrams > 0 || surplus.volumeMl > 0, inflowRoom,
  };
}

export interface PlayBasket {
  stock: StockMap;
  usage: StorageCapacity;
  basisAr: string;
}

/**
 * A basket from the game's OWN replenishment data (priority +
 * min/target stock in GOOD_PHYSICAL), not from a draft table:
 * shop = priority-1 essentials at minimum; warehouse = priority
 * 1-2 goods at minimum (what a warehouse must hold to refill shops).
 */
export function playBasket(maxPriority: 1 | 2 | 3 | 4 | 5, level: 'min' | 'target'): PlayBasket {
  const stock: StockMap = {};
  for (const [good, phys] of Object.entries(GOOD_PHYSICAL) as Array<[StorageGood, typeof GOOD_PHYSICAL[StorageGood]]>) {
    if (phys.priority <= maxPriority)
      stock[good] = level === 'min' ? phys.minStock : phys.targetStock;
  }
  return {
    stock, usage: storageUsage(stock),
    basisAr: `أولوية ≤${maxPriority} عند ${level === 'min' ? 'الحد الأدنى' : 'المستهدف'} من GOOD_PHYSICAL الحالي`,
  };
}

/** What redefining a base unit does to its price per kilogram when
 *  the silver-per-unit anchor is left unchanged (the draft's risk). */
export function baseUnitChangeImpact(good: StorageGood, newWeightGrams: number): {
  currentWeightGrams: number;
  anchorSilverPerUnit: number | null;
  silverPerKgBefore: number | null;
  silverPerKgAfter: number | null;
  /** after/before; 0.5 = the good silently halves in price per kg. */
  pricePerKgFactor: number | null;
} {
  const phys = GOOD_PHYSICAL[good];
  const anchor = (BASE_BUY_PRICES as Partial<Record<StorageGood, number>>)[good] ?? null;
  const perKg = (grams: number) =>
    anchor === null || !Number.isFinite(grams) || grams <= 0 ? null : anchor / (grams / 1000);
  const before = perKg(phys.weightGrams);
  const after = perKg(newWeightGrams);
  return {
    currentWeightGrams: phys.weightGrams, anchorSilverPerUnit: anchor,
    silverPerKgBefore: before, silverPerKgAfter: after,
    pricePerKgFactor: before && after ? after / before : null,
  };
}

export const VOLUME_CALIBRATION_DECISION = {
  /** Adopted test volume stays (owner weight 20/40 kg untouched). */
  adopted: { shop: SHOP_CAPACITY, warehouse: WAREHOUSE_CAPACITY },
  /** Gemini proposal 45/90 L (median 1.5 ml/g x 1.5 margin): a
   *  proposal, not a decision — NOT adopted without a composed
   *  real play basket that fails 40/80 and passes 45/90. */
  proposalVolumeMl: { shop: 45_000, warehouse: 90_000 },
  proposalAdopted: false,
  /** Draft baskets as received: no composition declared, so they
   *  cannot prove 45/90. Shop basket fits 40 L already; warehouse
   *  basket exceeds 80 L by 4.98 L but its contents are unknown. */
  draftBaskets: {
    shop: { weightGrams: 17_000, volumeMl: 33_000, compositionDeclared: false },
    warehouse: { weightGrams: 39_000, volumeMl: 84_980, compositionDeclared: false },
  },
  reasonAr: 'سلة لعب حقيقية من أولويات/حدود اللعبة تدخل 40/80 لتر؛ سلة المسودة بلا تركيب لا تثبت 45/90، ورفع الحجم يضعف قيد السلع المنتفخة (عيش/قطن) بلا دليل لعب',
} as const;
