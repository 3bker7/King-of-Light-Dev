/**
 * V3.226 audit security slice — AUD-01/02/03/12/13/14/15/16/17/23.
 * Fail-closed shared market/bourse ingress without a server
 * authority; exit paths (withdraw/collect/cancel, escrow-backed
 * buy) stay conserved. Rules assertions are static text checks —
 * there is no Firestore emulator in this repo, so they prove the
 * staged rules SAY the closed thing, not that a live project
 * enforces it. Publishing rules remains an owner decision.
 * Run: npx tsx tests/v3226-audit-security-test.ts
 */
import { readFileSync } from 'node:fs';
import {
  clampSharedVisaWealth,
  generatePromoCode,
  hasAdminClaim,
  isStrongPromoCode,
  MARKET_INGRESS_CLOSED_AR,
  MAX_SHARED_VISA_CARRIED_WEALTH,
  SHARED_BOURSE_CLIENT_WRITES_CLOSED,
  SHARED_MARKET_INGRESS_CLOSED,
  sharedVisaWealthAllowed,
} from '../src/net/auditSecurity';
import {
  depositMarketSilver,
  listResource,
  validateListingForm,
} from '../src/net/worldMarket';
import { pushWorldBourseVolumeDeltas } from '../src/net/worldBourse';
import { SAVE_INTEGRITY_IS_SERVER_PROOF } from '../src/game/saveIntegrity';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rules = read('firestore.rules');
const has = (frag: string) => rules.includes(frag);

