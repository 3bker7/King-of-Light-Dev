/**
 * V3.77 — Storage + distribution (تخزين وتوزيع), development only.
 *
 * Owner rules (احمد, 2026-12-12):
 *  - One shop stores 20 kg / 40 L; one warehouse 40 kg / 80 L
 *    (احمد + ChatGPT calibration, superseding the first 40/70).
 *  - Every good has a real weight AND volume (grams..kilograms), so
 *    capacity — not a unit count — drives building more shops and
 *    the distribution logic. Both dimensions bind and are
 *    calibratable data: 20 kg/40 L shop, 40 kg/80 L warehouse.
 *  - A warehouse is linked by its owner to HIS shops (or a chosen
 *    group of them) only. A king with 3 shops: his warehouse feeds
 *    those 3 at shortage and never a rival/citizen shop. A citizen
 *    warehouse is hers: the king neither draws from it nor stores
 *    in it for free. Cross-owner use exists only as a priced
 *    contract — partnership (profit share), rent (fee), supply/sale
 *    (priced goods) — never disguised free use.
 *  - Visible replenishment: an empty shop requests goods, its own
 *    warehouse accepts and reserves (available stock falls at
 *    reservation), a real worker walks to the warehouse, loads
 *    (weight/volume/carrier capacity/time), walks back on streets
 *    and bridges (never sea), unloads — shop stock rises ONLY at
 *    delivery. Goods are counted exactly once: warehouse-available,
 *    reserved/in-transit job, or shop — never two places.
 *  - Future delivery/shipping companies are NOT built now; the
 *    shipment contracts below (ownership vs custody, carrier
 *    capacity, route/time/cost, guarantee, damage/loss/delay, proof
 *    of delivery, cash-on-delivery, returns, competing carriers and
 *    reputation) are the extensible interfaces + anti-exploit state
 *    machine they will plug into. Internal same-owner transport is
 *    distinguished from a shipping service for another party, which
 *    is a real priced deal — never free, never double-owned, never
 *    sold twice in transit, never capacity-evading.
 *
 * Boundary declared: the palace central reserve keeps its legacy
 * per-good capacity (it is the kingdom treasury store, not a built
 * warehouse); the 40 kg law binds every built warehouse_bldg, and a
 * citizen warehouse no longer inflates the king's central capacity.
 * Capacity binds INFLOWS: legacy over-full stock is never seized, it
 * drains by sale/use while new inflow is refused with an Arabic
 * reason (the same law the central store already lived by).
 */
import { brokerQuote, applyInstantTrades, createReceipt, type LivePressure, type TradeReceipt } from './liveBourse';
import type {
  BuildingStore, ChainResourceKey, Cube, PriceMap, PurchaseOwner,
  ResourceKey, SlotIndex, StorageAgreement, ThemeId,
} from './types';

export type StorageGood = ResourceKey | 'meal' | 'drink';
export type OwnerSeat = PurchaseOwner;

export interface PhysicalGood {
  nameAr: string;
  /** Weight of ONE game unit, grams (1 g .. kilograms). */
  weightGrams: number;
  /** Volume of ONE game unit, millilitres. */
  volumeMl: number;
  /** Replenishment priority: 1 = essential (seeds/bread), 5 = luxury. */
  priority: 1 | 2 | 3 | 4 | 5;
  /** Shop minimum stock the warehouse refills toward. */
  minStock: number;
  /** Shop target stock after a refill. */
  targetStock: number;
}

/**
 * Physical data per unit. A unit is a trade bundle, not 1 kg: a seed
 * packet, a grain sack, a loaf. Calibrated so the V3.76 bread chain
 * flows through one shop (seeds/wheat/flour are light) while finished
 * bread and heavy goods genuinely fill 20 kg/40 L and push the owner
 * toward a second shop / a linked warehouse.
 */
export const GOOD_PHYSICAL: Record<StorageGood, PhysicalGood> = {
  seeds:   { nameAr: 'بذور قمح', weightGrams: 25,   volumeMl: 35,   priority: 1, minStock: 8,  targetStock: 16 },
  wheat:   { nameAr: 'قمح',      weightGrams: 500,  volumeMl: 650,  priority: 2, minStock: 8,  targetStock: 16 },
  flour:   { nameAr: 'دقيق',     weightGrams: 400,  volumeMl: 700,  priority: 2, minStock: 8,  targetStock: 16 },
  bread:   { nameAr: 'عيش',      weightGrams: 250,  volumeMl: 900,  priority: 1, minStock: 12, targetStock: 24 },
  fish:    { nameAr: 'سمك',      weightGrams: 400,  volumeMl: 500,  priority: 2, minStock: 8,  targetStock: 16 },
  crops:   { nameAr: 'خضروات',   weightGrams: 300,  volumeMl: 600,  priority: 2, minStock: 8,  targetStock: 16 },
  fruit:   { nameAr: 'فاكهة',    weightGrams: 300,  volumeMl: 550,  priority: 3, minStock: 6,  targetStock: 12 },
  dates:   { nameAr: 'تمر',      weightGrams: 250,  volumeMl: 400,  priority: 3, minStock: 6,  targetStock: 12 },
  honey:   { nameAr: 'عسل',      weightGrams: 500,  volumeMl: 350,  priority: 3, minStock: 4,  targetStock: 8 },
  tea:     { nameAr: 'شاي',      weightGrams: 200, volumeMl: 600, priority: 3, minStock: 6, targetStock: 12 },
  wool:    { nameAr: 'صوف',      weightGrams: 400, volumeMl: 1800, priority: 3, minStock: 6, targetStock: 12 },
  brick:   { nameAr: 'طوب',      weightGrams: 2500, volumeMl: 1200, priority: 3, minStock: 6, targetStock: 12 },
  glass:   { nameAr: 'زجاج',     weightGrams: 800, volumeMl: 1000, priority: 3, minStock: 4, targetStock: 8 },
  coal:   { nameAr: 'فحم',      weightGrams: 1500, volumeMl: 1200, priority: 3, minStock: 6, targetStock: 12 },
  steel:  { nameAr: 'صلب',      weightGrams: 2000, volumeMl: 800, priority: 3, minStock: 4, targetStock: 8 },
  rubber: { nameAr: 'مطاط',     weightGrams: 800, volumeMl: 1500, priority: 3, minStock: 4, targetStock: 8 },
  gears:  { nameAr: 'تروس',     weightGrams: 1500, volumeMl: 700, priority: 3, minStock: 4, targetStock: 8 },
  lamb:    { nameAr: 'لحم ضأن',  weightGrams: 600,  volumeMl: 700,  priority: 2, minStock: 6,  targetStock: 12 },
  beef:    { nameAr: 'لحم بقر',  weightGrams: 800,  volumeMl: 900,  priority: 2, minStock: 6,  targetStock: 12 },
  water:   { nameAr: 'ماء',      weightGrams: 1000, volumeMl: 1000, priority: 1, minStock: 10, targetStock: 20 },
  wood:    { nameAr: 'خشب',      weightGrams: 2000, volumeMl: 3000, priority: 4, minStock: 4,  targetStock: 8 },
  stone:   { nameAr: 'حجر',      weightGrams: 5000, volumeMl: 2000, priority: 4, minStock: 2,  targetStock: 4 },
  iron:    { nameAr: 'حديد',     weightGrams: 3000, volumeMl: 800,  priority: 4, minStock: 2,  targetStock: 4 },
  copper:  { nameAr: 'نحاس',     weightGrams: 3000, volumeMl: 700,  priority: 4, minStock: 2,  targetStock: 4 },
  goldOre: { nameAr: 'خام ذهب',  weightGrams: 2000, volumeMl: 600,  priority: 5, minStock: 1,  targetStock: 2 },
  gem:     { nameAr: 'جوهرة',    weightGrams: 5,    volumeMl: 3,    priority: 5, minStock: 1,  targetStock: 2 },
  tools:   { nameAr: 'أدوات',    weightGrams: 800,  volumeMl: 1200, priority: 3, minStock: 4,  targetStock: 8 },
  jewelry: { nameAr: 'مجوهرات',  weightGrams: 50,   volumeMl: 80,   priority: 5, minStock: 1,  targetStock: 2 },
  oil:     { nameAr: 'نفط',      weightGrams: 900,  volumeMl: 1000, priority: 4, minStock: 2,  targetStock: 4 },
  cotton:  { nameAr: 'قطن',      weightGrams: 200,  volumeMl: 1500, priority: 3, minStock: 6,  targetStock: 12 },
  flax:    { nameAr: 'كتان',     weightGrams: 200,  volumeMl: 1200, priority: 3, minStock: 6,  targetStock: 12 },
  cloth:   { nameAr: 'قماش',     weightGrams: 300,  volumeMl: 800,  priority: 3, minStock: 6,  targetStock: 12 },
  clothes: { nameAr: 'ملابس',    weightGrams: 400,  volumeMl: 1000, priority: 3, minStock: 6,  targetStock: 12 },
  hide:    { nameAr: 'جلد خام',  weightGrams: 1000, volumeMl: 1500, priority: 4, minStock: 4,  targetStock: 8 },
  leather: { nameAr: 'جلد مدبوغ', weightGrams: 700, volumeMl: 900,  priority: 3, minStock: 4,  targetStock: 8 },
  shoes:   { nameAr: 'حذاء',     weightGrams: 600,  volumeMl: 1400, priority: 3, minStock: 4,  targetStock: 8 },
  meal:    { nameAr: 'وجبة',     weightGrams: 400,  volumeMl: 700,  priority: 1, minStock: 6,  targetStock: 12 },
  drink:   { nameAr: 'مشروب',    weightGrams: 300,  volumeMl: 350,  priority: 2, minStock: 6,  targetStock: 12 },
};

