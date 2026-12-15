// Two-account Firestore emulator proof for the staged capped market
// ingress (V3.284 rules, client flag still closed, nothing published).
//
// Run (local only, demo project, no card, no publish):
//   npm i -D firebase-tools @firebase/rules-unit-testing firebase
//   # Java 11+ must be on PATH for the Firestore emulator jar.
//   npx firebase emulators:exec --only firestore --project demo-noor-market \
//     "node tests/emulator/market-two-account-test.mjs"
// If the packages live outside the repo, point MARKET_EMULATOR_TOOLS
// at that node_modules parent directory.
// Proven 20/20 on 2026-12-15 with firebase-tools 13.29.1 + Temurin
// JRE 21. Sandbox note: that VM's emulator only answered on IPv6,
// so firebase.json temporarily carried emulators.firestore.host
// "::1" and MARKET_EMULATOR_HOST=localhost:8080 was set (proxy env
// unset); on a normal machine neither is needed.
//
// Proves against the REAL firestore.rules in this repo:
//   deposit inside cap succeeds (silver + stock, 5% gate fee exact),
//   deposit above cap is refused, same-day repeat cannot double,
//   account B cannot read account A's deposit ledger / wallet /
//   escrow / claim / receipt, and exit stays open end to end:
//   list -> buy -> collect -> cancelList -> withdrawSilver/Stock.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

async function loadPkg(name) {
  try { return await import(name); } catch { /* fall through */ }
  const tools = process.env.MARKET_EMULATOR_TOOLS;
  if (!tools) throw new Error(`missing ${name}: install it or set MARKET_EMULATOR_TOOLS`);
  const { createRequire } = await import('node:module');
  const req = createRequire(join(tools, 'package.json'));
  return req(name);
}

const { initializeTestEnvironment, assertSucceeds, assertFails } =
  await loadPkg('@firebase/rules-unit-testing');
// context.firestore() is the compat SDK; use its own API so no
// second Firestore copy is mixed in.
const doc = (db, col, id) => db.collection(col).doc(id);
const getDoc = (ref) => ref.get();
const writeBatch = (db) => db.batch();

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
const hostPortRaw = process.env.MARKET_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const hostPort = hostPortRaw.startsWith('[')
  ? [hostPortRaw.slice(1, hostPortRaw.indexOf(']')), hostPortRaw.slice(hostPortRaw.indexOf(']:') + 2)]
  : hostPortRaw.split(':');
// When run via `firebase emulators:exec` from the repo root, the
// emulator already loaded firestore.rules from firebase.json; set
// MARKET_EMULATOR_SKIP_RULES_LOAD=1 then. Standalone runs load here.
const testEnv = await initializeTestEnvironment({
  projectId: 'demo-noor-market',
  firestore: {
    ...(process.env.MARKET_EMULATOR_SKIP_RULES_LOAD ? {} : { rules }),
    host: hostPort[0], port: Number(hostPort[1]),
  },
});
if (!process.env.MARKET_EMULATOR_SKIP_CLEAR) await testEnv.clearFirestore();

const A = 'playerA', B = 'playerB';
const dbA = testEnv.authenticatedContext(A).firestore();
const dbB = testEnv.authenticatedContext(B).firestore();
const day = Math.floor(Date.now() / 86400000);
const now = Date.now();

let pass = 0, fail = 0;
async function check(name, promise, shouldSucceed) {
  try {
    await (shouldSucceed ? assertSucceeds(promise) : assertFails(promise));
    pass++; console.log('PASS', name);
  } catch (e) { fail++; console.log('FAIL', name, String(e).slice(0, 300)); }
}

