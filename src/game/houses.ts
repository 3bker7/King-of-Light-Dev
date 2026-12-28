/**
 * Houses unification (توحيد البيوت) — development only, over V3.84.
 *
 * One view-model source for the four independent Arabic houses, so the
 * engine and the interface can never tell two stories again:
 *  - بيت الشعب: every citizen reachable — Arabic-normalized search,
 *    filter, pagination with an explicit range. The old silent
 *    first-50 cut («و X آخرون») is abolished; ownership is explicit
 *    (يملك مشروعًا / يعمل عند مالك / لا يملك).
 *  - بيت المحل: 20 kg / 40 L, explicit owner, sales/profit ledger read
 *    from the real private books (wholesale settlements + retail
 *    citizen deals booked at payment — never reconstructed).
 *  - بيت المخزن: 40 kg / 80 L owner warehouse, batches (shelf stock +
 *    inbound jobs), surplus over capacity is exit-only (drain, never
 *    seized, no new inflow), serves ONLY its owner's shops, and the
 *    king may not withdraw from a citizen's warehouse. A built
 *    warehouse never expands the palace reserve (the old +1000/good
 *    kingdom-warehouse claim contradicted the 40 kg owner law).
 *  - بيت البورصة: last INSTANT receipt (hash-chained, minted in the
 *    same second as the real trade), today's real traded volume,
 *    standing offers (shelf stock at ask) and requests (shop shelf
 *    deficit at bid), and a movement reason composed only from
 *    recorded numbers — no recorded trade, no invented reason.
 *
 * Capacity law: SHOP_CAPACITY / WAREHOUSE_CAPACITY in
 * storageDistribution.ts are the SINGLE source (20/40 kg, 40/80 L).
 * The legacy per-good count (600) binds only non-storage building
 * stores; where it alone stops a shop/warehouse inflow the reason
 * names it as a legacy count, never as weight/volume fullness.
 */
import { ADULT_AGE_YEARS, ageYears } from './citizens';
import { brokerQuote, createReceipt, type TradeReceipt } from './liveBourse';
import { privateBooksNet } from './privateBooks';
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY, authorizeStorageUse,
  maxAdditionalUnits, remainingCapacity, signedCapacityAr, storageUsage,
  type OwnerSeat, type StockMap, type StorageFacility, type StorageGood,
} from './storageDistribution';
import {
  citizensCountAr, citizensObjectCountAr, pagesObjectCountAr, shopsCountAr, unitsCountAr,
} from './countNounAr';
import { formatGoldAmountAr, formatSilverAr } from './silver';
import { STRINGS } from './strings';
import { computeEmploymentCounts, workingCitizenIds } from './workerCounts';
import type {
  BourseReceiptBook, Citizen, Cube, ThemeId, TradedResourceKey,
} from './types';

// ── بيت الشعب ────────────────────────────────────────────────────────

/** Arabic search normalization: hamza/alef, ة/ه, ى/ي, diacritics, tatweel. */
export function normalizeArabic(text: string): string {
  return (text ?? '')
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/ـ/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim()
    .toLowerCase();
}

export type PeopleFilter =
  | 'all' | 'working' | 'seeking' | 'retired' | 'minor' | 'homeless' | 'owner';

export const PEOPLE_FILTERS_AR: Array<{ id: PeopleFilter; labelAr: string }> = [
  { id: 'all', labelAr: 'الكل' },
  { id: 'working', labelAr: 'يعمل' },
  { id: 'seeking', labelAr: 'يبحث عن عمل' },
  { id: 'retired', labelAr: 'متقاعد' },
  { id: 'minor', labelAr: 'قاصر' },
  { id: 'homeless', labelAr: 'بلا سكن' },
  { id: 'owner', labelAr: 'يملك مشروعًا' },
];

/** V3.728: the standing shelter cube itself (V3.704 law) — a
 *  standing house either slot (degraded residents keep their
 *  home), else a standing non-degraded hotel either slot, else
 *  null. Raw home/hotel ids on stale or foreign plots roof
 *  nobody. */
export function standingShelterCube(
  cubes: readonly Cube[],
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>
): Cube | null {
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return home;
  const hotel = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return hotel;
  return null;
}

