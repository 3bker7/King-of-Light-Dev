/**
 * V3.96 — one inventory authority.
 *
 * The operational stock surfaces (central warehouse, per-building chain
 * stores, goods riding a transport job, market escrow) are VIEWS of one
 * position set. `materialLedger` is the canonical batch record of that
 * same position set: every reducer action, fresh genesis, hydrate,
 * serialize and absence restore reconciles it, so production, absence,
 * transport, sale and save can never leave a second divergent stock.
 * A ledger batch with no operational position is not stock — reconcile
 * consumes it (declared), it never resurrects goods. Forged/corrupt
 * ledgers fail audit and are rebuilt from operational positions only.
 *
 * Movements are the diff proof between reconciliations (produce /
 * consume / opening), bounded by declared compaction: past the cap the
 * ledger restates opening positions, preserving batch identity/source.
 */
import {
  auditLedger, createProductionLedger,
  type Batch, type BatchMovement, type ProductionLedger,
} from './productionLedger';
import type {
  ChainState, Cube, ResourceKey, TradedResourceKey, Warehouse,
} from './types';
import {
  batchesCountAr, positionsCountAr, reservationsCountAr,
} from './countNounAr';

export interface InventoryPosition {
  resource: string;
  quantity: number;
  ownerId: string;
  locationId: string;
  custodyId: string;
  sourceAr: string;
  /** Reservation reference (transport job / market escrow), if held. */
  reservationRef?: string;
}