export interface StorageCapacity { weightGrams: number; volumeMl: number }
export const SHOP_CAPACITY: StorageCapacity = { weightGrams: 20_000, volumeMl: 40_000 };
export const WAREHOUSE_CAPACITY: StorageCapacity = { weightGrams: 40_000, volumeMl: 80_000 };
/**
 * V3.81 volume calibration (Gemini audit): 40 L shop / 80 L warehouse
 * are declared TEST/calibration values — an average of 2 ml/g over
 * احمد's 20/40 kg — calibrated against the realistic bulk densities
 * in GOOD_PHYSICAL above (water 1 g/ml, stone denser, bread/cotton
 * lighter). They are NEVER derived from the largest ml/g material:
 * cotton at 7.5 ml/g would invent a 150 L shop / 300 L warehouse,
 * which was rejected. Weight binds dense goods, volume binds fluffy
 * goods; that split is the point of the material table.
 */
/** Weighted median ml/g across materials, weighted by target stock. */
export function weightedMedianMaterialMlPerGram(): number {
  const rows = Object.values(GOOD_PHYSICAL)
    .map(p => ({ ratio: p.volumeMl / p.weightGrams, weight: p.targetStock }))
    .sort((a, b) => a.ratio - b.ratio);
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  let acc = 0;
  for (const r of rows) { acc += r.weight; if (acc >= total / 2) return r.ratio; }
  return rows[rows.length - 1].ratio;
}
export const CAPACITY_CALIBRATION = {
  shopVolumeIsTestValue: true,
  warehouseVolumeIsTestValue: true,
  /** Current test values sit at the top of the proposal range. */
  averageMlPerGram: 2,
  weightedMedianMlPerGram: weightedMedianMaterialMlPerGram(),
  /** Play-calibration proposal range (ml/g), NOT owner constants:
   *  weighted median 1.5 -> shop 30 L / warehouse 60 L; upper bound
   *  2.0 (current test value) -> 40 L / 80 L with fluffy-goods
   *  headroom. Playtesting may move inside this range freely. */
  proposalRangeMlPerGram: [1.5, 2] as readonly [number, number],
  isOwnerDecision: false,
  isPlayCalibrationProposal: true,
  /** ONE adopted test calibration (V3.81): shop 40 L / warehouse
   *  80 L. The weighted-median 30/60 L is calibration evidence, not
   *  a second competing calibration; Gemini's 65/140 L and his
   *  27-material heavy-unit table (stone 8 kg, wood 6 kg, wheat/iron
   *  5 kg per unit) are NOT adopted — heavy units would break
   *  recipes/prices and a 20 kg shop. Base units stay small. */
  // Derived from the single capacity source above — never re-typed.
  adoptedTestVolumeMl: { shop: SHOP_CAPACITY.volumeMl, warehouse: WAREHOUSE_CAPACITY.volumeMl },
  rejectedVolumeMl: { shop: 65_000, warehouse: 140_000 },
  basisAr: 'اقتراح معايرة لعب لا ثابت مالك: وسيط مرجح\nللمواد 1.5 مل/جم (محل 30 لتر/مخزن 60) حتى\n2 مل/جم قيمة الاختبار الحالية (40/80 لتر) فوق\n20/40 كجم — ليست مشتقة من أكبر ml/g',
} as const;

/** Owner seat runtime check: 'treasury' or a finite integer citizen id. */
export function isOwnerSeat(v: unknown): v is OwnerSeat {
  return v === 'treasury' || (typeof v === 'number' && Number.isInteger(v));
}
/** Facility shape runtime check — corrupt/missing fields never throw. */
export function isValidStorageFacility(f: unknown): f is StorageFacility {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return false;
  const x = f as Record<string, unknown>;
  return typeof x.key === 'string' && x.key.length > 0
    && (x.kind === 'shop' || x.kind === 'warehouse')
    && isOwnerSeat(x.owner)
    && typeof x.row === 'number' && Number.isFinite(x.row)
    && typeof x.col === 'number' && Number.isFinite(x.col)
    && !!x.stock && typeof x.stock === 'object' && !Array.isArray(x.stock);
}
/** A declared owner network: an array of facility keys containing `key`. */
export function networkDeclares(networkKeys: unknown, key: string): boolean {
  return Array.isArray(networkKeys)
    && networkKeys.every(k => typeof k === 'string' && k.length > 0)
    && networkKeys.includes(key);
}
/** One human carrier: what a worker can walk with (future vehicles raise this). */
export const CARRIER_CAPACITY: StorageCapacity = { weightGrams: 20_000, volumeMl: 20_000 };

export function capacityForTheme(themeId: ThemeId | null): StorageCapacity | null {
  if (themeId === 'shop' || themeId === 'grand_market' || themeId === 'clothing_shop') return SHOP_CAPACITY;
  if (themeId === 'warehouse_bldg') return WAREHOUSE_CAPACITY;
  return null;
}
export function isStorageTheme(themeId: ThemeId | null): boolean {
  return capacityForTheme(themeId) !== null;
}

export type StockMap = Partial<Record<StorageGood, number>>;

/**
 * Strict stock validation (V3.79, Gemini capacityLedger draft hardened):
 * an unknown good, a negative quantity, NaN or Infinity is REJECTED,
 * never silently ignored — a negative entry must not free capacity and
 * an unknown entry must not hide weight/volume. `storageUsage` below
 * stays lenient for legacy live paths; every capacity DECISION goes
 * through this check first.
 */
export function validateStockMap(
  stock: StockMap,
  labelAr = 'المخزون'
): { ok: boolean; errorsAr: string[] } {
  const errorsAr: string[] = [];
  if (!stock || typeof stock !== 'object' || Array.isArray(stock)) {
    return { ok: false, errorsAr: [`${labelAr} غير صالح`] };
  }
  for (const [good, qty] of Object.entries(stock)) {
    if (!GOOD_PHYSICAL[good as StorageGood]) {
      errorsAr.push(`${labelAr}: سلعة مجهولة «${good}» —\nلا وزن/حجم معروف لها، مرفوضة لا تُتجاهل`);
      continue;
    }
    if (typeof qty !== 'number' || !Number.isFinite(qty)) {
      errorsAr.push(`${labelAr}: كمية ${GOOD_PHYSICAL[good as StorageGood].nameAr} غير رقمية/غير منتهية — مرفوضة`);
    } else if (qty < 0) {
      errorsAr.push(`${labelAr}: كمية سالبة من ${GOOD_PHYSICAL[good as StorageGood].nameAr} (${qty}\n) — السالب لا يحرّر سعة، مرفوضة`);
    }
  }
  return { ok: errorsAr.length === 0, errorsAr };
}

// V3.151 perf: precomputed physical rows; storageUsage was the top
// profiled cost via Object.entries allocation per call. Same sums:
// unknown goods ignored, non-positive quantities skipped, integer
// weights/volumes so addition order cannot change the result.
const PHYSICAL_ROWS: ReadonlyArray<readonly [StorageGood, number, number]> =
  (Object.entries(GOOD_PHYSICAL) as Array<[StorageGood, PhysicalGood]>)
    .map(([good, phys]) => [good, phys.weightGrams, phys.volumeMl] as const);
export function storageUsage(stock: StockMap): StorageCapacity {
  let weightGrams = 0, volumeMl = 0;
  for (const [good, w, v] of PHYSICAL_ROWS) {
    const qty = stock[good];
    if (!qty || qty <= 0) continue;
    weightGrams += w * qty;
    volumeMl += v * qty;
  }
  return { weightGrams, volumeMl };
}

/**
 * SIGNED remaining capacity (V3.81): over-full legacy stock shows a
 * negative remainder / surplus honestly instead of being clipped to
 * zero and hidden. Decision quantities still clamp at zero where a
 * count is required; the displayed remainder never does.
 */
export function remainingCapacity(stock: StockMap, capacity: StorageCapacity): StorageCapacity {
  const used = storageUsage(stock);
  return {
    weightGrams: capacity.weightGrams - used.weightGrams,
    volumeMl: capacity.volumeMl - used.volumeMl,
  };
}
/** Honest signed label for UI: surplus is named, never hidden. */
export function signedCapacityAr(remaining: StorageCapacity): string {
  const kg = (remaining.weightGrams / 1000).toFixed(1);
  const litres = (remaining.volumeMl / 1000).toFixed(1);
  if (remaining.weightGrams < 0 || remaining.volumeMl < 0) {
    return `فوق السعة: المتبقي وزن ${kg} كيلو وحجم ${litres} لتر.`;
  }
  return `المتبقي: وزن ${kg} كيلو وحجم ${litres} لتر.`;
}