/** V3.740: a real hotel tenant — his standing shelter IS this
 *  hotel. A citizen housed in a standing house who kept a stale
 *  hotel link occupies no room and must not fill the hotel on
 *  paper against a roofless family. */
export function isStandingHotelTenant(
  cubes: readonly Cube[],
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>,
  cubeId: number
): boolean {
  if (citizen.hotelCubeId !== cubeId) return false;
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return false;
  const hotel = cubes.find((c) => c.id === cubeId);
  return !!hotel && hotel.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel');
}

/** V3.704: housing label reads the standing building, not raw ids
 *  (V3.702/V3.703 law) — a standing-hotel tenant is lodged, not
 *  «بلا سكن»; a degraded hotel roofs nobody (V3.557); a stale home
 *  id on a plot with no house is roofless. Degraded-house residents
 *  keep their home (V3.600), so no degraded check there. */
export function citizenHousingLabelAr(
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>,
  cubes: readonly Cube[]
): string {
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return 'عنده سكن';
  const hotel = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return 'نازل بالفندق';
  return 'بلا سكن';
}

export interface PeopleRow {
  citizen: Citizen;
  age: number;
  statusAr: string;
  /** Explicit ownership — never implied by working somewhere. */
  ownershipAr: string;
  /** V3.1550: wealth with its silver purse, never whole gold alone. */
  wealthAr: string;
  ownedThemes: ThemeId[];
}

export interface PeopleHouseView {
  rows: PeopleRow[];
  total: number;
  filteredTotal: number;
  page: number;
  pageCount: number;
  pageSize: number;
  /** «عرض 61–73 من 73 مواطنًا» — range declared, never silent. */
  rangeAr: string;
}

function ownedThemesOf(citizenId: number, cubes: readonly Cube[]): ThemeId[] {
  const themes: ThemeId[] = [];
  for (const cube of cubes) {
    if (cube.privateOwnerId !== citizenId) continue;
    if (cube.themeId) themes.push(cube.themeId);
    if (cube.secondThemeId) themes.push(cube.secondThemeId);
  }
  return themes;
}

