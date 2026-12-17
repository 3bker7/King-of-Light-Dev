/**
 * V3.79 — capacityLedger: Gemini's draft, audited and merged safely
 * (development only). Gemini had not read the repo, so the draft was
 * treated as a spec, not code: what added value over the existing
 * storageDistribution (V3.77/V3.78) was kept, the rest rejected.
 *
 * KEPT from the draft (hardened): a named calculateCapacity over
 * current + reserved + incoming, and a destination-reservation
 * ledger so two inbound loads cannot both promise the same shelf.
 * FIXED draft flaws: unknown goods are rejected (not ignored),
 * negative current/reserved is rejected (it must not free
 * capacity), NaN/Infinity is rejected, and a 'both' binding reason
 * names weight AND volume. REJECTED: the draft's invented
 * 120 L shop / 300 L warehouse — capacities stay shop 20 kg/40 L,
 * warehouse 40 kg/80 L (احمد's 20/40 kg + material-table volume
 * calibration, not a new owner decision).
 *
 * Destination law: a sale into the buyer's warehouse needs an
 * explicit destination decision inside the buyer's own network;
 * a third party's facility is refused; the king never reserves or
 * draws a citizen's warehouse. Same-owner movement is an internal
 * transfer — no price, no receipt, no bourse volume. A cross-owner
 * deal confirms exactly once per deal id.
 */
import {
  GOOD_PHYSICAL, SHOP_CAPACITY, WAREHOUSE_CAPACITY,
  acceptDecision, executeCrossOwnerStorageSale, isOwnerSeat,
  isValidStorageFacility, networkDeclares, storageUsage, validateStockMap,
  type OwnerSeat, type StockMap, type StorageCapacity, type StorageFacility, type StorageGood,
} from './storageDistribution';

export interface CapacityCalculation {
  ok: boolean;
  errorsAr: string[];
  used: StorageCapacity;
  reservedUsage: StorageCapacity;
  remaining: StorageCapacity;
  /** Whole incoming units that fit (0 when no incoming asked / invalid). */
  qtyAllowed: number;
  binding: 'weight' | 'volume' | 'both' | null;
  reasonAr: string;
}

/**
 * Strict capacity calculation: current + reserved both consume the
 * shelf; incoming is judged against what truly remains, by weight
 * AND volume. Any unknown/negative/NaN entry rejects the whole
 * calculation instead of being silently skipped.
 */
export function calculateCapacity(args: {
  capacity: StorageCapacity;
  current: StockMap;
  /** Mandatory (V3.81): declare {} — deleting it must not bypass
   *  the reserved-shelf check. */
  reserved: StockMap;
  incoming?: { good: StorageGood; qty: number };
  facilityAr?: string;
}): CapacityCalculation {
  const zero: StorageCapacity = { weightGrams: 0, volumeMl: 0 };
  const errorsAr: string[] = [];
  if (!args || typeof args !== 'object') {
    return { ok: false, errorsAr: ['طلب سعة غير صالح'], used: zero, reservedUsage: zero, remaining: zero, qtyAllowed: 0, binding: null, reasonAr: 'طلب سعة غير صالح — مرفوض' };
  }
  if (!args.capacity || typeof args.capacity !== 'object'
    || !Number.isFinite(args.capacity.weightGrams) || !Number.isFinite(args.capacity.volumeMl)
    || args.capacity.weightGrams < 0 || args.capacity.volumeMl < 0) {
    errorsAr.push('سعة غير صالحة — مرفوضة');
  }
  errorsAr.push(...validateStockMap(args.current, 'الحالي').errorsAr);
  if (!args.reserved || typeof args.reserved !== 'object' || Array.isArray(args.reserved)) {
    errorsAr.push('محجوز الوجهة غير معلن — أعلن {} إن\nلم يوجد حجز؛ حذف الحقل لا يتجاوز فحص\nالمحجوز');
  } else {
    errorsAr.push(...validateStockMap(args.reserved, 'المحجوز').errorsAr);
  }
  if (args.incoming) {
    if (!GOOD_PHYSICAL[args.incoming.good]) {
      errorsAr.push(`سلعة واردة مجهولة «${String(args.incoming.good)}» — مرفوضة، لا تُتجاهل`);
    }
    if (typeof args.incoming.qty !== 'number' || !Number.isFinite(args.incoming.qty) || args.incoming.qty < 0) {
      errorsAr.push(`كمية واردة غير صالحة (${String(args.incoming.qty)}) — مرفوضة`);
    }
  }
  if (errorsAr.length > 0) {
    return { ok: false, errorsAr, used: zero, reservedUsage: zero, remaining: zero, qtyAllowed: 0, binding: null, reasonAr: errorsAr.join('؛ ') };
  }
  const used = storageUsage(args.current);
  const reservedUsage = storageUsage(args.reserved);
  const remaining: StorageCapacity = {
    // Signed (V3.81): surplus shows negative, never clipped to zero.
    weightGrams: args.capacity.weightGrams - used.weightGrams - reservedUsage.weightGrams,
    volumeMl: args.capacity.volumeMl - used.volumeMl - reservedUsage.volumeMl,
  };
  if (!args.incoming) {
    return { ok: true, errorsAr, used, reservedUsage, remaining, qtyAllowed: 0, binding: null, reasonAr: '' };
  }
  const accept = acceptDecision({
    stock: args.current, reserved: args.reserved,
    good: args.incoming.good, qty: args.incoming.qty,
    capacity: args.capacity, facilityAr: args.facilityAr ?? 'الوجهة',
  });
  return {
    ok: true, errorsAr, used, reservedUsage, remaining,
    qtyAllowed: accept.qtyAllowed, binding: accept.binding, reasonAr: accept.reasonAr,
  };
}

