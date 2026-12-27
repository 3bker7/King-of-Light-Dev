// V3.2730: materialLedger movement compaction bound.
// Instinct live V3.2727: materialLedger +7,423 chars/64.7s idle,
// movements 1,313 items / 470,236 chars, save 669,440 bytes.
// Movements are diff proof only; declared compaction restates opening
// positions. The bound must trigger even when positions are unchanged,
// must not re-compact every tick when live positions exceed the cap,
// and must preserve batch identity/source/quality, runs and counters.
import { readFileSync } from 'node:fs';
import { reconcileMaterialLedger } from '../src/game/inventoryAuthority';
import { auditLedger, type ProductionLedger } from '../src/game/productionLedger';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const batch = (id: string, resource: string, quantity: number) => ({
  id, resource, quantity, remaining: quantity,
  ownerId: 'king', locationId: 'warehouse', custodyId: 'warehouse',
  qualityPermille: 876, createdTick: 42, parentBatchIds: [] as string[],
  origin: 'opening_stock' as const, sourceAr: 'مصدر محفوظ',
});

function bloatedLedger(movementCount: number): ProductionLedger {
  const movements: ProductionLedger['movements'] = [
    {
      id: 'movement-1', idempotencyKey: 'opening:wood', kind: 'opening',
      batchId: 'auth-wood', quantity: 10, resource: 'wood',
      fromLocation: null, toLocation: 'warehouse',
      ownerBefore: null, ownerAfter: 'king',
      custodyBefore: null, custodyAfter: 'warehouse',
      tick: 42, referenceId: 'opening:wood',
    },
    {
      id: 'movement-2', idempotencyKey: 'opening:stone', kind: 'opening',
      batchId: 'auth-stone', quantity: 5, resource: 'stone',
      fromLocation: null, toLocation: 'warehouse',
      ownerBefore: null, ownerAfter: 'king',
      custodyBefore: null, custodyAfter: 'warehouse',
      tick: 42, referenceId: 'opening:stone',
    },
  ];
  for (let i = movements.length; i < movementCount; i++) {
    movements.push({
      id: `movement-${i + 1}`, idempotencyKey: `authority:movement-${i + 1}`,
      kind: 'transfer', batchId: 'auth-wood', quantity: 0, resource: 'wood',
      fromLocation: 'warehouse', toLocation: 'warehouse',
      ownerBefore: 'king', ownerAfter: 'king',
      custodyBefore: 'warehouse', custodyAfter: 'warehouse',
      tick: 42 + i, referenceId: 'authority:warehouse|king|warehouse|wood',
    });
  }
  return {
    batches: {
      'auth-wood': batch('auth-wood', 'wood', 10),
      'auth-stone': batch('auth-stone', 'stone', 5),
    },
    movements,
    movementKeys: Object.fromEntries(movements.map((m) => [m.idempotencyKey, true])),
    runs: {
      'run-kept': {
        id: 'run-kept', recipeId: 'mill_wheat', tick: 40,
        consumedBatchIds: [], outputBatchIds: ['auth-wood'],
      },
    } as ProductionLedger['runs'],
    reservations: {},
    nextBatchNumber: 777,
    nextMovementNumber: 9999,
  };
}

const state = {
  cubes: [],
  warehouse: { wood: 10, stone: 5 },
  chains: { stores: {}, jobs: [] },
} as never;

// 1) Unchanged positions above the cap still compact (the live defect:
//    unchanged returned the 1,313-movement ledger forever).
const bloated = bloatedLedger(1313);
check('fixture ledger audits clean', auditLedger(bloated).ok,
  auditLedger(bloated).problems.join(';'));
const compacted = reconcileMaterialLedger(state, bloated, 5000);
check('unchanged bloated ledger compacts to opening positions',
  compacted.movements.length === 2,
  `movements=${compacted.movements.length}`);
check('compacted ledger audits clean', auditLedger(compacted).ok,
  auditLedger(compacted).problems.join(';'));
