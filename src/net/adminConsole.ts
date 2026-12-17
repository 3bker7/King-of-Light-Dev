/**
 * Admin Console — Firestore I/O (katib 9b; real-dashboard rebuild
 * 2026-12-08, owner defects 2026-12-07 21:37–21:42).
 *
 * TRUTH CONTRACT (the rebuild's core): every action returns an
 * AdminActionResult. ok=true ONLY after the write commits AND a
 * read-back of the written doc verifies the expected state. Any
 * failure returns the real reason in plain Arabic — never a false
 * success, never a swallowed error dressed as another reason.
 * (Before: boolean returns conflated offline/not-developer/denied,
 * thrown errors escaped the UI handler leaving a stale success
 * message on screen, promo redemption wrote undefined-valued fields
 * that Firestore rejects and reported it as «الكود غير موجود», and
 * the player side read its subscription once per sign-in so an
 * activation was invisible until reload.)
 *
 * LISTENING (owner: dashboard «يسمع» قاعدة البيانات): the player
 * side subscribes to its own subscription + pricing + pinned
 * broadcast + unclaimed grants (4 bounded listeners, cleaned up on
 * sign-out); the dashboard subscribes while open to subscriptions /
 * codes / grants / audit / pricing / pinned. Kingdoms stay
 * fetch-on-open + explicit refresh (worldKingdoms churns on every
 * player save). Spark budget: listeners bill per changed doc only.
 *
 * Security: client identity gate is UX; Firestore rules §15
 * (isDeveloper email gate) are the enforcement. The §15 text in
 * FIRESTORE_RULES.md was HARDENED in the fix round (promo grant bound
 * to a fresh claim + exact code reward + deterministic grant id,
 * codes get-only for players, count step bound to a fresh claim) —
 * that text must be PUBLISHED in the Firebase Console before the
 * exploit it closes is actually closed live; this client alone does
 * not close it.
 */
import {
  ADMIN_AUDIT_LIMIT,
  ADMIN_CODES_LIMIT,
  ADMIN_GRANTS_LIMIT,
  ADMIN_KINGDOMS_LIMIT,
  buildAuditEntry,
  checkPromoEligibility,
  normalizePromoCode,
  PROMO_REFUSAL_AR,
  rewardLabelAr,
  sanitizeAdminGrant,
  sanitizeAuditEntry,
  sanitizePricingConfig,
  sanitizePromoCode,
  sanitizeSubscription,
  validateGrantReward,
  type AdminAuditEntry,
  type AdminGrant,
  type AdminKingdomRow,
  type AdminSubscription,
  type GrantReward,
  type PricingConfig,
  type PromoCode,
} from '../game/adminConsole';
import { isDeveloperAccount } from '../game/developer';
import {
  generatePromoCode,
  hasAdminClaim,
  isStrongPromoCode,
  PROMO_MAX_DIAMONDS_REWARD,
  PROMO_MAX_GOLD_REWARD,
  PROMO_MAX_REDEMPTIONS_CAP,
  PROMO_MAX_RESOURCE_REWARD,
  PROMO_MAX_VALIDITY_MS,
} from './auditSecurity';
import { getFirebaseServices } from './firebase';

export { generatePromoCode };

export interface AdminActor {
  uid: string;
  email: string | null;
  /** ID-token claims when the caller has them. AUD-17: a future
   *  server-minted `admin` claim passes this gate without the
   *  developer email; minting the claim is a server/console step. */
  claims?: Record<string, unknown> | null;
}

export type AdminActionResult<T = void> =
  | { ok: true; value: T; warningAr?: string }
  | { ok: false; code: string; reasonAr: string };

function fail<T = void>(code: string, reasonAr: string): AdminActionResult<T> {
  return { ok: false, code, reasonAr };
}

/** Map a Firestore/SDK error to its real Arabic reason. */
export function adminErrorAr(err: unknown): { code: string; reasonAr: string } {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code).replace(/^firestore\//, '')
      : 'unknown';
  switch (code) {
    case 'permission-denied':
      return { code, reasonAr: 'رفضت قاعدة البيانات العملية: هذا الحساب لا يملك\nصلاحية المطوّر في القواعد المنشورة.' };
    case 'unauthenticated':
      return { code, reasonAr: 'انتهت جلسة تسجيل الدخول — سجّل الدخول من جديد ثم حاول.' };
    case 'unavailable':
    case 'deadline-exceeded':
      return { code, reasonAr: 'تعذّر الوصول إلى قاعدة البيانات — تحقق من\nالاتصال وحاول من جديد.' };
    case 'not-found':
      return { code, reasonAr: 'السجل المطلوب غير موجود في قاعدة البيانات.' };
    case 'already-exists':
      return { code, reasonAr: 'هذا السجل موجود بالفعل.' };
    case 'invalid-argument':
      return { code, reasonAr: 'رفضت قاعدة البيانات البيانات المرسلة لأنها غير صالحة.' };
    case 'resource-exhausted':
      return { code, reasonAr: 'تجاوزت اللعبة حصة قاعدة البيانات اليومية مؤقتًا — حاول لاحقًا.' };
    default:
      return { code, reasonAr: 'حدث خطأ غير متوقع أثناء الاتصال بقاعدة البيانات\n— حاول من جديد.' };
  }
}

