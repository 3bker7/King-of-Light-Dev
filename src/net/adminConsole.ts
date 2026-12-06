/**
 * Admin Console — Firestore I/O (owner expansion 2026-12-06 13:41/13:43,
 * katib entry 9b). Spark discipline, same as devNews.ts:
 *  - Fetch-on-open ONLY: every function is a one-shot getDocs/getDoc with
 *    a capped limit. NO onSnapshot anywhere in this module.
 *  - Every admin WRITE is gated client-side by the developer identity
 *    (UX only) AND audited (adminLog) — the real enforcement is the
 *    staged Firestore rules (§15 in FIRESTORE_RULES.md): admin paths
 *    require request.auth.token.email == the developer account.
 *  - Grants are DOCS the target claims on load (claimMyGrants): the
 *    claim flips claimedAt in a transaction FIRST, and only then does
 *    the caller dispatch APPLY_RECORDED_GRANT locally — a grant can
 *    never be silently edited into a balance, and never claimed twice.
 *  - Promo redemption is ONE transaction: read codes/{code}, create
 *    codes/{code}/claims/{uid} (fails if it exists — uniqueness is the
 *    doc), increment redeemedCount, create the reward grant doc, write
 *    the audit entry. Any failed precondition aborts the whole thing.
 */
import {
  ADMIN_AUDIT_LIMIT,
  ADMIN_CODES_LIMIT,
  ADMIN_GRANTS_LIMIT,
  ADMIN_KINGDOMS_LIMIT,
  buildAuditEntry,
  checkPromoEligibility,
  normalizePromoCode,
  sanitizeAdminGrant,
  sanitizeAuditEntry,
  sanitizePricingConfig,
  sanitizePromoCode,
  sanitizeSubscription,
  type AdminAuditEntry,
  type AdminGrant,
  type AdminKingdomRow,
  type AdminSubscription,
  type GrantReward,
  type PricingConfig,
  type PromoCode,
} from '../game/adminConsole';
import { isDeveloperAccount } from '../game/developer';
import { publishDevNews, getDevNewsStore } from './devNews';
import { getFirebaseServices } from './firebase';

async function fs() {
  return import('firebase/firestore');
}

export interface AdminActor {
  uid: string;
  email: string | null;
}

function requireDeveloper(actor: AdminActor): boolean {
  return isDeveloperAccount(actor.email);
}

// ── Audit ───────────────────────────────────────────────────────────
export async function writeAdminAudit(
  actor: AdminActor,
  entry: Omit<AdminAuditEntry, 'id' | 'createdAt' | 'actorEmail'>,
  now: number
): Promise<void> {
  const services = await getFirebaseServices();
  if (!services) return;
  const { addDoc, collection } = await fs();
  await addDoc(collection(services.db, 'adminLog'), {
    ...buildAuditEntry({ ...entry, actorEmail: actor.email ?? '' }, now),
  });
}

export async function listAdminAudit(actor: AdminActor): Promise<AdminAuditEntry[]> {
  if (!requireDeveloper(actor)) return [];
  const services = await getFirebaseServices();
  if (!services) return [];
  const { collection, getDocs, limit, orderBy, query } = await fs();
  const snap = await getDocs(
    query(collection(services.db, 'adminLog'), orderBy('createdAt', 'desc'), limit(ADMIN_AUDIT_LIMIT))
  );
  const out: AdminAuditEntry[] = [];
  for (const d of snap.docs) {
    const clean = sanitizeAuditEntry({ id: d.id, ...(d.data() as Record<string, unknown>) });
    if (clean) out.push(clean);
  }
  return out;
}

// ── Kingdom database view (worldKingdoms summaries + subscriptions) ─
export async function listAdminKingdoms(actor: AdminActor): Promise<AdminKingdomRow[]> {
  if (!requireDeveloper(actor)) return [];
  const services = await getFirebaseServices();
  if (!services) return [];
  const { collection, getDocs, limit, orderBy, query } = await fs();
  const snap = await getDocs(
    query(collection(services.db, 'worldKingdoms'), orderBy('updatedAt', 'desc'), limit(ADMIN_KINGDOMS_LIMIT))
  );
  const rows: AdminKingdomRow[] = [];
  for (const d of snap.docs) {
    const data = d.data() as Record<string, unknown>;
    rows.push({
      uid: d.id,
      nameAr: typeof data.nameAr === 'string' ? data.nameAr : '',
      rulerName: typeof data.rulerName === 'string' ? data.rulerName : '',
      level: null, // worldKingdoms publishes no level field; the console shows '—' rather than inventing one.
      population: typeof data.population === 'number' ? data.population : 0,
      lastActiveAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
      subscription: null,
    });
  }
  // One capped subscriptions read, merged by uid (no per-row reads).
  const subSnap = await getDocs(query(collection(services.db, 'adminSubscriptions'), limit(ADMIN_KINGDOMS_LIMIT)));
  const subs = new Map<string, AdminSubscription>();
  for (const d of subSnap.docs) {
    const s = sanitizeSubscription({ uid: d.id, ...(d.data() as Record<string, unknown>) }, d.id);
    if (s) subs.set(s.uid, s);
  }
  for (const row of rows) row.subscription = subs.get(row.uid) ?? null;
  return rows;
}

