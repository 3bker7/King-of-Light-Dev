// Admin Console — pure logic (owner expansion 2026-12-06 13:41 + 13:43
// + 14:51 + 14:54, katib entry 9b items 1–12).
//
// PURE module: no Firebase, no React, no Date.now / Math.random inside
// decision functions (callers pass `now`). Firestore I/O lives in
// src/net/adminConsole.ts; the panel in src/components/AdminConsolePanel.tsx.
//
// Conservation law: admin/promo money NEVER edits a balance silently.
// A grant is a Firestore doc (adminGrants/{id}) the TARGET client claims
// on load; claiming applies it through applyRecordedGrant() below, which
// appends an explicit gold-ledger entry (kind 'gift', labelled as an
// admin/promo grant) — the same ledger every other gold movement uses,
// so the conservation meter sees it. Diamonds have NO held balance in
// this tree (they are only a price currency on theme packages), so a
// Diamond grant is recorded as a grant doc + a ledger-visible label entry
// of amount 0 gold and, on claim, grants package ownership credit via
// the recorded `diamondCredit` counter on the grant-application slice —
// it never invents a wallet field in GameState.

import { appendGoldLedgerEntry } from './goldLedger';
import { diamondsCountAr, sinceDaysCountAr, unitsCountAr } from './countNounAr';
import { THEME_PACKAGES } from './themePackages';
import type { PackageId } from './themePackages';
import type { LedgerEntry, ResourceKey } from './types';

// ── Collections / caps (quota discipline: fetch-on-open, capped) ────
export const ADMIN_KINGDOMS_LIMIT = 50;
export const ADMIN_AUDIT_LIMIT = 50;
export const ADMIN_CODES_LIMIT = 50;
export const ADMIN_GRANTS_LIMIT = 20;

export const ADMIN_COLLECTIONS = {
  subscriptions: 'adminSubscriptions',
  pricingConfig: 'adminConfig', // doc id 'pricing'
  grants: 'adminGrants',
  auditLog: 'adminLog',
  codes: 'codes', // codes/{code}/claims/{uid}
} as const;

// ── Subscriptions / kingdom control / roles ─────────────────────────
export interface AdminSubscription {
  uid: string;
  proActive: boolean;
  /** Epoch ms; PRO lapses at/after this instant. Null = no expiry set. */
  proExpiresAt: number | null;
  suspended: boolean;
  roles: string[];
  updatedAt: number;
  /** Epoch ms of the developer's last revocation of grant/code-delivered
   * PRO (permanent included). Absent/null = never revoked. The player
   * client applies a revocation once per timestamp, so a LATER grant
   * re-activates PRO honestly. */
  promoProRevokedAt?: number | null;
}

export function sanitizeSubscription(raw: unknown, uidFallback = ''): AdminSubscription | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const uid = typeof r.uid === 'string' && r.uid ? r.uid : uidFallback;
  if (!uid) return null;
  const roles = Array.isArray(r.roles)
    ? r.roles.filter((x): x is string => typeof x === 'string').slice(0, 8)
    : [];
  return {
    uid,
    proActive: r.proActive === true,
    proExpiresAt:
      typeof r.proExpiresAt === 'number' && Number.isFinite(r.proExpiresAt)
        ? Math.floor(r.proExpiresAt)
        : null,
    suspended: r.suspended === true,
    promoProRevokedAt:
      typeof r.promoProRevokedAt === 'number' && Number.isFinite(r.promoProRevokedAt)
        ? Math.floor(r.promoProRevokedAt)
        : null,
    roles,
    updatedAt:
      typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt)
        ? Math.floor(r.updatedAt)
        : 0,
  };
}

/** PRO is live only while active, unexpired, and the kingdom is not suspended. */
export function isSubscriptionProLive(sub: AdminSubscription | null, now: number): boolean {
  if (!sub || !sub.proActive || sub.suspended) return false;
  if (sub.proExpiresAt !== null && now >= sub.proExpiresAt) return false;
  return true;
}

