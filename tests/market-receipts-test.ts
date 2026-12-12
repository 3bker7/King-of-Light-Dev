// Noor Al-Shaab — market receipts / wallet / escrow (V3.91).
// Run: bun tests/market-receipts-test.ts
//
// Pins the fix for: no permanent buy/collect receipt (network retry
// could buy twice; interrupted collect lost money), client-asserted
// ownership and buyer money. Covers resend / interruption /
// duplicate at every layer available offline: receipt validation,
// aggregated-ledger + escrow transitions, exactly-once local apply
// in the reducer, save/hydrate of the applied-receipt ring, the
// SHA-256 aggregated local bourse book, and the staged §17 rules
// text (static — rules enforcement itself needs publish + live test,
// declared in FIRESTORE_RULES.md §17).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { recordBourseReceipts } from '../src/game/houses';
import { receiptHash, verifyReceiptChain, createReceipt } from '../src/game/liveBourse';
import { serializeGameState } from '../src/game/save';
import { purseValueSilver } from '../src/game/silver';
import {
  applyReceiptToEscrow,
  applyReceiptToLedger,
  auditMarketLedger,
  escrowDocId,
  isValidIdempotencyKey,
  listingDocId,
  newIdempotencyKey,
  receiptDocId,
  validateMarketReceipt,
  zeroMarketEscrow,
  zeroMarketLedger,
  type MarketReceipt,
} from '../src/net/marketReceipts';

let failures = 0;
function check(name: string, cond: boolean, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures += 1;
}

const BUYER = 'buyerUid1';
const SELLER = 'sellerUid1';
function receipt(partial: Partial<MarketReceipt>): MarketReceipt {
  const kind = partial.kind ?? 'buy';
  const actorUid = partial.actorUid ?? BUYER;
  const idempotencyKey = partial.idempotencyKey ?? 'key0000001';
  return {
    id: receiptDocId(kind, actorUid, idempotencyKey),
    kind,
    actorUid,
    idempotencyKey,
    resource: null,
    qty: 0,
    amountSilver: 0,
    listingId: null,
    sellerUid: null,
    unitPriceSilver: 0,
    totalSilver: 0,
    sellerGetsSilver: 0,
    palaceGetsSilver: 0,
    allied: false,
    worldDay: 10,
    createdAtMs: 1000,
    ...partial,
  };
}
const buyReceipt = receipt({
  kind: 'buy', resource: 'wheat', qty: 10, unitPriceSilver: 9,
  totalSilver: 90, amountSilver: 90, sellerGetsSilver: 85,
  palaceGetsSilver: 5, listingId: 'lst_x', sellerUid: SELLER,
});

// 1. Idempotency identity: same key -> same receipt/listing id,
//    always; a retry can therefore never mint a second operation.
check('generated key is valid', isValidIdempotencyKey(newIdempotencyKey()));
check('bad keys rejected', !isValidIdempotencyKey('x') && !isValidIdempotencyKey('has space in it!!'));
check(
  'receipt id deterministic per kind+actor+key',
  receiptDocId('buy', BUYER, 'key0000001') ===
    receiptDocId('buy', BUYER, 'key0000001') &&
    receiptDocId('buy', BUYER, 'key0000001') !==
      receiptDocId('buy', BUYER, 'key0000002')
);
check(
  'listing id deterministic (retried publish finds its listing)',
  listingDocId(SELLER, 'key0000001') === listingDocId(SELLER, 'key0000001')
);
check('escrow id per kingdom+resource', escrowDocId(SELLER, 'wheat') === `${SELLER}_wheat`);

// 2. Receipt validation: honest receipt passes, forgery refused.
check('honest buy receipt validates', validateMarketReceipt({ ...buyReceipt }) !== null);
check(
  'split tamper refused',
  validateMarketReceipt({ ...buyReceipt, sellerGetsSilver: 90, palaceGetsSilver: 0 }) === null
);
check(
  'total mismatch refused',
  validateMarketReceipt({ ...buyReceipt, totalSilver: 91 }) === null
);
check(
  'self-buy refused',
  validateMarketReceipt({ ...buyReceipt, sellerUid: BUYER }) === null
);
check(
  'id/key mismatch refused (replay under another id)',
  validateMarketReceipt({ ...buyReceipt, id: 'buy_other_key0000001' }) === null
);
check(
  'allied split exact (round 80%)',
  validateMarketReceipt({
    ...buyReceipt, allied: true, amountSilver: 72,
    sellerGetsSilver: 72, palaceGetsSilver: 0,
  }) !== null &&
    validateMarketReceipt({
      ...buyReceipt, allied: true, amountSilver: 71,
      sellerGetsSilver: 71, palaceGetsSilver: 0,
    }) === null
);

