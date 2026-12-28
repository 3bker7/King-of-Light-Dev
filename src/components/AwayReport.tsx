import { AlertTriangle, BookOpen, Clock, Coins, Flag, Globe, Heart, Landmark, ScrollText, TrendingUp, Users, Wallet, X } from 'lucide-react';
import { TRADED_RESOURCES } from '../game/constants';
import { formatPopulationCausesAr } from '../game/family';
import {
  formatAwayDeathsLinesAr,
  formatAwayEmigrationsLinesAr,
} from '../game/mortality';
import { awaySummaryView } from '../game/absenceView';
import {
  citizensCountAr,
  dealsCountAr,
  deceasedCountAr,
  estatesCountAr,
  eventKindsCountAr,
  familiesHousedCountAr,
  groupedEventsCountAr,
  marriagesCountAr,
  newGravesCountAr,
  newInjuriesCountAr,
  otherEventsCountAr,
  patientsCountAr,
  plainNewbornsCountAr,
} from '../game/countNounAr';
import { STRINGS } from '../game/strings';
import type { AwayReportData } from '../game/types';
import { formatGoldAmountAr, formatSilverAr } from '../game/silver';
import { ResourceIcon } from './ResourceIcon';

interface AwayReportProps {
  report: AwayReportData;
  onClose: () => void;
}