/** Whole units of `good` that still fit (weight AND volume, inbound included by caller). */
export function maxAdditionalUnits(stock: StockMap, good: StorageGood, capacity: StorageCapacity): number {
  const phys = GOOD_PHYSICAL[good];
  const rem = remainingCapacity(stock, capacity);
  return Math.max(0, Math.min(Math.floor(rem.weightGrams / phys.weightGrams), Math.floor(rem.volumeMl / phys.volumeMl)));
}

export interface AcceptDecision {
  ok: boolean;
  qtyAllowed: number;
  /** 'both' when weight and volume tie as the binding constraint. */
  binding: 'weight' | 'volume' | 'both' | null;
  remaining: StorageCapacity;
  reasonAr: string;
}

export function acceptDecision(args: {
  stock: StockMap; good: StorageGood; qty: number;
  capacity: StorageCapacity; facilityAr: string;
  /**
   * Destination stock already reserved for inbound goods (counts as
   * used). MANDATORY (V3.81): declare {} when nothing is reserved —
   * deleting the field must not bypass the reserved-shelf check.
   */
  reserved: StockMap;
}): AcceptDecision {
  const zero: StorageCapacity = { weightGrams: 0, volumeMl: 0 };
  if (!args || typeof args !== 'object') {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: 'طلب قبول غير صالح — مرفوض' };
  }
  if (!args.reserved || typeof args.reserved !== 'object' || Array.isArray(args.reserved)) {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: 'محجوز الوجهة غير معلن — أعلن {} إن\nلم يوجد حجز؛ حذف الحقل لا يتجاوز فحص\nالمحجوز' };
  }
  const phys = GOOD_PHYSICAL[args.good];
  if (!phys) {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: `سلعة مجهولة «${String(args.good)}» — مرفوضة، لا تُتجاهل` };
  }
  if (typeof args.qty !== 'number' || !Number.isFinite(args.qty) || args.qty < 0) {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: `كمية واردة غير صالحة (${String(args.qty)}) — السالب/غير الرقمي مرفوض` };
  }
  const stockCheck = validateStockMap(args.stock, 'مخزون الوجهة');
  const reservedCheck = validateStockMap(args.reserved, 'محجوز الوجهة');
  if (!stockCheck.ok || !reservedCheck.ok) {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: [...stockCheck.errorsAr, ...reservedCheck.errorsAr].join('؛ ') };
  }
  if (!args.capacity || typeof args.capacity !== 'object'
    || !Number.isFinite(args.capacity.weightGrams) || !Number.isFinite(args.capacity.volumeMl)
    || args.capacity.weightGrams < 0 || args.capacity.volumeMl < 0) {
    return { ok: false, qtyAllowed: 0, binding: null, remaining: zero, reasonAr: 'سعة وجهة غير صالحة — مرفوضة' };
  }
  const used = storageUsage(args.stock);
  const reservedUsed = storageUsage(args.reserved);
  const remaining: StorageCapacity = {
    // Signed: surplus/negative is shown, not clipped (V3.81).
    weightGrams: args.capacity.weightGrams - used.weightGrams - reservedUsed.weightGrams,
    volumeMl: args.capacity.volumeMl - used.volumeMl - reservedUsed.volumeMl,
  };
  const byWeight = Math.floor(remaining.weightGrams / phys.weightGrams);
  const byVolume = Math.floor(remaining.volumeMl / phys.volumeMl);
  const qtyAllowed = Math.max(0, Math.min(Math.floor(args.qty), byWeight, byVolume));
  const binding: AcceptDecision['binding'] = byWeight === byVolume ? 'both' : byWeight < byVolume ? 'weight' : 'volume';
  if (qtyAllowed >= Math.floor(args.qty)) {
    return { ok: true, qtyAllowed, binding: null, remaining, reasonAr: '' };
  }
  const capKg = Math.round(args.capacity.weightGrams / 1000);
  const capL = Math.round(args.capacity.volumeMl / 1000);
  const bindingAr = binding === 'both'
    ? 'الوزن والحجم معًا'
    : binding === 'weight' ? 'الوزن' : 'الحجم';
  const roomAr = `${signedCapacityAr(remaining)} (يسع ${Math.max(0, byWeight)} بالوزن و${Math.max(0, byVolume)} بالحجم)`;
  const reasonAr = qtyAllowed === 0
    ? `${args.facilityAr} ممتلئ: سعته ${capKg} كجم/${capL} لتر، ${roomAr}\n— لا مكان لـ${phys.nameAr} (القيد ${bindingAr})`
    : `${args.facilityAr} يقبل ${qtyAllowed} فقط من ${phys.nameAr} (قبول جزئي،\nيُدفع ثمن المقبول فقط): سعته ${capKg} كجم/${capL}\nلتر، ${roomAr} والقيد ${bindingAr} — الباقي ينتظر أو\nيذهب لمحل/مخزن آخر لنفس المالك`;
  return { ok: false, qtyAllowed, binding, remaining, reasonAr };
}

// ── Facilities, ownership, links ─────────────────────────────────────

export interface StorageFacility {
  key: string;
  cubeId: number;
  slot: SlotIndex;
  themeId: ThemeId;
  kind: 'shop' | 'warehouse';
  owner: OwnerSeat;
  /** V3.567: maintenance-stopped — serves/buys/sells nothing. */
  degraded?: boolean;
  row: number;
  col: number;
  stock: StockMap;
}

export function ownerSeatOfCube(cube: Cube | null | undefined): OwnerSeat {
  return typeof cube?.privateOwnerId === 'number' ? cube.privateOwnerId : 'treasury';
}
export function ownerLabelAr(owner: OwnerSeat): string {
  return owner === 'treasury' ? 'الملك' : 'الشخصية صاحبة المحل';
}

export function deriveStorageFacilities(
  cubes: readonly Cube[],
  stores: Record<string, BuildingStore>,
  makeKey: (cubeId: number, slot: SlotIndex) => string
): StorageFacility[] {
  const out: StorageFacility[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      if (!themeId || !isStorageTheme(themeId)) continue;
      const key = makeKey(cube.id, slot);
      out.push({
        key, cubeId: cube.id, slot, themeId,
        kind: themeId === 'warehouse_bldg' ? 'warehouse' : 'shop',
        owner: ownerSeatOfCube(cube),
        degraded: Boolean(cube.degraded),
        row: cube.row, col: cube.col,
        stock: { ...(stores[key] ?? {}) },
      });
    }
  }
  return out;
}

/**
 * Shops a warehouse may serve. The owner-chosen shop list is
 * MANDATORY (V3.81): a caller that wants "all my shops" must declare
 * that list explicitly — deleting the field serves nobody instead of
 * silently widening the network. Cross-owner entries are rejected
 * with a named Arabic reason — never silently served.
 */
export function resolveLinkedShops(
  warehouse: StorageFacility,
  shops: readonly StorageFacility[],
  explicitKeys: readonly string[]
): { shops: StorageFacility[]; rejectedAr: string[] } {
  const rejectedAr: string[] = [];
  if (!isValidStorageFacility(warehouse) || !Array.isArray(shops)) {
    return { shops: [], rejectedAr: ['مخزن/قائمة محلات غير صالحة — لا خدمة'] };
  }
  const pool = shops.filter(s => isValidStorageFacility(s) && s.kind === 'shop');
  if (!Array.isArray(explicitKeys) || !explicitKeys.every(k => typeof k === 'string')) {
    return { shops: [], rejectedAr: ['قائمة محلات المالك (ownerShopIds/storageLinks) غير معلنة — حذفها\nلا يوسّع الشبكة؛ أعلنها صراحة ولو فارغة'] };
  }
  const byKey = new Map(pool.map(s => [s.key, s]));
  const out: StorageFacility[] = [];
  for (const key of explicitKeys) {
    const shop = byKey.get(key);
    if (!shop) { rejectedAr.push(`رابط مرفوض: لا محل بهذا المفتاح ${key}`); continue; }
    if (shop.owner !== warehouse.owner) {
      rejectedAr.push(`رابط مرفوض: مخزن ${ownerLabelAr(warehouse.owner)} لا يخدم محل منافس/شخصية\nأخرى — التوزيع الخاص لمالك واحد فقط، وما\nعداه بيع أو اتفاق مدفوع`);
      continue;
    }
    out.push(shop);
  }
  return { shops: out, rejectedAr };
}

// ── Cross-owner storage use: priced contracts, never free ───────────

