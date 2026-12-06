// Noor Al-Shaab — Embassy ACCEPTANCE SAVE failure (owner live defect
// 2026-12-06 18:08): «تعذر قبول اقتراح السفارة — فشل حفظ القبول في قاعدة
// بيانات العالم». The game's acceptance gate PASSED; the Firestore save
// itself never reached the server.
//
// Root cause proven by this suite: proposeEmbassy writes a pending
// agreement WITHOUT a lastFeeMonth field (the key is absent from its
// nextDoc). normalizeEmbassyDoc then re-materialised that absence as an
// explicit `lastFeeMonth: undefined` key, and approveEmbassyProposal
// spreads the normalised doc into tx.set(...). The Firestore JS SDK
// (getFirestore(app) with NO settings — ignoreUndefinedProperties
// defaults to false) rejects any document containing an undefined field
// value CLIENT-SIDE: FirebaseError invalid-argument, "Unsupported field
// value: undefined (found in field lastFeeMonth in document
// embassyAgreements/…)". The transaction therefore fails before any
// security-rule evaluation, for EVERY pending proposal, deterministically.
//
// This suite walks the EXACT acceptance write three ways:
//  1. SDK-serialiser validation (real firebase package, WriteBatch.set —
//     the same parseObject/validateDocumentData path Transaction.set
//     uses; validation is local and needs no network).
//  2. A field-by-field walk of the PUBLISHED-shape §10
//     embassyAgreements update predicates (FIRESTORE_RULES.md at
//     5eadf7d; the §10 block is byte-identical in every staged variant
//     since 9dc01ba, incl. the open-bourse branch).
//  3. The sibling spread-writes built from the same normalised doc
//     (reject / dissolve / settle), which carried the same defect.
// There is NO Firestore emulator in this tree and no live-Firestore
// proof is claimed: rules are walked as predicates, not executed by a
// rules engine.
//
// Run: bun tests/embassy-save-test.ts
import {
  normalizeEmbassyDoc,
} from '../repo/src/net/worldEmbassies';
import type { EmbassyAgreement } from '../repo/src/net/worldTypes';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

function hasUndefinedValue(v: unknown): boolean {
  if (v === undefined) return true;
  if (v !== null && typeof v === 'object') {
    return Object.values(v as Record<string, unknown>).some(hasUndefinedValue);
  }
  return false;
}

// The EXACT shape proposeEmbassy stores for a pending proposal:
// every key of its nextDoc, and NO lastFeeMonth key at all.
const HOST = 'hostUidAAA';
const GUEST = 'guestUidBBB';
const AG_ID = `${HOST}__${GUEST}`;
const storedPending = {
  id: AG_ID,
  hostUid: HOST,
  guestUid: GUEST,
  status: 'pending',
  priceAgreed: 500,
  feeArrearsMonths: 0,
  createdMonth: 12,
  priceSettled: false,
  dissolveEffectiveMonth: null,
  rejectedMonth: null,
  guestColor: '#A1B2C3',
  hostNameAr: 'المملكة المضيفة',
  guestNameAr: 'المملكة الضيفة',
  updatedAt: 1765000000000,
} as unknown as Partial<EmbassyAgreement>;

check('fixture: stored pending doc has NO lastFeeMonth key', !('lastFeeMonth' in storedPending));

const live = normalizeEmbassyDoc(AG_ID, storedPending);
check('normalise: pending doc survives normalisation', live !== null);
if (!live) { console.log(`\n${pass} passed, ${fail} failed`); process.exit(1); }

// The EXACT acceptance write approveEmbassyProposal builds.
const acceptedWrite: EmbassyAgreement = {
  ...live,
  status: 'active',
  feeArrearsMonths: 0,
  priceSettled: false,
  dissolveEffectiveMonth: null,
  rejectedMonth: null,
  updatedAt: 1765000100000,
};

// ── 1. SDK serialiser validation (the layer that actually rejected) ──
const { initializeApp } = await import('firebase/app');
const { getFirestore, doc, writeBatch } = await import('firebase/firestore');
const app = initializeApp({
  apiKey: 'probe', authDomain: 'probe.firebaseapp.com',
  projectId: 'probe-embassy-save', appId: '1:1:web:1',
});
const db = getFirestore(app);
const agRef = doc(db, 'embassyAgreements', AG_ID);

