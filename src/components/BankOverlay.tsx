import {
  AlertTriangle,
  Building,
  Check,
  Coins,
  CreditCard,
  Gauge,
  Landmark,
  MapPin,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BANK_RESERVE_FLOOR,
  collateralIneligibleReasonAr,
  computePeoplesBankNetWorth,
  getBankCubeAskPrice,
  getCollateralCubeValue,
  getMaxLoan,
  getScheduledInstallment,
  isEligibleCollateralCube,
  LOAN_TERMS,
  MIN_LOAN,
  type LoanTermMonths,
} from '../game/bank';
import {
  buildingMarketValue,
  computeIstisnaCapacity,
  computeIstisnaMarginRate,
  computeIstisnaPotentialCapacity,
  istisnaIncomeBaseline,
  istisnaOutstanding,
  istisnaTierCap,
} from '../game/construction';
import {
  BASE_BUY_PRICES,
  ISTISNA_COLLATERAL_THRESHOLD_GOLD,
  ISTISNA_COVERAGE_MULTIPLE,
  ISTISNA_SELF_CONTRIBUTION_PERCENT,
  ISTISNA_TERM_MONTHS,
  TRADED_RESOURCES,
} from '../game/constants';
import { bankRequestSourceRepaymentView } from '../game/bankView';
import { findPalaceCube, getManhattanDistanceToPalace } from '../game/production';
import { STRINGS } from '../game/strings';
import type { Cube, GameState, TradedResourceKey } from '../game/types';

interface BankOverlayProps {
  state: GameState;
  onClose: () => void;
  onTakeLoan: (principal: number, termMonths: 3 | 6 | 12, collateralCubeIds: number[]) => void;
  onRepayLoanFull: () => void;
  onActivateIstisna: () => void;
  onRepayIstisnaFull: () => void;
}

