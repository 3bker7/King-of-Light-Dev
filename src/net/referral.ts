// V3.364 — referral Firestore I/O. Candidate rules are NOT
// published yet: every write path here is behind
// REFERRAL_RULES_PUBLISHED (src/game/referral.ts) and App does
// not call registration while the gate is closed, so the live
// published rules never see a referral write. When Ahmed
// publishes the candidate and the gate flips, registration is
// ONE transaction: referralClaims/{invitee} (create-only) +
// referralStats/{inviter} daily step (cap 10, server day) +
// the invitee's FIRST cloudKingdoms doc + both fixed grants
// ready-to-claim. Payout stays manual: claimReferralGrant flips
// claimedAt transactionally, then App applies the recorded
// grant through the reducer (ledger 'gift', no treasury debit).
import {
  sanitizeAdminGrant,
  type AdminGrant,
} from '../game/adminConsole';
import {
  PENDING_REFERRAL_KEY,
  REFERRAL_DAILY_CAP,
  REFERRAL_INVITEE_LABEL_AR,
  REFERRAL_INVITEE_REWARD,
  REFERRAL_INVITER_LABEL_AR,
  REFERRAL_INVITER_REWARD,
  REFERRAL_RULES_PUBLISHED,
  referralGrantId,
  sanitizeReferralRef,
} from '../game/referral';
import type { GameState } from '../game/types';
import { buildCloudSavePayload } from './cloudSync';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';

/** Capture ?ref=<uid> on open: store it locally and strip it
 *  from the URL. It stays pending until sign-in; a guest visit
 *  records nothing server-side and earns nothing. */
export function captureReferralRefFromUrl(): string | null {
  try {
    const url = new URL(window.location.href);
    const ref = sanitizeReferralRef(url.searchParams.get('ref'));
    if (url.searchParams.has('ref')) {
      url.searchParams.delete('ref');
      window.history.replaceState(null, '', url.toString());
    }
    if (ref) {
      try { localStorage.setItem(PENDING_REFERRAL_KEY, ref); } catch { /* private mode */ }
    }
    return ref;
  } catch {
    return null;
  }
}

export function readPendingReferralRef(): string | null {
  try {
    return sanitizeReferralRef(localStorage.getItem(PENDING_REFERRAL_KEY));
  } catch {
    return null;
  }
}

export function clearPendingReferralRef(): void {
  try { localStorage.removeItem(PENDING_REFERRAL_KEY); } catch { /* ignore */ }
}

export type ReferralRegistrationResult =
  | { status: 'registered' }
  | { status: 'none' }
  | { status: 'rejected'; reasonAr: string }
  | { status: 'failed'; reasonAr: string };

/**
 * Register the pending referral at the invitee's first signed-in
 * entry. MUST run before any cloud-save upload creates
 * cloudKingdoms/{uid} — the transaction creates that first doc
 * itself, which is what stops old players harvesting the
 * invitee reward. Pre-reads only choose the honest reason; the
 * candidate rules re-judge everything inside the transaction.
 */