// ── Injectable DB adapter (real Firestore in production, fake in tests)
export interface AdminDocSnap {
  exists: boolean;
  data: Record<string, unknown> | null;
}
export interface AdminQuerySpec {
  collection: string;
  where?: Array<{ field: string; value: unknown }>;
  orderBy?: { field: string; direction: 'desc' | 'asc' };
  limit?: number;
}
export interface AdminTx {
  get(path: string): Promise<AdminDocSnap>;
  set(path: string, data: Record<string, unknown>): void;
  update(path: string, data: Record<string, unknown>): void;
}
export interface AdminDbAdapter {
  getDoc(path: string): Promise<AdminDocSnap>;
  setDoc(path: string, data: Record<string, unknown>): Promise<void>;
  updateDoc(path: string, data: Record<string, unknown>): Promise<void>;
  addDoc(collection: string, data: Record<string, unknown>): Promise<string>;
  queryDocs(spec: AdminQuerySpec): Promise<Array<{ id: string; data: Record<string, unknown> }>>;
  runTransaction<T>(fn: (tx: AdminTx) => Promise<T>): Promise<T>;
  newDocId(collection: string): string;
  onSnapshotDoc(
    path: string,
    cb: (snap: AdminDocSnap) => void,
    onError?: (err: unknown) => void
  ): () => void;
  onSnapshotQuery(
    spec: AdminQuerySpec,
    cb: (rows: Array<{ id: string; data: Record<string, unknown> }>) => void,
    onError?: (err: unknown) => void
  ): () => void;
}

async function realAdapter(): Promise<AdminDbAdapter | null> {
  const services = await getFirebaseServices();
  if (!services) return null;
  const fs = await import('firebase/firestore');
  const db = services.db;
  const ref = (path: string) => {
    const parts = path.split('/');
    return fs.doc(db, parts[0], ...parts.slice(1));
  };
  const buildQuery = (spec: AdminQuerySpec) => {
    const constraints = [
      ...(spec.where ?? []).map((w) => fs.where(w.field, '==', w.value)),
      ...(spec.orderBy ? [fs.orderBy(spec.orderBy.field, spec.orderBy.direction)] : []),
      fs.limit(spec.limit ?? 50),
    ];
    return fs.query(fs.collection(db, spec.collection), ...constraints);
  };
  const snapOf = (s: { exists(): boolean; data(): unknown }): AdminDocSnap => ({
    exists: s.exists(),
    data: s.exists() ? (s.data() as Record<string, unknown>) : null,
  });
  return {
    async getDoc(path) { return snapOf(await fs.getDoc(ref(path))); },
    async setDoc(path, data) { await fs.setDoc(ref(path), data); },
    async updateDoc(path, data) { await fs.updateDoc(ref(path), data); },
    async addDoc(collection, data) {
      const r = await fs.addDoc(fs.collection(db, collection), data);
      return r.id;
    },
    async queryDocs(spec) {
      const snap = await fs.getDocs(buildQuery(spec));
      return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
    },
    async runTransaction(fn) {
      return fs.runTransaction(db, async (tx) =>
        fn({
          get: async (path) => snapOf(await tx.get(ref(path))),
          set: (path, data) => { tx.set(ref(path), data); },
          update: (path, data) => { tx.update(ref(path), data); },
        })
      );
    },
    newDocId(collection) { return `${collection}/${fs.doc(fs.collection(db, collection)).id}`; },
    onSnapshotDoc(path, cb, onError) {
      return fs.onSnapshot(ref(path), (s) => cb(snapOf(s)), (e) => onError?.(e));
    },
    onSnapshotQuery(spec, cb, onError) {
      return fs.onSnapshot(
        buildQuery(spec),
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }))),
        (e) => onError?.(e)
      );
    },
  };
}

type Resolved =
  | { ok: true; db: AdminDbAdapter }
  | { ok: false; code: string; reasonAr: string };

async function resolveDb(injected?: AdminDbAdapter): Promise<Resolved> {
  if (injected) return { ok: true, db: injected };
  const db = await realAdapter().catch((e) => { throw e; });
  if (!db) {
    return { ok: false, code: 'offline', reasonAr: 'اللعبة في الوضع المحلي الآن — لا يوجد\nاتصال بقاعدة البيانات، فلا يمكن تنفيذ إجراءات الإدارة.' };
  }
  return { ok: true, db };
}

function requireDeveloper(actor: AdminActor): boolean {
  return isDeveloperAccount(actor.email) || hasAdminClaim(actor.claims);
}

/** AUD-23 reward ceilings, mirrored by grantRewardOk in rules. */
function rewardCapViolation(reward: GrantReward): string | null {
  if ((reward.gold ?? 0) > PROMO_MAX_GOLD_REWARD) {
    return `كمية الذهب تتجاوز الحد الآمن ${PROMO_MAX_GOLD_REWARD} في المنحة الواحدة.`;
  }
  if ((reward.diamonds ?? 0) > PROMO_MAX_DIAMONDS_REWARD) {
    return `عدد الماس يتجاوز الحد الآمن ${PROMO_MAX_DIAMONDS_REWARD} في المنحة الواحدة.`;
  }
  for (const qty of Object.values(reward.resources ?? {})) {
    if ((qty ?? 0) > PROMO_MAX_RESOURCE_REWARD) {
      return `كمية مورد تتجاوز الحد الآمن ${PROMO_MAX_RESOURCE_REWARD} في المنحة الواحدة.`;
    }
  }
  return null;
}
const NOT_DEV = 'هذا الإجراء لحساب المطوّر فقط.';

/** Deep-strip undefined so no write can ever carry a rejected field. */
function clean<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clean) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = clean(v);
    }
    return out as T;
  }
  return value;
}

async function audit(
  db: AdminDbAdapter,
  actor: AdminActor,
  entry: Omit<AdminAuditEntry, 'id' | 'createdAt' | 'actorEmail'>,
  now: number
): Promise<string | undefined> {
  try {
    await db.addDoc('adminLog', clean({ ...buildAuditEntry({ ...entry, actorEmail: actor.email ?? '' }, now) }));
    return undefined;
  } catch {
    return 'تم التنفيذ وتأكد في قاعدة البيانات، لكن تعذّر\nتسجيله في سجل التدقيق.';
  }
}

// ── Kingdom database view ───────────────────────────────────────────
function kingdomRow(uid: string, data: Record<string, unknown> | null): AdminKingdomRow {
  return {
    uid,
    nameAr: typeof data?.nameAr === 'string' ? data.nameAr : '',
    rulerName: typeof data?.rulerName === 'string' ? data.rulerName : '',
    level: null, // worldKingdoms publishes no level; shown as «—», never invented.
    population: typeof data?.population === 'number' ? data.population : 0,
    lastActiveAt: typeof data?.updatedAt === 'number' ? data.updatedAt : 0,
    subscription: null,
  };
}