export type StorageUseMode = 'internal' | 'partnership' | 'rent' | 'supply' | 'sale' | 'denied';
export function authorizeStorageUse(args: {
  actorOwner: OwnerSeat;
  facility: StorageFacility;
  tick: number;
  agreement?: StorageAgreement | null;
}): { allowed: boolean; mode: StorageUseMode; reasonAr: string } {
  const { actorOwner, facility, tick, agreement } = args;
  if (!isValidStorageFacility(facility) || !isOwnerSeat(actorOwner) || !Number.isFinite(tick)) {
    return { allowed: false, mode: 'denied', reasonAr: 'طلب استخدام تخزين غير صالح (منشأة/مالك/وقت) — مرفوض' };
  }
  if (actorOwner === facility.owner) {
    return { allowed: true, mode: 'internal', reasonAr: 'استخدام داخلي لمالك واحد' };
  }
  const deny = (reasonAr: string) => ({ allowed: false, mode: 'denied' as const, reasonAr });
  if (!agreement) {
    return deny(`ممنوع: ${facility.kind === 'warehouse' ? 'مخزن' : 'محل'} ${ownerLabelAr(facility.owner)} لا يُستخدم مجانًا من مالك\nآخر — يلزم شراكة أو إيجار أو اتفاق\nتوريد/بيع مدفوع`);
  }
  if (!agreement.active || tick < agreement.startsTick || tick > agreement.expiresTick) {
    return deny('اتفاق التخزين منتهٍ أو غير مفعّل — لا استخدام حتى يتجدد');
  }
  if (agreement.facilityKey !== facility.key
    || agreement.grantorOwner !== facility.owner
    || agreement.granteeOwner !== actorOwner) {
    return deny('الاتفاق لا يخص هذا المخزن/هذين المالكين — مرفوض');
  }
  switch (agreement.kind) {
    case 'partnership':
      return (agreement.profitSharePct ?? 0) > 0
        ? { allowed: true, mode: 'partnership', reasonAr: `شراكة: حصة ربح ${agreement.profitSharePct}٪ لصاحب المخزن — ليست مجانية` }
        : deny('شراكة بلا حصة ربح = استخدام مجاني متنكّر — مرفوضة');
    case 'rent':
      return (agreement.feeSilver ?? 0) > 0
        ? { allowed: true, mode: 'rent', reasonAr: `إيجار مدفوع ${agreement.feeSilver} فضة` }
        : deny('إيجار بأجر صفر = استخدام مجاني متنكّر — مرفوض');
    case 'supply':
    case 'sale':
      return (agreement.priceSilverPerUnit ?? 0) > 0
        ? { allowed: true, mode: agreement.kind, reasonAr: `توريد/بيع بسعر ${agreement.priceSilverPerUnit} فضة للوحدة — صفقة حقيقية\nتنقل الملكية عند التسليم` }
        : deny('توريد/بيع بلا سعر = نقل مجاني متنكّر — مرفوض');
  }
}

// ── Transport physics: carrier, load time, speed, wage, fatigue ─────

export function carrierMaxUnits(good: StorageGood): number {
  const phys = GOOD_PHYSICAL[good];
  return Math.max(1, Math.min(
    Math.floor(CARRIER_CAPACITY.weightGrams / phys.weightGrams),
    Math.floor(CARRIER_CAPACITY.volumeMl / phys.volumeMl)
  ));
}
/** Loading/unloading time grows with weight+volume handled. */
export function handlingTicks(qty: number, good: StorageGood): number {
  const phys = GOOD_PHYSICAL[good];
  const kg = (qty * phys.weightGrams) / 1000;
  const litres = (qty * phys.volumeMl) / 1000;
  return Math.max(1, Math.ceil(0.5 + kg / 10 + litres / 12));
}
/**
 * Walk time: empty worker is faster; load and fatigue slow him.
 * Base law kept: 6 game-seconds/cell, 24 game-seconds/tick.
 */
export function walkTicks(pathCells: number, loadKg: number, fatigue = 0): number {
  const loadFactor = 1 + Math.min(1, Math.max(0, loadKg) / 20) * 0.6;
  const fatigueFactor = 1 + Math.min(100, Math.max(0, fatigue)) / 200;
  return Math.max(1, Math.ceil((Math.max(1, pathCells) * 6 * loadFactor * fatigueFactor) / 24));
}
export function fatigueForLeg(pathCells: number, loadKg: number): number {
  return Math.round(Math.min(60, pathCells * (0.4 + loadKg / 12)) * 10) / 10;
}
/** Operating wage share (silver): distance + load. Internal legs record it; shipping services charge it. */
export function transportCostSilver(pathCells: number, qty: number, good: StorageGood): number {
  const phys = GOOD_PHYSICAL[good];
  const kg = (qty * phys.weightGrams) / 1000;
  return Math.round((0.5 + pathCells * 0.25 + kg * pathCells * 0.02) * 2) / 2;
}
/** Queue/congestion: each other active leg to the same destination adds waiting. */
export function congestionDelayTicks(activeLegsToSameDest: number): number {
  return Math.min(6, Math.max(0, Math.floor(activeLegsToSameDest)) * 1);
}

// ── Replenishment planning (warehouse -> own shops) ─────────────────

export interface ReplenishmentTransfer {
  fromKey: string;
  toKey: string;
  good: ChainResourceKey;
  qty: number;
  priority: number;
  distanceCells: number;
  travelTicks: number;
  transportCostSilver: number;
  weightGrams: number;
  volumeMl: number;
  mode: StorageUseMode;
  reasonAr: string;
}

/**
 * Plan one distribution round. Priorities first (seeds/bread), then
 * deepest deficit, then nearest shop. Qty is bounded by warehouse
 * available stock, shop physical room (inbound reserved by caller in
 * shop.stock), carrier capacity and the 4-unit carry batch. Rival
 * shops are refused by name; agreement shops pay their contract.
 */
export function planReplenishment(args: {
  warehouse: StorageFacility;
  shops: readonly StorageFacility[];
  tick: number;
  agreements?: readonly StorageAgreement[];
  goods?: readonly ChainResourceKey[];
  carryBatch?: number;
}): { transfers: ReplenishmentTransfer[]; refusedAr: string[] } {
  const goods = args.goods ?? (['seeds', 'bread', 'wheat', 'flour', 'fish', 'crops', 'fruit', 'dates', 'honey', 'tea', 'wool', 'brick', 'glass', 'coal', 'steel', 'rubber', 'gears', 'lamb', 'beef', 'clothes', 'shoes', 'oil', 'jewelry'] as ChainResourceKey[]);
  const carryBatch = args.carryBatch ?? 4;
  const available: StockMap = { ...args.warehouse.stock };
  const refusedAr: string[] = [];
  const candidates: ReplenishmentTransfer[] = [];

  // V3.594: a degraded stopped warehouse distributes nothing and a
  // degraded stopped shop receives nothing — a stopped building
  // serves nobody (broker shop V3.562, dispatchFlow V3.563).
  if (args.warehouse.degraded) return { transfers: [], refusedAr };
  for (const shop of args.shops) {
    if (shop.kind !== 'shop' || shop.degraded) continue;
    const agreement = (args.agreements ?? []).find(a => a.facilityKey === args.warehouse.key && a.granteeOwner === shop.owner);
    const auth = authorizeStorageUse({ actorOwner: shop.owner, facility: args.warehouse, tick: args.tick, agreement });
    if (!auth.allowed) { refusedAr.push(auth.reasonAr); continue; }
    const distanceCells = Math.max(1, Math.abs(shop.row - args.warehouse.row) + Math.abs(shop.col - args.warehouse.col));
    for (const good of goods) {
      const phys = GOOD_PHYSICAL[good];
      const have = Math.max(0, Math.floor(shop.stock[good] ?? 0));
      if (have >= phys.minStock) continue;
      const want = phys.targetStock - have;
      const room = maxAdditionalUnits(shop.stock, good, SHOP_CAPACITY);
      const qty = Math.max(0, Math.min(want, Math.floor(available[good] ?? 0), room, carrierMaxUnits(good), carryBatch));
      if (qty <= 0) continue;
      candidates.push({
        fromKey: args.warehouse.key, toKey: shop.key, good, qty,
        priority: phys.priority, distanceCells,
        travelTicks: walkTicks(distanceCells, (qty * phys.weightGrams) / 1000),
        transportCostSilver: transportCostSilver(distanceCells, qty, good),
        weightGrams: qty * phys.weightGrams, volumeMl: qty * phys.volumeMl,
        mode: auth.mode,
        reasonAr: `${shop.key} طلب ${phys.nameAr}: عنده ${have} والحد الأدنى\n${phys.minStock} — مخزن نفس المالك يموّن ${qty}`,
      });
    }
  }
  candidates.sort((a, b) =>
    a.priority - b.priority || a.distanceCells - b.distanceCells || (a.toKey < b.toKey ? -1 : 1));
  // Re-bound after priority ordering against BOTH warehouse stock
  // (one warehouse cannot promise the same unit to two shops) and
  // each destination's PROJECTED stock (V3.82 basket simulation:
  // bounding each good against the shop's original stock alone let
  // simultaneous transfers sum past 20 kg — room is cumulative).
  const projected = new Map<string, StockMap>();
  for (const shop of args.shops) projected.set(shop.key, { ...shop.stock });
  const transfers: ReplenishmentTransfer[] = [];
  for (const c of candidates) {
    const left = Math.floor(available[c.good] ?? 0);
    const dest = projected.get(c.toKey) ?? {};
    // Reserve shelf room for priority-1 minimums not yet delivered:
    // lower-priority goods must not fill the shop first and starve
    // bread/seeds/water (V3.82 basket simulation).
    let reserveW = 0, reserveV = 0;
    for (const [good, phys] of Object.entries(GOOD_PHYSICAL) as Array<[StorageGood, PhysicalGood]>) {
      if (phys.priority !== 1 || good === c.good) continue;
      const deficit = Math.max(0, phys.minStock - Math.floor(dest[good] ?? 0));
      reserveW += deficit * phys.weightGrams;
      reserveV += deficit * phys.volumeMl;
    }
    const room = maxAdditionalUnits(dest, c.good, {
      weightGrams: SHOP_CAPACITY.weightGrams - reserveW,
      volumeMl: SHOP_CAPACITY.volumeMl - reserveV,
    });
    const qty = Math.min(c.qty, left, room);
    if (qty <= 0) continue;
    available[c.good] = left - qty;
    dest[c.good] = (dest[c.good] ?? 0) + qty;
    projected.set(c.toKey, dest);
    const phys = GOOD_PHYSICAL[c.good];
    transfers.push({
      ...c, qty,
      weightGrams: qty * phys.weightGrams, volumeMl: qty * phys.volumeMl,
      travelTicks: walkTicks(c.distanceCells, (qty * phys.weightGrams) / 1000),
      transportCostSilver: transportCostSilver(c.distanceCells, qty, c.good),
    });
  }
  return { transfers, refusedAr };
}