export async function readOwnSubscription(uid: string): Promise<AdminSubscription | null> {
  const services = await getFirebaseServices();
  if (!services) return null;
  const { doc, getDoc } = await fs();
  const snap = await getDoc(doc(services.db, 'adminSubscriptions', uid));
  if (!snap.exists()) return null;
  return sanitizeSubscription({ uid, ...(snap.data() as Record<string, unknown>) }, uid);
}

async function writeSubscription(
  actor: AdminActor,
  targetUid: string,
  patch: Partial<AdminSubscription>,
  audit: { action: string; detailAr: string; oldValue?: string; newValue?: string },
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, setDoc } = await fs();
  const current = await readOwnSubscription(targetUid);
  const next: AdminSubscription = {
    uid: targetUid,
    proActive: current?.proActive ?? false,
    proExpiresAt: current?.proExpiresAt ?? null,
    suspended: current?.suspended ?? false,
    roles: current?.roles ?? [],
    ...patch,
    updatedAt: now,
  };
  await setDoc(doc(services.db, 'adminSubscriptions', targetUid), next);
  await writeAdminAudit(actor, { ...audit, targetUid }, now);
  return true;
}

export function setKingdomPro(
  actor: AdminActor,
  targetUid: string,
  proActive: boolean,
  proExpiresAt: number | null,
  now: number
): Promise<boolean> {
  return writeSubscription(
    actor,
    targetUid,
    { proActive, proExpiresAt },
    {
      action: proActive ? 'subscription.pro.activate' : 'subscription.pro.deactivate',
      detailAr: proActive ? 'تفعيل PRO لمملكة' : 'إيقاف PRO لمملكة',
      oldValue: proActive ? 'free' : 'pro',
      newValue: proActive ? 'pro' : 'free',
    },
    now
  );
}

export function setKingdomSuspended(
  actor: AdminActor,
  targetUid: string,
  suspended: boolean,
  now: number
): Promise<boolean> {
  return writeSubscription(
    actor,
    targetUid,
    { suspended },
    {
      action: suspended ? 'kingdom.suspend' : 'kingdom.activate',
      detailAr: suspended ? 'تعليق (إغلاق) مملكة' : 'تفعيل مملكة',
      oldValue: suspended ? 'active' : 'suspended',
      newValue: suspended ? 'suspended' : 'active',
    },
    now
  );
}

export function setKingdomRoles(
  actor: AdminActor,
  targetUid: string,
  roles: string[],
  now: number
): Promise<boolean> {
  return writeSubscription(
    actor,
    targetUid,
    { roles: roles.slice(0, 8) },
    {
      action: 'roles.set',
      detailAr: 'تعديل صلاحيات/أدوار حساب',
      newValue: roles.join(','),
    },
    now
  );
}

// ── Pricing config ──────────────────────────────────────────────────
export async function fetchPricingConfig(): Promise<PricingConfig> {
  const services = await getFirebaseServices();
  if (!services) return sanitizePricingConfig(null);
  const { doc, getDoc } = await fs();
  const snap = await getDoc(doc(services.db, 'adminConfig', 'pricing'));
  return sanitizePricingConfig(snap.exists() ? snap.data() : null);
}

export async function savePricingConfig(
  actor: AdminActor,
  config: PricingConfig,
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, setDoc } = await fs();
  const next: PricingConfig = { ...config, updatedAt: now, updatedByEmail: actor.email ?? '' };
  await setDoc(doc(services.db, 'adminConfig', 'pricing'), next);
  await writeAdminAudit(
    actor,
    { action: 'pricing.update', detailAr: 'تعديل أسعار الماس/الحزم من لوحة المطوّر' },
    now
  );
  return true;
}

