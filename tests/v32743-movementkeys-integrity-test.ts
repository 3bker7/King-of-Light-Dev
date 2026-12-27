// V3.2743 — Movement Keys Integrity: compaction must retain every
// historical external idempotency key; replay after compaction is
// rejected DUPLICATE_MOVEMENT with zero mutation. authority:* keys
// are regenerable from the preserved counter and may drop.
import { readFileSync } from 'node:fs';
import { reconcileMaterialLedger } from '../src/game/inventoryAuthority';
import {
  auditLedger, transferBatch, type ProductionLedger,
} from '../src/game/productionLedger';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log(`PASS ${n}`); }
  else { fail++; console.log(`FAIL ${n} ${d}`); }
};
ok('version shape', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
ok('guard in curated list', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32743-movementkeys-integrity-test.ts'"));

const batch = (id: string, resource: string, quantity: number) => ({
  id, resource, quantity, remaining: quantity,
  ownerId: 'king', locationId: 'warehouse', custodyId: 'warehouse',
  qualityPermille: 900, createdTick: 42, parentBatchIds: [] as string[],
  origin: 'opening_stock' as const, sourceAr: 'مصدر',
});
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
    id: 'movement-2', idempotencyKey: 'ext-transfer-1', kind: 'transfer',
    batchId: 'auth-wood', quantity: 0, resource: 'wood',
    fromLocation: 'warehouse', toLocation: 'warehouse',
    ownerBefore: 'king', ownerAfter: 'king',
    custodyBefore: 'warehouse', custodyAfter: 'warehouse',
    tick: 43, referenceId: 'ext-transfer-1',
  },
];
for (let i = movements.length; i < 400; i++) {
  movements.push({
    id: `movement-${i + 1}`, idempotencyKey: `authority:movement-${i + 1}`,
    kind: 'transfer', batchId: 'auth-wood', quantity: 0, resource: 'wood',
    fromLocation: 'warehouse', toLocation: 'warehouse',
    ownerBefore: 'king', ownerAfter: 'king',
    custodyBefore: 'warehouse', custodyAfter: 'warehouse',
    tick: 42 + i, referenceId: 'authority:warehouse|king|warehouse|wood',
  });
}
const bloated: ProductionLedger = {
  batches: { 'auth-wood': batch('auth-wood', 'wood', 10) },
  movements,
  movementKeys: Object.fromEntries(movements.map((m) => [m.idempotencyKey, true])),
  runs: {},
  reservations: {},
  nextBatchNumber: 777,
  nextMovementNumber: 9999,
};
const state = {
  cubes: [], warehouse: { wood: 10 }, chains: { stores: {}, jobs: [] },
} as never;

ok('fixture audits clean', auditLedger(bloated).ok,
  auditLedger(bloated).problems.join(';'));
const compacted = reconcileMaterialLedger(state, bloated, 5000);
ok('compaction happened', compacted.movements.length < 10,
  `movements=${compacted.movements.length}`);
ok('MOVEMENT_KEY_EXTERNAL_RETAINED ext-transfer-1',
  compacted.movementKeys['ext-transfer-1'] === true);
ok('MOVEMENT_KEY_EXTERNAL_RETAINED opening:wood',
  compacted.movementKeys['opening:wood'] === true);
ok('authority filler keys dropped (regenerable)',
  compacted.movementKeys['authority:movement-400'] === undefined);
ok('compacted ledger audits clean with historical keys',
  auditLedger(compacted).ok, auditLedger(compacted).problems.join(';'));
ok('runs/counters preserved',
  compacted.nextBatchNumber >= 777 && compacted.nextMovementNumber >= 9999);

// Replay of the old external key must be rejected, zero mutation.
const before = JSON.stringify(compacted);
const replay: any = transferBatch(compacted, {
  sourceBatchId: 'auth-wood', quantity: 1, toLocationId: 'warehouse',
  toCustodyId: 'warehouse', tick: 6000,
  idempotencyKey: 'ext-transfer-1', referenceId: 'ext-transfer-1',
  actorOwnerId: 'king', actorCustodyId: 'warehouse',
});
ok('MOVEMENT_KEY_REPLAY_REJECTED DUPLICATE_MOVEMENT',
  replay.ok === false && replay.error?.code === 'DUPLICATE_MOVEMENT',
  JSON.stringify(replay).slice(0, 160));
ok('NO_ECONOMY_OR_STOCK_MUTATION_FROM_REPLAY',
  JSON.stringify(compacted) === before);

// Audit still rejects corrupt registries.
const corrupt: any = JSON.parse(before);
corrupt.movementKeys[''] = true;
ok('audit rejects empty historical key', !auditLedger(corrupt).ok);
const corrupt2: any = JSON.parse(before);
corrupt2.movementKeys['ext-transfer-1'] = false;
ok('audit rejects non-true key value', !auditLedger(corrupt2).ok);

// 60-tick sim sound.
const T = Date.UTC(2026, 11, 27, 12);
let s: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 tick sim alive', s.citizens.length > 0 && Number.isFinite(s.gold));

console.log(fail ? `${fail} FAIL (${pass} pass)` : `movementkeys ok ${pass}/${pass}`);
if (fail) process.exit(1);
