import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Gauge,
  Globe,
  Landmark,
  Minus,
  Newspaper,
  Scale,
} from 'lucide-react';
import {
  TRADE_BATCH_QUANTITIES,
  TRADED_RESOURCES,
  getStorageHeadroom,
} from '../game/constants';
import {
  getEffectiveBuyPrice,
  getSellPrice,
} from '../game/economy';
import { STRINGS, translateQuotedThemeIds } from '../game/strings';
import { resolveLevelGate } from '../game/developerMode';
import { CHAIN_INTRO_CARDS } from '../game/chains';
import { computeMizanGauges } from '../game/mizanGauges';
import { runMizanDetectors, type MizanDetectorId } from '../game/mizanDetectors';
import { detectorRemedies } from '../game/remedies';
import type { AdvisorAction, GameState, TradedResourceKey } from '../game/types';
import { type WorldNewsletter } from '../net/worldTypes';
import { ResourceIcon } from './ResourceIcon';
import { bourseHouseView } from '../game/houses';
import { makeSlotKey } from '../game/production';
import { deriveStorageFacilities, type OwnerSeat } from '../game/storageDistribution';
import { RemedyText } from './RemedyText';
import { SHARED_BOURSE_CLOSED_AR } from '../net/auditSecurity';
import { playerLevelFromState } from '../game/personalGoals';
import {
  bourseAffordableUnits,
  bourseBuyBatchLimitLineAr,
  bourseCashSilverOf,
  bourseSellBatchLimitLineAr,
  boursePriceDealSourceView,
} from '../game/bourseView';
import { formatGoldAmountAr, formatSilverAr, treasuryExactGold } from '../game/silver';
import { neighbourKingdomLineAr } from '../game/worldDemand';
import { daysCountAr, monthsCountAr, pointsCountAr, unitsCountAr } from '../game/countNounAr';

interface BoursePanelProps {
  state: GameState;
  compact?: boolean;
  isWorldBourse?: boolean;
  worldBourseDay?: number | null;
  worldBourseUsedToday?: Partial<Record<TradedResourceKey, number>>;
  worldNewsletter?: WorldNewsletter | null;
  worldFromLocalLines?: string[];
  onTrade: (
    resource: TradedResourceKey,
    side: 'buy' | 'sell',
    quantity: number | 'max'
  ) => void;
  /** Actionable deep-links: execute a «وجهتك» remedy (labor office,
   * kingdom card, vacant-theme build). */
  onExecuteRemedy?: (action: AdvisorAction) => void;
  /** Developer mode active: the level-2 gate reads open (the panel
   *  itself must agree with the tab that opened it). */
  isDeveloper?: boolean;
  /** Developer ACCOUNT (both modes): administration only — trades
   *  are refused up front with the reason, never after the tap. */
  developerMarketBlocked?: boolean;
  /** V3.2088: real resource selection (tutorial practice);
   *  selecting spends no trade. */
  onSelectResource?: (resource: TradedResourceKey) => void;
}

/** The «وجهتك» (your destination) line per detector. Only two name a
 * single action — the labor office (+ the vacant theme) and the kingdom
 * card's treasury; the rest name a review («راجع…») with no single
 * destination and honestly stay plain text (see detectorRemedies). */
const DETECTOR_DESTINATION: Record<MizanDetectorId, string> = {
  inflation:
    'راجع مخزون الأكل والأساسيات وخطط الإنتاج.',
  deflation:
    'راجع الأجور والمنح — السوق بيهدى لما دخل الناس يقل.',
  class_inflation:
    'الأكل بيغلى — راجع إنتاج الأكل الأول.',
  unreachable_access:
    'روح ديوان القصر، وراجع الأجور المتأخرة في سجل الأجور.',
  profession_unemployment:
    'روح مكتب العمل في القصر، أو ابنِ المكان الناقص.',
  treasury_stress:
    'روح مالية القصر وراجع الأجور والمنح والصيانة.',
};