const receipt = (kind, uid, key, extra = {}) => ({
  id: `${kind}_${uid}_${key}`, kind, actorUid: uid, idempotencyKey: key,
  resource: null, qty: 0, amountSilver: 0, listingId: null, sellerUid: null,
  unitPriceSilver: 0, totalSilver: 0, sellerGetsSilver: 0, palaceGetsSilver: 0,
  allied: false, worldDay: day, createdAtMs: now, ...extra,
});
const zeroWallet = (uid) => ({
  uid, walletSilver: 0, depositCount: 0, depositedSilver: 0, withdrawCount: 0,
  withdrawnSilver: 0, buyCount: 0, buySilver: 0, sellCount: 0, sellSilver: 0,
  collectCount: 0, collectedSilver: 0, updatedAt: now, lastReceiptId: '',
});
const zeroDeposit = (uid) => ({
  uid, firstSeenDay: day, lastDepositDay: day, daySilver: 0, dayStock: 0,
  totalSilver: 0, totalStock: 0, depositCount: 0, lastReceiptId: '',
});

// Local mirrors of server state (only advanced on expected success).
const wallet = { [A]: zeroWallet(A), [B]: zeroWallet(B) };
const dep = { [A]: zeroDeposit(A), [B]: zeroDeposit(B) };
const escrow = {}; // `${uid}_wood`
let palaceSilver = 0;

function depositSilverBatch(db, uid, key, amount) {
  const net = Math.floor(amount * 95 / 100), fee = amount - net;
  const r = receipt('depositSilver', uid, key, {
    amountSilver: amount, totalSilver: amount, palaceGetsSilver: fee,
  });
  const w = { ...wallet[uid], walletSilver: wallet[uid].walletSilver + net,
    depositCount: wallet[uid].depositCount + 1,
    depositedSilver: wallet[uid].depositedSilver + net, lastReceiptId: r.id };
  const d = { ...dep[uid], daySilver: dep[uid].daySilver + amount,
    totalSilver: dep[uid].totalSilver + amount,
    depositCount: dep[uid].depositCount + 1, lastReceiptId: r.id };
  const p = palaceSilver + fee;
  const batch = writeBatch(db);
  batch.set(doc(db, 'marketReceipts', r.id), r);
  batch.set(doc(db, 'marketLedger', uid), w);
  batch.set(doc(db, 'marketDepositLedger', uid), d);
  batch.set(doc(db, 'worldPalace', 'current'), {
    currencyVersion: 2, silver: p, gold: Math.floor(p / 100), lastReceiptId: r.id,
  });
  return { commit: batch.commit(), apply: () => { wallet[uid] = w; dep[uid] = d; palaceSilver = p; } };
}

function depositStockBatch(db, uid, key, qty) {
  const net = Math.floor(qty * 95 / 100), fee = qty - net;
  const r = receipt('depositStock', uid, key, {
    resource: 'wood', qty, palaceGetsSilver: fee,
  });
  const cur = escrow[uid] || { uid, resource: 'wood', availableQty: 0, listedQty: 0, updatedAt: now, lastReceiptId: '' };
  const e = { ...cur, availableQty: cur.availableQty + net, lastReceiptId: r.id };
  const d = { ...dep[uid], dayStock: dep[uid].dayStock + qty,
    totalStock: dep[uid].totalStock + qty,
    depositCount: dep[uid].depositCount + 1, lastReceiptId: r.id };
  const batch = writeBatch(db);
  batch.set(doc(db, 'marketReceipts', r.id), r);
  batch.set(doc(db, 'marketEscrow', `${uid}_wood`), e);
  batch.set(doc(db, 'marketDepositLedger', uid), d);
  return { commit: batch.commit(), apply: () => { escrow[uid] = e; dep[uid] = d; } };
}

// 1) Inside cap succeeds; at cap succeeds for the fresh account B.
let t = depositSilverBatch(dbA, A, 'depA0001', 1000);
await check('A depositSilver 1000 inside cap', t.commit, true); t.apply();
t = depositSilverBatch(dbB, B, 'depB0001', 7500);
await check('B depositSilver 7500 exactly at daily cap', t.commit, true); t.apply();

// 2) Above cap / same-day repeat cannot double.
t = depositSilverBatch(dbB, B, 'depB0002', 20);
await check('B repeat same-day deposit refused (no doubling)', t.commit, false);
t = depositSilverBatch(dbA, A, 'depA0002', 6520);
await check('A deposit pushing day total to 7520 refused', t.commit, false);

