// Developer dashboard (item 2 rebuild, 2026-12-08): wide, sectioned,
// phone-first. Rendered ONLY behind developer identity + developer
// mode; every handler re-checks identity in the net layer and
// Firestore rules §15 enforce server-side. All state shown here is
// read/listened from Firestore by the App layer — nothing optimistic:
// an action's success message appears only after write + read-back
// verification in the net layer, and lists update from listeners.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  adminActionLabelAr,
  isSubscriptionProLive,
  parseOptionalPositiveInt,
  resolveSkinPriceDiamonds,
  rewardLabelAr,
  searchKingdomRows,
  validateGrantReward,
  type AdminAuditEntry,
  type AdminGrant,
  type AdminKingdomRow,
  type GrantReward,
  type PricingConfig,
  type PromoCode,
} from '../game/adminConsole';
import { TESTING_FREE, THEME_PACKAGES, type PackageId } from '../game/themePackages';
import { diamondsCountAr } from '../game/countNounAr';

export interface AdminMessage {
  kind: 'success' | 'error' | 'warning';
  text: string;
}

export interface AdminConsoleHandlers {
  onSetPro(uid: string, pro: boolean, expiresAt: number | null): void;
  onSetSuspended(uid: string, suspended: boolean): void;
  onSetRoles(uid: string, roles: string[]): void;
  onRevokePromoPro(uid: string): void;
  onSavePricing(config: PricingConfig): void;
  onBroadcast(title: string, body: string): void;
  onPin(title: string, body: string): void;
  onUnpin(): void;
  onGrant(uid: string, reward: GrantReward, labelAr: string): void;
  onCreatePromo(promo: Omit<PromoCode, 'redeemedCount' | 'createdAt' | 'createdByEmail'>): void;
  onSetPromoActive(code: string, active: boolean): void;
  onLookupUid(uid: string): void;
  onRefresh(): void;
  onClose(): void;
}

interface Props {
  kingdoms: AdminKingdomRow[];
  audit: AdminAuditEntry[];
  codes: PromoCode[];
  grants: AdminGrant[];
  pricing: PricingConfig;
  pinned: { title: string; body: string } | null;
  busy: boolean;
  message: AdminMessage | null;
  loadError: string | null;
  lastRefreshAt: number | null;
  handlers: AdminConsoleHandlers;
}

type Tab = 'overview' | 'kingdoms' | 'pro' | 'codes' | 'grants' | 'prices' | 'broadcast' | 'log';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'kingdoms', label: 'الممالك' },
  { id: 'pro', label: 'الاشتراكات PRO' },
  { id: 'codes', label: 'الأكواد' },
  { id: 'grants', label: 'المنح' },
  { id: 'prices', label: 'الأسعار' },
  { id: 'broadcast', label: 'البث' },
  { id: 'log', label: 'السجل' },
];

const inputCls =
  'w-full min-w-0 rounded-lg border border-stone-700 bg-stone-800 px-3 py-2.5 text-base text-stone-100 placeholder:text-stone-500';
const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50';
const primaryBtn = `${btnCls} bg-amber-500 text-stone-900`;
const ghostBtn = `${btnCls} border border-stone-600 bg-stone-800 text-stone-100`;
const dangerBtn = `${btnCls} bg-red-800 text-white`;
const cardCls = 'rounded-xl border border-stone-700 bg-stone-800/60 p-3 sm:p-4';

