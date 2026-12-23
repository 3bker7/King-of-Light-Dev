import {
  AlertTriangle,
  Check,
  Coins,
  Flag,
  Handshake,
  Info,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  activeEmbassiesCountAr,
  countedVerbAr,
  embassiesCountAr,
  monthsCountAr,
  nonDissolvedEmbassiesCountAr,
  requestsCountAr,
  suspendedEmbassiesCountAr,
  waitingRequestsCountAr,
} from '../game/countNounAr';
import { STRINGS } from '../game/strings';
import type { EmbassyPlotMarker } from '../game/types';
import {
  checkEmbassyAcceptance,
  EMBASSY_MAX_PRICE,
  EMBASSY_MIN_PRICE,
  embassyAllianceView,
  embassyProposeGate,
  embassyRequestFeePrivilegeView,
  getWorldEpochMonth,
} from '../net/worldEmbassies';
import {
  MAX_EMBASSY_AGREEMENTS_PER_KINGDOM,
  type EmbassyAgreement,
  type WorldKingdom,
} from '../net/worldTypes';

interface EmbassyOverlayProps {
  isOnline: boolean;
  myUid: string | null;
  worldInflationIndex: number | null;
  agreements: EmbassyAgreement[];
  embassyPlots: EmbassyPlotMarker[];
  kingdoms: WorldKingdom[];
  pendingEmbassyPaymentGold: number;
  initialTargetHostUid: string | null;
  busy: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
  onPropose: (hostUid: string, priceAgreed: number) => void;
  onApprove: (agreementId: string) => void;
  onReject: (agreementId: string) => void;
  onDissolve: (agreementId: string) => void;
  onCollectPayments: () => void;
  onClose: () => void;
  /** V3.2092: pressing a card chip selects and highlights
   *  that embassy/request card, spending nothing; App
   *  latches the tutorial embassy-used from it. The
   *  empty-state chip reports TUTORIAL_EMBASSY_NEW. */
  onSelectCard?: (cardId: string) => void;
}