export async function registerPendingReferral(
  user: { uid: string; email: string | null },
  state: GameState,
): Promise<ReferralRegistrationResult> {
  const inviterUid = readPendingReferralRef();
  if (!inviterUid) return { status: 'none' };
  if (!REFERRAL_RULES_PUBLISHED || !isOnlineWorldEnabled()) {
    // Gate closed: keep the ref pending, write nothing.
    return { status: 'none' };
  }
  if (inviterUid === user.uid) {
    clearPendingReferralRef();
    return {
      status: 'rejected',
      reasonAr: 'رابط الدعوة ده رابطك أنت، فمفيش دعوة اتسجلت.',
    };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) {
      return { status: 'failed', reasonAr: 'تعذر تسجيل الدعوة دلوقتي — حاول تاني بعد تسجيل الدخول.' };
    }
    const fs = await import('firebase/firestore');
    const db = services.db;
    const claimRef = fs.doc(db, 'referralClaims', user.uid);
    const cloudRef = fs.doc(db, 'cloudKingdoms', user.uid);
    const inviterRef = fs.doc(db, 'worldKingdoms', inviterUid);
    const statsRef = fs.doc(db, 'referralStats', inviterUid);
    const [claimSnap, cloudSnap, inviterSnap, statsSnap] = await Promise.all([
      fs.getDoc(claimRef), fs.getDoc(cloudRef),
      fs.getDoc(inviterRef), fs.getDoc(statsRef),
    ]);
    if (claimSnap.exists()) {
      clearPendingReferralRef();
      return {
        status: 'rejected',
        reasonAr: 'الدعوة بتتسجل مرة واحدة بس لكل حساب، وحسابك مسجل قبل كده.',
      };
    }
    if (cloudSnap.exists()) {
      clearPendingReferralRef();
      return {
        status: 'rejected',
        reasonAr: 'جائزة المدعو للحساب الجديد بس، وحسابك عنده مملكة سحابية من قبل، فمفيش دعوة اتسجلت.',
      };
    }
    if (!inviterSnap.exists()) {
      clearPendingReferralRef();
      return {
        status: 'rejected',
        reasonAr: 'رابط الدعوة مش مربوط بمملكة موجودة، فمفيش دعوة اتسجلت.',
      };
    }
    const today = Math.floor(Date.now() / 86400000);
    const stats = statsSnap.exists() ? statsSnap.data() : null;
    const todayCount = stats && stats.day === today
      && typeof stats.count === 'number' ? stats.count : 0;
    if (todayCount >= REFERRAL_DAILY_CAP) {
      clearPendingReferralRef();
      return {
        status: 'rejected',
        reasonAr: `الداعي وصل حد ${REFERRAL_DAILY_CAP} دعوات النهارده، فالدعوة ما اتسجلتش.`,
      };
    }
    const payload = buildCloudSavePayload(state, Date.now());
    const now = Date.now();
    await fs.runTransaction(db, async (tx) => {
      const freshStats = await tx.get(statsRef);
      const fresh = freshStats.exists() ? freshStats.data() : null;
      const count = fresh && fresh.day === today
        && typeof fresh.count === 'number' ? fresh.count + 1 : 1;
      tx.set(claimRef, {
        inviterUid, createdAt: fs.serverTimestamp(),
      });
      tx.set(statsRef, { inviterUid, day: today, count });
      // First cloud kingdom, exact rules shape (no progressSeconds).
      tx.set(cloudRef, {
        saveJson: payload.saveJson,
        updatedAt: payload.updatedAt,
        totalMonths: payload.totalMonths,
      });
      tx.set(fs.doc(db, 'adminGrants', referralGrantId(user.uid, 'invitee')), {
        targetUid: user.uid, source: 'referral',
        reward: { ...REFERRAL_INVITEE_REWARD },
        labelAr: REFERRAL_INVITEE_LABEL_AR,
        createdAt: now, createdByEmail: user.email ?? '', claimedAt: null,
      });
      tx.set(fs.doc(db, 'adminGrants', referralGrantId(user.uid, 'inviter')), {
        targetUid: inviterUid, source: 'referral',
        reward: { ...REFERRAL_INVITER_REWARD },
        labelAr: REFERRAL_INVITER_LABEL_AR,
        createdAt: now, createdByEmail: user.email ?? '', claimedAt: null,
      });
    });
    clearPendingReferralRef();
    return { status: 'registered' };
  } catch {
    // Rules refused (cap race, unverified/non-Google account, a
    // kingdom created meanwhile) or the network failed. Say so
    // plainly; never claim a registration that did not commit.
    return {
      status: 'failed',
      reasonAr: 'الدعوة ما اتسجلتش: لازم حساب Google ببريد موثّق وأول مملكة سحابية للحساب، وحد الداعي اليومي ما يكونش اكتمل.',
    };
  }
}

export interface ReferralState {
  invitedCount: number | null;
  readyGrants: AdminGrant[];
}

/** Invited count + my ready-to-claim referral grants. Null count
 *  means the read was not confirmed — never a fabricated zero. */
export async function fetchReferralState(uid: string): Promise<ReferralState> {
  if (!REFERRAL_RULES_PUBLISHED || !isOnlineWorldEnabled() || !uid) {
    return { invitedCount: null, readyGrants: [] };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { invitedCount: null, readyGrants: [] };
    const fs = await import('firebase/firestore');
    const db = services.db;
    const [claimsCount, grantsSnap] = await Promise.all([
      // V3.438 AUD-18: server aggregate count, not 1000 claim reads
      // that silently capped the invited total.
      fs.getCountFromServer(fs.query(
        fs.collection(db, 'referralClaims'),
        fs.where('inviterUid', '==', uid),
      )),
      fs.getDocs(fs.query(
        fs.collection(db, 'adminGrants'),
        fs.where('targetUid', '==', uid),
        fs.where('claimedAt', '==', null),
        fs.limit(100),
      )),
    ]);
    const readyGrants = grantsSnap.docs
      .map((d) => sanitizeAdminGrant({ id: d.id, ...d.data() }))
      .filter((g): g is AdminGrant => !!g && g.source === 'referral');
    return { invitedCount: claimsCount.data().count, readyGrants };
  } catch {
    return { invitedCount: null, readyGrants: [] };
  }
}

/** The manual press: flip claimedAt transactionally (once only,
 *  enforced by rules), return the grant for the reducer to apply
 *  as a recorded ledger event. Null = already claimed / refused. */
export async function claimReferralGrant(
  uid: string,
  grantId: string,
): Promise<AdminGrant | null> {
  if (!REFERRAL_RULES_PUBLISHED || !isOnlineWorldEnabled()) return null;
  try {
    const services = await getFirebaseServices();
    if (!services) return null;
    const fs = await import('firebase/firestore');
    const db = services.db;
    const ref = fs.doc(db, 'adminGrants', grantId);
    const now = Date.now();
    return await fs.runTransaction(db, async (tx) => {
      const fresh = await tx.get(ref);
      if (!fresh.exists()) return null;
      const data = fresh.data();
      if (data.targetUid !== uid || data.source !== 'referral'
        || data.claimedAt !== null) return null;
      tx.update(ref, { claimedAt: now });
      return sanitizeAdminGrant({ id: grantId, ...data, claimedAt: now });
    });
  } catch {
    return null;
  }
}