function Chip({ tone, children }: { tone: 'pro' | 'free' | 'bad' | 'ok' | 'muted'; children: string }) {
  const tones = {
    pro: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    free: 'bg-stone-700/60 text-stone-300 border-stone-600',
    bad: 'bg-red-900/60 text-red-200 border-red-700',
    ok: 'bg-emerald-900/60 text-emerald-200 border-emerald-700',
    muted: 'bg-stone-800 text-stone-400 border-stone-700',
  } as const;
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function statusChips(row: AdminKingdomRow, now: number) {
  const sub = row.subscription;
  if (sub?.suspended) return <Chip tone="bad">مُعلّقة</Chip>;
  if (isSubscriptionProLive(sub, now)) {
    return <Chip tone="pro">{sub?.proExpiresAt ? `PRO حتى ${new Date(sub.proExpiresAt).toLocaleDateString('ar-EG')}` : 'PRO دائم'}</Chip>;
  }
  if (sub?.proActive && sub.proExpiresAt && now >= sub.proExpiresAt) return <Chip tone="muted">انتهى PRO</Chip>;
  return <Chip tone="free">مجاني</Chip>;
}

interface RewardDraft {
  kind: GrantReward['kind'];
  amount: string;
  packageId: PackageId;
  days: string;
  /** Permanent is an EXPLICIT choice only — never inferred from an
   * empty/negative/typo duration (senior review blocker 5). */
  permanent: boolean;
}
const emptyReward: RewardDraft = { kind: 'gold', amount: '', packageId: 'pharaonic', days: '', permanent: false };

function rewardFromDraft(d: RewardDraft): { reward: GrantReward } | { errorAr: string } {
  const amount = parseOptionalPositiveInt(d.amount, 'الكمية');
  if (!amount.ok) return { errorAr: amount.errorAr };
  const days = parseOptionalPositiveInt(d.days, 'المدة بالأيام', 3650);
  if (!days.ok) return { errorAr: days.errorAr };
  const duration = (): { value: number | null } | { errorAr: string } => {
    if (d.permanent) return { value: null };
    if (days.value === null) {
      return { errorAr: 'اختر مدة بالأيام أو فعّل «دائم» صراحة —\nالفراغ وحده لا يعني دائمًا.' };
    }
    return { value: days.value };
  };
  switch (d.kind) {
    case 'gold':
    case 'diamonds':
    case 'resources': {
      if (amount.value === null) return { errorAr: 'أدخل الكمية أولًا.' };
      if (d.kind === 'gold') return { reward: { kind: 'gold', gold: amount.value } };
      if (d.kind === 'diamonds') return { reward: { kind: 'diamonds', diamonds: amount.value } };
      return { reward: { kind: 'resources', resources: { wheat: amount.value } } };
    }
    case 'skin':
    case 'skin_bundle': {
      const dur = duration();
      if ('errorAr' in dur) return dur;
      return { reward: { kind: d.kind, packageId: d.packageId, skinDays: dur.value } };
    }
    case 'pro': {
      const dur = duration();
      if ('errorAr' in dur) return dur;
      return { reward: { kind: 'pro', proDays: dur.value } };
    }
    case 'referral':
      // Referral rewards are minted only by the registration
      // transaction at Ahmed's fixed table, never from this form.
      return { errorAr: 'جوائز الإحالة ثابتة وتتولد من تسجيل الدعوة، مش من لوحة الإدارة.' };
  }
}

/** Honest in-form warnings for rewards with limits (blocker 4). */
function rewardWarningAr(reward: GrantReward): string {
  if (reward.kind === 'diamonds') {
    return ' تنبيه: الماس رصيد مسجّل يظهر لصاحبه في المتجر،\nغير قابل للصرف حاليًا.';
  }
  if (reward.kind === 'pro' && !reward.proDays) {
    return ' PRO الدائم لا ينتهي تلقائيًا؛ يمكن إلغاؤه لاحقًا\nمن تفاصيل المملكة بزر «إلغاء PRO المنح والأكواد».';
  }
  return '';
}

function RewardForm({ draft, onChange }: { draft: RewardDraft; onChange(d: RewardDraft): void }) {
  const needsAmount = draft.kind === 'gold' || draft.kind === 'diamonds' || draft.kind === 'resources';
  const needsPackage = draft.kind === 'skin' || draft.kind === 'skin_bundle';
  const needsDays = draft.kind === 'pro' || needsPackage;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <label className="block">
        <span className="mb-1 block text-xs text-stone-400">نوع المكافأة</span>
        <select className={inputCls} value={draft.kind} onChange={(e) => onChange({ ...draft, kind: e.target.value as GrantReward['kind'] })}>
          <option value="gold">ذهب</option>
          <option value="diamonds">ماس (رصيد مسجّل — غير قابل للصرف حاليًا)</option>
          <option value="resources">قمح (موارد)</option>
          <option value="skin">مظهر</option>
          <option value="skin_bundle">حزمة مظهر</option>
          <option value="pro">اشتراك PRO</option>
        </select>
      </label>
      {needsAmount && (
        <label className="block">
          <span className="mb-1 block text-xs text-stone-400">الكمية</span>
          <input className={inputCls} inputMode="numeric" value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value })} placeholder="مثال: 500" />
        </label>
      )}
      {needsPackage && (
        <label className="block">
          <span className="mb-1 block text-xs text-stone-400">المظهر</span>
          <select className={inputCls} value={draft.packageId} onChange={(e) => onChange({ ...draft, packageId: e.target.value as PackageId })}>
            {(Object.keys(THEME_PACKAGES) as PackageId[]).map((id) => (
              <option key={id} value={id}>{THEME_PACKAGES[id].nameAr}</option>
            ))}
          </select>
        </label>
      )}
      {needsDays && (
        <label className="block">
          <span className="mb-1 block text-xs text-stone-400">المدة بالأيام</span>
          <input className={inputCls} inputMode="numeric" value={draft.days} disabled={draft.permanent}
            onChange={(e) => onChange({ ...draft, days: e.target.value })} placeholder="مثال: 30" />
        </label>
      )}
      {needsDays && (
        <label className="flex min-h-[44px] items-center gap-2 self-end text-sm font-bold">
          <input type="checkbox" className="h-5 w-5" checked={draft.permanent}
            onChange={(e) => onChange({ ...draft, permanent: e.target.checked })} />
          دائم (اختيار صريح)
        </label>
      )}
      {draft.kind === 'diamonds' && (
        <p className="col-span-2 m-0 text-xs font-bold text-amber-300 sm:col-span-4">
          رصيد مسجّل يظهر في المتجر — غير قابل<br />
          للصرف حاليًا، فلا تقدّمه للاعبين كمكافأة قابلة للاستخدام<br />
          بعد.
        </p>
      )}
    </div>
  );
}

