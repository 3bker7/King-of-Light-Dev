import {
  Check,
  Cloud,
  CloudOff,
  Compass,
  Crown,
  Globe,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { GameState } from '../game/types';
import { lettersCountAr } from '../game/countNounAr';
import {
  computeGoldBand,
  MAX_KINGDOM_NAME_LENGTH,
  MAX_RULER_NAME_LENGTH,
  sanitizeDisplayText,
  type CloudSyncStatus,
  type GoldBand,
  type OnlineWorldUser,
  type WorldKingdom,
} from '../net/worldTypes';
import {
  DEFAULT_KINGDOM_NAME_AR,
  DEFAULT_RULER_NAME_AR,
} from '../net/worldAuth';

interface SharedWorldOverlayProps {
  state: GameState;
  onlineConfigEnabled: boolean;
  user: OnlineWorldUser | null;
  myKingdom: WorldKingdom | null;
  syncStatus: CloudSyncStatus;
  worldBourseDay: number | null;
  authBusy: boolean;
  authError: string | null;
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignUpEmail: (email: string, password: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (
    kingdomNameAr: string,
    rulerName: string
  ) => Promise<{ ok: boolean; messageAr?: string }>;
  onSyncNow: () => void;
  onClose: () => void;
  /** Promo codes (katib 9b item 10): players redeem in their PROFILE here. */
  onRedeemPromo?: (code: string) => void;
  promoMessage?: string | null;
}

const GOLD_BAND_LABELS: Record<GoldBand, { labelAr: string; cls: string }> = {
  poor: {
    labelAr: 'خزنة ناشئة',
    cls: 'bg-[#FBE2DF] border-[#E5ABA3] text-[#8E2A1F]',
  },
  mid: {
    labelAr: 'خزنة مستقرة',
    cls: 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]',
  },
  rich: {
    labelAr: 'خزنة مزدهرة',
    cls: 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]',
  },
};

const SYNC_STATUS_META: Record<
  CloudSyncStatus,
  { labelAr: string; dotCls: string }
> = {
  synced: { labelAr: 'محفوظة', dotCls: 'bg-[#3E9B4F]' },
  pending: { labelAr: 'بنحفظ…', dotCls: 'bg-[#E6B64B]' },
  'local-only': { labelAr: 'محفوظة على جهازك بس', dotCls: 'bg-[#9E8B70]' },
  failed: { labelAr: 'تعذر الحفظ في حسابك', dotCls: 'bg-[#C0392B]' },
};

