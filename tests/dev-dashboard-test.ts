// Noor Al-Shaab — Real Developer Dashboard verification (item 2,
// owner defects 2026-12-07 21:37–21:42). Run: bun tests/dev-dashboard-test.ts
//
// Failing-first on pristine c55faad: (a) sanitizeGrantReward emits
// undefined-valued keys — Firestore rejects such writes, which is why
// promo redemption always died inside its transaction and was reported
// as «الكود غير موجود»; (b) a permanent PRO grant stored
// promoProExpiresAt=null, which the player side reads as "no PRO";
// (c) the verified-result API + injectable DB adapter do not exist.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  parseOptionalPositiveInt,
  sanitizeGrantReward,
  validateGrantReward,
  rewardLabelAr,
  adminActionLabelAr,
  isPromoProLive,
  type AdminGrant,
} from '../src/game/adminConsole';
import {
  setKingdomPro,
  setKingdomSuspended,
  setKingdomRoles,
  savePricingConfig,
  publishAdminBroadcast,
  setPinnedBroadcast,
  clearPinnedBroadcast,
  createAdminGrant,
  claimMyGrants,
  createPromoCode,
  setPromoCodeActive,
  redeemPromoCode,
  listAdminKingdoms,
  fetchKingdomByUid,
  revokePromoPro,
  subscribeOwnAdminState,
  type AdminDbAdapter,
  type AdminQuerySpec,
} from '../src/net/adminConsole';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const DEV = { uid: 'dev-uid', email: 'a7med3bker@gmail.com' };
const PLAYER = { uid: 'player-1', email: 'player@example.com' };
const NOW = 1_800_000_000_000;

// ── Fake Firestore: same contract the real adapter exposes, including
// the SDK's hard rejection of undefined field values and listener
// notification on every committed write.
function assertNoUndefined(v: unknown, path = ''): void {
  if (v === undefined) throw Object.assign(new Error(`undefined at ${path}`), { code: 'invalid-argument' });
  if (Array.isArray(v)) v.forEach((x, i) => assertNoUndefined(x, `${path}[${i}]`));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) assertNoUndefined(x, `${path}.${k}`);
  }
}
class FakeDb implements AdminDbAdapter {
  docs = new Map<string, Record<string, unknown>>();
  listeners = new Set<() => void>();
  failNextWriteCode: string | null = null;
  dropWrites = false; // silently lose writes: read-back must catch it
  txGate: Promise<void> | null = null; // hold next transaction open (mid-claim tests)
  failTxUpdatePath: string | null = null; // fail tx.update to this path N times (pending-branch tests)
  failTxUpdateTimes = 0;
  queries: string[] = [];
  poke() { this.notify(); }
  private seq = 0;
  private notify() { for (const l of [...this.listeners]) l(); }
  private guardWrite(data: unknown) {
    assertNoUndefined(data);
    if (this.failNextWriteCode) {
      const code = this.failNextWriteCode;
      this.failNextWriteCode = null;
      throw Object.assign(new Error(code), { code });
    }
  }
  async getDoc(path: string) {
    const d = this.docs.get(path);
    return { exists: !!d, data: d ? structuredClone(d) : null };
  }
  async setDoc(path: string, data: Record<string, unknown>) {
    this.guardWrite(data);
    if (!this.dropWrites) this.docs.set(path, structuredClone(data));
    this.notify();
  }
  async updateDoc(path: string, data: Record<string, unknown>) {
    this.guardWrite(data);
    const cur = this.docs.get(path);
    if (!cur) throw Object.assign(new Error('not-found'), { code: 'not-found' });
    if (!this.dropWrites) this.docs.set(path, { ...cur, ...structuredClone(data) });
    this.notify();
  }
  async addDoc(collection: string, data: Record<string, unknown>) {
    this.guardWrite(data);
    const id = `doc-${++this.seq}`;
    if (!this.dropWrites) this.docs.set(`${collection}/${id}`, structuredClone(data));
    this.notify();
    return id;
  }
  private queryRows(spec: AdminQuerySpec) {
    const prefix = `${spec.collection}/`;
    let rows = [...this.docs.entries()]
      .filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
      .map(([p, data]) => ({ id: p.slice(prefix.length), data: structuredClone(data) }));
    for (const w of spec.where ?? []) rows = rows.filter((r) => r.data[w.field] === w.value);
    if (spec.orderBy) {
      const f = spec.orderBy.field;
      rows.sort((a, b) => ((b.data[f] as number) ?? 0) - ((a.data[f] as number) ?? 0));
    }
    return rows.slice(0, spec.limit ?? 50);
  }
  async queryDocs(spec: AdminQuerySpec) { this.queries.push(spec.collection); return this.queryRows(spec); }
  async runTransaction<T>(fn: (tx: {
    get(path: string): Promise<{ exists: boolean; data: Record<string, unknown> | null }>;
    set(path: string, data: Record<string, unknown>): void;
    update(path: string, data: Record<string, unknown>): void;
  }) => Promise<T>): Promise<T> {
    if (this.txGate) { const gate = this.txGate; this.txGate = null; await gate; }
    const staged = new Map<string, Record<string, unknown>>();
    const tx = {
      get: async (path: string) => {
        const d = staged.get(path) ?? this.docs.get(path);
        return { exists: !!d, data: d ? structuredClone(d) : null };
      },
      set: (path: string, data: Record<string, unknown>) => { this.guardWrite(data); staged.set(path, structuredClone(data)); },
      update: (path: string, data: Record<string, unknown>) => {
        if (this.failTxUpdatePath === path && this.failTxUpdateTimes > 0) {
          this.failTxUpdateTimes--;
          throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
        }
        this.guardWrite(data);
        const cur = staged.get(path) ?? this.docs.get(path);
        if (!cur) throw Object.assign(new Error('not-found'), { code: 'not-found' });
        staged.set(path, { ...cur, ...structuredClone(data) });
      },
    };
    const out = await fn(tx);
    if (!this.dropWrites) for (const [p, d] of staged) this.docs.set(p, d);
    this.notify();
    return out;
  }
  newDocId(collection: string) { return `${collection}/doc-${++this.seq}`; }
  onSnapshotDoc(path: string, cb: (s: { exists: boolean; data: Record<string, unknown> | null }) => void) {
    const fire = () => { const d = this.docs.get(path); cb({ exists: !!d, data: d ? structuredClone(d) : null }); };
    this.listeners.add(fire); fire();
    return () => { this.listeners.delete(fire); };
  }
  onSnapshotQuery(spec: AdminQuerySpec, cb: (rows: Array<{ id: string; data: Record<string, unknown> }>) => void) {
    const fire = () => cb(this.queryRows(spec));
    this.listeners.add(fire); fire();
    return () => { this.listeners.delete(fire); };
  }
}

