import { CARRY_BATCH, MAX_ACTIVE_JOBS } from './chains';
import { incomingReservedFor } from './capacityLedger';
import { makeSlotKey } from './production';
import {
  CARRIER_CAPACITY,
  GOOD_PHYSICAL,
  SHOP_CAPACITY,
  WAREHOUSE_CAPACITY,
  deriveStorageFacilities,
  resolveLinkedShops,
  storageUsage,
  type StorageFacility,
} from './storageDistribution';
import type { GameState, SlotIndex, ThemeId, TransportJob } from './types';

// ── V3.337 warehouse/shop shipment/capacity/transport honesty ────
// One view over the same storage facilities and transport jobs the
// inspector panels and chain engine read. It declares the limits
// the stock number alone hides: a built warehouse is 40 kg/80 L
// and a shop 20 kg/40 L, and inbound shipments reserve destination
// shelf room from dispatch, so the honest remaining room is
// capacity minus shelf stock minus inbound-reserved — never shelf
// stock alone. Goods are counted once (source, job, or destination)
// and destination stock rises only when unloading/delivery
// completes; a waiting carrier or sealed route freezes the leg
// with its reason and there is no guaranteed arrival date. A
// warehouse serves only its owner's linked shops; cross-owner
// movement is a priced sale/agreement, never free use, and the
// king cannot withdraw from a citizen's warehouse. Same-owner
// legs are free; a cross-owner leg settles its frozen wholesale
// order at delivery, while the recorded transport cost is only
// the carrier's calculated wage share and is never deducted alone.
// Only a phased warehouse-to-shop replenishment leg can be
// cancelled (not while unloading, and not a sale leg). The palace
// central reserve is a separate store: a built warehouse does not
// expand it. No numbers changed.
export interface WarehouseShopShipmentLine {
  jobId: number;
  direction: 'in' | 'out';
  qty: number;
  stateAr: string;
  cancellable: boolean;
  cancelAr: string;
  labelAr: string;
}

export interface WarehouseShopShipmentCapacityTransportView {
  titleAr: string;
  linesAr: string[];
  themeId: ThemeId | null;
  kind: 'shop' | 'warehouse' | null;
  isPrivate: boolean;
  ownerNameAr: string | null;
  capacityKg: number;
  capacityLitres: number;
  stockUnits: number;
  stockKg: number;
  stockLitres: number;
  inboundShipments: number;
  inboundUnits: number;
  inboundKg: number;
  inboundLitres: number;
  outboundShipments: number;
  outboundUnits: number;
  remainingKg: number;
  remainingLitres: number;
  surplusExitOnly: boolean;
  brokerReserveKg: number;
  brokerReserveLitres: number;
  waitingShipments: number;
  cancellableShipments: number;
  transportCostSilver: number;
  orderPriceSilver: number;
  linkedSameOwner: number;
  centralReserveUnits: number;
  shipments: WarehouseShopShipmentLine[];
}