// --- AUD-01/02: ingress closed in client guards (no network touched)
check('market ingress open flag (V3.290 capped)', SHARED_MARKET_INGRESS_CLOSED === false);
check('bourse client writes closed flag', SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
{
  const dep = await depositMarketSilver({ uid: 'u1', amountSilver: 1_000_000 });
  check('deposit above daily cap refused before any debit',
    dep.ok === false && dep.errorAr !== MARKET_INGRESS_CLOSED_AR
    && (dep.errorAr ?? '').includes('7500'));
  const list = await listResource({
    uid: 'u1', sellerNameAr: 'مملكة', sellerReputation: 50,
    resource: 'wheat', qty: 10, unitPriceSilver: 5,
    localWarehouseStock: 100,
  });
  check('listing below deposit minimum refused with reason',
    list.ok === false && list.errorAr !== MARKET_INGRESS_CLOSED_AR);
  const reasons = validateListingForm({
    isOnline: true, busy: false, developerMarketBlocked: false,
    activeListings: 0, resource: 'wheat', qty: 10,
    unitPriceSilver: 5, stock: 100,
  });
  check('sell form no longer names a closure',
    !reasons.includes(MARKET_INGRESS_CLOSED_AR));
}
// --- AUD-03/12: volume push is a no-op, never server truth
{
  const out = await pushWorldBourseVolumeDeltas('u1', {
    bought: { wheat: 1_000_000_000 },
  });
  check('forged volume delta records nothing', out === null);
  const bourse = read('src/net/worldBourse.ts');
  check('ensureAndRoll is read-only (no tx.set on shared bourse)',
    !bourse.includes('tx.set(bourseRef') && !bourse.includes('runTransaction'));
}
// --- AUD-14: visa wealth bound
check('visa cap is traveller bound', MAX_SHARED_VISA_CARRIED_WEALTH === 1000);
check('visa wealth 100k clamped to cap', clampSharedVisaWealth(100_000) === 1000);
check('visa wealth negative clamped to 0', clampSharedVisaWealth(-5) === 0);
check('visa wealth NaN clamped to 0', clampSharedVisaWealth(Number.NaN) === 0);
check('rich traveller refused, not burned',
  sharedVisaWealthAllowed(1001) === false && sharedVisaWealthAllowed(1000) === true);
// --- AUD-15: save stamp is not server proof
check('save integrity declared non-proof', SAVE_INTEGRITY_IS_SERVER_PROOF === false);
check('no net market/bourse path reads save integrity',
  !read('src/net/worldMarket.ts').includes('saveIntegrity')
  && !read('src/net/worldBourse.ts').includes('saveIntegrity')
  && !read('src/net/worldVisas.ts').includes('saveIntegrity'));
// --- AUD-17: admin claim recognition (minting is server-side)
check('admin claim recognized', hasAdminClaim({ admin: true }) === true);
check('non-admin claim refused',
  hasAdminClaim({ admin: 'yes' }) === false && hasAdminClaim(null) === false);
// --- AUD-23: promo strength
check('short memorable code refused', isStrongPromoCode('NOOR2026') === false);
check('letters-only long code refused', isStrongPromoCode('NOORALSHABKING') === false);
check('strong code accepted', isStrongPromoCode('NOOR7K2PX9Q4M8') === true);
{
  const code = generatePromoCode((n) => new Uint8Array(n).fill(7));
  check('generated code is strong', isStrongPromoCode(code), code);
  const degenerate = generatePromoCode((n) => new Uint8Array(n).fill(0));
  check('degenerate byte source still strong', isStrongPromoCode(degenerate), degenerate);
}
// --- Rules: deposits denied, exits conserved
check('rules: deposit kinds capped-staged (V3.284), client flag closed',
  has("'depositSilver', 'depositStock',")
  && has('match /marketDepositLedger/{uid}')
  && has('d.totalSilver <= 7500 * (serverEpochDay() - d.firstSeenDay + 1)'));
check('rules: deposit delta branches enforce 5% fee',
  has("r.kind == 'depositSilver'") && has("r.kind == 'depositStock'")
  && has('r.amountSilver * 95 / 100'));
check('rules: buy requires seller escrow (no legacy unbacked settle)',
  has('seller escrow must exist and be consumed'));
check('rules: cancel requires escrow (no receipt-only stock mint)',
  has('cannot cancel into warehouse'));
check('rules: receipt sale caps tightened',
  has('isIntInRange(request.resource.data.totalSilver, 0, 22000000)')
  && !has('2200000000'));
// --- Rules: bourse read-only, volume bound
check('rules: worldBourse client writes denied',
  /match \/worldBourse\/current \{[^}]*allow create, update, delete: if false;/.test(rules));
check('rules: per-kingdom volume writes denied + owner get only',
  has('allow list: if false;') && has("dayUid.matches('^[0-9]+_'"));
check('rules: volume delta reopening bound is 10000',
  has('(nextV - prevV) <= 10000') && !has('(nextV - prevV) <= 1000000000'));
// --- Rules: AUD-13 least-privilege reads
check('rules: receipts party-only get, actor-only list',
  has('resource.data.actorUid == request.auth.uid')
  && has('resource.data.sellerUid == request.auth.uid'));
check('rules: claims/ledger owner-only get, enumeration closed',
  (rules.match(/allow get: if isOwner\(uid\);\n      allow list: if false;/g) ?? []).length >= 2);
check('rules: escrow owner-only get, enumeration closed',
  has("escrowId.split('_')[0] == request.auth.uid"));
check('rules: embassy agreements party-only',
  has('resource.data.hostUid == request.auth.uid\n          || resource.data.guestUid == request.auth.uid'));
check('rules: embassy payment rise bound to agreement settle flip',
  has('embassySettleAgreementOk(') && has('embassySettlePaymentOk('));
// --- Rules: AUD-14/23 expiry + caps at server time
check('rules: server epoch day helper', has('request.time.toMillis() / 86400000'));
check('rules: buy expiry judged at server time',
  has('expiry judged at server time in-transaction'));
check('rules: listing creation day is server day',
  has('request.resource.data.createdDay == serverEpochDay()'));
check('rules: visa wealth cap 1000 + palace fee atomic',
  has('isIntInRange(request.resource.data.citizenSnapshot.wealth, 0, 1000)')
  && has('freshVisaFeeDoc('));
check('rules: newsletter only today (server day)',
  has('request.resource.data.day == serverEpochDay()'));
check('rules: new promo codes strong + capped + expiring',
  has("code.matches('^[A-Z0-9_-]{12,32}$')")
  && has('isIntInRange(request.resource.data.maxRedemptions, 1, 100000)')
  && has('grantRewardOk(request.resource.data.reward)'));
check('rules: developer code edit is active-toggle only',
  has("affectedKeys().hasOnly(['active'])"));
check('rules: admin grant source/reward bound',
  has("request.resource.data.source == 'admin'")
  && has('grantRewardOk(request.resource.data.reward)'));
// --- Rules: AUD-16/17 honest blockers, claim-ready admin
check('rules: admin claim branch + verified email transition',
  has("request.auth.token.get('admin', false) == true")
  && has('request.auth.token.email_verified == true'));
check('rules: header states staged/unpublished + server blockers',
  has('STAGED, NOT PUBLISHED') && has('App Check enforcement'));
check('client: App Check init is key-gated, enforcement not claimed',
  read('src/net/firebase.ts').includes('VITE_FIREBASE_APPCHECK_SITE_KEY')
  && read('src/net/firebase.ts').includes('enforces nothing by itself'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