// A. Root-cause regressions (pure).
{
  const rw = sanitizeGrantReward({ kind: 'gold', gold: 100 });
  check('root: sanitized reward has NO undefined-valued keys', !!rw && Object.values(rw).every((v) => v !== undefined), JSON.stringify(rw));
  check('root: zero-amount gold reward is invalid', validateGrantReward({ kind: 'gold', gold: 0 }) !== null);
  check('root: valid gold reward passes', validateGrantReward({ kind: 'gold', gold: 50 }) === null);
  check('labels: reward label is Arabic and concrete', rewardLabelAr({ kind: 'gold', gold: 50 }).includes('50'));
  check('labels: audit action label is Arabic', /[\u0600-\u06FF]/.test(adminActionLabelAr('subscription.pro.activate')));
  const s0 = createFreshGameState();
  const grant: AdminGrant = {
    id: 'g-perm-pro', targetUid: PLAYER.uid, source: 'admin',
    reward: { kind: 'pro', proDays: null }, labelAr: 'PRO', createdAt: NOW,
    createdByEmail: DEV.email, claimedAt: NOW,
  };
  const s1 = gameReducer(s0, { type: 'APPLY_RECORDED_GRANT', grant, now: NOW });
  check('root: permanent PRO grant is LIVE for the player', isPromoProLive(s1, NOW + 365 * 86400000));
  const temp: AdminGrant = { ...grant, id: 'g-temp-pro', reward: { kind: 'pro', proDays: 7 } };
  const s2 = gameReducer(s0, { type: 'APPLY_RECORDED_GRANT', grant: temp, now: NOW });
  check('root: temp PRO live inside window, dead after', isPromoProLive(s2, NOW + 86400000) && !isPromoProLive(s2, NOW + 8 * 86400000));
}