// ── Fullness pressure: buy/price/build/monopoly effects ─────────────

export interface StoragePressure {
  fillRatio: number;
  state: 'normal' | 'tight' | 'full';
  /** 0 = stop buying (full), 1 = buy normally. */
  maxBuyQtyFactor: number;
  /** Quote centre multiplier: full clears cheaper, empty bids up. */
  quoteCentreFactor: number;
  monopolyRisk: boolean;
  buildSignalAr: string;
  /** Signed remaining: negative = declared surplus over capacity. */
  remaining: StorageCapacity;
  /** Positive excess over capacity (0 when inside), for honest UI. */
  surplus: StorageCapacity;
}

export function storagePressure(facility: StorageFacility, sameOwnerShopCount: number): StoragePressure {
  const capacity = facility.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY;
  const used = storageUsage(facility.stock);
  const fillRatio = Math.max(used.weightGrams / capacity.weightGrams, used.volumeMl / capacity.volumeMl);
  const state = fillRatio >= 0.98 ? 'full' : fillRatio >= 0.8 ? 'tight' : 'normal';
  const monopolyRisk = facility.kind === 'shop' && sameOwnerShopCount <= 1 && fillRatio >= 0.8;
  return {
    fillRatio: Math.round(fillRatio * 1000) / 1000,
    state,
    maxBuyQtyFactor: state === 'full' ? 0 : state === 'tight' ? 0.4 : 1,
    quoteCentreFactor: Math.round((1 + (0.5 - Math.min(1, fillRatio)) * 0.3) * 1000) / 1000,
    monopolyRisk,
    buildSignalAr: state === 'full'
      ? (facility.kind === 'shop'
        ? 'المحل ممتلئ (20 كجم/40 لتر): توقف الشراء وانخفض\nسعر التصريف — ابنِ محلًا ثانيًا أو مخزنًا\nمربوطًا بمحلاتك'
        : 'المخزن ممتلئ (40 كجم/80 لتر): وزّع على محلاتك\nأو ابنِ مخزنًا/محلًا آخر')
      : state === 'tight'
        ? 'السعة تضيق: الشراء يتباطأ والسعر يميل للتصريف —\nفكّر في محل ثانٍ أو مخزن مربوط'
        : '',
    remaining: remainingCapacity(facility.stock, capacity),
    surplus: {
      weightGrams: Math.max(0, used.weightGrams - capacity.weightGrams),
      volumeMl: Math.max(0, used.volumeMl - capacity.volumeMl),
    },
  };
}

// ── Citizen/king expansion decision: second shop vs warehouse ───────

export interface ExpansionDecision {
  action: 'none' | 'build_shop' | 'build_warehouse';
  siteCubeId: number | null;
  totalCostGold: number;
  selfPayGold: number;
  financeNeedGold: number;
  financeKindAr: string;
  linkedShopKeys: string[];
  reasonAr: string;
}

export function decideStorageExpansion(args: {
  owner: OwnerSeat;
  shops: readonly StorageFacility[];
  warehouses: readonly StorageFacility[];
  cashGold: number;
  reserveGold: number;
  buildCostsGold: { shop: number; warehouse: number };
  candidateSites: readonly { cubeId: number; row: number; col: number; landPriceGold: number }[];
  refusedUnits: number;
  unmetDemandUnits: number;
  stockoutDays: number;
  producerSurplusUnits: number;
}): ExpansionDecision {
  const ownShops = args.shops.filter(s => s.owner === args.owner);
  const ownWarehouses = args.warehouses.filter(w => w.owner === args.owner);
  const avgFill = ownShops.length
    ? ownShops.reduce((a, s) => a + storagePressure(s, ownShops.length).fillRatio, 0) / ownShops.length
    : 0;
  const retailPressure = args.refusedUnits + args.unmetDemandUnits + args.stockoutDays * 5;
  const bulkPressure = args.producerSurplusUnits + (ownWarehouses.length === 0 && ownShops.length >= 2 ? 20 : 0);
  const none = (reasonAr: string): ExpansionDecision => ({
    action: 'none', siteCubeId: null, totalCostGold: 0, selfPayGold: 0,
    financeNeedGold: 0, financeKindAr: '', linkedShopKeys: ownShops.map(s => s.key), reasonAr,
  });
  if (retailPressure < 10 && avgFill < 0.8 && bulkPressure < 20) {
    return none('لا ضغط سعة ولا نقص بيع — لا بناء مهدر الآن');
  }
  // Retail stockouts/refusals -> another endpoint (shop). Producer
  // surplus with nowhere to hold it -> a warehouse feeding own shops.
  const action: 'build_shop' | 'build_warehouse' =
    retailPressure >= bulkPressure || ownShops.length === 0 ? 'build_shop' : 'build_warehouse';
  if (args.candidateSites.length === 0) {
    return none('ضغط سعة حقيقي لكن لا موقع متاح —\nينتظر أرضًا قريبة من محلاته');
  }
  const anchor = ownShops[0] ?? ownWarehouses[0];
  const site = [...args.candidateSites].sort((a, b) => {
    const da = anchor ? Math.abs(a.row - anchor.row) + Math.abs(a.col - anchor.col) : 0;
    const db = anchor ? Math.abs(b.row - anchor.row) + Math.abs(b.col - anchor.col) : 0;
    return (da * 4 + a.landPriceGold) - (db * 4 + b.landPriceGold);
  })[0];
  const buildCost = action === 'build_shop' ? args.buildCostsGold.shop : args.buildCostsGold.warehouse;
  const totalCostGold = buildCost + Math.max(0, Math.floor(site.landPriceGold));
  const spendable = Math.max(0, Math.floor(args.cashGold) - Math.max(0, Math.floor(args.reserveGold)));
  const selfPayGold = Math.min(spendable, totalCostGold);
  const financeNeedGold = totalCostGold - selfPayGold;
  return {
    action,
    siteCubeId: site.cubeId,
    totalCostGold,
    selfPayGold,
    financeNeedGold,
    financeKindAr: financeNeedGold > 0
      ? 'العجز يُموَّل (قرض حسن/مشاركة) لا يُهدى — الاحتياطي يبقى مصونًا'
      : 'تمويل ذاتي فوق الاحتياطي',
    linkedShopKeys: ownShops.map(s => s.key),
    reasonAr: action === 'build_shop'
      ? `محل ثانٍ: امتلاء ${(avgFill * 100).toFixed(0)}٪ ورفض/نقص ${retailPressure} —\nالسعة 20 كجم تخنق البيع`
      : `مخزن مربوط بمحلاته فقط: فائض منتجين ${args.producerSurplusUnits} بلا\nمكان حفظ (40 كجم) يوزع عند النقص`,
  };
}

// ── Cross-owner sale: real bourse deal with receipt ─────────────────