export function AdminConsolePanel(props: Props) {
  const { kingdoms, audit, codes, grants, pricing, pinned, busy, message, loadError, lastRefreshAt, handlers } = props;
  const [tab, setTab] = useState<Tab>('overview');
  const [query, setQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [proFilter, setProFilter] = useState<'all' | 'pro' | 'free' | 'suspended'>('all');
  const [proDays, setProDays] = useState('');
  const [proPermanent, setProPermanent] = useState(false);
  const [rolesText, setRolesText] = useState('');
  const [grantDraft, setGrantDraft] = useState<RewardDraft>(emptyReward);
  const [grantUid, setGrantUid] = useState('');
  const [promoCodeText, setPromoCodeText] = useState('');
  const [promoDraft, setPromoDraft] = useState<RewardDraft>(emptyReward);
  const [promoMax, setPromoMax] = useState('');
  const [promoUnlimited, setPromoUnlimited] = useState(false);
  const [promoValidDays, setPromoValidDays] = useState('');
  const [promoNoExpiry, setPromoNoExpiry] = useState(false);
  const [skinPrices, setSkinPrices] = useState<Record<string, string>>({});
  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [pinTitle, setPinTitle] = useState('');
  const [pinBody, setPinBody] = useState('');
  const [confirm, setConfirm] = useState<{ label: string; run: () => void } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);
  // Selected detail scrolls into view (phone scroll-hunt, blocker 6).
  useEffect(() => {
    if (selectedUid) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedUid, tab]);

  const now = Date.now();
  const rows = useMemo(() => searchKingdomRows(kingdoms, query), [kingdoms, query]);
  const selected = kingdoms.find((k) => k.uid === selectedUid) ?? null;
  const proCount = kingdoms.filter((k) => isSubscriptionProLive(k.subscription, now)).length;
  const suspendedCount = kingdoms.filter((k) => k.subscription?.suspended).length;
  const activeCodes = codes.filter((c) => c.active).length;
  const totalRedemptions = codes.reduce((a, c) => a + c.redeemedCount, 0);
  const pendingGrants = grants.filter((g) => g.claimedAt === null).length;

  const ask = (label: string, run: () => void) => setConfirm({ label, run });
  const selectKingdom = (row: AdminKingdomRow) => {
    setSelectedUid(row.uid);
    setRolesText((row.subscription?.roles ?? []).join(', '));
    setGrantUid(row.uid);
  };

  const kingdomCard = (row: AdminKingdomRow) => (
    <button key={row.uid} type="button" onClick={() => selectKingdom(row)}
      className={`${cardCls} w-full text-right ${selectedUid === row.uid ? 'border-amber-500' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 break-words font-bold">{row.nameAr || 'مملكة بلا اسم'}</span>
        {statusChips(row, now)}
      </div>
      <div className="mt-1 break-words text-sm text-stone-400">
        الحاكم: {row.rulerName || '—'} · السكان: {row.population}
        {row.lastActiveAt ? ` · آخر نشاط: ${new Date(row.lastActiveAt).toLocaleString('ar-EG')}` : ''}
      </div>
      <div className="mt-1 break-all text-xs text-stone-500" dir="ltr">{row.uid}</div>
    </button>
  );

  const selectedDetail = selected && (
    <section ref={detailRef} className={`${cardCls} scroll-mt-56 border-amber-700/60`}>
      <h3 className="mt-0 break-words text-lg font-extrabold">{selected.nameAr || 'مملكة'} — {selected.rulerName || '—'}</h3>
      <div className="flex flex-wrap items-center gap-2">
        {statusChips(selected, now)}
        {(selected.subscription?.roles ?? []).map((r) => <Chip key={r} tone="muted">{r}</Chip>)}
        <span className="text-sm text-stone-400">السكان: {selected.population}</span>
      </div>
      <p className="break-all text-xs text-stone-500" dir="ltr">{selected.uid}</p>

      <h4 className="mb-2 mt-4 font-bold">اشتراك PRO</h4>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block w-44">
          <span className="mb-1 block text-xs text-stone-400">مدة التفعيل بالأيام</span>
          <input className={inputCls} inputMode="numeric" value={proDays} disabled={proPermanent}
            onChange={(e) => setProDays(e.target.value)} placeholder="مثال: 30" />
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-bold">
          <input type="checkbox" className="h-5 w-5" checked={proPermanent}
            onChange={(e) => setProPermanent(e.target.checked)} />
          دائم (اختيار صريح)
        </label>
        {isSubscriptionProLive(selected.subscription, now) ? (
          <button type="button" className={dangerBtn} disabled={busy}
            onClick={() => ask(`إيقاف PRO الاشتراك عن «${selected.nameAr || selected.uid}»؟ لا\nيؤثر هذا في PRO الممنوح بمنحة أو كود.`, () => handlers.onSetPro(selected.uid, false, null))}>
            إيقاف PRO الاشتراك
          </button>
        ) : (
          <button type="button" className={primaryBtn} disabled={busy}
            onClick={() => {
              if (proPermanent) { setFormError(null); handlers.onSetPro(selected.uid, true, null); return; }
              const days = parseOptionalPositiveInt(proDays, 'مدة PRO بالأيام', 3650);
              if (!days.ok) { setFormError(days.errorAr); return; }
              if (days.value === null) { setFormError('اختر مدة بالأيام أو فعّل «دائم» صراحة —\nالفراغ وحده لا يعني دائمًا.'); return; }
              setFormError(null);
              handlers.onSetPro(selected.uid, true, Date.now() + days.value * 86400000);
            }}>
            تفعيل PRO
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={dangerBtn} disabled={busy}
          onClick={() => ask(`إلغاء PRO الممنوح بالمنح/الأكواد عن «${selected.nameAr || selected.uid}»\n(الدائم أيضًا)؟ يصل الإلغاء لصاحبه وهو داخل اللعبة\nأو عند دخوله التالي، ومنحة لاحقة تستطيع إعادة\nالتفعيل.`,
            () => handlers.onRevokePromoPro(selected.uid))}>
          إلغاء PRO المنح والأكواد
        </button>
        <span className="text-xs text-stone-400">مسار إلغاء PRO الدائم من المنح/الأكواد — منفصل<br />
عن PRO الاشتراك أعلاه.</span>
      </div>

      <h4 className="mb-2 mt-4 font-bold">حالة المملكة</h4>
      {selected.subscription?.suspended ? (
        <button type="button" className={primaryBtn} disabled={busy}
          onClick={() => handlers.onSetSuspended(selected.uid, false)}>إعادة تفعيل المملكة</button>
      ) : (
        <button type="button" className={dangerBtn} disabled={busy}
          onClick={() => ask(`تعليق «${selected.nameAr || selected.uid}»؟ سيتوقف تداولها في سوق اللاعبين\nحتى تعيد تفعيلها.`,
            () => handlers.onSetSuspended(selected.uid, true))}>
          تعليق المملكة
        </button>
      )}

      <h4 className="mb-2 mt-4 font-bold">الأدوار</h4>
      <p className="mt-0 text-xs text-stone-400">أدوار مسجّلة للتنظيم والمتابعة — لا تمنح أي<br />
صلاحية داخل اللعبة حاليًا.</p>
      <div className="flex flex-wrap gap-2">
        <input className={`${inputCls} flex-1`} value={rolesText} onChange={(e) => setRolesText(e.target.value)}
          placeholder="مثال: مشرف، مختبر" />
        <button type="button" className={ghostBtn} disabled={busy}
          onClick={() => handlers.onSetRoles(selected.uid, rolesText.split(/[,،]/).map((s) => s.trim()).filter(Boolean))}>
          حفظ الأدوار
        </button>
      </div>

      <h4 className="mb-2 mt-4 font-bold">منحة مسجّلة لهذه المملكة</h4>
      <RewardForm draft={grantDraft} onChange={setGrantDraft} />
      <button type="button" className={`${primaryBtn} mt-2`} disabled={busy}
        onClick={() => {
          const built = rewardFromDraft(grantDraft);
          if ('errorAr' in built) { setFormError(built.errorAr); return; }
          const invalid = validateGrantReward(built.reward);
          if (invalid) { setFormError(invalid); return; }
          setFormError(null);
          ask(`إرسال منحة «${rewardLabelAr(built.reward)}» إلى «${selected.nameAr || selected.uid}\n»؟ يستلمها صاحبها فورًا إن كان داخل اللعبة،\nأو عند دخوله التالي.${rewardWarningAr(built.reward)}`,
            () => handlers.onGrant(selected.uid, built.reward, 'منحة من لوحة المطوّر'));
        }}>
        إرسال المنحة
      </button>
    </section>
  );

  return (
    <div dir="rtl" className="fixed inset-0 z-[90] overflow-y-auto bg-stone-950/95 text-stone-100">
      <div className="mx-auto w-full max-w-6xl px-3 pb-10 sm:px-5">
        <header className="sticky top-0 z-10 -mx-3 bg-stone-950 px-3 pb-2 pt-3 sm:-mx-5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-xl font-extrabold sm:text-2xl">لوحة تحكّم المطوّر</h2>
            <div className="flex gap-2">
              <button type="button" className={ghostBtn} disabled={busy} onClick={handlers.onRefresh}>
                {busy ? 'جارٍ التحديث…' : 'تحديث الآن'}
              </button>
              <button type="button" className={ghostBtn} onClick={handlers.onClose}>إغلاق ✕</button>
            </div>
          </div>
          <p className="mb-2 mt-1 text-xs text-stone-400">
            البيانات حيّة من قاعدة البيانات{lastRefreshAt ? ` · آخر تحديث للممالك: ${new Date(lastRefreshAt).toLocaleTimeString('ar-EG')}` : ''}
            {' '}· لا تظهر رسالة نجاح إلا بعد تأكيد الكتابة وإعادة القراءة.
          </p>
          <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="أقسام اللوحة">
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)}
                className={`min-h-[44px] shrink-0 rounded-lg px-3 py-2 text-sm font-bold ${tab === t.id ? 'bg-amber-500 text-stone-900' : 'bg-stone-800 text-stone-200'}`}>
                {t.label}
              </button>
            ))}
          </nav>
          {/* Feedback lives INSIDE the sticky header: always reachable
              on phone, never a scroll-hunt (blocker 6). */}
          {loadError && (
            <p className="mb-2 rounded-lg border border-red-700 bg-red-950 px-3 py-2 font-bold text-red-200">{loadError}</p>
          )}
          {message && (
            <p className={`mb-2 rounded-lg border px-3 py-2 font-bold ${
              message.kind === 'success'
                ? 'border-emerald-700 bg-emerald-950 text-emerald-200'
                : message.kind === 'warning'
                  ? 'border-amber-700 bg-amber-950 text-amber-200'
                  : 'border-red-700 bg-red-950 text-red-200'
            }`}>{message.text}</p>
          )}
          {formError && (
            <p className="mb-2 rounded-lg border border-red-700 bg-red-950 px-3 py-2 font-bold text-red-200">{formError}</p>
          )}
          {confirm && (
            <div className="mb-2 rounded-xl border border-amber-500 bg-stone-900 p-4 shadow-xl">
              <p className="mt-0 font-bold">{confirm.label}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primaryBtn} disabled={busy}
                  onClick={() => { const run = confirm.run; setConfirm(null); run(); }}>
                  تأكيد التنفيذ
                </button>
                <button type="button" className={ghostBtn} onClick={() => setConfirm(null)}>إلغاء</button>
              </div>
            </div>
          )}
        </header>


        {tab === 'overview' && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['الممالك المحمّلة (أحدث 50)', kingdoms.length],
                ['PRO فعّالة ضمن المحمّلة', proCount],
                ['مُعلّقة ضمن المحمّلة', suspendedCount],
                ['أكواد نشطة ضمن المحمّلة', activeCodes],
                ['استخدامات الأكواد المحمّلة', totalRedemptions],
                ['منح معلّقة ضمن المحمّلة', pendingGrants],
              ].map(([label, value]) => (
                <div key={label as string} className={cardCls}>
                  <div className="text-2xl font-extrabold text-amber-300">{value}</div>
                  <div className="text-xs text-stone-400">{label}</div>
                </div>
              ))}
            </div>
            <p className="m-0 text-xs text-stone-400">الأرقام أعلاه ضمن القوائم المحمّلة فقط (حتى 50<br />
في كل قائمة، الأحدث أولًا) — ليست إجمالي<br />
قاعدة البيانات.</p>
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">الرسالة المثبّتة الحالية</h3>
              {pinned ? (
                <p className="break-words"><b>{pinned.title}</b> — {pinned.body}</p>
              ) : (
                <p className="text-stone-400">لا توجد رسالة مثبّتة الآن.</p>
              )}
            </section>
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">أحدث إجراءات الإدارة</h3>
              {audit.length === 0 && <p className="text-stone-400">لا إجراءات مسجّلة بعد.</p>}
              {audit.slice(0, 5).map((a) => (
                <div key={a.id} className="border-b border-stone-700 py-2 text-sm last:border-0">
                  <b>{adminActionLabelAr(a.action)}</b> · {a.detailAr}
                  <div className="text-xs text-stone-500">{new Date(a.createdAt).toLocaleString('ar-EG')}</div>
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === 'kingdoms' && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              <input className={`${inputCls} flex-1`} value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالاسم أو الحاكم أو المعرّف…" />
              {query.trim() && (
                <button type="button" className={ghostBtn} disabled={busy}
                  onClick={() => handlers.onLookupUid(query.trim())}>
                  بحث بالمعرّف في قاعدة البيانات
                </button>
              )}
            </div>
            <p className="m-0 text-xs text-stone-400">تُعرض أحدث 50 مملكة نشاطًا؛ أي مملكة أقدم<br />
تُجلب بمعرّفها من البحث.</p>
            {rows.length === 0 && (
              <p className="text-stone-400">
                {kingdoms.length === 0
                  ? 'لا ممالك محمّلة بعد — إن استمر ذلك\nفاضغط «تحديث الآن» وتأكد من الاتصال.'
                  : 'لا نتائج مطابقة في القائمة المحمّلة. جرّب «بحث\nبالمعرّف في قاعدة البيانات».'}
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{rows.map(kingdomCard)}</div>
            {selectedDetail}
          </div>
        )}

        {tab === 'pro' && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-1">
              {([['all', 'الكل'], ['pro', 'PRO'], ['free', 'مجاني'], ['suspended', 'مُعلّقة']] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setProFilter(id)}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-sm font-bold ${proFilter === id ? 'bg-amber-500 text-stone-900' : 'bg-stone-800'}`}>
                  {label}
                </button>
              ))}
            </div>
            <p className="text-sm text-stone-400">اختر مملكة لفتح تفاصيلها وتفعيل PRO بمدة محددة<br />