export function SharedWorldOverlay({
  state,
  onlineConfigEnabled,
  user,
  myKingdom,
  syncStatus,
  worldBourseDay,
  authBusy,
  authError,
  onSignInEmail,
  onSignUpEmail,
  onSignInGoogle,
  onSignOut,
  onUpdateProfile,
  onSyncNow,
  onClose,
  onRedeemPromo,
  promoMessage,
}: SharedWorldOverlayProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [kingdomInput, setKingdomInput] = useState(
    state.kingdomNameAr ?? myKingdom?.nameAr ?? DEFAULT_KINGDOM_NAME_AR
  );
  const [rulerInput, setRulerInput] = useState(
    state.rulerName ?? myKingdom?.rulerName ?? user?.displayName ?? DEFAULT_RULER_NAME_AR
  );
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [promoInput, setPromoInput] = useState('');

  const goldBand = myKingdom?.goldBand ?? computeGoldBand(state.gold);
  const goldBandMeta = GOLD_BAND_LABELS[goldBand];
  const syncMeta = SYNC_STATUS_META[syncStatus];
  const activePos = myKingdom
    ? { wx: myKingdom.wx, wy: myKingdom.wy }
    : state.myWorldPos ?? null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    if (!email.trim() || password.length < 6) return;
    if (authMode === 'signin') {
      await onSignInEmail(email, password);
    } else {
      await onSignUpEmail(email, password);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (profileSaving) return;
    const cleanKingdom = sanitizeDisplayText(
      kingdomInput,
      DEFAULT_KINGDOM_NAME_AR,
      MAX_KINGDOM_NAME_LENGTH
    );
    const cleanRuler = sanitizeDisplayText(
      rulerInput,
      DEFAULT_RULER_NAME_AR,
      MAX_RULER_NAME_LENGTH
    );
    setKingdomInput(cleanKingdom);
    setRulerInput(cleanRuler);
    setProfileSaving(true);
    setProfileError(null);
    const result = await onUpdateProfile(cleanKingdom, cleanRuler);
    setProfileSaving(false);
    if (result.ok) {
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 1800);
    } else {
      setProfileError(result.messageAr ?? 'الحفظ ما اتأكدش — حاول تاني.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="العالم المشترك"
        data-ui="shared-panel" className="game-panel w-full max-w-md max-h-[min(78dvh,calc(100dvh-152px))] p-3 flex flex-col gap-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div data-ui="shared-hero" className="game-hero flex items-center justify-between px-3 py-2.5 panel-pinned-header">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                العالم المشترك
              </h2>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white/85">
                <span className={`w-2 h-2 rounded-full ${syncMeta.dotCls}`} />
                <span>{syncMeta.labelAr}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto parchment-scroll space-y-3.5 pl-0.5 text-xs">
          {/* Local Mode Notice when the online config is absent.
              DEVELOPER SETUP (never player-facing): to enable the
              shared world, add the Firebase web config in
              src/net/firebaseConfig.ts and apply the security rules
              in FIRESTORE_RULES.md — see those files. Players only
              ever see the plain sentence below (mega-audit Tier 5 B1). */}
          {!onlineConfigEnabled && (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-[#2B2118]">
                <CloudOff className="w-4 h-4 text-[#8A5F12] shrink-0" />
                <span>مملكتك على جهازك بس</span>
              </div>
              <p className="text-xs leading-relaxed text-[#5D4C34]">
                مملكتك محفوظة على جهازك. العالم المشترك غير مفعّل بعد.
              </p>
            </div>
          )}

          {/* Signed-out Auth Controls (when Firebase config exists) */}
          {onlineConfigEnabled && !user && (
            <div className="p-3.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2B2118]">
                  {authMode === 'signin' ? 'تسجيل الدخول للعالم' : 'إنشاء حساب جديد'}
                </span>
                <button
                  type="button"
                  data-no-fullscreen="true"
                  onClick={() =>
                    setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))
                  }
                  className="min-h-11 text-xs font-extrabold text-[#14524A] hover:underline"
                >
                  {authMode === 'signin' ? 'حساب جديد؟' : 'لديك حساب؟'}
                </button>
              </div>

              <form data-no-fullscreen="true" onSubmit={handleAuthSubmit} className="space-y-2">
                <input
                  type="email"
                  name="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="البريد الإلكتروني"
                  aria-label="البريد الإلكتروني"
                  autoComplete="email"
                  dir="ltr"
                  className="w-full px-3 py-2 min-h-11 rounded-lg bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
                />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="كلمة المرور (6 أحرف على الأقل)"
                  aria-label="كلمة المرور (6 أحرف على الأقل)"
                  autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                  dir="ltr"
                  className="w-full px-3 py-2 min-h-11 rounded-lg bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
                />
                <button
                  type="submit"
                  data-no-fullscreen="true"
                  disabled={authBusy}
                  className="w-full py-2 px-3 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-50 text-white font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>
                    {authBusy
                      ? 'جاري الاتصال...'
                      : authMode === 'signin'
                        ? 'دخول بالبريد'
                        : 'إنشاء حساب والانضمام'}
                  </span>
                </button>
              </form>

              <div className="flex items-center gap-2 text-xs text-[#8A7759]">
                <div className="flex-1 h-px bg-[#E3D3AC]" />
                <span>أو</span>
                <div className="flex-1 h-px bg-[#E3D3AC]" />
              </div>

              <button
                type="button"
                data-no-fullscreen="true"
                disabled={authBusy}
                onClick={() => void onSignInGoogle()}
                className="w-full py-2 px-3 min-h-11 rounded-xl bg-[#F3E6C6] hover:bg-[#E7D4A6] disabled:opacity-50 border border-[#D8C59B] text-[#2B2118] font-extrabold transition-colors"
              >
                الدخول بحساب Google
              </button>

              {authError && (
                <p role="alert" className="text-xs font-bold text-[#A83629] bg-[#FBE2DF] border border-[#E5ABA3] rounded-lg px-2.5 py-1.5 whitespace-pre-line">
                  {authError}
                </p>
              )}

              <p className="text-xs text-[#6F5C43] leading-relaxed">
                <span className="block">اللعب على جهازك لا يتطلب حساباً.</span>
                <span className="block">عند الانضمام تُسجَّل مملكتك بجوار الممالك القائمة.</span>
                <span className="block">وبورصة العالم آخر سعر محفوظ بس.</span>
              </p>
            </div>
          )}

          {/* Signed-in Account Card */}
          {onlineConfigEnabled && user && (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#14524A]/15 text-[#14524A] flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#2B2118] line-clamp-2 break-words">
                      {myKingdom?.rulerName ??
                        state.rulerName ??
                        user.displayName ??
                        DEFAULT_RULER_NAME_AR}
                    </div>
                    {user.email && (
                      <div
                        className="text-xs text-[#6F5C43] line-clamp-2 break-all"
                        dir="ltr"
                      >
                        {user.email}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onSyncNow}
                    disabled={syncStatus === 'pending'}
                    title="احفظ مملكتك الآن"
                    aria-label="احفظ مملكتك الآن"
                    className="h-11 w-11 flex items-center justify-center rounded-lg bg-[#EFE2C2] hover:bg-[#E4D1A5] disabled:opacity-50 text-[#14524A] transition-colors"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        syncStatus === 'pending' ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    data-no-fullscreen="true"
                    disabled={authBusy}
                    onClick={() => void onSignOut()}
                    className="min-h-11 px-2.5 py-1.5 rounded-lg bg-[#FBE2DF] hover:bg-[#F5D0CB] text-[#A83629] text-xs font-extrabold flex items-center gap-1 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>خروج</span>
                  </button>
                </div>
              </div>

              {authError && (
                <p role="alert" className="text-xs font-bold text-[#A83629] bg-[#FBE2DF] border border-[#E5ABA3] rounded-lg px-2.5 py-1.5 whitespace-pre-line">
                  {authError}
                </p>
              )}
            </div>
          )}

          {/* Kingdom World Status Summary */}
          <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-extrabold text-[#2B2118]">
                <Crown className="w-4 h-4 text-[#C9962E]" />
                <span>بطاقة المملكة في العالم</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-xs font-extrabold ${goldBandMeta.cls}`}
              >
                {goldBandMeta.labelAr}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-[#F5E9CE] flex items-center justify-between">
                <span className="text-[#6F5C43] flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#14524A]" />
                  الموقع
                </span>
                <span className="font-extrabold text-[#2B2118] tabular-nums-latin" dir="ltr">
                  {activePos ? `(${activePos.wx}, ${activePos.wy})` : 'غير منشور'}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-[#F5E9CE] flex items-center justify-between">
                <span className="text-[#6F5C43] flex items-center gap-1">
                  <Compass className="w-3 h-3 text-[#14524A]" />
                  الولايات
                </span>
                <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                  {state.provinces.length}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-[#F5E9CE] flex items-center justify-between">
                <span className="text-[#6F5C43]">السكان</span>
                <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                  {(state.citizens ?? []).length}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-[#F5E9CE] flex items-center justify-between">
                <span className="text-[#6F5C43]">السمعة</span>
                <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                  {Math.round(state.reputation)}
                </span>
              </div>
            </div>

            {worldBourseDay !== null && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#E6F2EF] border border-[#B5D9D1] text-xs font-bold text-[#14524A]">
                <span className="flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5" />
                  بورصة العالم: آخر سعر محفوظ
                </span>
                <span className="tabular-nums-latin">يوم العالم {worldBourseDay}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-xs text-[#6F5C43]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
              <span>
                الخصوصية محفوظة: يظهر للآخرين تصنيف الخزنة فقط دون رصيدك الدقيق.
              </span>
            </div>
          </div>

          {/* Kingdom & Ruler Name Editor (local profile, sanitized & length-capped) */}
          <form
            onSubmit={handleSaveProfile}
            className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2"
          >
            <div className="font-extrabold text-[#2B2118]">
              هوية المملكة والحاكم
            </div>
            <div className="space-y-1.5">
              <label id="shared-kingdom-name-label" className="block text-xs font-bold text-[#6F5C43]">
                اسم المملكة (حد {lettersCountAr(MAX_KINGDOM_NAME_LENGTH)})
              </label>
              <input
                type="text"
                aria-label="اسم المملكة"
                autoComplete="off"
                aria-describedby="shared-kingdom-name-label"
                maxLength={MAX_KINGDOM_NAME_LENGTH}
                value={kingdomInput}
                onChange={(e) => setKingdomInput(e.target.value)}
                className="w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
              />
            </div>
            <div className="space-y-1.5">
              <label id="shared-ruler-name-label" className="block text-xs font-bold text-[#6F5C43]">
                اسم الحاكم (حد {lettersCountAr(MAX_RULER_NAME_LENGTH)})
              </label>
              <input
                type="text"
                aria-label="اسم الحاكم"
                autoComplete="off"
                aria-describedby="shared-ruler-name-label"
                maxLength={MAX_RULER_NAME_LENGTH}
                value={rulerInput}
                onChange={(e) => setRulerInput(e.target.value)}
                className="w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
              />
            </div>
            <button
              type="submit"
              className="min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] font-extrabold flex items-center justify-center gap-1.5 transition-colors"
            >
              {profileSaving ? (
                <span>جارٍ الحفظ…</span>
              ) : profileSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2D6E3B]" />
                  <span>تم الحفظ</span>
                </>
              ) : (
                <span>حفظ الهوية</span>
              )}
            </button>
            {profileError && (
              <p role="alert" className="text-xs font-bold leading-relaxed text-[#A83629] whitespace-pre-line">
                {profileError}
              </p>
            )}
          </form>

          {/* Promo code redemption (katib 9b item 10): one redemption
              per account per code, enforced in Firestore by the claim
              doc — this field only collects the code. */}
          {user && onRedeemPromo && (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
              <div className="font-extrabold text-[#2B2118]">الكود الترويجي</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  aria-label="الكود الترويجي"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="أدخل الكود هنا"
                  className="flex-1 min-h-11 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8C59B] text-xs text-[#2B2118] focus:outline-none focus:border-[#14524A]"
                />
                <button
                  type="button"
                  disabled={!promoInput.trim()}
                  onClick={() => onRedeemPromo(promoInput)}
                  className="min-h-11 py-1.5 px-3 rounded-lg bg-[#14524A] text-white font-extrabold text-xs disabled:opacity-50"
                >
                  استخدام الكود
                </button>
              </div>
              {promoMessage && (
                <p role="status" className="text-xs font-bold text-[#6F5C43] whitespace-pre-line">{promoMessage}</p>
              )}
              <p className="text-xs text-[#6F5C43]">
                كل كود يُستخدم مرة واحدة فقط لكل حساب،<br />
                وتُسجَّل مكافأته في دفتر المملكة.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