export function executeCrossOwnerStorageSale(args: {
  seller: StorageFacility;
  buyer: StorageFacility;
  good: Exclude<ChainResourceKey, 'meal' | 'drink'>;
  qty: number;
  prices: PriceMap;
  pressure: LivePressure;
  buyerCashSilver: number;
  tick: number;
  seq: number;
  receiptId: string;
  prevReceipt: TradeReceipt | null;
  /**
   * Destination decision + buyer network + reserved shelf — all
   * MANDATORY (V3.81, Gemini audit): deleting any of these fields
   * used to bypass its check. Declare allowWarehouseDestination
   * false for a shop delivery, the buyer's own facility keys as
   * buyerNetworkKeys (destination must be inside it; a third
   * party's facility is refused), and buyerReserved {} when the
   * destination shelf has no reservation.
   */
  allowWarehouseDestination: boolean;
  buyerNetworkKeys: readonly string[];
  /**
   * Who executes the sale (V3.81 merge decision): ONLY the seller,
   * owner of the source stock. The buyer cannot execute a sale out
   * of the seller's facility; buyer execution would need an explicit
   * delegation/contract, which is a later feature — until then it
   * is refused even if the buyer offers to pay.
   */
  executorOwner: OwnerSeat;
  /** Destination capacity already reserved for other inbound goods. */
  buyerReserved: StockMap;
}): {
  ok: boolean; reasonAr: string; totalSilver: number; unitSilver: number;
  qtyRequested: number; qtyAccepted: number; partial: boolean;
  sellerStock: StockMap; buyerStock: StockMap;
  receipt: TradeReceipt | null;
  instant: ReturnType<typeof applyInstantTrades> | null;
} {
  const sellerStock = { ...(isValidStorageFacility(args?.seller) ? args.seller.stock : {}) };
  const buyerStock = { ...(isValidStorageFacility(args?.buyer) ? args.buyer.stock : {}) };
  const fail = (reasonAr: string) => ({
    ok: false, reasonAr, totalSilver: 0, unitSilver: 0,
    qtyRequested: Number.isFinite(args.qty) ? Math.max(0, Math.floor(args.qty)) : 0,
    qtyAccepted: 0, partial: false,
    sellerStock, buyerStock, receipt: null, instant: null,
  });
  if (!args || typeof args !== 'object'
    || !isValidStorageFacility(args.seller) || !isValidStorageFacility(args.buyer)) {
    return fail('بيع بلا بائع/مشتري صالح معلن — مرفوض والمخزون لم يتحرك');
  }
  if (typeof args.allowWarehouseDestination !== 'boolean') {
    return fail('قرار وجهة المشتري غير معلن — أعلن true\nلمخزن المشتري أو false لمحله؛ حذف الحقل لا\nيتجاوز الفحص');
  }
  if (!networkDeclares(args.buyerNetworkKeys, args.buyer.key)) {
    return fail('شبكة المشتري غير معلنة أو وجهة البيع خارجها\n(طرف ثالث) — أعلن مفاتيح منشآت المشتري؛ حذف\nالحقل لا يتجاوز الفحص');
  }
  if (!args.buyerReserved || typeof args.buyerReserved !== 'object' || Array.isArray(args.buyerReserved)) {
    return fail('محجوز وجهة المشتري غير معلن — أعلن {}\nإن لم يوجد حجز؛ حذف الحقل لا يتجاوز\nفحص المحجوز');
  }
  if (typeof args.receiptId !== 'string' || !args.receiptId
    || !Number.isFinite(args.tick) || !Number.isFinite(args.seq)) {
    return fail('صفقة بلا معرف إيصال/وقت صالح — مرفوضة');
  }
  if (!isOwnerSeat(args.executorOwner) || args.executorOwner !== args.seller.owner) {
    return fail('تنفيذ البيع للبائع مالك المصدر فقط — المشتري\nلا ينفّذ بيعًا من منشأة البائع إلا بتفويض/عقد\nصريح (لاحقًا، غير مفعّل الآن)');
  }
  if (args.seller.owner === args.buyer.owner) {
    return fail('نقل داخلي لمالك واحد — ليس بيعًا ولا إيصال بورصة');
  }
  if (typeof args.qty !== 'number' || !Number.isFinite(args.qty) || args.qty <= 0) {
    return fail(`كمية بيع غير صالحة (${String(args.qty)}) — مرفوضة`);
  }
  if (!Number.isFinite(args.buyerCashSilver) || args.buyerCashSilver < 0) {
    return fail('نقد المشتري غير صالح — الصفقة مرفوضة والمخزون لم يتحرك');
  }
  const sellerCheck = validateStockMap(sellerStock, 'مخزون البائع');
  if (!sellerCheck.ok) return fail(sellerCheck.errorsAr.join('؛ '));
  if (args.buyer.kind === 'warehouse' && args.allowWarehouseDestination !== true) {
    return fail('بيع مباشر لمخزن المشتري يحتاج قرار وجهة صريح\nوشبكة مالك — الافتراضي التسليم لمحل المشتري');
  }
  const qtyRequested = Math.floor(args.qty);
  if ((sellerStock[args.good] ?? 0) < qtyRequested) return fail('البائع لا يملك الكمية — لا بيع من عدم');
  const buyerCapacity = args.buyer.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY;
  const accept = acceptDecision({
    stock: buyerStock, good: args.good, qty: qtyRequested, capacity: buyerCapacity,
    facilityAr: args.buyer.kind === 'warehouse' ? 'مخزن المشتري' : 'محل المشتري',
    reserved: args.buyerReserved,
  });
  // Partial acceptance: what fits is sold and paid for; the rest
  // stays with the seller. Zero room refuses with the Arabic reason.
  if (accept.qtyAllowed <= 0) return fail(accept.reasonAr);
  const qty = accept.qtyAllowed;
  const partial = qty < qtyRequested;
  const quote = brokerQuote({
    resource: args.good,
    midSilver: args.prices[args.good] ?? 10,
    stock: sellerStock[args.good] ?? 0,
    capacity: Math.max(1, (sellerStock[args.good] ?? 0) + maxAdditionalUnits(sellerStock, args.good, args.seller.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY)),
    cashSilver: 0, reputation: 50, competitors: 1,
  });
  const distance = Math.max(1, Math.abs(args.seller.row - args.buyer.row) + Math.abs(args.seller.col - args.buyer.col));
  const unitSilver = quote.askSilver;
  const totalSilver = Math.round((qty * unitSilver + transportCostSilver(distance, qty, args.good)) * 2) / 2;
  if (args.buyerCashSilver < totalSilver) {
    return fail(`المشتري لا يملك ${totalSilver} فضة (ثمن + نقل)\n— الصفقة مرفوضة والمخزون لم يتحرك`);
  }
  sellerStock[args.good] = (sellerStock[args.good] ?? 0) - qty;
  buyerStock[args.good] = (buyerStock[args.good] ?? 0) + qty;
  const receipt = createReceipt(args.prevReceipt, {
    id: args.receiptId, seq: args.seq, tick: args.tick,
    resource: args.good, qty, priceSilver: totalSilver,
    buyer: args.buyer.owner === 'treasury' ? 'treasury' : `citizen:${args.buyer.owner}`,
    seller: args.seller.owner === 'treasury' ? 'treasury' : `citizen:${args.seller.owner}`,
  });
  const instant = applyInstantTrades(args.prices, args.pressure, [{
    resource: args.good, qty, side: 'demand',
    stock: Math.max(0, Math.floor(sellerStock[args.good] ?? 0)),
  }]);
  return {
    ok: true,
    reasonAr: partial
      ? `قبول جزئي: بيع ${qty} من ${qtyRequested} ${GOOD_PHYSICAL[args.good].nameAr} ودُفع\nثمن المقبول فقط — ${accept.reasonAr}`
      : 'صفقة بورصة حقيقية بين مالكين بإيصال متسلسل —\nالسعر تحرك في نفس الثانية',
    totalSilver, unitSilver, qtyRequested, qtyAccepted: qty, partial,
    sellerStock, buyerStock, receipt, instant,
  };
}

// ── Future delivery/shipping contracts (interfaces + state machine) ─
// Companies are NOT executed in V3.77. These contracts are what a
// delivery/shipping company plugs into later: ownership vs custody,
// carrier capacity, route/time/cost, guarantee/insurance, damage /
// loss / delay, proof of delivery, COD, returns, competing carriers
// with reputation. The ledger kills the exploits now: double
// ownership, selling the same batch twice in transit, free shipping
// for another party, capacity evasion by under-declaring weight.

export type ShipmentState =
  | 'reserved' | 'picked_up' | 'in_transit' | 'delivered'
  | 'proof_confirmed' | 'returned' | 'lost' | 'damaged' | 'cancelled'
  // V3.83: cancelled after loading — 'returning' walks the load back
  // to the sender; 'return_blocked' holds it with the carrier when
  // the return destination has no room (stock + incoming reserved).
  // The load never vanishes and is never fake-delivered either way.
  | 'returning' | 'return_blocked';

export interface CarrierCapacity {
  carrierId: string;
  owner: OwnerSeat;
  maxWeightGrams: number;
  maxVolumeMl: number;
  /** 0..100 — competing carriers are chosen on price + reputation + time. */
  reputation: number;
}

export interface Shipment {
  id: string;
  /** Stock batch identity — one active shipment per batch, ever. */
  batchId: string;
  good: StorageGood;
  qty: number;
  weightGrams: number;
  volumeMl: number;
  ownerBefore: OwnerSeat;
  ownerAfter: OwnerSeat;
  custodianOwner: OwnerSeat;
  carrierOwner: OwnerSeat;
  fromKey: string;
  toKey: string;
  routeCells: number;
  departTick: number;
  etaTick: number;
  transportFeeSilver: number;
  goodsPriceSilver: number;
  paymentMode: 'prepaid' | 'cod' | 'internal' | 'credit';
  escrowSilver: number;
  insuranceSilver: number;
  guaranteeSilver: number;
  returnOfShipmentId?: string;
}