export interface InventoryStateLike {
  cubes: readonly Cube[];
  warehouse: Warehouse;
  chains: ChainState;
  reservedByResource?: Partial<Record<TradedResourceKey, number>>;
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const qty = (n: unknown): number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0 ? round6(n) : 0;

export const positionKey = (p: Pick<InventoryPosition,
  'resource' | 'ownerId' | 'locationId' | 'custodyId'>): string =>
  `${p.locationId}|${p.ownerId}|${p.custodyId}|${p.resource}`;

function ownerOfCube(cube: Cube | undefined): string {
  return cube && typeof cube.privateOwnerId === 'number'
    ? `citizen:${cube.privateOwnerId}` : 'king';
}

function themeOfSlot(cube: Cube | undefined, slot: string): string {
  if (!cube) return 'مبنى غير معروف';
  const theme = slot === 'second' ? cube.secondThemeId : cube.themeId;
  return theme ?? 'أرض';
}

/** Every physical unit in the kingdom, exactly once. */
export function deriveInventoryPositions(
  state: InventoryStateLike,
): InventoryPosition[] {
  const cubeById = new Map(state.cubes.map((c) => [c.id, c]));
  const out: InventoryPosition[] = [];
  const push = (p: InventoryPosition) => { if (p.quantity > 0) out.push(p); };

  for (const [resource, amount] of Object.entries(state.warehouse)) {
    push({
      resource, quantity: qty(amount), ownerId: 'king',
      locationId: 'warehouse', custodyId: 'warehouse',
      sourceAr: 'المخزن المركزي',
    });
  }
  for (const [slotKey, store] of Object.entries(state.chains?.stores ?? {})) {
    const [cubeIdRaw, slot = 'main'] = slotKey.split(':');
    const cube = cubeById.get(Number(cubeIdRaw));
    for (const [resource, amount] of Object.entries(store ?? {})) {
      push({
        resource, quantity: qty(amount), ownerId: ownerOfCube(cube),
        locationId: `store:${slotKey}`, custodyId: `store:${slotKey}`,
        sourceAr: themeOfSlot(cube, slot),
      });
    }
  }
  for (const job of state.chains?.jobs ?? []) {
    const fromCube = cubeById.get(job.fromCubeId);
    const dest = job.toKey === 'warehouse' ? 'warehouse' : `store:${job.toKey}`;
    push({
      resource: job.resource, quantity: qty(job.amount),
      // Ownership settles at delivery; until then the sender owns it.
      ownerId: job.fromKey === 'warehouse' ? 'king' : ownerOfCube(fromCube),
      locationId: `in-transit:${dest}`,
      custodyId: typeof job.carrierCitizenId === 'number'
        ? `citizen:${job.carrierCitizenId}` : 'carrier-waiting',
      sourceAr: job.fromKey === 'warehouse'
        ? 'المخزن المركزي' : themeOfSlot(fromCube, job.fromKey.split(':')[1] ?? 'main'),
      reservationRef: `transport-job:${job.id}`,
    });
  }
  for (const [resource, amount] of Object.entries(state.reservedByResource ?? {})) {
    push({
      resource, quantity: qty(amount), ownerId: 'king',
      locationId: 'market-escrow', custodyId: 'market',
      sourceAr: 'ضمان السوق', reservationRef: `market-escrow:${resource}`,
    });
  }
  // Merge identical positions (two jobs same carrier/dest/good stay one
  // batch; their reservation refs join, never double-count).
  const merged = new Map<string, InventoryPosition>();
  for (const p of out) {
    const key = positionKey(p);
    const prev = merged.get(key);
    if (!prev) { merged.set(key, { ...p }); continue; }
    prev.quantity = round6(prev.quantity + p.quantity);
    if (p.reservationRef) {
      prev.reservationRef = prev.reservationRef
        ? `${prev.reservationRef}+${p.reservationRef}` : p.reservationRef;
    }
  }
  return [...merged.values()].sort((a, b) =>
    positionKey(a).localeCompare(positionKey(b)));
}

// V3.2728: 300, not 1500. Live V3.2727 measured 1,313 movements /
// 470,236 chars growing ~7.4k chars/min idle inside a 669,440-byte
// save; movements are diff proof only, so the declared compaction
// restates opening positions far earlier. The effective threshold is
// max(cap, live positions + 128): a kingdom whose opening restatement
// itself exceeds the cap still gets 128 movements of headroom, so it
// never re-compacts every changed tick.
const MOVEMENT_CAP = 300;

function batchIdFor(key: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `auth-${hash.toString(16).padStart(8, '0')}`;
}

function ledgerPositions(ledger: ProductionLedger): Map<string, Batch> {
  const map = new Map<string, Batch>();
  for (const b of Object.values(ledger.batches)) {
    if (b.remaining > 0) map.set(positionKey(b), b);
  }
  return map;
}

/**
 * Reconcile the canonical ledger to the operational positions.
 * Idempotent: same positions -> same ledger reference back.
 */
export function reconcileMaterialLedger(
  state: InventoryStateLike,
  previous: ProductionLedger | undefined,
  tick: number,
): ProductionLedger {
  const positions = deriveInventoryPositions(state);
  const prevValid = previous && auditLedger(previous).ok ? previous : undefined;
  const prevByKey = prevValid ? ledgerPositions(prevValid) : new Map<string, Batch>();
  const wanted = new Map(positions.map((p) => [positionKey(p), p]));

  const movementThreshold = Math.max(MOVEMENT_CAP, positions.length + 128);
  const unchanged = prevValid
    && prevValid.movements.length <= movementThreshold
    && prevByKey.size === wanted.size
    && [...wanted].every(([key, p]) => {
      const b = prevByKey.get(key);
      return b && Math.abs(b.remaining - p.quantity) < 1e-9;
    })
    && Object.keys(prevValid.reservations ?? {}).length
      === positions.filter((p) => p.reservationRef).length;
  if (unchanged) return prevValid;

  const compact = !prevValid
    || prevValid.movements.length > movementThreshold;
  const ledger: ProductionLedger = compact
    ? {
        ...createProductionLedger(),
        // Compaction restates positions; it must not rewind identity:
        // runs are the duplicate-production registry and the counters
        // keep movement/batch ids unique across the restatement.
        ...(prevValid ? {
          // V3.2743: historical external idempotency keys survive
          // compaction; dropping them re-opened replay of an old
          // transfer/sale/merge key. authority:* keys are
          // regenerable from the preserved counter and may drop.
          movementKeys: Object.fromEntries(
            Object.keys(prevValid.movementKeys)
              .filter((k) => !k.startsWith('authority:'))
              .map((k) => [k, true as const])),
          runs: Object.fromEntries(Object.entries(prevValid.runs)
            .map(([id, r]) => [id, {
              ...r,
              consumedBatchIds: [...r.consumedBatchIds],
              outputBatchIds: [...r.outputBatchIds],
              qualityFactors: r.qualityFactors
                ? { ...r.qualityFactors } : r.qualityFactors,
            }])),
          nextBatchNumber: prevValid.nextBatchNumber,
          nextMovementNumber: prevValid.nextMovementNumber,
        } : {}),
      }
    : {
        batches: Object.fromEntries(Object.entries(prevValid.batches)
          .map(([id, b]) => [id, { ...b, parentBatchIds: [...b.parentBatchIds] }])),
        movements: prevValid.movements.map((m) => ({ ...m })),
        movementKeys: { ...prevValid.movementKeys },
        runs: prevValid.runs,
        reservations: {},
        nextBatchNumber: prevValid.nextBatchNumber,
        nextMovementNumber: prevValid.nextMovementNumber,
      };

  const addMovement = (m: Omit<BatchMovement, 'id' | 'idempotencyKey'>) => {
    const id = `movement-${ledger.nextMovementNumber++}`;
    const key = `authority:${id}`;
    ledger.movementKeys[key] = true;
    ledger.movements.push({ ...m, id, idempotencyKey: key });
  };

  if (compact) {
    // Restate opening positions; identity/source survive from before.
    for (const p of positions) {
      const key = positionKey(p);
      const old = prevByKey.get(key);
      const id = old?.id ?? batchIdFor(key);
      ledger.batches[id] = {
        id, resource: p.resource, quantity: p.quantity, remaining: p.quantity,
        ownerId: p.ownerId, locationId: p.locationId, custodyId: p.custodyId,
        qualityPermille: old?.qualityPermille ?? 1000,
        createdTick: old?.createdTick ?? tick,
        parentBatchIds: (old?.parentBatchIds ?? [])
          .filter((pid) => prevByKey.size > 0
            && [...prevByKey.values()].some((b) => b.id === pid && wanted.has(positionKey(b)))),
        origin: 'opening_stock',
        sourceAr: old?.sourceAr ?? p.sourceAr,
      };
      addMovement({
        kind: 'opening', batchId: id, quantity: p.quantity, resource: p.resource,
        fromLocation: null, toLocation: p.locationId,
        ownerBefore: null, ownerAfter: p.ownerId,
        custodyBefore: null, custodyAfter: p.custodyId,
        tick, referenceId: `authority-opening:${key}`,
      });
    }
  } else {
    for (const [key, p] of wanted) {
      const old = prevByKey.get(key);
      if (!old) {
        const id = batchIdFor(key);
        const existing = ledger.batches[id];
        if (existing && existing.remaining <= 0
          && existing.resource === p.resource
          && existing.ownerId === p.ownerId
          && existing.locationId === p.locationId
          && existing.custodyId === p.custodyId) {
          existing.remaining = p.quantity;
          existing.quantity = Math.max(existing.quantity, p.quantity);
          existing.sourceAr = p.sourceAr;
        } else {
          ledger.batches[id] = {
            id, resource: p.resource, quantity: p.quantity, remaining: p.quantity,
            ownerId: p.ownerId, locationId: p.locationId, custodyId: p.custodyId,
            qualityPermille: 1000, createdTick: tick, parentBatchIds: [],
            origin: 'production', sourceAr: p.sourceAr,
          };
        }
        addMovement({
          kind: 'produce', batchId: id, quantity: p.quantity, resource: p.resource,
          fromLocation: null, toLocation: p.locationId,
          ownerBefore: null, ownerAfter: p.ownerId,
          custodyBefore: null, custodyAfter: p.custodyId,
          tick, referenceId: `authority:${key}`,
        });
      } else if (Math.abs(old.remaining - p.quantity) >= 1e-9) {
        const batch = ledger.batches[old.id];
        const delta = round6(p.quantity - old.remaining);
        batch.remaining = p.quantity;
        batch.quantity = Math.max(batch.quantity, p.quantity);
        batch.sourceAr = batch.sourceAr ?? p.sourceAr;
        addMovement({
          kind: delta > 0 ? 'produce' : 'consume', batchId: old.id,
          quantity: Math.abs(delta), resource: p.resource,
          fromLocation: delta > 0 ? null : p.locationId,
          toLocation: delta > 0 ? p.locationId : null,
          ownerBefore: delta > 0 ? null : p.ownerId,
          ownerAfter: p.ownerId,
          custodyBefore: delta > 0 ? null : p.custodyId,
          custodyAfter: p.custodyId,
          tick, referenceId: `authority:${key}`,
        });
      }
    }
    for (const [key, old] of prevByKey) {
      if (wanted.has(key)) continue;
      const batch = ledger.batches[old.id];
      batch.remaining = 0;
      addMovement({
        kind: 'consume', batchId: old.id, quantity: old.remaining,
        resource: old.resource, fromLocation: old.locationId, toLocation: null,
        ownerBefore: old.ownerId, ownerAfter: old.ownerId,
        custodyBefore: old.custodyId, custodyAfter: old.custodyId,
        tick, referenceId: `authority:${key}`,
      });
    }
  }

  // Reservations are rebuilt from live holds only (transport/escrow):
  // a released hold frees its quantity exactly once, by absence.
  ledger.reservations = {};
  for (const p of positions) {
    if (!p.reservationRef) continue;
    const batch = ledgerPositions(ledger).get(positionKey(p));
    if (!batch) continue;
    const id = `authority-res:${p.reservationRef}`;
    ledger.reservations[id] = {
      id, batchId: batch.id, quantity: p.quantity,
      ownerId: p.ownerId, custodyId: p.custodyId,
      tick, referenceId: p.reservationRef,
    };
  }
  return ledger;
}

export interface InventoryAudit {
  ok: boolean;
  positions: number;
  batches: number;
  reserved: number;
  problemsAr: string[];
}

/** One verdict: ledger positions == operational positions, audit clean. */
export function auditInventoryAuthority(
  state: InventoryStateLike & { materialLedger?: ProductionLedger },
): InventoryAudit {
  const positions = deriveInventoryPositions(state);
  const ledger = state.materialLedger;
  const problems: string[] = [];
  if (!ledger) {
    return {
      ok: positions.length === 0, positions: positions.length,
      batches: 0, reserved: 0,
      problemsAr: positions.length
        ? ['لا دفتر دفعات رغم وجود مخزون تشغيلي —\nالسلطة الواحدة غير مربوطة.'] : [],
    };
  }
  const audit = auditLedger(ledger);
  if (!audit.ok) problems.push(`دفتر الدفعات لا يجتاز تدقيق الحفظ: ${audit.problems.join('؛ ')}`);
  const byKey = ledgerPositions(ledger);
  const wanted = new Map(positions.map((p) => [positionKey(p), p]));
  for (const [key, p] of wanted) {
    const b = byKey.get(key);
    if (!b) problems.push(`موضع بلا دفعة: ${p.resource} في ${p.locationId}.`);
    else if (Math.abs(b.remaining - p.quantity) >= 1e-9) {
      problems.push(`ازدواج مخزون: ${p.resource} في ${p.locationId} تشغيليًا ${p.quantity} ودفتريًا ${b.remaining}.`);
    }
  }
  for (const [key, b] of byKey) {
    if (!wanted.has(key)) {
      problems.push(`دفعة بلا موضع تشغيلي: ${b.resource} في ${b.locationId} (\n${b.remaining}) — مخزون دفتري لا يبيع ولا\nيُستهلك.`);
    }
  }
  return {
    ok: problems.length === 0,
    positions: positions.length,
    batches: byKey.size,
    reserved: Object.keys(ledger.reservations ?? {}).length,
    problemsAr: problems,
  };
}

/** Arabic one-line authority verdict for the advisor/UI. */
export function inventoryAuthorityLineAr(
  state: InventoryStateLike & { materialLedger?: ProductionLedger },
): string {
  const a = auditInventoryAuthority(state);
  return a.ok
    ? `سلطة مخزون واحدة: ${positionsCountAr(a.positions)}.\n${batchesCountAr(a.batches)} · ${reservationsCountAr(a.reserved)}.\nلا ازدواج بالمخزون.`
    : `خلل سلطة المخزون: ${a.problemsAr[0] ?? 'غير معروف'}`;
}

export type { ResourceKey };