export async function listAdminKingdoms(
  actor: AdminActor,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminKingdomRow[]>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    // Kingdoms only: subscriptions arrive via the dashboard listener
    // (ordered, capped) and verified action returns — re-querying them
    // here was a duplicate 50-read fetch (quota note, senior review).
    const kingdoms = await r.db.queryDocs({
      collection: 'worldKingdoms',
      orderBy: { field: 'updatedAt', direction: 'desc' },
      limit: ADMIN_KINGDOMS_LIMIT,
    });
    const rows = kingdoms.map((d) => kingdomRow(d.id, d.data));
    return { ok: true, value: rows };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, `تعذّر تحميل الممالك: ${reasonAr}`);
  }
}

/** Direct lookup by uid — search is not limited to the loaded page. */
export async function fetchKingdomByUid(
  actor: AdminActor,
  uid: string,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminKingdomRow | null>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  const target = uid.trim();
  if (!target) return fail('invalid', 'أدخل معرّف الحساب أولًا.');
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const [kingdom, sub] = await Promise.all([
      r.db.getDoc(`worldKingdoms/${target}`),
      r.db.getDoc(`adminSubscriptions/${target}`),
    ]);
    if (!kingdom.exists && !sub.exists) return { ok: true, value: null };
    const row = kingdomRow(target, kingdom.data);
    row.subscription = sub.exists ? sanitizeSubscription({ uid: target, ...sub.data }, target) : null;
    return { ok: true, value: row };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function readOwnSubscription(
  uid: string,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription | null>> {
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const snap = await r.db.getDoc(`adminSubscriptions/${uid}`);
    return { ok: true, value: snap.exists ? sanitizeSubscription({ uid, ...snap.data }, uid) : null };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

async function writeSubscription(
  actor: AdminActor,
  targetUid: string,
  patch: Partial<AdminSubscription>,
  auditEntry: { action: string; detailAr: string; oldValue?: string; newValue?: string },
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  if (!targetUid.trim()) return fail('invalid', 'اختر المملكة أولًا.');
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    // Read-modify-write inside ONE transaction: concurrent actions can
    // no longer clobber each other's fields (suspension silently lost
    // under a simultaneous PRO write, senior-review note).
    let next: AdminSubscription | null = null;
    await r.db.runTransaction(async (tx) => {
      const currentSnap = await tx.get(`adminSubscriptions/${targetUid}`);
      const current = currentSnap.exists
        ? sanitizeSubscription({ uid: targetUid, ...currentSnap.data }, targetUid)
        : null;
      next = {
        uid: targetUid,
        proActive: current?.proActive ?? false,
        proExpiresAt: current?.proExpiresAt ?? null,
        suspended: current?.suspended ?? false,
        roles: current?.roles ?? [],
        // Omit the key entirely while null: pre-hardening published
        // rules reject unknown subscription keys, and ordinary
        // PRO/suspend writes must keep working until publish.
        ...(current?.promoProRevokedAt ? { promoProRevokedAt: current.promoProRevokedAt } : {}),
        ...patch,
        updatedAt: now,
      };
      tx.set(`adminSubscriptions/${targetUid}`, clean({ ...next }));
    });
    if (!next) return fail('verify-failed', 'لم تؤكد قاعدة البيانات التغيير — حاول من جديد.');
    const expected: AdminSubscription = next;
    // Read-back: success is claimed only for state the DB confirms.
    const back = await r.db.getDoc(`adminSubscriptions/${targetUid}`);
    const verified = back.exists ? sanitizeSubscription({ uid: targetUid, ...back.data }, targetUid) : null;
    if (
      !verified ||
      verified.proActive !== expected.proActive ||
      verified.proExpiresAt !== expected.proExpiresAt ||
      verified.suspended !== expected.suspended ||
      (verified.promoProRevokedAt ?? null) !== (expected.promoProRevokedAt ?? null) ||
      JSON.stringify(verified.roles) !== JSON.stringify(expected.roles)
    ) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات التغيير عند إعادة القراءة\n— لم يُعتبر الإجراء منفّذًا. حاول من جديد.');
    }
    const warningAr = await audit(r.db, actor, { ...auditEntry, targetUid }, now);
    return { ok: true, value: verified, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export function setKingdomPro(
  actor: AdminActor,
  targetUid: string,
  proActive: boolean,
  proExpiresAt: number | null,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription>> {
  // Net-layer validation (blocker 5): a past/negative/non-finite expiry
  // is rejected outright — never a verified "success" that gives
  // nothing, and never a silent permanent.
  if (proExpiresAt !== null) {
    if (!Number.isFinite(proExpiresAt) || proExpiresAt <= now) {
      return Promise.resolve(fail('invalid', 'تاريخ انتهاء PRO يجب أن يكون في المستقبل\n— القيم السالبة أو الماضية مرفوضة ولا تعني\nدائمًا.'));
    }
    if (proExpiresAt > now + 3650 * 86400000) {
      return Promise.resolve(fail('invalid', 'مدة PRO أطول من 10 سنوات — تحقق من الرقم المدخل.'));
    }
  }
  return writeSubscription(
    actor, targetUid, { proActive, proExpiresAt },
    {
      action: proActive ? 'subscription.pro.activate' : 'subscription.pro.deactivate',
      detailAr: proActive
        ? `تفعيل PRO${proExpiresAt ? ` حتى ${new Date(proExpiresAt).toLocaleDateString('ar-EG')}` : ' (دائم)'}`
        : 'إيقاف PRO',
      newValue: proActive ? 'pro' : 'free',
    },
    now, injected
  );
}

/**
 * Revoke grant/code-delivered PRO (permanent included) for a kingdom.
 * Subscription PRO is separate (setKingdomPro). The player client
 * listens to its subscription and applies each revocation timestamp
 * once, so a later grant re-activates honestly. Requires the hardened
 * §15 rules published (promoProRevokedAt key); before publish the DB
 * refuses and that refusal is reported, never faked.
 */
export function revokePromoPro(
  actor: AdminActor,
  targetUid: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription>> {
  return writeSubscription(
    actor, targetUid, { promoProRevokedAt: now },
    {
      action: 'subscription.promoPro.revoke',
      detailAr: 'إلغاء PRO الممنوح بالمنح/الأكواد (الدائم أيضًا)',
      newValue: 'revoked',
    },
    now, injected
  );
}

export function setKingdomSuspended(
  actor: AdminActor,
  targetUid: string,
  suspended: boolean,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription>> {
  return writeSubscription(
    actor, targetUid, { suspended },
    {
      action: suspended ? 'kingdom.suspend' : 'kingdom.activate',
      detailAr: suspended ? 'تعليق المملكة' : 'إعادة تفعيل المملكة',
      newValue: suspended ? 'suspended' : 'active',
    },
    now, injected
  );
}

export function setKingdomRoles(
  actor: AdminActor,
  targetUid: string,
  roles: string[],
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminSubscription>> {
  const cleanRoles = [...new Set(roles.map((x) => x.trim()).filter(Boolean))].slice(0, 8);
  return writeSubscription(
    actor, targetUid, { roles: cleanRoles },
    { action: 'roles.set', detailAr: `أدوار الحساب: ${cleanRoles.join('، ') || 'بدون أدوار'}`, newValue: cleanRoles.join(',') },
    now, injected
  );
}

// ── Pricing config ──────────────────────────────────────────────────
export async function fetchPricingConfig(
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PricingConfig>> {
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const snap = await r.db.getDoc('adminConfig/pricing');
    return { ok: true, value: sanitizePricingConfig(snap.exists ? snap.data : null) };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function savePricingConfig(
  actor: AdminActor,
  config: PricingConfig,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PricingConfig>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  for (const v of [...Object.values(config.skinPricesDiamonds), ...Object.values(config.diamondPrices)]) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) {
      return fail('invalid', 'الأسعار يجب أن تكون أعدادًا صحيحة غير سالبة.');
    }
  }
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const next: PricingConfig = { ...config, updatedAt: now, updatedByEmail: actor.email ?? '' };
    await r.db.setDoc('adminConfig/pricing', clean({ ...next }));
    const back = await r.db.getDoc('adminConfig/pricing');
    const verified = sanitizePricingConfig(back.exists ? back.data : null);
    if (JSON.stringify(verified.skinPricesDiamonds) !== JSON.stringify(next.skinPricesDiamonds) ||
        JSON.stringify(verified.diamondPrices) !== JSON.stringify(next.diamondPrices)) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات الأسعار عند إعادة القراءة\n— لم تُعتبر محفوظة.');
    }
    const warningAr = await audit(r.db, actor, { action: 'pricing.update', detailAr: 'تعديل الأسعار من لوحة المطوّر' }, now);
    return { ok: true, value: verified, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

// ── Broadcast + pinned ──────────────────────────────────────────────
export async function publishAdminBroadcast(
  actor: AdminActor,
  title: string,
  body: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<{ id: string }>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  const t = title.trim();
  const b = body.trim();
  if (!t || !b) return fail('invalid', 'اكتب عنوان البث ونصّه أولًا.');
  if (t.length > 80) return fail('invalid', 'عنوان البث أطول من 80 حرفًا — قصّره.');
  if (b.length > 500) return fail('invalid', 'نص البث أطول من 500 حرف — قصّره.');
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const id = await r.db.addDoc('devNews', {
      title: t, body: b, createdAt: now, authorEmail: (actor.email ?? '').trim().toLowerCase(),
    });
    const back = await r.db.getDoc(`devNews/${id}`);
    if (!back.exists || back.data?.title !== t) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات نشر البث عند إعادة القراءة.');
    }
    const warningAr = await audit(r.db, actor, { action: 'broadcast.publish', detailAr: `بث: ${t}` }, now);
    return { ok: true, value: { id }, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function setPinnedBroadcast(
  actor: AdminActor,
  title: string,
  body: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<void>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  const t = title.trim();
  const b = body.trim();
  if (!t || !b) return fail('invalid', 'اكتب عنوان الرسالة المثبّتة ونصّها أولًا.');
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    await r.db.setDoc('adminConfig/broadcast', {
      pinnedTitle: t, pinnedBody: b, updatedAt: now, updatedByEmail: actor.email ?? '',
    });
    const back = await r.db.getDoc('adminConfig/broadcast');
    if (back.data?.pinnedTitle !== t || back.data?.pinnedBody !== b) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات الرسالة المثبّتة عند إعادة القراءة.');
    }
    const warningAr = await audit(r.db, actor, { action: 'broadcast.pin', detailAr: `رسالة مثبّتة: ${t}` }, now);
    return { ok: true, value: undefined, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function clearPinnedBroadcast(
  actor: AdminActor,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<void>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    await r.db.setDoc('adminConfig/broadcast', {
      pinnedTitle: '', pinnedBody: '', updatedAt: now, updatedByEmail: actor.email ?? '',
    });
    const back = await r.db.getDoc('adminConfig/broadcast');
    if (back.data?.pinnedTitle) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات إلغاء التثبيت عند إعادة القراءة.');
    }
    const warningAr = await audit(r.db, actor, { action: 'broadcast.unpin', detailAr: 'إلغاء تثبيت الرسالة' }, now);
    return { ok: true, value: undefined, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function fetchPinnedBroadcast(
  injected?: AdminDbAdapter
): Promise<AdminActionResult<{ title: string; body: string } | null>> {
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const snap = await r.db.getDoc('adminConfig/broadcast');
    const d = snap.data;
    if (!d || typeof d.pinnedTitle !== 'string' || !d.pinnedTitle) return { ok: true, value: null };
    return { ok: true, value: { title: d.pinnedTitle, body: typeof d.pinnedBody === 'string' ? d.pinnedBody : '' } };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

// ── Admin grants ────────────────────────────────────────────────────
export async function createAdminGrant(
  actor: AdminActor,
  targetUid: string,
  reward: GrantReward,
  labelAr: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<{ grantId: string }>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  if (!targetUid.trim()) return fail('invalid', 'اختر المملكة أولًا.');
  const invalid = validateGrantReward(reward) ?? rewardCapViolation(reward);
  if (invalid) return fail('invalid', invalid);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const id = await r.db.addDoc('adminGrants', clean({
      targetUid, source: 'admin', reward, labelAr,
      createdAt: now, createdByEmail: actor.email ?? '', claimedAt: null,
    }));
    const back = await r.db.getDoc(`adminGrants/${id}`);
    const verified = back.exists ? sanitizeAdminGrant({ id, ...back.data }) : null;
    if (
      !verified || verified.targetUid !== targetUid || verified.claimedAt !== null ||
      JSON.stringify(verified.reward) !== JSON.stringify(reward)
    ) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات المنحة عند إعادة القراءة\n— لم تُعتبر مرسلة.');
    }
    const warningAr = await audit(r.db, actor, {
      action: 'grant.create', targetUid,
      detailAr: `منحة مسجّلة: ${rewardLabelAr(reward)}`,
    }, now);
    return { ok: true, value: { grantId: id }, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

export async function listAdminGrants(
  actor: AdminActor,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminGrant[]>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const rows = await r.db.queryDocs({ collection: 'adminGrants', orderBy: { field: 'createdAt', direction: 'desc' }, limit: 50 });
    const out: AdminGrant[] = [];
    for (const d of rows) {
      const g = sanitizeAdminGrant({ id: d.id, ...d.data });
      if (g) out.push(g);
    }
    return { ok: true, value: out };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, `تعذّر تحميل المنح: ${reasonAr}`);
  }
}

/**
 * Claim unclaimed grants for uid: each flips claimedAt in a
 * transaction first; only committed claims are returned for the
 * caller to apply as recorded ledger events. Exactly once.
 */
export async function claimMyGrants(
  uid: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminGrant[]>> {
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const rows = await r.db.queryDocs({
      collection: 'adminGrants',
      where: [
        { field: 'targetUid', value: uid },
        { field: 'claimedAt', value: null },
      ],
      limit: ADMIN_GRANTS_LIMIT,
    });
    const claimed: AdminGrant[] = [];
    let warningAr: string | undefined;
    for (const d of rows) {
      // V3.364: referral grants are MANUAL («استلم الجائزة» press
      // in settings) — the auto-claim pump must never flip them.
      if (d.data?.source === 'referral') continue;
      try {
        const ok = await r.db.runTransaction(async (tx) => {
          const fresh = await tx.get(`adminGrants/${d.id}`);
          if (!fresh.exists || fresh.data?.claimedAt !== null) return false;
          tx.update(`adminGrants/${d.id}`, { claimedAt: now });
          return true;
        });
        if (!ok) continue;
        const g = sanitizeAdminGrant({ id: d.id, ...d.data, claimedAt: now });
        if (g) claimed.push(g);
      } catch (e) {
        warningAr = `تعذّر استلام إحدى المنح: ${adminErrorAr(e).reasonAr}`;
      }
    }
    return { ok: true, value: claimed, warningAr };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, reasonAr);
  }
}

// ── Promo codes ─────────────────────────────────────────────────────
export async function createPromoCode(
  actor: AdminActor,
  promo: Omit<PromoCode, 'redeemedCount' | 'createdAt' | 'createdByEmail'>,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PromoCode>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  const code = normalizePromoCode(promo.code);
  if (!code) return fail('invalid', 'اكتب الكود بحروف أو أرقام إنجليزية أولًا.');
  if (!isStrongPromoCode(code)) {
    // AUD-23: codes are bearer secrets players may guess at; short
    // memorable codes are refused for NEW codes (existing codes
    // keep redeeming). generatePromoCode() makes a compliant one.
    return fail(
      'invalid',
      'الكود الجديد يجب أن يكون 12 حرفًا أو\nرقمًا على الأقل، وفيه حروف وأرقام معًا، حتى\nلا يُخمَّن.'
    );
  }
  const invalid =
    validateGrantReward(promo.reward) ?? rewardCapViolation(promo.reward);
  if (invalid) return fail('invalid', invalid);
  if (promo.maxRedemptions === null) {
    return fail('invalid', 'حدّد أقصى عدد لمرات استخدام الكود — الكود بلا حد مرفوض.');
  }
  if (promo.expiresAt === null) {
    return fail('invalid', 'حدّد تاريخ انتهاء الكود — الكود بلا انتهاء مرفوض.');
  }
  // Net-layer validation (blocker 5): negative/zero max or validity is
  // rejected — only an explicit null means unlimited/no-expiry.
  if (!Number.isInteger(promo.maxRedemptions) || promo.maxRedemptions <= 0 ||
      promo.maxRedemptions > PROMO_MAX_REDEMPTIONS_CAP) {
    return fail('invalid', `أقصى عدد استخدامات يجب أن يكون بين 1 و${PROMO_MAX_REDEMPTIONS_CAP}.`);
  }
  if (!Number.isFinite(promo.expiresAt) || promo.expiresAt <= now ||
      promo.expiresAt > now + PROMO_MAX_VALIDITY_MS) {
    return fail('invalid', 'تاريخ انتهاء الكود يجب أن يكون في المستقبل\nوخلال سنة على الأكثر.');
  }
  if (promo.startsAt !== null && !Number.isFinite(promo.startsAt)) {
    return fail('invalid', 'تاريخ بدء الكود غير صالح.');
  }
  if (promo.startsAt !== null && promo.expiresAt !== null && promo.startsAt >= promo.expiresAt) {
    return fail('invalid', 'بدء الكود يجب أن يكون قبل انتهائه.');
  }
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    // Create-only transaction: re-creating a code must never wipe its
    // redemption count or reward under existing claim docs.
    const created = await r.db.runTransaction(async (tx) => {
      const existing = await tx.get(`codes/${code}`);
      if (existing.exists) return false;
      tx.set(`codes/${code}`, clean({
        ...promo, code,
        startsAt: promo.startsAt ?? null,
        redeemedCount: 0, createdAt: now, createdByEmail: actor.email ?? '',
      }));
      return true;
    });
    if (!created) {
      return fail('already-exists', `الكود ${code} موجود بالفعل — اختر كودًا مختلفًا\nحتى لا تضيع بيانات استخدامه.`);
    }
    const back = await r.db.getDoc(`codes/${code}`);
    const verified = back.exists ? sanitizePromoCode({ code, ...back.data }) : null;
    if (!verified || verified.redeemedCount !== 0 ||
        JSON.stringify(verified.reward) !== JSON.stringify(promo.reward)) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات إنشاء الكود عند إعادة القراءة.');
    }
    const warningAr = await audit(r.db, actor, {
      action: 'promo.create',
      detailAr: `إنشاء كود ${code}: ${rewardLabelAr(promo.reward)}`,
    }, now);
    return { ok: true, value: verified, warningAr };
  } catch (e) {
    const { code: errCode, reasonAr } = adminErrorAr(e);
    return fail(errCode, reasonAr);
  }
}

export async function listPromoCodes(
  actor: AdminActor,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PromoCode[]>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const rows = await r.db.queryDocs({ collection: 'codes', orderBy: { field: 'createdAt', direction: 'desc' }, limit: ADMIN_CODES_LIMIT });
    const out: PromoCode[] = [];
    for (const d of rows) {
      const c = sanitizePromoCode({ code: d.id, ...d.data });
      if (c) out.push(c);
    }
    return { ok: true, value: out };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, `تعذّر تحميل الأكواد: ${reasonAr}`);
  }
}

export async function setPromoCodeActive(
  actor: AdminActor,
  codeRaw: string,
  active: boolean,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PromoCode>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  const code = normalizePromoCode(codeRaw);
  if (!code) return fail('invalid', 'الكود غير صالح.');
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const before = await r.db.getDoc(`codes/${code}`);
    if (!before.exists) return fail('not-found', `الكود ${code} غير موجود في قاعدة البيانات.`);
    await r.db.updateDoc(`codes/${code}`, { active });
    const back = await r.db.getDoc(`codes/${code}`);
    const verified = back.exists ? sanitizePromoCode({ code, ...back.data }) : null;
    if (!verified || verified.active !== active) {
      return fail('verify-failed', 'لم تؤكد قاعدة البيانات حالة الكود عند إعادة القراءة.');
    }
    const warningAr = await audit(r.db, actor, {
      action: active ? 'promo.activate' : 'promo.deactivate',
      detailAr: `${active ? 'إعادة تفعيل' : 'إيقاف'} كود ${code}`,
    }, now);
    return { ok: true, value: verified, warningAr };
  } catch (e) {
    const { code: errCode, reasonAr } = adminErrorAr(e);
    return fail(errCode, reasonAr);
  }
}

/** Back-compat name; same verified path. */
export function deactivatePromoCode(
  actor: AdminActor,
  codeRaw: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<PromoCode>> {
  return setPromoCodeActive(actor, codeRaw, false, now, injected);
}

export type RedeemResult =
  | { ok: true; grant: AdminGrant | null; grants: AdminGrant[] }
  // grants is ALWAYS present: on a reward-pending failure it carries
  // every grant this redeem already flipped in the DB, so the caller
  // dispatches them instead of silently losing claimed rewards
  // (fix round 2: 21 unclaimed + redeem flipped 20, delivered none).
  | { ok: false; reason: string; reasonAr: string; grants: AdminGrant[] };

/**
 * ONE transaction: eligibility re-checked, claim doc created
 * (uniqueness), count +1, reward grant doc, audit entry. A DB error
 * is reported as itself — never disguised as 'not-found'.
 */
export async function redeemPromoCode(
  user: AdminActor,
  codeRaw: string,
  now: number,
  injected?: AdminDbAdapter
): Promise<RedeemResult> {
  const code = normalizePromoCode(codeRaw);
  if (!code) return { ok: false, reason: 'not-found', reasonAr: 'اكتب الكود أولًا.', grants: [] };
  let db: AdminDbAdapter;
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return { ok: false, reason: r.code, reasonAr: r.reasonAr, grants: [] };
    db = r.db;
  } catch (e) {
    const { code: c, reasonAr } = adminErrorAr(e);
    return { ok: false, reason: c, reasonAr, grants: [] };
  }
  // Deterministic grant id: the hardened §15 rules bind a promo grant
  // doc to exactly promo_{code}_{uid}, so one fresh claim can never
  // mint a second grant doc in the same (or any) transaction.
  const grantId = `promo_${code}_${user.uid}`;
  const grantPath = `adminGrants/${grantId}`;
  let outcome: { ok: boolean; reason: string };
  try {
    outcome = await db.runTransaction(async (tx) => {
      const codeSnap = await tx.get(`codes/${code}`);
      if (!codeSnap.exists) return { ok: false, reason: 'not-found' };
      const promo = sanitizePromoCode({ code, ...codeSnap.data });
      const claimSnap = await tx.get(`codes/${code}/claims/${user.uid}`);
      const eligibility = checkPromoEligibility(promo, claimSnap.exists, now);
      if (!eligibility.ok) return { ok: false, reason: eligibility.reason };
      if (!promo) return { ok: false, reason: 'not-found' };
      tx.set(`codes/${code}/claims/${user.uid}`, { uid: user.uid, code, claimedAt: now });
      tx.update(`codes/${code}`, { redeemedCount: promo.redeemedCount + 1 });
      tx.set(grantPath, clean({
        targetUid: user.uid,
        source: 'promo',
        // Write the reward EXACTLY as stored on the code doc: the
        // hardened rules require reward == codes/{code}.reward, and
        // sanitizing first could normalize a field away and break
        // that equality. Claiming sanitizes on the way in.
        reward: (codeSnap.data && typeof codeSnap.data.reward === 'object' && codeSnap.data.reward !== null)
          ? codeSnap.data.reward
          : promo.reward,
        labelAr: `مكافأة كود ترويجي (${code})`,
        createdAt: now,
        createdByEmail: promo.createdByEmail,
        claimedAt: null,
        promoCode: code,
      }));
      tx.set(db.newDocId('adminLog'), clean({
        actorEmail: user.email ?? '',
        action: 'promo.redeem',
        promoCode: code,
        targetUid: user.uid,
        detailAr: `استخدام كود ${code}: ${rewardLabelAr(promo.reward)}`,
        createdAt: now,
      }));
      return { ok: true, reason: '' };
    });
  } catch (e) {
    const { code: c, reasonAr } = adminErrorAr(e);
    return { ok: false, reason: c, reasonAr: `تعذّر استخدام الكود: ${reasonAr}`, grants: [] };
  }
  if (!outcome.ok) {
    const reasonAr =
      (PROMO_REFUSAL_AR as Record<string, string>)[outcome.reason] ?? 'تعذّر استخدام الكود.';
    return { ok: false, reason: outcome.reason, reasonAr, grants: [] };
  }
  // Delivery (blocker 2 + fix round 2): claim the promo grant BY ID
  // first, so a page of older unclaimed grants (claimMyGrants is
  // limit-20, unordered) can never push it out of the flipped set;
  // then page through the rest. EVERY grant flipped here is carried
  // on the result — success or reward-pending — and App dispatches
  // res.grants either way, so nothing claimed in the DB is lost.
  const delivered: AdminGrant[] = [];
  const deliveredIds = new Set<string>();
  const carry = (g: AdminGrant) => {
    if (!deliveredIds.has(g.id)) { deliveredIds.add(g.id); delivered.push(g); }
  };
  let promoGrant: AdminGrant | null = null;
  let promoAlreadyClaimed = false;
  try {
    const flipped = await db.runTransaction(async (tx) => {
      const fresh = await tx.get(grantPath);
      if (!fresh.exists || fresh.data?.targetUid !== user.uid) return null;
      if (fresh.data?.claimedAt !== null) return 'already' as const;
      tx.update(grantPath, { claimedAt: now });
      return sanitizeAdminGrant({ id: grantId, ...fresh.data, claimedAt: now });
    });
    if (flipped === 'already') promoAlreadyClaimed = true;
    else if (flipped) { promoGrant = flipped; carry(flipped); }
  } catch {
    // Promo grant stays unclaimed in the DB (not lost): the grants
    // listener / next claim delivers it. Fall through to carry any
    // other flipped grants on the pending result.
  }
  // Page the remaining unclaimed grants: a full page flipped with no
  // warning means more may sit beyond the limit; stop on a partial
  // page or any warning (failed rows stay unclaimed, never spin).
  for (;;) {
    const claimed = await claimMyGrants(user.uid, now, db);
    if (!claimed.ok) break;
    for (const g of claimed.value) carry(g);
    if (claimed.warningAr || claimed.value.length < ADMIN_GRANTS_LIMIT) break;
  }
  if (!promoGrant) {
    const found = delivered.find((g) => g.id === grantId);
    if (found) promoGrant = found;
  }
  if (!promoGrant && !promoAlreadyClaimed) {
    return {
      ok: false, reason: 'reward-pending', grants: delivered,
      reasonAr: 'سُجّل استخدام الكود، وستصلك المكافأة عند دخولك التالي.',
    };
  }
  // promoAlreadyClaimed: the grants listener (or another device)
  // flipped it first and owns its dispatch — do not re-dispatch it
  // here; grant is null and grants carries only what THIS call
  // flipped. Unflipped leftovers stay unclaimed for the listener.
  return { ok: true, grant: promoGrant, grants: delivered };
}

// ── Audit list ──────────────────────────────────────────────────────
export async function listAdminAudit(
  actor: AdminActor,
  injected?: AdminDbAdapter
): Promise<AdminActionResult<AdminAuditEntry[]>> {
  if (!requireDeveloper(actor)) return fail('not-developer', NOT_DEV);
  try {
    const r = await resolveDb(injected);
    if (!r.ok) return r;
    const rows = await r.db.queryDocs({ collection: 'adminLog', orderBy: { field: 'createdAt', direction: 'desc' }, limit: ADMIN_AUDIT_LIMIT });
    const out: AdminAuditEntry[] = [];
    for (const d of rows) {
      const e = sanitizeAuditEntry({ id: d.id, ...d.data });
      if (e) out.push(e);
    }
    return { ok: true, value: out };
  } catch (e) {
    const { code, reasonAr } = adminErrorAr(e);
    return fail(code, `تعذّر تحميل سجل التدقيق: ${reasonAr}`);
  }
}

// ── Live listening ──────────────────────────────────────────────────
export interface OwnAdminHandlers {
  onSubscription(sub: AdminSubscription | null): void;
  onPricing(config: PricingConfig): void;
  onPinned(pinned: { title: string; body: string } | null): void;
  onGrant(grant: AdminGrant): void;
  onError(reasonAr: string): void;
}

/**
 * Player-side live state: own subscription (PRO/suspension reflect
 * the moment the developer changes them), pricing, pinned message,
 * and unclaimed grants (claimed transactionally, then handed to the
 * caller to apply). Returns an unsubscribe for all listeners.
 */
export async function subscribeOwnAdminState(
  uid: string,
  handlers: OwnAdminHandlers,
  injected?: AdminDbAdapter
): Promise<() => void> {
  const r = await resolveDb(injected).catch((e) => {
    handlers.onError(adminErrorAr(e).reasonAr);
    return null;
  });
  if (!r || !r.ok) return () => {};
  const db = r.db;
  const err = (e: unknown) => handlers.onError(adminErrorAr(e).reasonAr);
  const unsubs: Array<() => void> = [
    db.onSnapshotDoc(`adminSubscriptions/${uid}`, (snap) => {
      handlers.onSubscription(
        snap.exists ? sanitizeSubscription({ uid, ...snap.data }, uid) : null
      );
    }, err),
    db.onSnapshotDoc('adminConfig/pricing', (snap) => {
      handlers.onPricing(sanitizePricingConfig(snap.exists ? snap.data : null));
    }, err),
    db.onSnapshotDoc('adminConfig/broadcast', (snap) => {
      const d = snap.data;
      handlers.onPinned(
        d && typeof d.pinnedTitle === 'string' && d.pinnedTitle
          ? { title: d.pinnedTitle, body: typeof d.pinnedBody === 'string' ? d.pinnedBody : '' }
          : null
      );
    }, err),
  ];
  const seenGrants = new Set<string>();
  let claiming = false;
  let queued = false;
  let latestRows: Array<{ id: string; data?: Record<string, unknown> }> = [];
  // Queue, never drop (blocker 3): a snapshot arriving while a claim is
  // in flight re-triggers the pump after it finishes, and the pump
  // loops while unseen rows remain. A failed claim stops the loop
  // (no hot retry) but the next snapshot re-triggers it.
  const pump = async (): Promise<void> => {
    if (claiming) { queued = true; return; }
    claiming = true;
    try {
      for (;;) {
        queued = false;
        // V3.364: referral rows are ready-to-claim, not auto-claim;
        // mark them seen so the pump does not spin on them. The
        // settings surface fetches and presses them manually.
        for (const row of latestRows) {
          if (row.data?.source === 'referral') seenGrants.add(row.id);
        }
        const fresh = latestRows.filter((row) => !seenGrants.has(row.id));
        if (!fresh.length) break;
        const res = await claimMyGrants(uid, Date.now(), db);
        if (!res.ok) { handlers.onError(res.reasonAr); break; }
        let progressed = false;
        for (const g of res.value) {
          if (seenGrants.has(g.id)) continue;
          seenGrants.add(g.id);
          progressed = true;
          handlers.onGrant(g);
        }
        if (res.warningAr) handlers.onError(res.warningAr);
        if (!progressed) break; // claim made no progress; next snapshot retries
      }
    } finally {
      claiming = false;
      if (queued) void pump();
    }
  };
  unsubs.push(
    db.onSnapshotQuery(
      {
        collection: 'adminGrants',
        where: [
          { field: 'targetUid', value: uid },
          { field: 'claimedAt', value: null },
        ],
        limit: ADMIN_GRANTS_LIMIT,
      },
      (rows) => {
        latestRows = rows;
        void pump();
      },
      err
    )
  );
  return () => { for (const u of unsubs) u(); };
}

export interface DashboardHandlers {
  onSubscriptions(subs: Map<string, AdminSubscription>): void;
  onCodes(codes: PromoCode[]): void;
  onGrants(grants: AdminGrant[]): void;
  onAudit(entries: AdminAuditEntry[]): void;
  onPricing(config: PricingConfig): void;
  onPinned(pinned: { title: string; body: string } | null): void;
  onError(reasonAr: string): void;
}

/** Dashboard live state while the panel is open (developer only). */
export async function subscribeAdminDashboard(
  actor: AdminActor,
  handlers: DashboardHandlers,
  injected?: AdminDbAdapter
): Promise<() => void> {
  if (!requireDeveloper(actor)) {
    handlers.onError(NOT_DEV);
    return () => {};
  }
  const r = await resolveDb(injected).catch((e) => {
    handlers.onError(adminErrorAr(e).reasonAr);
    return null;
  });
  if (!r || !r.ok) {
    if (r && !r.ok) handlers.onError(r.reasonAr);
    return () => {};
  }
  const db = r.db;
  const err = (e: unknown) => handlers.onError(adminErrorAr(e).reasonAr);
  const unsubs = [
    db.onSnapshotQuery({ collection: 'adminSubscriptions', orderBy: { field: 'updatedAt', direction: 'desc' }, limit: ADMIN_KINGDOMS_LIMIT }, (rows) => {
      const map = new Map<string, AdminSubscription>();
      for (const d of rows) {
        const s = sanitizeSubscription({ uid: d.id, ...d.data }, d.id);
        if (s) map.set(s.uid, s);
      }
      handlers.onSubscriptions(map);
    }, err),
    db.onSnapshotQuery({ collection: 'codes', orderBy: { field: 'createdAt', direction: 'desc' }, limit: ADMIN_CODES_LIMIT }, (rows) => {
      const out: PromoCode[] = [];
      for (const d of rows) {
        const c = sanitizePromoCode({ code: d.id, ...d.data });
        if (c) out.push(c);
      }
      handlers.onCodes(out);
    }, err),
    db.onSnapshotQuery({ collection: 'adminGrants', orderBy: { field: 'createdAt', direction: 'desc' }, limit: 50 }, (rows) => {
      const out: AdminGrant[] = [];
      for (const d of rows) {
        const g = sanitizeAdminGrant({ id: d.id, ...d.data });
        if (g) out.push(g);
      }
      handlers.onGrants(out);
    }, err),
    db.onSnapshotQuery({ collection: 'adminLog', orderBy: { field: 'createdAt', direction: 'desc' }, limit: ADMIN_AUDIT_LIMIT }, (rows) => {
      const out: AdminAuditEntry[] = [];
      for (const d of rows) {
        const e = sanitizeAuditEntry({ id: d.id, ...d.data });
        if (e) out.push(e);
      }
      handlers.onAudit(out);
    }, err),
    db.onSnapshotDoc('adminConfig/pricing', (snap) => {
      handlers.onPricing(sanitizePricingConfig(snap.exists ? snap.data : null));
    }, err),
    db.onSnapshotDoc('adminConfig/broadcast', (snap) => {
      const d = snap.data;
      handlers.onPinned(
        d && typeof d.pinnedTitle === 'string' && d.pinnedTitle
          ? { title: d.pinnedTitle, body: typeof d.pinnedBody === 'string' ? d.pinnedBody : '' }
          : null
      );
    }, err),
  ];
  return () => { for (const u of unsubs) u(); };
}