check('batch identity/source/quality/createdTick preserved',
  compacted.batches['auth-wood']?.sourceAr === 'مصدر محفوظ'
  && compacted.batches['auth-wood']?.qualityPermille === 876
  && compacted.batches['auth-wood']?.createdTick === 42
  && compacted.batches['auth-wood']?.remaining === 10
  && compacted.batches['auth-stone']?.remaining === 5);
check('runs and counters never rewind on compaction',
  !!compacted.runs['run-kept']
  && compacted.nextBatchNumber >= 777
  && compacted.nextMovementNumber >= 9999,
  `nextBatch=${compacted.nextBatchNumber} nextMovement=${compacted.nextMovementNumber}`);
check('movementKeys retain historical external keys (V3.2743)',
  compacted.movementKeys['opening:wood'] === true
  && compacted.movementKeys['opening:stone'] === true
  && Object.keys(compacted.movementKeys).length
    === compacted.movements.length + 2);
check('compacted save span collapses',
  JSON.stringify(compacted).length < JSON.stringify(bloated).length / 20,
  `${JSON.stringify(bloated).length} -> ${JSON.stringify(compacted).length}`);

// 2) Idempotent after compaction: same reference back, no churn.
const again = reconcileMaterialLedger(state, compacted, 5001);
check('post-compaction reconcile is idempotent reference', again === compacted);

// 3) Live positions above the cap: opening restatement itself exceeds
//    the cap, so unchanged must NOT re-compact every tick.
const manyWarehouse: Record<string, number> = {};
const manyBatches: ProductionLedger['batches'] = {};
const manyMovements: ProductionLedger['movements'] = [];
for (let i = 0; i < 350; i++) {
  const resource = `res${i}`;
  manyWarehouse[resource] = 1;
  manyBatches[`auth-${i}`] = batch(`auth-${i}`, resource, 1);
  manyMovements.push({
    id: `movement-${i + 1}`, idempotencyKey: `opening:${resource}`,
    kind: 'opening', batchId: `auth-${i}`, quantity: 1, resource,
    fromLocation: null, toLocation: 'warehouse',
    ownerBefore: null, ownerAfter: 'king',
    custodyBefore: null, custodyAfter: 'warehouse',
    tick: 42, referenceId: `opening:${resource}`,
  });
}
const manyLedger: ProductionLedger = {
  batches: manyBatches, movements: manyMovements,
  movementKeys: Object.fromEntries(manyMovements.map((m) => [m.idempotencyKey, true])),
  runs: {}, reservations: {}, nextBatchNumber: 777, nextMovementNumber: 9999,
};
const manyState = {
  cubes: [], warehouse: manyWarehouse, chains: { stores: {}, jobs: [] },
} as never;
check('many-position fixture audits clean', auditLedger(manyLedger).ok,
  auditLedger(manyLedger).problems.join(';'));
check('positions above cap do not re-compact when unchanged',
  reconcileMaterialLedger(manyState, manyLedger, 5002) === manyLedger);

// 4) Changed positions above the cap compact and stay exact.
const changed = reconcileMaterialLedger(
  { cubes: [], warehouse: { wood: 12, stone: 5 }, chains: { stores: {}, jobs: [] } } as never,
  bloatedLedger(400), 5003);
check('changed bloated ledger compacts exact',
  changed.movements.length === 2
  && changed.batches['auth-wood']?.remaining === 12
  && auditLedger(changed).ok,
  `movements=${changed.movements.length} ${auditLedger(changed).problems.join(';')}`);

// 5) Legacy batch-N id survives compaction without counter reuse:
//    audit must stay clean and the next reconcile must be idempotent.
const legacy = bloatedLedger(400);
legacy.batches['batch-5'] = { ...legacy.batches['auth-wood'], id: 'batch-5' };
delete legacy.batches['auth-wood'];
legacy.movements[0].batchId = 'batch-5';
const legacyCompacted = reconcileMaterialLedger(state, legacy, 5004);
check('legacy batch-N compaction audits clean, no re-compact churn',
  legacyCompacted.batches['batch-5']?.remaining === 10
  && auditLedger(legacyCompacted).ok
  && reconcileMaterialLedger(state, legacyCompacted, 5005) === legacyCompacted,
  auditLedger(legacyCompacted).problems.join(';'));