أو دائمًا، أو إيقافه.</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {kingdoms
                .filter((k) =>
                  proFilter === 'all' ? true
                  : proFilter === 'pro' ? isSubscriptionProLive(k.subscription, now)
                  : proFilter === 'suspended' ? !!k.subscription?.suspended
                  : !isSubscriptionProLive(k.subscription, now) && !k.subscription?.suspended)
                .map(kingdomCard)}
            </div>
            {selectedDetail}
          </div>
        )}

        {tab === 'codes' && (
          <div className="mt-3 space-y-3">
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">إنشاء كود ترويجي</h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-stone-400">الكود (حروف/أرقام إنجليزية)</span>
                  <input className={inputCls} dir="ltr" value={promoCodeText}
                    onChange={(e) => setPromoCodeText(e.target.value.toUpperCase())} placeholder="WELCOME50" />
                </label>
                <div>
                  <label className="block">
                    <span className="mb-1 block text-xs text-stone-400">أقصى عدد استخدامات</span>
                    <input className={inputCls} inputMode="numeric" value={promoMax} disabled={promoUnlimited}
                      onChange={(e) => setPromoMax(e.target.value)} placeholder="مثال: 100" />
                  </label>
                  <label className="mt-1 flex min-h-[44px] items-center gap-2 text-sm font-bold">
                    <input type="checkbox" className="h-5 w-5" checked={promoUnlimited}
                      onChange={(e) => setPromoUnlimited(e.target.checked)} />
                    بلا حد (اختيار صريح)
                  </label>
                </div>
                <div>
                  <label className="block">
                    <span className="mb-1 block text-xs text-stone-400">صلاحية الكود بالأيام</span>
                    <input className={inputCls} inputMode="numeric" value={promoValidDays} disabled={promoNoExpiry}
                      onChange={(e) => setPromoValidDays(e.target.value)} placeholder="مثال: 7" />
                  </label>
                  <label className="mt-1 flex min-h-[44px] items-center gap-2 text-sm font-bold">
                    <input type="checkbox" className="h-5 w-5" checked={promoNoExpiry}
                      onChange={(e) => setPromoNoExpiry(e.target.checked)} />
                    بلا انتهاء (اختيار صريح)
                  </label>
                </div>
              </div>
              <div className="mt-2"><RewardForm draft={promoDraft} onChange={setPromoDraft} /></div>
              <button type="button" className={`${primaryBtn} mt-3`} disabled={busy || !promoCodeText.trim()}
                onClick={() => {
                  const built = rewardFromDraft(promoDraft);
                  if ('errorAr' in built) { setFormError(built.errorAr); return; }
                  const invalid = validateGrantReward(built.reward);
                  if (invalid) { setFormError(invalid); return; }
                  const max = parseOptionalPositiveInt(promoMax, 'أقصى عدد استخدامات');
                  if (!max.ok) { setFormError(max.errorAr); return; }
                  if (!promoUnlimited && max.value === null) { setFormError('أدخل أقصى عدد استخدامات أو فعّل «بلا حد» صراحة.'); return; }
                  const validDays = parseOptionalPositiveInt(promoValidDays, 'صلاحية الكود بالأيام', 3650);
                  if (!validDays.ok) { setFormError(validDays.errorAr); return; }
                  if (!promoNoExpiry && validDays.value === null) { setFormError('أدخل صلاحية الكود بالأيام أو فعّل «بلا انتهاء» صراحة.'); return; }
                  setFormError(null);
                  const create = () => handlers.onCreatePromo({
                    code: promoCodeText.trim(),
                    reward: built.reward,
                    active: true,
                    startsAt: Date.now(),
                    expiresAt: promoNoExpiry || validDays.value === null ? null : Date.now() + validDays.value * 86400000,
                    maxRedemptions: promoUnlimited ? null : max.value,
                  });
                  const warning = rewardWarningAr(built.reward);
                  if (warning) ask(`إنشاء الكود بمكافأة «${rewardLabelAr(built.reward)}»؟${warning}`, create);
                  else create();
                }}>
                إنشاء الكود
              </button>
              <p className="text-xs text-stone-400">كل حساب يستخدم الكود مرة واحدة فقط —<br />
تفرضها قاعدة البيانات نفسها، والمكافأة تُسجّل في دفتر<br />
المملكة.</p>
            </section>
            <div className="grid gap-2 sm:grid-cols-2">
              {codes.map((c) => (
                <section key={c.code} className={cardCls}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <b dir="ltr">{c.code}</b>
                    {c.active ? <Chip tone="ok">نشط</Chip> : <Chip tone="bad">موقوف</Chip>}
                  </div>
                  <p className="mb-1 mt-2 text-sm">المكافأة: {rewardLabelAr(c.reward)}</p>
                  <p className="m-0 text-sm text-stone-400">
                    استُخدم {c.redeemedCount}{c.maxRedemptions ? ` من ${c.maxRedemptions}` : ' مرة'}
                    {c.expiresAt ? ` · ينتهي ${new Date(c.expiresAt).toLocaleDateString('ar-EG')}` : ' · بلا انتهاء'}
                  </p>
                  {c.active ? (
                    <button type="button" className={`${dangerBtn} mt-2`} disabled={busy}
                      onClick={() => ask(`إيقاف الكود ${c.code}؟ لن يستطيع أحد استخدامه بعدها.`,
                        () => handlers.onSetPromoActive(c.code, false))}>
                      إيقاف الكود
                    </button>
                  ) : (
                    <button type="button" className={`${primaryBtn} mt-2`} disabled={busy}
                      onClick={() => handlers.onSetPromoActive(c.code, true)}>
                      إعادة تفعيل الكود
                    </button>
                  )}
                </section>
              ))}
            </div>
            {codes.length === 0 && <p className="text-stone-400">لا أكواد بعد — أنشئ أول كود من النموذج أعلاه.</p>}
          </div>
        )}

        {tab === 'grants' && (
          <div className="mt-3 space-y-3">
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">منحة مباشرة بمعرّف الحساب</h3>
              <label className="mb-2 block">
                <span className="mb-1 block text-xs text-stone-400">معرّف حساب المملكة المستلمة</span>
                <input className={inputCls} dir="ltr" value={grantUid} onChange={(e) => setGrantUid(e.target.value)}
                  placeholder="اختر مملكة من تبويب الممالك أو الصق المعرّف" />
              </label>
              <RewardForm draft={grantDraft} onChange={setGrantDraft} />
              <button type="button" className={`${primaryBtn} mt-3`} disabled={busy || !grantUid.trim()}
                onClick={() => {
                  const built = rewardFromDraft(grantDraft);
                  if ('errorAr' in built) { setFormError(built.errorAr); return; }
                  const invalid = validateGrantReward(built.reward);
                  if (invalid) { setFormError(invalid); return; }
                  setFormError(null);
                  ask(`إرسال منحة «${rewardLabelAr(built.reward)}» إلى الحساب المحدد؟${rewardWarningAr(built.reward)}`,
                    () => handlers.onGrant(grantUid.trim(), built.reward, 'منحة من لوحة المطوّر'));
                }}>
                إرسال المنحة
              </button>
              <p className="text-xs text-stone-400">المنحة وثيقة مسجّلة يستلمها صاحبها فورًا إن كان<br />
داخل اللعبة أو عند دخوله التالي، وتظهر كقيد<br />
صريح في دفتر مملكته.</p>
            </section>
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">منح PRO الدائم المستلمة (ضمن المحمّلة)</h3>
              <p className="text-sm text-stone-400">
                هذه الحسابات استلمت PRO دائمًا بمنحة أو كود.<br />
                من استلمها قبل إصلاح التفعيل قد لا يكون<br />
                PRO فعّالًا عنده فعليًا —
                أعد منحه أو فعّل PRO الاشتراك له من<br />
                تفاصيل مملكته. وإلغاء PRO الدائم يكون من تفاصيل<br />
                المملكة بزر «إلغاء PRO المنح والأكواد».
              </p>
              {grants.filter((g) => g.reward.kind === 'pro' && !g.reward.proDays && g.claimedAt).length === 0 && (
                <p className="text-stone-400">لا منح PRO دائم مستلمة في القائمة المحمّلة.</p>
              )}
              {grants.filter((g) => g.reward.kind === 'pro' && !g.reward.proDays && g.claimedAt).map((g) => (
                <div key={g.id} className="border-b border-stone-700 py-2 last:border-0">
                  <b>PRO دائم</b>
                  <span className="text-sm text-stone-400"> · {g.source === 'promo' ? `كود ${g.promoCode ?? ''}` : 'منحة إدارية'} · استُلم {new Date(g.claimedAt as number).toLocaleString('ar-EG')}</span>
                  <div className="break-all text-xs text-stone-500" dir="ltr">{g.targetUid}</div>
                </div>
              ))}
            </section>
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">أحدث المنح (حتى 50)</h3>
              {grants.length === 0 && <p className="text-stone-400">لا منح مسجّلة بعد.</p>}
              {grants.map((g) => (
                <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-700 py-2 last:border-0">
                  <div className="min-w-0">
                    <b>{rewardLabelAr(g.reward)}</b>
                    <span className="text-sm text-stone-400"> · {g.source === 'promo' ? `كود ${g.promoCode ?? ''}` : 'منحة إدارية'}</span>
                    <div className="break-all text-xs text-stone-500" dir="ltr">{g.targetUid}</div>
                    <div className="text-xs text-stone-500">{new Date(g.createdAt).toLocaleString('ar-EG')}</div>
                  </div>
                  {g.claimedAt ? <Chip tone="ok">تم الاستلام</Chip> : <Chip tone="pro">بانتظار الاستلام</Chip>}
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === 'prices' && (
          <div className="mt-3 space-y-3">
            {TESTING_FREE ? (
              <p className="rounded-lg border border-amber-700 bg-amber-950 px-3 py-2 font-bold text-amber-200">
                فترة التجربة المجانية فعّالة: المظاهر تُمنح للاعبين بـ0<br />
                حاليًا مهما كان السعر المضبوط هنا.
                الأسعار أدناه تُحفظ في قاعدة البيانات لما بعد<br />
                التجربة، والمتجر يعرض للاعب «مجاني — فترة التجربة»<br />
                بصدق.
              </p>
            ) : (
              <p className="text-sm text-stone-400">الأسعار الحالية مقروءة من قاعدة البيانات، والتغيير يصل<br />
اللاعبين وهم داخل اللعبة.</p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(THEME_PACKAGES) as PackageId[]).map((id) => (
                <section key={id} className={cardCls}>
                  <h3 className="mt-0 font-extrabold">{THEME_PACKAGES[id].nameAr}</h3>
                  <p className="text-sm text-stone-400">
                    السعر المضبوط: {diamondsCountAr(resolveSkinPriceDiamonds(pricing, id))}
                    {pricing.skinPricesDiamonds[id] !== undefined ? ' (سعر مضبوط من الإدارة)' : ' (السعر الأساسي)'}
                    {TESTING_FREE ? ' — لا يُخصم حاليًا (تجربة مجانية)' : ''}
                  </p>
                  <label className="block">
                    <span className="mb-1 block text-xs text-stone-400">سعر جديد بالماس (فارغ = بلا تغيير)</span>
                    <input className={inputCls} inputMode="numeric" value={skinPrices[id] ?? ''}
                      onChange={(e) => setSkinPrices({ ...skinPrices, [id]: e.target.value })} placeholder="مثال: 120" />
                  </label>
                </section>
              ))}
            </div>
            <p className="m-0 text-xs text-stone-400">
              لا يوجد تحكّم في «سعر حزمة الماس» هنا:<br />
              لا توجد وسيلة شراء أو صرف للماس في<br />
              اللعبة بعد، فعرض سعر لها سيكون تحكّمًا وهميًا.
            </p>
            <button type="button" className={primaryBtn} disabled={busy}
              onClick={() => {
                const next: PricingConfig = {
                  ...pricing,
                  skinPricesDiamonds: { ...pricing.skinPricesDiamonds },
                  diamondPrices: { ...pricing.diamondPrices },
                };
                let changed = false;
                for (const [k, v] of Object.entries(skinPrices)) {
                  if (v.trim() === '') continue;
                  if (!/^\d+$/.test(v.trim())) {
                    setFormError('الأسعار يجب أن تكون أعدادًا صحيحة غير سالبة\n— القيم السالبة أو غير الرقمية مرفوضة.');
                    return;
                  }
                  next.skinPricesDiamonds[k as PackageId] = Number(v.trim());
                  changed = true;
                }
                if (!changed) { setFormError('أدخل سعرًا جديدًا واحدًا على الأقل قبل الحفظ.'); return; }
                setFormError(null);
                ask(
                  TESTING_FREE
                    ? 'حفظ الأسعار المضبوطة لما بعد التجربة؟ لن يُخصم\nمن أي لاعب شيء أثناء التجربة المجانية.'
                    : 'حفظ الأسعار الجديدة؟ ستصل اللاعبين وهم داخل اللعبة.',
                  () => handlers.onSavePricing(next)
                );
              }}>
              حفظ الأسعار
            </button>
          </div>
        )}

        {tab === 'broadcast' && (
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">بث لكل اللاعبين</h3>
              <label className="mb-2 block">
                <span className="mb-1 block text-xs text-stone-400">العنوان ({bTitle.length}/80)</span>
                <input className={inputCls} value={bTitle} maxLength={80} onChange={(e) => setBTitle(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-stone-400">النص ({bBody.length}/500)</span>
                <textarea className={inputCls} rows={4} value={bBody} maxLength={500} onChange={(e) => setBBody(e.target.value)} />
              </label>
              <button type="button" className={`${primaryBtn} mt-3`} disabled={busy || !bTitle.trim() || !bBody.trim()}
                onClick={() => ask('نشر هذا البث لكل اللاعبين؟ لا يمكن التراجع عنه.',
                  () => handlers.onBroadcast(bTitle.trim(), bBody.trim()))}>
                نشر البث
              </button>
            </section>
            <section className={cardCls}>
              <h3 className="mt-0 font-extrabold">الرسالة المثبّتة</h3>
              {pinned ? (
                <p className="break-words rounded-lg bg-stone-800 px-3 py-2"><b>{pinned.title}</b> — {pinned.body}</p>
              ) : (
                <p className="text-stone-400">لا رسالة مثبّتة الآن.</p>
              )}
              <label className="mb-2 block">
                <span className="mb-1 block text-xs text-stone-400">عنوان الرسالة</span>
                <input className={inputCls} value={pinTitle} onChange={(e) => setPinTitle(e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-stone-400">نص الرسالة</span>
                <textarea className={inputCls} rows={3} value={pinBody} onChange={(e) => setPinBody(e.target.value)} />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={primaryBtn} disabled={busy || !pinTitle.trim() || !pinBody.trim()}
                  onClick={() => handlers.onPin(pinTitle.trim(), pinBody.trim())}>
                  تثبيت الرسالة
                </button>
                {pinned && (
                  <button type="button" className={dangerBtn} disabled={busy}
                    onClick={() => ask('إلغاء تثبيت الرسالة الحالية؟', () => handlers.onUnpin())}>
                    إلغاء التثبيت
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {tab === 'log' && (
          <div className="mt-3 space-y-2">
            {audit.length === 0 && <p className="text-stone-400">لا إجراءات مسجّلة بعد.</p>}
            {audit.map((a) => (
              <section key={a.id} className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>{adminActionLabelAr(a.action)}</b>
                  <span className="text-xs text-stone-500">{new Date(a.createdAt).toLocaleString('ar-EG')}</span>
                </div>
                <p className="mb-0 mt-1 break-words text-sm">{a.detailAr}</p>
                {a.targetUid && <p className="mb-0 break-all text-xs text-stone-500" dir="ltr">{a.targetUid}</p>}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