// B. PRO / suspension / roles round-trips + player listener + failures.
{
  const db = new FakeDb();
  db.docs.set(`worldKingdoms/${PLAYER.uid}`, { nameAr: 'مملكة اللاعب', rulerName: 'لاعب', population: 40, updatedAt: NOW });
  const seen: Array<boolean> = [];
  const unsub = await subscribeOwnAdminState(PLAYER.uid, {
    onSubscription: (s: { proActive: boolean } | null) => seen.push(!!s?.proActive),
    onPricing: () => {}, onPinned: () => {}, onGrant: () => {}, onError: () => {},
  }, db);
  const on = await setKingdomPro(DEV, PLAYER.uid, true, null, NOW, db);
  check('pro: activate verified ok', on.ok === true, JSON.stringify(on));
  check('pro: player listener saw activation live', seen.includes(true), seen.join(','));
  const off = await setKingdomPro(DEV, PLAYER.uid, false, null, NOW + 1, db);
  check('pro: deactivate verified ok + listener saw it', off.ok && seen[seen.length - 1] === false);
  const susp = await setKingdomSuspended(DEV, PLAYER.uid, true, NOW + 2, db);
  check('suspend: verified + PRO/suspension coexist honestly', susp.ok && db.docs.get(`adminSubscriptions/${PLAYER.uid}`)?.suspended === true);
  await setKingdomSuspended(DEV, PLAYER.uid, false, NOW + 3, db);
  const roles = await setKingdomRoles(DEV, PLAYER.uid, ['moderator'], NOW + 4, db);
  check('roles: verified write', roles.ok && (db.docs.get(`adminSubscriptions/${PLAYER.uid}`)?.roles as string[]).includes('moderator'));
  // Failure surfaces the real reason, never false success.
  db.failNextWriteCode = 'permission-denied';
  const denied = await setKingdomPro(DEV, PLAYER.uid, true, null, NOW + 5, db);
  check('pro: permission-denied is a real Arabic failure', !denied.ok && /[\u0600-\u06FF]/.test(denied.reasonAr) && denied.code === 'permission-denied', JSON.stringify(denied));
  check('pro: denied write changed nothing', db.docs.get(`adminSubscriptions/${PLAYER.uid}`)?.proActive === false);
  // Silently dropped write must be caught by read-back.
  db.dropWrites = true;
  const dropped = await setKingdomPro(DEV, PLAYER.uid, true, null, NOW + 6, db);
  db.dropWrites = false;
  check('pro: dropped write caught by read-back (no false success)', !dropped.ok, JSON.stringify(dropped));
  // Non-developer refused before any write.
  const alien = await setKingdomPro(PLAYER, PLAYER.uid, true, null, NOW + 7, db);
  check('pro: non-developer refused', !alien.ok);
  const rows = await listAdminKingdoms(DEV, db);
  check('kingdoms: list fetches kingdoms only (no duplicate subs query)', rows.ok && rows.value.length === 1 && db.queries.filter((q) => q === 'adminSubscriptions').length === 0, db.queries.join(','));
  const byUid = await fetchKingdomByUid(DEV, PLAYER.uid, db);
  check('kingdoms: direct uid lookup finds row', byUid.ok && byUid.value?.uid === PLAYER.uid);
  const missing = await fetchKingdomByUid(DEV, 'no-such-uid', db);
  check('kingdoms: unknown uid is honest null, not fake row', missing.ok && missing.value === null);
  unsub();
}