// ── Pricing config (Firestore adminConfig/pricing, read at load) ────
// Built-in fallback = the values already in code: theme-package
// priceDiamonds from THEME_PACKAGES. There is NO built-in Diamond-pack
// or PRO price anywhere in this tree, and none is invented here:
// diamondPrices starts EMPTY and its fields are owner-configured only.
export interface PricingConfig {
  /** packageId -> Diamond price override. Absent key = built-in fallback. */
  skinPricesDiamonds: Partial<Record<PackageId, number>>;
  /** Owner-configured Diamond price fields (e.g. a pack id). Starts empty by design. */
  diamondPrices: Record<string, number>;
  updatedAt: number;
  updatedByEmail?: string;
}

export function builtinPricingConfig(): PricingConfig {
  return { skinPricesDiamonds: {}, diamondPrices: {}, updatedAt: 0 };
}

function cleanPriceMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = Math.floor(v);
  }
  return out;
}

export function sanitizePricingConfig(raw: unknown): PricingConfig {
  if (typeof raw !== 'object' || raw === null) return builtinPricingConfig();
  const r = raw as Record<string, unknown>;
  const skins = cleanPriceMap(r.skinPricesDiamonds);
  const skinPricesDiamonds: Partial<Record<PackageId, number>> = {};
  for (const id of Object.keys(THEME_PACKAGES) as PackageId[]) {
    if (typeof skins[id] === 'number') skinPricesDiamonds[id] = skins[id];
  }
  return {
    skinPricesDiamonds,
    diamondPrices: cleanPriceMap(r.diamondPrices),
    updatedAt:
      typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt)
        ? Math.floor(r.updatedAt)
        : 0,
    ...(typeof r.updatedByEmail === 'string' ? { updatedByEmail: r.updatedByEmail } : {}),
  };
}

/** The price every client must use: config override first, built-in package price as fallback. */
export function resolveSkinPriceDiamonds(
  config: PricingConfig | null,
  packageId: PackageId
): number {
  const override = config?.skinPricesDiamonds?.[packageId];
  if (typeof override === 'number') return override;
  return THEME_PACKAGES[packageId].priceDiamonds;
}

// NOTE: there is deliberately NO diamond-pack price resolver/control:
// no purchase/spend path exists in this tree, so presenting a pack
// price would be a dead control (senior review blocker 4). Stored
// diamondPrices values are preserved untouched on pricing saves.

// ── Recorded grants (admin grants + promo rewards share this path) ──
export type GrantSource = 'admin' | 'promo' | 'referral';
export type GrantRewardKind = 'gold' | 'resources' | 'diamonds' | 'skin' | 'skin_bundle' | 'pro' | 'referral';

export interface GrantReward {
  kind: GrantRewardKind;
  gold?: number;
  /** silver is tracked inside gold-ledger accounting as gold only; resources go to the warehouse. */
  resources?: Partial<Record<ResourceKey, number>>;
  diamonds?: number;
  /** Referral only (V3.364): flat gold + gold per citizen at the press. */
  goldFlat?: number;
  goldPerCitizen?: number;
  packageId?: PackageId;
  /** For 'pro': duration in days when temporary; null/undefined = permanent PRO. */
  proDays?: number | null;
  /** For 'skin': duration in days when temporary; null/undefined = permanent. */
  skinDays?: number | null;
}

export interface AdminGrant {
  id: string;
  targetUid: string;
  source: GrantSource;
  reward: GrantReward;
  labelAr: string;
  createdAt: number;
  createdByEmail: string;
  claimedAt: number | null;
  /** Set on claim when the reward is temporary: epoch ms at which a temp skin/PRO lapses. */
  expiresAt?: number | null;
  promoCode?: string;
}