export function capacityOfFacility(facility: StorageFacility): StorageCapacity {
  return facility.kind === 'warehouse' ? WAREHOUSE_CAPACITY : SHOP_CAPACITY;
}

// ── V3.83 destination reservation at dispatch (incomingReservedKg) ──
// A shipment reserves shelf room at its DESTINATION the moment it is
// dispatched — not on arrival — so two inbound loads can never both
// promise the same kilograms/litres. The claim is named
// incomingReservedKg (+ volume twin) on every job/shipment record and
// counts alongside current stock in every capacity decision until
// delivery, cancellation, or a blocked return transfers it.

export interface IncomingReservation {
  /** StockMap of everything already inbound-reserved at the facility. */
  incomingReserved: StockMap;
  incomingReservedKg: number;
  incomingReservedVolumeMl: number;
}

/** Sum the destination claims of in-flight jobs bound for `facilityKey`. */
export function incomingReservedFor(
  jobs: readonly { toKey: string; resource: StorageGood; amount: number }[],
  facilityKey: string
): IncomingReservation {
  const incomingReserved: StockMap = {};
  let grams = 0, volumeMl = 0;
  if (Array.isArray(jobs)) {
    for (const job of jobs as readonly { toKey: string; resource: StorageGood; amount: number }[]) {
      if (!job || job.toKey !== facilityKey) continue;
      const phys = GOOD_PHYSICAL[job.resource];
      if (!phys || !Number.isInteger(job.amount) || job.amount <= 0) continue;
      incomingReserved[job.resource] = (incomingReserved[job.resource] ?? 0) + job.amount;
      grams += job.amount * phys.weightGrams;
      volumeMl += job.amount * phys.volumeMl;
    }
  }
  return { incomingReserved, incomingReservedKg: grams / 1000, incomingReservedVolumeMl: volumeMl };
}

/**
 * All-or-nothing dispatch decision for one shipment into a facility:
 * current stock + already incoming-reserved + this load must fit the
 * destination weight AND volume. (Partial acceptance is the sale law
 * in executeCrossOwnerStorageSale; a dispatched shipment either has
 * its whole shelf reserved or it does not leave.)
 */