// ── Broadcasts: existing devNews stream + pinned message ────────────
export async function publishAdminBroadcast(
  actor: AdminActor,
  title: string,
  body: string,
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const store = await getDevNewsStore();
  const res = await publishDevNews(store, { email: actor.email, title, body });
  if (!res.ok) return false;
  await writeAdminAudit(actor, { action: 'broadcast.publish', detailAr: `بث: ${title}` }, now);
  return true;
}

/** The pinned message lives in adminConfig/broadcast and is read at load by every client. */
export async function setPinnedBroadcast(
  actor: AdminActor,
  title: string,
  body: string,
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, setDoc } = await fs();
  await setDoc(doc(services.db, 'adminConfig', 'broadcast'), {
    pinnedTitle: title,
    pinnedBody: body,
    updatedAt: now,
    updatedByEmail: actor.email ?? '',
  });
  await writeAdminAudit(actor, { action: 'broadcast.pin', detailAr: `رسالة مثبّتة: ${title}` }, now);
  return true;
}

export async function fetchPinnedBroadcast(): Promise<{ title: string; body: string } | null> {
  const services = await getFirebaseServices();
  if (!services) return null;
  const { doc, getDoc } = await fs();
  const snap = await getDoc(doc(services.db, 'adminConfig', 'broadcast'));
  if (!snap.exists()) return null;
  const d = snap.data() as Record<string, unknown>;
  if (typeof d.pinnedTitle !== 'string' || typeof d.pinnedBody !== 'string') return null;
  if (!d.pinnedTitle) return null;
  return { title: d.pinnedTitle, body: d.pinnedBody };
}

// ── Admin grants ────────────────────────────────────────────────────
export async function createAdminGrant(
  actor: AdminActor,
  targetUid: string,
  reward: GrantReward,
  labelAr: string,
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { addDoc, collection } = await fs();
  await addDoc(collection(services.db, 'adminGrants'), {
    targetUid,
    source: 'admin',
    reward,
    labelAr,
    createdAt: now,
    createdByEmail: actor.email ?? '',
    claimedAt: null,
  });
  await writeAdminAudit(
    actor,
    { action: 'grant.create', targetUid, detailAr: `منحة إدارية مسجّلة: ${labelAr}` },
    now
  );
  return true;
}

/**
 * CLAIM MECHANISM (precise): on load, the signed-in client queries
 * adminGrants where targetUid == own uid AND claimedAt == null (capped
 * at ADMIN_GRANTS_LIMIT). For each doc, a transaction re-reads it and
 * sets claimedAt = now ONLY if still null (a second claim aborts).
 * Only after that transaction commits does this function return the
 * grant, and the caller dispatches APPLY_RECORDED_GRANT — the reducer
 * additionally replay-guards by grant id. So a grant lands exactly
 * once, as a recorded ledger event, never as a silent balance edit.
 */
export async function claimMyGrants(uid: string, now: number): Promise<AdminGrant[]> {
  const services = await getFirebaseServices();
  if (!services) return [];
  const { collection, doc, getDocs, limit, query, runTransaction, where } = await fs();
  const snap = await getDocs(
    query(
      collection(services.db, 'adminGrants'),
      where('targetUid', '==', uid),
      where('claimedAt', '==', null),
      limit(ADMIN_GRANTS_LIMIT)
    )
  );
  const claimed: AdminGrant[] = [];
  for (const d of snap.docs) {
    const ref = doc(services.db, 'adminGrants', d.id);
    const ok = await runTransaction(services.db, async (tx) => {
      const fresh = await tx.get(ref);
      if (!fresh.exists()) return false;
      if ((fresh.data() as Record<string, unknown>).claimedAt !== null) return false;
      tx.update(ref, { claimedAt: now });
      return true;
    }).catch(() => false);
    if (!ok) continue;
    const clean = sanitizeAdminGrant({ id: d.id, ...(d.data() as Record<string, unknown>), claimedAt: now });
    if (clean) claimed.push(clean);
  }
  return claimed;
}

// ── Promo codes ─────────────────────────────────────────────────────
export async function createPromoCode(
  actor: AdminActor,
  promo: Omit<PromoCode, 'redeemedCount' | 'createdAt' | 'createdByEmail'>,
  now: number
): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, setDoc } = await fs();
  const code = normalizePromoCode(promo.code);
  if (!code) return false;
  await setDoc(doc(services.db, 'codes', code), {
    ...promo,
    code,
    redeemedCount: 0,
    createdAt: now,
    createdByEmail: actor.email ?? '',
  });
  await writeAdminAudit(actor, { action: 'promo.create', detailAr: `إنشاء كود ترويجي: ${code}` }, now);
  return true;
}