export function sanitizeGrantReward(raw: unknown): GrantReward | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const kinds: GrantRewardKind[] = ['gold', 'resources', 'diamonds', 'skin', 'skin_bundle', 'pro', 'referral'];
  // V3.364: a referral reward is stored as Ahmed's exact fixed map
  // ({diamonds, goldPerCitizen} / {diamonds, goldFlat,
  // goldPerCitizen, packageId}) with NO kind key — the rules
  // compare it literally. Recognize that shape and synthesize the
  // kind locally; anything else without a known kind is refused.
  const isReferralShape = r.kind === undefined
    && typeof r.diamonds === 'number'
    && typeof r.goldPerCitizen === 'number';
  if (!isReferralShape && !kinds.includes(r.kind as GrantRewardKind)) return null;
  const pos = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : undefined;
  const resources: Partial<Record<ResourceKey, number>> = {};
  if (typeof r.resources === 'object' && r.resources !== null) {
    for (const [k, v] of Object.entries(r.resources as Record<string, unknown>)) {
      const n = pos(v);
      if (n) resources[k as ResourceKey] = n;
    }
  }
  // NEVER emit undefined-valued keys: Firestore hard-rejects any write
  // carrying one (that rejection, swallowed as 'not-found', is what
  // made every promo redemption fail). Absent means absent.
  const out: GrantReward = { kind: isReferralShape ? 'referral' : r.kind as GrantRewardKind };
  const gold = pos(r.gold);
  if (gold) out.gold = gold;
  if (Object.keys(resources).length) out.resources = resources;
  const diamonds = pos(r.diamonds);
  if (diamonds) out.diamonds = diamonds;
  const goldFlat = pos(r.goldFlat);
  if (goldFlat) out.goldFlat = goldFlat;
  const goldPerCitizen = pos(r.goldPerCitizen);
  if (goldPerCitizen) out.goldPerCitizen = goldPerCitizen;
  if (r.packageId === 'base' || r.packageId === 'pharaonic') {
    out.packageId = r.packageId as PackageId;
  }
  // V3.475: days clamp to the 3650 cap validateGrantReward enforces
  // at write time — a forged 1e9-day doc must not apply an expiry
  // millennia out, and clamping (never null) keeps it temporary:
  // null spells permanent.
  if (out.kind === 'pro') {
    out.proDays = typeof r.proDays === 'number' && r.proDays > 0
      ? Math.min(3650, Math.floor(r.proDays)) : null;
  }
  if (out.kind === 'skin' || out.kind === 'skin_bundle') {
    out.skinDays = typeof r.skinDays === 'number' && r.skinDays > 0
      ? Math.min(3650, Math.floor(r.skinDays)) : null;
  }
  return out;
}

export function sanitizeAdminGrant(raw: unknown): AdminGrant | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return null;
  if (typeof r.targetUid !== 'string' || !r.targetUid) return null;
  const reward = sanitizeGrantReward(r.reward);
  if (!reward) return null;
  return {
    id: r.id,
    targetUid: r.targetUid,
    source: r.source === 'promo' ? 'promo' : r.source === 'referral' ? 'referral' : 'admin',
    reward,
    labelAr: typeof r.labelAr === 'string' ? r.labelAr.slice(0, 120) : '',
    createdAt:
      typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? Math.floor(r.createdAt) : 0,
    createdByEmail: typeof r.createdByEmail === 'string' ? r.createdByEmail : '',
    claimedAt:
      typeof r.claimedAt === 'number' && Number.isFinite(r.claimedAt)
        ? Math.floor(r.claimedAt)
        : null,
    expiresAt:
      typeof r.expiresAt === 'number' && Number.isFinite(r.expiresAt)
        ? Math.floor(r.expiresAt)
        : null,
    ...(typeof r.promoCode === 'string' ? { promoCode: r.promoCode } : {}),
  };
}