export interface ShipmentRecord extends Shipment {
  state: ShipmentState;
  currentOwner: OwnerSeat;
  codReleasedSilver: number;
  proofCodeHash: string | null;
  lateTicks: number;
  claimAr: string;
  /**
   * V3.83 destination claim stamped at dispatch: this load's kg/ml
   * reserved on the destination shelf (the return destination while
   * returning/return_blocked) until a terminal state frees it.
   */
  incomingReservedKg: number;
  incomingReservedVolumeMl: number;
}

export function validateShipment(
  s: Shipment,
  carrier: CarrierCapacity
): { ok: boolean; reasonAr: string } {
  // Strict, never throws (V3.81): a deleted carrier used to bypass
  // the capacity check, and a corrupt maxVolumeMl (NaN/undefined/
  // string) made the comparison false and passed. Every field is
  // type-checked before any comparison reads it.
  const bad = (reasonAr: string) => ({ ok: false, reasonAr });
  if (!s || typeof s !== 'object' || Array.isArray(s)) return bad('شحنة غير صالحة — مرفوضة');
  if (!carrier || typeof carrier !== 'object' || Array.isArray(carrier)) {
    return bad('حامل الشحنة غير معلن — حذف الحامل لا\nيتجاوز فحص سعة الوزن/الحجم');
  }
  if (typeof carrier.carrierId !== 'string' || !carrier.carrierId || !isOwnerSeat(carrier.owner)
    || !Number.isFinite(carrier.maxWeightGrams) || carrier.maxWeightGrams <= 0
    || !Number.isFinite(carrier.maxVolumeMl) || carrier.maxVolumeMl <= 0
    || !Number.isFinite(carrier.reputation) || carrier.reputation < 0 || carrier.reputation > 100) {
    return bad('بيانات حامل فاسدة (سعة وزن/حجم maxWeightGrams/maxVolumeMl أو سمعة)\n— مرفوضة بلا رمي');
  }
  const phys = GOOD_PHYSICAL[s.good];
  if (!phys) return bad('شحنة بسلعة مجهولة — مرفوضة');
  if (typeof s.id !== 'string' || !s.id || typeof s.batchId !== 'string' || !s.batchId
    || typeof s.fromKey !== 'string' || !s.fromKey || typeof s.toKey !== 'string' || !s.toKey
    || !isOwnerSeat(s.ownerBefore) || !isOwnerSeat(s.ownerAfter)
    || !isOwnerSeat(s.custodianOwner) || !isOwnerSeat(s.carrierOwner)) {
    return bad('شحنة بلا معرف/دفعة/مالك/عهدة صالحة — مرفوضة');
  }
  if (!Number.isInteger(s.qty) || s.qty <= 0) return bad('كمية شحنة غير صالحة — مرفوضة');
  for (const [label, v] of [
    ['وزن', s.weightGrams], ['حجم', s.volumeMl], ['أجر نقل', s.transportFeeSilver],
    ['ثمن', s.goodsPriceSilver], ['ضمان محجوز', s.escrowSilver],
    ['تأمين', s.insuranceSilver], ['ضمان', s.guaranteeSilver],
  ] as const) {
    if (!Number.isFinite(v) || v < 0) return bad(`${label} شحنة فاسد (${String(v)}) — مرفوض بلا رمي`);
  }
  if (s.weightGrams !== s.qty * phys.weightGrams || s.volumeMl !== s.qty * phys.volumeMl) {
    return bad('وزن/حجم الشحنة لا يطابق السلعة — تهرب من السعة مرفوض');
  }
  if (s.weightGrams > carrier.maxWeightGrams || s.volumeMl > carrier.maxVolumeMl) {
    return bad('الشحنة تتجاوز سعة الحامل/المركبة وزنًا أو حجمًا');
  }
  if (!['prepaid', 'cod', 'internal', 'credit'].includes(s.paymentMode)) {
    return bad('طريقة دفع شحنة غير معروفة — مرفوضة');
  }
  if (s.returnOfShipmentId !== undefined
    && (typeof s.returnOfShipmentId !== 'string' || !s.returnOfShipmentId)) {
    return bad('مرجع مرتجع فاسد — مرفوض');
  }
  const thirdParty = s.carrierOwner !== s.ownerBefore;
  if (thirdParty && s.transportFeeSilver <= 0) {
    return bad('خدمة شحن لطرف آخر بأجر صفر = نقل\nمجاني متنكّر — مرفوضة');
  }
  if (!thirdParty && s.paymentMode !== 'internal' && s.ownerBefore !== s.ownerAfter && s.goodsPriceSilver <= 0) {
    return bad('نقل ملكية لمالك آخر بلا ثمن — مرفوض');
  }
  if (s.paymentMode === 'cod' && s.escrowSilver < s.goodsPriceSilver && s.guaranteeSilver <= 0) {
    return bad('الدفع عند الاستلام يحتاج ضمانًا/حجزًا يغطي الثمن قبل الشحن');
  }
  if (!Number.isFinite(s.departTick) || !Number.isFinite(s.etaTick)
    || s.etaTick < s.departTick || !Number.isFinite(s.routeCells) || s.routeCells <= 0) {
    return bad('مسار/وقت شحنة غير صالح');
  }
  return { ok: true, reasonAr: '' };
}

const SHIPMENT_TRANSITIONS: Record<ShipmentState, ShipmentState[]> = {
  reserved: ['picked_up', 'cancelled'],
  picked_up: ['in_transit', 'damaged', 'lost', 'returning', 'return_blocked'],
  in_transit: ['delivered', 'damaged', 'lost', 'returning', 'return_blocked'],
  delivered: ['proof_confirmed', 'returned'],
  proof_confirmed: [],
  returned: [],
  lost: [],
  damaged: [],
  cancelled: [],
  returning: ['returned', 'return_blocked', 'damaged', 'lost'],
  return_blocked: ['returning', 'damaged', 'lost'],
};

const SHIPMENT_TERMINAL: ReadonlySet<ShipmentState> = new Set([
  'proof_confirmed', 'returned', 'lost', 'damaged', 'cancelled',
]);

export class ShipmentLedger {
  private records = new Map<string, ShipmentRecord>();
  private activeBatch = new Map<string, string>();

  /** Facility whose shelf this record's incoming claim currently holds. */
  private claimKeyOf(r: ShipmentRecord): string {
    return r.state === 'returning' || r.state === 'return_blocked' ? r.fromKey : r.toKey;
  }

  /** Incoming-reserved stock already claimed on a facility shelf. */
  incomingReservedFor(facilityKey: string, exceptId?: string): StockMap {
    const out: StockMap = {};
    for (const r of this.records.values()) {
      if (SHIPMENT_TERMINAL.has(r.state) || r.id === exceptId) continue;
      if (this.claimKeyOf(r) !== facilityKey) continue;
      out[r.good] = (out[r.good] ?? 0) + r.qty;
    }
    return out;
  }
  incomingReservedKgFor(facilityKey: string): number {
    return storageUsage(this.incomingReservedFor(facilityKey)).weightGrams / 1000;
  }
  incomingReservedVolumeMlFor(facilityKey: string): number {
    return storageUsage(this.incomingReservedFor(facilityKey)).volumeMl;
  }

  /**
   * Dispatch = reserve destination shelf room NOW (V3.83). The
   * destination facility is MANDATORY: deleting it must not bypass
   * the check, it must be the shipment's own toKey, and it must
   * belong to ownerAfter (a third party's shelf is never promised).
   * Current stock + already incoming-reserved + this load must fit
   * weight AND volume, so two shipments cannot overfill one
   * destination. Caller passes destination stock EXCLUDING goods
   * still in transit (those live in their shipment claim alone).
   */
  reserve(
    s: Shipment, carrier: CarrierCapacity, destination: StorageFacility
  ): { ok: boolean; reasonAr: string; incomingReservedKg: number } {
    const fail = (reasonAr: string) => ({
      ok: false, reasonAr,
      incomingReservedKg: destination?.key ? this.incomingReservedKgFor(destination.key) : 0,
    });
    const valid = validateShipment(s, carrier);
    if (!valid.ok) return fail(valid.reasonAr);
    if (!isValidStorageFacility(destination)) {
      return fail('وجهة الشحنة غير معلنة — حجز سعة الوجهة\n(incomingReservedKg) إلزامي عند الإرسال؛ حذف الوجهة لا يتجاوز\nالفحص');
    }
    if (destination.key !== s.toKey) {
      return fail(`وجهة الحجز ${destination.key} ليست وجهة الشحنة ${s.toKey} — مرفوضة`);
    }
    if (destination.owner !== s.ownerAfter) {
      return fail('وجهة الشحنة منشأة طرف ثالث لا مالكها المستلم\n— لا حجز على رف غيره');
    }
    if (this.records.has(s.id)) return fail(`شحنة مكررة: ${s.id}`);
    if (this.activeBatch.has(s.batchId)) {
      return fail('الدفعة نفسها في شحنة نشطة — لا ازدواج\nملكية ولا بيع في الطريق مرتين');
    }
    if (s.returnOfShipmentId) {
      const orig = this.records.get(s.returnOfShipmentId);
      if (!orig || (orig.state !== 'delivered' && orig.state !== 'proof_confirmed')) {
        return fail('مرتجع بلا شحنة أصلية مسلّمة — مرفوض');
      }
      if (s.qty > orig.qty || s.good !== orig.good) {
        return fail('المرتجع أكبر من الأصل أو سلعة أخرى — مرفوض');
      }
    }
    const incoming = this.incomingReservedFor(destination.key);
    const accept = acceptDecision({
      stock: destination.stock, reserved: incoming,
      good: s.good, qty: s.qty,
      capacity: destination.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY,
      facilityAr: destination.kind === 'warehouse' ? 'مخزن الوجهة' : 'محل الوجهة',
    });
    if (accept.qtyAllowed < s.qty) {
      const heldKg = storageUsage(incoming).weightGrams / 1000;
      return fail(`${accept.reasonAr} — المحجوز الوارد أصلًا ${heldKg} كجم (incomingReservedKg)،\nفلا تُرسل شحنة تتجاوز سعة وجهتها وزنًا أو\nحجمًا`);
    }
    this.records.set(s.id, {
      ...s, state: 'reserved', currentOwner: s.ownerBefore,
      codReleasedSilver: 0, proofCodeHash: null, lateTicks: 0, claimAr: '',
      incomingReservedKg: s.weightGrams / 1000,
      incomingReservedVolumeMl: s.volumeMl,
    });
    this.activeBatch.set(s.batchId, s.id);
    return { ok: true, reasonAr: '', incomingReservedKg: this.incomingReservedKgFor(destination.key) };
  }