export function peopleHouseView(
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  opts: { query: string; filter: PeopleFilter; page: number; pageSize: number; totalMonths: number }
): PeopleHouseView {
  const pageSize = Math.max(1, Math.floor(opts.pageSize) || 20);
  const query = normalizeArabic(opts.query);
  // V3.637: status and filters read registered seats in standing
  // workplaces only (workerCounts law, V3.611) — a degraded stopped
  // building, a demolished/repurposed seat or a child holder is
  // not working; a degraded registered seat is named stopped.
  const registeredIds = computeEmploymentCounts(cubes, citizens, opts.totalMonths).registeredIds;
  const workingIds = workingCitizenIds(cubes, citizens, opts.totalMonths);
  const rowsAll: PeopleRow[] = citizens.map((citizen) => {
    const age = ageYears(citizen, opts.totalMonths);
    const ownedThemes = ownedThemesOf(citizen.id, cubes);
    const statusAr = workingIds.has(citizen.id) && citizen.jobThemeId
      ? `${STRINGS.themes[citizen.jobThemeId]?.name ?? 'مشروع'}${citizen.employerId != null ? ' (خاص)' : ''}`
      : registeredIds.has(citizen.id)
        ? 'شغله واقف صيانة'
        : age < ADULT_AGE_YEARS
          ? 'قاصر — لا يبحث عن عمل'
          : age >= 60
            ? 'متقاعد'
            : 'يبحث عن عمل';
    // V3.676: «يعمل عند مالك خاص» reads a working seat only — a
    // registered private seat in a degraded stopped workplace
    // works nothing and is paid no wage, so the ownership line
    // names the stop like the status line above (V3.637/V3.675).
    // V3.807: each owned project on its own visual line with its
    // Arabic name (was one joined line, 14 words at nine projects,
    // raw English key for an unknown theme — احمد law 2026-12-17).
    const ownershipAr = ownedThemes.length > 0
      ? ['يملك:', ...ownedThemes.map((t) => STRINGS.themes[t]?.name ?? 'مشروع')].join('\n')
      : workingIds.has(citizen.id) && citizen.employerId != null
        ? 'لا يملك مشروعًا — يعمل عند مالك خاص'
        : registeredIds.has(citizen.id) && citizen.employerId != null
          ? 'لا يملك مشروعًا — شغله واقف عند مالك خاص'
          : 'لا يملك مشروعًا خاصًا';
    const wealthAr = formatGoldAmountAr(
      Math.max(0, Math.floor(citizen.wealth ?? 0))
      + Math.min(99.5, Math.max(0,
        Math.round((citizen.wageSilver ?? 0) * 2) / 2)) / 100);
    return { citizen, age, statusAr, ownershipAr, wealthAr, ownedThemes };
  });
  const filtered = rowsAll.filter((row) => {
    if (query && !normalizeArabic(row.citizen.name).includes(query)) return false;
    switch (opts.filter) {
      case 'working': return workingIds.has(row.citizen.id);
      case 'seeking':
        return !registeredIds.has(row.citizen.id) && row.age >= ADULT_AGE_YEARS && row.age < 60;
      case 'retired': return row.age >= 60 && !registeredIds.has(row.citizen.id);
      case 'minor': return row.age < ADULT_AGE_YEARS;
      case 'homeless':
        return citizenHousingLabelAr(row.citizen, cubes) === 'بلا سكن';
      case 'owner': return row.ownedThemes.length > 0;
      default: return true;
    }
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(0, Math.floor(opts.page) || 0), pageCount - 1);
  const rows = filtered.slice(page * pageSize, page * pageSize + pageSize);
  const from = filtered.length === 0 ? 0 : page * pageSize + 1;
  const to = page * pageSize + rows.length;
  return {
    rows,
    total: citizens.length,
    filteredTotal: filtered.length,
    page,
    pageCount,
    pageSize,
    rangeAr: `عرض ${from}–${to} من ${citizensObjectCountAr(filtered.length)} — صفحة ${page + 1} من ${pagesObjectCountAr(pageCount)}`,
  };
}

// ── سبب التوقف: سعة وزن/حجم أم حدّ 600 القديم ───────────────────────

export const LEGACY_PER_GOOD_LIMIT = 600;

export interface CapacityStop {
  /** null = room exists; 'legacy600' = count alone, honestly named. */
  binding: 'weight' | 'volume' | 'both' | 'legacy600' | null;
  physicalRoomUnits: number;
  legacyRoomUnits: number;
  reasonAr: string;
}

/**
 * Why an inflow of `good` stops at a shop/warehouse. The physical
 * weight/volume law is checked first and named when it binds; the
 * legacy 600-per-good count may never masquerade as fullness.
 */
export function capacityStop(args: {
  stock: StockMap;
  reserved: StockMap;
  good: StorageGood;
  kind: 'shop' | 'warehouse';
}): CapacityStop {
  const capacity = args.kind === 'shop' ? SHOP_CAPACITY : WAREHOUSE_CAPACITY;
  const facilityAr = args.kind === 'shop' ? 'المحل' : 'المخزن';
  const effective: StockMap = { ...args.stock };
  for (const [good, qty] of Object.entries(args.reserved)) {
    effective[good as StorageGood] = (effective[good as StorageGood] ?? 0) + (qty ?? 0);
  }
  const physicalRoomUnits = maxAdditionalUnits(effective, args.good, capacity);
  const current = Math.floor(effective[args.good] ?? 0);
  const legacyRoomUnits = Math.max(0, LEGACY_PER_GOOD_LIMIT - current);
  const phys = GOOD_PHYSICAL[args.good];
  if (physicalRoomUnits <= 0) {
    const rem = remainingCapacity(effective, capacity);
    const byWeight = Math.floor(rem.weightGrams / phys.weightGrams);
    const byVolume = Math.floor(rem.volumeMl / phys.volumeMl);
    const binding = byWeight === byVolume ? 'both' : byWeight < byVolume ? 'weight' : 'volume';
    const bindingAr = binding === 'both' ? 'الوزن والحجم معًا' : binding === 'weight' ? 'الوزن' : 'الحجم';
    return {
      binding, physicalRoomUnits, legacyRoomUnits,
      reasonAr: `${facilityAr} ممتلئ: سعته ${capacity.weightGrams / 1000} كيلو/${capacity.volumeMl / 1000} لتر، والسبب ${bindingAr}. ${signedCapacityAr(rem)}`,
    };
  }
  if (legacyRoomUnits <= 0) {
    return {
      binding: 'legacy600', physicalRoomUnits, legacyRoomUnits,
      reasonAr: `حد قديم ${LEGACY_PER_GOOD_LIMIT} ${phys.nameAr} — فاضي ${unitsCountAr(physicalRoomUnits)}`,
    };
  }
  return { binding: null, physicalRoomUnits, legacyRoomUnits, reasonAr: '' };
}

// ── بيت المحل ────────────────────────────────────────────────────────

export interface ShopLedgerLine {
  sales: number; purchases: number; wages: number; upkeep: number; tax: number; net: number;
}

export interface ShopHouseView {
  ownerAr: string;
  isPrivate: boolean;
  capacityKg: number;
  capacityLitres: number;
  usedKg: number;
  usedLitres: number;
  /** Inbound shipments' reserved shelf room (V3.337). */
  reservedKg: number;
  reservedLitres: number;
  remainingAr: string;
  /** V3.2770: used+reserved over capacity named, like warehouse. */
  surplusExitOnly: boolean;
  surplusAr: string;
  stockLinesAr: string[];
  ledger: {
    running: ShopLedgerLine;
    lastMonth: ShopLedgerLine | null;
    sourceAr: string;
  };
}

const ledgerLine = (books: Cube['privateBooks']): ShopLedgerLine => ({
  sales: books?.sales ?? 0,
  purchases: books?.purchases ?? 0,
  wages: books?.wages ?? 0,
  upkeep: books?.upkeep ?? 0,
  tax: books?.tax ?? 0,
  net: privateBooksNet(books),
});

export function shopHouseView(args: {
  cube: Cube;
  stock: StockMap;
  ownerNameAr: string | null;
  /** Inbound-reserved shelf room: remaining room must count it. */
  reserved?: StockMap;
}): ShopHouseView {
  const isPrivate = typeof args.cube.privateOwnerId === 'number';
  const used = storageUsage(args.stock);
  const reserved = storageUsage(args.reserved ?? {});
  const effective: StockMap = { ...args.stock };
  for (const [good, qty] of Object.entries(args.reserved ?? {})) {
    effective[good as StorageGood] =
      (effective[good as StorageGood] ?? 0) + (qty ?? 0);
  }
  const remaining = remainingCapacity(effective, SHOP_CAPACITY);
  const surplusExitOnly = remaining.weightGrams < 0 || remaining.volumeMl < 0;
  return {
    ownerAr: isPrivate
      ? `صاحب المحل: ${args.ownerNameAr ?? 'مواطن من الشعب'}`
      : 'صاحب المحل: الملك',
    isPrivate,
    capacityKg: SHOP_CAPACITY.weightGrams / 1000,
    capacityLitres: SHOP_CAPACITY.volumeMl / 1000,
    usedKg: Math.round((used.weightGrams / 1000) * 10) / 10,
    usedLitres: Math.round((used.volumeMl / 1000) * 10) / 10,
    reservedKg: Math.round((reserved.weightGrams / 1000) * 10) / 10,
    reservedLitres: Math.round((reserved.volumeMl / 1000) * 10) / 10,
    remainingAr: signedCapacityAr(remaining),
    // V3.2770: reserved 270kg beside capacity 20kg read as a
    // contradiction (food sim 2026-12-26) — name it surplus
    // exit-only exactly like the warehouse view; no confiscation.
    surplusExitOnly,
    surplusAr: surplusExitOnly
      ? 'فوق السعة: خروج بس، بلا مصادرة.'
      : 'جوه السعة: الدخول والخروج بحد الوزن والحجم معًا.',
    stockLinesAr: Object.entries(args.stock)
      .filter(([, qty]) => (qty ?? 0) > 0)
      // V3.1949: stock quantity names its counted noun (وحدة).
      .map(([good, qty]) => `${GOOD_PHYSICAL[good as StorageGood]?.nameAr ?? good}: ${unitsCountAr(qty ?? 0)}`),
    ledger: {
      running: ledgerLine(args.cube.privateBooks),
      lastMonth: args.cube.privateBooksLastMonth ? ledgerLine(args.cube.privateBooksLastMonth) : null,
      sourceAr: isPrivate
        ? 'الدفتر: مبيعات ناقص مشتريات وأجور\nوصيانة وضريبة مشروع محصّلة.'
        : 'محل الملك: مبيعاته تدخل الخزينة على طول، مفيش دفتر ربح خاص.',
    },
  };
}

// ── بيت المخزن ───────────────────────────────────────────────────────

export interface WarehouseBatchLine {
  good: StorageGood;
  qty: number;
  inbound: boolean;
  labelAr: string;
}

export interface WarehouseShipmentLine {
  jobId: number;
  good: StorageGood;
  qty: number;
  direction: 'in' | 'out';
  /** Player-facing state: phase, wait reason, or moving. */
  stateAr: string;
  /** Calculated carrier wage share for this leg (silver). */
  transportCostSilver: number;
  /** True only for a replenishment leg the engine can cancel. */
  cancellable: boolean;
  /** Why it can/cannot be cancelled, in plain words. */
  cancelAr: string;
  labelAr: string;
}

export interface WarehouseHouseView {
  ownerAr: string;
  isPrivate: boolean;
  capacityKg: number;
  capacityLitres: number;
  usedKg: number;
  usedLitres: number;
  /** Inbound shipments' reserved shelf room (V3.337). */
  reservedKg: number;
  reservedLitres: number;
  remainingAr: string;
  batches: WarehouseBatchLine[];
  shipments: WarehouseShipmentLine[];
  /** Honest transport-cost line: calculated, never deducted alone. */
  transportCostAr: string;
  surplusExitOnly: boolean;
  surplusAr: string;
  ownerShopKeys: string[];
  ownerShopsAr: string;
  kingWithdrawAr: string;
}

export interface WarehouseShipmentInput {
  id: number;
  resource: StorageGood;
  amount: number;
  direction: 'in' | 'out';
  phase?: string;
  carrierWaitReasonAr?: string;
  routeWaitReasonAr?: string;
  transportCostSilver?: number;
  /** Frozen purchase-order total (silver) when the leg is a sale. */
  orderPriceSilver?: number;
}

const SHIPMENT_PHASE_AR: Record<string, string> = {
  to_source: 'العامل رايح للمخزن فاضي عشان يحمّل',
  loading: 'بيتحمّل دلوقتي',
  to_dest: 'في الطريق للمحل',
  unloading: 'بيتفرّغ دلوقتي',
  returning: 'راجعة للمخزن بعد الإلغاء',
  return_blocked: 'راجعة ومستنية مكان يفضى في المخزن',
};

export function warehouseShipmentLine(job: WarehouseShipmentInput): WarehouseShipmentLine {
  const nameAr = GOOD_PHYSICAL[job.resource]?.nameAr ?? job.resource;
  const waitAr = job.carrierWaitReasonAr ?? job.routeWaitReasonAr;
  const stateAr = waitAr
    ?? (job.phase ? SHIPMENT_PHASE_AR[job.phase] ?? 'في الطريق' : 'في الطريق');
  const cancellable = !!job.phase && job.orderPriceSilver === undefined
    && job.phase !== 'unloading'
    && job.phase !== 'returning' && job.phase !== 'return_blocked';
  const cancelAr = cancellable
    ? 'تقدر تلغيها: البضاعة ترجع متاحة في مخزن صاحبها ومش بتضيع.'
    : job.orderPriceSilver !== undefined
      ? 'دي شحنة بيع ماشية بين مالكين، مفيش إلغاء بعد خروجها.'
      : job.phase === 'unloading'
      ? 'مش هينفع تلغيها: التفريغ بدأ، استنى يخلص.'
      : job.phase === 'returning' || job.phase === 'return_blocked'
        ? 'دي أصلًا راجعة للمخزن بعد إلغاء.'
        : 'دي شحنة بيع ماشية بين مالكين، مفيش إلغاء بعد خروجها.';
  const cost = Math.max(0, job.transportCostSilver ?? 0);
  return {
    jobId: job.id,
    good: job.resource,
    qty: job.amount,
    direction: job.direction,
    stateAr,
    transportCostSilver: cost,
    cancellable,
    cancelAr,
    labelAr: `${job.direction === 'in' ? 'جاية للمخزن' : 'طالعة من المخزن'}: ${nameAr} ${unitsCountAr(job.amount)}\n${stateAr}`,
  };
}

export function warehouseHouseView(args: {
  warehouse: StorageFacility;
  facilities: readonly StorageFacility[];
  inbound: readonly { resource: StorageGood; amount: number; fromKey: string; phase?: string }[];
  shipments?: readonly WarehouseShipmentInput[];
  ownerNameAr: string | null;
}): WarehouseHouseView {
  const wh = args.warehouse;
  const isPrivate = wh.owner !== 'treasury';
  const used = storageUsage(wh.stock);
  const reservedStock: StockMap = {};
  for (const job of args.inbound) {
    reservedStock[job.resource] =
      (reservedStock[job.resource] ?? 0) + job.amount;
  }
  const reserved = storageUsage(reservedStock);
  const effective: StockMap = { ...wh.stock };
  for (const [good, qty] of Object.entries(reservedStock)) {
    effective[good as StorageGood] =
      (effective[good as StorageGood] ?? 0) + (qty ?? 0);
  }
  const remaining = remainingCapacity(effective, WAREHOUSE_CAPACITY);
  const surplusExitOnly = remaining.weightGrams < 0 || remaining.volumeMl < 0;
  const ownerShops = args.facilities.filter(
    (f) => f.kind === 'shop' && f.owner === wh.owner
  );
  const batches: WarehouseBatchLine[] = [
    ...Object.entries(wh.stock)
      .filter(([, qty]) => (qty ?? 0) > 0)
      .map(([good, qty]) => ({
        good: good as StorageGood,
        qty: qty ?? 0,
        inbound: false,
        labelAr: `في المخزن: ${GOOD_PHYSICAL[good as StorageGood]?.nameAr ?? good} ${unitsCountAr(qty ?? 0)}`,
      })),
    ...args.inbound.map((job) => ({
      good: job.resource,
      qty: job.amount,
      inbound: true,
      labelAr: `في الطريق للمخزن: ${GOOD_PHYSICAL[job.resource]?.nameAr ?? job.resource} ${unitsCountAr(job.amount)}${job.phase === 'return_blocked' ? ' (راجعة لحد ما يفضى مكان)' : ''}`,
    })),
  ];
  const kingAuth = authorizeStorageUse({ actorOwner: 'treasury', facility: wh, tick: 0 });
  const shipments = (args.shipments ?? []).map(warehouseShipmentLine);
  const totalCost = shipments.reduce((a, s) => a + s.transportCostSilver, 0);
  return {
    ownerAr: isPrivate
      ? `صاحب المخزن: ${args.ownerNameAr ?? 'مواطن من الشعب'}`
      : 'صاحب المخزن: الملك (يخدم محلات الملك بس)',
    isPrivate,
    capacityKg: WAREHOUSE_CAPACITY.weightGrams / 1000,
    capacityLitres: WAREHOUSE_CAPACITY.volumeMl / 1000,
    usedKg: Math.round((used.weightGrams / 1000) * 10) / 10,
    usedLitres: Math.round((used.volumeMl / 1000) * 10) / 10,
    reservedKg: Math.round((reserved.weightGrams / 1000) * 10) / 10,
    reservedLitres: Math.round((reserved.volumeMl / 1000) * 10) / 10,
    remainingAr: signedCapacityAr(remaining),
    batches,
    shipments,
    // V3.299 honesty: the leg cost is the carrier's calculated wage
    // share, recorded on the job — it is NOT deducted from the
    // treasury or the goods owner, and never appears as its own
    // gold-ledger line. A cross-owner leg settles its frozen goods
    // price only; an internal leg is free. Say exactly that.
    transportCostAr: shipments.length === 0
      ? 'لا شحنات ماشية. النقل لصاحبه بلا تمن.'
      : `رحلاتك ${formatSilverAr(totalCost)} — حصة أجر الحمّال، بلا خصم منفصل.`,
    surplusExitOnly,
    surplusAr: surplusExitOnly
      ? 'فوق السعة: خروج بس، بلا مصادرة.'
      : 'جوه السعة: الدخول والخروج بحد الوزن والحجم معًا.',
    ownerShopKeys: ownerShops.map((s) => s.key),
    ownerShopsAr: ownerShops.length > 0
      ? `يخدم محلات صاحبه بس (${shopsCountAr(ownerShops.length)}).`
      : 'مفيش محلات لنفس الصاحب لسه، ومش بيخدم محل غيره.',
    // V3.868: prefix own line — glued to the denial reason the
    // first visual line reached 17 words (احمد law 2026-12-17).
    kingWithdrawAr: isPrivate
      ? `الملك ما يقدرش يسحب من مخزن المواطن:\n${kingAuth.reasonAr}`
      : 'مخزن الملك: سحبه لمحلات الملك استخدام داخلي.',
  };
}

// ── بيت البورصة: إيصال لحظي وحجم حقيقي ───────────────────────────────

export interface BourseDealInput {
  resource: TradedResourceKey;
  qty: number;
  side: 'demand' | 'supply';
  /** Silver per unit actually paid / market price at the trade second. */
  priceSilver: number;
  day: number;
  sourceAr: string;
}

/**
 * Mint hash-chained receipts for real trades in the same second they
 * happen. Only the last receipt per good + today's real volume are
 * kept (bounded save); the chain head proves nothing was rewritten.
 */
export function recordBourseReceipts(
  book: BourseReceiptBook | undefined,
  deals: readonly BourseDealInput[]
): BourseReceiptBook {
  const next: BourseReceiptBook = {
    seq: book?.seq ?? 0,
    headHash: book?.headHash ?? 'GENESIS',
    day: book?.day ?? (deals[0]?.day ?? 0),
    lastByResource: { ...(book?.lastByResource ?? {}) },
    volumeToday: { ...(book?.volumeToday ?? {}) },
    totalDeals: book?.totalDeals ?? book?.seq ?? 0,
    totalQty: book?.totalQty ?? 0,
    totalSilver: book?.totalSilver ?? 0,
  };
  for (const deal of deals) {
    const qty = Math.floor(deal.qty);
    if (qty <= 0 || !Number.isFinite(deal.priceSilver) || deal.priceSilver < 0) continue;
    if (deal.day !== next.day) {
      next.day = deal.day;
      next.volumeToday = {};
    }
    next.seq += 1;
    const receipt: TradeReceipt = createReceipt(
      next.headHash === 'GENESIS' ? null : ({ hash: next.headHash } as TradeReceipt),
      {
        id: `deal-${next.seq}`,
        seq: next.seq,
        tick: deal.day,
        resource: deal.resource,
        qty,
        priceSilver: Math.round(deal.priceSilver * qty * 2) / 2,
        buyer: deal.side === 'demand' ? deal.sourceAr : 'السوق/المحل',
        seller: deal.side === 'supply' ? deal.sourceAr : 'السوق/المحل',
      }
    );
    next.headHash = receipt.hash;
    next.lastByResource[deal.resource] = {
      ...receipt,
      side: deal.side,
      unitPriceSilver: deal.priceSilver,
      day: deal.day,
      sourceAr: deal.sourceAr,
    };
    next.volumeToday[deal.resource] = (next.volumeToday[deal.resource] ?? 0) + qty;
    next.totalDeals = (next.totalDeals ?? 0) + 1;
    next.totalQty = (next.totalQty ?? 0) + qty;
    next.totalSilver = (next.totalSilver ?? 0) + receipt.priceSilver;
  }
  return next;
}

export interface BourseHouseView {
  lastDealAr: string;
  volumeAr: string;
  offersQty: number;
  offersAr: string;
  requestsQty: number;
  requestsAr: string;
  movementReasonAr: string;
}

export function bourseHouseView(args: {
  resource: TradedResourceKey;
  priceSilver: number;
  previousPriceSilver: number;
  receipts: BourseReceiptBook | undefined;
  facilities: readonly StorageFacility[];
  cashSilverOf: (owner: OwnerSeat) => number;
  dailyBought: number;
  dailySold: number;
  livePressure: number;
  marketStoryAr: string | null;
}): BourseHouseView {
  const good = args.resource as StorageGood;
  const phys = GOOD_PHYSICAL[good];
  const last = args.receipts?.lastByResource[args.resource];
  const volumeToday = args.receipts?.volumeToday[args.resource] ?? 0;
  // Standing offers = real shelf stock in shops, priced at broker ask.
  // Standing requests = real shelf deficit below target, bounded by
  // the shop's cash + physical room (broker bid side). Neither is an
  // invented order book: both read live shelves.
  let offersQty = 0;
  let requestsQty = 0;
  let bestAsk: number | null = null;
  let bestBid: number | null = null;
  if (phys) {
    for (const shop of args.facilities) {
      // V3.567: a degraded shop is stopped — its shelf is no sell
      // offer and its deficit no buy request.
      if (shop.kind !== 'shop' || shop.degraded) continue;
      const stock = Math.max(0, Math.floor(shop.stock[good] ?? 0));
      const room = maxAdditionalUnits(shop.stock, good, SHOP_CAPACITY);
      const quote = brokerQuote({
        resource: args.resource,
        midSilver: args.priceSilver,
        stock,
        capacity: Math.max(1, stock + room),
        cashSilver: Math.max(0, args.cashSilverOf(shop.owner)),
        reputation: 50,
        competitors: Math.max(0, args.facilities.filter((f) => f.kind === 'shop' && !f.degraded).length - 1),
      });
      if (stock > 0) {
        offersQty += stock;
        bestAsk = bestAsk === null ? quote.askSilver : Math.min(bestAsk, quote.askSilver);
      }
      const deficit = Math.max(0, phys.targetStock - stock);
      const request = Math.min(deficit, quote.maxBuyQty, room);
      if (request > 0) {
        requestsQty += request;
        bestBid = bestBid === null ? quote.bidSilver : Math.max(bestBid, quote.bidSilver);
      }
    }
  }
  const diff = Math.round((args.priceSilver - args.previousPriceSilver) * 2) / 2;
  const recorded = volumeToday > 0 || args.dailyBought > 0 || args.dailySold > 0 || !!last;
  const movementReasonAr = args.marketStoryAr
    ? `سبب الحركة المسجل: ${args.marketStoryAr}`
    : !recorded
      ? 'لا حركة مسجلة بعد — لا سبب مخترع'
      : `طلب ${unitsCountAr(args.dailyBought)}، عرض ${unitsCountAr(args.dailySold)}، حجم ${unitsCountAr(volumeToday)}`;
  return {
    lastDealAr: last
      ? `آخر صفقة: ${unitsCountAr(last.qty)} × ${formatSilverAr(last.unitPriceSilver)}، يوم ${last.day}`
      : 'لا صفقة مسجلة بعد لهذه السلعة',
    volumeAr: `حجم صفقات اليوم: ${unitsCountAr(volumeToday)} (طلب ${unitsCountAr(args.dailyBought)}، عرض ${unitsCountAr(args.dailySold)})`,
    offersQty,
    offersAr: offersQty > 0
      ? `عروض رفوف المحلات: ${unitsCountAr(offersQty)}${bestAsk !== null ? ` من ${formatSilverAr(bestAsk)}` : ''}`
      : 'لا عروض بيع: رفوف المحلات فارغة من هذه السلعة',
    requestsQty,
    requestsAr: requestsQty > 0
      ? `طلبات المحلات (عجز الرف): ${unitsCountAr(requestsQty)}${bestBid !== null ? ` حتى ${formatSilverAr(bestBid)}` : ''}`
      : 'لا طلبات شراء: رفوف المحلات عند المستهدف أو بلا فلوس/مكان',
    movementReasonAr,
  };
}