/** The slice of kingdom state a recorded grant may touch — nothing else. */
export interface GrantSlice {
  gold: number;
  warehouse: Partial<Record<ResourceKey, number>>;
  ledger: LedgerEntry[];
  day: number;
  ownedPackages: PackageId[];
  /** Recipient citizen count at the press (referral gold/citizen). */
  citizens?: number;
  /** Recorded Diamond credit from claimed Diamond grants (no wallet exists in GameState; this is the audit-visible counter the claim returns). */
  diamondCredit: number;
}

export interface GrantApplication {
  slice: GrantSlice;
  applied: boolean;
  /** PRO days granted (caller routes this to the subscription path); 0 when not a PRO reward. */
  proDays: number | null;
  /** Temp expiry (epoch ms) when the reward is temporary; null = permanent. */
  expiresAt: number | null;
  labelAr: string;
}

const DAY_MS = 24 * 3600 * 1000;

/**
 * Applies ONE claimed grant as an explicit ledger event. Gold moves
 * treasury-ward as a 'gift' ledger entry whose label names the source
 * (منحة إدارية / مكافأة كود ترويجي) — conservation-visible, never a
 * silent edit. Resources land in the warehouse slice. A skin reward
 * records ownership. Idempotence is the CALLER's contract: a grant doc
 * whose claimedAt is already set must never reach this function (the
 * net claim path sets claimedAt transactionally first).
 */
export function applyRecordedGrant(
  slice: GrantSlice,
  grant: AdminGrant,
  now: number
): GrantApplication {
  const labelAr =
    grant.source === 'promo'
      ? `مكافأة كود ترويجي${grant.promoCode ? ` (${grant.promoCode})` : ''} — منحة مسجّلة`
      : grant.source === 'referral'
        ? `${grant.labelAr || 'جائزة إحالة'} — منحة مسجّلة في الدفتر، مش خصم من الخزينة`
        : 'منحة إدارية — منحة مسجّلة في الدفتر';
  const rw = grant.reward;
  let { gold, diamondCredit } = slice;
  const warehouse = { ...slice.warehouse };
  const ownedPackages = [...slice.ownedPackages];
  let ledger = slice.ledger;
  let goldMoved = 0;
  if ((rw.kind === 'gold' || rw.kind === 'resources') && rw.gold) {
    goldMoved = rw.gold;
    gold += goldMoved;
  }
  // V3.364 referral: flat gold + gold per citizen, counted from
  // the recipient's citizens at the press (the caller passes the
  // live count; the settings card showed this exact figure).
  if (rw.kind === 'referral') {
    const citizens = Number.isFinite(slice.citizens)
      ? Math.max(0, Math.floor(slice.citizens!)) : 0;
    goldMoved = (rw.goldFlat ?? 0) + (rw.goldPerCitizen ?? 0) * citizens;
    gold += goldMoved;
  }
  if (rw.resources) {
    for (const [k, v] of Object.entries(rw.resources)) {
      if (typeof v === 'number' && v > 0) {
        const key = k as ResourceKey;
        warehouse[key] = (warehouse[key] ?? 0) + v;
      }
    }
  }
  if ((rw.kind === 'diamonds' || rw.kind === 'referral') && rw.diamonds) diamondCredit += rw.diamonds;
  if ((rw.kind === 'skin' || rw.kind === 'skin_bundle' || rw.kind === 'referral') && rw.packageId) {
    if (!ownedPackages.includes(rw.packageId)) ownedPackages.push(rw.packageId);
  }
  // Every claimed grant writes a ledger line — even a 0-gold one
  // (skin/PRO/Diamonds) — so the event is visible in the kingdom's book.
  ledger = appendGoldLedgerEntry(ledger, slice.day, 'gift', goldMoved, labelAr);
  const tempDays = rw.kind === 'pro' ? rw.proDays : rw.kind === 'skin' ? rw.skinDays : null;
  return {
    slice: { gold, warehouse, ledger, day: slice.day, ownedPackages, diamondCredit },
    applied: true,
    proDays: rw.kind === 'pro' ? (rw.proDays ?? null) : null,
    expiresAt: tempDays ? now + tempDays * DAY_MS : null,
    labelAr,
  };
}