  get(id: string): ShipmentRecord | null {
    const r = this.records.get(id);
    return r ? { ...r } : null;
  }

  /**
   * Cancel a shipment. Before pickup: plain cancellation, the
   * destination claim frees. After loading (picked_up/in_transit):
   * the load returns to the sender — 'returning' when the return
   * destination has room for stock + other incoming claims + this
   * load, else 'return_blocked': the carrier holds the load, the
   * claim transfers to the return destination (priority over new
   * inbound), ownership never moves, nothing vanishes. The return
   * facility is mandatory and must be the sender's own fromKey.
   */
  cancelAfterLoading(
    id: string, returnDestination: StorageFacility
  ): { ok: boolean; state: ShipmentState | null; reasonAr: string } {
    const r = this.records.get(id);
    if (!r) return { ok: false, state: null, reasonAr: `شحنة مجهولة: ${id}` };
    if (r.state === 'reserved') {
      const t = this.transition(id, 'cancelled', { tick: r.departTick });
      return { ok: t.ok, state: r.state, reasonAr: 'إلغاء قبل التحميل: فُك حجز سعة الوجهة (incomingReservedKg)\nوالبضاعة متاحة في مخزن مالكها' };
    }
    if (r.state !== 'picked_up' && r.state !== 'in_transit'
      && r.state !== 'returning' && r.state !== 'return_blocked') {
      return { ok: false, state: r.state, reasonAr: `لا إلغاء من حالة ${r.state} — التسليم/الإثبات لا يُلغى بأثر رجعي` };
    }
    return this.attemptReturn(r, returnDestination);
  }

  /** Re-try a blocked return once the return shelf may have drained. */
  retryReturn(
    id: string, returnDestination: StorageFacility
  ): { ok: boolean; state: ShipmentState | null; reasonAr: string } {
    const r = this.records.get(id);
    if (!r) return { ok: false, state: null, reasonAr: `شحنة مجهولة: ${id}` };
    if (r.state !== 'return_blocked' && r.state !== 'returning') {
      return { ok: false, state: r.state, reasonAr: `لا عودة معلّقة في حالة ${r.state}` };
    }
    return this.attemptReturn(r, returnDestination);
  }

  private attemptReturn(
    r: ShipmentRecord, returnDestination: StorageFacility
  ): { ok: boolean; state: ShipmentState | null; reasonAr: string } {
    if (!isValidStorageFacility(returnDestination)
      || returnDestination.key !== r.fromKey
      || returnDestination.owner !== r.ownerBefore) {
      return { ok: false, state: r.state, reasonAr: 'وجهة العودة غير معلنة أو ليست منشأة المرسل\nالمالك — الحمل يبقى مع الحامل، لا عودة\nوهمية' };
    }
    const othersIncoming = this.incomingReservedFor(r.fromKey, r.id);
    const accept = acceptDecision({
      stock: returnDestination.stock, reserved: othersIncoming,
      good: r.good, qty: r.qty,
      capacity: returnDestination.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY,
      facilityAr: returnDestination.kind === 'warehouse' ? 'مخزن العودة' : 'محل العودة',
    });
    if (accept.qtyAllowed < r.qty) {
      r.state = 'return_blocked';
      r.claimAr = `return_blocked: إلغاء بعد التحميل ولا مكان عودة —\n${accept.reasonAr}؛ الحمل ${r.incomingReservedKg} كجم يبقى مع الحامل\nوحجزه (incomingReservedKg) منقول لوجهة العودة بأولوية، لا اختفاء\nولا تسليم وهمي`;
      return { ok: true, state: r.state, reasonAr: r.claimAr };
    }
    r.state = 'returning';
    r.claimAr = '';
    return {
      ok: true, state: r.state,
      reasonAr: 'إلغاء بعد التحميل: الحمل يعود لمنشأة المرسل وحجز\nسعته منقول لوجهة العودة — لا اختفاء ولا\nتسليم وهمي',
    };
  }

  transition(
    id: string,
    next: ShipmentState,
    args: { tick: number; proofCodeHash?: string; receiverOwner?: OwnerSeat } = { tick: 0 }
  ): { ok: boolean; reasonAr: string } {
    const r = this.records.get(id);
    if (!r) return { ok: false, reasonAr: `شحنة مجهولة: ${id}` };
    if (next === 'returning' || next === 'return_blocked') {
      // Return states are entered only through cancelAfterLoading /
      // retryReturn, which check return-shelf room first (V3.83).
      return { ok: false, reasonAr: 'حالة العودة تُدخل من إلغاء بعد التحميل فقط\nبعد فحص مكان العودة — الانتقال المباشر يتجاوز\nفحص السعة' };
    }
    if (!SHIPMENT_TRANSITIONS[r.state].includes(next)) {
      return { ok: false, reasonAr: `انتقال شحنة غير قانوني: ${r.state} ← ${next}` };
    }
    if (next === 'proof_confirmed') {
      if (!args.proofCodeHash) return { ok: false, reasonAr: 'لا إثبات تسليم — الملكية والدفع يبقيان مقفلين' };
      if (args.receiverOwner !== r.ownerAfter) return { ok: false, reasonAr: 'إثبات التسليم من غير المستلم المالك — مرفوض' };
      r.proofCodeHash = args.proofCodeHash;
      r.currentOwner = r.ownerAfter;
      if (r.paymentMode === 'cod') r.codReleasedSilver = r.goodsPriceSilver;
    }
    if (next === 'picked_up') r.custodianOwner = r.carrierOwner; // custody moves, ownership does not
    if (next === 'delivered') r.lateTicks = Math.max(0, args.tick - r.etaTick);
    if (next === 'lost' || next === 'damaged') {
      r.claimAr = next === 'lost'
        ? `فقد أثناء النقل: مطالبة تأمين/ضمان ${r.insuranceSilver + r.guaranteeSilver} فضة، والملكية لم تنتقل`
        : `تلف أثناء النقل: مطالبة تأمين/ضمان ${r.insuranceSilver + r.guaranteeSilver} فضة`;
    }
    r.state = next;
    if (SHIPMENT_TERMINAL.has(next)) {
      if (this.activeBatch.get(r.batchId) === id) this.activeBatch.delete(r.batchId);
    }
    return { ok: true, reasonAr: r.claimAr };
  }
}

/** Cancel/delay/damage semantics for a live replenishment leg. */
export function transportIncidentAr(kind: 'cancel_before_loading' | 'cancel_after_loading' | 'return_blocked' | 'delay' | 'damage'): string {
  switch (kind) {
    case 'cancel_before_loading': return 'إلغاء قبل التحميل: الحجز يفك والبضاعة تعود متاحة في مخزن مالكها';
    case 'cancel_after_loading': return 'إلغاء بعد التحميل: العامل يعود بالحمل لمخزن المالك\n— لا اختفاء ولا تسليم وهمي';
    case 'return_blocked': return 'return_blocked: إلغاء بعد التحميل ولا مكان عودة في\nمخزن المالك (المخزون + المحجوز الوارد يملآن السعة)\n— الحمل يبقى مع العامل وحجزه بأولوية حتى\nيفرغ مكان، لا اختفاء ولا تسليم وهمي';
    case 'delay': return 'تأخير معلن: وقت الوصول يمتد بالازدحام/الحمل، والمحل يعرف\nأن الطلب في الطريق';
    case 'damage': return 'تلف معلن: الكمية التالفة تُخصم من الحمل وتُسجل\nخسارة، لا تصل للمحل';
  }
}
