// Admin Console panel (katib 9b, items 1–9 + promo dashboard item 10).
// Rendered ONLY when the App layer has already proven developer identity
// AND developer mode; every handler behind it re-checks identity in the
// net layer, and Firestore rules are the real enforcement. Fetch-on-open:
// the App fetches kingdoms/codes/audit/pricing once when this opens.
import { useMemo, useState } from 'react';
import {
  PROMO_REFUSAL_AR,
  resolveSkinPriceDiamonds,
  searchKingdomRows,
  type AdminAuditEntry,
  type AdminKingdomRow,
  type GrantReward,
  type PricingConfig,
  type PromoCode,
} from '../game/adminConsole';
import { THEME_PACKAGES, type PackageId } from '../game/themePackages';

export interface AdminConsoleHandlers {
  onSetPro(uid: string, pro: boolean): void;
  onSetSuspended(uid: string, suspended: boolean): void;
  onSetRoles(uid: string, roles: string[]): void;
  onSavePricing(config: PricingConfig): void;
  onBroadcast(title: string, body: string, pinned: boolean): void;
  onGrant(uid: string, reward: GrantReward, labelAr: string): void;
  onCreatePromo(promo: Omit<PromoCode, 'redeemedCount' | 'createdAt' | 'createdByEmail'>): void;
  onDeactivatePromo(code: string): void;
  onClose(): void;
}

interface Props {
  kingdoms: AdminKingdomRow[];
  audit: AdminAuditEntry[];
  codes: PromoCode[];
  pricing: PricingConfig;
  busy: boolean;
  message: string | null;
  handlers: AdminConsoleHandlers;
}