/** A temporary grant (temp PRO / temp skin) is live strictly before its expiry. */
export function isTemporaryGrantLive(expiresAt: number | null | undefined, now: number): boolean {
  if (expiresAt === null || expiresAt === undefined) return true; // permanent
  return now < expiresAt;
}

// ── Promo codes ─────────────────────────────────────────────────────
export interface PromoCode {
  code: string;
  reward: GrantReward;
  active: boolean;
  startsAt: number | null;
  expiresAt: number | null;
  maxRedemptions: number | null;
  redeemedCount: number;
  createdAt: number;
  createdByEmail: string;
}

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
}

export function sanitizePromoCode(raw: unknown): PromoCode | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const code = typeof r.code === 'string' ? normalizePromoCode(r.code) : '';
  if (!code) return null;
  const reward = sanitizeGrantReward(r.reward);
  if (!reward) return null;
  const intOrNull = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : null;
  return {
    code,
    reward,
    active: r.active !== false,
    startsAt: intOrNull(r.startsAt),
    expiresAt: intOrNull(r.expiresAt),
    maxRedemptions: intOrNull(r.maxRedemptions),
    redeemedCount: Math.max(0, intOrNull(r.redeemedCount) ?? 0),
    createdAt: intOrNull(r.createdAt) ?? 0,
    createdByEmail: typeof r.createdByEmail === 'string' ? r.createdByEmail : '',
  };
}

export type PromoRefusal =
  | 'not-found'
  | 'inactive'
  | 'not-started'
  | 'expired'
  | 'exhausted'
  | 'already-claimed';

export type PromoEligibility =
  | { ok: true; reason?: undefined }
  | { ok: false; reason: PromoRefusal };

/**
 * The redemption gate — the SAME checks the Firestore transaction +
 * rules re-verify server-side (claim doc uniqueness, count, window).
 * `hasClaim` is the existence of codes/{code}/claims/{uid}: one
 * redemption per account per code, enforced by that doc, never by
 * local state.
 */
export function checkPromoEligibility(
  promo: PromoCode | null,
  hasClaim: boolean,
  now: number
): PromoEligibility {
  if (!promo) return { ok: false, reason: 'not-found' };
  if (hasClaim) return { ok: false, reason: 'already-claimed' };
  if (!promo.active) return { ok: false, reason: 'inactive' };
  if (promo.startsAt !== null && now < promo.startsAt) return { ok: false, reason: 'not-started' };
  if (promo.expiresAt !== null && now >= promo.expiresAt) return { ok: false, reason: 'expired' };
  if (promo.maxRedemptions !== null && promo.redeemedCount >= promo.maxRedemptions) {
    return { ok: false, reason: 'exhausted' };
  }
  return { ok: true };
}

export const PROMO_REFUSAL_AR: Record<PromoRefusal, string> = {
  'not-found': 'الكود غير موجود.',
  inactive: 'الكود موقوف حاليًا.',
  'not-started': 'الكود لم يبدأ بعد.',
  expired: 'انتهت صلاحية الكود.',
  exhausted: 'استُنفد عدد مرات استخدام الكود.',
  'already-claimed': 'استخدمت هذا الكود من قبل — مرة واحدة لكل حساب.',
};

// ── Audit log ───────────────────────────────────────────────────────
export interface AdminAuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  targetUid?: string;
  detailAr: string;
  oldValue?: string;
  newValue?: string;
  createdAt: number;
}

export function buildAuditEntry(
  input: Omit<AdminAuditEntry, 'id' | 'createdAt'>,
  now: number
): Omit<AdminAuditEntry, 'id'> {
  const out: Omit<AdminAuditEntry, 'id'> = {
    actorEmail: input.actorEmail,
    action: input.action,
    detailAr: input.detailAr.slice(0, 300),
    createdAt: Math.floor(now),
  };
  if (input.targetUid) out.targetUid = input.targetUid;
  if (input.oldValue !== undefined) out.oldValue = input.oldValue;
  if (input.newValue !== undefined) out.newValue = input.newValue;
  return out;
}