export function BankOverlay({
  state,
  onClose,
  onTakeLoan,
  onRepayLoanFull,
  onActivateIstisna,
  onRepayIstisnaFull,
}: BankOverlayProps) {
  const maxLoanVal = getMaxLoan(state.bankTrust);
  const activeLoan = state.bankLoans.find((l) => l.status === 'active');

  const palace = findPalaceCube(state.cubes);
  const palaceCubeId = palace ? palace.id : null;

  // Financing Form state
  const [inputPrincipal, setInputPrincipal] = useState<number>(Math.min(500, maxLoanVal));
  const [selectedTerm, setSelectedTerm] = useState<LoanTermMonths>(6);
  const [selectedCollateral, setSelectedCollateral] = useState<number[]>([]);

  // Eligible collateral cubes — the SAME exclusions the loan check
  // applies (camp + embassy passed in, so the picker can never offer a
  // cube the loan itself would reject). Built land is eligible; its
  // value carries the building (getCollateralCubeValue).
  const campCubeId = state.camp?.cubeId ?? null;
  const embassyCubeIds =
    state.embassyPlots && state.embassyPlots.length > 0
      ? new Set(state.embassyPlots.map((p) => p.cubeId))
      : undefined;
  const eligibleCubes = useMemo(() => {
    return state.cubes.filter((c) =>
      isEligibleCollateralCube(
        state.cubes,
        c,
        palaceCubeId,
        campCubeId,
        embassyCubeIds
      )
    );
  }, [state.cubes, palaceCubeId, campCubeId, embassyCubeIds]);

  const collateralTotalValue = useMemo(() => {
    let sum = 0;
    for (const cid of selectedCollateral) {
      const c = state.cubes[cid];
      if (c) sum += getCollateralCubeValue(state.cubes, c, state.prices);
    }
    return sum;
  }, [selectedCollateral, state.cubes, state.prices]);

  const effectivePrincipal = Math.max(MIN_LOAN, Math.min(maxLoanVal, inputPrincipal));
  // Qard hasan: the amount repaid is the principal itself, exactly.
  const previewRepayable = effectivePrincipal;
  const previewInstallment = Math.ceil(previewRepayable / selectedTerm);

  const staleCollateralReason = selectedCollateral
    .map((cid) => collateralIneligibleReasonAr(state, cid))
    .find((reason) => reason != null);
  const canApply =
    !activeLoan &&
    effectivePrincipal >= MIN_LOAN &&
    effectivePrincipal <= maxLoanVal &&
    selectedCollateral.length > 0 &&
    !staleCollateralReason &&
    collateralTotalValue >= effectivePrincipal &&
    state.palaceOfPeople.gold >= effectivePrincipal;
  const palaceGold = Math.max(0, Math.floor(state.palaceOfPeople.gold));
  const loanBlockReason = staleCollateralReason
    ? staleCollateralReason
    : selectedCollateral.length === 0
      ? eligibleCubes.length === 0
        ? 'مفيش أرض ملكك فاضية من الرهن وتنفع للرهن دلوقتي — اشتري أرض أو حرّر أرض مرهونة الأول.'
        : `اختار أرض للرهن قيمتها ${effectivePrincipal} ذهب على الأقل الأول.`
      : collateralTotalValue < effectivePrincipal
        ? `قيمة الأرض المختارة ${collateralTotalValue} ذهب، والقرض ${effectivePrincipal} ذهب — ناقص رهن بقيمة ${effectivePrincipal - collateralTotalValue} ذهب، اختار أرض تانية أو قلّل القرض.`
        : palaceGold < effectivePrincipal
          ? palaceGold >= MIN_LOAN
            ? `ذهب قصر الشعب ${palaceGold} ذهب، والقرض ${effectivePrincipal} ذهب — ناقص ${effectivePrincipal - palaceGold} ذهب، قلّل القرض لـ${palaceGold} ذهب أو استنى ذهب القصر يزيد.`
            : `ذهب قصر الشعب ${palaceGold} ذهب، وأقل قرض حسن ${MIN_LOAN} ذهب — استنى ذهب القصر يزيد ${MIN_LOAN - palaceGold} ذهب على الأقل.`
          : null;

  const handleToggleCube = (cid: number) => {
    setSelectedCollateral((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const handleApplyLoan = () => {
    if (!canApply) return;
    onTakeLoan(effectivePrincipal, selectedTerm, selectedCollateral);
    setSelectedCollateral([]);
  };

  // People's bank portfolio valuation
  const portfolioTotalVal = useMemo(() => {
    let sum = 0;
    for (const [res, count] of Object.entries(state.peoplesBank.portfolio)) {
      if (typeof count === 'number' && count > 0) {
        const price = state.prices[res as TradedResourceKey] ?? BASE_BUY_PRICES[res as TradedResourceKey] ?? 1;
        sum += count * price;
      }
    }
    return sum;
  }, [state.peoplesBank.portfolio, state.prices]);

  const bankCubes = useMemo(() => {
    return state.cubes.filter((c) => c.owner === 'bank');
  }, [state.cubes]);

  const bankLandsTotalAsk = useMemo(() => {
    let sum = 0;
    for (const c of bankCubes) {
      sum += getBankCubeAskPrice(state.cubes, c, state.totalMonths, state.prices);
    }
    return sum;
  }, [bankCubes, state.cubes, state.totalMonths, state.prices]);

  const bankNetWorth = useMemo(() => {
    return computePeoplesBankNetWorth(
      state.peoplesBank,
      state.cubes,
      state.prices,
      state.totalMonths
    );
  }, [state.peoplesBank, state.cubes, state.prices, state.totalMonths]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/70" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="قصر الشعب وبنك الشعب"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col parchment-panel border-2 border-[#C9962E] shadow-2xl rounded-2xl overflow-hidden"
        dir="rtl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#E2BA64] bg-[#F7EED8]/80 panel-pinned-header">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#14524A] text-[#F2CA6B] flex items-center justify-center shadow-xs">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#2B2118]">
                قصر الشعب وبنك الشعب
              </h3>
              <p className="text-xs text-[#6F5C43]">
                قرض حسن من قصر الشعب برهن أرض، واستصناع بناء من بنك الشعب
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-lg text-[#6F5C43] hover:text-[#2B2118] hover:bg-[#EFE3C5] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* V3.332: one honest bank request/source/repayment view */}
          {(() => {
            const bankView = bankRequestSourceRepaymentView(state);
            return (
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-1.5 shadow-xs">
                <div className="font-extrabold text-[#2B2118] text-sm">{bankView.titleAr}</div>
                {bankView.linesAr.map((line, i) => (
                  <p key={i} className="text-[#6F5C43] font-bold text-[11px] leading-relaxed">{line}</p>
                ))}
              </div>
            );
          })()}
          {/* SECTION 1: قصر الشعب */}
          <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#C9962E] space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold text-[#2B2118] text-sm">
                <Building className="w-4 h-4 text-[#C9962E]" />
                <span>قصر الشعب (الخزانة العامة)</span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#F3E6C6] border border-[#DFC996] text-[#8A5F12] font-black text-sm tabular-nums-latin">
                {state.palaceOfPeople.gold} ذهب
              </span>
            </div>
            <p className="text-[#6F5C43] font-bold text-[11px] leading-relaxed">
              ذهب القصر: منه القروض الحسنة، وإليه رسوم العالم.
            </p>
          </div>

          {/* SECTION 2: قرضك الحسن (قصر الشعب) */}
          <div className="p-3.5 rounded-xl bg-[#FDF8EC] border border-[#DFC996] space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-2">
              <div className="flex items-center gap-2 font-extrabold text-[#2B2118] text-sm">
                <CreditCard className="w-4 h-4 text-[#14524A]" />
                <span>قرضك الحسن من قصر الشعب</span>
              </div>
              {/* Trust Bar */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-[#6F5C43]">
                  ثقة القصر:
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] text-[11px] font-black tabular-nums-latin">
                  {state.bankTrust}%
                </span>
              </div>
            </div>

            {activeLoan ? (
              /* Active Loan Card */
              <div className="p-3 rounded-xl bg-[#F7EED8] border border-[#DFC996] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118] text-xs">
                    قرض قائم من قصر الشعب — ترد أصله بس، من غير أي زيادة
                  </span>
                  {/* Warning Pips for Missed Count */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-[#8E2A1F]">
                      أقساط فاتت ({activeLoan.missedCount}):
                    </span>
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((idx) => (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-full ${
                            idx < activeLoan.missedCount
                              ? 'bg-[#A83629]'
                              : 'bg-[#D2C39E]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC]">
                    <div className="text-[10px] text-[#6F5C43] font-bold">أصل القرض</div>
                    <div className="font-black text-[#2B2118] tabular-nums-latin">
                      {activeLoan.principal} ذهب
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC]">
                    <div className="text-[10px] text-[#6F5C43] font-bold">المطلوب كله (أصل بس)</div>
                    <div className="font-black text-[#8A5F12] tabular-nums-latin">
                      {activeLoan.repayable} ذهب
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC]">
                    <div className="text-[10px] text-[#6F5C43] font-bold">اتدفع</div>
                    <div className="font-black text-[#2D6E3B] tabular-nums-latin">
                      {activeLoan.paidSoFar} ذهب
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FDF8EC] border border-[#E3D3AC]">
                    <div className="text-[10px] text-[#6F5C43] font-bold">القسط القادم</div>
                    <div className="font-black text-[#A83629] tabular-nums-latin">
                      {Math.min(
                        activeLoan.repayable - activeLoan.paidSoFar,
                        activeLoan.deferredDue +
                          getScheduledInstallment(
                            activeLoan.repayable,
                            activeLoan.termMonths as LoanTermMonths,
                            activeLoan.monthsElapsed,
                            activeLoan.paidSoFar
                          )
                      )}{' '}
                      ذهب
                    </div>
                  </div>
                </div>

                {/* Collateral cubes */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#6F5C43]">
                    الأرض المرهونة ({activeLoan.collateralCubeIds.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeLoan.collateralCubeIds.map((cid) => {
                      const cube = state.cubes[cid];
                      const dist = cube ? getManhattanDistanceToPalace(state.cubes, cube) : 0;
                      return (
                        <span
                          key={cid}
                          className="px-2 py-0.5 rounded-md bg-[#EAE0C5] text-[10px] font-bold text-[#2B2118] tabular-nums-latin"
                        >
                          {cube ? STRINGS.inspector.cubeTitle(cube.row, cube.col) : 'أرض'} (بعد {dist} عن القصر)
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Early Full Repay Button */}
                {(() => {
                  const rem = activeLoan.repayable - activeLoan.paidSoFar;
                  return (
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={state.gold < rem}
                        onClick={onRepayLoanFull}
                        className="w-full py-2 px-3 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold flex items-center justify-center gap-2 transition-colors"
                      >
                        <Check className="w-4 h-4 text-[#F2CA6B]" />
                        <span>ادفع الكل دلوقتي ({rem} ذهب)</span>
                      </button>
                      {state.gold < rem && (
                        <p className="text-[10px] font-bold text-[#A83629] text-center mt-1">
                          ناقصك {rem - state.gold} ذهب عشان تدفع الكل
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              /* Financing Application Form */
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Principal input */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#4F3F2B]">
                      <span>عايز قرض كام؟ (ذهب)</span>
                      <span className="tabular-nums-latin text-[#8A5F12]">
                        أكتر حاجة: {maxLoanVal}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={MIN_LOAN}
                      max={maxLoanVal}
                      step={50}
                      value={inputPrincipal}
                      onChange={(e) => setInputPrincipal(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#FAF4E4] border border-[#DFC996] font-black text-[#2B2118] text-sm tabular-nums-latin focus:outline-hidden focus:border-[#C9962E]"
                    />
                    {inputPrincipal !== effectivePrincipal && (
                      <p className="text-[11px] font-bold text-[#8A5F12]">
                        المبلغ اتظبط لـ{effectivePrincipal} ذهب: أقل قرض {MIN_LOAN} ذهب، وأكتر قرض دلوقتي {maxLoanVal} ذهب بثقة قصر الشعب {state.bankTrust}٪.
                      </p>
                    )}
                  </div>

                  {/* Term select */}
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-[#4F3F2B]">
                      هترده على كام شهر؟
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LOAN_TERMS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTerm(t)}
                          className={`py-1.5 rounded-lg font-black text-xs transition-colors ${
                            selectedTerm === t
                              ? 'bg-[#14524A] text-white'
                              : 'bg-[#FAF4E4] border border-[#DFC996] text-[#2B2118] hover:bg-[#ECDDB8]'
                          }`}
                        >
                          {t} أشهر
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Collateral Picker */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-extrabold text-[#2B2118]">
                      اختار أرض للرهن:
                    </span>
                    <span
                      className={`font-black tabular-nums-latin ${
                        collateralTotalValue >= effectivePrincipal
                          ? 'text-[#2D6E3B]'
                          : 'text-[#A83629]'
                      }`}
                    >
                      قيمتها {collateralTotalValue} / القرض {effectivePrincipal} ذهب
                    </span>
                  </div>

                  {eligibleCubes.length === 0 ? (
                    <p className="text-[11px] text-[#8E2A1F] font-bold p-2 rounded-lg bg-[#FBE2DF] border border-[#E5ABA3]">
                      مفيش أرض ملكك فاضية من الرهن وتنفع للرهن دلوقتي — اشتري أرض أو حرّر أرض مرهونة الأول.
                    </p>
                  ) : (
                    <div className="max-h-32 overflow-y-auto p-1.5 rounded-lg bg-[#FAF4E4] border border-[#DFC996] grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {eligibleCubes.map((c) => {
                        const price = getCollateralCubeValue(state.cubes, c, state.prices);
                        const isSelected = selectedCollateral.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleToggleCube(c.id)}
                            className={`p-1.5 rounded-md text-right flex items-center justify-between text-[11px] transition-colors ${
                              isSelected
                                ? 'bg-[#14524A] text-white font-extrabold'
                                : 'bg-[#F5ECD4] hover:bg-[#ECDDB8] border border-[#DFC996] text-[#2B2118]'
                            }`}
                          >
                            <span>{STRINGS.inspector.cubeTitle(c.row, c.col)}</span>
                            <span className="tabular-nums-latin font-black">
                              {price} ذهب
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Live Preview */}
                <div className="p-2.5 rounded-lg bg-[#F5ECD4] border border-[#DFC996] flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[#6F5C43] font-bold">هترد كله: </span>
                    <span className="font-black text-[#2B2118] tabular-nums-latin">
                      {previewRepayable} ذهب
                    </span>
                    <span className="text-[10px] text-[#8A5F12] mr-1">
                      (أصل القرض بس)
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6F5C43] font-bold">كل شهر: </span>
                    <span className="font-black text-[#14524A] tabular-nums-latin">
                      ~{previewInstallment} ذهب
                    </span>
                  </div>
                </div>

                <p className="text-[11px] font-bold text-[#6F5C43] leading-relaxed">
                  المصدر: ذهب قصر الشعب، والسداد يرجع لقصر الشعب — بنك الشعب مش مصدر القرض الحسن. قيمة الرهن أرض ومبنى مع بعض، ولو اتعثرت 3 مرات البيع بنفس القيمة بسعر يوم البيع، والفائض يفضل لك وأي عجز على قصر الشعب.
                </p>

                {/* Submit button */}
                <button
                  type="button"
                  disabled={!canApply}
                  onClick={handleApplyLoan}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold text-xs transition-colors flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4 text-[#F2CA6B]" />
                  <span>اطلب القرض من قصر الشعب ({effectivePrincipal} ذهب)</span>
                </button>
                {!canApply && loanBlockReason && (
                  <p className="text-[11px] font-bold text-[#8E2A1F] text-center">
                    {loanBlockReason}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* SECTION 2ب: استصناع البناء (بنك الشعب) — Board queue #2.
              Every number below is computed from live state: the
              bank's real capacity, the declared margin rate AND its
              amount on the full capacity, and the contract's frozen
              deferred price. The text states the istisna' ruling:
              the bank commissions and bears delivery risk, owns at
              delivery, and sells at the declared deferred price. */}
          {(() => {
            const ist = state.constructionIstisna;
            const marginRate = computeIstisnaMarginRate(state.inflationIndex);
            const marginPct = (marginRate * 100).toFixed(1).replace(/\.0$/, '');
            const potential = computeIstisnaPotentialCapacity(
              state.peoplesBank.gold,
              state.lastMonthStats
            );
            const capacity = computeIstisnaCapacity(state);
            const owed = istisnaOutstanding(ist);
            const nextDue =
              ist.status === 'active' || ist.status === 'frozen'
                ? Math.min(
                    owed,
                    ist.deferredDue +
                      getScheduledInstallment(
                        ist.repayable,
                        ISTISNA_TERM_MONTHS as 3 | 6 | 12,
                        ist.monthsElapsed,
                        ist.paidSoFar
                      )
                  )
                : 0;
            const statusAr =
              ist.status === 'none'
                ? 'مش مفعّل'
                : ist.status === 'ready'
                  ? 'جاهز'
                  : ist.status === 'active'
                    ? 'عقد قائم'
                    : ist.status === 'frozen'
                      ? 'موقوف لتعثر الدفع'
                      : 'اتدفع كله';
            return (
              <div className="p-3.5 rounded-xl bg-[#FDF8EC] border border-[#DFC996] space-y-3">
                <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-2">
                  <div className="flex items-center gap-2 font-extrabold text-[#2B2118] text-sm">
                    <Landmark className="w-4 h-4 text-[#14524A]" />
                    <span>استصناع البناء من بنك الشعب</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] text-[11px] font-black">
                    {statusAr}
                  </span>
                </div>
                <p className="text-[#6F5C43] font-bold text-[11px] leading-relaxed">
                  البنك يبني لك المبنى ويتحمل خطر عدم التسليم. بعد التسليم يملكه
                  ويبيعه لك بثمن مؤجل: تكلفة البناء + ربح معروف من الأول. الثمن
                  ما يزيدش بالتأخير أبدًا، ولو البناء ما اتسلمش الخسارة على
                  البنك. ولو ضاقت بيك، الأقساط تتأجل من غير زيادة.
                </p>
                {/* شروط الاستصناع (قرار المالك 2026-11-30): ستة شروط من
                    حالة المملكة الحقيقية — تُعرض بأرقامها كما هي. */}
                {(() => {
                  const income = istisnaIncomeBaseline(state.lastMonthStats);
                  const tierCap = istisnaTierCap(ist.settledContracts);
                  const pledgeCube =
                    ist.pledgedCubeId != null
                      ? state.cubes.find((c) => c.id === ist.pledgedCubeId)
                      : undefined;
                  const row = (ok: boolean | null, text: string) => (
                    <div className="flex items-start gap-1.5">
                      <span className={ok === null ? 'text-[#8A6D3B]' : ok ? 'text-[#2D6E3B]' : 'text-[#9C2B2B]'}>
                        {ok === null ? '•' : ok ? '✓' : '✗'}
                      </span>
                      <span>{text}</span>
                    </div>
                  );
                  return (
                    <div className="rounded-lg bg-[#F7EED8] px-2.5 py-2 space-y-1 text-[11px] font-bold text-[#6F5C43] leading-relaxed">
                      <div className="font-black text-[#2B2118]">شروط الاستصناع — مش سهلة:</div>
                      {row(null, `١) تدفع ${ISTISNA_SELF_CONTRIBUTION_PERCENT}٪ من تكلفة البناء من مالك الأول — مفيش تمويل كامل`)}
                      {row(
                        state.arrears <= 0 && ist.deferredDue <= 0 && ist.status !== 'frozen',
                        state.arrears > 0
                          ? `٢) سجل نضيف: عليك أجور متأخرة ${state.arrears} ذهب، ادفعها الأول`
                          : ist.deferredDue > 0
                            ? `٢) سجل نضيف: عليك قسط متأخر ${ist.deferredDue} ذهب`
                            : ist.status === 'frozen'
                              ? '٢) سجل نضيف: التمويل موقوف لتعثر لسه ما اتحلش'
                              : '٢) سجل نضيف: مفيش متأخرات'
                      )}
                      {row(
                        income > 0,
                        income > 0
                          ? `٣) دخل الشهر اللي فات ${income} ذهب، يكفي قسط لحد ${Math.floor(income / ISTISNA_COVERAGE_MULTIPLE)} ذهب في الشهر (أمان ×${ISTISNA_COVERAGE_MULTIPLE})`
                          : '٣) لسه مفيش دخل مسجل — اثبت دخل شهر كامل الأول'
                      )}
                      {row(null, '٤) البناء لحاجة حقيقية أو شغل يدر دخل — مش زينة، والأرض ما بتستصنعش')}
                      {row(
                        null,
                        Number.isFinite(tierCap)
                          ? `٥) دفعت ${ist.settledContracts} عقد كامل — حد التمويل دلوقتي ${tierCap} ذهب، وكل دفع كامل يرفعه`
                          : `٥) دفعت ${ist.settledContracts} عقد كامل — وصلت أعلى حد، ويحدك مال البنك ودخلك بس`
                      )}
                      {row(
                        null,
                        pledgeCube && pledgeCube.themeId
                          ? `٦) «${STRINGS.themes[pledgeCube.themeId].name}» مرهون دلوقتي (قيمته ${buildingMarketValue(pledgeCube.themeId, state.prices)} ذهب) — لو اتعثرت يتباع بسعر السوق والباقي يرجع لك`
                          : `٦) أي تمويل أصله فوق ${ISTISNA_COLLATERAL_THRESHOLD_GOLD} ذهب يرهن أصل قائم — لو اتعثرت يتباع بسعر السوق والباقي يرجع لك`
                      )}
                    </div>
                  );
                })()}
                {ist.status === 'none' || ist.status === 'settled' ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#6F5C43]">
                      <span>أكتر ما البنك يقدر يستصنعه دلوقتي:</span>
                      <span className="tabular-nums-latin text-[#2B2118] font-black">{potential} ذهب</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#6F5C43]">
                      <span>ربح البنك المعلن ({marginPct}٪ من تكلفة البناء):</span>
                      <span className="tabular-nums-latin text-[#2B2118] font-black">
                        {Math.round(potential * marginRate)} ذهب على الحد كله
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={potential <= 0}
                      onClick={onActivateIstisna}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold text-xs transition-colors"
                    >
                      {ist.status === 'settled' ? 'فعّله من جديد' : 'فعّل استصناع البناء'}
                    </button>
                    {potential <= 0 && (
                      <p className="text-[11px] font-bold text-[#8E2A1F] text-center">
                        ذهب بنك الشعب {Math.max(0, Math.floor(state.peoplesBank.gold))} ذهب، واحتياطي البنك {BANK_RESERVE_FLOOR} ذهب — محتاج ذهب البنك يزيد {BANK_RESERVE_FLOOR + 1 - Math.max(0, Math.floor(state.peoplesBank.gold))} ذهب على الأقل عشان الاستصناع يتفعّل.
                      </p>
                    )}
                  </div>
                ) : ist.status === 'ready' ? (
                  <div className="space-y-1.5 text-[11px] font-bold text-[#6F5C43]">
                    <div className="flex items-center justify-between">
                      <span>المتاح دلوقتي:</span>
                      <span className="tabular-nums-latin text-[#2B2118] font-black">{capacity} ذهب</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>ربح البنك على أي بناء دلوقتي:</span>
                      <span className="tabular-nums-latin text-[#2B2118] font-black">{marginPct}٪، مبلغ معروف عند التعاقد</span>
                    </div>
                    <p className="leading-relaxed">
                      لو بنيت ومالك ما كفاش، البنك ممكن يستصنع الباقي لو
                      شروطه اتحققت. هيظهر لك مصدر كل مبلغ وربحه، أو سبب
                      الرفض، في رسالة البناء.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold text-[#6F5C43]">
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>تكلفة البناء:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{ist.principal} ذهب</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>الربح المتفق عليه:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{ist.margin} ذهب</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>الثمن كله:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{ist.repayable} ذهب</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>اتدفع:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{ist.paidSoFar} ذهب</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>الباقي:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{owed} ذهب</span>
                      </div>
                      <div className="flex items-center justify-between bg-[#F7EED8] rounded-lg px-2 py-1.5">
                        <span>القسط القادم:</span>
                        <span className="tabular-nums-latin text-[#2B2118] font-black">{nextDue} ذهب</span>
                      </div>
                    </div>
                    {ist.deferredDue > 0 && (
                      <p className="text-[11px] font-bold text-[#8A5F12] leading-relaxed">
                        أقساط مؤجلة {ist.deferredDue} ذهب — الثمن ما يزيدش
                        مهما طال التأجيل.
                      </p>
                    )}
                    {ist.status === 'frozen' && (
                      <p className="text-[11px] font-bold text-[#9C2B2B] leading-relaxed">
                        استصناع جديد موقوف لحد ما الدفع يستقر.
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={state.gold < owed}
                      onClick={onRepayIstisnaFull}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-45 text-white font-extrabold text-xs transition-colors"
                    >
                      ادفع الكل دلوقتي ({owed} ذهب)
                    </button>
                    {state.gold < owed && (
                      <p className="text-[11px] font-bold text-[#8E2A1F] text-center">
                        ناقصك {owed - state.gold} ذهب عشان تدفع الكل
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* SECTION 3: بنك الشعب (بوت البورصة والأراضي) */}
          <div className="p-3.5 rounded-xl bg-[#FDF8EC] border border-[#DFC996] space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#EFE3C5] pb-2">
              <div className="flex items-center gap-2 font-extrabold text-[#2B2118] text-sm">
                <TrendingUp className="w-4 h-4 text-[#C9962E]" />
                <span>بنك الشعب — بورصة وأرض</span>
              </div>
              <div className="flex items-center gap-1.5 font-black text-xs text-[#14524A]">
                <span>ثروته:</span>
                <span className="tabular-nums-latin">{Math.floor(bankNetWorth)} ذهب</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-[#FAF4E4] border border-[#DFC996]">
                <div className="text-[10px] text-[#6F5C43] font-bold">ذهب البنك</div>
                <div className="font-black text-[#2B2118] tabular-nums-latin">
                  {state.peoplesBank.gold} ذهب{(state.peoplesBank.silver ?? 0) > 0 ? ` و${state.peoplesBank.silver} فضة` : ''}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#FAF4E4] border border-[#DFC996]">
                <div className="text-[10px] text-[#6F5C43] font-bold">قيمة سلعه في البورصة</div>
                <div className="font-black text-[#8A5F12] tabular-nums-latin">
                  {portfolioTotalVal} فضة
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#FAF4E4] border border-[#DFC996]">
                <div className="text-[10px] text-[#6F5C43] font-bold">أرض عنده</div>
                <div className="font-black text-[#14524A] tabular-nums-latin">
                  {bankCubes.length} أراضٍ ({bankLandsTotalAsk} ذهب)
                </div>
              </div>
            </div>

            {/* Last trade status line */}
            <div className="p-2 rounded-lg bg-[#FAF4E4] border border-[#DFC996] text-[11px] font-bold flex items-center justify-between">
              <span className="text-[#6F5C43]">آخر حركة تداول:</span>
              <span className="text-[#2B2118] font-black">
                {state.peoplesBank.lastTradeAr || 'ما اتداولش الشهر ده'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
