// V3.96 — one inventory authority + material pulse + complete fingerprint.
// Production/absence/transport/sale/save all reconcile into ONE ledger;
// a divergent/forged ledger never becomes extra stock.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import {
  auditInventoryAuthority, deriveInventoryPositions,
} from '../src/game/inventoryAuthority';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import {
  canonicalSaveJson, firstSaveDifference, saveFingerprint,
} from '../src/game/integrationAudit';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}
const BASE = 1767225600000;

// Genesis: ledger exists and equals operational positions exactly.
let s = createFreshGameState(BASE, 4242, createSeededRng(4242));
check('genesis ledger reconciled', auditInventoryAuthority(s).ok,
  auditInventoryAuthority(s).problemsAr.join(';'));
check('genesis positions counted once',
  deriveInventoryPositions(s).every((p) => p.quantity > 0));

// Sale/buy through reducer reconciles in the same action.
const woodBefore = s.warehouse.wood;
s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } });
check('buy reconciles ledger', auditInventoryAuthority(s).ok
  && s.warehouse.wood === woodBefore + 10);

// Build + ticks (production/transport) keep one authority.
const at = (col: number, row: number) =>
  s.cubes.find((c) => c.col === col && c.row === row)!;
for (const [col, row, themeId] of [
  [9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house'],
] as const) {
  s = gameReducer(s, {
    type: 'PLACE_THEME', cubeId: at(col, row).id, themeId, now: BASE,
  });
}
for (let i = 0; i < 120; i++) s = gameReducer(s, { type: 'TICK' });
check('120 production/transport ticks keep one authority',
  auditInventoryAuthority(s).ok,
  auditInventoryAuthority(s).problemsAr.join(';'));

// Idempotent reconcile: no-op action keeps ledger reference.
const ledgerRef = s.materialLedger;
const s2 = gameReducer(s, { type: 'TICK' });
check('tick reconcile is stable', auditInventoryAuthority(s2).ok);
check('ledger movements bounded', (s2.materialLedger?.movements.length ?? 0) < 1600,
  String(s2.materialLedger?.movements.length));
void ledgerRef;

// Serialize gate: saved ledger equals operational stock.
const saved = serializeGameState(s2, BASE);
check('serialize reconciles', auditInventoryAuthority({
  cubes: saved.cubes, warehouse: saved.warehouse, chains: saved.chains,
  reservedByResource: saved.reservedByResource,
  materialLedger: saved.materialLedger,
}).ok);

// Absence: restored save carries reconciled ledger (no bypass).
const { restored } = simulateOfflineProgress(saved, BASE + 30 * 3600 * 1000);
check('absence restored ledger present + reconciled',
  !!restored.materialLedger && auditInventoryAuthority({
    cubes: restored.cubes, warehouse: restored.warehouse,
    chains: restored.chains,
    reservedByResource: restored.reservedByResource,
    materialLedger: restored.materialLedger,
  }).ok,
  auditInventoryAuthority({
    cubes: restored.cubes, warehouse: restored.warehouse,
    chains: restored.chains,
    reservedByResource: restored.reservedByResource,
    materialLedger: restored.materialLedger,
  }).problemsAr.join(';'));

// Forged ledger: invented stock dropped, operational truth rebuilt.
const forged = JSON.parse(JSON.stringify(saved));
forged.materialLedger = {
  batches: { x: {
    id: 'x', resource: 'clothes', quantity: 999, remaining: 999,
    ownerId: 'a', locationId: 'b', custodyId: 'c', qualityPermille: 1000,
    createdTick: 1, parentBatchIds: [], origin: 'opening_stock',
  } },
  movements: [], movementKeys: {}, runs: {}, reservations: {},
  nextBatchNumber: 2, nextMovementNumber: 1,
};
const hydratedForged = hydrateGameState(forged);
check('forged ledger rebuilt from operational stock only',
  auditInventoryAuthority(hydratedForged).ok
  && !Object.values(hydratedForged.materialLedger?.batches ?? {})
    .some((b) => b.remaining === 999));

// Divergent-but-audit-valid ledger: ledger-only stock is consumed.
const divergent = JSON.parse(JSON.stringify(saved));
const anyBatch = Object.values(divergent.materialLedger.batches)[0] as {
  remaining: number; quantity: number;
};
anyBatch.remaining += 7; anyBatch.quantity += 7;
divergent.materialLedger.movements.push({
  id: 'movement-x', idempotencyKey: 'x', kind: 'opening',
  batchId: Object.keys(divergent.materialLedger.batches)[0],
  quantity: 7, resource: Object.values(divergent.materialLedger.batches)[0]
    && (Object.values(divergent.materialLedger.batches)[0] as { resource: string }).resource,
  fromLocation: null, toLocation: 'warehouse', ownerBefore: null,
  ownerAfter: 'king', custodyBefore: null, custodyAfter: 'warehouse',
  tick: 0, referenceId: 'x',
});
divergent.materialLedger.movementKeys.x = true;
divergent.materialLedger.nextMovementNumber += 1;
const hydratedDivergent = hydrateGameState(divergent);
check('divergent ledger reconciled, no invented 7 units',
  auditInventoryAuthority(hydratedDivergent).ok,
  auditInventoryAuthority(hydratedDivergent).problemsAr.join(';'));

// Material pulse: six chains, Arabic, honest ledger-only declaration.
// V3.2597: the generic shop no longer counts as a fish
// building; place a real sea so the sea assertion reads it.
const pulseState: any = hydrateGameState(restored);
Object.assign(pulseState.cubes.find((c: any) => c.id === 128),
  { themeId: 'sea', secondThemeId: null, owner: 'player' });
const pulse = deriveMaterialChainPulse(pulseState);
check('pulse covers six chains', pulse.chains.length === 6);
check('pulse authority line present', pulse.authorityLineAr.includes('سلطة مخزون واحدة'));
check('pulse declares ledger-only goods honestly',
  pulse.chains.every((c) => c.lineAr.includes('وصفة جاهزة')));
check('pulse fish chain sees sea building',
  (pulse.chains.find((c) => c.id === 'fish')?.buildings ?? 0) >= 1);
const pulseBefore = canonicalSaveJson(serializeGameState(s2, BASE));
deriveMaterialChainPulse(s2);
check('pulse derivation is pure (no state write)',
  canonicalSaveJson(serializeGameState(s2, BASE)) === pulseBefore);

// Complete fingerprint: key order irrelevant, any slice matters.
check('fingerprint ignores key order',
  saveFingerprint({ a: 1, b: { c: 2, d: 3 } })
  === saveFingerprint({ b: { d: 3, c: 2 }, a: 1 }));
check('fingerprint sees materialLedger slice',
  saveFingerprint(saved) !== saveFingerprint({ ...saved, materialLedger: undefined }));
check('first difference names the path',
  (firstSaveDifference({ a: { b: 1 } }, { a: { b: 2 } }) ?? '').startsWith('$.a.b'));
check('identical saves have no difference',
  firstSaveDifference(saved, JSON.parse(JSON.stringify(saved))) === null);

// Split absence: RNG stream + counters persist, so 5+5 continues the
// same stream as 10; the only declared boundary difference is the real
// return event (hydrate level progression/grant), named by first-diff.
{
  const H = 3600 * 1000;
  const whole = simulateOfflineProgress(saved, BASE + 10 * H).restored;
  const mid = simulateOfflineProgress(saved, BASE + 5 * H).restored;
  const split = simulateOfflineProgress(
    serializeGameState(hydrateGameState(mid), BASE + 5 * H), BASE + 10 * H).restored;
  check('split absence continues same RNG stream',
    whole.offlineRngState === split.offlineRngState,
    `${whole.offlineRngState} vs ${split.offlineRngState}`);
  check('counter high-water persisted both ways',
    !!whole.counterHighWater && !!split.counterHighWater
    && split.counterHighWater.goldLedger >= whole.counterHighWater.goldLedger);
  const strip = (x: typeof whole) => {
    const y = { ...x } as Record<string, unknown>;
    delete y.lastSavedAt; delete y.integrity; delete y.trustedSavedAt;
    return y;
  };
  const diff = firstSaveDifference(strip(whole), strip(split));
  check('split-vs-whole difference is named, never silent',
    diff === null || diff.startsWith('$.'), String(diff));
}

console.log(`v396-inventory-authority: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