export function sanitizeAuditEntry(raw: unknown): AdminAuditEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id) return null;
  if (typeof r.action !== 'string' || !r.action) return null;
  return {
    id: r.id,
    actorEmail: typeof r.actorEmail === 'string' ? r.actorEmail : '',
    action: r.action,
    ...(typeof r.targetUid === 'string' ? { targetUid: r.targetUid } : {}),
    detailAr: typeof r.detailAr === 'string' ? r.detailAr : '',
    ...(typeof r.oldValue === 'string' ? { oldValue: r.oldValue } : {}),
    ...(typeof r.newValue === 'string' ? { newValue: r.newValue } : {}),
    createdAt:
      typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? Math.floor(r.createdAt) : 0,
  };
}

// ── Kingdom summary (console database view row) ─────────────────────
export interface AdminKingdomRow {
  uid: string;
  nameAr: string;
  rulerName: string;
  level: number | null;
  population: number;
  lastActiveAt: number;
  subscription: AdminSubscription | null;
}

export function searchKingdomRows(
  rows: ReadonlyArray<AdminKingdomRow>,
  query: string
): AdminKingdomRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  return rows.filter(
    (r) =>
      r.nameAr.toLowerCase().includes(q) ||
      r.rulerName.toLowerCase().includes(q) ||
      r.uid.toLowerCase().includes(q)
  );
}

// ── Dashboard truth helpers (item 2, 2026-12-08) ────────────────────
/** A reward must actually give something; zero/empty rewards are refused before any write. */
export function validateGrantReward(reward: GrantReward): string | null {
  const posInt = (v: number | undefined) =>
    typeof v === 'number' && Number.isInteger(v) && v > 0;
  const daysOk = (v: number | null | undefined) =>
    v === null || v === undefined || (posInt(v) && (v as number) <= 3650);
  switch (reward.kind) {
    case 'gold':
      return posInt(reward.gold) ? null : 'أدخل كمية ذهب صحيحة أكبر من صفر.';
    case 'diamonds':
      return posInt(reward.diamonds) ? null : 'أدخل عدد ماس صحيحًا أكبر من صفر.';
    case 'resources': {
      const values = Object.values(reward.resources ?? {});
      return values.length > 0 && values.every((v) => posInt(v))
        ? null
        : 'أدخل كمية موارد صحيحة أكبر من صفر.';
    }
    case 'skin':
    case 'skin_bundle':
      if (!reward.packageId) return 'اختر المظهر أولًا.';
      return daysOk(reward.skinDays)
        ? null
        : 'مدة المظهر يجب أن تكون عدد أيام صحيحًا\nموجبًا — السالب أو الصفر لا يعني دائمًا.';
    case 'pro':
      return daysOk(reward.proDays)
        ? null
        : 'مدة PRO يجب أن تكون عدد أيام صحيحًا\nموجبًا — السالب أو الصفر لا يعني دائمًا.';
    default:
      return 'نوع مكافأة غير معروف.';
  }
}

/**
 * Parse an OPTIONAL positive-integer form field. Empty is the ONLY
 * spelling of "unlimited/permanent" here, and callers pair it with an
 * explicit permanent/unlimited choice in the UI; a negative, zero,
 * fractional or non-numeric entry is an ERROR, never a silent
 * escalation to permanent/unlimited (senior review blocker 5).
 */
export type OptionalPositiveInt =
  | { ok: true; value: number | null }
  | { ok: false; errorAr: string };