// 6) Reservations rebuild exact through compaction (transport hold).
const transitBatch = {
  id: 'auth-transit', resource: 'wood', quantity: 3, remaining: 3,
  ownerId: 'king', locationId: 'in-transit:warehouse',
  custodyId: 'citizen:7', qualityPermille: 900, createdTick: 43,
  parentBatchIds: [] as string[], origin: 'opening_stock' as const,
  sourceAr: 'المخزن المركزي',
};
const held = bloatedLedger(400);
held.batches['auth-transit'] = transitBatch;
held.movements.push({
  id: 'movement-9998', idempotencyKey: 'opening:transit',
  kind: 'opening', batchId: 'auth-transit', quantity: 3, resource: 'wood',
  fromLocation: null, toLocation: 'in-transit:warehouse',
  ownerBefore: null, ownerAfter: 'king',
  custodyBefore: null, custodyAfter: 'citizen:7',
  tick: 43, referenceId: 'opening:transit',
});
held.movementKeys['opening:transit'] = true;
held.reservations = {
  'authority-res:transport-job:9': {
    id: 'authority-res:transport-job:9', batchId: 'auth-transit',
    quantity: 3, ownerId: 'king', custodyId: 'citizen:7',
    tick: 44, referenceId: 'transport-job:9',
  },
};
const heldState = {
  cubes: [{ id: 1, privateOwnerId: null, themeId: 'farm', secondThemeId: null }],
  warehouse: { wood: 10, stone: 5 },
  chains: {
    stores: {},
    jobs: [{
      id: 9, resource: 'wood', amount: 3, fromCubeId: 1,
      toKey: 'warehouse', fromKey: 'warehouse', carrierCitizenId: 7,
    }],
  },
} as never;
const heldCompacted = reconcileMaterialLedger(heldState, held, 5006);
check('reservation survives compaction exact',
  heldCompacted.reservations['authority-res:transport-job:9']?.quantity === 3
  && heldCompacted.batches['auth-transit']?.remaining === 3
  && auditLedger(heldCompacted).ok,
  auditLedger(heldCompacted).problems.join(';'));

// 7) Floor headroom: positions above the cap get +128 movements of
//    headroom, so one changed tick after a restatement does not
//    re-compact every tick in a large kingdom.
const manyChangedWarehouse = { ...manyWarehouse, res0: 2 };
const manyChanged = reconcileMaterialLedger(
  { cubes: [], warehouse: manyChangedWarehouse, chains: { stores: {}, jobs: [] } } as never,
  manyLedger, 5007);
const manyChanged2 = reconcileMaterialLedger(
  { cubes: [], warehouse: { ...manyChangedWarehouse, res1: 2 }, chains: { stores: {}, jobs: [] } } as never,
  manyChanged, 5008);
check('positions above cap keep +128 headroom before re-compacting',
  manyChanged.movements.length === 351
  && manyChanged2.movements.length === 352
  && manyChanged2.batches['auth-0']?.remaining === 2
  && manyChanged2.batches['auth-1']?.remaining === 2
  && auditLedger(manyChanged2).ok,
  `movements=${manyChanged.movements.length}->${manyChanged2.movements.length}`);

// 8) Source pins: bound + version.
const authoritySrc = readFileSync(
  new URL('../src/game/inventoryAuthority.ts', import.meta.url), 'utf8');
const guardSrc = readFileSync(
  new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
check('movement cap is 300', /const MOVEMENT_CAP = 300;/.test(authoritySrc));
check('version V3.2744', guardSrc.includes("GAME_VERSION = 'V3.2744'"));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