t = depositStockBatch(dbA, A, 'stkA0001', 100);
await check('A depositStock 100 wood inside cap', t.commit, true); t.apply();
t = depositStockBatch(dbA, A, 'stkA0002', 160);
await check('A depositStock pushing day total to 260 refused', t.commit, false);
t = depositStockBatch(dbB, B, 'stkB0001', 240);
await check('B depositStock 240 exactly at daily cap', t.commit, true); t.apply();
t = depositStockBatch(dbB, B, 'stkB0002', 20);
await check('B repeat same-day stock deposit refused', t.commit, false);

// 3) Privacy: B cannot read A's ledger / wallet / escrow / claim / receipt.
await check('B cannot read A deposit ledger', getDoc(doc(dbB, 'marketDepositLedger', A)), false);
await check('B cannot read A wallet', getDoc(doc(dbB, 'marketLedger', A)), false);
await check('B cannot read A escrow', getDoc(doc(dbB, 'marketEscrow', `${A}_wood`)), false);
await check('B cannot read A claim', getDoc(doc(dbB, 'marketClaims', A)), false);
await check('B cannot read A receipt', getDoc(doc(dbB, 'marketReceipts', `depositSilver_${A}_depA0001`)), false);
await check('A can read own deposit ledger', getDoc(doc(dbA, 'marketDepositLedger', A)), true);

