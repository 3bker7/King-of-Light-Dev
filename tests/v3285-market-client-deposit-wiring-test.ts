// V3.285 client wiring for capped market ingress: deposit paths
// write marketDepositLedger + exact 5% fee + net 95% in the same
// receipted transaction. Emulator proof through the client path
// itself: tests/emulator/run-market-client-deposit.mjs (flag opened
// only inside that test bundle). Production flag stays closed,
// rules unpublished, marketOpen false.
import { readFileSync } from 'node:fs';
import {
  applyDepositToLedger, depositFee, depositGrossForNet, depositNet,
  normalizeDepositLedger,
} from '../src/net/marketDepositCap';
import {
  applyReceiptToEscrow, applyReceiptToLedger, validateMarketReceipt,
  zeroMarketEscrow, zeroMarketLedger, receiptDocId, type MarketReceipt,
} from '../src/net/marketReceipts';
import { SHARED_MARKET_INGRESS_CLOSED } from '../src/net/auditSecurity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  if (ok) { pass++; } else { fail++; console.log('FAIL', name, extra); }
};
const world = readFileSync(new URL('../src/net/worldMarket.ts', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../docs/audits/firestore-rules-release.json', import.meta.url), 'utf8'));

check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('client ingress open in production (V3.290)', SHARED_MARKET_INGRESS_CLOSED === false);
check('manifest marketOpen true under published rules, candidate unpublished (V3.351)', manifest.marketOpen === true && manifest.status === 'candidate-unpublished-visa-origin+referral' && manifest.publishedRulesSha256 !== manifest.repoRulesSha256);

// Deposit-ledger mirror: creation stamps firstSeenDay, day reset,
// gross counted, repeat past cap refused, lifetime bound held.
const d1 = applyDepositToLedger(null, 'u1', 'silver', 1000, 20000, 'r1');
check('first deposit creates ledger stamped today',
  !!d1 && d1.firstSeenDay === 20000 && d1.daySilver === 1000 && d1.totalSilver === 1000 && d1.depositCount === 1);
const d2 = d1 && applyDepositToLedger(d1, 'u1', 'stock', 100, 20000, 'r2');
check('stock deposit shares one ledger', !!d2 && d2.dayStock === 100 && d2.daySilver === 1000 && d2.depositCount === 2);
check('below minimum refused', applyDepositToLedger(null, 'u1', 'silver', 19, 20000, 'r') === null);
check('above daily cap refused', applyDepositToLedger(null, 'u1', 'silver', 7501, 20000, 'r') === null);
const full = applyDepositToLedger(null, 'u1', 'silver', 7500, 20000, 'r1');
check('repeat same-day past cap refused (no doubling)',
  !!full && applyDepositToLedger(full, 'u1', 'silver', 20, 20000, 'r2') === null);
const nextDay = full && applyDepositToLedger(full, 'u1', 'silver', 7500, 20001, 'r2');
check('next server day resets day total, keeps firstSeenDay',
  !!nextDay && nextDay.daySilver === 7500 && nextDay.totalSilver === 15000 && nextDay.firstSeenDay === 20000);
check('normalize round-trips own doc', !!d2 && normalizeDepositLedger('u1', { ...d2 })?.depositCount === 2);
check('normalize refuses foreign/corrupt doc',
  normalizeDepositLedger('u2', { ...(d2 as object) }) === null &&
  normalizeDepositLedger('u1', { ...(d2 as object), daySilver: 99999 }) === null);

// Fee/net exactness + gross-up for buy shortfall.
check('fee/net exact', depositNet(1000) === 950 && depositFee(1000) === 50 && depositNet(100) === 95);
check('gross-up covers net shortfall at minimum',
  depositGrossForNet(1) === 20 && depositNet(depositGrossForNet(950)) >= 950 &&
  depositNet(depositGrossForNet(7125)) === 7125);

// Receipt validation + wallet/escrow credit NET only.
function receipt(partial: Partial<MarketReceipt>): MarketReceipt {
  const kind = partial.kind ?? 'depositSilver';
  const actorUid = partial.actorUid ?? 'u1';
  const idempotencyKey = partial.idempotencyKey ?? 'key0000001';
  return {
    id: receiptDocId(kind, actorUid, idempotencyKey), kind, actorUid, idempotencyKey,
    resource: null, qty: 0, amountSilver: 0, listingId: null, sellerUid: null,
    unitPriceSilver: 0, totalSilver: 0, sellerGetsSilver: 0, palaceGetsSilver: 0,
    allied: false, worldDay: 20000, createdAtMs: 1000, ...partial,
  };
}
const depSilver = receipt({ amountSilver: 1000, totalSilver: 1000, palaceGetsSilver: 50 });
check('honest depositSilver receipt validates', validateMarketReceipt({ ...depSilver }) !== null);
check('fee-tampered depositSilver refused',
  validateMarketReceipt({ ...depSilver, palaceGetsSilver: 0 }) === null);
check('over-cap depositSilver refused',
  validateMarketReceipt({ ...depSilver, amountSilver: 7501, totalSilver: 7501, palaceGetsSilver: 376 }) === null);
const wallet = applyReceiptToLedger(zeroMarketLedger('u1'), depSilver, 1);
check('wallet credited net 950, depositedSilver net',
  !!wallet && wallet.walletSilver === 950 && wallet.depositedSilver === 950);
const depStock = receipt({
  kind: 'depositStock', resource: 'wood', qty: 100, palaceGetsSilver: 5,
});
check('honest depositStock receipt validates', validateMarketReceipt({ ...depStock }) !== null);
check('fee-tampered depositStock refused',
  validateMarketReceipt({ ...depStock, palaceGetsSilver: 0 }) === null);
const escrow = applyReceiptToEscrow(zeroMarketEscrow('u1', 'wood'), depStock, 1);
check('escrow available rises net 95 only', !!escrow && escrow.availableQty === 95);

// Client paths actually write ledger + fee + net in one tx.
for (const needle of [
  "readDepositLedger(tx, db, params.uid)",
  "applyDepositToLedger(\n          depLedger.before, params.uid, 'silver', amountSilver, worldDay, receipt.id",
  "applyDepositToLedger(\n          depLedger.before, params.uid, 'stock', qty,",
  'encodePalaceMoney(palace.silver + feeSilver)',
  'palaceGetsSilver: feeSilver',
  'palaceGetsSilver: feeQty',
  'qty: netQty',
  'grossQty: qty',
  'depositGrossForNet(budget - wallet)',
  "throw new Error('DEPOSIT_CAP_REACHED')",
]) check(`worldMarket wires: ${needle.slice(0, 44)}`, world.includes(needle));
check('App buy top-up grosses up for net shortfall',
  app.includes('depositGrossForNet(estimateSilver - walletSilver)'));
check('flag still gates both deposit paths before any tx',
  (world.match(/if \(SHARED_MARKET_INGRESS_CLOSED\)/g) ?? []).length >= 2);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