// C. Promo codes: create → redeem once → reward → repeat blocked.
{
  const db = new FakeDb();
  const created = await createPromoCode(DEV, {
    code: 'welcome2026x', reward: { kind: 'gold', gold: 50 }, active: true,
    startsAt: NOW - 1000, expiresAt: NOW + 86_400_000, maxRedemptions: 10,
  }, NOW, db);
  check('promo: create verified', created.ok, JSON.stringify(created));
  const dupe = await createPromoCode(DEV, {
    code: 'WELCOME2026X', reward: { kind: 'gold', gold: 999 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: 100,
  }, NOW + 1, db);
  check('promo: duplicate create refused (count/reward preserved)', !dupe.ok && db.docs.get('codes/WELCOME2026X')?.redeemedCount === 0);
  const redeem = await redeemPromoCode(PLAYER, 'welcome2026x', NOW + 2, db);
  check('promo: redeem succeeds with claimed grant', redeem.ok && redeem.grant?.reward.gold === 50, JSON.stringify(redeem));
  check('promo: count incremented exactly once', db.docs.get('codes/WELCOME2026X')?.redeemedCount === 1);
  const again = await redeemPromoCode(PLAYER, 'WELCOME2026X', NOW + 3, db);
  check('promo: repeat redemption blocked with real reason', !again.ok && again.reason === 'already-claimed', JSON.stringify(again));
  check('promo: repeat did not increment count', db.docs.get('codes/WELCOME2026X')?.redeemedCount === 1);
  const ghost = await redeemPromoCode(PLAYER, 'NOPE123', NOW + 4, db);
  check('promo: unknown code says not-found', !ghost.ok && ghost.reason === 'not-found');
  const off = await setPromoCodeActive(DEV, 'WELCOME2026X', false, NOW + 5, db);
  const blocked = await redeemPromoCode({ uid: 'player-2', email: 'p2@example.com' }, 'WELCOME2026X', NOW + 6, db);
  check('promo: deactivated code refuses redemption', off.ok && !blocked.ok && blocked.reason === 'inactive');
  const zero = await createPromoCode(DEV, {
    code: 'ZERO', reward: { kind: 'gold', gold: 0 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: 100,
  }, NOW + 7, db);
  check('promo: zero-reward code refused at creation', !zero.ok && !db.docs.has('codes/ZERO'));
  // DB failure during redeem is NOT misreported as not-found.
  await setPromoCodeActive(DEV, 'WELCOME2026X', true, NOW + 8, db);
  db.failNextWriteCode = 'permission-denied';
  const denied = await redeemPromoCode({ uid: 'player-3', email: 'p3@example.com' }, 'WELCOME2026X', NOW + 9, db);
  check('promo: DB denial reported as denial, not fake not-found', !denied.ok && denied.reason !== 'not-found', JSON.stringify(denied));
}

// D. Grants / prices / broadcast / pin round-trips.
{
  const db = new FakeDb();
  const g = await createAdminGrant(DEV, PLAYER.uid, { kind: 'gold', gold: 200 }, 'منحة اختبار', NOW, db);
  check('grant: create verified with id', g.ok && !!g.value.grantId, JSON.stringify(g));
  const claimed = await claimMyGrants(PLAYER.uid, NOW + 1, db);
  check('grant: target claims exactly the grant', claimed.ok && claimed.value.length === 1 && claimed.value[0].reward.gold === 200);
  const reclaimed = await claimMyGrants(PLAYER.uid, NOW + 2, db);
  check('grant: second claim gets nothing', reclaimed.ok && reclaimed.value.length === 0);
  const badGrant = await createAdminGrant(DEV, PLAYER.uid, { kind: 'diamonds', diamonds: 0 }, 'x', NOW + 3, db);
  check('grant: zero grant refused', !badGrant.ok);
  const prices = await savePricingConfig(DEV, { skinPricesDiamonds: { pharaonic: 120 }, diamondPrices: { pack: 499 }, updatedAt: 0 }, NOW + 4, db);
  check('prices: save verified by read-back', prices.ok && (db.docs.get('adminConfig/pricing')?.skinPricesDiamonds as Record<string, number>)?.pharaonic === 120);
  const bc = await publishAdminBroadcast(DEV, 'عنوان', 'نص البث', NOW + 5, db);
  check('broadcast: publish verified', bc.ok, JSON.stringify(bc));
  const longBc = await publishAdminBroadcast(DEV, 'ع'.repeat(81), 'نص', NOW + 6, db);
  check('broadcast: over-long title refused with reason', !longBc.ok);
  const pin = await setPinnedBroadcast(DEV, 'مثبتة', 'رسالة للجميع', NOW + 7, db);
  check('pin: set verified', pin.ok && db.docs.get('adminConfig/broadcast')?.pinnedTitle === 'مثبتة');
  const unpin = await clearPinnedBroadcast(DEV, NOW + 8, db);
  check('pin: clear verified', unpin.ok && !db.docs.get('adminConfig/broadcast')?.pinnedTitle);
  const auditRows = [...db.docs.keys()].filter((p) => p.startsWith('adminLog/'));
  check('audit: every verified action logged', auditRows.length >= 5, String(auditRows.length));
}

// E. Dashboard UI source contract.
{
  const panel = readFileSync(new URL('../src/components/AdminConsolePanel.tsx', import.meta.url), 'utf8');
  for (const tab of ['نظرة عامة', 'الممالك', 'الاشتراكات', 'الأكواد', 'المنح', 'الأسعار', 'البث', 'السجل']) {
    check(`ui: tab «${tab}» exists`, panel.includes(tab));
  }
  check('ui: no meaningless technical pack field text', !panel.includes('اسم الحقل: pack'));
  check('ui: destructive actions ask confirmation', panel.includes('تأكيد'));
  check('ui: search present', panel.includes('ابحث'));
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('app: player admin state is listened, not one-shot', app.includes('subscribeOwnAdminState'));
  check('app: admin action clears stale message first', /adminAct[\s\S]{0,400}setAdminMessage\(null\)/.test(app));
}


// F. Rules hardening (blocker 1): static checks on the rules TEXT plus a
// fake-rules model mirroring that text. This is NOT the Firebase
// emulator — live rules proof is the publish-stage gate.
{
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const codesBlock = rules.slice(rules.indexOf('match /codes/{code} {'), rules.indexOf('match /codes/{code}/claims'));
  check('rules: codes get-only for players, list developer-only',
    codesBlock.includes('allow get: if isSignedIn();') && codesBlock.includes('allow list: if isDeveloper();') &&
    !codesBlock.includes('allow read: if isSignedIn();'));
  check('rules: promo grant bound to fresh claim + exact code reward + deterministic id',
    rules.includes('freshPromoClaim(request.resource.data.promoCode, request.auth.uid)') &&
    rules.includes('request.resource.data.reward == promoCodeData(request.resource.data.promoCode).reward') &&
    rules.includes("grantId == 'promo_' + request.resource.data.promoCode + '_' + request.auth.uid"));
  check('rules: count step bound to fresh claim; claim checks cap',
    codesBlock.includes('freshPromoClaim(code, request.auth.uid)') &&
    rules.includes('d.redeemedCount < d.maxRedemptions'));
  const rulesDoc = readFileSync(new URL('../FIRESTORE_RULES.md', import.meta.url), 'utf8');
  check('rules: publish requirement flagged, not claimed done',
    rules.includes('STAGED, NOT PUBLISHED') && rulesDoc.includes('STAGED, NOT PUBLISHED'));
  // Fake-rules model of the hardened text (same predicates).
  type Ctx = { dev?: boolean; freshClaim?: boolean; rewardMatches?: boolean; deterministicId?: boolean; self?: boolean };
  const grantCreate = (c: Ctx) => !!c.dev || (!!c.self && !!c.freshClaim && !!c.rewardMatches && !!c.deterministicId);
  const countStep = (c: Ctx) => !!c.dev || !!c.freshClaim;
  const codesList = (c: Ctx) => !!c.dev;
  check('fake-rules: mint arbitrary promo grant without claim DENIED', !grantCreate({ self: true, rewardMatches: false, deterministicId: false, freshClaim: false }));
  check('fake-rules: grant with inflated reward DENIED', !grantCreate({ self: true, freshClaim: true, rewardMatches: false, deterministicId: true }));
  check('fake-rules: second grant doc from same claim DENIED (id binding)', !grantCreate({ self: true, freshClaim: true, rewardMatches: true, deterministicId: false }));
  check('fake-rules: legit redemption grant ALLOWED', grantCreate({ self: true, freshClaim: true, rewardMatches: true, deterministicId: true }));
  check('fake-rules: count grief without claim DENIED, with claim allowed', !countStep({}) && countStep({ freshClaim: true }));
  check('fake-rules: code enumeration DENIED for player, allowed for developer', !codesList({}) && codesList({ dev: true }));
  check('fake-rules: developer grant power kept', grantCreate({ dev: true }));
  // Fix round 2: cap + window are server-enforced, not client-trusted.
  check('rules: count step mandatory in claim + player grant create (getAfter == get + 1)',
    rules.includes('getAfter(/databases/$(database)/documents/codes/$(code)).data.redeemedCount') &&
    rules.includes('== get(/databases/$(database)/documents/codes/$(code)).data.redeemedCount + 1') &&
    rules.includes('promoCountStepped(code)') &&
    rules.includes('promoCountStepped(request.resource.data.promoCode)'));
  check('rules: window judged at server time, never client claimedAt',
    rules.includes('function promoCodeRedeemable(code)') &&
    rules.includes('request.time.toMillis()') &&
    !rules.includes('promoCodeRedeemable(code, request.resource.data.claimedAt)') &&
    !rules.includes('claimedAt < d.expiresAt') && !rules.includes('claimedAt >= d.startsAt'));
  check('rules: post-publish live denial cases documented (count-skip, backdated, future-dated, mint, list)',
    rulesDoc.includes('count-skipping transaction') && rulesDoc.includes('backdated `claimedAt`') &&
    rulesDoc.includes('future-dated `claimedAt`') && rulesDoc.includes('arbitrary `source:\'promo\'` grant mint') &&
    rulesDoc.includes('`codes` list/enumeration'));
  check('rules: earlier false cap claim corrected, not repeated',
    !rulesDoc.includes('so skipping the count step cannot bypass the cap either'));
  // Fake-rules model of the round-2 predicates.
  type ClaimCtx = { countStepped?: boolean; serverNow: number; startsAt?: number | null; expiresAt?: number | null; claimedAt: number };
  const claimCreate = (c: ClaimCtx) => !!c.countStepped &&
    (c.expiresAt == null || c.serverNow < c.expiresAt) &&
    (c.startsAt == null || c.serverNow >= c.startsAt);
  const grantCreate2 = (c: Ctx & { countStepped?: boolean }) => !!c.dev ||
    (!!c.self && !!c.freshClaim && !!c.rewardMatches && !!c.deterministicId && !!c.countStepped);
  check('fake-rules: count-skipping claim (omit +1) DENIED',
    !claimCreate({ countStepped: false, serverNow: NOW, claimedAt: NOW }));
  check('fake-rules: count-skipping promo grant DENIED, stepped grant allowed',
    !grantCreate2({ self: true, freshClaim: true, rewardMatches: true, deterministicId: true, countStepped: false }) &&
    grantCreate2({ self: true, freshClaim: true, rewardMatches: true, deterministicId: true, countStepped: true }));
  check('fake-rules: backdated claimedAt vs expired code DENIED (server time rules)',
    !claimCreate({ countStepped: true, serverNow: NOW, expiresAt: NOW - 1000, claimedAt: NOW - 2000 }));
  check('fake-rules: future-dated claimedAt vs not-yet-started code DENIED',
    !claimCreate({ countStepped: true, serverNow: NOW, startsAt: NOW + 1000, claimedAt: NOW + 2000 }));
  check('fake-rules: legit in-window claim allowed regardless of claimedAt value',
    claimCreate({ countStepped: true, serverNow: NOW, startsAt: NOW - 1000, expiresAt: NOW + 1000, claimedAt: 1 }));
}

// G. Redeem delivers ALL claimed grants (blocker 2 adversarial: 777).
{
  const db = new FakeDb();
  await createPromoCode(DEV, {
    code: 'FIFTY2026GOLD', reward: { kind: 'gold', gold: 50 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: 100,
  }, NOW, db);
  const admin777 = await createAdminGrant(DEV, PLAYER.uid, { kind: 'gold', gold: 777 }, 'منحة سابقة', NOW, db);
  const redeem = await redeemPromoCode(PLAYER, 'FIFTY2026GOLD', NOW + 1, db);
  const golds = redeem.ok ? redeem.grants.map((g) => g.reward.gold).sort((a, b) => (a ?? 0) - (b ?? 0)) : [];
  check('redeem-all: 777 admin grant AND 50 promo grant both delivered',
    redeem.ok && golds.join(',') === '50,777', JSON.stringify(redeem));
  check('redeem-all: promo grant id is deterministic promo_{code}_{uid}',
    redeem.ok && redeem.grant?.id === `promo_FIFTY2026GOLD_${PLAYER.uid}`);
  check('redeem-all: both docs claimed exactly once',
    admin777.ok && db.docs.get(`adminGrants/${admin777.value.grantId}`)?.claimedAt !== null &&
    db.docs.get(`adminGrants/promo_FIFTY2026GOLD_${PLAYER.uid}`)?.claimedAt !== null);
}

// G2. Redeem reward-pending branch (fix round 2 adversarial): 21
// pre-existing unclaimed grants + redeem must lose NOTHING — promo
// claimed by id first, rest paged, all delivered exactly once; and a
// forced promo-flip failure returns pending CARRYING flipped grants.
{
  const db = new FakeDb();
  await createPromoCode(DEV, {
    code: 'FIFTY22026GOLD', reward: { kind: 'gold', gold: 50 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: 100,
  }, NOW, db);
  for (let i = 1; i <= 21; i++) {
    db.docs.set(`adminGrants/pre-${i}`, {
      targetUid: PLAYER.uid, source: 'admin', reward: { kind: 'gold', gold: i },
      labelAr: 'x', createdAt: NOW, createdByEmail: DEV.email, claimedAt: null,
    });
  }
  const redeem = await redeemPromoCode(PLAYER, 'FIFTY22026GOLD', NOW + 1, db);
  const ids = redeem.grants.map((g: AdminGrant) => g.id);
  const goldSum = redeem.grants.reduce((a: number, g: AdminGrant) => a + (g.reward.gold ?? 0), 0);
  check('redeem-21: ok with ALL 22 grants delivered (21 admin + promo)',
    redeem.ok && redeem.grants.length === 22 && goldSum === 50 + 231, JSON.stringify(ids));
  check('redeem-21: each grant delivered exactly once (unique ids)',
    new Set(ids).size === 22 && ids.includes(`promo_FIFTY22026GOLD_${PLAYER.uid}`));
  check('redeem-21: every doc claimed in DB, nothing left to re-flip',
    [...db.docs.entries()].filter(([p]) => p.startsWith('adminGrants/')).every(([, d]) => d.claimedAt !== null));
  const again = await claimMyGrants(PLAYER.uid, NOW + 2, db);
  check('redeem-21: second claim flips nothing (delivered once)',
    again.ok && again.value.length === 0);

  // Pending branch: promo flip forced to fail; flipped admin grants
  // must ride the pending result, promo stays unclaimed (not lost).
  const db2 = new FakeDb();
  await createPromoCode(DEV, {
    code: 'PEND502026XX', reward: { kind: 'gold', gold: 50 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: 100,
  }, NOW, db2);
  for (const [id, gold] of [['pre-777', 777], ['pre-888', 888]] as const) {
    db2.docs.set(`adminGrants/${id}`, {
      targetUid: PLAYER.uid, source: 'admin', reward: { kind: 'gold', gold },
      labelAr: 'x', createdAt: NOW, createdByEmail: DEV.email, claimedAt: null,
    });
  }
  // Fail BOTH flip attempts (by-id first, then claimMyGrants page):
  // otherwise the page claim recovers the promo grant and no pending.
  db2.failTxUpdatePath = `adminGrants/promo_PEND502026XX_${PLAYER.uid}`;
  db2.failTxUpdateTimes = 2;
  const pending = await redeemPromoCode(PLAYER, 'PEND502026XX', NOW + 1, db2);
  const pendingGolds = pending.grants.map((g: AdminGrant) => g.reward.gold).sort((a: number | undefined, b: number | undefined) => (a ?? 0) - (b ?? 0));
  check('redeem-pending: pending result CARRIES flipped 777+888 grants',
    !pending.ok && pending.reason === 'reward-pending' && pendingGolds.join(',') === '777,888',
    JSON.stringify(pending));
  check('redeem-pending: promo grant still unclaimed in DB (not lost)',
    db2.docs.get(`adminGrants/promo_PEND502026XX_${PLAYER.uid}`)?.claimedAt === null);
  const later = await claimMyGrants(PLAYER.uid, NOW + 2, db2);
  check('redeem-pending: promo delivered once by later claim',
    later.ok && later.value.length === 1 && later.value[0].reward.gold === 50);
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  const handler = app.slice(app.indexOf('handleRedeemPromo'), app.indexOf('handlePublishDevNews'));
  check('redeem-pending: App dispatches res.grants before the ok branch',
    handler.indexOf('for (const grant of res.grants)') >= 0 &&
    handler.indexOf('for (const grant of res.grants)') < handler.indexOf('if (res.ok)'));
}

// H. Listener queue (blocker 3): grant arriving mid-claim is delivered;
// failed claim retries on next snapshot.
{
  const db = new FakeDb();
  const seed = (id: string, gold: number) => db.docs.set(`adminGrants/${id}`, {
    targetUid: PLAYER.uid, source: 'admin', reward: { kind: 'gold', gold },
    labelAr: 'x', createdAt: NOW, createdByEmail: DEV.email, claimedAt: null,
  });
  seed('g111', 111);
  let release!: () => void;
  db.txGate = new Promise<void>((r) => { release = r; });
  const delivered: number[] = [];
  const unsub = await subscribeOwnAdminState(PLAYER.uid, {
    onSubscription: () => {}, onPricing: () => {}, onPinned: () => {},
    onGrant: (g: AdminGrant) => delivered.push(g.reward.gold ?? 0), onError: () => {},
  }, db);
  await new Promise((r) => setTimeout(r, 10)); // claim of 111 in flight, gated
  seed('g222', 222);
  db.poke(); // snapshot fires DURING claiming — must queue, not drop
  release();
  await new Promise((r) => setTimeout(r, 30));
  check('listener: mid-claim grant 222 delivered after 111',
    delivered.includes(111) && delivered.includes(222), delivered.join(','));
  check('listener: both grants claimed in DB',
    db.docs.get('adminGrants/g111')?.claimedAt !== null && db.docs.get('adminGrants/g222')?.claimedAt !== null);
  unsub();

  const db2 = new FakeDb();
  db2.docs.set('adminGrants/g333', {
    targetUid: PLAYER.uid, source: 'admin', reward: { kind: 'gold', gold: 333 },
    labelAr: 'x', createdAt: NOW, createdByEmail: DEV.email, claimedAt: null,
  });
  db2.failNextWriteCode = 'unavailable';
  const delivered2: number[] = [];
  const unsub2 = await subscribeOwnAdminState(PLAYER.uid, {
    onSubscription: () => {}, onPricing: () => {}, onPinned: () => {},
    onGrant: (g: AdminGrant) => delivered2.push(g.reward.gold ?? 0), onError: () => {},
  }, db2);
  await new Promise((r) => setTimeout(r, 20));
  check('listener: failed claim delivers nothing yet', delivered2.length === 0, delivered2.join(','));
  db2.poke(); // next snapshot re-triggers
  await new Promise((r) => setTimeout(r, 30));
  check('listener: failed claim retried on next snapshot and delivered',
    delivered2.includes(333), delivered2.join(','));
  unsub2();
}

// I. Negative/typo input never escalates (blocker 5).
{
  const db = new FakeDb();
  const past = await setKingdomPro(DEV, PLAYER.uid, true, NOW - 1000, NOW, db);
  check('validate: past PRO expiry rejected, nothing written', !past.ok && !db.docs.has(`adminSubscriptions/${PLAYER.uid}`));
  const negMax = await createPromoCode(DEV, {
    code: 'NEGMAX', reward: { kind: 'gold', gold: 10 }, active: true,
    startsAt: null, expiresAt: NOW + 86_400_000, maxRedemptions: -3,
  }, NOW, db);
  check('validate: negative promo max rejected (not unlimited)', !negMax.ok && !db.docs.has('codes/NEGMAX'));
  const pastExp = await createPromoCode(DEV, {
    code: 'PASTEXP', reward: { kind: 'gold', gold: 10 }, active: true,
    startsAt: null, expiresAt: NOW - 1, maxRedemptions: 100,
  }, NOW, db);
  check('validate: past promo expiry rejected (not no-expiry)', !pastExp.ok && !db.docs.has('codes/PASTEXP'));
  check('validate: negative proDays/skinDays rewards rejected',
    validateGrantReward({ kind: 'pro', proDays: -3 }) !== null &&
    validateGrantReward({ kind: 'skin', packageId: 'pharaonic', skinDays: -3 }) !== null &&
    validateGrantReward({ kind: 'pro', proDays: 0 }) !== null);
  const neg = parseOptionalPositiveInt('-3', 'المدة');
  const junk = parseOptionalPositiveInt('abc', 'المدة');
  const empty = parseOptionalPositiveInt('', 'المدة');
  const good = parseOptionalPositiveInt('30', 'المدة');
  check('validate: parser rejects negative/junk, empty=null, 30=30',
    !neg.ok && !junk.ok && empty.ok && empty.value === null && good.ok && good.value === 30);
  const panel = readFileSync(new URL('../src/components/AdminConsolePanel.tsx', import.meta.url), 'utf8');
  check('validate: permanent/unlimited are explicit checkboxes in panel',
    panel.includes('دائم (اختيار صريح)') && panel.includes('بلا حد (اختيار صريح)') && panel.includes('بلا انتهاء (اختيار صريح)'));
}

// J. Dead controls honest (blocker 4) + dashboard reflection (blocker 6).
{
  const panel = readFileSync(new URL('../src/components/AdminConsolePanel.tsx', import.meta.url), 'utf8');
  check('dead: no diamond-pack price input presented as a control',
    !panel.includes('diamondPackPrice') && panel.includes('لا يوجد تحكّم في «سعر حزمة الماس»'));
  check('dead: skin prices honestly labelled under TESTING_FREE',
    panel.includes('فترة التجربة المجانية فعّالة') && panel.includes('لا يُخصم حاليًا'));
  check('dead: diamond grant labelled unspendable in-form',
    panel.includes('غير قابل للصرف حاليًا'));
  const store = readFileSync(new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');
  check('dead: store shows free-testing label, not admin price, while TESTING_FREE',
    /TESTING_FREE\s*\n?\s*\? getPackagePriceLabelAr/.test(store));
  check('dash: overview stats qualified as loaded-capped',
    panel.includes('ضمن القوائم المحمّلة فقط') && panel.includes('قاعدة البيانات.'));
  const header = panel.slice(panel.indexOf('<header'), panel.indexOf('</header>'));
  check('dash: message/confirm inside sticky header', header.includes('{message &&') && header.includes('{confirm &&'));
  check('dash: selected detail scrolls into view', panel.includes('scrollIntoView'));
  const net = readFileSync(new URL('../src/net/adminConsole.ts', import.meta.url), 'utf8');
  check('dash: subscriptions listener ordered by updatedAt desc',
    net.includes("collection: 'adminSubscriptions', orderBy: { field: 'updatedAt', direction: 'desc' }"));
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('dash: verified action return merged into view', app.includes('mergeVerifiedSubscription'));
  check('dash: redeem dispatches every claimed grant', app.includes('for (const grant of res.grants)'));
}

// K. Permanent PRO revoke path + pre-fix identification guidance.
{
  const db = new FakeDb();
  const s0 = createFreshGameState();
  const perm: AdminGrant = {
    id: 'g-perm2', targetUid: PLAYER.uid, source: 'promo',
    reward: { kind: 'pro', proDays: null }, labelAr: 'PRO', createdAt: NOW,
    createdByEmail: DEV.email, claimedAt: NOW, promoCode: 'PERM',
  };
  const s1 = gameReducer(s0, { type: 'APPLY_RECORDED_GRANT', grant: perm, now: NOW });
  check('revoke: permanent PRO live before revoke', isPromoProLive(s1, NOW + 86400000));
  const revoked = await revokePromoPro(DEV, PLAYER.uid, NOW + 10, db);
  check('revoke: developer revocation verified in DB',
    revoked.ok && db.docs.get(`adminSubscriptions/${PLAYER.uid}`)?.promoProRevokedAt === NOW + 10);
  const s2 = gameReducer(s1, { type: 'REVOKE_PROMO_PRO', revokedAt: NOW + 10 });
  check('revoke: permanent PRO no longer live after revoke', !isPromoProLive(s2, NOW + 86400000));
  const perm2: AdminGrant = { ...perm, id: 'g-perm3' };
  const s3 = gameReducer(s2, { type: 'APPLY_RECORDED_GRANT', grant: perm2, now: NOW + 20 });
  const s4 = gameReducer(s3, { type: 'REVOKE_PROMO_PRO', revokedAt: NOW + 10 });
  check('revoke: later grant re-activates; stale revocation cannot re-revoke',
    isPromoProLive(s4, NOW + 86400000));
  const alien = await revokePromoPro(PLAYER, PLAYER.uid, NOW + 30, db);
  check('revoke: non-developer refused', !alien.ok);
  const panel = readFileSync(new URL('../src/components/AdminConsolePanel.tsx', import.meta.url), 'utf8');
  check('revoke: grants tab identifies claimed permanent PRO + re-grant guidance',
    panel.includes('منح PRO الدائم المستلمة') && panel.includes('أعد منحه'));
}

console.log(`\n==== DEV-DASHBOARD RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