const PHASE_AR: Record<string, string> = {
  to_source: 'العامل رايح فاضي لمخزن المصدر عشان يحمّل',
  loading: 'بيتحمّل دلوقتي',
  to_dest: 'في الطريق للوجهة',
  unloading: 'بيتفرّغ دلوقتي',
  returning: 'راجعة لمخزن المصدر بعد الإلغاء',
  return_blocked: 'راجعة ومستنية مكان يفضى في مخزن المصدر',
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function shipmentLine(
  job: TransportJob,
  key: string,
  facilityAr: string
): WarehouseShopShipmentLine {
  const direction = job.toKey === key ? 'in' : 'out';
  const waitAr = job.carrierWaitReasonAr ?? job.routeWaitReasonAr;
  const stateAr =
    waitAr ?? (job.phase ? PHASE_AR[job.phase] ?? 'في الطريق' : 'في الطريق');
  const cancellable =
    !!job.phase &&
    !job.order &&
    job.phase !== 'unloading' &&
    job.phase !== 'returning' &&
    job.phase !== 'return_blocked';
  const cancelAr = cancellable
    ? 'تقدر تلغيها: قبل التحميل البضاعة ترجع متاحة في مخزن صاحبها، وبعده العامل يرجع بيها ومش بتضيع.'
    : job.order
      ? 'دي شحنة بيع ماشية بين مالكين، مفيش إلغاء بعد خروجها.'
      : job.phase === 'unloading'
      ? 'مش هينفع تلغيها: التفريغ بدأ، استنى يخلص.'
      : job.phase === 'returning' || job.phase === 'return_blocked'
        ? 'دي أصلًا راجعة لمخزن المصدر بعد إلغاء.'
        : 'دي شحنة ماشية من غير دورة تموين مخزن لمحل، فمفيش إلغاء ليها بعد خروجها.';
  const nameAr = GOOD_PHYSICAL[job.resource]?.nameAr ?? job.resource;
  return {
    jobId: job.id,
    direction,
    qty: job.amount,
    stateAr,
    cancellable,
    cancelAr,
    labelAr: `${direction === 'in' ? `جاية ${facilityAr === 'المخزن' ? 'للمخزن' : 'للمحل'}` : `طالعة من ${facilityAr}`}: ${nameAr} × ${job.amount} — ${stateAr}`,
  };
}

export function warehouseShopShipmentCapacityTransportView(
  state: GameState,
  cubeId: number,
  slot: SlotIndex
): WarehouseShopShipmentCapacityTransportView {
  const cube = state.cubes.find((c) => c.id === cubeId) ?? null;
  const themeId = cube ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
  const key = makeSlotKey(cubeId, slot);
  const facilities = deriveStorageFacilities(
    state.cubes,
    state.chains.stores,
    makeSlotKey
  );
  const facility: StorageFacility | null =
    facilities.find((f) => f.key === key) ?? null;
  const kind = facility?.kind ?? null;
  const facilityAr = kind === 'warehouse' ? 'المخزن' : 'المحل';
  const isPrivate = facility ? facility.owner !== 'treasury' : false;
  const ownerNameAr =
    facility && facility.owner !== 'treasury'
      ? state.citizens.find((c) => c.id === facility.owner)?.name ?? null
      : null;
  const capacity =
    kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY;
  const stock = facility?.stock ?? {};
  const stockUsage = storageUsage(stock);
  const stockUnits = Object.values(stock).reduce(
    (sum, qty) => sum + Math.max(0, qty ?? 0),
    0
  );

  const relevantJobs = facility
    ? state.chains.jobs.filter((j) => j.fromKey === key || j.toKey === key)
    : [];
  const inboundJobs = relevantJobs.filter((j) => j.toKey === key);
  const outboundJobs = relevantJobs.filter((j) => j.toKey !== key);
  const reserved = incomingReservedFor(state.chains.jobs, key);
  const inboundUsage = storageUsage(reserved.incomingReserved);
  const remainingKg =
    (capacity.weightGrams - stockUsage.weightGrams - inboundUsage.weightGrams) /
    1000;
  const remainingLitres =
    (capacity.volumeMl - stockUsage.volumeMl - inboundUsage.volumeMl) / 1000;
  const surplusExitOnly = remainingKg < 0 || remainingLitres < 0;

  // Broker shops reserve shelf room for the chain inputs
  // (seeds/wheat/flour minimums): other goods may not evict them,
  // so their honest room is smaller than the physical remainder.
  let brokerReserveKg = 0;
  let brokerReserveLitres = 0;
  if (themeId === 'shop' || themeId === 'grand_market') {
    for (const input of ['seeds', 'wheat', 'flour'] as const) {
      const phys = GOOD_PHYSICAL[input];
      const deficit = Math.max(
        0,
        phys.minStock -
          ((stock[input] ?? 0) + (reserved.incomingReserved[input] ?? 0))
      );
      brokerReserveKg += (deficit * phys.weightGrams) / 1000;
      brokerReserveLitres += (deficit * phys.volumeMl) / 1000;
    }
  }

  const shipments = relevantJobs.map((job) => shipmentLine(job, key, facilityAr));
  const waitingShipments = relevantJobs.filter(
    (j) => j.carrierWaitReasonAr || j.routeWaitReasonAr
  ).length;
  const cancellableShipments = shipments.filter((s) => s.cancellable).length;
  const transportCostSilver = relevantJobs.reduce(
    (sum, j) => sum + Math.max(0, j.transportCostSilver ?? 0),
    0
  );
  const orderPriceSilver = relevantJobs.reduce(
    (sum, j) => sum + Math.max(0, j.order?.priceSilver ?? 0),
    0
  );

  let linkedSameOwner = 0;
  if (facility?.kind === 'warehouse') {
    const shops = facilities.filter((f) => f.kind === 'shop');
    const explicit =
      state.chains.storageLinks?.[facility.key] ??
      shops.filter((s) => s.owner === facility.owner).map((s) => s.key);
    linkedSameOwner = resolveLinkedShops(facility, shops, explicit).shops.length;
  } else if (facility?.kind === 'shop') {
    linkedSameOwner = facilities.filter((f) => {
      if (f.kind !== 'warehouse' || f.owner !== facility.owner) return false;
      const explicit = state.chains.storageLinks?.[f.key];
      return explicit ? explicit.includes(facility.key) : true;
    }).length;
  }

  const centralReserveUnits = Object.values(state.warehouse).reduce(
    (sum, qty) => sum + Math.max(0, qty ?? 0),
    0
  );
  const ownerAr = !facility
    ? 'المكان ده مش مخزن ولا محل تخزين شغال في المملكة دلوقتي.'
    : isPrivate
      ? `صاحب ${facilityAr}: ${ownerNameAr ?? 'مواطن من الشعب'}`
      : `صاحب ${facilityAr}: الملك`;

  const linesAr: string[] = [
    `الشحنة: ${facilityAr} ده عنده ${inboundJobs.length} شحنة جاية (${inboundJobs.reduce((a, j) => a + j.amount, 0)} وحدة) و${outboundJobs.length} شحنة طالعة (${outboundJobs.reduce((a, j) => a + j.amount, 0)} وحدة)، منهم ${waitingShipments} مستنية حمّال أو طريق. البضاعة بتتحسب في مكان واحد بس، ومخزون الوجهة ما بيزيدش غير لما التفريغ أو التسليم يخلص — اللي في الطريق مش على الرف ومش وصول مضمون بتاريخ.`,
    `السعة: سعة ${facilityAr} ${capacity.weightGrams / 1000} كيلو/${capacity.volumeMl / 1000} لتر بالوزن والحجم معًا. الموجود فعلًا ${stockUnits} وحدة (${round1(stockUsage.weightGrams / 1000)} كيلو/${round1(stockUsage.volumeMl / 1000)} لتر)، والجاي في الطريق حاجز مكانه من ساعة خروجه (${round1(inboundUsage.weightGrams / 1000)} كيلو/${round1(inboundUsage.volumeMl / 1000)} لتر)، فالمكان الفاضي الحقيقي ${round1(remainingKg)} كيلو/${round1(remainingLitres)} لتر.${surplusExitOnly ? ' ده فوق السعة: خروج بس لحد ما يرجع جوه الحد، ومفيش حاجة بتتصادر.' : ''}${brokerReserveKg > 0 || brokerReserveLitres > 0 ? ` ومن المكان ده محجوز ${round1(brokerReserveKg)} كيلو/${round1(brokerReserveLitres)} لتر لحد بذور وقمح ودقيق السلسلة، فبضاعة تانية ما تقدرش تزاحمهم.` : ''}`,
    `النقل: الحمّال مواطن حقيقي محجوز للرحلة، والدفعة الواحدة بحد أقصى ${CARRY_BATCH} وحدات وحمل الحمّال نفسه بحد ${CARRIER_CAPACITY.weightGrams / 1000} كيلو/${CARRIER_CAPACITY.volumeMl / 1000} لتر، وفي المملكة كلها بحد أقصى ${MAX_ACTIVE_JOBS} رحلة ماشية في نفس الوقت. لو مفيش حمّال فاضي أو الطريق مقفول الرحلة بتقف بسببها المسمى ومش بتتحرك بالوهم، ومفيش شركة شحن مستقلة في اللعبة دلوقتي.`,
    `الملك والشبكة: ${ownerAr}. ${kind === 'warehouse' ? `المخزن بيخدم محلات صاحبه المرتبطة بيه بس (${linkedSameOwner} محل)، ومش بيخدم محل مالك تاني مجانًا.` : `المحل بيتموّن من مخازن صاحبه المرتبطة بيه (${linkedSameOwner} مخزن) أو من احتياطي القصر.`} النقل بين مالكين بيع أو اتفاق مدفوع، والملك ما يقدرش يسحب من مخزن مواطن ولا يخزن فيه مجانًا.`,
    `التمن والإلغاء: النقل جوه ملك صاحب واحد من غير تمن. شحنات البيع المرتبطة بالمكان ده تمن بضاعتها المتجمد ${orderPriceSilver} فضة وبيتسوى عند التسليم، ولو المشتري ما قدرش يدفع البضاعة ترجع للبائع أو تستنى مكان عودة. تكلفة الرحلات المحسوبة ${transportCostSilver} فضة دي حصة أجر الحمّال بس، مش بتتخصم لوحدها من الخزينة ولا من صاحب البضاعة. القابل للإلغاء دلوقتي ${cancellableShipments} شحنة تموين مخزن لمحل؛ شحنة البيع واللي بدأ تفريغها ما بتتلغيش.`,
    `الحدود: احتياطي قصر الشعب المركزي مخزن تاني لوحده فيه ${centralReserveUnits} وحدة، والمخزن المبني ما بيوسّعوش ولا بيبقى هو. فتح اللوحة ما بينقلش ولا بيبيع ولا بيلغي حاجة، والرف الفاضي سببه المخزون أو الحمّال أو الطريق أو السعة — مش رقم بيتخترع.`,
  ];

  return {
    titleAr: 'المخزن والمحل — شحنة وسعة ونقل',
    linesAr,
    themeId,
    kind,
    isPrivate,
    ownerNameAr,
    capacityKg: capacity.weightGrams / 1000,
    capacityLitres: capacity.volumeMl / 1000,
    stockUnits,
    stockKg: round1(stockUsage.weightGrams / 1000),
    stockLitres: round1(stockUsage.volumeMl / 1000),
    inboundShipments: inboundJobs.length,
    inboundUnits: inboundJobs.reduce((a, j) => a + j.amount, 0),
    inboundKg: round1(inboundUsage.weightGrams / 1000),
    inboundLitres: round1(inboundUsage.volumeMl / 1000),
    outboundShipments: outboundJobs.length,
    outboundUnits: outboundJobs.reduce((a, j) => a + j.amount, 0),
    remainingKg: round1(remainingKg),
    remainingLitres: round1(remainingLitres),
    surplusExitOnly,
    brokerReserveKg: round1(brokerReserveKg),
    brokerReserveLitres: round1(brokerReserveLitres),
    waitingShipments,
    cancellableShipments,
    transportCostSilver,
    orderPriceSilver,
    linkedSameOwner,
    centralReserveUnits,
    shipments,
  };
}