export function AdminConsolePanel({ kingdoms, audit, codes, pricing, busy, message, handlers }: Props) {
  const [query, setQuery] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [rolesText, setRolesText] = useState('');
  const [skinPrices, setSkinPrices] = useState<Record<string, string>>({});
  const [diamondPrices, setDiamondPrices] = useState<Record<string, string>>({});
  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [grantKind, setGrantKind] = useState<GrantReward['kind']>('gold');
  const [grantAmount, setGrantAmount] = useState('');
  const [grantPackage, setGrantPackage] = useState<PackageId>('pharaonic');
  const [promoCode, setPromoCode] = useState('');
  const [promoKind, setPromoKind] = useState<GrantReward['kind']>('gold');
  const [promoAmount, setPromoAmount] = useState('');
  const [promoMax, setPromoMax] = useState('');
  const [promoDays, setPromoDays] = useState('');

  const rows = useMemo(() => searchKingdomRows(kingdoms, query), [kingdoms, query]);
  const selected = kingdoms.find((k) => k.uid === selectedUid) ?? null;

  const rewardFrom = (kind: GrantReward['kind'], amount: string, pkg: PackageId): GrantReward => {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (kind === 'gold') return { kind, gold: n };
    if (kind === 'diamonds') return { kind, diamonds: n };
    if (kind === 'resources') return { kind, resources: { wheat: n } };
    if (kind === 'skin' || kind === 'skin_bundle') return { kind, packageId: pkg };
    return { kind, proDays: null };
  };

  return (
    <div dir="rtl" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 90, overflowY: 'auto' }}>
      <div style={{ maxWidth: 'min(860px, calc(100vw - 16px))', margin: '12px auto', background: '#1c1917', color: '#f5f0e8', borderRadius: 12, padding: 'clamp(12px, 4vw, 20px)', boxSizing: 'border-box', wordBreak: 'break-word' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', position: 'sticky', top: 0, background: '#1c1917', paddingBottom: 8, zIndex: 1 }}>
          <h2 style={{ margin: 0 }}>لوحة تحكّم المطوّر — الإدارة فقط</h2>
          <button onClick={handlers.onClose}>إغلاق ✕</button>
        </div>
        {message && <p style={{ color: '#fbbf24' }}>{message}</p>}
        {busy && <p>جارٍ التحميل…</p>}

        <h3>الممالك والمستخدمون</h3>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالاسم أو المعرّف…" style={{ width: '100%', padding: 8, boxSizing: 'border-box' }} />
        <div style={{ maxHeight: 220, overflowY: 'auto', marginTop: 8 }}>
          {rows.map((r) => (
            <div key={r.uid} style={{ display: 'flex', gap: 8, padding: 6, flexWrap: 'wrap', borderBottom: '1px solid #444', cursor: 'pointer' }} onClick={() => { setSelectedUid(r.uid); setRolesText((r.subscription?.roles ?? []).join(',')); }}>
              <span>{r.nameAr || r.uid}</span><span>· {r.rulerName}</span>
              <span>· سكان {r.population}</span>
              <span>· المستوى {r.level ?? '—'}</span>
              <span>· آخر نشاط {r.lastActiveAt ? new Date(r.lastActiveAt).toLocaleString('ar-EG') : '—'}</span>
              <span>· {r.subscription?.suspended ? 'مُعلّقة' : r.subscription?.proActive ? 'PRO' : 'مجاني'}</span>
            </div>
          ))}
        </div>

        {selected && (
          <div style={{ border: '1px solid #57534e', borderRadius: 8, padding: 12, marginTop: 10 }}>
            <h4 style={{ marginTop: 0 }}>ملخّص المملكة: {selected.nameAr || selected.uid}</h4>
            <p>المعرّف: {selected.uid} · الحاكم: {selected.rulerName} · السكان: {selected.population} · الحالة: {selected.subscription?.suspended ? 'مُعلّقة (مغلقة)' : 'نشطة'} · الاشتراك: {selected.subscription?.proActive ? 'PRO' : 'مجاني'}{selected.subscription?.proExpiresAt ? ` حتى ${new Date(selected.subscription.proExpiresAt).toLocaleDateString('ar-EG')}` : ''} · الأدوار: {(selected.subscription?.roles ?? []).join(', ') || '—'}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button disabled={busy} onClick={() => handlers.onSetPro(selected.uid, !(selected.subscription?.proActive ?? false))}>{selected.subscription?.proActive ? 'إيقاف PRO' : 'تفعيل PRO'}</button>
              <button disabled={busy} onClick={() => handlers.onSetSuspended(selected.uid, !(selected.subscription?.suspended ?? false))}>{selected.subscription?.suspended ? 'إعادة تفعيل المملكة' : 'تعليق (إغلاق) المملكة'}</button>
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input value={rolesText} onChange={(e) => setRolesText(e.target.value)} placeholder="أدوار مفصولة بفواصل: moderator, tester" style={{ flex: 1, minWidth: 0, padding: 6 }} />
              <button disabled={busy} onClick={() => handlers.onSetRoles(selected.uid, rolesText.split(',').map((s) => s.trim()).filter(Boolean))}>حفظ الأدوار</button>
            </div>
            <h4>منحة إدارية مسجّلة لهذه المملكة</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select value={grantKind} onChange={(e) => setGrantKind(e.target.value as GrantReward['kind'])}>
                <option value="gold">ذهب</option><option value="diamonds">ماس</option>
                <option value="resources">موارد (قمح)</option><option value="skin">مظهر</option>
                <option value="skin_bundle">حزمة مظهر</option><option value="pro">باقة PRO</option>
              </select>
              <input value={grantAmount} onChange={(e) => setGrantAmount(e.target.value)} placeholder="الكمية" style={{ width: 90, padding: 6 }} />
              <select value={grantPackage} onChange={(e) => setGrantPackage(e.target.value as PackageId)}>
                {(Object.keys(THEME_PACKAGES) as PackageId[]).map((id) => <option key={id} value={id}>{THEME_PACKAGES[id].nameAr}</option>)}
              </select>
              <button disabled={busy} onClick={() => handlers.onGrant(selected.uid, rewardFrom(grantKind, grantAmount, grantPackage), 'منحة من لوحة المطوّر')}>إرسال المنحة المسجّلة</button>
            </div>
            <p style={{ fontSize: 12, opacity: 0.8 }}>المنحة وثيقة في Firestore يستلمها صاحب المملكة عند دخوله وتُطبَّق كقيد صريح في دفتر الذهب — لا تعديل صامت لأي رصيد.</p>
          </div>
        )}

        <h3>الأسعار (تُقرأ عند تحميل اللعبة عند الجميع)</h3>
        {(Object.keys(THEME_PACKAGES) as PackageId[]).map((id) => (
          <div key={id} style={{ display: 'flex', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span style={{ flex: '1 1 140px', minWidth: 0 }}>{THEME_PACKAGES[id].nameAr} — السعر الحالي {resolveSkinPriceDiamonds(pricing, id)} ماسة</span>
            <input value={skinPrices[id] ?? ''} onChange={(e) => setSkinPrices({ ...skinPrices, [id]: e.target.value })} placeholder="سعر جديد بالماس" style={{ flex: '1 1 120px', minWidth: 0, padding: 6 }} />
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input value={diamondPrices['pack'] ?? ''} onChange={(e) => setDiamondPrices({ ...diamondPrices, pack: e.target.value })} placeholder="حقل سعر ماس قابل للضبط (اسم الحقل: pack)" style={{ flex: 1, minWidth: 0, padding: 6 }} />
        </div>
        <p style={{ fontSize: 12, opacity: 0.8 }}>لا يوجد سعر ماس أو PRO مدمج في الكود — هذه حقول يضبطها المطوّر فقط، والأسعار المدمجة للحزم هي الاحتياطي عند غياب الضبط.</p>
        <button disabled={busy} onClick={() => {
          const next: PricingConfig = { ...pricing, skinPricesDiamonds: { ...pricing.skinPricesDiamonds }, diamondPrices: { ...pricing.diamondPrices } };
          for (const [k, v] of Object.entries(skinPrices)) { const n = Number(v); if (v !== '' && Number.isFinite(n) && n >= 0) next.skinPricesDiamonds[k as PackageId] = Math.floor(n); }
          for (const [k, v] of Object.entries(diamondPrices)) { const n = Number(v); if (v !== '' && Number.isFinite(n) && n >= 0) next.diamondPrices[k] = Math.floor(n); }
          handlers.onSavePricing(next);
        }}>حفظ الأسعار</button>

        <h3>البث والرسالة المثبّتة (عبر بث أخبار المطوّر القائم)</h3>
        <input value={bTitle} onChange={(e) => setBTitle(e.target.value)} placeholder="العنوان" style={{ width: '100%', padding: 6, marginBottom: 6, boxSizing: 'border-box' }} />
        <textarea value={bBody} onChange={(e) => setBBody(e.target.value)} placeholder="النص" style={{ width: '100%', padding: 6, boxSizing: 'border-box' }} />
        <label style={{ display: 'block', margin: '6px 0' }}><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> رسالة مثبّتة للجميع</label>
        <button disabled={busy || !bTitle || !bBody} onClick={() => handlers.onBroadcast(bTitle, bBody, pinned)}>نشر</button>

        <h3>الأكواد الترويجية</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="الكود" style={{ padding: 6 }} />
          <select value={promoKind} onChange={(e) => setPromoKind(e.target.value as GrantReward['kind'])}>
            <option value="gold">ذهب</option><option value="diamonds">ماس</option>
            <option value="resources">موارد</option><option value="skin">مظهر</option>
            <option value="skin_bundle">حزمة مظهر</option><option value="pro">PRO</option>
          </select>
          <input value={promoAmount} onChange={(e) => setPromoAmount(e.target.value)} placeholder="الكمية" style={{ width: 80, padding: 6 }} />
          <input value={promoMax} onChange={(e) => setPromoMax(e.target.value)} placeholder="أقصى استخدام (اختياري)" style={{ width: 140, padding: 6 }} />
          <input value={promoDays} onChange={(e) => setPromoDays(e.target.value)} placeholder="أيام الصلاحية (اختياري)" style={{ width: 140, padding: 6 }} />
          <button disabled={busy || !promoCode} onClick={() => {
            const now = Date.now();
            const days = Number(promoDays);
            const reward = rewardFrom(promoKind, promoAmount, grantPackage);
            if (promoKind === 'pro' && days > 0) reward.proDays = Math.floor(days);
            if ((promoKind === 'skin' || promoKind === 'skin_bundle') && days > 0) reward.skinDays = Math.floor(days);
            handlers.onCreatePromo({
              code: promoCode, reward, active: true,
              startsAt: now,
              expiresAt: promoKind !== 'pro' && promoKind !== 'skin' && promoKind !== 'skin_bundle' && days > 0 ? now + Math.floor(days) * 86400000 : null,
              maxRedemptions: Number(promoMax) > 0 ? Math.floor(Number(promoMax)) : null,
            });
          }}>إنشاء الكود</button>
        </div>
        <div style={{ marginTop: 8 }}>
          {codes.map((c) => (
            <div key={c.code} style={{ display: 'flex', gap: 8, padding: 4, flexWrap: 'wrap', borderBottom: '1px solid #444' }}>
              <b>{c.code}</b><span>{c.reward.kind}</span>
              <span>استُخدم {c.redeemedCount}{c.maxRedemptions ? ` / ${c.maxRedemptions}` : ''}</span>
              <span>{c.active ? 'نشط' : 'موقوف'}</span>
              {c.expiresAt ? <span>ينتهي {new Date(c.expiresAt).toLocaleDateString('ar-EG')}</span> : null}
              {c.active && <button disabled={busy} onClick={() => handlers.onDeactivatePromo(c.code)}>إيقاف مبكر</button>}
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, opacity: 0.8 }}>الحماية: استخدام واحد لكل حساب لكل كود — وثيقة مطالبة codes/الكود/claims/المعرّف داخل معاملة واحدة؛ {PROMO_REFUSAL_AR['already-claimed']}</p>

        <h3>سجل تدقيق الإدارة</h3>
        <div style={{ maxHeight: 200, overflowY: 'auto' }}>
          {audit.map((a) => (
            <div key={a.id} style={{ padding: 4, borderBottom: '1px solid #444', fontSize: 13, wordBreak: 'break-word' }}>
              {new Date(a.createdAt).toLocaleString('ar-EG')} · {a.actorEmail} · {a.action} · {a.detailAr}
              {a.oldValue || a.newValue ? ` · ${a.oldValue ?? ''} ← ${a.newValue ?? ''}` : ''}
              {a.targetUid ? ` · الهدف ${a.targetUid}` : ''}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