function sdkAccepts(data: Record<string, unknown>): { ok: boolean; msg: string } {
  try {
    const b = writeBatch(db);
    b.set(agRef, data);
    return { ok: true, msg: '' };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : String(e) };
  }
}

check('write shape: acceptance write carries NO undefined field value',
  !hasUndefinedValue(acceptedWrite),
  `keys=${Object.keys(acceptedWrite).join(',')}`);
const sdkFixed = sdkAccepts(acceptedWrite as unknown as Record<string, unknown>);
check('SDK serialiser ACCEPTS the acceptance write', sdkFixed.ok, sdkFixed.msg);

// The pre-fix shape (normaliser emitted lastFeeMonth: undefined):
const preFixWrite = { ...acceptedWrite, lastFeeMonth: undefined };
const sdkOld = sdkAccepts(preFixWrite as unknown as Record<string, unknown>);
check('SDK serialiser REJECTS the pre-fix shape (failing-first proof)',
  !sdkOld.ok && sdkOld.msg.includes('Unsupported field value: undefined'),
  sdkOld.msg);

// ── 2. Published-shape §10 update predicates, walked field by field ──
// FIRESTORE_RULES.md §10 allow update:
//   isSignedIn()
//   && (resource.data.hostUid == auth.uid || resource.data.guestUid == auth.uid)
//   && request.resource.data.hostUid == resource.data.hostUid
//   && request.resource.data.guestUid == resource.data.guestUid
//   && request.resource.data.status in ['pending','active','suspended','dissolved']
//   && isIntInRange(request.resource.data.priceAgreed, 100, 100000)
//   && isIntInRange(request.resource.data.feeArrearsMonths, 0, 3)
function rulesSection10UpdateAllow(
  authUid: string | null,
  prev: Record<string, unknown>,
  next: Record<string, unknown>
): boolean {
  const isIntInRange = (v: unknown, lo: number, hi: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
  return (
    authUid !== null &&
    (prev.hostUid === authUid || prev.guestUid === authUid) &&
    next.hostUid === prev.hostUid &&
    next.guestUid === prev.guestUid &&
    ['pending', 'active', 'suspended', 'dissolved'].includes(next.status as string) &&
    isIntInRange(next.priceAgreed, 100, 100000) &&
    isIntInRange(next.feeArrearsMonths, 0, 3)
  );
}
check('rules §10 (published shape): acceptance write is ALLOWED for the host',
  rulesSection10UpdateAllow(HOST, storedPending as unknown as Record<string, unknown>, acceptedWrite as unknown as Record<string, unknown>));
check('rules §10: a NON-party signer is still denied (anti-forgery intact)',
  !rulesSection10UpdateAllow('strangerUid', storedPending as unknown as Record<string, unknown>, acceptedWrite as unknown as Record<string, unknown>));
check('rules §10: changing hostUid in the write is still denied (immutability intact)',
  !rulesSection10UpdateAllow(HOST, storedPending as unknown as Record<string, unknown>, { ...acceptedWrite, hostUid: 'attackerUid' } as unknown as Record<string, unknown>));
check('rules §10: out-of-range priceAgreed is still denied (bounds intact)',
  !rulesSection10UpdateAllow(HOST, storedPending as unknown as Record<string, unknown>, { ...acceptedWrite, priceAgreed: 5 } as unknown as Record<string, unknown>));

// ── 3. Sibling spread-writes from the same normalised doc ──
const rejectWrite = { ...live, status: 'dissolved', rejectedMonth: 13, updatedAt: 1765000200000 };
const dissolveWrite = { ...live, dissolveEffectiveMonth: 14, updatedAt: 1765000200000 };
const settleWrite = { ...live, priceSettled: true, updatedAt: 1765000200000 };
check('reject write carries NO undefined field value', !hasUndefinedValue(rejectWrite));
check('dissolve write carries NO undefined field value', !hasUndefinedValue(dissolveWrite));
check('settle write carries NO undefined field value', !hasUndefinedValue(settleWrite));
check('SDK serialiser ACCEPTS reject/dissolve/settle writes',
  sdkAccepts(rejectWrite as unknown as Record<string, unknown>).ok &&
  sdkAccepts(dissolveWrite as unknown as Record<string, unknown>).ok &&
  sdkAccepts(settleWrite as unknown as Record<string, unknown>).ok);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