function getInflationBadgeClass(index: number): string {
  if (index < 110) {
    return 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]';
  }
  if (index <= 130) {
    return 'bg-[#F8E7C1] border-[#E2BA64] text-[#8A5F12]';
  }
  return 'bg-[#FBE2DF] border-[#E5ABA3] text-[#A83629]';
}

export function BoursePanel({
  state,
  compact = false,
  isWorldBourse = false,
  worldBourseDay = null,
  worldBourseUsedToday,
  worldNewsletter = null,
  worldFromLocalLines,
  onTrade,
  onExecuteRemedy,
  isDeveloper = false,
  developerMarketBlocked = false,
  onSelectResource,
}: BoursePanelProps) {
  // V3.2088: chosen resource card stays highlighted.
  const [selectedResource, setSelectedResource] =
    useState<TradedResourceKey | null>(null);
  // Chain Step 3, element 8 (Mizan م6): the Scale of the kingdom is
  // read where prices are made — this bourse. Every number below
  // comes from computeMizanGauges' named derivations; the six
  // failure detectors only display. Local/world bourse share the
  // panel; the Scale reads the LOCAL kingdom only.
  const [mizanHelpOpen, setMizanHelpOpen] = useState(false);
  const gauges = !isWorldBourse ? computeMizanGauges(state) : null;
  const detectors =
    !isWorldBourse && gauges
      ? runMizanDetectors(state.mizanSnapshots ?? []).filter((d) => d.active)
      : [];
  const mizanCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'mizan');
  const entityAr: Record<string, string> = {
    treasury: 'الخزينة',
    palace: 'القصر',
    bank: 'البنك',
  };
  const gate = resolveLevelGate(2, playerLevelFromState(state), isDeveloper);
  if (!gate.open) {
    return (
      <div className="py-6 text-center text-xs font-bold text-[#6F5C43]">
        {gate.reasonAr}
      </div>
    );
  }

  // Houses unification: standing offers/requests read live shop
  // shelves; last deal/volume read the instant receipt book.
  const houseFacilities = deriveStorageFacilities(state.cubes, state.chains.stores, makeSlotKey);
  // V3.1627: shop-request cash reads the exact purse (half-silver
  // steps, forged clamped, NaN/negative zero), never raw silver.
  const cashSilverOf = (owner: OwnerSeat): number =>
    bourseCashSilverOf(state, owner);

  return (
    <div className="space-y-2.5">
      <div data-ui="bourse-hero" className="game-hero flex items-center justify-between gap-2 flex-wrap p-3">
        <div className="space-y-1">
          <p className="text-xs font-bold leading-relaxed text-white/85 whitespace-pre-line">
            {isWorldBourse ? STRINGS.bourse.subtitleWorld : STRINGS.bourse.subtitle}
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118] bg-[#F2CA6B] border border-[#C9962E] rounded-full px-2.5 py-1 tabular-nums-latin">
            <Landmark className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
            <span>
              صندوق قصر الشعب: {formatGoldAmountAr(treasuryExactGold(state.palaceOfPeople.gold, state.palaceOfPeople.silver))}
            </span>
          </p>
          {isWorldBourse && (
            <p className="text-xs font-bold text-[#14524A] tabular-nums-latin">
              سوق اللاعبين مفتوح: 75 ذهب، 240 وحدة، عمولة 5%.
              <br />
              تنشر وتشتري وتسحب وتحصّل.
            </p>
          )}
          {isWorldBourse && (
            <p className="text-xs font-bold text-[#14524A] whitespace-pre-line">
              {SHARED_BOURSE_CLOSED_AR}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {isWorldBourse && (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border bg-[#E6F2EF] border-[#8CC3B8] text-[#14524A] text-xs font-extrabold">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>بورصة العالم — آخر سعر محفوظ</span>
              {worldBourseDay !== null && (
                <span className="text-xs opacity-80 tabular-nums-latin">
                  · {new Date(worldBourseDay * 86_400_000).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              )}
            </div>
          )}
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums-latin shrink-0 ${getInflationBadgeClass(
              state.inflationIndex
            )}`}
          >
            <Gauge className="w-3.5 h-3.5 shrink-0" />
            <span>الغلاء: {pointsCountAr(state.inflationIndex)}</span>
          </div>
        </div>
      </div>

      {gate.openedByDeveloper && (
        <p className="text-xs font-bold text-[#8A5F12]">{gate.reasonAr}</p>
      )}
      {developerMarketBlocked && (
        <div className="p-2.5 rounded-lg bg-[#F8E7C1] border border-[#E2BA64] text-xs font-bold text-[#8A5F12]">
          حساب المطوّر للإدارة بس: مفيش شراء ولا بيع منه، مشاهدة فقط.
        </div>
      )}

      {(() => {
        const bourseView = boursePriceDealSourceView(state, isWorldBourse);
        return (
          <div className="p-2.5 rounded-lg bg-[#FBF6E9] border border-[#D8BE86] text-xs font-bold text-[#3A2E1A] space-y-1">
            <div className="font-extrabold text-[#8A5F12]">{bourseView.titleAr}</div>
            {bourseView.linesAr.map((line, i) => (
              <p key={i} className="leading-relaxed tabular-nums-latin">{line}</p>
            ))}
          </div>
        );
      })()}

      {!isWorldBourse && state.worldDemand && (
        <div className="p-2.5 rounded-lg bg-[#EAF3F0] border border-[#8CC3B8] text-xs font-bold text-[#173F39] space-y-1">
          <div className="font-extrabold">تجارة الممالك المجاورة</div>
          {/* V3.810: each kingdom and each traded good on its own
              short line (احمد law 2026-12-17). */}
          <p className="leading-relaxed whitespace-pre-line">{state.worldDemand.lastTradeAr}</p>
          {state.worldDemand.kingdoms.map((k) => (
            <p key={k.id} className="tabular-nums-latin opacity-90">
              {neighbourKingdomLineAr(k)}
            </p>
          ))}
          <p className="opacity-80 leading-relaxed">
بنبيع الزيادة عن احتياجنا بس، وبنشتري اللي ناقصنا من زيادتهم.
          </p>
        </div>
      )}

      {gauges && (
        <div className="p-2.5 rounded-lg bg-[#FBF6E9] border border-[#D8BE86] text-xs font-bold text-[#3A2E1A] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[#8A5F12] font-extrabold">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              حال الأسعار والأجور
            </span>
            {mizanCard && (
              <button
                type="button"
                aria-label="ما حال الأسعار والأجور؟"
                aria-expanded={mizanHelpOpen}
                aria-controls={compact ? 'mizan-help-compact' : 'mizan-help'}
                onClick={() => setMizanHelpOpen((v) => !v)}
                className="w-11 h-11 rounded-full border border-[#8A5F12] text-[#8A5F12] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A5F12] hover:text-white transition-colors"
              >
                ؟
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 tabular-nums-latin">
            <div className="p-1.5 rounded bg-white/70 border border-[#E7D9AE]">
              تكلفة المعيشة: {pointsCountAr(gauges.basketIndex)}
              {gauges.basketTrendPoints !== null && (
                <span className="opacity-80">
                  {' '}
                  ({gauges.basketTrendPoints > 0 ? '+' : ''}
                  {pointsCountAr(gauges.basketTrendPoints)} عن أول سعر متسجل)
                </span>
              )}
              <div className="opacity-70">تكلفة المعيشة الطبيعية من 85 إلى 125 نقطة</div>
            </div>
            <div className="p-1.5 rounded bg-white/70 border border-[#E7D9AE]">
              الأجر الحقيقي:{' '}
              {gauges.realWageGold !== null
                ? `${formatGoldAmountAr(gauges.realWageGold)} (نفسه ${formatGoldAmountAr(gauges.nominalMedianWage ?? 0)})`
                : 'لا عمال بعد'}
              <div className="opacity-70">الأجر الحقيقي: الأجر ده يشتري إيه فعلًا من احتياجات المعيشة</div>
            </div>
            <div className="p-1.5 rounded bg-white/70 border border-[#E7D9AE]">
              تغطية الخزينة:{' '}
              {gauges.treasuryCoverMonths !== null
                ? monthsCountAr(gauges.treasuryCoverMonths)
                : 'لا مصروف مسجل بعد'}
              <div className="opacity-70">حسب مصروف الشهر اللي فات</div>
            </div>
            <div className="p-1.5 rounded bg-white/70 border border-[#E7D9AE]">
              أكل المحلات والمخزن يكفي:{' '}
              {gauges.basicsCoverageDays !== null
                ? daysCountAr(gauges.basicsCoverageDays)
                : 'لا أكل مسجل بعد'}
              <div className="opacity-70">حسب أكل الشهر اللي فات</div>
              <div className="opacity-70">مخزون البيوت مش محسوب هنا، ومش وصول مضمون للناس</div>
            </div>
          </div>
          {gauges.entities.length > 0 && (
            <div className="tabular-nums-latin">
              {gauges.entities.map((e) => (
                <span key={e.id} className="inline-block ml-2">
                  {entityAr[e.id] ?? 'حساب غير معروف'}: مسجل {formatGoldAmountAr(e.recorded)} · متاح {formatGoldAmountAr(e.available)}
                </span>
              ))}
            </div>
          )}
          <div className="tabular-nums-latin opacity-90">
            {gauges.silverRatioPct !== null && (
              <span className="inline-block ml-2">
                التداول بالفضة: {gauges.silverRatioPct}٪
                {gauges.silverRatioTrend === 'up' && ' (صاعدة)'}
                {gauges.silverRatioTrend === 'down' && ' (هابطة)'}
                {gauges.silverRatioTrend === 'flat' && ' (ثابتة)'}
              </span>
            )}
            {gauges.valueDwellMonths !== null && (
              <span className="inline-block ml-2">
                المال يفضل مع المواطن: {monthsCountAr(gauges.valueDwellMonths)}
              </span>
            )}
            {gauges.livingAllowanceSharePct !== null && (
              <span className="inline-block ml-2">
                معونة المعيشة: {gauges.livingAllowanceSharePct}٪ من دخل الشهر اللي فات
              </span>
            )}
          </div>
          {detectors.map((d) => {
            const destText = DETECTOR_DESTINATION[d.id];
            const destRemedies = detectorRemedies(d.id, d.vacantThemeId);
            return (
              <div
                key={d.id}
                className="p-1.5 rounded bg-[#FBE2DF] border border-[#E5ABA3] text-[#A83629] space-y-0.5"
              >
                {/* V3.830: detector facts keep their own short lines. */}
                <div className="whitespace-pre-line">{translateQuotedThemeIds(d.detailAr)}</div>
                <div className="opacity-80">
                  {onExecuteRemedy && destRemedies.length > 0 ? (
                    <RemedyText
                      textAr={destText}
                      remedies={destRemedies}
                      playerLevel={playerLevelFromState(state)}
                      isDeveloper={isDeveloper}
                      onExecute={onExecuteRemedy}
                    />
                  ) : (
                    destText
                  )}
                </div>
              </div>
            );
          })}
          {/* «السوق يعضّ» 4-ب: businesses whose cash covers less than
              3 days, named BEFORE they fail — the tycoon's decision
              moment (rescue by qard hasan? buy? let the market work?). */}
          {(() => {
            const atRisk = state.cubes.filter(
              (c) =>
                typeof c.privateOwnerId === 'number' &&
                c.themeId &&
                c.privateSolvency &&
                (c.privateSolvency.cashCoverDays < 3 ||
                  c.privateSolvency.state === 'illiquid')
            );
            if (atRisk.length === 0) return null;
            return (
              <div className="p-1.5 rounded bg-[#FBE2DF] border border-[#E5ABA3] text-[#A83629] space-y-0.5">
                <div className="font-extrabold">
                  أعمال فلوسها تكفي أقل من ٣ أيام:
                </div>
                {atRisk.map((c) => {
                  const owner = state.citizens.find(
                    (p) => p.id === c.privateOwnerId
                  );
                  return (
                    <div key={c.id} className="tabular-nums-latin">
                      {owner?.name ?? 'مواطن'} — فلوسه تكفي{' '}
                      {daysCountAr(c.privateSolvency?.cashCoverDays ?? 0)}
                      {c.privateSolvency?.state === 'illiquid' &&
                        ' · فلوسه ضيقة'}
                    </div>
                  );
                })}
              </div>
            );
          })()}
          {mizanHelpOpen && mizanCard && (
            <div id={compact ? 'mizan-help-compact' : 'mizan-help'} className="p-2 rounded-lg bg-white/70 border border-[#D8BE86] text-[#3A2E1A] space-y-1">
              <div className="font-extrabold text-[#8A5F12]">{mizanCard.titleAr}</div>
              <div>{mizanCard.benefitAr}</div>
              <div className="text-[#4F3F2B]">{mizanCard.helpAr}</div>
            </div>
          )}
        </div>
      )}

      <div className={compact ? 'space-y-2.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
        {TRADED_RESOURCES.map((resource) => {
          const buyPrice = getEffectiveBuyPrice(
            state.prices[resource],
            state.cubes,
            state.citizens
          );
          const prevPrice = state.previousPrices[resource] ?? state.prices[resource];
          const sellPrice = getSellPrice(state.prices[resource], state.cubes, state.citizens);
          const stock = state.warehouse[resource];
          const diff = state.prices[resource] - prevPrice;
          const pct = prevPrice > 0 ? Math.round((diff / prevPrice) * 100) : 0;

          // OPEN BOURSE (owner ruling 2026-12-06 15:06): no daily
          // volume cap remains — max buy is the king's gold, max
          // sell is the warehouse stock, nothing else.
          // Mega-audit Tier 6 (F5): the local bourse now shows its
          // memory — today's real trade volumes (the day's counters)
          // and the 7-day price change from the recorded closes.
          // Honest absence: no 7-day figure until two closes exist.
          const priceHist = state.priceHistory?.[resource] ?? [];
          const sevenDayPct =
            !isWorldBourse && priceHist.length >= 2 && priceHist[0] > 0
              ? Math.round(
                  ((priceHist[priceHist.length - 1] - priceHist[0]) /
                    priceHist[0]) *
                    100
                )
              : null;
          const storageRoom = getStorageHeadroom(state.cubes, state.warehouse, resource);
          const affordableBuy = bourseAffordableUnits(state.gold, state.treasurySilver, buyPrice);
          const maxBuy = Math.min(affordableBuy, storageRoom);
          const maxSell = stock;
          const canSellAny = maxSell > 0 && sellPrice > 0;
          const palaceMaxSell = bourseAffordableUnits(state.palaceOfPeople.gold, state.palaceOfPeople.silver, sellPrice);
          const palaceLimitsSell = canSellAny && palaceMaxSell < maxSell;

          return (
            <div
              key={resource}
              className={`p-2.5 rounded-xl bg-[#FDF8EC] border space-y-2 ${selectedResource === resource ? 'border-[#14524A] ring-2 ring-[#14524A]/40' : 'border-[#E3D3AC]'}`}
            >
              {/* Header row */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label={`اختر مورد ${STRINGS.resources[resource]}`} data-tutorial-target="panel:bourse-trade:use"
                  aria-pressed={selectedResource === resource}
                  onClick={() => {
                    setSelectedResource(resource);
                    onSelectResource?.(resource);
                  }}
                  className="flex items-center gap-2 min-h-11 text-right rounded-lg px-1 -mx-1 hover:bg-[#14524A]/5 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#14524A]/10 text-[#14524A] flex items-center justify-center shrink-0">
                    <ResourceIcon resource={resource} className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#2B2118]">
                      {STRINGS.resources[resource]}
                    </div>
                    <div className="text-xs text-[#6F5C43]">
                      {STRINGS.bourse.inStock}:{' '}
                      <span className="font-extrabold text-[#2B2118] tabular-nums-latin">
                        {unitsCountAr(stock)}
                      </span>
                    </div>
                    {!isWorldBourse && (
                      <div className="text-xs text-[#6F5C43]">
                        <span className="tabular-nums-latin">
                          {STRINGS.bourse.volumeLine(
                            state.dailyBought[resource] ?? 0,
                            state.dailySold[resource] ?? 0
                          )}
                        </span>
                        {sevenDayPct !== null && (
                          <>
                            {' · '}
                            {STRINGS.bourse.sevenDayLabel}:{' '}
                            <span
                              className={`font-extrabold tabular-nums-latin ${
                                sevenDayPct > 0
                                  ? 'text-[#3E9B4F]'
                                  : sevenDayPct < 0
                                    ? 'text-[#C44536]'
                                    : 'text-[#8A7759]'
                              }`}
                            >
                              {sevenDayPct > 0 ? '+' : ''}
                              {sevenDayPct}%
                            </span>
                          </>
                        )}
                      </div>
                    )}
                    {/* «السوق يعضّ» 12-أ: the band state — measured Days
                        of Cover and the ceiling scarcity now allows.
                        Shown only while scarcity is actually biting
                        (cover < 2 days); a fed market shows nothing. */}
                    {!isWorldBourse &&
                      (() => {
                        const cover = state.bourseCoverDays?.[resource];
                        if (
                          typeof cover !== 'number' ||
                          !Number.isFinite(cover) ||
                          cover >= 2
                        ) {
                          return null;
                        }
                        return (
                          <div className="text-xs font-extrabold text-[#A83629]">
                            <span className="tabular-nums-latin">
                              {STRINGS.marketStory.coverLabel(
                                Math.round(cover * 10) / 10
                              )}
                            </span>
                          </div>
                        );
                      })()}
                  </div>
                  {selectedResource === resource && (
                    <span className="text-xs font-extrabold text-[#14524A] shrink-0">مختار</span>
                  )}
                </button>

                {/* Price & Daily change */}
                <div className="text-left">
                  <div className="flex items-center justify-end gap-1 text-xs font-bold">
                    {diff > 0 ? (
                      <span className="text-[#3E9B4F] flex items-center gap-0.5 tabular-nums-latin">
                        <ArrowUpRight className="w-3 h-3" />+{pct}%
                      </span>
                    ) : diff < 0 ? (
                      <span className="text-[#C44536] flex items-center gap-0.5 tabular-nums-latin">
                        <ArrowDownRight className="w-3 h-3" />
                        {pct}%
                      </span>
                    ) : (
                      <span className="text-[#8A7759] flex items-center gap-0.5">
                        <Minus className="w-3 h-3" />
                        0%
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#6F5C43]">
                    {STRINGS.bourse.buyPrice}{' '}
                    <span className="font-extrabold text-[#8A5F12] tabular-nums-latin">
                      {formatSilverAr(buyPrice)}
                    </span>{' '}
                    · {STRINGS.bourse.sellPrice}{' '}
                    <span className="font-extrabold text-[#14524A] tabular-nums-latin">
                      {formatSilverAr(sellPrice)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Houses unification: بيت البورصة — last instant receipt,
                  real volume, shelf offers/requests, movement reason. */}
              {!isWorldBourse && (() => {
                const house = bourseHouseView({
                  resource,
                  priceSilver: state.prices[resource],
                  previousPriceSilver: prevPrice,
                  receipts: state.bourseReceipts,
                  facilities: houseFacilities,
                  cashSilverOf,
                  dailyBought: state.dailyBought[resource] ?? 0,
                  dailySold: state.dailySold[resource] ?? 0,
                  livePressure: state.livePressure?.[resource] ?? 0,
                  marketStoryAr:
                    [...(state.marketStory ?? [])].reverse().find((e) => e.resource === resource)?.textAr ?? null,
                });
                return (
                  <div className="p-2 rounded-lg bg-[#FBF6E9] border border-[#E7D9AE] text-xs font-bold text-[#4F3F2B] space-y-0.5 tabular-nums-latin">
                    <div>{house.lastDealAr}</div>
                    <div>{house.volumeAr}</div>
                    <div>{house.offersAr} · {house.requestsAr}</div>
                    <div>{house.movementReasonAr}</div>
                  </div>
                );
              })()}

              {/* Buy row */}
              <div className="flex items-center gap-1">
                <span className="text-xs font-extrabold text-[#14524A] w-9 shrink-0">
                  {STRINGS.bourse.buyAction}
                </span>
                {TRADE_BATCH_QUANTITIES.map((qty) => (
                  <button
                    key={`buy-${qty}`}
                    type="button"
                    disabled={developerMarketBlocked || maxBuy < qty}
                    onClick={() => onTrade(resource, 'buy', qty)}
                    className="flex-1 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-bold tabular-nums-latin transition-colors"
                  >
                    +{qty}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={developerMarketBlocked || maxBuy <= 0}
                  onClick={() => onTrade(resource, 'buy', 'max')}
                  className="flex-1 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-bold transition-colors"
                >
                  {STRINGS.bourse.maxLabel}
                </button>
              </div>

              {/* Sell row */}
              <div className="flex items-center gap-1">
                <span className="text-xs font-extrabold text-[#8A5F12] w-9 shrink-0">
                  {STRINGS.bourse.sellAction}
                </span>
                {TRADE_BATCH_QUANTITIES.map((qty) => (
                  <button
                    key={`sell-${qty}`}
                    type="button"
                    disabled={developerMarketBlocked || !canSellAny || maxSell < qty}
                    onClick={() => onTrade(resource, 'sell', qty)}
                    className="flex-1 min-h-11 rounded-xl bg-[#EFE0BC] hover:bg-[#E5CF9D] disabled:opacity-40 text-[#2B2118] text-xs font-bold tabular-nums-latin transition-colors"
                  >
                    -{qty}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={developerMarketBlocked || !canSellAny}
                  onClick={() => onTrade(resource, 'sell', 'max')}
                  className="flex-1 min-h-11 rounded-xl bg-[#EFE0BC] hover:bg-[#E5CF9D] disabled:opacity-40 text-[#2B2118] text-xs font-bold transition-colors"
                >
                  {STRINGS.bourse.maxLabel}
                </button>
              </div>
              {!developerMarketBlocked && maxBuy <= 0 && (
                <p className="text-xs font-bold text-[#8A5F12]">
                  {storageRoom <= 0
                    ? 'مكان تخزين السلعة دي مليان دلوقتي، فمفيش شراء.'
                    : 'ذهبك وفضتك مش مكفيين للشراء دلوقتي.'}
                </p>
              )}
              {!developerMarketBlocked && maxBuy > 0 && storageRoom < affordableBuy && (
                <p className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
                  مكان التخزين الفاضي يكفي {unitsCountAr(storageRoom)} بس دلوقتي
                </p>
              )}
              {!developerMarketBlocked &&
                bourseBuyBatchLimitLineAr(maxBuy, affordableBuy, storageRoom) && (
                  <p className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
                    {bourseBuyBatchLimitLineAr(maxBuy, affordableBuy, storageRoom)}
                  </p>
                )}
              {!developerMarketBlocked &&
                canSellAny &&
                bourseSellBatchLimitLineAr(maxSell, palaceMaxSell) && (
                  <p className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
                    {bourseSellBatchLimitLineAr(maxSell, palaceMaxSell)}
                  </p>
                )}
              {!developerMarketBlocked && !canSellAny && (
                <p className="text-xs font-bold text-[#8A5F12]">
                  {maxSell <= 0
                    ? 'مفيش مخزون من السلعة دي للبيع.'
                    : 'سعر البيع صفر دلوقتي، فمفيش بيع.'}
                </p>
              )}
              {palaceLimitsSell && (
                <p className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
                  {palaceMaxSell === 0
                    ? 'صندوق قصر الشعب مش مكفي يشتري وحدة دلوقتي'
                    : `صندوق قصر الشعب يكفي يشتري ${unitsCountAr(palaceMaxSell)} دلوقتي`}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {/* «السوق يعضّ» 4-ج: the market-story / forensic log — every
          significant move, scarcity entry and bankruptcy with its
          real cause chain, newest first. Local bourse only: the log
          records THIS kingdom's ledger. */}
      {!isWorldBourse && (
        <div className="p-3 rounded-xl bg-[#F7F1DE] border border-[#D8BE86] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118]">
            <Newspaper className="w-4 h-4 text-[#14524A]" />
            <span>{STRINGS.marketStory.title}</span>
          </div>
          {(state.marketStory ?? []).length === 0 ? (
            <div className="text-xs font-bold text-[#6F5C43]">
              {STRINGS.marketStory.empty}
            </div>
          ) : (
            <ul className="space-y-1.5">
              {[...(state.marketStory ?? [])]
                .slice(-8)
                .reverse()
                .map((entry, idx) => (
                  <li
                    key={`ms-${entry.day}-${entry.kind}-${entry.resource ?? entry.cubeId ?? 'x'}-${idx}`}
                    className="p-1.5 rounded bg-white/70 border border-[#E7D9AE] space-y-0.5"
                  >
                    <div className="text-xs font-extrabold text-[#2B2118] whitespace-pre-line">
                      {entry.textAr}
                      <span className="text-[#8A7759] font-bold tabular-nums-latin">
                        {' '}
                        · يوم {entry.day}
                      </span>
                    </div>
                    {entry.causes.map((cause, ci) => (
                      <div
                        key={ci}
                        className="text-xs font-bold text-[#6F5C43] tabular-nums-latin whitespace-pre-line"
                      >
                        {cause}
                      </div>
                    ))}
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}
      {isWorldBourse && worldNewsletter && worldNewsletter.lines.length > 0 && (
        <div className="p-3 rounded-xl bg-[#F4E7C8] border border-[#C9962E] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#2B2118]">
            <span className="flex items-center gap-1.5">
              <Newspaper className="w-4 h-4 text-[#14524A]" />
              <span>نشرة العالم</span>
            </span>
            <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
              {new Date(worldNewsletter.day * 86_400_000).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
          <ul className="space-y-1 text-xs font-bold text-[#3B2F20] leading-relaxed">
            {worldNewsletter.lines.map((line, idx) => (
              <li key={`wn-${idx}`} className="whitespace-pre-line">• {line}</li>
            ))}
          </ul>
        </div>
      )}

      {isWorldBourse && worldFromLocalLines && worldFromLocalLines.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#E6F2EF] border border-[#8CC3B8] space-y-1">
          <div className="text-xs font-extrabold text-[#14524A]">
            من العالم
          </div>
          <ul className="space-y-0.5 text-xs font-bold text-[#1E4B44] leading-relaxed">
            {worldFromLocalLines.map((line, idx) => (
              <li key={`fw-${idx}`} className="whitespace-pre-line">• {line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