export function parseOptionalPositiveInt(raw: string, labelAr: string, max = 100000): OptionalPositiveInt {
  const t = raw.trim();
  if (t === '') return { ok: true, value: null };
  if (!/^\d+$/.test(t)) {
    return { ok: false, errorAr: `${labelAr}: أدخل عددًا صحيحًا موجبًا فقط —\nالقيم السالبة أو غير الرقمية مرفوضة ولا تعني\nدائمًا أو بلا حد.` };
  }
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n <= 0 || n > max) {
    return { ok: false, errorAr: `${labelAr}: القيمة يجب أن تكون بين 1 و${max}.` };
  }
  return { ok: true, value: n };
}

const RESOURCE_LABEL_AR: Record<string, string> = {
  wheat: 'قمح', fish: 'سمك', wood: 'خشب', stone: 'حجر', iron: 'حديد',
  gold: 'ذهب', silver: 'فضة', meat: 'لحم', cotton: 'قطن', oil: 'نفط',
};

/** Plain-Arabic one-line description of a reward, for dashboard + audit. */
export function rewardLabelAr(reward: GrantReward): string {
  switch (reward.kind) {
    case 'referral': return `${diamondsCountAr(reward.diamonds ?? 0)} + ${reward.goldFlat ? `${reward.goldFlat} ذهب + ` : ''}${reward.goldPerCitizen ?? 0} ذهب لكل مواطن${reward.packageId ? ' + سكن الفراعنة' : ''}`;
    case 'gold': return `${reward.gold ?? 0} ذهب`;
    case 'diamonds': return diamondsCountAr(reward.diamonds ?? 0);
    case 'resources': {
      const parts = Object.entries(reward.resources ?? {})
        .filter(([, v]) => (v ?? 0) > 0)
        .map(([k, v]) => `${unitsCountAr(v)} ${RESOURCE_LABEL_AR[k] ?? k}`);
      return parts.length ? parts.join(' + ') : 'موارد';
    }
    case 'skin':
    case 'skin_bundle': {
      const name = reward.packageId ? THEME_PACKAGES[reward.packageId].nameAr : 'مظهر';
      return reward.skinDays ? `${name} لمدة ${sinceDaysCountAr(reward.skinDays)}` : `${name} (دائم)`;
    }
    case 'pro':
      return reward.proDays ? `PRO لمدة ${sinceDaysCountAr(reward.proDays)}` : 'PRO دائم';
    default:
      return 'مكافأة';
  }
}

const ADMIN_ACTION_LABELS_AR: Record<string, string> = {
  'subscription.pro.activate': 'تفعيل PRO',
  'subscription.pro.deactivate': 'إيقاف PRO',
  'kingdom.suspend': 'تعليق مملكة',
  'kingdom.activate': 'إعادة تفعيل مملكة',
  'roles.set': 'تعديل الأدوار',
  'pricing.update': 'تعديل الأسعار',
  'broadcast.publish': 'نشر بث',
  'broadcast.pin': 'تثبيت رسالة',
  'broadcast.unpin': 'إلغاء تثبيت الرسالة',
  'grant.create': 'إنشاء منحة',
  'promo.create': 'إنشاء كود ترويجي',
  'promo.deactivate': 'إيقاف كود ترويجي',
  'promo.activate': 'إعادة تفعيل كود ترويجي',
  'promo.redeem': 'استخدام كود ترويجي',
  'subscription.promoPro.revoke': 'إلغاء PRO المنح والأكواد',
};

export function adminActionLabelAr(action: string): string {
  return ADMIN_ACTION_LABELS_AR[action] ?? action;
}

/**
 * Is a grant-delivered PRO live? Permanent grants set
 * promoProPermanent (promoProExpiresAt stays null — null alone used to
 * read as "no PRO", the false-activation defect); temporary grants
 * carry their lapse instant.
 */
export function isPromoProLive(
  state: { promoProExpiresAt?: number | null; promoProPermanent?: boolean },
  now: number
): boolean {
  if (state.promoProPermanent === true) return true;
  return state.promoProExpiresAt != null && now < state.promoProExpiresAt;
}
