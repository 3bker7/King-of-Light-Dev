import { AlertTriangle, BookOpen, Clock, Coins, Flag, Globe, Heart, Landmark, ScrollText, TrendingUp, Users, Wallet, X } from 'lucide-react';
import { TRADED_RESOURCES } from '../game/constants';
import { formatPopulationCausesAr } from '../game/family';
import {
  formatAwayDeathsLineAr,
  formatAwayEmigrationsLineAr,
} from '../game/mortality';
import { formatDurationArabic, STRINGS } from '../game/strings';
import type { AwayReportData } from '../game/types';
import { formatGoldAmountAr } from '../game/silver';
import { ResourceIcon } from './ResourceIcon';

interface AwayReportProps {
  report: AwayReportData;
  onClose: () => void;
}

export function AwayReport({ report, onClose }: AwayReportProps) {
  const producedEntries = TRADED_RESOURCES.filter(
    (key) => (report.resourcesProduced[key] ?? 0) > 0
  );
  // Honesty rule (S3): true ONLY when raw real absence strictly exceeded 90 game days (never on an exact 90-day absence)
  const wasCapped = report.wasCapped === true;
  const absence = report.absence;
  const provinceGroups = new Map<string, number>();
  for (const ev of report.provinceEvents ?? []) {
    provinceGroups.set(ev.kind, (provinceGroups.get(ev.kind) ?? 0) + 1);
  }
  const kingdomDaysLineAr =
    report.daysElapsed > 0
      ? `غبتَ ${report.daysElapsed} من أيام المملكة`
      : 'غبتَ أقل من يوم من أيام المملكة';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={STRINGS.modals.awayTitle} dir="rtl" onClick={(e) => e.stopPropagation()} className="w-full max-w-md max-h-[85dvh] parchment-panel border-2 border-[#C9962E] flex flex-col overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-[#E3D3AC] px-5 pt-5 pb-3 panel-pinned-header">
          <div className="w-10 h-10 rounded-xl bg-[#14524A] text-[#F2CA6B] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-lg font-extrabold text-[#2B2118]">
              {STRINGS.modals.awayTitle}
            </h2>
            <p className="text-xs text-[#6F5C43]">
              {STRINGS.modals.awaySubtitle(
                formatDurationArabic(report.elapsedSeconds)
              )}
            </p>
            <p className="text-xs font-extrabold text-[#14524A] tabular-nums-latin">
              {kingdomDaysLineAr}
            </p>
            {wasCapped && (
              <p className="text-[11px] font-bold text-[#8A5F12]">
                مرّ وقت أطول، لكن المملكة انتظرتك 90 يوماً كحد أقصى
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="min-w-11 min-h-11 rounded-xl bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] flex items-center justify-center transition-colors shrink-0 mr-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto parchment-scroll px-5 py-4 space-y-4">
        <div className="space-y-3 text-xs">
          {absence && (
            <div className="p-3 rounded-xl bg-[#E6F2EF] border border-[#8CC3B8] space-y-1.5 font-bold text-[#1E4B44] leading-relaxed">
              <div>{absence.declarationAr}</div>
              <div className="text-[11px]">{absence.limitsAr}</div>
              <div className="tabular-nums-latin text-[11px]">
                إنتاج محسوب: {formatDurationArabic(absence.productionSeconds)} · تسويات يومية {absence.dailySettlements} · شهرية {absence.monthlySettlements}
                {absence.dailyWagePaidSilver > 0
                  ? ` · أجور يومية ${(absence.dailyWagePaidSilver / 100).toFixed(2)} ذهب (${absence.dailyWagePaidSilver} فضة)`
                  : ''}
                {absence.chainTradeQty > 0
                  ? ` · صفقات سلاسل ${absence.chainTradeQty}`
                  : ''}
              </div>
              <div className="tabular-nums-latin text-[11px]">
                الذهب {absence.goldDelta >= 0 ? '+' : ''}{absence.goldDelta} · السمعة {absence.reputationDelta >= 0 ? '+' : ''}{absence.reputationDelta}
                {absence.shieldedDefections > 0
                  ? ` · منع درع الانشقاق مغادرة ${absence.shieldedDefections}`
                  : ''}
                {absence.shieldUntilDay
                  ? ` · درع العودة حتى اليوم ${absence.shieldUntilDay} بأرضية ${absence.shieldFloor} نسمة`
                  : ''}
              </div>
            </div>
          )}
          {/* Legacy shop gold row (only shown if non-zero) */}
          {report.goldEarnedByShops > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Coins className="w-4 h-4 text-[#C9962E]" />
                <span>{STRINGS.modals.awayShopGold}</span>
              </div>
              <span className="text-sm font-extrabold text-[#8A5F12] tabular-nums-latin">
                +{report.goldEarnedByShops}
              </span>
            </div>
          )}

          {/* Offline monthly payrolls paid */}
          {report.payrollPaid > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Wallet className="w-4 h-4 text-[#14524A]" />
                <span>رواتب حدود الشهور أثناء غيابك: {report.payrollPaid}</span>
              </div>
              <span className="text-sm font-extrabold text-[#A83629] tabular-nums-latin">
                -{report.payrollPaid}
              </span>
            </div>
          )}

          {/* Offline arrears warning if treasury ran short */}
          {report.arrearsAdded > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] font-bold text-[#8E2A1F]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                متأخرات رواتب أثناء غيابك: {report.arrearsAdded} ذهب
              </span>
            </div>
          )}

          {/* Resources produced */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
            <div className="font-extrabold text-[#2B2118]">
              {STRINGS.modals.awayResources}
            </div>
            {producedEntries.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {producedEntries.map((key) => (
                  <div
                    key={key}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F3E6C6] text-[#2B2118] font-bold"
                  >
                    <ResourceIcon
                      resource={key}
                      className="w-3.5 h-3.5 text-[#14524A]"
                    />
                    <span>{STRINGS.resources[key]}</span>
                    <span className="tabular-nums-latin text-[#14524A]">
                      +{report.resourcesProduced[key]}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#6F5C43]">{STRINGS.modals.awayNoResources}</p>
            )}
          </div>

          {/* Population change */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
            <div className="flex items-center gap-2 font-bold text-[#2B2118]">
              <Users className="w-4 h-4 text-[#14524A]" />
              <span>{STRINGS.modals.awayPopulationChange}</span>
            </div>
            <span
              className={`text-sm font-extrabold tabular-nums-latin ${
                report.populationDelta > 0
                  ? 'text-[#3E9B4F]'
                  : report.populationDelta < 0
                    ? 'text-[#C44536]'
                    : 'text-[#6F5C43]'
              }`}
            >
              {report.populationDelta > 0
                ? `+${report.populationDelta}`
                : report.populationDelta}
            </span>
          </div>

          {/* V5 Prompt 4 Element 5: Somber, dignified named notice for deaths during absence */}
          {report.deaths && report.deaths.length > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#F3ECE0] border border-[#C5B8A2] font-bold text-[#3F352A] leading-relaxed">
              <BookOpen className="w-4 h-4 text-[#6B5B47] shrink-0 mt-0.5" />
              <span className="tabular-nums-latin">
                {formatAwayDeathsLineAr(report.deaths.slice(0, 12))}
                {report.deaths.length > 12
                  ? ` · و${report.deaths.length - 12} آخرون في السجل`
                  : ''}
              </span>
            </div>
          )}

          {/* First-session fix S3b: emigrants during absence are NAMED
              too, with their why-band — the same honesty standard as
              the deaths above, never a bare aggregate count. */}
          {report.emigrated && report.emigrated.length > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#F3ECE0] border border-[#C5B8A2] font-bold text-[#3F352A] leading-relaxed">
              <BookOpen className="w-4 h-4 text-[#6B5B47] shrink-0 mt-0.5" />
              <span className="tabular-nums-latin">
                {formatAwayEmigrationsLineAr(report.emigrated.slice(0, 12))}
                {report.emigrated.length > 12
                  ? ` · و${report.emigrated.length - 12} آخرون في السجل`
                  : ''}
              </span>
            </div>
          )}

          {/* V5 Prompt 11: estates settled during absence — named, with amounts */}
          {report.inheritance && report.inheritance.settled > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#F3ECE0] border border-[#C5B8A2] font-bold text-[#3F352A] leading-relaxed">
              <ScrollText className="w-4 h-4 text-[#6B5B47] shrink-0 mt-0.5" />
              <span className="tabular-nums-latin">
                سُوّيت {report.inheritance.settled} تركة أثناء غيابك:{' '}
                {report.inheritance.toHeirs} ذهب للورثة والأمانات
                {report.inheritance.toPalace > 0
                  ? ` · ${report.inheritance.toPalace} ذهب لقصر الشعب (بلا وارث)`
                  : ''}
                {report.inheritance.newGraves > 0
                  ? ` · ${report.inheritance.newGraves} قبر جديد`
                  : ''}
                {report.inheritance.unburied > 0
                  ? ` · ${report.inheritance.unburied} بانتظار قطعة مقبرة`
                  : ''}
              </span>
            </div>
          )}

          {/* V5 Prompt 12: the away window's health — named counts */}
          {report.health &&
            (report.health.newCases > 0 ||
              report.health.recovered > 0 ||
              report.health.deaths > 0) && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FDF0EF] border border-[#E3B7B2] font-bold text-[#4A2320] leading-relaxed">
                <Heart className="w-4 h-4 text-[#B03A2E] shrink-0 mt-0.5" />
                <span className="tabular-nums-latin">
                  الصحة أثناء غيابك: {report.health.newCases} إصابة جديدة ·{' '}
                  {report.health.recovered} تعافوا
                  {report.health.treated > 0
                    ? ` · عالجت العيادات ${report.health.treated} مريض`
                    : ''}
                  {report.health.deaths > 0
                    ? ` · توفي ${report.health.deaths} بمرض`
                    : ''}
                  {report.health.sickNow > 0
                    ? ` · ما زال ${report.health.sickNow} مرضى الآن`
                    : ''}
                </span>
              </div>
            )}

          {/* V5 Prompt 10 (E3): the away window's population movement, fully named by cause */}
          {report.populationCauses &&
            (report.populationCauses.births +
              report.populationCauses.arrivals +
              report.populationCauses.deaths +
              report.populationCauses.emigrated >
              0) && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
                <Users className="w-4 h-4 text-[#14524A] shrink-0" />
                <span className="tabular-nums-latin">
                  {formatPopulationCausesAr(report.populationCauses)}
                </span>
              </div>
            )}

          {/* Element 8.2: Lifecycle summary when any count is non-zero */}
          {((report.births ?? 0) +
            (report.cvsFiled ?? 0) +
            (report.marriages ?? 0) +
            (report.housingGranted ?? 0) +
            (report.faxesSent ?? 0)) > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
              <ScrollText className="w-4 h-4 text-[#14524A] shrink-0" />
              <span className="tabular-nums-latin">
                أثناء غيابك: {report.births ?? 0} مولود، {report.marriages ?? 0}{' '}
                زواج، {report.housingGranted ?? 0} أسرة سكنت
              </span>
            </div>
          )}

          {/* Element 6.3: Private sector & citizen spending offline summary */}
          {((report.citizenSpentTotal ?? 0) > 0 ||
            (report.businessTaxTotal ?? 0) > 0) && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
              <Coins className="w-4 h-4 text-[#C9962E] shrink-0" />
              <span className="tabular-nums-latin">
                أثناء غيابك: المواطنون أنفقوا {report.citizenSpentTotal ?? 0} ذهب،
                وضرائب الأعمال {formatGoldAmountAr(report.businessTaxTotal ?? 0)}
              </span>
            </div>
          )}

          {/* Prompt 5 Element 6.1: Bank offline installments & trades */}
          {(report.loanInstallmentsPaid ?? 0) > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Landmark className="w-4 h-4 text-[#14524A]" />
                <span>أقساط قرض حسن دُفعت أثناء غيابك</span>
              </div>
              <span className="text-sm font-extrabold text-[#A83629] tabular-nums-latin">
                -{report.loanInstallmentsPaid}
              </span>
            </div>
          )}

          {(report.loanDeferredAdded ?? 0) > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] font-bold text-[#8E2A1F]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                أقساط قرض حسن مؤجلة أثناء غيابك: {report.loanDeferredAdded} ذهب
              </span>
            </div>
          )}

          {(report.bankTradesCount ?? 0) > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
              <TrendingUp className="w-4 h-4 text-[#C9962E] shrink-0" />
              <span className="tabular-nums-latin">
                صفقات بنك الشعب أثناء غيابك: {report.bankTradesCount} صفقة
              </span>
            </div>
          )}

          {/* Prompt 7 Element 5.3: Province events during away period (one concise line per event, no animation replay) */}
          {report.provinceEvents && report.provinceEvents.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#2B2118]">
                <Flag className="w-4 h-4 text-[#14524A] shrink-0" />
                <span>أحداث الولايات أثناء غيابك</span>
              </div>
              <div className="text-[11px] font-bold text-[#6F5C43] tabular-nums-latin">
                {report.provinceEvents.length} حدثاً مجمعاً
                {provinceGroups.size > 0
                  ? ` في ${provinceGroups.size} أنواع`
                  : ''}
              </div>
              <ul className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                {report.provinceEvents.slice(0, 8).map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#4F3F2B]"
                  >
                    <span className="truncate">{ev.labelAr}</span>
                    <span className="shrink-0 text-[10px] text-[#7A674D] tabular-nums-latin">
                      شهر {ev.month}
                    </span>
                  </li>
                ))}
                {report.provinceEvents.length > 8 && (
                  <li className="text-[11px] font-bold text-[#7A674D] tabular-nums-latin">
                    و{report.provinceEvents.length - 8} أحداث أخرى في السجل
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Prompt 8 Element N5.2: Shared World settlement summary (shown ONLY when online world events occurred) */}
          {report.worldSummary && report.worldSummary.lines.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#E6F2EF] border border-[#8CC3B8] space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#14524A]">
                <Globe className="w-4 h-4 shrink-0" />
                <span>أحداث العالم المشترك أثناء غيابك</span>
              </div>
              <ul className="space-y-1 max-h-28 overflow-y-auto pr-0.5 text-[11px] font-bold text-[#1E4B44]">
                {report.worldSummary.lines.map((line, idx) => (
                  <li key={`ws-${idx}`}>• {line}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Biggest market move */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1">
            <div className="flex items-center gap-1.5 font-extrabold text-[#2B2118]">
              <TrendingUp className="w-4 h-4 text-[#C9962E]" />
              <span>{STRINGS.modals.awayBiggestMove}</span>
            </div>
            {report.biggestPriceMove ? (
              <p className="text-[#4F3F2B] font-bold">
                {STRINGS.resources[report.biggestPriceMove.resource]}:{' '}
                <span className="tabular-nums-latin">
                  {report.biggestPriceMove.previousPrice} ←{' '}
                  {report.biggestPriceMove.newPrice}
                </span>{' '}
                (
                <span className="tabular-nums-latin">
                  {report.biggestPriceMove.percentChange >= 0 ? '+' : ''}
                  {Math.round(report.biggestPriceMove.percentChange)}%
                </span>
                )
              </p>
            ) : (
              <p className="text-[#6F5C43]">{STRINGS.modals.awayNoMove}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold transition-colors"
        >
          {STRINGS.modals.continuePlay}
        </button>
        </div>
      </div>
    </div>
  );
}