export function destinationReservationDecision(args: {
  facility: StorageFacility;
  good: StorageGood;
  qty: number;
  /** Mandatory (V3.81 law): declare {} — deleting it must not bypass. */
  incomingReserved: StockMap;
}): {
  ok: boolean; qtyAllowed: number; binding: 'weight' | 'volume' | 'both' | null;
  incomingReservedKg: number; incomingReservedVolumeMl: number;
  incomingReservedKgAfter: number; reasonAr: string;
} {
  const fail = (reasonAr: string) => ({
    ok: false, qtyAllowed: 0, binding: null,
    incomingReservedKg: 0, incomingReservedVolumeMl: 0,
    incomingReservedKgAfter: 0, reasonAr,
  });
  if (!args || typeof args !== 'object' || !isValidStorageFacility(args.facility)) {
    return fail('حجز وجهة بلا منشأة صالحة معلنة — مرفوض');
  }
  if (!args.incomingReserved || typeof args.incomingReserved !== 'object'
    || Array.isArray(args.incomingReserved)) {
    return fail('محجوز الوجهة الوارد (incomingReserved) غير معلن — أعلن\n{} إن لم يوجد حجز؛ حذف الحقل لا\nيتجاوز فحص سعة الوجهة');
  }
  if (!Number.isInteger(args.qty) || args.qty <= 0) {
    return fail(`كمية شحنة غير صالحة (${String(args.qty)}) —\nوحدات كاملة موجبة فقط`);
  }
  const reservedCheck = validateStockMap(args.incomingReserved, 'محجوز الوجهة الوارد');
  if (!reservedCheck.ok) return fail(reservedCheck.errorsAr.join('؛ '));
  const reservedUsage = storageUsage(args.incomingReserved);
  const incomingReservedKg = reservedUsage.weightGrams / 1000;
  const calc = calculateCapacity({
    capacity: capacityOfFacility(args.facility),
    current: args.facility.stock,
    reserved: args.incomingReserved,
    incoming: { good: args.good, qty: args.qty },
    facilityAr: args.facility.kind === 'warehouse' ? 'مخزن الوجهة' : 'محل الوجهة',
  });
  if (!calc.ok) return { ...fail(calc.reasonAr), incomingReservedKg, incomingReservedVolumeMl: reservedUsage.volumeMl };
  const phys = GOOD_PHYSICAL[args.good];
  const ok = calc.qtyAllowed >= args.qty;
  return {
    ok,
    qtyAllowed: calc.qtyAllowed,
    binding: calc.binding,
    incomingReservedKg,
    incomingReservedVolumeMl: reservedUsage.volumeMl,
    incomingReservedKgAfter: ok
      ? (reservedUsage.weightGrams + args.qty * phys.weightGrams) / 1000
      : incomingReservedKg,
    reasonAr: ok ? '' : `${calc.reasonAr} — المحجوز الوارد أصلًا ${incomingReservedKg} كجم/${reservedUsage.volumeMl / 1000}\nلتر، فلا تُرسل شحنة تتجاوز سعة وجهتها`,
  };
}

interface Reservation {
  id: string;
  facilityKey: string;
  good: StorageGood;
  qty: number;
  actorOwner: OwnerSeat;
}

/**
 * Destination reservations + confirmed-deal registry. A reservation
 * holds shelf space at the destination before goods move, so
 * concurrent inbound loads cannot overfill it; confirm (delivered —
 * caller now counts the stock) or release (cancelled) frees it.
 * Only the facility's owner may reserve in it: the king cannot
 * reserve/draw a citizen's warehouse, and a facility outside the
 * actor's named network is refused.
 */
export class CapacityLedger {
  private reservations = new Map<string, Reservation>();
  private confirmedDeals = new Set<string>();

  reservedFor(facilityKey: string): StockMap {
    const out: StockMap = {};
    for (const r of this.reservations.values()) {
      if (r.facilityKey === facilityKey) out[r.good] = (out[r.good] ?? 0) + r.qty;
    }
    return out;
  }

  /** V3.83: destination claim already held, in kg / ml. */
  incomingReservedKgFor(facilityKey: string): number {
    return storageUsage(this.reservedFor(facilityKey)).weightGrams / 1000;
  }
  incomingReservedVolumeMlFor(facilityKey: string): number {
    return storageUsage(this.reservedFor(facilityKey)).volumeMl;
  }

