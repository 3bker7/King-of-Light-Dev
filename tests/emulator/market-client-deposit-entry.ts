// Client-path emulator proof for capped market ingress (V3.285):
// calls the REAL depositMarketSilver / listResource from
// src/net/worldMarket.ts against the Firestore+Auth emulators with
// the staged firestore.rules. The runner
// (run-market-client-deposit.mjs) bundles this entry with esbuild,
// transforming ONLY two things for the test bundle: the ingress
// flag is opened and firebase services point at the emulators
// with a signed-in emulator user. Production code keeps the flag
// closed and rules unpublished; nothing here authorizes opening.
import {
  depositMarketSilver,
  fetchMarketWalletSilver,
  listResource,
} from '../../src/net/worldMarket';
// @ts-expect-error test-only export from the runner's firebase shim
import { ensureTestUser } from '../../src/net/firebase';

let pass = 0, fail = 0;
function check(name: string, ok: boolean, extra = '') {
  if (ok) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, extra); }
}

const uid: string = await ensureTestUser();
check('emulator user signed in', typeof uid === 'string' && uid.length > 0, uid);

// 1) Silver deposit inside cap: gross 1000, net 950, fee 50.
const d1 = await depositMarketSilver({ uid, amountSilver: 1000, idempotencyKey: 'clientdep001' });
check('client depositSilver 1000 ok', d1.ok, d1.errorAr);
check('gross/net/fee exact', d1.amountSilver === 1000 && d1.netSilver === 950 && d1.feeSilver === 50,
  JSON.stringify(d1));
check('wallet credited net only', (await fetchMarketWalletSilver(uid)) === 950);

// 2) Same key retry: alreadyApplied, wallet unchanged (no doubling).
const d1retry = await depositMarketSilver({ uid, amountSilver: 1000, idempotencyKey: 'clientdep001' });
check('retry same key alreadyApplied', d1retry.ok && d1retry.alreadyApplied === true);
check('retry did not double wallet', (await fetchMarketWalletSilver(uid)) === 950);

// 3) Above daily cap in one deposit: refused client-side, no debit.
const dOver = await depositMarketSilver({ uid, amountSilver: 7501, idempotencyKey: 'clientdep002' });
check('deposit 7501 above cap refused', !dOver.ok, dOver.errorAr);

// 4) Fill to cap then repeat: 1000 + 6500 = 7500, next 20 refused.
const d2 = await depositMarketSilver({ uid, amountSilver: 6500, idempotencyKey: 'clientdep003' });
check('client depositSilver 6500 fills day cap', d2.ok && d2.netSilver === 6175, d2.errorAr);
const d3 = await depositMarketSilver({ uid, amountSilver: 20, idempotencyKey: 'clientdep004' });
check('repeat past cap refused (no doubling)', !d3.ok, d3.errorAr);
check('wallet = net of capped gross only', (await fetchMarketWalletSilver(uid)) === 950 + 6175);

// 5) Stock deposit via listResource: gross 100 wood, listing net 95.
const l1 = await listResource({
  uid, sellerNameAr: 'مملكة الاختبار', sellerReputation: 50,
  resource: 'wood', qty: 100, unitPriceSilver: 10,
  localWarehouseStock: 500, idempotencyKey: 'clientlist01',
});
check('client listResource gross 100 ok', l1.ok, l1.errorAr);
check('listing at net qty 95', l1.listing?.qty === 95 && l1.grossQty === 100 && l1.netQty === 95 && l1.feeQty === 5,
  JSON.stringify({ qty: l1.listing?.qty, gross: l1.grossQty, net: l1.netQty, fee: l1.feeQty }));

// 6) Stock above remaining cap: 100 used, 160 more = 260 > 240 refused.
const l2 = await listResource({
  uid, sellerNameAr: 'مملكة الاختبار', sellerReputation: 50,
  resource: 'wood', qty: 160, unitPriceSilver: 10,
  localWarehouseStock: 500, idempotencyKey: 'clientlist02',
});
check('stock deposit past cap refused', !l2.ok, l2.errorAr);

// 7) Below minimum gross refused.
const l3 = await listResource({
  uid, sellerNameAr: 'مملكة الاختبار', sellerReputation: 50,
  resource: 'wood', qty: 10, unitPriceSilver: 10,
  localWarehouseStock: 500, idempotencyKey: 'clientlist03',
});
check('stock deposit below minimum refused', !l3.ok, l3.errorAr);
const dMin = await depositMarketSilver({ uid, amountSilver: 10, idempotencyKey: 'clientdep005' });
check('silver deposit below minimum refused', !dMin.ok, dMin.errorAr);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