// 3. Aggregated ledger: proven wallet only.
{
  let ledger = zeroMarketLedger(BUYER);
  const dep = receipt({ kind: 'depositSilver', amountSilver: 100 });
  ledger = applyReceiptToLedger(ledger, dep, 1)!;
  check('deposit funds wallet', ledger.walletSilver === 100 && auditMarketLedger(ledger));
  const afterBuy = applyReceiptToLedger(ledger, buyReceipt, 2)!;
  check(
    'buy debits proven wallet exactly',
    afterBuy.walletSilver === 10 && afterBuy.buyCount === 1 && auditMarketLedger(afterBuy)
  );
  check(
    'buy beyond proven wallet refused whole (unproven money)',
    applyReceiptToLedger(zeroMarketLedger(BUYER), buyReceipt, 2) === null
  );
  check(
    'withdraw beyond wallet refused',
    applyReceiptToLedger(afterBuy, receipt({ kind: 'withdrawSilver', amountSilver: 11 }), 3) === null
  );
  const sellerLedger = applyReceiptToLedger(
    zeroMarketLedger(SELLER), buyReceipt, 2
  )!;
  check(
    'seller ledger aggregates sale, wallet untouched until collect',
    sellerLedger.sellSilver === 85 && sellerLedger.walletSilver === 0 &&
      auditMarketLedger(sellerLedger)
  );
  const collected = applyReceiptToLedger(
    sellerLedger,
    receipt({ kind: 'collect', actorUid: SELLER, amountSilver: 85 }),
    3
  )!;
  const withdrawn = applyReceiptToLedger(
    collected,
    receipt({ kind: 'withdrawSilver', actorUid: SELLER, amountSilver: 85 }),
    4
  )!;
  check(
    'collect -> wallet -> withdraw conserves exactly',
    collected.walletSilver === 85 && withdrawn.walletSilver === 0 &&
      auditMarketLedger(withdrawn)
  );
  // Monopoly/cornering: a huge honest buy executes in full.
  const corner = receipt({
    kind: 'buy', resource: 'wheat', qty: 10000, unitPriceSilver: 90,
    totalSilver: 900000, amountSilver: 900000,
    sellerGetsSilver: 855000, palaceGetsSilver: 45000,
    listingId: 'lst_big', sellerUid: SELLER,
  });
  const rich = applyReceiptToLedger(
    zeroMarketLedger(BUYER),
    receipt({ kind: 'depositSilver', amountSilver: 900000 }),
    1
  )!;
  check(
    'real monopoly buy (10,000 units) allowed in full',
    validateMarketReceipt({ ...corner }) !== null &&
      applyReceiptToLedger(rich, corner, 2)?.walletSilver === 0
  );
}

// 4. Escrow: sell owned only.
{
  let escrow = zeroMarketEscrow(SELLER, 'wheat');
  check(
    'listing unowned stock refused',
    applyReceiptToEscrow(
      escrow,
      receipt({ kind: 'list', actorUid: SELLER, resource: 'wheat', qty: 10, listingId: 'lst_x' }),
      1
    ) === null
  );
  escrow = applyReceiptToEscrow(
    escrow,
    receipt({ kind: 'depositStock', actorUid: SELLER, resource: 'wheat', qty: 10 }),
    1
  )!;
  escrow = applyReceiptToEscrow(
    escrow,
    receipt({ kind: 'list', actorUid: SELLER, resource: 'wheat', qty: 10, listingId: 'lst_x' }),
    2
  )!;
  check(
    'deposit -> list moves available to listed',
    escrow.availableQty === 0 && escrow.listedQty === 10
  );
  check(
    'withdrawing listed stock refused',
    applyReceiptToEscrow(
      escrow,
      receipt({ kind: 'withdrawStock', actorUid: SELLER, resource: 'wheat', qty: 1 }),
      3
    ) === null
  );
  const afterBuy = applyReceiptToEscrow(escrow, buyReceipt, 3)!;
  check('buy consumes listed qty', afterBuy.listedQty === 0);
  check(
    'buy beyond listed refused (forged listing)',
    applyReceiptToEscrow(afterBuy, buyReceipt, 4) === null
  );
  const cancelled = applyReceiptToEscrow(
    escrow,
    receipt({ kind: 'cancelList', actorUid: SELLER, resource: 'wheat', qty: 10, listingId: 'lst_x' }),
    3
  )!;
  check(
    'cancel returns listed to available',
    cancelled.listedQty === 0 && cancelled.availableQty === 10
  );
}