// 4) Exit/trade stays open: list -> buy -> collect -> cancel -> withdraw.
{
  const key = 'listA001', listingId = `lst_${A}_${key}`;
  const r = receipt('list', A, key, { resource: 'wood', qty: 50, sellerUid: A, listingId, unitPriceSilver: 10, totalSilver: 500 });
  const e = { ...escrow[A], availableQty: escrow[A].availableQty - 50, listedQty: escrow[A].listedQty + 50, lastReceiptId: r.id };
  const batch = writeBatch(dbA);
  batch.set(doc(dbA, 'marketReceipts', r.id), r);
  batch.set(doc(dbA, 'marketEscrow', `${A}_wood`), e);
  batch.set(doc(dbA, 'marketListings', listingId), {
    sellerUid: A, sellerNameAr: 'أ', resource: 'wood', qty: 50, unitPrice: 10,
    unitPriceSilver: 10, currencyVersion: 2, createdDay: day, expiresDay: day + 7,
    embassyOnly: false, lastReceiptId: r.id,
  });
  await check('A list 50 wood from escrow', batch.commit(), true);
  escrow[A] = e;
  globalThis.__listingId = listingId;
}
const listingId = globalThis.__listingId;
{
  const key = 'buyB0001';
  const r = receipt('buy', B, key, { resource: 'wood', qty: 10, amountSilver: 100, listingId, sellerUid: A, unitPriceSilver: 10, totalSilver: 100, sellerGetsSilver: 95, palaceGetsSilver: 5 });
  const wb = { ...wallet[B], walletSilver: wallet[B].walletSilver - 100, buyCount: wallet[B].buyCount + 1, buySilver: wallet[B].buySilver + 100, lastReceiptId: r.id };
  const wa = { ...wallet[A], sellCount: wallet[A].sellCount + 1, sellSilver: wallet[A].sellSilver + 95, lastReceiptId: r.id };
  const e = { ...escrow[A], listedQty: escrow[A].listedQty - 10, lastReceiptId: r.id };
  const p = palaceSilver + 5;
  const batch = writeBatch(dbB);
  batch.set(doc(dbB, 'marketReceipts', r.id), r);
  batch.set(doc(dbB, 'marketListings', listingId), {
    sellerUid: A, sellerNameAr: 'أ', resource: 'wood', qty: 40, unitPrice: 10,
    unitPriceSilver: 10, currencyVersion: 2, createdDay: day, expiresDay: day + 7,
    embassyOnly: false, lastReceiptId: r.id,
  });
  batch.set(doc(dbB, 'marketClaims', A), { uid: A, currencyVersion: 2, pendingSilver: 95, pendingGold: 0, updatedAt: now, lastReceiptId: r.id });
  batch.set(doc(dbB, 'marketLedger', B), wb);
  batch.set(doc(dbB, 'marketLedger', A), wa);
  batch.set(doc(dbB, 'marketEscrow', `${A}_wood`), e);
  batch.set(doc(dbB, 'worldPalace', 'current'), { currencyVersion: 2, silver: p, gold: Math.floor(p / 100), lastReceiptId: r.id });
  batch.set(doc(dbB, 'marketStats', String(day)), {
    day, totalVolume: 10, currencyVersion: 2, largestSaleAmountSilver: 100,
    largestSaleAmount: 1, largestSaleSellerNameAr: 'أ', updatedAt: now, lastReceiptId: r.id,
  });
  await check('B buys 10 wood, seller claim +95, palace +5', batch.commit(), true);
  wallet[B] = wb; wallet[A] = wa; escrow[A] = e; palaceSilver = p;
}
{
  const r = receipt('collect', A, 'colA0001', { amountSilver: 95 });
  const w = { ...wallet[A], walletSilver: wallet[A].walletSilver + 95, collectCount: wallet[A].collectCount + 1, collectedSilver: wallet[A].collectedSilver + 95, lastReceiptId: r.id };
  const batch = writeBatch(dbA);
  batch.set(doc(dbA, 'marketReceipts', r.id), r);
  batch.set(doc(dbA, 'marketClaims', A), { uid: A, currencyVersion: 2, pendingSilver: 0, pendingGold: 0, updatedAt: now, lastReceiptId: r.id });
  batch.set(doc(dbA, 'marketLedger', A), w);
  await check('A collect 95 claim into wallet', batch.commit(), true);
  wallet[A] = w;
}
{
  const r = receipt('cancelList', A, 'canA0001', { resource: 'wood', qty: 40, sellerUid: A, listingId });
  const e = { ...escrow[A], availableQty: escrow[A].availableQty + 40, listedQty: 0, lastReceiptId: r.id };
  const batch = writeBatch(dbA);
  batch.set(doc(dbA, 'marketReceipts', r.id), r);
  batch.set(doc(dbA, 'marketListings', listingId), {
    sellerUid: A, sellerNameAr: 'أ', resource: 'wood', qty: 0, unitPrice: 10,
    unitPriceSilver: 10, currencyVersion: 2, createdDay: day, expiresDay: day + 7,
    embassyOnly: false, lastReceiptId: r.id,
  });
  batch.set(doc(dbA, 'marketEscrow', `${A}_wood`), e);
  await check('A cancelList returns 40 to escrow available', batch.commit(), true);
  escrow[A] = e;
}
{
  const amount = wallet[A].walletSilver; // 950 + 95 = 1045
  const r = receipt('withdrawSilver', A, 'wdA00001', { amountSilver: amount });
  const w = { ...wallet[A], walletSilver: 0, withdrawCount: wallet[A].withdrawCount + 1, withdrawnSilver: wallet[A].withdrawnSilver + amount, lastReceiptId: r.id };
  const batch = writeBatch(dbA);
  batch.set(doc(dbA, 'marketReceipts', r.id), r);
  batch.set(doc(dbA, 'marketLedger', A), w);
  await check(`A withdrawSilver full wallet ${amount}`, batch.commit(), true);
  wallet[A] = w;
}
{
  const qty = escrow[A].availableQty; // 95 - 50 + 40 = 85
  const r = receipt('withdrawStock', A, 'wsA00001', { resource: 'wood', qty });
  const e = { ...escrow[A], availableQty: 0, lastReceiptId: r.id };
  const batch = writeBatch(dbA);
  batch.set(doc(dbA, 'marketReceipts', r.id), r);
  batch.set(doc(dbA, 'marketEscrow', `${A}_wood`), e);
  await check(`A withdrawStock full escrow ${qty}`, batch.commit(), true);
  escrow[A] = e;
}

console.log(`\n${pass} passed, ${fail} failed`);
await testEnv.cleanup();
process.exit(fail > 0 ? 1 : 0);