export function AwayReport({ report, onClose }: AwayReportProps) {
  const producedEntries = TRADED_RESOURCES.filter(
    (key) => (report.resourcesProduced[key] ?? 0) > 0
  );
  const absence = report.absence;
  const provinceGroups = new Map<string, number>();
  for (const ev of report.provinceEvents ?? []) {
    provinceGroups.set(ev.kind, (provinceGroups.get(ev.kind) ?? 0) + 1);
  }
  // V3.1107 owner ruling: summary of what happened only.
  const summary = awaySummaryView(report);

  // V3.1107 owner ruling: centered window, not a bottom sheet.
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 pointer-events-none">
      <div role="dialog" aria-modal="true" aria-label={STRINGS.modals.awayTitle} dir="rtl" onClick={(e) => e.stopPropagation()} data-ui="away-panel" className="game-panel pointer-events-auto w-full max-w-md max-h-[85dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden">
        <div data-ui="away-hero" className="game-hero m-2 mb-0 flex items-center gap-2.5 px-4 py-3 panel-pinned-header">
          <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-lg font-extrabold text-white">
              {STRINGS.modals.awayTitle}
            </h2>
            <p className="text-xs font-extrabold text-[#F2CA6B] tabular-nums-latin">
              {summary.subtitleAr}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full min-h-11 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0 mr-auto"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto parchment-scroll px-5 py-4 space-y-4">
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-[#E6F2EF] border border-[#8CC3B8] space-y-1.5 font-bold text-[#1E4B44] leading-relaxed">
            <div className="font-extrabold">اللي حصل في غيابك</div>
            {summary.linesAr.map((line) => (
              <div key={line} className="text-xs tabular-nums-latin whitespace-pre-line">{line}</div>
            ))}
          </div>
          {/* Legacy shop gold row (only shown if non-zero) */}
          {report.goldEarnedByShops > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Coins className="w-4 h-4 text-[#C9962E]" />
                <span>{STRINGS.modals.awayShopGold}</span>
              </div>
              <span className="text-sm font-extrabold text-[#8A5F12] tabular-nums-latin">
                +{formatGoldAmountAr(report.goldEarnedByShops)}
              </span>
            </div>
          )}

          {/* Offline monthly payrolls paid — legacy reports only:
              a settled report already names this once in the money
              line above (V3.449, no double display). */}
          {!absence && report.payrollPaid > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Wallet className="w-4 h-4 text-[#14524A]" />
                <span>رواتب اتدفعت وانت غايب: {formatGoldAmountAr(report.payrollPaid)}</span>
              </div>
              <span className="text-sm font-extrabold text-[#A83629] tabular-nums-latin">
                -{formatGoldAmountAr(report.payrollPaid)}
              </span>
            </div>
          )}

          {/* Offline arrears warning: net change in exact silver
              (V3.358), so silver-pool arrears are never silent. */}
          {!absence && ((report.absence?.arrearsDeltaSilver ?? 0) > 0 ||
            (report.absence?.arrearsDeltaSilver === undefined &&
              report.arrearsAdded > 0)) && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] font-bold text-[#8E2A1F]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {typeof report.absence?.arrearsDeltaSilver === 'number'
                  ? `متأخرات رواتب مجمعة زادت وانت غايب: ${formatSilverAr(report.absence.arrearsDeltaSilver)}`
                  : `رواتب متجمعة لسه ما اتدفعتش وانت غايب: ${formatGoldAmountAr(report.arrearsAdded)}`}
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
                {formatAwayDeathsLinesAr(report.deaths).map((line, i) => (
                  <span key={`${i}-${line}`} className="block">{line}</span>
                ))}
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
                {formatAwayEmigrationsLinesAr(report.emigrated).map((line, i) => (
                  <span key={`${i}-${line}`} className="block">{line}</span>
                ))}
              </span>
            </div>
          )}

          {/* V5 Prompt 11: estates settled during absence — named, with amounts */}
          {report.inheritance && report.inheritance.settled > 0 && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#F3ECE0] border border-[#C5B8A2] font-bold text-[#3F352A] leading-relaxed">
              <ScrollText className="w-4 h-4 text-[#6B5B47] shrink-0 mt-0.5" />
              <span className="tabular-nums-latin">
                سُوّيت {estatesCountAr(report.inheritance.settled)} أثناء غيابك:{' '}
                {formatSilverAr(report.inheritance.toHeirsSilver ?? report.inheritance.toHeirs * 100)} للورثة والأمانات
                {(report.inheritance.toPalaceSilver ?? report.inheritance.toPalace * 100) > 0
                  ? ` · ${formatSilverAr(report.inheritance.toPalaceSilver ?? report.inheritance.toPalace * 100)} لقصر الشعب (بلا وارث)`
                  : ''}
                {report.inheritance.newGraves > 0
                  ? ` · ${newGravesCountAr(report.inheritance.newGraves)}`
                  : ''}
                {report.inheritance.unburied > 0
                  ? ` · ${deceasedCountAr(report.inheritance.unburied)} بانتظار قطعة مقبرة`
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
                {/* V3.876: each health fact its own short block line —
                    glued they reached ~20 words, past احمد's law. */}
                <span className="tabular-nums-latin">
                  <span className="block">الصحة أثناء غيابك:</span>
                  <span className="block">{newInjuriesCountAr(report.health.newCases)}</span>
                  {/* V3.1943: recovered/death counts name who they
                      count, like the treated/sick sibling lines. */}
                  <span className="block">تعافى {patientsCountAr(report.health.recovered)}</span>
                  {report.health.treated > 0 && (
                    <span className="block">عالجت العيادات {patientsCountAr(report.health.treated)}</span>
                  )}
                  {report.health.deaths > 0 && (
                    <span className="block">توفي {citizensCountAr(report.health.deaths)} بمرض</span>
                  )}
                  {report.health.sickNow > 0 && (
                    <span className="block">ما زال {patientsCountAr(report.health.sickNow)} الآن</span>
                  )}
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
                <span className="tabular-nums-latin whitespace-pre-line">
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
                أثناء غيابك: {plainNewbornsCountAr(report.births ?? 0)}،{' '}
                {marriagesCountAr(report.marriages ?? 0)}،{' '}
                {familiesHousedCountAr(report.housingGranted ?? 0)}
              </span>
            </div>
          )}

          {/* Element 6.3: Private sector & citizen spending offline summary */}
          {((report.citizenSpentTotal ?? 0) > 0 ||
            (report.businessTaxTotal ?? 0) > 0) && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
              <Coins className="w-4 h-4 text-[#C9962E] shrink-0" />
              <span className="tabular-nums-latin">
                {/* V3.1486: each fact its own short line — glued with
                    a fractional tax they reached 13 words. */}
                <span className="block">أثناء غيابك: المواطنون أنفقوا {formatGoldAmountAr(report.citizenSpentTotal ?? 0)}</span>
                <span className="block">وضريبة المشاريع المحصّلة {formatGoldAmountAr(report.businessTaxTotal ?? 0)}</span>
              </span>
            </div>
          )}

          {/* Prompt 5 Element 6.1: Bank offline installments & trades */}
          {(report.loanInstallmentsPaid ?? 0) > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]">
              <div className="flex items-center gap-2 font-bold text-[#2B2118]">
                <Landmark className="w-4 h-4 text-[#14524A]" />
                <span>أقساط قرض حسن لقصر الشعب دُفعت أثناء غيابك</span>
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
                أقساط قرض حسن لقصر الشعب مؤجلة أثناء غيابك: {report.loanDeferredAdded} ذهب
              </span>
            </div>
          )}

          {(report.bankTradesCount ?? 0) > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] font-bold text-[#2B2118]">
              <TrendingUp className="w-4 h-4 text-[#C9962E] shrink-0" />
              <span className="tabular-nums-latin">
                صفقات بنك الشعب أثناء غيابك: {dealsCountAr(report.bankTradesCount ?? 0)}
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
              <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                {groupedEventsCountAr(report.provinceEvents.length)}
                {provinceGroups.size > 0
                  ? ` في ${eventKindsCountAr(provinceGroups.size)}`
                  : ''}
              </div>
              <ul className="space-y-1 max-h-28 overflow-y-auto pr-0.5">
                {report.provinceEvents.slice(0, 8).map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-2 text-xs font-bold text-[#4F3F2B]"
                  >
                    <span className="min-w-0 break-words leading-snug">{ev.labelAr}</span>
                    <span className="shrink-0 text-xs text-[#7A674D] tabular-nums-latin">
                      شهر {ev.month}
                    </span>
                  </li>
                ))}
                {report.provinceEvents.length > 8 && (
                  <li className="text-xs font-bold text-[#7A674D] tabular-nums-latin">
                    و{otherEventsCountAr(report.provinceEvents.length - 8)} في السجل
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
              <ul className="space-y-1 max-h-28 overflow-y-auto pr-0.5 text-xs font-bold text-[#1E4B44]">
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

        </div>

        {/* V3.2334: CTA pinned footer — inside scroll it sat below
            the fold always landscape and on long portrait reports. */}
        <div className="shrink-0 px-5 pt-2 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 w-full py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold transition-colors"
          >
            {STRINGS.modals.continuePlay}
          </button>
        </div>
      </div>
    </div>
  );
}