  reserve(args: {
    id: string;
    facility: StorageFacility;
    good: StorageGood;
    qty: number;
    actorOwner: OwnerSeat;
    /** Mandatory owner network (V3.81): deleting it bypassed the check. */
    networkKeys: readonly string[];
  }): { ok: boolean; qtyReserved: number; incomingReservedKg: number; reasonAr: string } {
    const fail = (reasonAr: string) => ({
      ok: false, qtyReserved: 0,
      incomingReservedKg: args?.facility?.key ? this.incomingReservedKgFor(args.facility.key) : 0,
      reasonAr,
    });
    if (!args || typeof args !== 'object' || typeof args.id !== 'string' || !args.id) return fail('حجز بلا معرف — مرفوض');
    if (!isValidStorageFacility(args.facility) || !isOwnerSeat(args.actorOwner)) {
      return fail('حجز بمنشأة/مالك غير صالح — مرفوض');
    }
    if (!Number.isInteger(args.qty) || args.qty <= 0) {
      return fail(`كمية حجز غير صالحة (${String(args.qty)}) —\nوحدات كاملة موجبة فقط`);
    }
    if (this.reservations.has(args.id)) return fail(`حجز مكرر: ${args.id} — لا حجزين بنفس المعرف`);
    if (args.actorOwner !== args.facility.owner) {
      return fail('لا يحجز في منشأة غيره: مخزن الشخصية ليس\nللملك، ومخزن الملك ليس لشخصية — ما عداه\nبيع/اتفاق مدفوع');
    }
    if (!networkDeclares(args.networkKeys, args.facility.key)) {
      return fail('شبكة المالك غير معلنة أو الوجهة خارجها —\nأعلن مفاتيح منشآتك؛ حذف الحقل لا يتجاوز الفحص');
    }
    const calc = calculateCapacity({
      capacity: capacityOfFacility(args.facility),
      current: args.facility.stock,
      reserved: this.reservedFor(args.facility.key),
      incoming: { good: args.good, qty: args.qty },
      facilityAr: args.facility.kind === 'warehouse' ? 'المخزن' : 'المحل',
    });
    if (!calc.ok) return fail(calc.reasonAr);
    if (calc.qtyAllowed < Math.floor(args.qty)) {
      return fail(calc.reasonAr || 'لا سعة كافية في الوجهة للحجز المطلوب');
    }
    this.reservations.set(args.id, {
      id: args.id, facilityKey: args.facility.key,
      good: args.good, qty: Math.floor(args.qty), actorOwner: args.actorOwner,
    });
    return {
      ok: true, qtyReserved: Math.floor(args.qty),
      incomingReservedKg: this.incomingReservedKgFor(args.facility.key), reasonAr: '',
    };
  }

  /** Delivered: reservation ends, caller counts the stock itself. */
  confirm(id: string): { ok: boolean; reasonAr: string } {
    if (!this.reservations.delete(id)) return { ok: false, reasonAr: `حجز مجهول أو مؤكد من قبل: ${id}` };
    return { ok: true, reasonAr: '' };
  }

  /** Cancelled before delivery: shelf space frees. */
  release(id: string): { ok: boolean; reasonAr: string } {
    if (!this.reservations.delete(id)) return { ok: false, reasonAr: `حجز مجهول: ${id}` };
    return { ok: true, reasonAr: '' };
  }

  hasConfirmedDeal(dealId: string): boolean {
    return this.confirmedDeals.has(dealId);
  }
  /** Internal: mark a deal confirmed exactly once. */
  markDealConfirmed(dealId: string): boolean {
    if (this.confirmedDeals.has(dealId)) return false;
    this.confirmedDeals.add(dealId);
    return true;
  }
}

/**
 * Same-owner movement (warehouse -> own shop etc.): an internal
 * transfer with NO price, NO receipt and NO bourse volume. Bounded
 * by source stock and destination weight+volume (reserved included).
 * Cross-owner movement is refused here — that is a sale/agreement.
 */
export function planInternalTransfer(args: {
  from: StorageFacility;
  to: StorageFacility;
  good: StorageGood;
  qty: number;
  /** Mandatory (V3.81): declare {} — reserved shelf is never optional. */
  destinationReserved: StockMap;
  /** Mandatory owner network (V3.81): both ends must be declared. */
  networkKeys: readonly string[];
}): { ok: boolean; qty: number; mode: 'internal' | 'denied'; reasonAr: string } {
  const fail = (reasonAr: string) => ({ ok: false, qty: 0, mode: 'denied' as const, reasonAr });
  if (!args || typeof args !== 'object'
    || !isValidStorageFacility(args.from) || !isValidStorageFacility(args.to)) {
    return fail('نقل بلا مصدر/وجهة صالحة معلنة — مرفوض');
  }
  if (!args.destinationReserved || typeof args.destinationReserved !== 'object'
    || Array.isArray(args.destinationReserved)) {
    return fail('محجوز الوجهة غير معلن — أعلن {} إن\nلم يوجد حجز؛ حذف الحقل لا يتجاوز فحص\nالمحجوز');
  }
  if (args.from.owner !== args.to.owner) {
    return fail('نقل بين مالكين ليس داخليًا — يلزم بيع/اتفاق\nمدفوع، ومخزن الشخصية لا يسحبه الملك');
  }
  if (!networkDeclares(args.networkKeys, args.from.key)
    || !networkDeclares(args.networkKeys, args.to.key)) {
    return fail('شبكة المالك غير معلنة أو أحد طرفي النقل\nخارجها — أعلن مفاتيح منشآتك؛ حذف الحقل لا\nيتجاوز الفحص');
  }
  const sourceCheck = validateStockMap(args.from.stock, 'مخزون المصدر');
  if (!sourceCheck.ok) return fail(sourceCheck.errorsAr.join('؛ '));
  if (!Number.isInteger(args.qty) || args.qty <= 0) {
    return fail(`كمية نقل غير صالحة (${String(args.qty)}) —\nوحدات كاملة موجبة فقط`);
  }
  const calc = calculateCapacity({
    capacity: capacityOfFacility(args.to),
    current: args.to.stock,
    reserved: args.destinationReserved,
    incoming: { good: args.good, qty: args.qty },
    facilityAr: args.to.kind === 'warehouse' ? 'المخزن' : 'المحل',
  });
  if (!calc.ok) return fail(calc.reasonAr);
  const qty = Math.min(calc.qtyAllowed, Math.floor(args.from.stock[args.good] ?? 0));
  if (qty <= 0) return fail(calc.reasonAr || 'المصدر لا يملك الكمية أو الوجهة ممتلئة');
  return {
    ok: true, qty, mode: 'internal',
    reasonAr: qty < Math.floor(args.qty)
      ? `نقل داخلي جزئي ${qty} من ${Math.floor(args.qty)} لمالك واحد\n— بلا صفقة ولا إيصال`
      : 'نقل داخلي لمالك واحد — بلا صفقة ولا\nإيصال ولا حجم بورصة',
  };
}