// 5. Exactly-once local apply (resend / interruption / duplicate).
{
  const fresh = createFreshGameState();
  const purse0 = purseValueSilver({
    gold: fresh.gold, silver: fresh.treasurySilver ?? 0,
  });
  // Deposit debit once, replay no-op.
  const dep1 = gameReducer(fresh, {
    type: 'APPLY_MARKET_WALLET_DEPOSIT', amountSilver: 90, receiptId: 'dep-1',
  });
  const dep2 = gameReducer(dep1, {
    type: 'APPLY_MARKET_WALLET_DEPOSIT', amountSilver: 90, receiptId: 'dep-1',
  });
  check(
    'wallet deposit debits treasury once; replay is a no-op',
    purseValueSilver({ gold: dep2.gold, silver: dep2.treasurySilver ?? 0 }) ===
      purse0 - 90
  );
  // Wallet-paid purchase: goods once, no second treasury debit.
  const buy1 = gameReducer(dep1, {
    type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty: 10,
    buyerPaysSilver: 90, sellerNameAr: 'بائع', receiptId: 'buy-1',
  });
  const buy2 = gameReducer(buy1, {
    type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty: 10,
    buyerPaysSilver: 90, sellerNameAr: 'بائع', receiptId: 'buy-1',
  });
  check(
    'receipted purchase credits goods once, treasury debited only at deposit',
    buy2.warehouse.wheat === fresh.warehouse.wheat + 10 &&
      purseValueSilver({ gold: buy2.gold, silver: buy2.treasurySilver ?? 0 }) ===
        purse0 - 90
  );
  // Collect credit once even if the timestamp regresses (receipt wins).
  const col1 = gameReducer(fresh, {
    type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 85,
    claimUpdatedAt: 5000, receiptId: 'wd-1',
  });
  const col2 = gameReducer(col1, {
    type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 85,
    claimUpdatedAt: 4000, receiptId: 'wd-1',
  });
  check(
    'collect credits once; duplicate receipt never re-credits',
    purseValueSilver({ gold: col2.gold, silver: col2.treasurySilver ?? 0 }) ===
      purse0 + 85
  );
  // Reserve / return once.
  const stock0 = fresh.warehouse.crops;
  const res1 = gameReducer(fresh, {
    type: 'RESERVE_MARKET_LISTING', resource: 'crops', qty: 5, receiptId: 'ds-1',
  });
  const res2 = gameReducer(res1, {
    type: 'RESERVE_MARKET_LISTING', resource: 'crops', qty: 5, receiptId: 'ds-1',
  });
  const ret1 = gameReducer(res2, {
    type: 'RETURN_MARKET_STOCK', resource: 'crops', qty: 5, receiptId: 'ws-1',
  });
  const ret2 = gameReducer(ret1, {
    type: 'RETURN_MARKET_STOCK', resource: 'crops', qty: 5, receiptId: 'ws-1',
  });
  check(
    'reserve and return each apply once',
    res2.warehouse.crops === stock0 - 5 && ret2.warehouse.crops === stock0
  );
  // Ring survives save/hydrate (interruption across reload).
  const saved = serializeGameState(buy1, Date.now());
  const hydrated = hydrateGameState(saved);
  const replayAfterReload = gameReducer(hydrated, {
    type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty: 10,
    buyerPaysSilver: 90, sellerNameAr: 'بائع', receiptId: 'buy-1',
  });
  check(
    'applied-receipt ring survives save/hydrate; replay after reload no-op',
    hydrated.appliedMarketReceiptIds.includes('buy-1') &&
      replayAfterReload.warehouse.wheat === hydrated.warehouse.wheat
  );
}

// 6. Local bourse book: SHA-256 chain + aggregated totals, not FNV alone.
{
  const a = createReceipt(null, {
    id: 'deal-1', seq: 1, tick: 1, resource: 'wheat', qty: 4,
    priceSilver: 36, buyer: 'shop', seller: 'farm',
  });
  check('receipt hash is SHA-256 (64 hex)', /^[0-9a-f]{64}$/.test(a.hash));
  check('sha chain verifies', verifyReceiptChain([a]).ok);
  check(
    'tampered receipt detected',
    !verifyReceiptChain([{ ...a, qty: 400 }]).ok
  );
  check('receiptHash stable', receiptHash(a) === a.hash);
  const book = recordBourseReceipts(undefined, [
    { resource: 'wheat', qty: 4, side: 'demand', priceSilver: 9, day: 1, sourceAr: 'محل' },
    { resource: 'wheat', qty: 6, side: 'supply', priceSilver: 9, day: 1, sourceAr: 'فلاح' },
  ]);
  check(
    'book aggregates deals/qty/silver',
    book.totalDeals === 2 && book.totalQty === 10 && book.totalSilver === 90 &&
      book.seq === 2
  );
}

// 7. Staged §17 rules text (static): create-only receipts, exact
//    deltas, qty immutable on edit, no listing delete, wallet/escrow.
{
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const has = (frag: string) => rules.includes(frag);
  check('rules: marketReceipts match exists', has('match /marketReceipts/{receiptId}'));
  check('rules: marketLedger match exists', has('match /marketLedger/{uid}'));
  check('rules: marketEscrow match exists', has('match /marketEscrow/{escrowId}'));
  check(
    'rules: receipts create-only (no update/delete)',
    has('allow update, delete: if false;')
  );
  check('rules: fresh receipt required', has('function freshReceipt(id)'));
  check(
    'rules: listing qty immutable on seller edit',
    has('request.resource.data.qty == resource.data.qty')
  );
  check('rules: listings never deleted', has('listings are never deleted'));
  check(
    'rules: exact allied split formula',
    has("(request.resource.data.totalSilver * 8 + 5) / 10")
  );
  check(
    'rules: exact normal split formula',
    has('request.resource.data.totalSilver * 95 / 100')
  );
  check(
    'rules: wallet conservation invariant',
    has('d.walletSilver == d.depositedSilver + d.collectedSilver')
  );
  check(
    'rules: self-buy rejected',
    has('request.resource.data.sellerUid != request.auth.uid')
  );
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