export function EmbassyOverlay({
  isOnline,
  myUid,
  worldInflationIndex,
  agreements,
  embassyPlots,
  kingdoms,
  pendingEmbassyPaymentGold,
  initialTargetHostUid,
  busy,
  errorMessage,
  onRefresh,
  onPropose,
  onApprove,
  onReject,
  onDissolve,
  onCollectPayments,
  onClose,
  onSelectCard,
}: EmbassyOverlayProps) {
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const selectCard = (cardId: string) => {
    setSelectedCard(cardId);
    onSelectCard?.(cardId);
  };
  const cardRing = (cardId: string) =>
    selectedCard === cardId
      ? ' ring-2 ring-[#C9962E] ring-offset-1' : '';
  // V3.2092 empty-state safe act: scroll to the propose
  // form (sign-in notice offline), proposing nothing.
  const selectNewEmbassy = () => {
    selectCard('new-embassy');
    document.getElementById('embassy-propose')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!document.getElementById('embassy-propose'))
      document.getElementById('embassy-offline')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const cardChip = (cardId: string, labelAr: string) => (
    <button
      type="button"
      aria-label={labelAr}
      aria-pressed={selectedCard === cardId} data-tutorial-target="panel:embassy-ally:use"
      onClick={() => selectCard(cardId)}
      className={`min-h-11 px-3 rounded-xl border font-black text-xs transition-colors ${
        selectedCard === cardId
          ? 'bg-[#14524A] border-[#14524A] text-white'
          : 'bg-[#FAF4E4] border-[#DFC996] text-[#2B2118] hover:bg-[#F3E6C6]'
      }`}
    >
      شوفها
    </button>
  );
  const otherKingdoms = kingdoms.filter((k) => k.uid !== myUid);
  const [targetHostUid, setTargetHostUid] = useState<string>(
    initialTargetHostUid && initialTargetHostUid !== myUid
      ? initialTargetHostUid
      : otherKingdoms[0]?.uid ?? ''
  );
  // Never let a stale/self initial target survive into the propose button.
  const effectiveTargetHostUid = otherKingdoms.some((k) => k.uid === targetHostUid)
    ? targetHostUid
    : otherKingdoms[0]?.uid ?? '';
  const [priceOffer, setPriceOffer] = useState<number>(300);

  const allianceView = embassyAllianceView(agreements, worldInflationIndex);
  const currentFee = allianceView.currentFeeGold;
  const requestFeePrivilegeView = embassyRequestFeePrivilegeView({
    agreements,
    myUid,
    worldInflationIndex,
    pendingPaymentGold: pendingEmbassyPaymentGold,
    embassyPlotAgreementIds: embassyPlots.map((plot) => plot.agreementId),
  });
  const proposeGate = embassyProposeGate({
    agreements,
    myUid,
    targetHostUid: effectiveTargetHostUid,
    priceAgreed: priceOffer,
    currentWorldMonth: getWorldEpochMonth(),
  });

  const incomingPending = agreements.filter(
    (a) => a.hostUid === myUid && a.status === 'pending'
  );
  const outgoingPending = agreements.filter(
    (a) => a.guestUid === myUid && a.status === 'pending'
  );
  const liveAgreements = agreements.filter(
    (a) => a.status === 'active' || a.status === 'suspended'
  );
  const nonDissolvedCount = allianceView.nonDissolvedCount;

  const plotByAgreementId = new Map<string, EmbassyPlotMarker>();
  for (const p of embassyPlots) {
    plotByAgreementId.set(p.agreementId, p);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="السفارات الثنائية"
        onClick={(e) => e.stopPropagation()}
        data-ui="embassy-panel"
        className="game-panel w-full max-w-[580px] max-h-[85dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div data-ui="embassy-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-4 py-3 shrink-0 panel-pinned-header">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0"><Handshake className="w-6 h-6" /></div>
            <div>
              <h2 className="text-base font-black">السفارات الثنائية</h2>
              {/* V3.867: each header fact its own short visual line;
                  joined they reached 14 words (احمد law 2026-12-17). */}
              <p className="text-xs font-bold text-[#F2CA6B] tabular-nums-latin">
                <span className="block">{waitingRequestsCountAr(allianceView.pendingCount)}</span>
                <span className="block">{activeEmbassiesCountAr(allianceView.activeCount)}</span>
                <span className="block">{suspendedEmbassiesCountAr(allianceView.suspendedCount)}</span>
                <span className="block">الكل {embassiesCountAr(nonDissolvedCount)} / {embassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}</span>
                {currentFee !== null
                  ? <span className="block">الرسم الشهري الحالي: {currentFee} ذهب</span>
                  : <span className="block">الرسم الشهري لسه مش معروف</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isOnline && (
              <button
                type="button"
                disabled={busy}
                onClick={onRefresh}
                title="تحديث السفارات"
                aria-label="تحديث السفارات"
                className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={STRINGS.modals.close}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs">
          {/* Honest N1.5 & Harden N1 rules notice */}
          <div className="p-2.5 rounded-xl bg-[#E6F2EF] border border-[#8CC3B8] text-[#14524A] space-y-1 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 font-extrabold">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>أثر السفارة الثنائية وقواعدها</span>
            </div>
            <p className="whitespace-pre-line">{allianceView.worksAr}</p>
            <p className="whitespace-pre-line">{allianceView.doesNotWorkAr}</p>
            <p className="whitespace-pre-line">{allianceView.feeAr}</p>
            <p className="text-xs opacity-90">
              <span className="block">رسم الشهر المدفوع مش بيترجع.</span>
              <span className="block">طلب الحلّ يسري من الشهر الجاي.</span>
              <span className="block">بعد رسم الشهر الجاري.</span>
              <span className="block">الحد الأقصى {nonDissolvedEmbassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}.</span>
              <span className="block">الطلبات المستنية داخلة في الحد.</span>
            </p>
          </div>

          {/* V3.340: one honest request/fee/privilege view */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-[#4F3F2B] space-y-1 text-xs leading-relaxed">
            <div className="font-extrabold text-[#2B2118]">
              {requestFeePrivilegeView.titleAr}
            </div>
            {requestFeePrivilegeView.linesAr.map((line) => (
              <p key={line} className="whitespace-pre-line">{line}</p>
            ))}
          </div>

          {!isOnline && (
            <div id="embassy-offline" className={`p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-center font-bold text-[#6F5C43]${cardRing('new-embassy')}`}>
              سجّل الدخول عبر «العالم المشترك» لإدارة السفارات الثنائية.
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="p-2.5 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] text-[#8E2A1F] font-bold whitespace-pre-line">
              {errorMessage}
            </div>
          )}

          {/* Host pending embassy payments */}
          {isOnline && pendingEmbassyPaymentGold > 0 && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FBF0D2] border border-[#C9962E]">
              <div className="flex items-center gap-2 font-extrabold text-[#7D530D]">
                <Coins className="w-4 h-4 shrink-0" />
                <span className="tabular-nums-latin">
                  مستحقات استضافة سفارات جاهزة: {pendingEmbassyPaymentGold} ذهب
                </span>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onCollectPayments}
                className="px-3 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-extrabold transition-colors"
              >
                تحصيل
              </button>
            </div>
          )}

          {/* Incoming pending proposals (Host consent) */}
          {incomingPending.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-extrabold text-[#2B2118]">
                {countedVerbAr(incomingPending.length, 'طلب سفارة وارد', 'طلبا سفارة واردان', 'طلبات سفارة واردة')} ({requestsCountAr(incomingPending.length)})
              </h3>
              {incomingPending.map((ag) => {
                const acceptGate = checkEmbassyAcceptance(
                  ag,
                  myUid ?? '',
                  agreements.filter(
                    (a) => a.id !== ag.id && a.status !== 'dissolved'
                  ).length
                );
                return (
                <div
                  key={ag.id}
                  className={`p-2.5 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-2${cardRing(ag.id)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-[#2B2118]">
                      طلب من {ag.guestNameAr ?? 'مملكة مجاورة'}
                    </div>
                    <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
                      مقابل التخصيص والاستضافة المعروض: {ag.priceAgreed} ذهب
                    </span>
                  </div>
                  <div className="text-xs text-[#6F5C43] space-y-0.5">
                    <p className="whitespace-pre-line">{allianceView.statusAr(ag)}</p>
                    <p>لو قبلت:</p>
                    <p>مقابل التخصيص والاستضافة يستحق على الضيف.</p>
                    <p>يتحصّل بعد ما الضيف يسدده.</p>
                    <p>الرسم الشهري بعد كده على الضيف.</p>
                    <p>الرسم يروح لقصر الشعب.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {cardChip(ag.id,
                      `اضغط طلب ${ag.guestNameAr ?? 'مملكة مجاورة'}`)}
                    <button
                      type="button"
                      disabled={busy || !acceptGate.ok}
                      onClick={() => onApprove(ag.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white font-extrabold transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>قبول</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onReject(ag.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 min-h-11 rounded-xl bg-[#FBE2DF] hover:bg-[#F5CCC7] border border-[#E5ABA3] disabled:opacity-40 text-[#8E2A1F] font-extrabold transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>رفض</span>
                    </button>
                  </div>
                  {!acceptGate.ok && (
                    <p className="text-xs font-bold text-[#8A5F12] whitespace-pre-line">
                      {acceptGate.reasonAr}
                    </p>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* Active & Suspended embassies */}
          <div className="space-y-2">
            <h3 className="font-extrabold text-[#2B2118]">
              {countedVerbAr(liveAgreements.length, 'السفارة القائمة', 'السفارتان القائمتان', 'السفارات القائمة')} ({embassiesCountAr(liveAgreements.length)})
            </h3>
            {liveAgreements.length === 0 ? (
              <div className="py-2 space-y-2">
                <p role="status" aria-live="polite" className="text-[#6F5C43]">
                  لا توجد سفارات نشطة أو معلّقة حالياً.
                </p>
                {incomingPending.length === 0 &&
                  outgoingPending.length === 0 && (
                  <button
                    type="button"
                    aria-label="اضغط سفارة جديدة" data-tutorial-target="panel:embassy-ally:use"
                    aria-pressed={selectedCard === 'new-embassy'}
                    onClick={selectNewEmbassy}
                    className={`min-h-11 px-3 rounded-xl border font-black text-xs transition-colors ${
                      selectedCard === 'new-embassy'
                        ? 'bg-[#14524A] border-[#14524A] text-white'
                        : 'bg-[#FAF4E4] border-[#DFC996] text-[#2B2118] hover:bg-[#F3E6C6]'
                    }`}
                  >
                    سفارة جديدة
                  </button>
                )}
              </div>
            ) : (
              liveAgreements.map((ag) => {
                const isHost = ag.hostUid === myUid;
                const partnerName = isHost
                  ? ag.guestNameAr ?? 'مملكة ضيفة'
                  : ag.hostNameAr ?? 'مملكة مضيفة';
                const plot = isHost ? plotByAgreementId.get(ag.id) : null;
                const isSuspended = ag.status === 'suspended';
                const hasDissolveScheduled = ag.dissolveEffectiveMonth != null;

                return (
                  <div
                    key={ag.id}
                    className={`p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5${cardRing(ag.id)}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Flag
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: ag.guestColor ?? '#14524A' }}
                        />
                        <span className="font-extrabold text-[#2B2118]">
                          {partnerName}
                        </span>
                        <span className="text-xs font-bold text-[#6F5C43]">
                          ({isHost ? 'أنت المضيف' : 'أنت الضيف'})
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-extrabold ${
                          isSuspended
                            ? 'bg-[#F8E7C1] text-[#8A5F12]'
                            : 'bg-[#E3F3E6] text-[#2D6E3B]'
                        }`}
                      >
                        {isSuspended ? 'موقوفة (ميزة السوق واقفة)' : 'نشطة'}
                      </span>
                    </div>

                    <div className="text-xs text-[#4F3F2B] space-y-0.5 tabular-nums-latin">
                      {/* V3.958: price and fee each own short
                          visual block (joined they reached 13+
                          words, احمد law 2026-12-17). */}
                      <div>
                        <span className="block">
                        مقابل التخصيص والاستضافة: {ag.priceAgreed} ذهب (
                        {ag.priceSettled ? 'اتدفع' : 'لسه ما اتسددش'})
                        </span>
                        <span className="block">
                        {!isHost
                          ? currentFee !== null
                            ? `رسمك الشهري لقصر الشعب: ${currentFee} ذهب`
                            : 'رسمك الشهري لسه مش معروف'
                          : 'الرسم الشهري من الضيف لقصر الشعب، مش ليك'}
                        </span>
                      </div>
                      <div className="whitespace-pre-line">{allianceView.statusAr(ag)}</div>
                      {ag.feeArrearsMonths > 0 && (
                        <div className="text-[#A83629] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>
                            متأخرات الرسوم: {monthsCountAr(ag.feeArrearsMonths)} (تنحلّ عند 3)
                          </span>
                        </div>
                      )}
                      {isHost && !plot && (
                        <div className="text-[#8A5F12] font-bold">
                          الاتفاقية قائمة بلا قطعة أرض مسجلة حاليًا؛ سبب<br />
                          غيابها مش مسجل فمش هيتخمن، والامتياز بيتحسب من<br />
                          حالة الاتفاقية مش من القطعة.
                        </div>
                      )}
                      {hasDissolveScheduled && (
                        <div className="text-[#8E2A1F] font-bold">
                          طلب الحل مسجل؛ يسري في شهر الضيف {ag.dissolveEffectiveMonth}.<br />
                          بعد ميعاد رسم الشهر الجاري.<br />
                          قد يتأخر لغياب الضيف أو غلاء العالم.
                        </div>
                      )}
                    </div>

                    <div className="pt-1 flex justify-end">
                      {cardChip(ag.id, `اضغط سفارة ${partnerName}`)}
                    </div>
                    {isOnline && !hasDissolveScheduled && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDissolve(ag.id)}
                          className="min-h-11 px-2.5 py-1 rounded-lg bg-[#FBE2DF] hover:bg-[#F5CCC7] border border-[#E5ABA3] text-[#8E2A1F] text-xs font-extrabold transition-colors disabled:opacity-40"
                        >
                          حلّ السفارة (عند الشهر التالي)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Outgoing pending proposals */}
          {outgoingPending.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-[#2B2118]">
                {countedVerbAr(outgoingPending.length, 'طلب مرسل', 'طلبا مرسلان', 'طلبات مرسلة')} بانتظار موافقة المضيف ({requestsCountAr(outgoingPending.length)})
              </h3>
              {outgoingPending.map((ag) => (
                <div
                  key={ag.id}
                  className={`p-2 rounded-xl bg-[#F8EED8] border border-[#E3D3AC] text-xs space-y-1${cardRing(ag.id)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2B2118]">
                      إلى {ag.hostNameAr ?? 'مملكة مضيفة'}
                    </span>
                    {cardChip(ag.id,
                      `اضغط طلب مرسل إلى ${ag.hostNameAr ?? 'مملكة مضيفة'}`)}
                    <span className="font-bold text-[#6F5C43] tabular-nums-latin">
                      عرض {ag.priceAgreed} ذهب · مستني الموافقة
                    </span>
                  </div>
                  <p className="text-[#6F5C43] whitespace-pre-line">{allianceView.statusAr(ag)}</p>
                </div>
              ))}
            </div>
          )}

          {/* Propose new embassy form */}
          {isOnline && (
            <div id="embassy-propose" className={`p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5${cardRing('new-embassy')}`}>
              <div className="font-extrabold text-[#2B2118]">
                اقتراح سفارة جديدة
              </div>
              {otherKingdoms.length === 0 ? (
                <p role="status" aria-live="polite" className="text-xs text-[#6F5C43]">
                  لا توجد ممالك أخرى مسجلة بعد في العالم المشترك.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#6F5C43] mb-1">
                      المملكة المضيفة
                    </label>
                    <select
                      aria-label="المملكة المضيفة"
                      value={effectiveTargetHostUid}
                      onChange={(e) => setTargetHostUid(e.target.value)}
                      className="w-full px-2 min-h-11 rounded-xl bg-white border border-[#D8C496] text-[#2B2118] font-bold"
                    >
                      {otherKingdoms.map((k) => (
                        <option key={k.uid} value={k.uid}>
                          {k.nameAr} ({k.wx}, {k.wy})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label id="embassy-host-fee-label" className="block text-xs font-bold text-[#6F5C43] mb-1">
                      مقابل التخصيص والاستضافة المعروض ({EMBASSY_MIN_PRICE}–{EMBASSY_MAX_PRICE} ذهب)
                    </label>
                    <input
                      aria-label="مقابل التخصيص والاستضافة المعروض"
                      aria-describedby="embassy-host-fee-label"
                      type="number"
                      min={EMBASSY_MIN_PRICE}
                      max={EMBASSY_MAX_PRICE}
                      value={priceOffer}
                      onChange={(e) =>
                        setPriceOffer(
                          Math.max(
                            EMBASSY_MIN_PRICE,
                            Math.floor(Number(e.target.value) || EMBASSY_MIN_PRICE)
                          )
                        )
                      }
                      className="w-full px-2 min-h-11 rounded-xl bg-white border border-[#D8C496] text-[#2B2118] font-bold tabular-nums-latin"
                    />
                  </div>
                </div>
              )}
              <button
                type="button"
                disabled={busy || !proposeGate.ok}
                onClick={() => onPropose(effectiveTargetHostUid, priceOffer)}
                className="w-full inline-flex items-center justify-center gap-1.5 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white font-extrabold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال اقتراح السفارة</span>
              </button>
              {!proposeGate.ok && (
                <p className="text-xs font-bold text-[#8A5F12] whitespace-pre-line">
                  {proposeGate.reasonAr}
                </p>
              )}
              <p className="text-xs text-[#6F5C43]">
                إرسال الطلب مش بيخصم حاجة. الخصم يبدأ بعد<br />
                موافقة المضيف وتخصيص أرض مناسبة.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