/**
 * Cross-owner sale as ONE confirmed deal: destination capacity is
 * reserved first, the (possibly partial) sale executes paying only
 * the accepted quantity, the reservation confirms, and the deal id
 * can never execute twice. A failed sale releases its reservation
 * and does not burn the deal id.
 */
export function executeConfirmedCrossOwnerSale(
  ledger: CapacityLedger,
  args: Parameters<typeof executeCrossOwnerStorageSale>[0]
): ReturnType<typeof executeCrossOwnerStorageSale> {
  if (!ledger || !args || typeof args !== 'object'
    || typeof args.receiptId !== 'string' || !args.receiptId
    || !isValidStorageFacility(args.seller) || !isValidStorageFacility(args.buyer)) {
    return {
      ok: false, reasonAr: 'صفقة بلا معرف/بائع/مشتري صالح — مرفوضة والمخزون لم يتحرك',
      totalSilver: 0, unitSilver: 0, qtyRequested: 0, qtyAccepted: 0, partial: false,
      sellerStock: {}, buyerStock: {}, receipt: null, instant: null,
    };
  }
  if (ledger.hasConfirmedDeal(args.receiptId)) {
    return {
      ok: false, reasonAr: `صفقة مؤكدة من قبل: ${args.receiptId} — لا تنفيذ\nثانٍ ولا بيع مزدوج`,
      totalSilver: 0, unitSilver: 0, qtyRequested: 0, qtyAccepted: 0, partial: false,
      sellerStock: { ...args.seller.stock }, buyerStock: { ...args.buyer.stock },
      receipt: null, instant: null,
    };
  }
  // Reserve what the destination can truly take (partial-aware);
  // the sale itself re-checks destination/network/cash.
  const reservedBefore = ledger.reservedFor(args.buyer.key);
  const calc = calculateCapacity({
    capacity: capacityOfFacility(args.buyer),
    current: args.buyer.stock,
    reserved: reservedBefore,
    incoming: { good: args.good, qty: Number.isFinite(args.qty) ? Math.max(0, Math.floor(args.qty)) : 0 },
  });
  const reservationId = `deal:${args.receiptId}`;
  let reserved = false;
  if (calc.ok && calc.qtyAllowed > 0 && args.seller.owner !== args.buyer.owner) {
    const r = ledger.reserve({
      id: reservationId, facility: args.buyer, good: args.good,
      qty: calc.qtyAllowed, actorOwner: args.buyer.owner,
      networkKeys: args.buyerNetworkKeys,
    });
    reserved = r.ok;
  }
  const sale = executeCrossOwnerStorageSale({
    ...args,
    // Reserved by OTHERS before this deal; this deal's own
    // reservation is its shelf claim, not an extra deduction.
    buyerReserved: reservedBefore,
  });
  if (reserved) {
    if (sale.ok) ledger.confirm(reservationId);
    else ledger.release(reservationId);
  }
  if (sale.ok) ledger.markDealConfirmed(args.receiptId);
  return sale;
}