export async function listPromoCodes(actor: AdminActor): Promise<PromoCode[]> {
  if (!requireDeveloper(actor)) return [];
  const services = await getFirebaseServices();
  if (!services) return [];
  const { collection, getDocs, limit, orderBy, query } = await fs();
  const snap = await getDocs(
    query(collection(services.db, 'codes'), orderBy('createdAt', 'desc'), limit(ADMIN_CODES_LIMIT))
  );
  const out: PromoCode[] = [];
  for (const d of snap.docs) {
    const clean = sanitizePromoCode({ code: d.id, ...(d.data() as Record<string, unknown>) });
    if (clean) out.push(clean);
  }
  return out;
}

export async function deactivatePromoCode(actor: AdminActor, codeRaw: string, now: number): Promise<boolean> {
  if (!requireDeveloper(actor)) return false;
  const services = await getFirebaseServices();
  if (!services) return false;
  const { doc, updateDoc } = await fs();
  const code = normalizePromoCode(codeRaw);
  await updateDoc(doc(services.db, 'codes', code), { active: false });
  await writeAdminAudit(actor, { action: 'promo.deactivate', detailAr: `إيقاف كود ترويجي: ${code}` }, now);
  return true;
}

export type RedeemResult =
  | { ok: true; grant: AdminGrant }
  | { ok: false; reason: string };

/**
 * ONE transaction: read the code, refuse if the claim doc exists /
 * window closed / count exhausted (checkPromoEligibility), create
 * codes/{code}/claims/{uid}, increment redeemedCount, create the
 * reward as an adminGrants doc (source 'promo', claimedAt null — the
 * caller then runs the normal claim path so the reward lands as a
 * recorded ledger event), and append the audit entry.
 */
export async function redeemPromoCode(
  user: AdminActor,
  codeRaw: string,
  now: number
): Promise<RedeemResult> {
  const services = await getFirebaseServices();
  if (!services) return { ok: false, reason: 'offline' };
  const { collection, doc, runTransaction } = await fs();
  const code = normalizePromoCode(codeRaw);
  if (!code) return { ok: false, reason: 'not-found' };
  const codeRef = doc(services.db, 'codes', code);
  const claimRef = doc(services.db, 'codes', code, 'claims', user.uid);
  const grantsCol = collection(services.db, 'adminGrants');
  const auditCol = collection(services.db, 'adminLog');
  let grantId = '';
  const result: { ok: boolean; reason: string } = await runTransaction(services.db, async (tx) => {
    const codeSnap = await tx.get(codeRef);
    if (!codeSnap.exists()) return { ok: false as const, reason: 'not-found' };
    const promo = sanitizePromoCode({ code, ...(codeSnap.data() as Record<string, unknown>) });
    const claimSnap = await tx.get(claimRef);
    const eligibility = checkPromoEligibility(promo, claimSnap.exists(), now);
    if (!eligibility.ok) return { ok: false as const, reason: eligibility.reason };
    if (!promo) return { ok: false as const, reason: 'not-found' };
    tx.set(claimRef, { uid: user.uid, code, claimedAt: now });
    tx.update(codeRef, { redeemedCount: promo.redeemedCount + 1 });
    const grantRef = doc(grantsCol);
    grantId = grantRef.id;
    tx.set(grantRef, {
      targetUid: user.uid,
      source: 'promo',
      reward: promo.reward,
      labelAr: `مكافأة كود ترويجي (${code})`,
      createdAt: now,
      createdByEmail: promo.createdByEmail,
      claimedAt: null,
      promoCode: code,
    });
    const auditRef = doc(auditCol);
    tx.set(auditRef, {
      actorEmail: user.email ?? '',
      action: 'promo.redeem',
      targetUid: user.uid,
      detailAr: `استخدام كود ترويجي: ${code}`,
      createdAt: now,
    });
    return { ok: true as const, reason: '' };
  }).catch(() => ({ ok: false as const, reason: 'not-found' }));
  if (!result.ok) return { ok: false, reason: result.reason };
  const grants = await claimMyGrants(user.uid, now);
  const grant = grants.find((g) => g.id === grantId) ?? grants[0];
  if (!grant) return { ok: false, reason: 'not-found' };
  return { ok: true, grant };
}
